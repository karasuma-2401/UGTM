namespace UGTM.Modules.ThesisManagement.Application.PlagiarismAI.Dtos;

public sealed record FinalSubmissionCorpusIndexDto(
    Guid Id,
    Guid FinalSubmissionId,
    Guid PackageId,
    Guid SubmissionFileId,
    int VersionNo,
    string CorpusId,
    string SourceId,
    string? FileName,
    Guid? JobId,
    string Status,
    int AttemptCount,
    string? ErrorCode,
    string? ErrorMessage,
    DateTime CreatedAtUtc,
    DateTime? LastPolledAtUtc,
    DateTime? NextCheckAfterUtc,
    DateTime? CompletedAtUtc);

public sealed record BackfillArchivedCorpusIndexResult(
    int ScannedCount,
    int EnqueuedCount,
    int SkippedCount,
    IReadOnlyList<Guid> EnqueuedSubmissionIds);
