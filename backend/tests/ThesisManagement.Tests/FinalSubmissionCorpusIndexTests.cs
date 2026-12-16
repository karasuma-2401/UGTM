using System.Net;
using System.Reflection;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using UGTM.Modules.Identity.Contracts.Authorization;
using UGTM.Modules.ThesisManagement.Application.FinalSubmissions;
using UGTM.Modules.ThesisManagement.Application.Persistence;
using UGTM.Modules.ThesisManagement.Application.PlagiarismAI;
using UGTM.Modules.ThesisManagement.Application.PlagiarismAI.Dtos;
using UGTM.Modules.ThesisManagement.Application.PlagiarismAI.Handlers;
using UGTM.Modules.ThesisManagement.Application.Storage;
using UGTM.Modules.ThesisManagement.Domain.Entities;
using UGTM.Modules.ThesisManagement.Domain.Enums;
using UGTM.Modules.ThesisManagement.Domain.Repositories;
using UGTM.Modules.ThesisManagement.Infrastructure.PlagiarismAI;
using Xunit;

namespace UGTM.Modules.ThesisManagement.Tests;

public sealed class FinalSubmissionCorpusIndexTests
{
    private static readonly Regex AiSafeKeyRegex = new("^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$", RegexOptions.Compiled);

    [Fact]
    public async Task ExecuteAsync_Submits_Pending_Entry_With_Safe_SourceId_And_Transitions_To_Completed()
    {
        var submissionId = Guid.NewGuid();
        var packageId = Guid.NewGuid();
        var fileId = Guid.NewGuid();
        var jobId = Guid.NewGuid();

        var entry = FinalSubmissionCorpusIndex.Create(
            Guid.NewGuid(),
            submissionId,
            packageId,
            fileId,
            versionNo: 2,
            corpusId: "uit-kltn-library-v1",
            createdAtUtc: DateTime.UtcNow);
        AttachFile(entry, CreateFile(fileId, submissionId, 2, "kltn-final.docx", ".docx", "final/kltn.docx"));

        var ai = new FakePlagiarismAiClient
        {
            NextIndexResult = new ScanJobSubmissionResult(jobId, "queued", IsSuccess: true),
            NextJobStatus = new PlagiarismJobStatusDto(jobId, "index", "completed", null, 1, 5, null, DateTime.UtcNow)
        };
        var storage = new FakeObjectStorage();
        var uow = new FakeUnitOfWork();
        var handler = new ExecuteFinalSubmissionCorpusIndexHandler(
            ai,
            storage,
            uow,
            Options.Create(new PlagiarismAiOptions()),
            NullLogger<ExecuteFinalSubmissionCorpusIndexHandler>.Instance);

        // 1. PendingSubmission -> Queued
        var submitted = await handler.ExecuteAsync(entry);
        Assert.True(submitted);
        Assert.Equal(PlagiarismScanStatus.Queued, entry.Status);
        Assert.Equal(jobId, entry.JobId);
        Assert.Equal("uit-kltn-library-v1", ai.LastCorpusId);
        Assert.Equal($"final-submission-{submissionId:D}", ai.LastSourceId);
        Assert.Matches(AiSafeKeyRegex, ai.LastSourceId!);
        Assert.Equal(2, ai.LastVersion);
        Assert.Equal("kltn-final.docx", ai.LastFileName);

        // 2. Queued -> Completed
        var completed = await handler.ExecuteAsync(entry);
        Assert.True(completed);
        Assert.Equal(PlagiarismScanStatus.Completed, entry.Status);
        Assert.NotNull(entry.CompletedAtUtc);
        Assert.Equal(2, uow.Saves);
    }

    [Fact]
    public async Task ExecuteAsync_Applies_Backoff_Without_Failing_When_Ai_Service_Is_Unavailable()
    {
        var submissionId = Guid.NewGuid();
        var fileId = Guid.NewGuid();
        var entry = FinalSubmissionCorpusIndex.Create(
            Guid.NewGuid(),
            submissionId,
            Guid.NewGuid(),
            fileId,
            versionNo: 1,
            corpusId: "uit-kltn-library-v1",
            createdAtUtc: DateTime.UtcNow);
        AttachFile(entry, CreateFile(fileId, submissionId, 1, "kltn.docx", ".docx", "final/kltn.docx"));

        var ai = new FakePlagiarismAiClient
        {
            NextIndexResult = new ScanJobSubmissionResult(Guid.Empty, "unavailable", false, "AI_SERVICE_UNAVAILABLE", "Offline")
        };
        var handler = new ExecuteFinalSubmissionCorpusIndexHandler(
            ai,
            new FakeObjectStorage(),
            new FakeUnitOfWork(),
            Options.Create(new PlagiarismAiOptions()),
            NullLogger<ExecuteFinalSubmissionCorpusIndexHandler>.Instance);

        var ok = await handler.ExecuteAsync(entry);

        Assert.False(ok);
        Assert.Equal(PlagiarismScanStatus.PendingSubmission, entry.Status);
        Assert.Equal(1, entry.AttemptCount);
        Assert.Equal("AI_SERVICE_UNAVAILABLE", entry.ErrorCode);
        Assert.NotNull(entry.NextCheckAfterUtc);
        Assert.True(entry.NextCheckAfterUtc > DateTime.UtcNow);
    }

    [Fact]
    public async Task ExecuteAsync_Marks_Failed_With_StorageObjectNotFound_When_File_Missing_In_Storage()
    {
        var submissionId = Guid.NewGuid();
        var fileId = Guid.NewGuid();
        var entry = FinalSubmissionCorpusIndex.Create(
            Guid.NewGuid(),
            submissionId,
            Guid.NewGuid(),
            fileId,
            versionNo: 1,
            corpusId: "uit-kltn-library-v1",
            createdAtUtc: DateTime.UtcNow);
        AttachFile(entry, CreateFile(fileId, submissionId, 1, "missing.docx", ".docx", "final/missing.docx"));

        var uow = new FakeUnitOfWork();
        var handler = new ExecuteFinalSubmissionCorpusIndexHandler(
            new FakePlagiarismAiClient(),
            new MissingFileObjectStorage(),
            uow,
            Options.Create(new PlagiarismAiOptions()),
            NullLogger<ExecuteFinalSubmissionCorpusIndexHandler>.Instance);

        var ok = await handler.ExecuteAsync(entry);

        Assert.False(ok);
        Assert.Equal(PlagiarismScanStatus.Failed, entry.Status);
        Assert.Equal("STORAGE_OBJECT_NOT_FOUND", entry.ErrorCode);
        Assert.Equal(1, uow.Saves);
    }

    [Fact]
    public async Task RecoverMissingStorageEntriesAsync_Requeues_Only_Entries_Whose_Files_Exist_Locally()
    {
        var nowUtc = DateTime.UtcNow;
        var existingSubmissionId = Guid.NewGuid();
        var missingSubmissionId = Guid.NewGuid();
        var existingFileId = Guid.NewGuid();
        var missingFileId = Guid.NewGuid();

        var existingEntry = FinalSubmissionCorpusIndex.Create(
            Guid.NewGuid(),
            existingSubmissionId,
            Guid.NewGuid(),
            existingFileId,
            versionNo: 1,
            corpusId: "uit-kltn-library-v1",
            createdAtUtc: nowUtc.AddMinutes(-10),
            workerPartition: "machine-a");
        AttachFile(existingEntry, CreateFile(existingFileId, existingSubmissionId, 1, "found.docx", ".docx", "final/found.docx"));
        existingEntry.MarkFailed("STORAGE_OBJECT_NOT_FOUND", "Missing on machine-a", nowUtc.AddMinutes(-5));

        var missingEntry = FinalSubmissionCorpusIndex.Create(
            Guid.NewGuid(),
            missingSubmissionId,
            Guid.NewGuid(),
            missingFileId,
            versionNo: 1,
            corpusId: "uit-kltn-library-v1",
            createdAtUtc: nowUtc.AddMinutes(-10),
            workerPartition: "machine-a");
        AttachFile(missingEntry, CreateFile(missingFileId, missingSubmissionId, 1, "still-missing.docx", ".docx", "final/still-missing.docx"));
        missingEntry.MarkFailed("STORAGE_OBJECT_NOT_FOUND", "Missing on machine-a", nowUtc.AddMinutes(-5));

        var uow = new FakeUnitOfWork();
        var storage = new SelectiveExistsObjectStorage(["final/found.docx"]);
        var handler = new ExecuteFinalSubmissionCorpusIndexHandler(
            new FakePlagiarismAiClient(),
            storage,
            uow,
            Options.Create(new PlagiarismAiOptions { WorkerPartition = "machine-b" }),
            NullLogger<ExecuteFinalSubmissionCorpusIndexHandler>.Instance);

        var recovered = await handler.RecoverMissingStorageEntriesAsync([existingEntry, missingEntry]);

        Assert.Equal(1, recovered);
        Assert.Equal(PlagiarismScanStatus.PendingSubmission, existingEntry.Status);
        Assert.Equal("machine-b", existingEntry.WorkerPartition);
        Assert.Null(existingEntry.ErrorCode);
        Assert.Equal(PlagiarismScanStatus.Failed, missingEntry.Status);
        Assert.Equal("STORAGE_OBJECT_NOT_FOUND", missingEntry.ErrorCode);
        Assert.Equal("machine-a", missingEntry.WorkerPartition);
        Assert.Equal(1, uow.Saves);
    }

    [Fact]
    public async Task ExecuteAsync_Handles_WaitingForCompute_And_GpuExhausted_ComputeUnavailable()
    {
        var submissionId = Guid.NewGuid();
        var fileId = Guid.NewGuid();
        var jobId = Guid.NewGuid();
        var entry = FinalSubmissionCorpusIndex.Create(
            Guid.NewGuid(),
            submissionId,
            Guid.NewGuid(),
            fileId,
            versionNo: 1,
            corpusId: "uit-kltn-library-v1",
            createdAtUtc: DateTime.UtcNow);
        AttachFile(entry, CreateFile(fileId, submissionId, 1, "kltn.docx", ".docx", "final/kltn.docx"));
        entry.MarkQueued(jobId, DateTime.UtcNow);

        var ai = new FakePlagiarismAiClient
        {
            NextJobStatus = new PlagiarismJobStatusDto(jobId, "index", "waiting_for_compute", null, 2, 5, DateTime.UtcNow.AddMinutes(2), DateTime.UtcNow)
        };
        var handler = new ExecuteFinalSubmissionCorpusIndexHandler(
            ai,
            new FakeObjectStorage(),
            new FakeUnitOfWork(),
            Options.Create(new PlagiarismAiOptions()),
            NullLogger<ExecuteFinalSubmissionCorpusIndexHandler>.Instance);

        await handler.ExecuteAsync(entry);
        Assert.Equal(PlagiarismScanStatus.WaitingForCompute, entry.Status);
        Assert.NotNull(entry.NextCheckAfterUtc);

        ai.NextJobStatus = new PlagiarismJobStatusDto(jobId, "index", "failed", "GPU_UNAVAILABLE_EXHAUSTED", 5, 5, null, DateTime.UtcNow);
        await handler.ExecuteAsync(entry);
        Assert.Equal(PlagiarismScanStatus.ComputeUnavailable, entry.Status);
        Assert.Equal("GPU_UNAVAILABLE_EXHAUSTED", entry.ErrorCode);
    }

    [Fact]
    public async Task BackfillArchivedCorpusIndexHandler_Enqueues_Docx_For_Archived_Submissions_And_Rejects_Student()
    {
        var submissionId = Guid.NewGuid();
        var packageId = Guid.NewGuid();
        var pdfId = Guid.NewGuid();
        var docxId = Guid.NewGuid();
        var nowUtc = new DateTime(2026, 12, 1, 8, 0, 0, DateTimeKind.Utc);

        var submission = new FinalSubmission
        {
            Id = submissionId,
            GroupId = Guid.NewGuid(),
            Status = FinalSubmissionStatus.ArchiveConfirmed,
            CurrentVersionNo = 1,
            CurrentPackageId = packageId,
            IsLegacy = false,
            SubmittedAtUtc = nowUtc.AddDays(-2),
            ArchivedConfirmedAt = nowUtc.AddDays(-1)
        };

        var graph = new FinalSubmissionPackageGraph(
            [new FinalSubmissionPackage { Id = packageId, SubmissionId = submissionId, VersionNo = 1 }],
            [
                new FinalSubmissionPackageFile { PackageId = packageId, SubmissionId = submissionId, VersionNo = 1, FileRole = "ThesisPdf", SubmissionFileId = pdfId },
                new FinalSubmissionPackageFile { PackageId = packageId, SubmissionId = submissionId, VersionNo = 1, FileRole = "ThesisDocx", SubmissionFileId = docxId }
            ],
            [
                CreateFile(pdfId, submissionId, 1, "kltn.pdf", ".pdf", "final/kltn.pdf"),
                CreateFile(docxId, submissionId, 1, "kltn.docx", ".docx", "final/kltn.docx")
            ],
            []);

        var store = new FakeFinalSubmissionStore(submission, graph);
        var repo = new FakeCorpusIndexRepository([submissionId]);
        var uow = new FakeUnitOfWork();

        // Student must be rejected
        var studentHandler = new BackfillArchivedCorpusIndexHandler(
            store, repo, uow, Options.Create(new PlagiarismAiOptions()),
            new FakeCurrentUser(Guid.NewGuid(), ["Student"], []),
            new FixedTimeProvider(nowUtc),
            NullLogger<BackfillArchivedCorpusIndexHandler>.Instance);
        var denied = await studentHandler.HandleAsync(new BackfillArchivedCorpusIndexCommand(50));
        Assert.True(denied.IsFailure);
        Assert.Equal(PlagiarismScanErrors.AccessDenied.Code, denied.Error.Code);

        // Faculty with manage permission succeeds and selects DOCX over PDF
        var facultyHandler = new BackfillArchivedCorpusIndexHandler(
            store, repo, uow, Options.Create(new PlagiarismAiOptions { DefaultCorpus = "uit-kltn-library-v1" }),
            new FakeCurrentUser(Guid.NewGuid(), ["Faculty"], [PermissionCodes.ThesisFinalSubmissionsManage]),
            new FixedTimeProvider(nowUtc),
            NullLogger<BackfillArchivedCorpusIndexHandler>.Instance);
        var result = await facultyHandler.HandleAsync(new BackfillArchivedCorpusIndexCommand(50));

        Assert.True(result.IsSuccess);
        Assert.Equal(1, result.Value.EnqueuedCount);
        var created = Assert.Single(repo.Added);
        Assert.Equal(submissionId, created.FinalSubmissionId);
        Assert.Equal(docxId, created.SubmissionFileId);
        Assert.Equal(PlagiarismScanStatus.PendingSubmission, created.Status);
        Assert.Equal(1, uow.Saves);
    }

    [Fact]
    public async Task RetryFinalSubmissionCorpusIndexHandler_Creates_Entry_If_Missing_Or_Retries_Failed_Entry()
    {
        var submissionId = Guid.NewGuid();
        var packageId = Guid.NewGuid();
        var docxId = Guid.NewGuid();
        var nowUtc = new DateTime(2026, 12, 1, 9, 0, 0, DateTimeKind.Utc);

        var submission = new FinalSubmission
        {
            Id = submissionId,
            GroupId = Guid.NewGuid(),
            Status = FinalSubmissionStatus.ArchiveConfirmed,
            CurrentVersionNo = 1,
            CurrentPackageId = packageId,
            IsLegacy = false
        };
        var graph = new FinalSubmissionPackageGraph(
            [new FinalSubmissionPackage { Id = packageId, SubmissionId = submissionId, VersionNo = 1 }],
            [new FinalSubmissionPackageFile { PackageId = packageId, SubmissionId = submissionId, VersionNo = 1, FileRole = "ThesisDocx", SubmissionFileId = docxId }],
            [CreateFile(docxId, submissionId, 1, "kltn.docx", ".docx", "final/kltn.docx")],
            []);

        var store = new FakeFinalSubmissionStore(submission, graph);
        var repo = new FakeCorpusIndexRepository([]);
        var uow = new FakeUnitOfWork();
        var ai = new FakePlagiarismAiClient { RetryAccepted = true };
        var executeHandler = new ExecuteFinalSubmissionCorpusIndexHandler(
            ai, new FakeObjectStorage(), uow, Options.Create(new PlagiarismAiOptions()),
            NullLogger<ExecuteFinalSubmissionCorpusIndexHandler>.Instance);

        var retryHandler = new RetryFinalSubmissionCorpusIndexHandler(
            store, repo, executeHandler, uow,
            Options.Create(new PlagiarismAiOptions()),
            new FakeCurrentUser(Guid.NewGuid(), ["Admin"], []),
            new FixedTimeProvider(nowUtc));

        // 1. Missing entry -> creates a new PendingSubmission entry
        var createdResult = await retryHandler.HandleAsync(submissionId);
        Assert.True(createdResult.IsSuccess);
        Assert.Equal("PendingSubmission", createdResult.Value.Status);
        Assert.Single(repo.Added);

        // 2. Active entry -> Conflict
        var conflictResult = await retryHandler.HandleAsync(submissionId);
        Assert.True(conflictResult.IsFailure);
        Assert.Equal("CorpusIndex.AlreadyInProgress", conflictResult.Error.Code);

        // 3. ComputeUnavailable with JobId -> calls RetryJobAsync and requeues
        var jobId = Guid.NewGuid();
        repo.Added[0].MarkQueued(jobId, nowUtc);
        repo.Added[0].MarkComputeUnavailable(nowUtc, "GPU_UNAVAILABLE_EXHAUSTED", "Timeout");

        var retriedResult = await retryHandler.HandleAsync(submissionId);
        Assert.True(retriedResult.IsSuccess);
        Assert.Equal("Queued", retriedResult.Value.Status);
        Assert.Equal(jobId, ai.RetriedJobId);
    }

    [Theory]
    [InlineData(HttpStatusCode.ServiceUnavailable, "AI_SERVICE_UNAVAILABLE")]
    [InlineData(HttpStatusCode.InsufficientStorage, "DATABASE_CAPACITY_LIMIT")]
    [InlineData(HttpStatusCode.UnsupportedMediaType, "UNSUPPORTED_FILE_FORMAT")]
    [InlineData(HttpStatusCode.Conflict, "VERSION_CONFLICT")]
    public async Task PlagiarismAiClient_IndexCorpusDocumentAsync_Maps_Error_Status_Codes(
        HttpStatusCode statusCode,
        string expectedErrorCode)
    {
        var httpClient = new HttpClient(new StubHttpMessageHandler(_ => new HttpResponseMessage(statusCode)
        {
            Content = new StringContent("error", Encoding.UTF8, "text/plain")
        }))
        {
            BaseAddress = new Uri("http://localhost:8000")
        };

        var client = new PlagiarismAiClient(httpClient, NullLogger<PlagiarismAiClient>.Instance);
        await using var stream = new MemoryStream(Encoding.UTF8.GetBytes("dummy"));
        var result = await client.IndexCorpusDocumentAsync(
            "uit-kltn-library-v1",
            $"final-submission-{Guid.NewGuid():D}",
            1,
            stream,
            "thesis.docx");

        Assert.False(result.IsSuccess);
        Assert.Equal(expectedErrorCode, result.ErrorCode);
    }

    private static SubmissionFile CreateFile(Guid id, Guid entityId, int versionNo, string fileName, string ext, string objectKey)
        => new()
        {
            Id = id,
            EntityType = SubmissionEntityType.FinalSubmission,
            EntityId = entityId,
            VersionNo = versionNo,
            FileName = fileName,
            FileExtension = ext,
            ObjectKey = objectKey,
            ContentType = ext == ".docx"
                ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                : "application/pdf",
            FileSize = 1024,
            UploadedBy = Guid.NewGuid(),
            UploadedAt = DateTime.UtcNow
        };

    private static void AttachFile(FinalSubmissionCorpusIndex entry, SubmissionFile file)
    {
        typeof(FinalSubmissionCorpusIndex)
            .GetProperty(nameof(FinalSubmissionCorpusIndex.SubmissionFile), BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic)!
            .SetValue(entry, file);
    }

    private sealed class FixedTimeProvider(DateTime utcNow) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => new(utcNow, TimeSpan.Zero);
    }

    private sealed class FakeUnitOfWork : IThesisUnitOfWork
    {
        public int Saves { get; private set; }
        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            Saves++;
            return Task.FromResult(1);
        }
    }

    private sealed class FakeObjectStorage : IThesisSubmissionObjectStorage
    {
        public Task UploadAsync(ThesisSubmissionObjectWriteRequest request, Stream content, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task<Uri> CreateDownloadUriAsync(string objectKey, TimeSpan validFor, CancellationToken cancellationToken = default) => Task.FromResult(new Uri("http://localhost/file"));
        public Task<Stream> OpenReadAsync(string objectKey, CancellationToken cancellationToken = default) => Task.FromResult<Stream>(new MemoryStream(Encoding.UTF8.GetBytes("thesis content")));
        public Task DeleteAsync(string objectKey, CancellationToken cancellationToken = default) => Task.CompletedTask;
    }

    private sealed class MissingFileObjectStorage : IThesisSubmissionObjectStorage
    {
        public Task UploadAsync(ThesisSubmissionObjectWriteRequest request, Stream content, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task<Uri> CreateDownloadUriAsync(string objectKey, TimeSpan validFor, CancellationToken cancellationToken = default) => Task.FromResult(new Uri("http://localhost/file"));
        public Task<Stream> OpenReadAsync(string objectKey, CancellationToken cancellationToken = default) => throw new FileNotFoundException("Missing object", objectKey);
        public Task DeleteAsync(string objectKey, CancellationToken cancellationToken = default) => Task.CompletedTask;
    }

    private sealed class SelectiveExistsObjectStorage(IEnumerable<string> existingKeys) : IThesisSubmissionObjectStorage
    {
        private readonly HashSet<string> _existing = new(existingKeys, StringComparer.Ordinal);
        public Task UploadAsync(ThesisSubmissionObjectWriteRequest request, Stream content, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task<Uri> CreateDownloadUriAsync(string objectKey, TimeSpan validFor, CancellationToken cancellationToken = default) => Task.FromResult(new Uri("http://localhost/file"));
        public Task<bool> ExistsAsync(string objectKey, CancellationToken cancellationToken = default) => Task.FromResult(_existing.Contains(objectKey));
        public Task DeleteAsync(string objectKey, CancellationToken cancellationToken = default) => Task.CompletedTask;
    }

    private sealed class FakePlagiarismAiClient : IPlagiarismAiClient
    {
        public ScanJobSubmissionResult NextIndexResult { get; set; } = new(Guid.NewGuid(), "queued", true);
        public PlagiarismJobStatusDto? NextJobStatus { get; set; }
        public bool RetryAccepted { get; set; } = true;
        public string? LastCorpusId { get; private set; }
        public string? LastSourceId { get; private set; }
        public int LastVersion { get; private set; }
        public string? LastFileName { get; private set; }
        public Guid? RetriedJobId { get; private set; }

        public Task<ScanJobSubmissionResult> IndexCorpusDocumentAsync(string corpusId, string sourceId, int version, Stream fileStream, string fileName, Guid? groupId = null, CancellationToken ct = default)
        {
            LastCorpusId = corpusId;
            LastSourceId = sourceId;
            LastVersion = version;
            LastFileName = fileName;
            return Task.FromResult(NextIndexResult);
        }

        public Task<PlagiarismJobStatusDto?> GetJobStatusAsync(Guid jobId, CancellationToken ct = default)
            => Task.FromResult(NextJobStatus);

        public Task<bool> RetryJobAsync(Guid jobId, CancellationToken ct = default)
        {
            RetriedJobId = jobId;
            return Task.FromResult(RetryAccepted);
        }

        public Task<ScanJobSubmissionResult> SubmitScanJobAsync(string corpusId, Guid submissionId, int version, Stream fileStream, string fileName, Guid? groupId = null, CancellationToken ct = default)
            => throw new NotImplementedException();

        public Task<JsonElement?> GetReportRawJsonAsync(Guid jobId, int schema = 3, int page = 1, int pageSize = 100, CancellationToken ct = default)
            => throw new NotImplementedException();

        public Task<bool> CheckHealthAsync(CancellationToken ct = default) => Task.FromResult(true);
    }

    private sealed class FakeFinalSubmissionStore(FinalSubmission submission, FinalSubmissionPackageGraph graph) : IFinalSubmissionStore
    {
        public Task<FinalSubmission?> GetByIdAsync(Guid id, CancellationToken token)
            => Task.FromResult(id == submission.Id ? submission : null);
        public Task<FinalSubmissionPackageGraph> GetPackagesAsync(Guid submissionId, CancellationToken token)
            => Task.FromResult(graph);
        public Task<StudentGroup?> GetGroupAsync(Guid groupId, bool locked, CancellationToken token) => throw new NotImplementedException();
        public Task<FinalSubmission?> GetByGroupAsync(Guid groupId, bool locked, CancellationToken token) => throw new NotImplementedException();
        public Task<FinalSubmissionPackageGraph> LockCurrentPackageAsync(Guid submissionId, Guid packageId, CancellationToken token) => throw new NotImplementedException();
        public Task<IReadOnlyDictionary<Guid, Guid>> GetGroupTopicsAsync(IReadOnlyCollection<Guid> groupIds, CancellationToken token) => throw new NotImplementedException();
        public Task<(IReadOnlyList<FinalSubmission> Rows, int Count)> ListAsync(IReadOnlyCollection<Guid> topicIds, Guid? groupId, string? status, int page, int size, CancellationToken token) => throw new NotImplementedException();
        public Task KeyLockAsync(Guid actor, string operation, Guid key, CancellationToken token) => throw new NotImplementedException();
        public Task<FinalSubmissionIdempotency?> GetReceiptAsync(Guid actor, string operation, Guid key, CancellationToken token) => throw new NotImplementedException();
        public void Add(FinalSubmission s) => throw new NotImplementedException();
        public void Add(FinalSubmissionPackage package, IReadOnlyList<SubmissionFile> files, IReadOnlyList<FinalSubmissionPackageFile> links) => throw new NotImplementedException();
        public void Add(FinalSubmissionIdempotency receipt) => throw new NotImplementedException();
        public void Add(FinalSubmissionReview review) => throw new NotImplementedException();
        public Task CreateAttemptAsync(FinalSubmissionUploadAttempt attempt, CancellationToken token) => throw new NotImplementedException();
        public Task<FinalSubmissionUploadAttempt?> LockAttemptAsync(Guid attemptId, CancellationToken token) => throw new NotImplementedException();
    }

    private sealed class FakeCorpusIndexRepository(IReadOnlyList<Guid> archivedWithoutIndex) : IFinalSubmissionCorpusIndexRepository
    {
        public List<FinalSubmissionCorpusIndex> Added { get; } = [];

        public Task<FinalSubmissionCorpusIndex?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
            => Task.FromResult(Added.FirstOrDefault(x => x.Id == id));

        public Task<FinalSubmissionCorpusIndex?> GetLatestBySubmissionIdAsync(Guid finalSubmissionId, CancellationToken cancellationToken = default)
            => Task.FromResult(Added.Where(x => x.FinalSubmissionId == finalSubmissionId).OrderByDescending(x => x.VersionNo).FirstOrDefault());

        public Task<FinalSubmissionCorpusIndex?> GetBySubmissionAndVersionAsync(Guid finalSubmissionId, int versionNo, CancellationToken cancellationToken = default)
            => Task.FromResult(Added.FirstOrDefault(x => x.FinalSubmissionId == finalSubmissionId && x.VersionNo == versionNo));

        public Task<IReadOnlyList<FinalSubmissionCorpusIndex>> GetActiveOrPendingAsync(int limit = 50, string? workerPartition = null, CancellationToken cancellationToken = default)
            => Task.FromResult<IReadOnlyList<FinalSubmissionCorpusIndex>>(Added.Take(limit).ToList());

        public Task<IReadOnlyList<FinalSubmissionCorpusIndex>> GetRecoverableMissingStorageAsync(int limit = 50, CancellationToken cancellationToken = default)
            => Task.FromResult<IReadOnlyList<FinalSubmissionCorpusIndex>>(
                Added.Where(x => x.Status == PlagiarismScanStatus.Failed && x.ErrorCode == "STORAGE_OBJECT_NOT_FOUND").Take(limit).ToList());

        public Task<IReadOnlyList<Guid>> GetArchivedSubmissionIdsWithoutIndexAsync(int limit = 100, CancellationToken cancellationToken = default)
            => Task.FromResult<IReadOnlyList<Guid>>(archivedWithoutIndex.Take(limit).ToList());

        public void Add(FinalSubmissionCorpusIndex entry) => Added.Add(entry);
        public void AddRange(IEnumerable<FinalSubmissionCorpusIndex> entries) => Added.AddRange(entries);
    }

    private sealed class FakeCurrentUser(Guid userId, IEnumerable<string> roles, IEnumerable<string> permissions) : ICurrentUser
    {
        public bool IsAuthenticated => true;
        public Guid? UserId => userId;
        public Guid? SessionId => null;
        public string? Email => "staff@uit.edu.vn";
        public string? FullName => "Staff";
        public IReadOnlySet<string> Roles { get; } = new HashSet<string>(roles, StringComparer.OrdinalIgnoreCase);
        public IReadOnlySet<string> Permissions { get; } = new HashSet<string>(permissions, StringComparer.OrdinalIgnoreCase);
    }

    private sealed class StubHttpMessageHandler(Func<HttpRequestMessage, HttpResponseMessage> responder) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
            => Task.FromResult(responder(request));
    }
}
