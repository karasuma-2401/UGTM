using UGTM.Modules.ThesisManagement.Domain.Enums;

namespace UGTM.Modules.ThesisManagement.Domain.Entities;

public sealed class FinalSubmissionCorpusIndex
{
    private FinalSubmissionCorpusIndex() { }

    private FinalSubmissionCorpusIndex(
        Guid id,
        Guid finalSubmissionId,
        Guid packageId,
        Guid submissionFileId,
        int versionNo,
        string corpusId,
        DateTime createdAtUtc,
        string? workerPartition)
    {
        if (id == Guid.Empty || finalSubmissionId == Guid.Empty || packageId == Guid.Empty || submissionFileId == Guid.Empty)
        {
            throw new ArgumentException("Index, submission, package, and submission file identifiers must be nonempty.");
        }

        if (versionNo <= 0)
        {
            throw new ArgumentOutOfRangeException(nameof(versionNo), "Version number must be positive.");
        }

        if (string.IsNullOrWhiteSpace(corpusId))
        {
            throw new ArgumentException("Corpus identifier must be nonempty.", nameof(corpusId));
        }

        if (createdAtUtc.Kind != DateTimeKind.Utc)
        {
            throw new ArgumentException("Created time must be UTC.", nameof(createdAtUtc));
        }

        Id = id;
        FinalSubmissionId = finalSubmissionId;
        PackageId = packageId;
        SubmissionFileId = submissionFileId;
        VersionNo = versionNo;
        CorpusId = corpusId.Trim();
        Status = PlagiarismScanStatus.PendingSubmission;
        CreatedAtUtc = createdAtUtc;
        AttemptCount = 0;
        AssignWorkerPartition(workerPartition);
    }

    public Guid Id { get; private set; }
    public Guid FinalSubmissionId { get; private set; }
    public Guid PackageId { get; private set; }
    public Guid SubmissionFileId { get; private set; }
    public int VersionNo { get; private set; }
    public string CorpusId { get; private set; } = null!;
    public Guid? JobId { get; private set; }
    public PlagiarismScanStatus Status { get; private set; }
    public string? ErrorCode { get; private set; }
    public string? ErrorMessage { get; private set; }
    public int AttemptCount { get; private set; }
    public DateTime CreatedAtUtc { get; private set; }
    public DateTime? LastPolledAtUtc { get; private set; }
    public DateTime? CompletedAtUtc { get; private set; }
    public DateTime? NextCheckAfterUtc { get; private set; }
    public string? WorkerPartition { get; private set; }
    public uint Version { get; private set; }

    public FinalSubmission FinalSubmission { get; private set; } = null!;
    public FinalSubmissionPackage Package { get; private set; } = null!;
    public SubmissionFile SubmissionFile { get; private set; } = null!;

    public static FinalSubmissionCorpusIndex Create(
        Guid id,
        Guid finalSubmissionId,
        Guid packageId,
        Guid submissionFileId,
        int versionNo,
        string corpusId,
        DateTime createdAtUtc,
        string? workerPartition = null)
        => new(id, finalSubmissionId, packageId, submissionFileId, versionNo, corpusId, createdAtUtc, workerPartition);

    public void AssignWorkerPartition(string? workerPartition)
    {
        var normalized = string.IsNullOrWhiteSpace(workerPartition) ? null : workerPartition.Trim();
        if (normalized is { Length: > 100 })
        {
            throw new ArgumentOutOfRangeException(nameof(workerPartition), "Worker partition cannot exceed 100 characters.");
        }

        WorkerPartition = normalized;
    }

    public void MarkQueued(Guid jobId, DateTime nowUtc)
    {
        JobId = jobId;
        Status = PlagiarismScanStatus.Queued;
        LastPolledAtUtc = nowUtc;
        ErrorCode = null;
        ErrorMessage = null;
    }

    public void MarkProcessing(DateTime nowUtc)
    {
        Status = PlagiarismScanStatus.Processing;
        LastPolledAtUtc = nowUtc;
        ErrorCode = null;
        ErrorMessage = null;
    }

    public void MarkWaitingForCompute(DateTime nowUtc, DateTime nextCheckAfterUtc, string? message = null)
    {
        Status = PlagiarismScanStatus.WaitingForCompute;
        LastPolledAtUtc = nowUtc;
        NextCheckAfterUtc = nextCheckAfterUtc;
        AttemptCount++;
        if (!string.IsNullOrWhiteSpace(message))
        {
            ErrorMessage = message;
        }
    }

    public void MarkComputeUnavailable(DateTime nowUtc, string errorCode, string errorMessage)
    {
        Status = PlagiarismScanStatus.ComputeUnavailable;
        LastPolledAtUtc = nowUtc;
        ErrorCode = errorCode;
        ErrorMessage = errorMessage;
        NextCheckAfterUtc = null;
    }

    public void MarkCompleted(DateTime nowUtc)
    {
        Status = PlagiarismScanStatus.Completed;
        CompletedAtUtc = nowUtc;
        LastPolledAtUtc = nowUtc;
        NextCheckAfterUtc = null;
        ErrorCode = null;
        ErrorMessage = null;
    }

    public void MarkFailed(string errorCode, string errorMessage, DateTime nowUtc)
    {
        Status = PlagiarismScanStatus.Failed;
        ErrorCode = errorCode;
        ErrorMessage = errorMessage;
        LastPolledAtUtc = nowUtc;
        NextCheckAfterUtc = null;
    }

    public void RecordPollAttempt(DateTime nowUtc, DateTime? nextCheckAfterUtc = null)
    {
        AttemptCount++;
        LastPolledAtUtc = nowUtc;
        NextCheckAfterUtc = nextCheckAfterUtc;
    }

    public void RecordTransientError(string errorCode, string errorMessage, DateTime nowUtc, DateTime nextCheckAfterUtc)
    {
        AttemptCount++;
        ErrorCode = errorCode;
        ErrorMessage = errorMessage.Length <= 2000 ? errorMessage : errorMessage[..2000];
        LastPolledAtUtc = nowUtc;
        NextCheckAfterUtc = nextCheckAfterUtc;
    }

    public void ResetForRetry(DateTime nowUtc)
    {
        Status = PlagiarismScanStatus.PendingSubmission;
        ErrorCode = null;
        ErrorMessage = null;
        NextCheckAfterUtc = null;
        LastPolledAtUtc = nowUtc;
    }
}
