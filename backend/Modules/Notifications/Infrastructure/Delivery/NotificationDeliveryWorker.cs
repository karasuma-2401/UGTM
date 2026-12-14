using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using UGTM.Modules.Notifications.Application.Notifications.Abstractions;
using UGTM.Modules.Notifications.Contracts.Email;
using UGTM.Modules.Notifications.Contracts.Notifications;
using UGTM.Modules.Notifications.Domain.Entities;
using UGTM.Modules.Notifications.Infrastructure.Email;
using UGTM.Modules.Notifications.Infrastructure.Push;

namespace UGTM.Modules.Notifications.Infrastructure.Delivery;

public interface INotificationDeliveryDispatcher
{
    Task<int> DispatchNextBatchAsync(CancellationToken cancellationToken = default);
}

public sealed class NotificationDeliveryDispatcher(
    INotificationDeliveryQueueStore queueStore,
    IEmailSender emailSender,
    INotificationEmailTemplateRenderer templateRenderer,
    IOptions<NotificationDeliveryOptions> configuredOptions,
    TimeProvider timeProvider,
    ILogger<NotificationDeliveryDispatcher> logger,
    IPushNotificationSender? pushSender = null,
    INotificationDevicePushStore? devicePushStore = null,
    IDeviceTokenProtector? tokenProtector = null) : INotificationDeliveryDispatcher
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private sealed record EmailDeliveryPayload(
        string? Subject = null,
        string? HtmlBody = null,
        string? TextBody = null,
        string? ActionPath = null,
        string? RecipientFullName = null,
        string? CategoryLabel = null,
        string? CtaLabel = null,
        string? Notice = null,
        IReadOnlyList<NotificationEmailMetaItem>? Metadata = null,
        IReadOnlyList<NotificationEmailDigestSection>? DigestSections = null);

    public async Task<int> DispatchNextBatchAsync(CancellationToken cancellationToken = default)
    {
        var options = configuredOptions.Value;
        var batchSize = Math.Clamp(options.BatchSize, 1, 100);
        var maxAttempts = Math.Max(1, options.MaxAttempts);
        var staleMinutes = Math.Max(1, options.StaleProcessingMinutes);

        var nowUtc = timeProvider.GetUtcNow().UtcDateTime;
        var claimed = await queueStore.ClaimBatchAsync(
            batchSize,
            nowUtc,
            TimeSpan.FromMinutes(staleMinutes),
            cancellationToken);

        if (claimed.Count == 0)
        {
            return 0;
        }

        var outcomes = new List<NotificationDeliveryOutcome>(claimed.Count);
        var emailBatch = new List<(ClaimedNotificationDelivery Claimed, EmailBatchItem BatchItem)>();
        var fcmCandidates = new List<(ClaimedNotificationDelivery Claimed, Guid DeviceId)>();

        foreach (var item in claimed)
        {
            if (string.Equals(item.Channel, NotificationChannels.Email, StringComparison.OrdinalIgnoreCase))
            {
                if (TryBuildEmailBatchItem(item, out var batchItem, out var renderError))
                {
                    emailBatch.Add((item, batchItem!));
                }
                else
                {
                    outcomes.Add(new NotificationDeliveryOutcome(
                        item.DeliveryId,
                        NotificationDeliveryStatuses.FailedPermanent,
                        item.AttemptCount + 1,
                        nowUtc,
                        SentAtUtc: null,
                        ErrorCode: "InvalidDeliveryPayload",
                        ErrorMessage: renderError,
                        LeaseToken: item.LeaseToken));
                }
            }
            else if (string.Equals(item.Channel, NotificationChannels.Fcm, StringComparison.OrdinalIgnoreCase))
            {
                if (!options.FcmEnabled)
                {
                    outcomes.Add(new NotificationDeliveryOutcome(
                        item.DeliveryId,
                        NotificationDeliveryStatuses.Skipped,
                        item.AttemptCount,
                        nowUtc,
                        SentAtUtc: null,
                        ErrorCode: "FcmDisabled",
                        ErrorMessage: null,
                        LeaseToken: item.LeaseToken));
                }
                else if (pushSender is null || !pushSender.IsConfigured || devicePushStore is null || tokenProtector is null)
                {
                    outcomes.Add(new NotificationDeliveryOutcome(
                        item.DeliveryId,
                        NotificationDeliveryStatuses.Skipped,
                        item.AttemptCount,
                        nowUtc,
                        SentAtUtc: null,
                        ErrorCode: "FcmTransportNotConfigured",
                        ErrorMessage: null,
                        LeaseToken: item.LeaseToken));
                }
                else if (!Guid.TryParse(item.Destination, out var deviceId) || deviceId == Guid.Empty)
                {
                    outcomes.Add(new NotificationDeliveryOutcome(
                        item.DeliveryId,
                        NotificationDeliveryStatuses.FailedPermanent,
                        item.AttemptCount + 1,
                        nowUtc,
                        SentAtUtc: null,
                        ErrorCode: "InvalidDeviceDestination",
                        ErrorMessage: "FCM destination is not a valid device registration ID.",
                        LeaseToken: item.LeaseToken));
                }
                else
                {
                    fcmCandidates.Add((item, deviceId));
                }
            }
            else
            {
                outcomes.Add(new NotificationDeliveryOutcome(
                    item.DeliveryId,
                    NotificationDeliveryStatuses.FailedPermanent,
                    item.AttemptCount + 1,
                    nowUtc,
                    SentAtUtc: null,
                    ErrorCode: "UnsupportedChannel",
                    ErrorMessage: $"Unsupported notification channel '{item.Channel}'.",
                    LeaseToken: item.LeaseToken));
            }
        }

        if (emailBatch.Count > 0)
        {
            var results = await emailSender.SendBatchAsync(
                emailBatch.Select(x => x.BatchItem).ToArray(),
                cancellationToken);
            var completedAtUtc = timeProvider.GetUtcNow().UtcDateTime;
            var resultsById = results.ToDictionary(r => r.Id);

            foreach (var (claimedItem, _) in emailBatch)
            {
                var nextAttemptCount = claimedItem.AttemptCount + 1;
                if (resultsById.TryGetValue(claimedItem.DeliveryId, out var sendResult) && sendResult.Succeeded)
                {
                    outcomes.Add(new NotificationDeliveryOutcome(
                        claimedItem.DeliveryId,
                        NotificationDeliveryStatuses.Accepted,
                        nextAttemptCount,
                        completedAtUtc,
                        SentAtUtc: completedAtUtc,
                        LeaseToken: claimedItem.LeaseToken));
                }
                else
                {
                    var isPermanent = (sendResult?.IsPermanentFailure ?? false) || nextAttemptCount >= maxAttempts;
                    var errorCode = sendResult?.ErrorCode ?? "SmtpSendFailed";
                    var errorMessage = sendResult?.ErrorMessage ?? "Failed to deliver email notification.";

                    if (isPermanent)
                    {
                        logger.LogWarning(
                            "Notification email delivery {DeliveryId} failed permanently after {Attempts} attempt(s): {ErrorCode}.",
                            claimedItem.DeliveryId,
                            nextAttemptCount,
                            errorCode);

                        outcomes.Add(new NotificationDeliveryOutcome(
                            claimedItem.DeliveryId,
                            NotificationDeliveryStatuses.FailedPermanent,
                            nextAttemptCount,
                            completedAtUtc,
                            SentAtUtc: null,
                            ErrorCode: errorCode,
                            ErrorMessage: errorMessage,
                            LeaseToken: claimedItem.LeaseToken));
                    }
                    else
                    {
                        var retryAtUtc = completedAtUtc.Add(ComputeBackoffDelay(nextAttemptCount));
                        outcomes.Add(new NotificationDeliveryOutcome(
                            claimedItem.DeliveryId,
                            NotificationDeliveryStatuses.RetryScheduled,
                            nextAttemptCount,
                            retryAtUtc,
                            SentAtUtc: null,
                            ErrorCode: errorCode,
                            ErrorMessage: errorMessage,
                            LeaseToken: claimedItem.LeaseToken));
                    }
                }
            }
        }

        if (fcmCandidates.Count > 0 && pushSender is not null && devicePushStore is not null && tokenProtector is not null)
        {
            var deviceIds = fcmCandidates.Select(x => x.DeviceId).Distinct().ToArray();
            var activeDevices = await devicePushStore.GetActiveDevicesByIdsAsync(deviceIds, cancellationToken);
            var pushBatch = new List<(ClaimedNotificationDelivery Claimed, PushBatchItem BatchItem)>(fcmCandidates.Count);

            foreach (var (claimedItem, deviceId) in fcmCandidates)
            {
                if (!activeDevices.TryGetValue(deviceId, out var device)
                    || device.UserId != claimedItem.RecipientId)
                {
                    outcomes.Add(new NotificationDeliveryOutcome(
                        claimedItem.DeliveryId,
                        NotificationDeliveryStatuses.Skipped,
                        claimedItem.AttemptCount,
                        nowUtc,
                        SentAtUtc: null,
                        ErrorCode: "DeviceRevokedOrMissing",
                        ErrorMessage: null,
                        LeaseToken: claimedItem.LeaseToken));
                    continue;
                }

                string rawToken;
                try
                {
                    rawToken = tokenProtector.Unprotect(device.ProtectedToken);
                }
                catch (CryptographicException ex)
                {
                    logger.LogWarning(
                        ex,
                        "Skipped FCM delivery {DeliveryId} because device token {DeviceId} could not be unprotected with the current Data Protection key ring.",
                        claimedItem.DeliveryId,
                        deviceId);

                    outcomes.Add(new NotificationDeliveryOutcome(
                        claimedItem.DeliveryId,
                        NotificationDeliveryStatuses.Skipped,
                        claimedItem.AttemptCount,
                        nowUtc,
                        SentAtUtc: null,
                        ErrorCode: "DeviceTokenUnprotectFailed",
                        ErrorMessage: "Unable to decrypt device token with current Data Protection key ring.",
                        LeaseToken: claimedItem.LeaseToken));
                    continue;
                }

                pushBatch.Add((
                    claimedItem,
                    new PushBatchItem(
                        claimedItem.DeliveryId,
                        deviceId,
                        rawToken,
                        claimedItem.NotificationTitle,
                        claimedItem.NotificationContent,
                        claimedItem.ActionPath,
                        claimedItem.NotificationType,
                        claimedItem.NotificationId,
                        claimedItem.Priority)));
            }

            if (pushBatch.Count > 0)
            {
                var pushResults = await pushSender.SendBatchAsync(
                    pushBatch.Select(x => x.BatchItem).ToArray(),
                    cancellationToken);
                var completedAtUtc = timeProvider.GetUtcNow().UtcDateTime;
                var resultsById = pushResults.ToDictionary(r => r.DeliveryId);
                var devicesToRevoke = new List<Guid>();

                foreach (var (claimedItem, batchItem) in pushBatch)
                {
                    var nextAttemptCount = claimedItem.AttemptCount + 1;
                    if (resultsById.TryGetValue(claimedItem.DeliveryId, out var sendResult) && sendResult.Succeeded)
                    {
                        outcomes.Add(new NotificationDeliveryOutcome(
                            claimedItem.DeliveryId,
                            NotificationDeliveryStatuses.Accepted,
                            nextAttemptCount,
                            completedAtUtc,
                            SentAtUtc: completedAtUtc,
                            LeaseToken: claimedItem.LeaseToken));
                    }
                    else
                    {
                        if (sendResult?.ShouldRevokeDevice == true)
                        {
                            devicesToRevoke.Add(batchItem.DeviceRegistrationId);
                        }

                        var isPermanent = (sendResult?.IsPermanentFailure ?? false) || nextAttemptCount >= maxAttempts;
                        var errorCode = sendResult?.ErrorCode ?? "FcmSendFailed";
                        var errorMessage = sendResult?.ErrorMessage ?? "Failed to deliver FCM push notification.";

                        if (isPermanent)
                        {
                            logger.LogWarning(
                                "Notification FCM delivery {DeliveryId} failed permanently after {Attempts} attempt(s): {ErrorCode}.",
                                claimedItem.DeliveryId,
                                nextAttemptCount,
                                errorCode);

                            outcomes.Add(new NotificationDeliveryOutcome(
                                claimedItem.DeliveryId,
                                NotificationDeliveryStatuses.FailedPermanent,
                                nextAttemptCount,
                                completedAtUtc,
                                SentAtUtc: null,
                                ErrorCode: errorCode,
                                ErrorMessage: errorMessage,
                                LeaseToken: claimedItem.LeaseToken));
                        }
                        else
                        {
                            var retryAtUtc = completedAtUtc.Add(ComputeBackoffDelay(nextAttemptCount));
                            outcomes.Add(new NotificationDeliveryOutcome(
                                claimedItem.DeliveryId,
                                NotificationDeliveryStatuses.RetryScheduled,
                                nextAttemptCount,
                                retryAtUtc,
                                SentAtUtc: null,
                                ErrorCode: errorCode,
                                ErrorMessage: errorMessage,
                                LeaseToken: claimedItem.LeaseToken));
                        }
                    }
                }

                if (devicesToRevoke.Count > 0)
                {
                    await devicePushStore.RevokeDevicesAsync(devicesToRevoke, completedAtUtc, cancellationToken);
                }
            }
        }

        await queueStore.ApplyOutcomesAsync(outcomes, cancellationToken);
        return claimed.Count;
    }

    public static TimeSpan ComputeBackoffDelay(int attemptCount)
        => attemptCount switch
        {
            <= 1 => TimeSpan.FromMinutes(1),
            2 => TimeSpan.FromMinutes(5),
            3 => TimeSpan.FromMinutes(15),
            4 => TimeSpan.FromMinutes(30),
            _ => TimeSpan.FromMinutes(60)
        };

    private bool TryBuildEmailBatchItem(
        ClaimedNotificationDelivery item,
        out EmailBatchItem? batchItem,
        out string? error)
    {
        batchItem = null;
        error = null;

        if (string.IsNullOrWhiteSpace(item.Destination))
        {
            error = "Email destination is empty.";
            return false;
        }

        EmailDeliveryPayload? payload = null;
        if (!string.IsNullOrWhiteSpace(item.PayloadJson))
        {
            try
            {
                payload = JsonSerializer.Deserialize<EmailDeliveryPayload>(item.PayloadJson, JsonOptions);
            }
            catch (JsonException ex)
            {
                error = $"Invalid JSON payload: {ex.Message}";
                return false;
            }
        }

        try
        {
            var message = templateRenderer.Render(new NotificationEmailTemplateModel(
                To: item.Destination,
                Subject: payload?.Subject ?? item.NotificationTitle,
                Title: item.NotificationTitle,
                Content: item.NotificationContent,
                NotificationType: item.NotificationType,
                Priority: item.Priority,
                RecipientFullName: payload?.RecipientFullName,
                CategoryLabel: payload?.CategoryLabel,
                ActionPath: payload?.ActionPath ?? item.ActionPath,
                CtaLabel: payload?.CtaLabel,
                Notice: payload?.Notice,
                Metadata: payload?.Metadata,
                DigestSections: payload?.DigestSections,
                PreRenderedHtmlBody: payload?.HtmlBody,
                PreRenderedTextBody: payload?.TextBody));

            batchItem = new EmailBatchItem(item.DeliveryId, message);
            return true;
        }
        catch (Exception ex)
        {
            error = ex.Message;
            return false;
        }
    }
}

public sealed class NotificationDeliveryWorker(
    IServiceScopeFactory scopeFactory,
    IOptions<NotificationDeliveryOptions> configuredOptions,
    ILogger<NotificationDeliveryWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var options = configuredOptions.Value;
        if (!options.Enabled)
        {
            logger.LogInformation("NotificationDeliveryWorker đang tắt theo cấu hình Notifications:Delivery:Enabled=false.");
            return;
        }

        var intervalSeconds = Math.Max(1, options.PollIntervalSeconds);
        var batchSize = Math.Clamp(options.BatchSize, 1, 100);
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(intervalSeconds));

        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                for (var pass = 0; pass < 5 && !stoppingToken.IsCancellationRequested; pass++)
                {
                    await using var scope = scopeFactory.CreateAsyncScope();
                    var dispatcher = scope.ServiceProvider.GetRequiredService<INotificationDeliveryDispatcher>();
                    var processed = await dispatcher.DispatchNextBatchAsync(stoppingToken);
                    if (processed < batchSize)
                    {
                        break;
                    }
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "NotificationDeliveryWorker gặp lỗi trong chu kỳ gửi thông báo.");
            }
        }
    }
}
