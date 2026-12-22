import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarRange, Clock, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { useAuth } from '@/shared/auth';
import { academicBatchApi } from '@/shared/academic-periods/academicBatchApi';
import {
  buildTimelineStagesView,
  formatShortDateVi,
} from '@/shared/academic-periods/timelineStages';
import type { AcademicBatch } from '@/shared/academic-periods/types';
import { PeriodStagesCard } from '@/features/academic/components/periods/PeriodStagesCard';

interface CurrentBatchTimelineDialogProps {
  batch: AcademicBatch | null;
  onClose: () => void;
}

const TIMELINE_STALE_TIME_MS = 60_000;

export function CurrentBatchTimelineDialog({
  batch,
  onClose,
}: CurrentBatchTimelineDialogProps) {
  const { user, hasPermission } = useAuth();
  const canRead = hasPermission('academic.batches.read');
  const batchId = batch?.id ?? '';

  const query = useQuery({
    queryKey: ['academic-batch-timeline', user?.id, batchId],
    queryFn: ({ signal }) => academicBatchApi.getTimeline(batchId, signal),
    enabled: Boolean(batchId && user?.id) && canRead,
    staleTime: TIMELINE_STALE_TIME_MS,
  });

  const view = useMemo(() => buildTimelineStagesView(query.data), [query.data]);

  if (!batch) {
    return null;
  }

  const startText = formatShortDateVi(batch.startDate);
  const endText = formatShortDateVi(batch.endDate);

  const headerTitle = (
    <div className="space-y-1 pr-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-base font-bold text-ink-primary">{batch.batchName}</span>
        <span className="inline-flex items-center gap-1 rounded-full border border-tone-success-border bg-tone-success-bg px-2 py-0.5 text-[11px] font-semibold text-tone-success-text">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-tone-success-icon" />
          Đang diễn ra
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-normal text-ink-muted tabular-nums">
        <span className="inline-flex items-center gap-1.5 font-medium text-ink-body">
          <CalendarRange className="size-3.5 text-ink-subtle shrink-0" aria-hidden="true" />
          HK{batch.semester} · {batch.academicYear}
        </span>
        {startText && endText && (
          <span>
            {startText} – {endText}
          </span>
        )}
        {view.totalWeeks > 0 && (
          <span className="inline-flex items-center gap-1 text-ink-secondary font-medium">
            <Clock className="size-3.5 text-ink-subtle shrink-0" aria-hidden="true" />
            Tổng {view.totalWeeks} tuần
          </span>
        )}
      </div>
    </div>
  );

  return (
    <Dialog
      open={Boolean(batch)}
      onClose={onClose}
      closeOnBackdropClick
      title={headerTitle}
      closeLabel="Đóng kế hoạch đợt KLTN"
      className="max-w-5xl"
    >
      <div className="p-5 sm:p-6 space-y-5">
        {query.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2.5 rounded-2xl border border-line bg-surface-subtle/60 px-6 py-12 text-sm text-ink-muted"
          >
            <RefreshCw className="size-4 animate-spin text-primary" aria-hidden="true" />
            <span>Đang tải kế hoạch đợt KLTN...</span>
          </div>
        ) : query.isError ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-tone-danger-border bg-tone-danger-bg/50 px-6 py-10 text-center"
          >
            <p className="text-sm font-medium text-tone-danger-text">
              Chưa tải được kế hoạch đợt KLTN.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={query.isFetching}
              onClick={() => void query.refetch()}
            >
              Thử lại
            </Button>
          </div>
        ) : view.stages.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface-subtle/60 px-6 py-10 text-center text-sm text-ink-muted">
            Đợt khóa luận này chưa có lịch trình 7 giai đoạn.
          </div>
        ) : (
          <>
            {view.currentStage && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-tone-info-border bg-tone-info-bg/70 px-4 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex size-5 items-center justify-center rounded-md bg-brand-solid text-[10px] font-bold text-white">
                    0{view.currentStage.orderIndex}
                  </span>
                  <span className="font-semibold text-primary">Giai đoạn hiện tại:</span>
                  <span className="font-bold text-ink-primary">
                    {view.currentStage.stageName}
                  </span>
                </div>
                <span className="font-medium text-ink-secondary tabular-nums">
                  {formatShortDateVi(view.currentStage.startDate)} –{' '}
                  {formatShortDateVi(view.currentStage.endDate)}
                </span>
              </div>
            )}

            <PeriodStagesCard
              computedStages={view.stages}
              canEdit={false}
              hideHeader
              totalWeeks={view.totalWeeks}
              syllabusDeadline={view.syllabusDeadline}
              midtermDeadline={view.midtermDeadline}
              finalEvaluationDeadline={view.finalEvaluationDeadline}
              defenseDeadline={view.defenseDeadline}
            />
          </>
        )}
      </div>
    </Dialog>
  );
}
