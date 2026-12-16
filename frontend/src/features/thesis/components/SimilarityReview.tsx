import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { similarityApi } from '../services/similarityApi';
import { finalReportApi } from '../services/finalReportApi';
import type {
  SimilarityFinding,
  SimilarityReport,
  ReviewEvent,
  CoverageRow,
} from '../types/similarity.types';
import { formatSimilarityPercent } from '../utils/similarity';

const decisions = {
  Valid: 'Hợp lệ',
  Review: 'Cần xem xét',
  Exclude: 'Loại khỏi tỷ lệ',
  Reset: 'Hủy đánh giá',
};

const kinds: Record<string, string> = {
  verbatim: 'Nguyên văn',
  near_verbatim: 'Gần nguyên văn',
  paraphrase: 'Diễn giải',
  summary: 'Tóm lược',
  translation: 'Có thể chuyển ngữ',
};

function currentReviews(report: SimilarityReport, finding: SimilarityFinding) {
  return (
    report.reviews?.filter(
      (e) =>
        e.findingIndex === finding.findingIndex &&
        e.jobId === report.jobId &&
        e.completedAt === report.completedAt,
    ) ?? []
  );
}

export function Evidence({
  finding,
  side,
}: {
  finding: SimilarityFinding;
  side: 'submission' | 'source';
}) {
  const text = side === 'submission' ? finding.submissionText : finding.sourceText;
  const ranges = (finding.spans ?? [])
    .flatMap((span) => {
      const part = span[side];
      const start = part ? text.indexOf(part) : -1;
      return start < 0 ? [] : [{ start, end: start + part.length }];
    })
    .sort((a, b) => a.start - b.start);
  let cursor = 0;
  const pieces = [];
  for (const { start, end } of ranges) {
    if (end <= cursor) continue;
    if (start > cursor) pieces.push(text.slice(cursor, start));
    pieces.push(
      <mark key={end} className="bg-amber-200 text-slate-950">
        {text.slice(Math.max(start, cursor), end)}
      </mark>,
    );
    cursor = end;
  }
  return (
    <span className="break-words">
      {pieces}
      {text.slice(cursor)}
    </span>
  );
}

function classification(finding: SimilarityFinding) {
  if (finding.possibleTranslation && !finding.spans?.length) {
    return 'Có thể chuyển ngữ · Chưa xác định câu tương ứng';
  }
  return [...new Set(finding.spans?.map((s) => kinds[s.kind] ?? 'Tương đồng nội dung'))].join(
    ' · ',
  );
}

function rowPercent(row: CoverageRow) {
  return formatSimilarityPercent(Math.min(1, row.matched / row.scanned));
}

function printReport(report: SimilarityReport) {
  const tab = window.open('', '_blank');
  if (!tab) return false;
  tab.opener = null;
  const doc = tab.document;
  doc.title = 'Báo cáo tương đồng UGTM';
  const style = doc.createElement('style');
  style.textContent =
    '@page{size:A4;margin:16mm}body{font:11pt/1.55 Arial;color:#172536;overflow-wrap:anywhere}h1{font-size:18pt}h2{font-size:13pt;break-after:avoid;border-bottom:1px solid #aaa}p{margin:5pt 0;white-space:pre-wrap}small{display:block}';
  doc.head.append(style);
  const line = (value: string, tag = 'p') => {
    const el = doc.createElement(tag);
    el.textContent = value;
    doc.body.append(el);
  };
  line(doc.title, 'h1');
  line(report.topicTitle || report.fileName || 'Báo cáo khóa luận', 'h2');
  line('Nhóm ' + (report.groupId || 'Chưa rõ') + ' · Phiên bản ' + report.versionNo);
  line('Sinh viên — ' + (report.students?.join(', ') || 'Chưa có thông tin'));
  line('Giảng viên hướng dẫn — ' + (report.advisorName || 'Chưa có thông tin'));
  line(
    'Lượt quét ' + report.scanId + ' · ' + new Date(report.completedAt!).toLocaleString('vi-VN'),
    'small',
  );
  if (report.summary)
    line('AI ban đầu — ' + formatSimilarityPercent(report.summary.similarityCoverage));
  if (report.reviewSummary?.adjustedCoverage != null)
    line('Sau rà soát — ' + formatSimilarityPercent(report.reviewSummary.adjustedCoverage));
  line(report.disclaimer || 'Kết quả tương đồng cần được giảng viên thẩm định.');
  for (const [heading, rows] of [
    ['Theo chương', report.reviewSummary?.chapters],
    ['Theo nguồn', report.reviewSummary?.sources],
  ] as const) {
    if (!rows?.length) continue;
    line(heading, 'h2');
    for (const row of rows) line(row.label + ' — ' + rowPercent(row));
  }
  report.findings.forEach((finding, i) => {
    line(
      'Đối chiếu ' +
        (i + 1) +
        (finding.submissionPage ? ' · Trang ' + finding.submissionPage : '') +
        ' · ' +
        classification(finding),
      'h2',
    );
    line(finding.submissionText);
    line(
      'Nguồn — ' +
        (finding.sourceFilename || finding.sourceKey || 'Chưa rõ') +
        (finding.sourcePage ? ' · Trang ' + finding.sourcePage : ''),
      'strong',
    );
    line(finding.sourceText);
    if (finding.citationExplanation) line(finding.citationExplanation);
    for (const e of currentReviews(report, finding))
      line(
        new Date(e.reviewedAt).toLocaleString('vi-VN') +
          ' · ' +
          decisions[e.decision] +
          ' — ' +
          e.note,
        'small',
      );
  });
  tab.focus();
  tab.print();
  return true;
}

export function ReviewOverview({
  report,
  select,
}: {
  report: SimilarityReport;
  select: (value: string, chapter: boolean) => void;
}) {
  const [blocked, setBlocked] = useState(false);
  const stats = report.reviewSummary;
  if (report.status !== 'Completed' || !stats) return null;
  const history = report.reviews ?? [];
  return (
    <section
      aria-label="Rà soát tương đồng"
      className="rounded-xl border border-line bg-surface-card p-4 text-sm space-y-3"
    >
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h4 className="font-semibold text-ink-heading">
            Sau rà soát ·{' '}
            {stats.adjustedCoverage == null
              ? 'Chưa đủ dữ liệu'
              : formatSimilarityPercent(stats.adjustedCoverage)}
          </h4>
          <p className="text-xs text-ink-muted mt-1">
            Chỉ loại các đoạn được xác nhận loại trừ. Phần trùng với nguồn khác vẫn được tính.
          </p>
        </div>
        <Button variant="outline" onClick={() => setBlocked(!printReport(report))}>
          In / Lưu PDF
        </Button>
      </div>
      {blocked && <p role="alert">Hãy cho phép mở cửa sổ in trên trình duyệt.</p>}
      {report.topicTitle && <p className="font-medium">{report.topicTitle}</p>}
      <p className="text-xs text-ink-muted">
        {[report.students?.join(', '), report.advisorName && 'GVHD ' + report.advisorName]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {(
        [
          ['Theo nguồn', stats.sources],
          ['Theo chương', stats.chapters],
        ] as const
      ).map(
        ([title, rows]) =>
          rows.length > 0 && (
            <details key={title} className="border-t border-line pt-2">
              <summary className="cursor-pointer font-medium py-2">
                {title} ({rows.length})
              </summary>
              <p className="text-xs text-ink-muted">
                {title === 'Theo nguồn'
                  ? 'Tỷ lệ trên toàn bài. Các nguồn có thể chồng lấn.'
                  : 'Tỷ lệ trong từng chương, phân theo vị trí bắt đầu đoạn.'}
              </p>
              <div className="max-h-64 overflow-y-auto">
                {rows.map((row, i) => (
                  <button
                    type="button"
                    key={i}
                    className="flex w-full items-center justify-between gap-3 text-left min-h-11 hover:underline text-primary"
                    onClick={() => select(row.label, title === 'Theo chương')}
                  >
                    <span className="break-all">{row.label}</span>
                    <span className="tabular-nums">{rowPercent(row)}</span>
                  </button>
                ))}
              </div>
            </details>
          ),
      )}
      {history.length > 0 && (
        <details className="border-t border-line pt-2">
          <summary className="cursor-pointer py-2 font-medium">
            Lịch sử đánh giá ({history.length})
          </summary>
          <ol className="space-y-2 max-h-60 overflow-y-auto text-xs">
            {history.map((e, i) => (
              <li key={i} className="break-words">
                {new Date(e.reviewedAt).toLocaleString('vi-VN')} ·{' '}
                {e.completedAt !== report.completedAt || e.jobId !== report.jobId
                  ? 'Lượt quét cũ · '
                  : ''}
                Đối chiếu {e.findingIndex + 1} · {decisions[e.decision]} · {e.note}{' '}
                <span className="text-ink-muted">({e.reviewerId.slice(0, 8)})</span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}

export function ReviewControls({
  report,
  finding,
}: {
  report: SimilarityReport;
  finding: SimilarityFinding;
}) {
  const client = useQueryClient();
  const last = currentReviews(report, finding).at(-1);
  const [note, setNote] = useState(last?.note ?? '');
  const [decision, setDecision] = useState<ReviewEvent['decision']>(last?.decision ?? 'Review');
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const save = useMutation({
    mutationFn: () => similarityApi.review(report, finding.findingIndex!, decision, note),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['similarity-report'] });
      setOpen(false);
    },
  });
  async function openPage() {
    const tab = window.open('', '_blank');
    if (!tab) return setError('Hãy cho phép mở cửa sổ xem tệp.');
    tab.opener = null;
    try {
      const { downloadUrl } = await finalReportApi.getDownloadUrl(report.submissionFileId!, {
        inline: true,
      });
      const url = new URL(downloadUrl, window.location.origin);
      if (url.protocol !== 'https:' && url.origin !== window.location.origin) throw new Error();
      url.hash = 'page=' + finding.submissionPage;
      tab.location.replace(url.href);
      setError('');
    } catch {
      tab.close();
      setError('Không mở được tệp. Hãy kiểm tra quyền xem bản nộp.');
    }
  }
  return (
    <div className="text-xs space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        {classification(finding) && <span>{classification(finding)}</span>}
        {report.submissionFileId &&
          report.fileName?.toLowerCase().endsWith('.pdf') &&
          finding.submissionPage && (
            <button type="button" onClick={openPage} className="text-primary underline min-h-11">
              Mở trang {finding.submissionPage} của bản nộp
            </button>
          )}
        {report.canReview && finding.findingIndex != null && (
          <Button variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
            {last ? 'Sửa đánh giá' : 'Đánh giá đoạn'}
          </Button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {last && (
        <p role="status" className="break-words">
          <strong>{decisions[last.decision]}</strong> {last.note}
        </p>
      )}
      {report.canReview && open && (
        <form
          className="space-y-3 rounded-lg bg-surface-subtle p-3"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <fieldset disabled={save.isPending} className="flex flex-wrap gap-3">
            <legend className="mb-2 font-semibold">Quyết định của giảng viên</legend>
            {(Object.keys(decisions) as ReviewEvent['decision'][]).map(
              (key) =>
                (key !== 'Reset' || last) && (
                  <label key={key} className="flex gap-2 items-center cursor-pointer min-h-11">
                    <input
                      type="radio"
                      name="decision"
                      checked={decision === key}
                      onChange={() => setDecision(key)}
                    />
                    {decisions[key]}
                  </label>
                ),
            )}
          </fieldset>
          <label className="block">
            Nhận xét {decision === 'Exclude' && '(bắt buộc nêu lý do loại trừ)'}
            <textarea
              className="mt-1 w-full rounded-md border border-line-input bg-surface-card p-2 text-sm"
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          {save.isError && (
            <p role="alert">
              Chưa lưu được. Tải lại báo cáo để kiểm tra thay đổi và quyền đánh giá.
            </p>
          )}
          <Button
            type="submit"
            disabled={save.isPending || (decision === 'Exclude' && !note.trim())}
          >
            {save.isPending ? 'Đang lưu…' : 'Lưu đánh giá'}
          </Button>
        </form>
      )}
    </div>
  );
}
