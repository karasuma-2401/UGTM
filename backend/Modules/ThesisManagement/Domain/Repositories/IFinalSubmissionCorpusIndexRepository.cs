using UGTM.Modules.ThesisManagement.Domain.Entities;

namespace UGTM.Modules.ThesisManagement.Domain.Repositories;

public interface IFinalSubmissionCorpusIndexRepository
{
    Task<FinalSubmissionCorpusIndex?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);

    Task<FinalSubmissionCorpusIndex?> GetLatestBySubmissionIdAsync(
        Guid finalSubmissionId,
        CancellationToken cancellationToken = default);

    Task<FinalSubmissionCorpusIndex?> GetBySubmissionAndVersionAsync(
        Guid finalSubmissionId,
        int versionNo,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<FinalSubmissionCorpusIndex>> GetActiveOrPendingAsync(
        int limit = 50,
        string? workerPartition = null,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<FinalSubmissionCorpusIndex>> GetRecoverableMissingStorageAsync(
        int limit = 50,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Guid>> GetArchivedSubmissionIdsWithoutIndexAsync(
        int limit = 100,
        CancellationToken cancellationToken = default);

    void Add(FinalSubmissionCorpusIndex entry);

    void AddRange(IEnumerable<FinalSubmissionCorpusIndex> entries);
}
