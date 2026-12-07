import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { InlineAlert } from '@/components/ui/inline-alert';
import { RichTextContent } from '@/components/ui/rich-text-content';
import { useSyllabusSubmission } from '../hooks/useSyllabusSubmission';
import { ThesisSubmissionWorkspace } from '../components/shared';
import {
  SyllabusHistoryTable,
  SyllabusStatusBadge,
  SyllabusTopicInfoCard,
  SyllabusUploadCard,
} from '../components/submission';

export function SyllabusSubmissionPage() {
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const {
    statusQuery,
    groupDetailQuery,
    historyQuery,
    selectedFile,
    setSelectedFile,
    uploadProgress,
    actionError,
    setActionError,
    actionSuccess,
    setActionSuccess,
    submitMutation,
    handleDownload,
    currentStatus,
    canSubmit,
    isRenameResubmission,
    stageBlockedReason,
  } = useSyllabusSubmission();

  const groupDetail = groupDetailQuery.data;
  const versions = historyQuery.data?.versions || [];
  const latestVersion = versions[versions.length - 1];
  const nextVersionNo = (historyQuery.data?.currentVersionNo || 0) + 1;
  const latestReview = [...versions]
    .reverse()
    .find((version) => version.review != null)?.review;

  const showStageAlert = Boolean(
    stageBlockedReason && (currentStatus === 'Draft' || currentStatus === 'NeedRevision'),
  );

  const showUploadCard =
    canSubmit ||
    showStageAlert ||
    (!historyQuery.isLoading && versions.length === 0 && currentStatus !== 'Approved');

  const uploadCard = showUploadCard ? (
    <SyllabusUploadCard
      selectedFile={selectedFile}
      uploadProgress={uploadProgress}
      onFileSelect={(file) => {
        setActionError(null);
        setActionSuccess(null);
        setSelectedFile(file);
      }}
      onSubmit={() => {
        if (selectedFile && canSubmit) {
          setConfirmSubmitOpen(true);
        }
      }}
      isSubmitting={submitMutation.isPending}
      canSubmit={canSubmit}
      currentStatus={currentStatus}
      nextVersionNo={nextVersionNo}
      existingFileName={latestVersion?.file.fileName ?? null}
      disabled={!canSubmit || submitMutation.isPending}
      disabledReason={stageBlockedReason}
    />
  ) : null;

  const historyCard = (
    <SyllabusHistoryTable
      versions={versions}
      currentStatus={currentStatus}
      groupCode={groupDetail?.groupCode}
      onDownload={(fileId) => void handleDownload(fileId)}
      isLoading={historyQuery.isLoading}
    />
  );

  return (
    <ThesisSubmissionWorkspace
      activeTab="proposal"
      statusQuery={statusQuery}
      groupDetail={groupDetail}
      groupDetailLoading={groupDetailQuery.isLoading}
      headerBadge={<SyllabusStatusBadge status={currentStatus} />}
      actionError={actionError}
      onDismissError={() => setActionError(null)}
      actionSuccess={actionSuccess}
      onDismissSuccess={() => setActionSuccess(null)}
      sidebar={
        <SyllabusTopicInfoCard
          title="Hồ sơ đề cương"
          groupDetail={groupDetail}
          isLoading={groupDetailQuery.isLoading}
          isError={groupDetailQuery.isError}
          onRetry={() => void groupDetailQuery.refetch()}
        />
      }
    >
      {historyQuery.isError && (
        <InlineAlert
          tone="error"
          title="Không thể tải lịch sử đề cương"
          action={
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void historyQuery.refetch()}
            >
              <RefreshCw className="size-3.5 mr-1.5" />
              Thử lại
            </Button>
          }
        >
          Đã xảy ra lỗi khi đồng bộ trạng thái Cổng 1. Vui lòng thử lại sau.
        </InlineAlert>
      )}

      {isRenameResubmission && (
        <InlineAlert tone="info" title="Được phép nộp lại Đề cương sau khi đổi tên đề tài">
          Yêu cầu đổi tên đề tài của nhóm đã được phê duyệt. Nhóm có thể nộp phiên bản Đề cương cập nhật để lưu hồ sơ.
        </InlineAlert>
      )}

      {showStageAlert && (
        <InlineAlert tone="warning" title="Ngoài giai đoạn nộp Đề cương chi tiết">
          {stageBlockedReason}
        </InlineAlert>
      )}

      {currentStatus === 'Approved' && latestReview?.feedback && (
        <InlineAlert tone="success" title="Đã hoàn thành Cổng 1 · Đề cương chi tiết">
          <RichTextContent content={latestReview.feedback} className="text-sm" />
        </InlineAlert>
      )}

      {currentStatus === 'NeedRevision' && (
        <InlineAlert tone="warning" title="Văn phòng Khoa yêu cầu chỉnh sửa đề cương">
          {latestReview?.feedback ? (
            <RichTextContent content={latestReview.feedback} className="text-sm" />
          ) : (
            'Vui lòng cập nhật lại nội dung đề cương theo góp ý và nộp phiên bản mới.'
          )}
        </InlineAlert>
      )}

      {currentStatus === 'Rejected' && (
        <InlineAlert tone="error" title="Đề cương chi tiết không đạt yêu cầu">
          {latestReview?.feedback ? (
            <RichTextContent content={latestReview.feedback} className="text-sm" />
          ) : (
            'Hồ sơ đề cương không được chấp thuận ở Cổng 1. Vui lòng liên hệ GVHD hoặc Văn phòng Khoa.'
          )}
        </InlineAlert>
      )}

      {canSubmit ? (
        <>
          {uploadCard}
          {historyCard}
        </>
      ) : (
        <>
          {historyCard}
          {uploadCard}
        </>
      )}

      <ConfirmDialog
        open={confirmSubmitOpen}
        onClose={() => {
          if (!submitMutation.isPending) setConfirmSubmitOpen(false);
        }}
        onConfirm={() => {
          if (!selectedFile || submitMutation.isPending) return;
          setConfirmSubmitOpen(false);
          submitMutation.mutate(selectedFile);
        }}
        type="brand"
        title={`Xác nhận nộp Đề cương chi tiết v${nextVersionNo}?`}
        description={
          <div className="space-y-2.5 text-left text-xs text-ink-body">
            <p>
              Sau khi nộp, hồ sơ Đề cương sẽ chuyển sang trạng thái chờ thẩm định Cổng 1. Nhóm
              không thể tự thay đổi tệp trừ khi được yêu cầu chỉnh sửa.
            </p>
            {selectedFile && (
              <div className="rounded-lg border border-line-input/80 bg-surface-subtle/60 p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-muted">Tệp báo cáo:</span>
                  <span className="font-medium text-ink-primary truncate max-w-[220px]">
                    {selectedFile.name}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-muted">Phiên bản:</span>
                  <span className="font-medium text-ink-primary tabular-nums">
                    v{nextVersionNo}
                  </span>
                </div>
              </div>
            )}
          </div>
        }
        confirmText={`Xác nhận nộp v${nextVersionNo}`}
        cancelText="Kiểm tra lại"
        isConfirming={submitMutation.isPending}
      />
    </ThesisSubmissionWorkspace>
  );
}
