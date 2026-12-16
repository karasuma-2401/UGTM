namespace UGTM.Modules.ThesisManagement.Application.PlagiarismAI.Dtos;

public sealed record PlagiarismSummaryDto(
    double SimilarityCoverage,
    double MaxRerankerScore,
    int ScannedChunks,
    int ScannedCharacters,
    int MatchedCharacters,
    int CitedFindings,
    int UncitedFindings,
    int? SuspectedFindings,
    int? UncertainFindings = null,
    BibliographySummaryDto? Bibliography = null);

public sealed record BibliographySummaryDto(
    int Entries,
    int UnresolvedCount,
    int UnusedCount,
    int DuplicateCount);

public sealed record PlagiarismFindingDto(
    string? PassageGroupId,
    int? SubmissionChunkNo,
    int? SubmissionPage,
    int? SubmissionStart,
    int? SubmissionEnd,
    string SubmissionText,
    string? SourceKey,
    int? SourceVersion,
    string? SourceFilename,
    int? SourcePage,
    string SourceText,
    double? RerankerScore,
    double? ClassifierScore,
    string? CitationStatus,
    string? CitationExplanation,
    bool PotentialMisattribution,
    bool ReviewRequired,
    int FindingIndex = 0,
    string? Chapter = null,
    IReadOnlyList<MatchSpanDto>? Spans = null,
    bool PossibleTranslation = false);

public sealed record MatchSpanDto(string Submission, string Source, string Kind);
public sealed record ReviewEventDto(Guid? JobId, DateTime CompletedAt, int FindingIndex,
    string Decision, string Note, Guid ReviewerId, DateTime ReviewedAt);
public sealed record CoverageRowDto(string Label, int Matched, int Scanned, int? Page);
public sealed record ReviewSummaryDto(double? AdjustedCoverage, IReadOnlyList<CoverageRowDto> Sources,
    IReadOnlyList<CoverageRowDto> Chapters);

public sealed record PlagiarismReportResponseDto(
    Guid ScanId,
    Guid FinalReportId,
    int VersionNo,
    Guid? JobId,
    string Status,
    string StatusDescription,
    DateTime CreatedAt,
    DateTime? CompletedAt,
    PlagiarismSummaryDto? Summary,
    IReadOnlyList<PlagiarismFindingDto> Findings,
    string? Disclaimer,
    bool CanRescan,
    bool CanReview = false,
    Guid? SubmissionFileId = null,
    string? FileName = null,
    Guid? GroupId = null,
    string? TopicTitle = null,
    string? AdvisorName = null,
    IReadOnlyList<string>? Students = null,
    IReadOnlyList<ReviewEventDto>? Reviews = null,
    ReviewSummaryDto? ReviewSummary = null);

public sealed record PlagiarismReceiptResponseDto(
    Guid ScanId,
    Guid FinalReportId,
    int VersionNo,
    string FileName,
    string? ChecksumSha256,
    long FileSize,
    string Status,
    string StatusDescription,
    DateTime SubmittedAt,
    DateTime? CompletedAt,
    string Notice);

