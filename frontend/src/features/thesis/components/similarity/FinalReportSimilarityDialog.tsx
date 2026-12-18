import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { InlineAlert } from '@/components/ui/inline-alert';
import { useAuth } from '@/shared/auth';
import { finalReportApi } from '../../services/finalReportApi';
import type { AdvisedGroupOption } from '../../types/milestone.types';
import { getThesisErrorMessage } from '../../utils/thesisErrors';
import { SimilarityReportPanel } from '../SimilarityReportPanel';

interface ReportVersion {
  finalReportId: string;
  versionNo: number;
  fileName?: string | null;
}

export function FinalReportSimilarityDialog({
  group,
  report: assignedReport,
  onClose,
}: {
  group: Pick<AdvisedGroupOption, 'groupId' | 'groupCode' | 'studentNames' | 'topicTitleVi'>;
  report?: ReportVersion;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const history = useQuery({
    queryKey: ['topic-advising-final-report', user?.id, group.groupId],
    queryFn: ({ signal }) => finalReportApi.getFinalReportHistory(group.groupId, signal),
    // Reviewers receive an exact approved version from their assignment. They
    // must not request the advisor's unrestricted submission history.
    enabled: Boolean(user?.id && !assignedReport),
    retry: false,
    refetchOnMount: 'always',
  });
  const report: ReportVersion | null = assignedReport ?? (history.data && !history.isError ? {
    finalReportId: history.data.finalReportId,
    versionNo: history.data.currentVersionNo,
    fileName: history.data.versions?.find((item) => item.versionNo === history.data!.currentVersionNo)?.file.fileName,
  } : null);

  return (
    <Dialog title="Báo cáo cuối kỳ" onClose={onClose} className="max-w-5xl">
      <div className="flex flex-col">
        <header className="border-b border-line/80 bg-surface-card px-5 py-4 sm:px-6 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-primary tabular-nums">{group.groupCode}</span>
            <span aria-hidden="true" className="text-ink-subtle">
              ·
            </span>
            <span className="text-xs font-medium text-ink-secondary">{group.studentNames}</span>
            {report && (
              <span className="inline-flex items-center rounded-md border border-line-input/80 bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-ink-secondary tabular-nums">
                Phiên bản v{report.versionNo}
              </span>
            )}
          </div>
          <p className="break-words text-sm sm:text-base font-semibold text-ink-primary leading-snug">
            {group.topicTitleVi}
          </p>
          {report?.fileName && (
            <p className="break-words text-xs text-ink-muted">
              Báo cáo cuối kỳ · <span className="font-medium text-ink-secondary">{report.fileName}</span>
            </p>
          )}
        </header>

        <div className="bg-surface-subtle/50 p-5 sm:p-6 space-y-4">
          {!assignedReport && history.isPending ? (
            <p role="status" className="text-sm text-ink-muted">
              Đang tải báo cáo cuối kỳ…
            </p>
          ) : !assignedReport && history.isError ? (
            <InlineAlert
              tone="error"
              title="Không tải được báo cáo cuối kỳ"
              action={
                <Button variant="outline" size="sm" onClick={() => void history.refetch()}>
                  Thử lại
                </Button>
              }
            >
              {getThesisErrorMessage(history.error)}
            </InlineAlert>
          ) : report ? (
            <>
              <h3 className="text-sm font-semibold text-ink-heading">Kiểm tra tương đồng</h3>
              <SimilarityReportPanel
                key={`${report.finalReportId}:${report.versionNo}`}
                reportId={report.finalReportId}
                versionNo={report.versionNo}
                embeddedInModal
              />
            </>
          ) : (
            <InlineAlert tone="info" title="Nhóm chưa nộp báo cáo cuối kỳ">
              Kết quả kiểm tra tương đồng sẽ hiển thị sau khi sinh viên nộp báo cáo cuối kỳ.
            </InlineAlert>
          )}
        </div>
      </div>
    </Dialog>
  );
}
