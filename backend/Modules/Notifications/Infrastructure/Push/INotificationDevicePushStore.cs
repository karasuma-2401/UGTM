using Microsoft.EntityFrameworkCore;
using UGTM.Modules.Notifications.Infrastructure.Persistence;

namespace UGTM.Modules.Notifications.Infrastructure.Push;

public sealed record ActiveDevicePushTarget(
    Guid DeviceRegistrationId,
    Guid UserId,
    string ProtectedToken);

public interface INotificationDevicePushStore
{
    Task<IReadOnlyDictionary<Guid, ActiveDevicePushTarget>> GetActiveDevicesByIdsAsync(
        IReadOnlyCollection<Guid> deviceIds,
        CancellationToken cancellationToken = default);

    Task RevokeDevicesAsync(
        IReadOnlyCollection<Guid> deviceIds,
        DateTime revokedAtUtc,
        CancellationToken cancellationToken = default);
}

internal sealed class EfNotificationDevicePushStore(NotificationsDbContext db)
    : INotificationDevicePushStore
{
    public async Task<IReadOnlyDictionary<Guid, ActiveDevicePushTarget>> GetActiveDevicesByIdsAsync(
        IReadOnlyCollection<Guid> deviceIds,
        CancellationToken cancellationToken = default)
    {
        if (deviceIds.Count == 0)
        {
            return new Dictionary<Guid, ActiveDevicePushTarget>();
        }

        var distinctIds = deviceIds.Distinct().ToArray();
        var targets = await db.DeviceRegistrations
            .AsNoTracking()
            .Where(d => distinctIds.Contains(d.Id) && d.RevokedAt == null)
            .Select(d => new ActiveDevicePushTarget(d.Id, d.UserId, d.Token))
            .ToListAsync(cancellationToken);

        return targets.ToDictionary(t => t.DeviceRegistrationId);
    }

    public async Task RevokeDevicesAsync(
        IReadOnlyCollection<Guid> deviceIds,
        DateTime revokedAtUtc,
        CancellationToken cancellationToken = default)
    {
        if (deviceIds.Count == 0)
        {
            return;
        }

        var distinctIds = deviceIds.Distinct().ToArray();
        await db.DeviceRegistrations
            .Where(d => distinctIds.Contains(d.Id) && d.RevokedAt == null)
            .ExecuteUpdateAsync(
                setters => setters.SetProperty(d => d.RevokedAt, revokedAtUtc),
                cancellationToken);
    }
}
