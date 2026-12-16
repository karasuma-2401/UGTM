using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using UGTM.Modules.ThesisManagement.Application.Persistence;
using UGTM.Modules.ThesisManagement.Application.Storage;
using UGTM.Modules.ThesisManagement.Domain.Entities;
using UGTM.Modules.ThesisManagement.Domain.Enums;

namespace UGTM.Modules.ThesisManagement.Application.PlagiarismAI.Handlers;

public sealed class ExecuteFinalSubmissionCorpusIndexHandler(
    IPlagiarismAiClient plagiarismAiClient,
    IThesisSubmissionObjectStorage objectStorage,
    IThesisUnitOfWork unitOfWork,
    IOptions<PlagiarismAiOptions> options,
    ILogger<ExecuteFinalSubmissionCorpusIndexHandler> logger)
{
    private readonly PlagiarismAiOptions _options = options.Value;

    public static string BuildSourceId(Guid finalSubmissionId)
        => $"final-submission-{finalSubmissionId:D}";

    public async Task<bool> ExecuteAsync(
        FinalSubmissionCorpusIndex entry,
        CancellationToken cancellationToken = default)
    {
        var nowUtc = DateTime.UtcNow;

        try
        {
            if (entry.SubmissionFile is null)
            {
                logger.LogWarning("Corpus index entry {IndexId} does not have SubmissionFile loaded", entry.Id);
                return false;
            }

            if (string.Equals(entry.SubmissionFile.FileExtension, ".doc", StringComparison.OrdinalIgnoreCase))
            {
                entry.MarkFailed(
                    "UNSUPPORTED_FILE_FORMAT",
                    "Tệp định dạng Word .doc cũ không được hỗ trợ đánh chỉ mục AI (chỉ chấp nhận .pdf và .docx).",
                    nowUtc);
                await unitOfWork.SaveChangesAsync(cancellationToken);
                return true;
            }

            if (entry.Status == PlagiarismScanStatus.PendingSubmission)
            {
                return await HandlePendingSubmissionAsync(entry, nowUtc, cancellationToken);
            }

            if (entry.Status is PlagiarismScanStatus.Queued
                or PlagiarismScanStatus.Processing
                or PlagiarismScanStatus.WaitingForCompute)
            {
                return await HandleActivePollAsync(entry, nowUtc, cancellationToken);
            }

            return false;
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Unexpected error executing corpus index {IndexId}", entry.Id);
            var backoff = nowUtc.AddSeconds(Math.Min(30 * Math.Pow(2, Math.Min(entry.AttemptCount, 5)), 600));
            entry.RecordTransientError("UNEXPECTED_ERROR", ex.Message, nowUtc, backoff);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return false;
        }
    }

    public async Task<bool> SyncActiveJobAsync(
        FinalSubmissionCorpusIndex entry,
        CancellationToken cancellationToken = default)
    {
        if (entry.SubmissionFile is null || !entry.JobId.HasValue || entry.JobId.Value == Guid.Empty)
        {
            return false;
        }

        if (entry.Status is not (PlagiarismScanStatus.Queued
            or PlagiarismScanStatus.Processing
            or PlagiarismScanStatus.WaitingForCompute))
        {
            return false;
        }

        try
        {
            return await HandleActivePollAsync(entry, DateTime.UtcNow, cancellationToken);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Live sync failed for corpus index {IndexId}; returning persisted status.", entry.Id);
            return false;
        }
    }

    public async Task<bool> RetryAsync(
        FinalSubmissionCorpusIndex entry,
        CancellationToken cancellationToken = default)
    {
        var nowUtc = DateTime.UtcNow;
        var jobId = entry.JobId;
        if (jobId.HasValue && jobId.Value != Guid.Empty)
        {
            if (!await plagiarismAiClient.RetryJobAsync(jobId.Value, cancellationToken))
            {
                return false;
            }
        }

        entry.ResetForRetry(nowUtc);
        entry.AssignWorkerPartition(_options.GetNormalizedWorkerPartition());
        if (jobId.HasValue && jobId.Value != Guid.Empty)
        {
            entry.MarkQueued(jobId.Value, nowUtc);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<int> RecoverMissingStorageEntriesAsync(
        IReadOnlyList<FinalSubmissionCorpusIndex> candidates,
        CancellationToken cancellationToken = default)
    {
        if (candidates.Count == 0)
        {
            return 0;
        }

        var nowUtc = DateTime.UtcNow;
        var workerPartition = _options.GetNormalizedWorkerPartition();
        var recovered = 0;

        foreach (var entry in candidates)
        {
            if (cancellationToken.IsCancellationRequested)
            {
                break;
            }

            if (entry.SubmissionFile is null || string.IsNullOrWhiteSpace(entry.SubmissionFile.ObjectKey))
            {
                continue;
            }

            bool exists;
            try
            {
                exists = await objectStorage.ExistsAsync(entry.SubmissionFile.ObjectKey, cancellationToken);
            }
            catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
            {
                throw;
            }
            catch (Exception ex)
            {
                logger.LogDebug(
                    ex,
                    "Skipped storage recovery check for corpus index {IndexId} because storage is temporarily unavailable.",
                    entry.Id);
                break;
            }

            if (!exists)
            {
                continue;
            }

            entry.ResetForRetry(nowUtc);
            entry.AssignWorkerPartition(workerPartition);
            recovered++;
        }

        if (recovered > 0)
        {
            await unitOfWork.SaveChangesAsync(cancellationToken);
            logger.LogInformation(
                "Recovered {RecoveredCount} corpus index entries whose archive files exist in local storage (Partition: {Partition}).",
                recovered,
                workerPartition ?? "<default>");
        }

        return recovered;
    }

    private async Task<bool> HandlePendingSubmissionAsync(
        FinalSubmissionCorpusIndex entry,
        DateTime nowUtc,
        CancellationToken cancellationToken)
    {
        var sourceId = BuildSourceId(entry.FinalSubmissionId);
        logger.LogInformation(
            "Dispatching archived final submission {SubmissionId} v{Version} ({FileName}) to AI corpus '{Corpus}' as '{SourceId}'",
            entry.FinalSubmissionId,
            entry.VersionNo,
            entry.SubmissionFile.FileName,
            entry.CorpusId,
            sourceId);

        Stream stream;
        try
        {
            stream = await objectStorage.OpenReadAsync(entry.SubmissionFile.ObjectKey, cancellationToken);
        }
        catch (FileNotFoundException ex)
        {
            logger.LogWarning(
                ex,
                "Archived submission file '{FileName}' (ObjectKey: {ObjectKey}) was not found in storage for corpus index {IndexId}",
                entry.SubmissionFile.FileName,
                entry.SubmissionFile.ObjectKey,
                entry.Id);
            entry.MarkFailed(
                "STORAGE_OBJECT_NOT_FOUND",
                $"Không tìm thấy tệp lưu chiểu \"{entry.SubmissionFile.FileName}\" trên kho lưu trữ MinIO/S3.",
                nowUtc);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return false;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(
                ex,
                "Failed to read archived submission file (ObjectKey: {ObjectKey}) from storage for corpus index {IndexId}",
                entry.SubmissionFile.ObjectKey,
                entry.Id);
            var nextCheck = nowUtc.AddSeconds(Math.Min(30 * Math.Pow(2, Math.Min(entry.AttemptCount, 5)), 600));
            entry.RecordTransientError(
                "STORAGE_UNAVAILABLE",
                $"Không thể đọc tệp từ kho lưu trữ MinIO/S3: {ex.Message}",
                nowUtc,
                nextCheck);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return false;
        }

        await using var fileStream = stream;
        var result = await plagiarismAiClient.IndexCorpusDocumentAsync(
            entry.CorpusId,
            sourceId,
            entry.VersionNo,
            fileStream,
            entry.SubmissionFile.FileName,
            entry.FinalSubmission?.GroupId,
            cancellationToken);

        if (result.IsSuccess)
        {
            entry.MarkQueued(result.JobId, nowUtc);
            logger.LogInformation(
                "Corpus index job accepted by AI service with JobId: {JobId} (Status: {Status})",
                result.JobId,
                result.Status);
        }
        else if (result.ErrorCode == "AI_SERVICE_UNAVAILABLE")
        {
            var nextCheck = nowUtc.AddSeconds(Math.Min(30 * Math.Pow(2, Math.Min(entry.AttemptCount, 5)), 600));
            entry.RecordTransientError(
                "AI_SERVICE_UNAVAILABLE",
                result.ErrorMessage ?? "Không thể kết nối đến dịch vụ AI.",
                nowUtc,
                nextCheck);
        }
        else
        {
            entry.MarkFailed(
                result.ErrorCode ?? "CORPUS_INDEX_FAILED",
                result.ErrorMessage ?? "Gửi đánh chỉ mục lưu chiểu vào kho AI thất bại.",
                nowUtc);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return result.IsSuccess;
    }

    private async Task<bool> HandleActivePollAsync(
        FinalSubmissionCorpusIndex entry,
        DateTime nowUtc,
        CancellationToken cancellationToken)
    {
        if (!entry.JobId.HasValue || entry.JobId.Value == Guid.Empty)
        {
            entry.ResetForRetry(nowUtc);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return false;
        }

        var statusDto = await plagiarismAiClient.GetJobStatusAsync(entry.JobId.Value, cancellationToken);
        if (statusDto is null)
        {
            var backoffSeconds = Math.Min(30 * Math.Pow(2, Math.Min(entry.AttemptCount, 5)), 600);
            entry.RecordPollAttempt(nowUtc, nowUtc.AddSeconds(backoffSeconds));
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return false;
        }

        var status = statusDto.Status.ToLowerInvariant();
        if (status == "processing")
        {
            entry.MarkProcessing(nowUtc);
            entry.RecordPollAttempt(nowUtc, nowUtc.AddSeconds(15));
        }
        else if (status == "waiting_for_compute")
        {
            var backoff = Math.Min(30 * Math.Pow(2, Math.Min(statusDto.Attempt, 6)), 600);
            var nextCheck = statusDto.RetryAfter ?? nowUtc.AddSeconds(backoff);
            entry.MarkWaitingForCompute(nowUtc, nextCheck, "Đang chờ tài nguyên tính toán GPU để lập chỉ mục kho AI...");
            entry.RecordPollAttempt(nowUtc, nextCheck);
        }
        else if (status == "completed")
        {
            entry.MarkCompleted(nowUtc);
            logger.LogInformation(
                "Corpus indexing completed for FinalSubmission {SubmissionId} v{Version} (JobId: {JobId})",
                entry.FinalSubmissionId,
                entry.VersionNo,
                entry.JobId);
        }
        else if (status == "failed")
        {
            if (string.Equals(statusDto.ErrorCode, "GPU_UNAVAILABLE_EXHAUSTED", StringComparison.OrdinalIgnoreCase)
                || string.Equals(statusDto.ErrorCode, "COMPUTE_UNAVAILABLE_TIMEOUT", StringComparison.OrdinalIgnoreCase))
            {
                entry.MarkComputeUnavailable(
                    nowUtc,
                    statusDto.ErrorCode ?? "GPU_UNAVAILABLE_EXHAUSTED",
                    "Tác vụ lập chỉ mục đã hết số lần thử GPU. Vui lòng thử lại khi GPU sẵn sàng.");
            }
            else
            {
                entry.MarkFailed(
                    statusDto.ErrorCode ?? "CORPUS_INDEX_FAILED",
                    statusDto.ErrorCode switch
                    {
                        "CORPUS_DUPLICATE_FILE" => "Tệp trùng hoàn toàn với một nguồn đang hoạt động. Kho AI giữ nguyên bản đã có.",
                        "CORPUS_VERSION_SUPERSEDED" => "Kho AI đã có phiên bản mới hơn. Phiên bản này không được lập chỉ mục.",
                        "CORPUS_GROUP_CONFLICT" => "Mã nhóm không khớp nguồn hiện có. Liên hệ quản trị viên để kiểm tra.",
                        "DATABASE_CAPACITY_LIMIT" => "Kho AI không đủ dung lượng an toàn. Kiểm tra dung lượng trước khi thử lại.",
                        _ => "Quá trình lập chỉ mục tài liệu lưu chiểu thất bại."
                    },
                    nowUtc);
            }
        }
        else if (status == "cancelled")
        {
            entry.MarkFailed("INDEX_CANCELLED", "Tác vụ lập chỉ mục tài liệu đã bị hủy.", nowUtc);
        }
        else
        {
            entry.RecordPollAttempt(nowUtc, nowUtc.AddSeconds(20));
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return entry.Status == PlagiarismScanStatus.Completed;
    }
}
