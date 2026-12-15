using System.Text.Json;
using UGTM.BuildingBlocks.Domain;
using UGTM.Modules.Identity.Contracts.Authorization;
using UGTM.Modules.ThesisManagement.Application.Persistence;
using UGTM.Modules.ThesisManagement.Application.PlagiarismAI.Dtos;
using UGTM.Modules.ThesisManagement.Domain.Entities;
using UGTM.Modules.ThesisManagement.Domain.Enums;
using UGTM.Modules.ThesisManagement.Domain.Repositories;

namespace UGTM.Modules.ThesisManagement.Application.PlagiarismAI.Handlers;

public sealed record ReviewSimilarityCommand(Guid ScanId, int VersionNo, Guid? JobId, DateTime CompletedAt,
    int FindingIndex, int Revision, string Decision, string? Note);

public sealed class ReviewSimilarityHandler(GetPlagiarismReportHandler reports,
    IFinalReportPlagiarismScanRepository scans, ICurrentUser user, IThesisUnitOfWork unitOfWork)
{
    private static readonly Error Stale = Error.Conflict("Similarity.Stale", "Báo cáo đã thay đổi. Hãy tải lại trước khi lưu.");

    public async Task<Result<ReviewEventDto>> HandleAsync(Guid reportId, ReviewSimilarityCommand command, CancellationToken ct)
    {
        var result = await reports.HandleAsync(new GetPlagiarismReportQuery(reportId, command.VersionNo), ct);
        if (result.IsFailure) return Result.Failure<ReviewEventDto>(result.Error);
        if (result.Value.FullReport is not { CanReview: true } report || user.UserId is not Guid reviewer)
            return Result.Failure<ReviewEventDto>(PlagiarismScanErrors.AccessDenied);

        var note = command.Note?.Trim() ?? "";
        if (command.Decision is not ("Valid" or "Review" or "Exclude" or "Reset")
            || note.Length > 1000 || note.Contains('\0') || (command.Decision == "Exclude" && note.Length == 0)
            || command.FindingIndex < 0 || command.FindingIndex >= report.Findings.Count)
            return Result.Failure<ReviewEventDto>(Error.Validation("Similarity.Invalid", "Kiểm tra đoạn, quyết định và lý do loại trừ."));

        var scan = await scans.GetByIdAsync(report.ScanId, ct);
        if (scan is null || scan.Id != command.ScanId || scan.JobId != command.JobId
            || scan.CompletedAt != command.CompletedAt || scan.Status != PlagiarismScanStatus.Completed)
            return Result.Failure<ReviewEventDto>(Stale);

        var history = History(scan);
        if (history.Count != command.Revision) return Result.Failure<ReviewEventDto>(Stale);
        var entry = new ReviewEventDto(scan.JobId, command.CompletedAt, command.FindingIndex, command.Decision,
            note, reviewer, DateTime.UtcNow);
        history.Add(entry);
        scan.RecordReview(JsonSerializer.Serialize(history));
        try
        {
            await unitOfWork.SaveChangesAsync(ct);
        }
        catch (ThesisManagementConcurrencyException)
        {
            return Result.Failure<ReviewEventDto>(Stale);
        }
        return Result.Success(entry);
    }

    internal static List<ReviewEventDto> History(FinalReportPlagiarismScan scan) =>
        scan.ReviewHistoryJson is null ? [] : JsonSerializer.Deserialize<List<ReviewEventDto>>(scan.ReviewHistoryJson) ?? [];

    public static ReviewSummaryDto Calculate(IReadOnlyList<PlagiarismFindingDto> findings, int scanned,
        IReadOnlyList<ReviewEventDto> current, Dictionary<string, int> chapters)
    {
        static int Union(IEnumerable<PlagiarismFindingDto> rows)
        {
            var count = 0;
            foreach (var page in rows.GroupBy(f => f.SubmissionPage))
            {
                var end = 0;
                foreach (var row in page.OrderBy(f => f.SubmissionStart))
                {
                    var right = row.SubmissionEnd!.Value;
                    count += Math.Max(0, right - Math.Max(end, row.SubmissionStart!.Value));
                    end = Math.Max(end, right);
                }
            }
            return count;
        }

        if (scanned <= 0 || findings.Any(f => f.SubmissionStart is null or < 0 || f.SubmissionEnd is null
            || f.SubmissionEnd <= f.SubmissionStart))
            return new(null, [], []);

        var excluded = current.GroupBy(e => e.FindingIndex).Where(g => g.Last().Decision == "Exclude")
            .Select(g => g.Key).ToHashSet();
        var included = findings.Where(f => !excluded.Contains(f.FindingIndex)).ToList();
        var sources = findings.GroupBy(f => (f.SourceKey, f.SourceFilename, f.SourceVersion))
            .Select(g => new CoverageRowDto(g.Key.SourceFilename ?? g.Key.SourceKey ?? "Nguồn chưa rõ",
                Union(g.Where(f => !excluded.Contains(f.FindingIndex))), scanned, g.First().SubmissionPage))
            .OrderByDescending(s => s.Matched).ToList();
        var sections = chapters.Where(pair => pair.Value > 0).Select(pair =>
            new CoverageRowDto(pair.Key, Union(included.Where(f => f.Chapter == pair.Key)), pair.Value,
                findings.FirstOrDefault(f => f.Chapter == pair.Key)?.SubmissionPage)).ToList();
        return new(Math.Min(1, Union(included) / (double)scanned), sources, sections);
    }
}
