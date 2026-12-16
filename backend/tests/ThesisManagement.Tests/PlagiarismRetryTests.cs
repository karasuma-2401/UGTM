using System.Text.Json;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using UGTM.Modules.ThesisManagement.Application.Persistence;
using UGTM.Modules.ThesisManagement.Application.PlagiarismAI;
using UGTM.Modules.ThesisManagement.Application.PlagiarismAI.Dtos;
using UGTM.Modules.ThesisManagement.Application.PlagiarismAI.Handlers;
using UGTM.Modules.ThesisManagement.Application.Storage;
using UGTM.Modules.ThesisManagement.Domain.Entities;
using UGTM.Modules.ThesisManagement.Domain.Enums;
using Xunit;

namespace UGTM.Modules.ThesisManagement.Tests;

public sealed class PlagiarismRetryTests
{
    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task RetryChangesLocalStateOnlyAfterAiAccepts(bool accepted)
    {
        var jobId = Guid.NewGuid();
        var scan = FinalReportPlagiarismScan.Create(Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), 1, DateTime.UtcNow);
        scan.MarkQueued(jobId, DateTime.UtcNow);
        scan.MarkCompleted(.2, .8, 1, 10, 2, 0, 1, 0, "{}", DateTime.UtcNow);
        var ai = new FakeAi(accepted);
        var uow = new FakeUnitOfWork();
        var handler = new ExecutePlagiarismScanHandler(ai, null!, uow, Options.Create(new PlagiarismAiOptions()),
            NullLogger<ExecutePlagiarismScanHandler>.Instance);

        var result = await handler.RetryAsync(scan);

        Assert.Equal(accepted, result);
        Assert.Equal(jobId, ai.RequestedJob);
        Assert.Equal(jobId, scan.JobId);
        Assert.Equal(accepted ? PlagiarismScanStatus.Queued : PlagiarismScanStatus.Completed, scan.Status);
        Assert.Equal(accepted ? null : .2, scan.SimilarityCoverage);
        Assert.Equal(accepted ? 1 : 0, uow.Saves);
    }

    [Fact]
    public async Task Polling_queued_status_sets_NextCheckAfterUtc_with_bounded_backoff_between_15s_and_60s()
    {
        var jobId = Guid.NewGuid();
        var file = new SubmissionFile
        {
            Id = Guid.NewGuid(),
            EntityId = Guid.NewGuid(),
            EntityType = SubmissionEntityType.FinalReport,
            FileName = "report.pdf",
            FileExtension = ".pdf",
            ObjectKey = "reports/report.pdf",
            ContentType = "application/pdf",
            FileSize = 1024,
            UploadedAt = DateTime.UtcNow,
            UploadedBy = Guid.NewGuid()
        };
        var scan = FinalReportPlagiarismScan.Create(Guid.NewGuid(), file.EntityId, file.Id, 1, DateTime.UtcNow);
        typeof(FinalReportPlagiarismScan).GetProperty(nameof(FinalReportPlagiarismScan.SubmissionFile))!.SetValue(scan, file);

        var t0 = DateTime.UtcNow;
        scan.MarkQueued(jobId, t0, t0.AddSeconds(10));
        Assert.Equal(t0.AddSeconds(10), scan.NextCheckAfterUtc);

        var ai = new FakeAi(true) { PolledStatus = "queued" };
        var uow = new FakeUnitOfWork();
        var handler = new ExecutePlagiarismScanHandler(ai, null!, uow, Options.Create(new PlagiarismAiOptions()),
            NullLogger<ExecutePlagiarismScanHandler>.Instance);

        var beforePoll1 = DateTime.UtcNow;
        await handler.ExecuteAsync(scan);
        Assert.Equal(1, scan.AttemptCount);
        Assert.NotNull(scan.NextCheckAfterUtc);
        Assert.InRange(scan.NextCheckAfterUtc.Value, beforePoll1.AddSeconds(14), DateTime.UtcNow.AddSeconds(16));

        var beforePoll2 = DateTime.UtcNow;
        await handler.ExecuteAsync(scan);
        Assert.Equal(2, scan.AttemptCount);
        Assert.InRange(scan.NextCheckAfterUtc.Value, beforePoll2.AddSeconds(29), DateTime.UtcNow.AddSeconds(31));

        var beforePoll3 = DateTime.UtcNow;
        await handler.ExecuteAsync(scan);
        Assert.Equal(3, scan.AttemptCount);
        Assert.InRange(scan.NextCheckAfterUtc.Value, beforePoll3.AddSeconds(59), DateTime.UtcNow.AddSeconds(61));

        var beforePoll4 = DateTime.UtcNow;
        await handler.ExecuteAsync(scan);
        Assert.Equal(4, scan.AttemptCount);
        Assert.InRange(scan.NextCheckAfterUtc.Value, beforePoll4.AddSeconds(59), DateTime.UtcNow.AddSeconds(61));
    }

    [Fact]
    public async Task PendingSubmission_sets_initial_NextCheckAfterUtc_after_MarkQueued()
    {
        var file = new SubmissionFile
        {
            Id = Guid.NewGuid(),
            EntityId = Guid.NewGuid(),
            EntityType = SubmissionEntityType.FinalReport,
            FileName = "report.pdf",
            FileExtension = ".pdf",
            ObjectKey = "reports/report.pdf",
            ContentType = "application/pdf",
            FileSize = 1024,
            UploadedAt = DateTime.UtcNow,
            UploadedBy = Guid.NewGuid()
        };
        var scan = FinalReportPlagiarismScan.Create(Guid.NewGuid(), file.EntityId, file.Id, 1, DateTime.UtcNow);
        typeof(FinalReportPlagiarismScan).GetProperty(nameof(FinalReportPlagiarismScan.SubmissionFile))!.SetValue(scan, file);

        var ai = new FakeAi(true) { SubmittedJobId = Guid.NewGuid() };
        var handler = new ExecutePlagiarismScanHandler(
            ai,
            new StubStorage(),
            new FakeUnitOfWork(),
            Options.Create(new PlagiarismAiOptions()),
            NullLogger<ExecutePlagiarismScanHandler>.Instance);

        var before = DateTime.UtcNow;
        var accepted = await handler.ExecuteAsync(scan);

        Assert.True(accepted);
        Assert.Equal(PlagiarismScanStatus.Queued, scan.Status);
        Assert.NotNull(scan.NextCheckAfterUtc);
        Assert.InRange(scan.NextCheckAfterUtc.Value, before.AddSeconds(9), DateTime.UtcNow.AddSeconds(11));
    }

    private sealed class FakeUnitOfWork : IThesisUnitOfWork
    {
        public int Saves { get; private set; }
        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) { Saves++; return Task.FromResult(1); }
    }

    private sealed class StubStorage : IThesisSubmissionObjectStorage
    {
        public Task UploadAsync(ThesisSubmissionObjectWriteRequest request, Stream content, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task<Uri> CreateDownloadUriAsync(string objectKey, TimeSpan validFor, CancellationToken cancellationToken = default) => Task.FromResult(new Uri($"https://storage.test/{objectKey}"));
        public Task<Stream> OpenReadAsync(string objectKey, CancellationToken cancellationToken = default) => Task.FromResult<Stream>(new MemoryStream([1, 2, 3]));
        public Task<bool> ExistsAsync(string objectKey, CancellationToken cancellationToken = default) => Task.FromResult(true);
        public Task DeleteAsync(string objectKey, CancellationToken cancellationToken = default) => Task.CompletedTask;
    }

    private sealed class FakeAi(bool accepted) : IPlagiarismAiClient
    {
        public Guid? RequestedJob { get; private set; }
        public Guid SubmittedJobId { get; set; } = Guid.NewGuid();
        public string PolledStatus { get; set; } = "queued";
        public Task<bool> RetryJobAsync(Guid jobId, CancellationToken ct = default) { RequestedJob = jobId; return Task.FromResult(accepted); }
        public Task<ScanJobSubmissionResult> SubmitScanJobAsync(string corpusId, Guid submissionId, int version, Stream fileStream, string fileName, Guid? groupId = null, CancellationToken ct = default)
            => Task.FromResult(new ScanJobSubmissionResult(SubmittedJobId, "queued", true));
        public Task<PlagiarismJobStatusDto?> GetJobStatusAsync(Guid jobId, CancellationToken ct = default)
            => Task.FromResult<PlagiarismJobStatusDto?>(new PlagiarismJobStatusDto(jobId, "scan", PolledStatus, null, 0, 5, null, DateTime.UtcNow));
        public Task<JsonElement?> GetReportRawJsonAsync(Guid jobId, int schema = 3, int page = 1, int pageSize = 100, CancellationToken ct = default) => throw new NotImplementedException();
        public Task<ScanJobSubmissionResult> IndexCorpusDocumentAsync(string corpusId, string sourceId, int version, Stream fileStream, string fileName, Guid? groupId = null, CancellationToken ct = default) => throw new NotImplementedException();
        public Task<bool> CheckHealthAsync(CancellationToken ct = default) => throw new NotImplementedException();
    }
}
