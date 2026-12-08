using UGTM.BuildingBlocks.Domain;
using UGTM.Modules.Identity.Contracts.Authorization;
using UGTM.Modules.ThesisManagement.Application.Common;
using UGTM.Modules.ThesisManagement.Domain.Entities;
using UGTM.Modules.ThesisManagement.Domain.Enums;
using UGTM.Modules.ThesisManagement.Domain.Repositories;
using UGTM.Modules.TopicCatalog.Contracts.AdvisorAssignments;

namespace UGTM.Modules.ThesisManagement.Application.PlagiarismAI.Handlers;

public sealed record RetryPlagiarismScanCommand(Guid FinalReportId, int? VersionNo = null);

public sealed class RetryPlagiarismScanHandler(
    IFinalReportRepository finalReportRepository,
    IFinalReportPlagiarismScanRepository scanRepository,
    IStudentGroupRepository studentGroupRepository,
    ICurrentUser currentUser,
    ITopicAdvisorAssignmentContract advisorAssignmentContract,
    ExecutePlagiarismScanHandler executeScanHandler,
    GetPlagiarismReportHandler getReportHandler)
{
    public async Task<Result<PlagiarismReportResultDto>> HandleAsync(
        RetryPlagiarismScanCommand command,
        CancellationToken cancellationToken = default)
    {
        if (command.FinalReportId == Guid.Empty)
        {
            return Result.Failure<PlagiarismReportResultDto>(PlagiarismScanErrors.NotFound);
        }

        var report = await finalReportRepository.GetByIdAsync(command.FinalReportId, cancellationToken);
        if (report is null)
        {
            return Result.Failure<PlagiarismReportResultDto>(PlagiarismScanErrors.NotFound);
        }

        var group = await studentGroupRepository.GetByIdAsync(report.GroupId, cancellationToken);
        if (group is null)
        {
            return Result.Failure<PlagiarismReportResultDto>(PlagiarismScanErrors.NotFound);
        }

        var isAdmin = ThesisAuthorization.IsAdministrator(currentUser);
        var assignment = await advisorAssignmentContract.GetByTopicIdAsync(group.TopicId, cancellationToken);
        var isAssignedAdvisor = currentUser.UserId.HasValue && assignment?.AdvisorId == currentUser.UserId.Value;

        if (!isAdmin && !isAssignedAdvisor)
        {
            return Result.Failure<PlagiarismReportResultDto>(PlagiarismScanErrors.AccessDenied);
        }

        var scan = command.VersionNo.HasValue
            ? await scanRepository.GetByReportAndVersionAsync(command.FinalReportId, command.VersionNo.Value, cancellationToken)
            : await scanRepository.GetLatestByReportIdAsync(command.FinalReportId, cancellationToken);

        if (scan is null)
        {
            return Result.Failure<PlagiarismReportResultDto>(PlagiarismScanErrors.NotFound);
        }

        if (!CanRetry(scan))
        {
            return Result.Failure<PlagiarismReportResultDto>(PlagiarismScanErrors.RescanNotAllowed);
        }

        if (!await executeScanHandler.RetryAsync(scan, cancellationToken))
            return Result.Failure<PlagiarismReportResultDto>(Error.Failure("PlagiarismScan.RetryFailed", "Không thể yêu cầu dịch vụ AI quét lại."));

        // Return latest report view
        return await getReportHandler.HandleAsync(
            new GetPlagiarismReportQuery(command.FinalReportId, command.VersionNo),
            cancellationToken);
    }

    internal static bool CanRetry(FinalReportPlagiarismScan scan) =>
        scan.Status is PlagiarismScanStatus.Completed or PlagiarismScanStatus.Failed or PlagiarismScanStatus.ComputeUnavailable
        || (scan.Status == PlagiarismScanStatus.UnsupportedFormat
            && (string.Equals(scan.SubmissionFile?.FileExtension, ".pdf", StringComparison.OrdinalIgnoreCase)
                || string.Equals(scan.SubmissionFile?.FileExtension, ".docx", StringComparison.OrdinalIgnoreCase)));
}

