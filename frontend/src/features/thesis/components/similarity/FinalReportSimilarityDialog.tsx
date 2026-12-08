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
      <div className="space-y-4 p-4 sm:p-6">
        <header className="space-y-1 border-b border-line-subtle pb-4">
          <p className="text-sm font-semibold text-ink-primary">
            {group.groupCode} · {group.studentNames}
          </p>
          <p className="break-words text-sm text-ink-muted">{group.topicTitleVi}</p>
        </header>
        {!assignedReport && history.isPending ? (
          <p role="status" className="text-sm text-ink-muted">Đang tải báo cáo cuối kỳ…</p>
        ) : !assignedReport && history.isError ? (
          <InlineAlert
            tone="error"
            title="Không tải được báo cáo cuối kỳ"
            action={<Button variant="outline" size="sm" onClick={() => void history.refetch()}>Thử lại</Button>}
          >
            {getThesisErrorMessage(history.error)}
          </InlineAlert>
        ) : report ? (
          <>
            <div className="space-y-1">
              <p className="text-sm text-ink-muted">Báo cáo cuối kỳ · Phiên bản v{report.versionNo}</p>
              {report.fileName && <p className="break-words text-sm font-medium text-ink-primary">{report.fileName}</p>}
            </div>
            <h3 className="text-base font-semibold text-ink-primary">Kiểm tra tương đồng</h3>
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
    </Dialog>
  );
}
