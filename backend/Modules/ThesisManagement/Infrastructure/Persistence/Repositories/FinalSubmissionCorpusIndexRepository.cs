using Microsoft.EntityFrameworkCore;
using UGTM.Modules.ThesisManagement.Domain.Entities;
using UGTM.Modules.ThesisManagement.Domain.Enums;
using UGTM.Modules.ThesisManagement.Domain.Repositories;

namespace UGTM.Modules.ThesisManagement.Infrastructure.Persistence.Repositories;

internal sealed class FinalSubmissionCorpusIndexRepository(ThesisManagementDbContext context) : IFinalSubmissionCorpusIndexRepository
{
    public Task<FinalSubmissionCorpusIndex?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => context.FinalSubmissionCorpusIndexes
            .Include(x => x.FinalSubmission)
            .Include(x => x.Package)
            .Include(x => x.SubmissionFile)
            .SingleOrDefaultAsync(x => x.Id == id, cancellationToken);

    public Task<FinalSubmissionCorpusIndex?> GetLatestBySubmissionIdAsync(
        Guid finalSubmissionId,
        CancellationToken cancellationToken = default)
        => context.FinalSubmissionCorpusIndexes
            .Include(x => x.FinalSubmission)
            .Include(x => x.Package)
            .Include(x => x.SubmissionFile)
            .Where(x => x.FinalSubmissionId == finalSubmissionId)
            .OrderByDescending(x => x.VersionNo)
            .FirstOrDefaultAsync(cancellationToken);

    public Task<FinalSubmissionCorpusIndex?> GetBySubmissionAndVersionAsync(
        Guid finalSubmissionId,
        int versionNo,
        CancellationToken cancellationToken = default)
        => context.FinalSubmissionCorpusIndexes
            .Include(x => x.FinalSubmission)
            .Include(x => x.Package)
            .Include(x => x.SubmissionFile)
            .SingleOrDefaultAsync(
                x => x.FinalSubmissionId == finalSubmissionId && x.VersionNo == versionNo,
                cancellationToken);

    public async Task<IReadOnlyList<FinalSubmissionCorpusIndex>> GetActiveOrPendingAsync(
        int limit = 50,
        string? workerPartition = null,
        CancellationToken cancellationToken = default)
    {
        var activeStatuses = new[]
        {
            PlagiarismScanStatus.PendingSubmission,
            PlagiarismScanStatus.Queued,
            PlagiarismScanStatus.Processing,
            PlagiarismScanStatus.WaitingForCompute
        };

        var now = DateTime.UtcNow;
        var normalizedPartition = string.IsNullOrWhiteSpace(workerPartition) ? null : workerPartition.Trim();

        return await context.FinalSubmissionCorpusIndexes
            .Include(x => x.FinalSubmission)
            .Include(x => x.Package)
            .Include(x => x.SubmissionFile)
            .Where(x => activeStatuses.Contains(x.Status)
                && (normalizedPartition == null
                    ? x.WorkerPartition == null
                    : x.WorkerPartition == normalizedPartition)
                && (x.NextCheckAfterUtc == null || x.NextCheckAfterUtc <= now))
            .OrderBy(x => x.CreatedAtUtc)
            .Take(limit)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<FinalSubmissionCorpusIndex>> GetRecoverableMissingStorageAsync(
        int limit = 50,
        CancellationToken cancellationToken = default)
        => await context.FinalSubmissionCorpusIndexes
            .Include(x => x.SubmissionFile)
            .Where(x => x.Status == PlagiarismScanStatus.Failed
                && x.ErrorCode == "STORAGE_OBJECT_NOT_FOUND"
                && x.JobId == null)
            .OrderBy(x => x.LastPolledAtUtc ?? x.CreatedAtUtc)
            .Take(limit)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<Guid>> GetArchivedSubmissionIdsWithoutIndexAsync(
        int limit = 100,
        CancellationToken cancellationToken = default)
        => await context.FinalSubmissions
            .AsNoTracking()
            .Where(s => s.Status == FinalSubmissionStatus.ArchiveConfirmed
                && !s.IsLegacy
                && s.CurrentPackageId != null
                && !context.FinalSubmissionCorpusIndexes.Any(idx =>
                    idx.FinalSubmissionId == s.Id && idx.VersionNo == s.CurrentVersionNo))
            .OrderBy(s => s.ArchivedConfirmedAt ?? s.SubmittedAtUtc)
            .Select(s => s.Id)
            .Take(limit)
            .ToListAsync(cancellationToken);

    public void Add(FinalSubmissionCorpusIndex entry)
        => context.FinalSubmissionCorpusIndexes.Add(entry);

    public void AddRange(IEnumerable<FinalSubmissionCorpusIndex> entries)
        => context.FinalSubmissionCorpusIndexes.AddRange(entries);
}
