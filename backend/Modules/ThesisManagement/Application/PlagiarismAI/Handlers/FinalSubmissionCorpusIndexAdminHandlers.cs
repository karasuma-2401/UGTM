using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using UGTM.BuildingBlocks.Domain;
using UGTM.Modules.Identity.Contracts.Authorization;
using UGTM.Modules.ThesisManagement.Application.Common;
using UGTM.Modules.ThesisManagement.Application.FinalSubmissions;
using UGTM.Modules.ThesisManagement.Application.Persistence;
using UGTM.Modules.ThesisManagement.Application.PlagiarismAI.Dtos;
using UGTM.Modules.ThesisManagement.Domain.Entities;
using UGTM.Modules.ThesisManagement.Domain.Enums;
using UGTM.Modules.ThesisManagement.Domain.Repositories;

namespace UGTM.Modules.ThesisManagement.Application.PlagiarismAI.Handlers;

internal static class FinalSubmissionCorpusIndexMapper
{
    public static FinalSubmissionCorpusIndexDto ToDto(FinalSubmissionCorpusIndex entry)
        => new(
            entry.Id,
            entry.FinalSubmissionId,
            entry.PackageId,
            entry.SubmissionFileId,
            entry.VersionNo,
            entry.CorpusId,
            ExecuteFinalSubmissionCorpusIndexHandler.BuildSourceId(entry.FinalSubmissionId),
            entry.SubmissionFile?.FileName,
            entry.JobId,
            entry.Status.ToString(),
            entry.AttemptCount,
            entry.ErrorCode,
            entry.ErrorMessage,
            entry.CreatedAtUtc,
            entry.LastPolledAtUtc,
            entry.NextCheckAfterUtc,
            entry.CompletedAtUtc);

    public static bool CanManageCorpus(ICurrentUser currentUser)
    {
        if (ThesisAuthorization.IsAdministrator(currentUser))
        {
            return true;
        }

        var hasFacultyRole = currentUser.Roles.Any(r => string.Equals(r, "Faculty", StringComparison.OrdinalIgnoreCase));
        var hasManagePermission = currentUser.Permissions.Any(p =>
            string.Equals(p, PermissionCodes.ThesisFinalSubmissionsManage, StringComparison.OrdinalIgnoreCase));
        return hasFacultyRole && (ThesisAuthorization.CanReviewGates(currentUser) || hasManagePermission);
    }

    public static SubmissionFile? SelectIndexFile(FinalSubmissionPackageGraph graph, Guid packageId)
    {
        var packageFileIds = graph.Links
            .Where(l => l.PackageId == packageId)
            .Select(l => l.SubmissionFileId)
            .ToHashSet();
        var files = graph.Files.Where(f => packageFileIds.Contains(f.Id)).ToList();
        return files.FirstOrDefault(f => string.Equals(f.FileExtension, ".docx", StringComparison.OrdinalIgnoreCase))
            ?? files.FirstOrDefault(f => string.Equals(f.FileExtension, ".pdf", StringComparison.OrdinalIgnoreCase));
    }
}

public sealed class GetFinalSubmissionCorpusIndexHandler(
    IFinalSubmissionStore finalSubmissionStore,
    IFinalSubmissionCorpusIndexRepository corpusIndexRepository,
    ExecuteFinalSubmissionCorpusIndexHandler executeHandler,
    ICurrentUser currentUser)
{
    public async Task<Result<FinalSubmissionCorpusIndexDto>> HandleAsync(
        Guid finalSubmissionId,
        CancellationToken cancellationToken = default)
    {
        if (finalSubmissionId == Guid.Empty)
        {
            return Result.Failure<FinalSubmissionCorpusIndexDto>(PlagiarismScanErrors.NotFound);
        }

        var canView = FinalSubmissionCorpusIndexMapper.CanManageCorpus(currentUser)
            || currentUser.Roles.Any(r =>
                string.Equals(r, "AcademicAffairs", StringComparison.OrdinalIgnoreCase)
                || string.Equals(r, "Lecturer", StringComparison.OrdinalIgnoreCase));
        if (!canView)
        {
            return Result.Failure<FinalSubmissionCorpusIndexDto>(PlagiarismScanErrors.AccessDenied);
        }

        var submission = await finalSubmissionStore.GetByIdAsync(finalSubmissionId, cancellationToken);
        if (submission is null)
        {
            return Result.Failure<FinalSubmissionCorpusIndexDto>(FinalSubmissionErrors.NotFound);
        }

        var entry = await corpusIndexRepository.GetLatestBySubmissionIdAsync(finalSubmissionId, cancellationToken);
        if (entry is null)
        {
            return Result.Failure<FinalSubmissionCorpusIndexDto>(
                Error.NotFound("CorpusIndex.NotFound", "Chưa có tác vụ đồng bộ kho AI cho hồ sơ lưu chiểu này."));
        }

        if (entry.Status is PlagiarismScanStatus.Queued
            or PlagiarismScanStatus.Processing
            or PlagiarismScanStatus.WaitingForCompute)
        {
            await executeHandler.SyncActiveJobAsync(entry, cancellationToken);
        }

        return Result.Success(FinalSubmissionCorpusIndexMapper.ToDto(entry));
    }
}

public sealed class RetryFinalSubmissionCorpusIndexHandler(
    IFinalSubmissionStore finalSubmissionStore,
    IFinalSubmissionCorpusIndexRepository corpusIndexRepository,
    ExecuteFinalSubmissionCorpusIndexHandler executeHandler,
    IThesisUnitOfWork unitOfWork,
    IOptions<PlagiarismAiOptions> options,
    ICurrentUser currentUser,
    TimeProvider timeProvider)
{
    public async Task<Result<FinalSubmissionCorpusIndexDto>> HandleAsync(
        Guid finalSubmissionId,
        CancellationToken cancellationToken = default)
    {
        if (finalSubmissionId == Guid.Empty)
        {
            return Result.Failure<FinalSubmissionCorpusIndexDto>(PlagiarismScanErrors.NotFound);
        }

        if (!FinalSubmissionCorpusIndexMapper.CanManageCorpus(currentUser))
        {
            return Result.Failure<FinalSubmissionCorpusIndexDto>(PlagiarismScanErrors.AccessDenied);
        }

        var submission = await finalSubmissionStore.GetByIdAsync(finalSubmissionId, cancellationToken);
        if (submission is null)
        {
            return Result.Failure<FinalSubmissionCorpusIndexDto>(FinalSubmissionErrors.NotFound);
        }

        if (submission.Status != FinalSubmissionStatus.ArchiveConfirmed || submission.IsLegacy || !submission.CurrentPackageId.HasValue)
        {
            return Result.Failure<FinalSubmissionCorpusIndexDto>(
                Error.Conflict("CorpusIndex.InvalidState", "Chỉ có thể đồng bộ kho AI cho hồ sơ lưu chiểu đã được Khoa xác nhận hoàn tất."));
        }

        var entry = await corpusIndexRepository.GetBySubmissionAndVersionAsync(
            submission.Id,
            submission.CurrentVersionNo,
            cancellationToken);

        if (entry is null)
        {
            var graph = await finalSubmissionStore.GetPackagesAsync(submission.Id, cancellationToken);
            var indexFile = FinalSubmissionCorpusIndexMapper.SelectIndexFile(graph, submission.CurrentPackageId.Value);
            if (indexFile is null)
            {
                return Result.Failure<FinalSubmissionCorpusIndexDto>(
                    Error.NotFound("CorpusIndex.FileNotFound", "Không tìm thấy tệp PDF/DOCX hợp lệ trong gói lưu chiểu."));
            }

            var corpusId = string.IsNullOrWhiteSpace(options.Value.DefaultCorpus)
                ? "uit-kltn-library-v1"
                : options.Value.DefaultCorpus.Trim();
            entry = FinalSubmissionCorpusIndex.Create(
                Guid.NewGuid(),
                submission.Id,
                submission.CurrentPackageId.Value,
                indexFile.Id,
                submission.CurrentVersionNo,
                corpusId,
                timeProvider.GetUtcNow().UtcDateTime,
                options.Value.GetNormalizedWorkerPartition());

            corpusIndexRepository.Add(entry);
            await unitOfWork.SaveChangesAsync(cancellationToken);

            var reloaded = await corpusIndexRepository.GetByIdAsync(entry.Id, cancellationToken) ?? entry;
            return Result.Success(FinalSubmissionCorpusIndexMapper.ToDto(reloaded));
        }

        if (entry.Status is PlagiarismScanStatus.PendingSubmission
            or PlagiarismScanStatus.Queued
            or PlagiarismScanStatus.Processing
            or PlagiarismScanStatus.WaitingForCompute)
        {
            return Result.Failure<FinalSubmissionCorpusIndexDto>(
                Error.Conflict("CorpusIndex.AlreadyInProgress", "Tác vụ đồng bộ kho AI đang trong hàng đợi hoặc đang được xử lý."));
        }

        if (entry.Status is PlagiarismScanStatus.Completed or PlagiarismScanStatus.UnsupportedFormat
            || entry.ErrorCode is "CORPUS_VERSION_SUPERSEDED" or "CORPUS_GROUP_CONFLICT" or "VERSION_CONFLICT")
        {
            return Result.Failure<FinalSubmissionCorpusIndexDto>(
                Error.Conflict("CorpusIndex.NotRetryable", "Không thể lập chỉ mục lại phiên bản này."));
        }

        var retried = await executeHandler.RetryAsync(entry, cancellationToken);
        if (!retried)
        {
            return Result.Failure<FinalSubmissionCorpusIndexDto>(
                Error.Failure("CorpusIndex.RetryFailed", "Không thể yêu cầu dịch vụ AI chạy lại tác vụ lập chỉ mục."));
        }

        return Result.Success(FinalSubmissionCorpusIndexMapper.ToDto(entry));
    }
}

public sealed record BackfillArchivedCorpusIndexCommand(int Limit = 100);

public sealed class BackfillArchivedCorpusIndexHandler(
    IFinalSubmissionStore finalSubmissionStore,
    IFinalSubmissionCorpusIndexRepository corpusIndexRepository,
    IThesisUnitOfWork unitOfWork,
    IOptions<PlagiarismAiOptions> options,
    ICurrentUser currentUser,
    TimeProvider timeProvider,
    ILogger<BackfillArchivedCorpusIndexHandler> logger)
{
    public async Task<Result<BackfillArchivedCorpusIndexResult>> HandleAsync(
        BackfillArchivedCorpusIndexCommand command,
        CancellationToken cancellationToken = default)
    {
        if (!FinalSubmissionCorpusIndexMapper.CanManageCorpus(currentUser))
        {
            return Result.Failure<BackfillArchivedCorpusIndexResult>(PlagiarismScanErrors.AccessDenied);
        }

        var limit = Math.Clamp(command.Limit, 1, 200);
        var candidateIds = await corpusIndexRepository.GetArchivedSubmissionIdsWithoutIndexAsync(limit, cancellationToken);
        if (candidateIds.Count == 0)
        {
            return Result.Success(new BackfillArchivedCorpusIndexResult(0, 0, 0, []));
        }

        var corpusId = string.IsNullOrWhiteSpace(options.Value.DefaultCorpus)
            ? "uit-kltn-library-v1"
            : options.Value.DefaultCorpus.Trim();
        var workerPartition = options.Value.GetNormalizedWorkerPartition();
        var nowUtc = timeProvider.GetUtcNow().UtcDateTime;

        var enqueuedIds = new List<Guid>();
        var skipped = 0;

        foreach (var submissionId in candidateIds)
        {
            var submission = await finalSubmissionStore.GetByIdAsync(submissionId, cancellationToken);
            if (submission is null
                || submission.Status != FinalSubmissionStatus.ArchiveConfirmed
                || submission.IsLegacy
                || !submission.CurrentPackageId.HasValue)
            {
                skipped++;
                continue;
            }

            var graph = await finalSubmissionStore.GetPackagesAsync(submission.Id, cancellationToken);
            var indexFile = FinalSubmissionCorpusIndexMapper.SelectIndexFile(graph, submission.CurrentPackageId.Value);
            if (indexFile is null)
            {
                skipped++;
                continue;
            }

            corpusIndexRepository.Add(FinalSubmissionCorpusIndex.Create(
                Guid.NewGuid(),
                submission.Id,
                submission.CurrentPackageId.Value,
                indexFile.Id,
                submission.CurrentVersionNo,
                corpusId,
                nowUtc,
                workerPartition));
            enqueuedIds.Add(submission.Id);
        }

        if (enqueuedIds.Count > 0)
        {
            await unitOfWork.SaveChangesAsync(cancellationToken);
            logger.LogInformation(
                "Backfilled {Count} archived final submissions into corpus index queue.",
                enqueuedIds.Count);
        }

        return Result.Success(new BackfillArchivedCorpusIndexResult(
            candidateIds.Count,
            enqueuedIds.Count,
            skipped,
            enqueuedIds));
    }
}
