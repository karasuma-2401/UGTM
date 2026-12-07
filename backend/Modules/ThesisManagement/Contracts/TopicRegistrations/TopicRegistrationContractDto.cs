namespace UGTM.Modules.ThesisManagement.Contracts.TopicRegistrations;

public sealed record TopicMemberContractDto(
    Guid StudentId,
    Guid BatchId,
    DateTime JoinedAt,
    string ConfirmationStatus = "Confirmed",
    DateTime? ConfirmationExpiresAtUtc = null);

public sealed record TopicRegistrationContractDto(
    Guid GroupId,
    Guid TopicId,
    string Status,
    DateTime CreatedAt,
    IReadOnlyList<TopicMemberContractDto> Members);

public sealed record AdvisorStudentAssignmentInputDto(
    Guid? StudentId = null,
    string? UserCode = null);

public sealed record AdvisorAssignStudentsContractResultDto(
    bool IsSuccess,
    string? ErrorCode,
    string? ErrorMessage,
    Guid? GroupId,
    Guid TopicId,
    Guid BatchId,
    IReadOnlyList<Guid> AssignedStudentIds)
{
    public static AdvisorAssignStudentsContractResultDto Success(
        Guid? groupId,
        Guid topicId,
        Guid batchId,
        IReadOnlyList<Guid> assignedStudentIds)
        => new(true, null, null, groupId, topicId, batchId, assignedStudentIds);

    public static AdvisorAssignStudentsContractResultDto Failure(string errorCode, string errorMessage)
        => new(false, errorCode, errorMessage, null, Guid.Empty, Guid.Empty, Array.Empty<Guid>());
}

public sealed record AdvisorUnassignStudentsContractResultDto(
    bool IsSuccess,
    string? ErrorCode,
    string? ErrorMessage)
{
    public static AdvisorUnassignStudentsContractResultDto Success()
        => new(true, null, null);

    public static AdvisorUnassignStudentsContractResultDto Failure(string errorCode, string errorMessage)
        => new(false, errorCode, errorMessage);
}

public sealed record StudentBatchRegistrationCheckDto(
    bool IsRegisteredInBatch,
    Guid? TopicId,
    string? ConfirmationStatus,
    bool IsRegistrationBlocked);

public sealed record TopicOccupancyContractDto(
    int ConfirmedCount,
    int ActivePendingCount,
    int TotalMemberCount);

public interface IThesisRegistrationContract
{
    Task<IReadOnlyDictionary<Guid, TopicRegistrationContractDto>> GetRegistrationsByTopicIdsAsync(
        IEnumerable<Guid> topicIds,
        CancellationToken cancellationToken = default);

    async Task<IReadOnlyDictionary<Guid, TopicOccupancyContractDto>> GetOccupancyByTopicIdsAsync(
        IEnumerable<Guid> topicIds,
        DateTime nowUtc,
        CancellationToken cancellationToken = default)
    {
        var regs = await GetRegistrationsByTopicIdsAsync(topicIds, cancellationToken);
        return regs.ToDictionary(
            kvp => kvp.Key,
            kvp => new TopicOccupancyContractDto(
                kvp.Value.Members.Count(m => m.ConfirmationStatus == "Confirmed"),
                kvp.Value.Members.Count(m => m.ConfirmationStatus == "Pending"
                    && (!m.ConfirmationExpiresAtUtc.HasValue || m.ConfirmationExpiresAtUtc.Value > nowUtc)),
                kvp.Value.Members.Count));
    }

    Task<TopicRegistrationContractDto?> GetRegistrationByTopicIdAsync(
        Guid topicId,
        CancellationToken cancellationToken = default);

    Task<StudentBatchRegistrationCheckDto> GetStudentBatchRegistrationAsync(
        Guid studentId,
        Guid batchId,
        Guid? excludeTopicId = null,
        CancellationToken cancellationToken = default)
        => Task.FromResult(new StudentBatchRegistrationCheckDto(false, null, null, false));

    Task<AdvisorAssignStudentsContractResultDto> AssignStudentsByAdvisorAsync(
        Guid topicId,
        Guid actorUserId,
        bool isAdmin,
        IReadOnlyCollection<AdvisorStudentAssignmentInputDto> students,
        CancellationToken cancellationToken = default);

    Task<AdvisorUnassignStudentsContractResultDto> UnassignStudentsByAdvisorAsync(
        Guid topicId,
        Guid actorUserId,
        bool isAdmin,
        CancellationToken cancellationToken = default);
}
