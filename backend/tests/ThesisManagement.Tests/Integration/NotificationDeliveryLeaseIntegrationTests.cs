using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using UGTM.BuildingBlocks.Infrastructure.Persistence;
using UGTM.Modules.Identity.Domain.Entities;
using UGTM.Modules.Identity.Domain.Enums;
using UGTM.Modules.Identity.Infrastructure.Persistence;
using UGTM.Modules.Notifications.Application.Notifications.Abstractions;
using UGTM.Modules.Notifications.Domain.Entities;
using UGTM.Modules.Notifications.Infrastructure;
using UGTM.Modules.Notifications.Infrastructure.Delivery;
using UGTM.Modules.Notifications.Infrastructure.Persistence;

namespace UGTM.Modules.ThesisManagement.Tests.Integration;

[Collection(PostgreSqlCollection.Name)]
public sealed class NotificationDeliveryLeaseIntegrationTests(PostgreSqlFixture fixture)
{
    private ServiceProvider CreateProvider()
    {
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddDataProtection().UseEphemeralDataProtectionProvider();
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["DATABASE_CONNECTION_STRING"] = fixture.ConnectionString,
            ["ASPNETCORE_ENVIRONMENT"] = "Development",
            ["Smtp:Host"] = "localhost",
            ["Smtp:FromAddress"] = "noreply@ugtm.test"
        }).Build();

        new NotificationsModule().RegisterModule(services, configuration);
        return services.BuildServiceProvider();
    }

    private async Task<Guid> SeedRecipientAsync(DateTime now)
    {
        var userId = Guid.NewGuid();
        var options = new DbContextOptionsBuilder<IdentityDbContext>();
        DatabaseOptions.Configure(options, fixture.ConnectionString);
        await using var identity = new IdentityDbContext(options.Options);
        identity.Users.Add(User.Create(
            userId,
            $"notif-{userId:N}@uit.edu.vn",
            $"NOTIF-{userId:N}@UIT.EDU.VN",
            "Notification Test User",
            null,
            null,
            null,
            AccountStatus.Active,
            now));
        await identity.SaveChangesAsync();
        return userId;
    }

    [Fact]
    public async Task Stale_worker_cannot_overwrite_reclaimed_lease_and_reclaim_happens_at_exact_10m_expiry()
    {
        await fixture.ResetToMigratedAsync();
        await using var provider = CreateProvider();

        var now = new DateTime(2026, 12, 7, 10, 0, 0, DateTimeKind.Utc);
        var leaseDuration = TimeSpan.FromMinutes(10);
        var recipientId = await SeedRecipientAsync(now.AddMinutes(-2));
        var notificationId = Guid.NewGuid();
        var deliveryId = Guid.NewGuid();

        await using (var seedScope = provider.CreateAsyncScope())
        {
            var db = seedScope.ServiceProvider.GetRequiredService<NotificationsDbContext>();
            db.Notifications.Add(new Notification
            {
                Id = notificationId,
                RecipientId = recipientId,
                Title = "Test email notification",
                Content = "Body",
                NotificationType = "SystemAlert",
                Priority = NotificationPriorities.Normal,
                CreatedAt = now.AddMinutes(-1)
            });
            db.NotificationDeliveries.Add(new NotificationDelivery
            {
                Id = deliveryId,
                NotificationId = notificationId,
                Channel = NotificationChannels.Email,
                Destination = "student@uit.edu.vn",
                Status = NotificationDeliveryStatuses.Pending,
                AttemptCount = 0,
                NextAttemptAt = now.AddSeconds(-5),
                CreatedAt = now.AddMinutes(-1)
            });
            await db.SaveChangesAsync();
        }

        // 1. Worker A claims at T0 -> Status = Processing, NextAttemptAt = T0 + 10m, non-null LeaseToken
        ClaimedNotificationDelivery claimA;
        await using (var scopeA = provider.CreateAsyncScope())
        {
            var queueA = scopeA.ServiceProvider.GetRequiredService<INotificationDeliveryQueueStore>();
            var batchA = await queueA.ClaimBatchAsync(10, now, leaseDuration);
            claimA = Assert.Single(batchA);
            Assert.NotNull(claimA.LeaseToken);
            Assert.NotEqual(Guid.Empty, claimA.LeaseToken.Value);

            var db = scopeA.ServiceProvider.GetRequiredService<NotificationsDbContext>();
            var row = await db.NotificationDeliveries.AsNoTracking().SingleAsync(d => d.Id == deliveryId);
            Assert.Equal(NotificationDeliveryStatuses.Processing, row.Status);
            Assert.Equal(now.Add(leaseDuration), row.NextAttemptAt);
            Assert.Equal(claimA.LeaseToken, row.LeaseToken);
        }

        // 2. Worker B at T0 + 9m 59s cannot reclaim yet
        await using (var scopeBefore = provider.CreateAsyncScope())
        {
            var queueB = scopeBefore.ServiceProvider.GetRequiredService<INotificationDeliveryQueueStore>();
            var batchBefore = await queueB.ClaimBatchAsync(10, now.AddMinutes(9).AddSeconds(59), leaseDuration);
            Assert.Empty(batchBefore);
        }

        // 3. Worker B at exact T0 + 10m reclaims (NOT 20m!) with a brand-new LeaseToken
        ClaimedNotificationDelivery claimB;
        var reclaimTime = now.AddMinutes(10);
        await using (var scopeB = provider.CreateAsyncScope())
        {
            var queueB = scopeB.ServiceProvider.GetRequiredService<INotificationDeliveryQueueStore>();
            var batchB = await queueB.ClaimBatchAsync(10, reclaimTime, leaseDuration);
            claimB = Assert.Single(batchB);
            Assert.Equal(deliveryId, claimB.DeliveryId);
            Assert.NotNull(claimB.LeaseToken);
            Assert.NotEqual(claimA.LeaseToken, claimB.LeaseToken);
        }

        // 4. Stale Worker A tries to report RetryScheduled while Worker B actively holds Processing
        await using (var scopeStale1 = provider.CreateAsyncScope())
        {
            var queueA = scopeStale1.ServiceProvider.GetRequiredService<INotificationDeliveryQueueStore>();
            await queueA.ApplyOutcomesAsync(
            [
                new NotificationDeliveryOutcome(
                    deliveryId,
                    NotificationDeliveryStatuses.RetryScheduled,
                    1,
                    reclaimTime.AddMinutes(1),
                    ErrorCode: "SMTP_TIMEOUT",
                    ErrorMessage: "Stale timeout",
                    LeaseToken: claimA.LeaseToken)
            ]);

            var db = scopeStale1.ServiceProvider.GetRequiredService<NotificationsDbContext>();
            var row = await db.NotificationDeliveries.AsNoTracking().SingleAsync(d => d.Id == deliveryId);
            Assert.Equal(NotificationDeliveryStatuses.Processing, row.Status);
            Assert.Equal(claimB.LeaseToken, row.LeaseToken);
        }

        // 5. Worker B completes -> Accepted and LeaseToken cleared to null
        await using (var scopeFinishB = provider.CreateAsyncScope())
        {
            var queueB = scopeFinishB.ServiceProvider.GetRequiredService<INotificationDeliveryQueueStore>();
            var sentAt = reclaimTime.AddSeconds(5);
            await queueB.ApplyOutcomesAsync(
            [
                new NotificationDeliveryOutcome(
                    deliveryId,
                    NotificationDeliveryStatuses.Accepted,
                    1,
                    sentAt,
                    SentAtUtc: sentAt,
                    LeaseToken: claimB.LeaseToken)
            ]);

            var db = scopeFinishB.ServiceProvider.GetRequiredService<NotificationsDbContext>();
            var row = await db.NotificationDeliveries.AsNoTracking().SingleAsync(d => d.Id == deliveryId);
            Assert.Equal(NotificationDeliveryStatuses.Accepted, row.Status);
            Assert.Null(row.LeaseToken);
            Assert.Equal(sentAt, row.SentAt);
        }

        // 6. Stale Worker A arrives very late after Worker B already succeeded -> Accepted is untouched
        await using (var scopeStale2 = provider.CreateAsyncScope())
        {
            var queueA = scopeStale2.ServiceProvider.GetRequiredService<INotificationDeliveryQueueStore>();
            await queueA.ApplyOutcomesAsync(
            [
                new NotificationDeliveryOutcome(
                    deliveryId,
                    NotificationDeliveryStatuses.RetryScheduled,
                    1,
                    reclaimTime.AddMinutes(5),
                    ErrorCode: "LATE_WORKER",
                    ErrorMessage: "Very late retry",
                    LeaseToken: claimA.LeaseToken)
            ]);

            var db = scopeStale2.ServiceProvider.GetRequiredService<NotificationsDbContext>();
            var row = await db.NotificationDeliveries.AsNoTracking().SingleAsync(d => d.Id == deliveryId);
            Assert.Equal(NotificationDeliveryStatuses.Accepted, row.Status);
            Assert.Null(row.LeaseToken);
            Assert.Null(row.LastErrorCode);
        }
    }

    [Fact]
    public async Task GetMyNotificationsAsync_with_extreme_page_number_returns_empty_page_without_overflow()
    {
        await fixture.ResetToMigratedAsync();
        await using var provider = CreateProvider();

        var now = new DateTime(2026, 12, 7, 10, 0, 0, DateTimeKind.Utc);
        var userId = await SeedRecipientAsync(now.AddMinutes(-2));

        await using (var seedScope = provider.CreateAsyncScope())
        {
            var db = seedScope.ServiceProvider.GetRequiredService<NotificationsDbContext>();
            db.Notifications.Add(new Notification
            {
                Id = Guid.NewGuid(),
                RecipientId = userId,
                Title = "Notification 1",
                Content = "Content 1",
                NotificationType = "SystemAlert",
                Priority = NotificationPriorities.Normal,
                CreatedAt = now
            });
            await db.SaveChangesAsync();
        }

        await using var scope = provider.CreateAsyncScope();
        var store = scope.ServiceProvider.GetRequiredService<INotificationStore>();
        var page = await store.GetMyNotificationsAsync(userId, pageNumber: int.MaxValue, pageSize: 20, unreadOnly: false);

        Assert.Equal(1, page.TotalCount);
        Assert.Empty(page.Items);
        Assert.Equal(int.MaxValue, page.PageNumber);
        Assert.Equal(20, page.PageSize);
    }
}
