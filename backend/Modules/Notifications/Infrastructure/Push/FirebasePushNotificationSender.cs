using FirebaseAdmin;
using FirebaseAdmin.Messaging;
using Google.Apis.Auth.OAuth2;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using UGTM.Modules.Notifications.Infrastructure.Delivery;

namespace UGTM.Modules.Notifications.Infrastructure.Push;

internal sealed class FirebasePushNotificationSender : IPushNotificationSender
{
    private const string AppName = "ugtm-notifications";

    private readonly FcmOptions _fcmOptions;
    private readonly NotificationDeliveryOptions _deliveryOptions;
    private readonly ILogger<FirebasePushNotificationSender> _logger;
    private readonly Lock _initLock = new();
    private FirebaseMessaging? _messaging;
    private bool _initAttempted;

    public FirebasePushNotificationSender(
        IOptions<FcmOptions> fcmOptions,
        IOptions<NotificationDeliveryOptions> deliveryOptions,
        ILogger<FirebasePushNotificationSender> logger)
    {
        _fcmOptions = fcmOptions.Value;
        _deliveryOptions = deliveryOptions.Value;
        _logger = logger;
    }

    public bool IsConfigured
    {
        get
        {
            if (!_fcmOptions.Enabled)
            {
                return false;
            }

            if (!string.IsNullOrWhiteSpace(_fcmOptions.CredentialsJson))
            {
                return true;
            }

            return !string.IsNullOrWhiteSpace(_fcmOptions.CredentialsPath)
                && File.Exists(_fcmOptions.CredentialsPath);
        }
    }

    public async Task<IReadOnlyList<PushBatchItemResult>> SendBatchAsync(
        IReadOnlyList<PushBatchItem> items,
        CancellationToken cancellationToken = default)
    {
        if (items.Count == 0)
        {
            return Array.Empty<PushBatchItemResult>();
        }

        var messaging = GetOrInitializeMessaging();
        if (messaging is null)
        {
            return items.Select(item => new PushBatchItemResult(
                item.DeliveryId,
                item.DeviceRegistrationId,
                Succeeded: false,
                IsPermanentFailure: false,
                ShouldRevokeDevice: false,
                ErrorCode: "FcmTransportNotConfigured",
                ErrorMessage: "Firebase Messaging client is not initialized.")).ToArray();
        }

        var messages = items.Select(BuildMessage).ToList();

        BatchResponse batchResponse;
        try
        {
            batchResponse = await messaging.SendEachAsync(messages, cancellationToken);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _logger.LogWarning(ex, "FCM SendEachAsync failed for batch of {Count} item(s).", items.Count);
            return items.Select(item => new PushBatchItemResult(
                item.DeliveryId,
                item.DeviceRegistrationId,
                Succeeded: false,
                IsPermanentFailure: false,
                ShouldRevokeDevice: false,
                ErrorCode: "FcmBatchException",
                ErrorMessage: ex.Message)).ToArray();
        }

        var results = new List<PushBatchItemResult>(items.Count);
        for (var i = 0; i < items.Count; i++)
        {
            var item = items[i];
            var response = batchResponse.Responses[i];
            if (response.IsSuccess)
            {
                results.Add(new PushBatchItemResult(
                    item.DeliveryId,
                    item.DeviceRegistrationId,
                    Succeeded: true));
                continue;
            }

            var ex = response.Exception;
            var errorCode = ex?.MessagingErrorCode?.ToString()
                ?? ex?.ErrorCode.ToString()
                ?? "FcmSendFailed";
            var errorMessage = ex?.Message ?? "Failed to deliver FCM push notification.";

            var shouldRevoke = ex?.MessagingErrorCode is
                MessagingErrorCode.Unregistered or
                MessagingErrorCode.SenderIdMismatch;

            var isPermanent = shouldRevoke || ex?.MessagingErrorCode is
                MessagingErrorCode.InvalidArgument or
                MessagingErrorCode.ThirdPartyAuthError;

            results.Add(new PushBatchItemResult(
                item.DeliveryId,
                item.DeviceRegistrationId,
                Succeeded: false,
                IsPermanentFailure: isPermanent,
                ShouldRevokeDevice: shouldRevoke,
                ErrorCode: $"Fcm{errorCode}",
                ErrorMessage: errorMessage));
        }

        return results;
    }

    private FirebaseMessaging? GetOrInitializeMessaging()
    {
        if (_messaging is not null)
        {
            return _messaging;
        }

        lock (_initLock)
        {
            if (_messaging is not null || _initAttempted)
            {
                return _messaging;
            }

            _initAttempted = true;
            try
            {
                var existingApp = FirebaseApp.GetInstance(AppName);
                if (existingApp is not null)
                {
                    _messaging = FirebaseMessaging.GetMessaging(existingApp);
                    return _messaging;
                }

                GoogleCredential? credential = null;
                if (!string.IsNullOrWhiteSpace(_fcmOptions.CredentialsJson))
                {
                    credential = CredentialFactory
                        .FromJson<ServiceAccountCredential>(_fcmOptions.CredentialsJson)
                        .ToGoogleCredential();
                }
                else if (!string.IsNullOrWhiteSpace(_fcmOptions.CredentialsPath)
                    && File.Exists(_fcmOptions.CredentialsPath))
                {
                    credential = CredentialFactory
                        .FromFile<ServiceAccountCredential>(_fcmOptions.CredentialsPath)
                        .ToGoogleCredential();
                }

                if (credential is null)
                {
                    _logger.LogWarning(
                        "FCM is enabled but no valid Firebase credentials were found (CredentialsPath='{Path}').",
                        _fcmOptions.CredentialsPath ?? "<empty>");
                    return null;
                }

                var app = FirebaseApp.Create(new AppOptions { Credential = credential }, AppName);
                _messaging = FirebaseMessaging.GetMessaging(app);
                _logger.LogInformation("Initialized Firebase Messaging client for UGTM notifications.");
                return _messaging;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to initialize Firebase Messaging client.");
                return null;
            }
        }
    }

    private Message BuildMessage(PushBatchItem item)
    {
        var safePath = NormalizeSafeRelativePath(item.ActionPath);
        var absoluteUrl = BuildAbsoluteActionUrl(_deliveryOptions.PublicWebBaseUrl, safePath);

        var data = new Dictionary<string, string>
        {
            ["notificationId"] = item.NotificationId.ToString(),
            ["notificationType"] = item.NotificationType,
            ["priority"] = item.Priority,
            ["actionPath"] = safePath ?? "/dashboard"
        };

        if (!string.IsNullOrWhiteSpace(absoluteUrl))
        {
            data["url"] = absoluteUrl;
        }

        var webpush = new WebpushConfig
        {
            Headers = new Dictionary<string, string>
            {
                ["Urgency"] = string.Equals(item.Priority, "Critical", StringComparison.OrdinalIgnoreCase)
                    ? "high"
                    : "normal"
            },
            Notification = new WebpushNotification
            {
                Title = item.Title,
                Body = item.Body,
                Tag = item.NotificationId.ToString()
            }
        };

        if (!string.IsNullOrWhiteSpace(absoluteUrl)
            && absoluteUrl.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
        {
            webpush.FcmOptions = new WebpushFcmOptions
            {
                Link = absoluteUrl
            };
        }

        return new Message
        {
            Token = item.RawToken,
            Notification = new FirebaseAdmin.Messaging.Notification
            {
                Title = item.Title,
                Body = item.Body
            },
            Data = data,
            Webpush = webpush
        };
    }

    internal static string? NormalizeSafeRelativePath(string? actionPath)
    {
        if (string.IsNullOrWhiteSpace(actionPath))
        {
            return null;
        }

        var trimmed = actionPath.Trim();
        if (!trimmed.StartsWith('/') || trimmed.StartsWith("//", StringComparison.Ordinal))
        {
            return null;
        }

        return trimmed;
    }

    private static string? BuildAbsoluteActionUrl(string? baseUrl, string? safeRelativePath)
    {
        if (string.IsNullOrWhiteSpace(baseUrl) || string.IsNullOrWhiteSpace(safeRelativePath))
        {
            return null;
        }

        if (!Uri.TryCreate(baseUrl.Trim(), UriKind.Absolute, out var baseUri)
            || (baseUri.Scheme != Uri.UriSchemeHttp && baseUri.Scheme != Uri.UriSchemeHttps))
        {
            return null;
        }

        return new Uri(baseUri, safeRelativePath).ToString();
    }
}
