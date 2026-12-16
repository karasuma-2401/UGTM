import { Database, RefreshCw, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge, type StatusTone } from '@/components/ui/status-badge';
import { formatDateTimeVi } from '@/features/councils/utils/scoreSummaryFormatting';
import type { FinalSubmissionCorpusIndexDto } from '../../types/archival.types';

interface ArchivalCorpusIndexCardProps {
  corpusIndex: FinalSubmissionCorpusIndexDto | null;
  isLoading: boolean;
  isFetching: boolean;
  error: string | null;
  canManage: boolean;
  isRetrying: boolean;
  onRefresh: () => void;
  onRetry: () => void;
}

interface StatusPresentation {
  label: string;
  tone: StatusTone;
  description: string;
  canTriggerAction: boolean;
  actionLabel: string;
}

function getCorpusStatusPresentation(
  entry: FinalSubmissionCorpusIndexDto | null,
): StatusPresentation {
  if (!entry) {
    return {
      label: 'Chưa đồng bộ',
      tone: 'neutral',
      description: 'Hồ sơ lưu chiểu này chưa được đưa vào kho ngữ liệu AI đối chiếu đạo văn.',
      canTriggerAction: true,
      actionLabel: 'Đưa vào kho AI',
    };
  }

  if (entry.status === 'Failed') {
    switch (entry.errorCode) {
      case 'CORPUS_DUPLICATE_FILE':
        return {
          label: 'Trùng tệp',
          tone: 'warning',
          description: 'Kho đã có tệp giống hệt. Chỉ thử lại nếu nguồn trùng đã bị vô hiệu hóa.',
          canTriggerAction: true,
          actionLabel: 'Kiểm tra lại',
        };
      case 'CORPUS_VERSION_SUPERSEDED':
        return {
          label: 'Bản cũ',
          tone: 'neutral',
          description: 'Phiên bản mới hơn đang được dùng để đối chiếu.',
          canTriggerAction: false,
          actionLabel: '',
        };
      case 'DATABASE_CAPACITY_LIMIT':
        return {
          label: 'Thiếu dung lượng',
          tone: 'warning',
          description: 'Tạm dừng lập chỉ mục để tránh làm đầy cơ sở dữ liệu AI.',
          canTriggerAction: true,
          actionLabel: 'Thử lại',
        };
      case 'CORPUS_GROUP_CONFLICT':
      case 'VERSION_CONFLICT':
        return {
          label: 'Xung đột hồ sơ',
          tone: 'error',
          description: 'Cần đối chiếu thông tin nhóm và phiên bản trước khi gửi tệp mới.',
          canTriggerAction: false,
          actionLabel: '',
        };
    }
  }

  switch (entry.status) {
    case 'PendingSubmission':
      return {
        label: 'Chờ gửi AI',
        tone: 'info',
        description: 'Hồ sơ đã vào hàng đợi và sẽ tự động được gửi sang dịch vụ AI trong giây lát.',
        canTriggerAction: false,
        actionLabel: 'Thử lại',
      };
    case 'Queued':
      return {
        label: 'Đang xếp hàng',
        tone: 'info',
        description: 'Dịch vụ AI đã tiếp nhận tệp và đang chờ worker xử lý lập chỉ mục.',
        canTriggerAction: false,
        actionLabel: 'Thử lại',
      };
    case 'Processing':
      return {
        label: 'Đang lập chỉ mục',
        tone: 'info',
        description: 'AI đang tách đoạn và tạo vector lưu vào kho đối chiếu đạo văn.',
        canTriggerAction: false,
        actionLabel: 'Thử lại',
      };
    case 'WaitingForCompute':
      return {
        label: 'Đang chờ GPU',
        tone: 'warning',
        description: 'Dịch vụ AI đang chờ tài nguyên GPU sẵn sàng để hoàn tất lập chỉ mục.',
        canTriggerAction: false,
        actionLabel: 'Thử lại',
      };
    case 'Completed':
      return {
        label: 'Đã vào kho AI',
        tone: 'success',
        description: 'Khóa luận đã được kích hoạt trong kho ngữ liệu để đối chiếu các đợt sau.',
        canTriggerAction: false,
        actionLabel: 'Thử lại',
      };
    case 'ComputeUnavailable':
      return {
        label: 'Hết hạn chờ GPU',
        tone: 'warning',
        description: 'Tác vụ hết số lần chờ GPU. Bấm Thử lại khi máy chủ GPU đã bật.',
        canTriggerAction: true,
        actionLabel: 'Thử lại',
      };
    case 'UnsupportedFormat':
      return {
        label: 'Định dạng không hỗ trợ',
        tone: 'error',
        description: 'Tệp báo cáo không thuộc định dạng PDF/DOCX được AI hỗ trợ.',
        canTriggerAction: false,
        actionLabel: 'Thử lại',
      };
    case 'Failed':
    default:
      return {
        label: 'Đồng bộ lỗi',
        tone: 'error',
        description: 'Không thể hoàn tất đồng bộ tệp lưu chiểu sang kho ngữ liệu AI.',
        canTriggerAction: true,
        actionLabel: 'Thử lại',
      };
  }
}

export function ArchivalCorpusIndexCard({
  corpusIndex,
  isLoading,
  isFetching,
  error,
  canManage,
  isRetrying,
  onRefresh,
  onRetry,
}: ArchivalCorpusIndexCardProps) {
  const presentation = getCorpusStatusPresentation(corpusIndex);

  return (
    <div className="rounded-xl border border-line/80 bg-surface-card p-3.5 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2" role="status">
        <div className="flex items-center gap-2 min-w-0">
          <Database className="size-4 text-primary shrink-0" aria-hidden="true" />
          <span className="font-semibold text-ink-heading truncate">
            Đồng bộ kho AI kiểm tra đạo văn
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isLoading && !error && (
            <StatusBadge tone={presentation.tone} className="whitespace-nowrap">
              {presentation.label}
            </StatusBadge>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Làm mới trạng thái đồng bộ kho AI"
            title="Làm mới trạng thái"
            disabled={isLoading || isFetching}
            onClick={onRefresh}
            className="size-7 rounded-lg text-ink-muted hover:text-ink-primary"
          >
            <RefreshCw className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-1.5 pl-6">
          <Skeleton className="h-3.5 w-3/4 rounded" />
          <Skeleton className="h-3 w-1/2 rounded" />
        </div>
      ) : error ? (
        <p className="pl-6 text-tone-danger-text leading-relaxed">{error}</p>
      ) : (
        <div className="pl-6 space-y-2">
          <p className="text-ink-muted leading-relaxed">{presentation.description}</p>

          {corpusIndex && (
            <div className="space-y-1 text-[11px] text-ink-subtle tabular-nums">
              <p>
                Phiên bản {corpusIndex.versionNo} · {corpusIndex.attemptCount} lần kiểm tra
              </p>
              {corpusIndex.fileName && (
                <p className="truncate" title={corpusIndex.fileName}>
                  Tệp lập chỉ mục: <span className="text-ink-secondary">{corpusIndex.fileName}</span>
                </p>
              )}
              <p>
                Kho ngữ liệu: <span className="text-ink-secondary">{corpusIndex.corpusId}</span>
                {corpusIndex.completedAtUtc
                  ? ` · Hoàn tất lúc ${formatDateTimeVi(corpusIndex.completedAtUtc)}`
                  : corpusIndex.nextCheckAfterUtc
                    ? ` · Kiểm tra lại lúc ${formatDateTimeVi(corpusIndex.nextCheckAfterUtc)}`
                    : corpusIndex.lastPolledAtUtc
                      ? ` · Cập nhật lúc ${formatDateTimeVi(corpusIndex.lastPolledAtUtc)}`
                      : ''}
              </p>
            </div>
          )}

          {corpusIndex?.errorMessage && corpusIndex.status !== 'Completed' && (
            <p className="rounded-lg border border-tone-warning-border/80 bg-tone-warning-bg/70 px-2.5 py-1.5 text-[11px] leading-relaxed text-tone-warning-strong break-words">
              {corpusIndex.errorMessage}
            </p>
          )}

          {canManage && presentation.canTriggerAction && (
            <div className="pt-0.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isRetrying}
                leftIcon={<RotateCcw className={`size-3.5 ${isRetrying ? 'animate-spin' : ''}`} />}
                onClick={onRetry}
                className="h-8 rounded-lg text-xs font-medium"
              >
                {isRetrying ? 'Đang gửi yêu cầu...' : presentation.actionLabel}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
