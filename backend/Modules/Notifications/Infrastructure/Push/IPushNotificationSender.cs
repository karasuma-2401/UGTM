namespace UGTM.Modules.Notifications.Infrastructure.Push;

public sealed record PushBatchItem(
    Guid DeliveryId,
    Guid DeviceRegistrationId,
    string RawToken,
    string Title,
    string Body,
    string? ActionPath,
    string NotificationType,
    Guid NotificationId,
    string Priority);

public sealed record PushBatchItemResult(
    Guid DeliveryId,
    Guid DeviceRegistrationId,
    bool Succeeded,
    bool IsPermanentFailure = false,
    bool ShouldRevokeDevice = false,
    string? ErrorCode = null,
    string? ErrorMessage = null);

public interface IPushNotificationSender
{
    bool IsConfigured { get; }

    Task<IReadOnlyList<PushBatchItemResult>> SendBatchAsync(
        IReadOnlyList<PushBatchItem> items,
        CancellationToken cancellationToken = default);
}
