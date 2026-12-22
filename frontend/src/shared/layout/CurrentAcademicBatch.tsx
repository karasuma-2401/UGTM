import { useEffect, useState } from 'react';
import { CalendarRange, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getCurrentBatches } from '@/shared/academic-periods/currentBatches';
import { formatShortDateVi } from '@/shared/academic-periods/timelineStages';
import { useAcademicBatches } from '@/shared/academic-periods/useAcademicBatches';
import type { AcademicBatch } from '@/shared/academic-periods/types';
import { useAuth } from '@/shared/auth';
import { CurrentBatchTimelineDialog } from './CurrentBatchTimelineDialog';

const CLOCK_SYNC_INTERVAL_MS = 60_000;

export function CurrentAcademicBatch() {
  const { hasPermission } = useAuth();
  const query = useAcademicBatches();
  const [now, setNow] = useState(() => new Date());
  const [selectedBatch, setSelectedBatch] = useState<AcademicBatch | null>(null);

  useEffect(() => {
    const syncClock = () => setNow(new Date());
    const intervalId = window.setInterval(syncClock, CLOCK_SYNC_INTERVAL_MS);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncClock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const canRead = hasPermission('academic.batches.read');
  const currentBatches = getCurrentBatches(query.data ?? [], now);
  const activeDialogBatch = selectedBatch
    ? (currentBatches.find((batch) => batch.id === selectedBatch.id) ?? selectedBatch)
    : null;

  return (
    <section
      aria-label="Đợt hiện hành"
      aria-busy={query.isFetching}
      className="mx-3 border-y border-line py-3 text-xs text-ink-body"
    >
      {!canRead ? (
        <p className="px-2 leading-relaxed">Bạn chưa có quyền xem đợt KLTN.</p>
      ) : query.isPending ? (
        <p role="status" className="px-2">
          Đang tải thông tin đợt...
        </p>
      ) : query.isError ? (
        <div role="alert" className="space-y-2 px-2">
          <p className="text-xs text-tone-danger-text">Chưa tải được thông tin đợt KLTN.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 text-xs lg:min-h-8"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Thử lại
          </Button>
        </div>
      ) : currentBatches.length === 0 ? (
        <p className="px-2">Chưa có đợt hiện hành.</p>
      ) : (
        <>
          {currentBatches.length > 1 && (
            <p className="mb-1.5 px-2 text-[11px] text-ink-muted">
              Có {currentBatches.length} đợt đang diễn ra
            </p>
          )}
          <ul className="max-h-40 space-y-1.5 overflow-y-auto overflow-x-hidden">
            {currentBatches.map((batch) => {
              const startText = formatShortDateVi(batch.startDate);
              const endText = formatShortDateVi(batch.endDate);
              return (
                <li key={batch.id}>
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => setSelectedBatch(batch)}
                    className="group w-full rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="break-words text-[13px] font-semibold leading-snug text-ink-primary group-hover:text-primary transition-colors">
                        {batch.batchName}
                      </p>
                      <ChevronRight
                        className="mt-0.5 size-3.5 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted tabular-nums">
                      <CalendarRange
                        className="size-3.5 text-ink-subtle shrink-0"
                        aria-hidden="true"
                      />
                      <span className="font-medium text-ink-body">
                        HK{batch.semester} · {batch.academicYear}
                      </span>
                    </div>
                    {startText && endText && (
                      <p className="mt-0.5 pl-5 text-[11px] text-ink-subtle tabular-nums">
                        {startText} – {endText}
                      </p>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <CurrentBatchTimelineDialog
        batch={activeDialogBatch}
        onClose={() => setSelectedBatch(null)}
      />
    </section>
  );
}
