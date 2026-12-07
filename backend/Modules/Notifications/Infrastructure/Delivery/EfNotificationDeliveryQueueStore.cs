using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using UGTM.Modules.Notifications.Domain.Entities;
using UGTM.Modules.Notifications.Infrastructure.Persistence;

namespace UGTM.Modules.Notifications.Infrastructure.Delivery;

public sealed record ClaimedNotificationDelivery(
    Guid DeliveryId,
    Guid NotificationId,
    Guid RecipientId,
    string Channel,
    string Destination,
    int AttemptCount,
    string? PayloadJson,
    string NotificationTitle,
    string NotificationContent,
    string NotificationType,
    string Priority,
    string? ActionPath,
    Guid? LeaseToken = null);

public sealed record NotificationDeliveryOutcome(
    Guid DeliveryId,
    string Status,
    int AttemptCount,
    DateTime NextAttemptAtUtc,
    DateTime? SentAtUtc = null,
    string? ErrorCode = null,
    string? ErrorMessage = null,
    Guid? LeaseToken = null);

public interface INotificationDeliveryQueueStore
{
    Task<IReadOnlyList<ClaimedNotificationDelivery>> ClaimBatchAsync(
        int batchSize,
        DateTime nowUtc,
        TimeSpan leaseDuration,
        CancellationToken cancellationToken = default);

    Task ApplyOutcomesAsync(
        IReadOnlyCollection<NotificationDeliveryOutcome> outcomes,
        CancellationToken cancellationToken = default);
}

internal sealed class EfNotificationDeliveryQueueStore(
    NotificationsDbContext db,
    ILogger<EfNotificationDeliveryQueueStore>? logger = null)
    : INotificationDeliveryQueueStore
{
    public async Task<IReadOnlyList<ClaimedNotificationDelivery>> ClaimBatchAsync(
        int batchSize,
        DateTime nowUtc,
        TimeSpan leaseDuration,
        CancellationToken cancellationToken = default)
    {
        var clampedBatchSize = Math.Clamp(batchSize, 1, 100);
        var strategy = db.Database.CreateExecutionStrategy();

        return await strategy.ExecuteAsync<IReadOnlyList<ClaimedNotificationDelivery>>(async () =>
        {
            await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

            var deliveries = await db.NotificationDeliveries.FromSqlInterpolated($"""
                SELECT d.*
                FROM notifications.notification_delivery d
                WHERE (d.status IN ('Pending', 'RetryScheduled') AND d.next_attempt_at <= {nowUtc})
                   OR (d.status = 'Processing' AND d.next_attempt_at <= {nowUtc})
                ORDER BY d.next_attempt_at, d.id
                LIMIT {clampedBatchSize}
                FOR UPDATE SKIP LOCKED
                """).ToListAsync(cancellationToken);

            if (deliveries.Count == 0)
            {
                await transaction.CommitAsync(cancellationToken);
                return Array.Empty<ClaimedNotificationDelivery>();
            }

            var notificationIds = deliveries
                .Select(d => d.NotificationId)
                .Distinct()
                .ToArray();

            var notificationsById = await db.Notifications
                .AsNoTracking()
                .Where(n => notificationIds.Contains(n.Id))
                .ToDictionaryAsync(n => n.Id, cancellationToken);

            var leaseExpiresAt = nowUtc.Add(leaseDuration);
            var claimed = new List<ClaimedNotificationDelivery>(deliveries.Count);

            foreach (var delivery in deliveries)
            {
                if (notificationsById.TryGetValue(delivery.NotificationId, out var notification))
                {
                    var leaseToken = Guid.NewGuid();
                    delivery.Status = NotificationDeliveryStatuses.Processing;
                    delivery.NextAttemptAt = leaseExpiresAt;
                    delivery.LeaseToken = leaseToken;

                    claimed.Add(new ClaimedNotificationDelivery(
                        delivery.Id,
                        delivery.NotificationId,
                        notification.RecipientId,
                        delivery.Channel,
                        delivery.Destination,
                        delivery.AttemptCount,
                        delivery.PayloadJson,
                        notification.Title,
                        notification.Content,
                        notification.NotificationType,
                        notification.Priority,
                        notification.ActionPath,
                        leaseToken));
                }
                else
                {
                    delivery.Status = NotificationDeliveryStatuses.FailedPermanent;
                    delivery.LeaseToken = null;
                    delivery.LastErrorCode = "MissingNotification";
                    delivery.LastErrorMessage = "Parent notification row was not found.";
                }
            }

            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            return claimed;
        });
    }

    public async Task ApplyOutcomesAsync(
        IReadOnlyCollection<NotificationDeliveryOutcome> outcomes,
        CancellationToken cancellationToken = default)
    {
        if (outcomes.Count == 0)
        {
            return;
        }

        var strategy = db.Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

            foreach (var outcome in outcomes)
            {
                if (outcome.LeaseToken is not { } leaseToken || leaseToken == Guid.Empty)
                {
                    logger?.LogWarning(
                        "Skipped notification delivery outcome update for {DeliveryId} due to missing LeaseToken.",
                        outcome.DeliveryId);
                    continue;
                }

                var errorCode = string.IsNullOrWhiteSpace(outcome.ErrorCode)
                    ? null
                    : outcome.ErrorCode.Length <= 100
                        ? outcome.ErrorCode
                        : outcome.ErrorCode[..100];

                var affected = await db.NotificationDeliveries
                    .Where(d => d.Id == outcome.DeliveryId
                        && d.Status == NotificationDeliveryStatuses.Processing
                        && d.LeaseToken == leaseToken)
                    .ExecuteUpdateAsync(setters => setters
                        .SetProperty(d => d.Status, outcome.Status)
                        .SetProperty(d => d.AttemptCount, outcome.AttemptCount)
                        .SetProperty(d => d.NextAttemptAt, outcome.NextAttemptAtUtc)
                        .SetProperty(d => d.SentAt, outcome.SentAtUtc)
                        .SetProperty(d => d.LastErrorCode, errorCode)
                        .SetProperty(d => d.LastErrorMessage, outcome.ErrorMessage)
                        .SetProperty(d => d.LeaseToken, (Guid?)null),
                        cancellationToken);

                if (affected == 0)
                {
                    logger?.LogWarning(
                        "Skipped stale notification delivery outcome update for {DeliveryId} (LeaseToken={LeaseToken}).",
                        outcome.DeliveryId,
                        leaseToken);
                }
            }

            await transaction.CommitAsync(cancellationToken);
        });
    }
}
