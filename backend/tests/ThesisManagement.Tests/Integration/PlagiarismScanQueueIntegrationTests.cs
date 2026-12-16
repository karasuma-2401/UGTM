using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using UGTM.BuildingBlocks.Infrastructure.Persistence;
using UGTM.Modules.AcademicPeriods.Domain.Entities;
using UGTM.Modules.AcademicPeriods.Domain.Enums;
using UGTM.Modules.AcademicPeriods.Infrastructure.Persistence;
using UGTM.Modules.Identity.Domain.Entities;
using UGTM.Modules.Identity.Domain.Enums;
using UGTM.Modules.Identity.Infrastructure.Persistence;
using UGTM.Modules.ThesisManagement.Application.PlagiarismAI;
using UGTM.Modules.ThesisManagement.Application.PlagiarismAI.Dtos;
using UGTM.Modules.ThesisManagement.Application.PlagiarismAI.Handlers;
using UGTM.Modules.ThesisManagement.Application.Storage;
using UGTM.Modules.ThesisManagement.Domain.Entities;
using UGTM.Modules.ThesisManagement.Domain.Enums;
using UGTM.Modules.ThesisManagement.Domain.Repositories;
using UGTM.Modules.ThesisManagement.Infrastructure;
using UGTM.Modules.ThesisManagement.Infrastructure.Persistence;
using UGTM.Modules.TopicCatalog.Domain.Entities;
using UGTM.Modules.TopicCatalog.Domain.Enums;
using UGTM.Modules.TopicCatalog.Infrastructure.Persistence;

namespace UGTM.Modules.ThesisManagement.Tests.Integration;

[Collection(PostgreSqlCollection.Name)]
public sealed class PlagiarismScanQueueIntegrationTests(PostgreSqlFixture fixture)
{
    private ServiceProvider CreateProvider(IPlagiarismAiClient aiClient)
    {
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddDataProtection().UseEphemeralDataProtectionProvider();
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["DATABASE_CONNECTION_STRING"] = fixture.ConnectionString
        }).Build();

        new ThesisManagementModule().RegisterModule(services, configuration);
        services.RemoveAll<IPlagiarismAiClient>();
        services.AddSingleton(aiClient);
        services.RemoveAll<IThesisSubmissionObjectStorage>();
        services.AddSingleton<IThesisSubmissionObjectStorage>(new StubStorage());
        return services.BuildServiceProvider();
    }

    private async Task<(Guid UserId, Guid TopicId)> SeedTopicAsync(DateTime now)
    {
        var userId = Guid.NewGuid();
        var batchId = Guid.NewGuid();
        var topicId = Guid.NewGuid();

        var idOpts = new DbContextOptionsBuilder<IdentityDbContext>();
        DatabaseOptions.Configure(idOpts, fixture.ConnectionString);
        await using (var identity = new IdentityDbContext(idOpts.Options))
        {
            identity.Users.Add(User.Create(
                userId, $"scan-{userId:N}@uit.edu.vn", $"SCAN-{userId:N}@UIT.EDU.VN",
                "Scan Test User", null, null, null, AccountStatus.Active, now));
            await identity.SaveChangesAsync();
        }

        var acOpts = new DbContextOptionsBuilder<AcademicPeriodsDbContext>();
        DatabaseOptions.Configure(acOpts, fixture.ConnectionString);
        await using (var academic = new AcademicPeriodsDbContext(acOpts.Options))
        {
            var template = await academic.ScheduleTemplateVersions
                .Include(x => x.StageDefinitions)
                .AsNoTracking()
                .SingleAsync(x => x.Status == ConfigurationVersionStatus.Active);
            var startDate = new DateOnly(2026, 9, 1);
            var schedule = template.Materialize(startDate);
            var batch = KltnBatch.Create(
                batchId, "Plagiarism Queue Batch", "2026-2027", 1,
                startDate, schedule[^1].EndDate, template, userId, now);
            academic.KltnBatches.Add(batch);
            await academic.SaveChangesAsync();
        }

        var topOpts = new DbContextOptionsBuilder<TopicCatalogDbContext>();
        DatabaseOptions.Configure(topOpts, fixture.ConnectionString);
        await using (var topics = new TopicCatalogDbContext(topOpts.Options))
        {
            topics.Topics.Add(new Topic
            {
                Id = topicId,
                BatchId = batchId,
                AdvisorId = userId,
                TitleVi = "Đề tài kiểm thử hàng đợi đạo văn",
                Status = TopicStatus.Published,
                StudentNumber = 2,
                CreatedAt = now
            });
            await topics.SaveChangesAsync();
        }

        return (userId, topicId);
    }

    [Fact]
    public async Task Queued_scans_larger_than_batch_limit_do_not_starve_newer_pending_submissions()
    {
        await fixture.ResetToMigratedAsync();
        var ai = new QueuedAiClient();
        await using var provider = CreateProvider(ai);

        var t0 = DateTime.UtcNow.AddMinutes(-20);
        var (uploaderId, topicId) = await SeedTopicAsync(t0);
        var queuedIds = new List<Guid>();
        var pendingIds = new List<Guid>();

        await using (var seedScope = provider.CreateAsyncScope())
        {
            var db = seedScope.ServiceProvider.GetRequiredService<ThesisManagementDbContext>();

            for (var i = 0; i < 5; i++)
            {
                var group = new StudentGroup(Guid.NewGuid(), topicId, t0.AddSeconds(i));
                var report = FinalReport.CreateSubmitted(Guid.NewGuid(), group.Id, FinalReportVersionType.InitialFinal, t0.AddSeconds(i));
                var file = CreatePdf(report.Id, $"queued_{i}.pdf", uploaderId, t0.AddSeconds(i));
                var scan = FinalReportPlagiarismScan.Create(Guid.NewGuid(), report.Id, file.Id, 1, t0.AddSeconds(i));
                scan.MarkQueued(Guid.NewGuid(), t0.AddSeconds(i)); // older queued jobs without future NextCheckAfterUtc yet

                db.StudentGroups.Add(group);
                db.FinalReports.Add(report);
                db.SubmissionFiles.Add(file);
                db.FinalReportPlagiarismScans.Add(scan);
                queuedIds.Add(scan.Id);
            }

            for (var i = 0; i < 2; i++)
            {
                var group = new StudentGroup(Guid.NewGuid(), topicId, t0.AddMinutes(5 + i));
                var report = FinalReport.CreateSubmitted(Guid.NewGuid(), group.Id, FinalReportVersionType.InitialFinal, t0.AddMinutes(5 + i));
                var file = CreatePdf(report.Id, $"pending_{i}.pdf", uploaderId, t0.AddMinutes(5 + i));
                var scan = FinalReportPlagiarismScan.Create(Guid.NewGuid(), report.Id, file.Id, 1, t0.AddMinutes(5 + i));

                db.StudentGroups.Add(group);
                db.FinalReports.Add(report);
                db.SubmissionFiles.Add(file);
                db.FinalReportPlagiarismScans.Add(scan);
                pendingIds.Add(scan.Id);
            }

            await db.SaveChangesAsync();
        }

        // Batch limit = 3 (smaller than the 5 queued scans).
        // Tick 1: picks 3 queued scans and advances their NextCheckAfterUtc into the future.
        await using (var tick1 = provider.CreateAsyncScope())
        {
            var repo = tick1.ServiceProvider.GetRequiredService<IFinalReportPlagiarismScanRepository>();
            var executor = tick1.ServiceProvider.GetRequiredService<ExecutePlagiarismScanHandler>();
            var batch1 = await repo.GetActiveOrPendingScansAsync(limit: 3);
            Assert.Equal(3, batch1.Count);
            foreach (var scan in batch1)
            {
                await executor.ExecuteAsync(scan);
                Assert.True(scan.NextCheckAfterUtc > DateTime.UtcNow.AddSeconds(5));
            }
        }

        // Tick 2: deferred 3 queued scans are skipped, remaining 2 queued scans + 1st PendingSubmission are selected!
        await using (var tick2 = provider.CreateAsyncScope())
        {
            var repo = tick2.ServiceProvider.GetRequiredService<IFinalReportPlagiarismScanRepository>();
            var executor = tick2.ServiceProvider.GetRequiredService<ExecutePlagiarismScanHandler>();
            var batch2 = await repo.GetActiveOrPendingScansAsync(limit: 3);
            Assert.Equal(3, batch2.Count);
            Assert.Contains(batch2, s => s.Id == pendingIds[0]);
            foreach (var scan in batch2)
            {
                await executor.ExecuteAsync(scan);
            }
        }

        // Tick 3: 2nd PendingSubmission is now selected cleanly!
        await using (var tick3 = provider.CreateAsyncScope())
        {
            var repo = tick3.ServiceProvider.GetRequiredService<IFinalReportPlagiarismScanRepository>();
            var executor = tick3.ServiceProvider.GetRequiredService<ExecutePlagiarismScanHandler>();
            var batch3 = await repo.GetActiveOrPendingScansAsync(limit: 3);
            var remainingPending = Assert.Single(batch3);
            Assert.Equal(pendingIds[1], remainingPending.Id);
            await executor.ExecuteAsync(remainingPending);
        }

        await using (var verifyScope = provider.CreateAsyncScope())
        {
            var db = verifyScope.ServiceProvider.GetRequiredService<ThesisManagementDbContext>();
            var bothPending = await db.FinalReportPlagiarismScans
                .AsNoTracking()
                .Where(s => pendingIds.Contains(s.Id))
                .ToListAsync();
            Assert.All(bothPending, s =>
            {
                Assert.Equal(PlagiarismScanStatus.Queued, s.Status);
                Assert.NotNull(s.JobId);
            });
        }
    }

    private static SubmissionFile CreatePdf(Guid reportId, string name, Guid uploaderId, DateTime uploadedAt)
        => new()
        {
            Id = Guid.NewGuid(),
            EntityType = SubmissionEntityType.FinalReport,
            EntityId = reportId,
            VersionNo = 1,
            FileName = name,
            ObjectKey = $"reports/{reportId:N}/{name}",
            ContentType = "application/pdf",
            ChecksumSha256 = new string('a', 64),
            FileSize = 2048,
            FileExtension = ".pdf",
            UploadedBy = uploaderId,
            UploadedAt = uploadedAt
        };

    private sealed class StubStorage : IThesisSubmissionObjectStorage
    {
        public Task UploadAsync(ThesisSubmissionObjectWriteRequest request, Stream content, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task<Uri> CreateDownloadUriAsync(string objectKey, TimeSpan validFor, CancellationToken cancellationToken = default) => Task.FromResult(new Uri($"https://storage.test/{objectKey}"));
        public Task<Stream> OpenReadAsync(string objectKey, CancellationToken cancellationToken = default) => Task.FromResult<Stream>(new MemoryStream([1, 2, 3]));
        public Task<bool> ExistsAsync(string objectKey, CancellationToken cancellationToken = default) => Task.FromResult(true);
        public Task DeleteAsync(string objectKey, CancellationToken cancellationToken = default) => Task.CompletedTask;
    }

    private sealed class QueuedAiClient : IPlagiarismAiClient
    {
        public Task<ScanJobSubmissionResult> SubmitScanJobAsync(string corpusId, Guid submissionId, int version, Stream fileStream, string fileName, Guid? groupId = null, CancellationToken ct = default)
            => Task.FromResult(new ScanJobSubmissionResult(Guid.NewGuid(), "queued", true));

        public Task<PlagiarismJobStatusDto?> GetJobStatusAsync(Guid jobId, CancellationToken ct = default)
            => Task.FromResult<PlagiarismJobStatusDto?>(new PlagiarismJobStatusDto(jobId, "scan", "queued", null, 0, 5, null, DateTime.UtcNow));

        public Task<JsonElement?> GetReportRawJsonAsync(Guid jobId, int schema = 3, int page = 1, int pageSize = 100, CancellationToken ct = default) => Task.FromResult<JsonElement?>(null);
        public Task<ScanJobSubmissionResult> IndexCorpusDocumentAsync(string corpusId, string sourceId, int version, Stream fileStream, string fileName, Guid? groupId = null, CancellationToken ct = default) => throw new NotImplementedException();
        public Task<bool> RetryJobAsync(Guid jobId, CancellationToken ct = default) => Task.FromResult(true);
        public Task<bool> CheckHealthAsync(CancellationToken ct = default) => Task.FromResult(true);
    }
}
