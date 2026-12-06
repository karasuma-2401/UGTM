namespace UGTM.Modules.AcademicPeriods.Contracts.Batches;

public sealed record BatchSummaryContractDto(Guid BatchId, string BatchName,
    string? AcademicYear = null, int? Semester = null);

public interface IBatchSummaryReader
{
    Task<IReadOnlyDictionary<Guid, BatchSummaryContractDto>> GetByIdsAsync(
        IEnumerable<Guid> batchIds,
        CancellationToken cancellationToken = default);
}
