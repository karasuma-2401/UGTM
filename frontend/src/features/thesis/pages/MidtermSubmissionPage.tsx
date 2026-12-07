import { useState } from 'react';
import { CheckCircle2, Lock, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { InlineAlert } from '@/components/ui/inline-alert';
import { RichTextContent } from '@/components/ui/rich-text-content';
import { useMidtermSubmission } from '../hooks/useMidtermSubmission';
import { ThesisSubmissionWorkspace } from '../components/shared';
import { SyllabusTopicInfoCard } from '../components/submission';
import {
  MidtermHistoryTable,
  MidtermStatusBadge,
  MidtermUploadCard,
} from '../components/midterm';

export function MidtermSubmissionPage() {
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const {
    statusQuery,
    groupDetailQuery,
    syllabusHistoryQuery,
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
    isEligibleForMidterm,
    notEligibleReason,
    stageBlockedReason,
  } = useMidtermSubmission();

  const groupDetail = groupDetailQuery.data;
  const versions = historyQuery.data?.versions || [];
  const latestVersion = versions[versions.length - 1];
  const nextVersionNo = (historyQuery.data?.currentVersionNo || 0) + 1;
  const latestReview = [...versions]
    .reverse()
    .find((version) => version.review != null)?.review;

  const syllabusApproved = syllabusHistoryQuery.data?.currentStatus === 'Approved';
  const showStageAlert = Boolean(
    isEligibleForMidterm &&
      stageBlockedReason &&
      (currentStatus === 'Draft' || currentStatus === 'NeedRevision'),
  );

  const showUploadCard =
    canSubmit ||
    !isEligibleForMidterm ||
    showStageAlert ||
    (!historyQuery.isLoading && versions.length === 0 && currentStatus !== 'Approved');

  const uploadCard = showUploadCard ? (
    <MidtermUploadCard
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
      isEligibleForMidterm={isEligibleForMidterm}
      currentStatus={currentStatus}
      nextVersionNo={nextVersionNo}
      existingFileName={latestVersion?.file.fileName ?? null}
      disabled={!canSubmit || submitMutation.isPending}
      disabledReason={notEligibleReason}
    />
  ) : null;

  const historyCard = (
    <MidtermHistoryTable
      versions={versions}
      currentStatus={currentStatus}
      groupCode={groupDetail?.groupCode}
      onDownload={(fileId) => void handleDownload(fileId)}
      isLoading={historyQuery.isLoading}
    />
  );

  return (
    <ThesisSubmissionWorkspace
      activeTab="midterm"
      statusQuery={statusQuery}
      groupDetail={groupDetail}
      groupDetailLoading={groupDetailQuery.isLoading}
      headerBadge={<MidtermStatusBadge status={currentStatus} />}
      actionError={actionError}
      onDismissError={() => setActionError(null)}
      actionSuccess={actionSuccess}
      onDismissSuccess={() => setActionSuccess(null)}
      sidebar={
        <SyllabusTopicInfoCard
          title="Hồ sơ giữa kỳ"
          groupDetail={groupDetail}
          isLoading={groupDetailQuery.isLoading}
          isError={groupDetailQuery.isError}
          onRetry={() => void groupDetailQuery.refetch()}
          topBanner={
            !syllabusHistoryQuery.isLoading ? (
              <div
                className={
                  syllabusApproved
                    ? 'flex items-center gap-2 rounded-xl border border-tone-success-border bg-tone-success-bg px-3 py-2 text-xs font-medium text-tone-success-strong'
                    : 'flex items-center gap-2 rounded-xl border border-tone-warning-border bg-tone-warning-bg px-3 py-2 text-xs font-medium text-tone-warning-strong'
                }
              >
                {syllabusApproved ? (
                  <>
                    <CheckCircle2 className="size-4 shrink-0 text-tone-success-icon" />
                    <span>Điều kiện Cổng 1: Đề cương đã đạt</span>
                  </>
                ) : (
                  <>
                    <Lock className="size-4 shrink-0 text-tone-warning-icon" />
                    <span>Điều kiện Cổng 1: Chưa hoàn thành Đề cương</span>
                  </>
                )}
              </div>
            ) : undefined
          }
          metaItems={[
            {
              label: 'Thẩm định Cổng 2',
              value: 'Văn phòng Khoa đánh giá: Đạt / Yêu cầu chỉnh sửa / Không đạt.',
            },
            {
              label: 'Thời hạn dự kiến',
              value: 'Giữa học kỳ · Theo kế hoạch đợt khóa luận',
              accent: true,
            },
          ]}
          rulesTitle="Yêu cầu báo cáo giữa kỳ"
          rules={[
            'Đề cương chi tiết (Cổng 1) phải được Văn phòng Khoa phê duyệt Đạt.',
            'Trình bày đầy đủ tiến độ triển khai kiến trúc, kết quả thực nghiệm ban đầu.',
            'Định dạng PDF, DOC hoặc DOCX (tối đa 20 MB).',
          ]}
        />
      }
    >
      {historyQuery.isError && (
        <InlineAlert
          tone="error"
          title="Không thể tải lịch sử báo cáo giữa kỳ"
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
          Đã xảy ra lỗi khi đồng bộ dữ liệu Cổng 2. Vui lòng thử lại sau.
        </InlineAlert>
      )}

      {showStageAlert && (
        <InlineAlert tone="warning" title="Ngoài giai đoạn nộp Báo cáo giữa kỳ">
          {stageBlockedReason}
        </InlineAlert>
      )}

      {currentStatus === 'Approved' && latestReview?.feedback && (
        <InlineAlert tone="success" title="Đã hoàn thành Cổng 2 · Báo cáo giữa kỳ">
          <RichTextContent content={latestReview.feedback} className="text-sm" />
        </InlineAlert>
      )}

      {currentStatus === 'NeedRevision' && (
        <InlineAlert tone="warning" title="Văn phòng Khoa yêu cầu chỉnh sửa báo cáo giữa kỳ">
          {latestReview?.feedback ? (
            <RichTextContent content={latestReview.feedback} className="text-sm" />
          ) : (
            'Vui lòng cập nhật lại nội dung báo cáo giữa kỳ và nộp phiên bản mới để thẩm định lại.'
          )}
        </InlineAlert>
      )}

      {currentStatus === 'Rejected' && (
        <InlineAlert tone="error" title="Báo cáo giữa kỳ không đạt yêu cầu">
          {latestReview?.feedback ? (
            <RichTextContent content={latestReview.feedback} className="text-sm" />
          ) : (
            'Báo cáo giữa kỳ không được thông qua ở Cổng 2. Nhóm vui lòng liên hệ GVHD hoặc Văn phòng Khoa.'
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
        title={`Xác nhận nộp Báo cáo giữa kỳ v${nextVersionNo}?`}
        description={
          <div className="space-y-2.5 text-left text-xs text-ink-body">
            <p>
              Sau khi nộp, Báo cáo giữa kỳ sẽ chuyển sang trạng thái chờ thẩm định Cổng 2. Nhóm
              không thể tự chỉnh sửa tệp cho đến khi có kết quả thẩm định.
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
