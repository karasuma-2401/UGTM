import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  BookOpen,
  ChevronRight,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FileText,
  History,
  Printer,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge, type StatusTone } from '@/components/ui/status-badge';
import { cn } from '@/lib/utils';
import { similarityApi } from '../services/similarityApi';
import { finalReportApi } from '../services/finalReportApi';
import type {
  SimilarityFinding,
  SimilarityReport,
  ReviewEvent,
  CoverageRow,
} from '../types/similarity.types';
import { formatSimilarityPercent, normalizeSimilarityPercent } from '../utils/similarity';

const decisions: Record<ReviewEvent['decision'], string> = {
  Valid: 'Hợp lệ',
  Review: 'Cần xem xét',
  Exclude: 'Loại khỏi tỷ lệ',
  Reset: 'Hủy đánh giá',
};

const decisionTones: Record<ReviewEvent['decision'], StatusTone> = {
  Valid: 'success',
  Review: 'warning',
  Exclude: 'neutral',
  Reset: 'neutral',
};

const decisionOptionStyles: Record<ReviewEvent['decision'], { active: string; idle: string }> = {
  Valid: {
    active: 'border-tone-success-border bg-tone-success-bg text-tone-success-strong shadow-2xs',
    idle: 'border-line-input/80 bg-surface-card text-ink-body hover:bg-surface-hover',
  },
  Review: {
    active: 'border-tone-warning-border bg-tone-warning-bg text-tone-warning-strong shadow-2xs',
    idle: 'border-line-input/80 bg-surface-card text-ink-body hover:bg-surface-hover',
  },
  Exclude: {
    active: 'border-tone-danger-border bg-tone-danger-bg text-tone-danger-strong shadow-2xs',
    idle: 'border-line-input/80 bg-surface-card text-ink-body hover:bg-surface-hover',
  },
  Reset: {
    active: 'border-line-strong bg-surface-muted text-ink-primary shadow-2xs',
    idle: 'border-line-input/80 bg-surface-card text-ink-muted hover:bg-surface-hover',
  },
};

const kinds: Record<string, string> = {
  verbatim: 'Nguyên văn',
  near_verbatim: 'Gần nguyên văn',
  paraphrase: 'Diễn giải',
  summary: 'Tóm lược',
  translation: 'Có thể chuyển ngữ',
};

function formatDateTime(iso?: string | null) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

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
      <mark
        key={end}
        className="rounded-xs bg-amber-200/85 px-0.5 text-slate-950 box-decoration-clone dark:bg-amber-400/25 dark:text-amber-100"
      >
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

function rowRatio(row: CoverageRow) {
  if (!row.scanned) return 0;
  return Math.min(1, row.matched / row.scanned);
}

function rowPercent(row: CoverageRow) {
  return formatSimilarityPercent(rowRatio(row));
}

function printReport(report: SimilarityReport) {
  const tab = window.open('', '_blank');
  if (!tab) return false;
  tab.opener = null;
  const doc = tab.document;
  doc.title = 'Báo cáo tương đồng UGTM';

  const style = doc.createElement('style');
  style.textContent = [
    '@page{size:A4;margin:16mm}',
    '*{box-sizing:border-box}',
    'body{font:10.5pt/1.55 "Inter","Segoe UI",Arial,sans-serif;color:#0f172a;margin:0;overflow-wrap:anywhere}',
    'header{border-bottom:2px solid #0f172a;padding-bottom:10pt;margin-bottom:14pt}',
    'h1{font-size:16pt;margin:0 0 4pt;letter-spacing:-0.01em}',
    'h2{font-size:11.5pt;margin:14pt 0 6pt;padding-bottom:3pt;border-bottom:1px solid #cbd5e1;break-after:avoid}',
    '.meta{display:grid;grid-template-columns:1fr 1fr;gap:4pt 16pt;font-size:9.5pt;color:#334155;margin-top:8pt}',
    '.kpis{display:flex;gap:12pt;margin:10pt 0 12pt;padding:8pt 10pt;border:1px solid #cbd5e1;border-radius:6pt;background:#f8fafc}',
    '.kpi{flex:1}.kpi-label{font-size:8.5pt;color:#475569}.kpi-val{font-size:13pt;font-weight:700;font-variant-numeric:tabular-nums}',
    '.note{font-size:9pt;color:#475569;margin:0 0 10pt}',
    'table{width:100%;border-collapse:collapse;font-size:9.5pt;margin-bottom:10pt}',
    'th,td{border:1px solid #cbd5e1;padding:4pt 7pt;text-align:left}',
    'th{background:#f1f5f9;font-weight:600}',
    'td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;width:72pt}',
    '.finding{border:1px solid #cbd5e1;border-radius:6pt;padding:8pt 10pt;margin:8pt 0;break-inside:avoid}',
    '.finding-head{font-weight:700;font-size:10pt;margin:0 0 6pt;color:#0f172a}',
    '.cols{display:grid;grid-template-columns:1fr 1fr;gap:8pt}',
    '.box{border:1px solid #e2e8f0;border-radius:4pt;padding:6pt 8pt;background:#ffffff}',
    '.box-title{font-size:8.5pt;font-weight:600;color:#475569;margin:0 0 4pt}',
    'p{margin:4pt 0;white-space:pre-wrap}',
    '.review-item{font-size:8.5pt;color:#334155;margin-top:4pt;padding-top:4pt;border-top:1px dashed #cbd5e1}',
  ].join('');
  doc.head.append(style);

  const el = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    text?: string,
    className?: string,
  ) => {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };

  const header = el('header');
  header.append(el('h1', doc.title));
  header.append(el('p', report.topicTitle || report.fileName || 'Báo cáo khóa luận'));
  const meta = el('div', undefined, 'meta');
  meta.append(el('div', `Nhóm: ${report.groupId || 'Chưa rõ'} · Phiên bản v${report.versionNo}`));
  meta.append(el('div', `Sinh viên: ${report.students?.join(', ') || 'Chưa có thông tin'}`));
  meta.append(el('div', `Giảng viên hướng dẫn: ${report.advisorName || 'Chưa có thông tin'}`));
  meta.append(
    el(
      'div',
      `Lượt quét: ${report.scanId} · ${report.completedAt ? formatDateTime(report.completedAt) : ''}`,
    ),
  );
  header.append(meta);
  doc.body.append(header);

  const kpis = el('div', undefined, 'kpis');
  if (report.summary) {
    const kpi1 = el('div', undefined, 'kpi');
    kpi1.append(el('div', 'AI ban đầu', 'kpi-label'));
    kpi1.append(el('div', formatSimilarityPercent(report.summary.similarityCoverage), 'kpi-val'));
    kpis.append(kpi1);
  }
  if (report.reviewSummary?.adjustedCoverage != null) {
    const kpi2 = el('div', undefined, 'kpi');
    kpi2.append(el('div', 'Sau rà soát', 'kpi-label'));
    kpi2.append(
      el('div', formatSimilarityPercent(report.reviewSummary.adjustedCoverage), 'kpi-val'),
    );
    kpis.append(kpi2);
  }
  const kpi3 = el('div', undefined, 'kpi');
  kpi3.append(el('div', 'Số đoạn đối chiếu', 'kpi-label'));
  kpi3.append(el('div', String(report.findings.length), 'kpi-val'));
  kpis.append(kpi3);
  doc.body.append(kpis);

  doc.body.append(
    el('p', report.disclaimer || 'Kết quả tương đồng cần được giảng viên thẩm định.', 'note'),
  );

  for (const [heading, rows] of [
    ['Phân bổ theo chương', report.reviewSummary?.chapters],
    ['Phân bổ theo nguồn', report.reviewSummary?.sources],
  ] as const) {
    if (!rows?.length) continue;
    doc.body.append(el('h2', heading));
    const table = el('table');
    const thead = el('thead');
    const trHead = el('tr');
    trHead.append(el('th', heading === 'Phân bổ theo chương' ? 'Chương' : 'Tài liệu nguồn'));
    trHead.append(el('th', 'Tỷ lệ'));
    thead.append(trHead);
    table.append(thead);
    const tbody = el('tbody');
    for (const row of rows) {
      const tr = el('tr');
      tr.append(el('td', row.label));
      tr.append(el('td', rowPercent(row), 'num'));
      tbody.append(tr);
    }
    table.append(tbody);
    doc.body.append(table);
  }

  if (report.findings.length > 0) {
    doc.body.append(el('h2', `Chi tiết đoạn đối chiếu (${report.findings.length})`));
  }

  report.findings.forEach((finding, i) => {
    const card = el('div', undefined, 'finding');
    const headText = [
      `Đối chiếu ${i + 1}`,
      finding.submissionPage ? `Trang ${finding.submissionPage}` : null,
      classification(finding) || null,
    ]
      .filter(Boolean)
      .join(' · ');
    card.append(el('div', headText, 'finding-head'));

    const cols = el('div', undefined, 'cols');
    const left = el('div', undefined, 'box');
    left.append(el('div', 'Đoạn văn trong bài nộp', 'box-title'));
    left.append(el('p', finding.submissionText));
    cols.append(left);

    const right = el('div', undefined, 'box');
    right.append(
      el(
        'div',
        `Nguồn: ${finding.sourceFilename || finding.sourceKey || 'Chưa rõ'}${
          finding.sourcePage ? ` · Trang ${finding.sourcePage}` : ''
        }`,
        'box-title',
      ),
    );
    right.append(el('p', finding.sourceText));
    cols.append(right);
    card.append(cols);

    if (finding.citationExplanation) {
      card.append(el('p', finding.citationExplanation, 'note'));
    }

    for (const e of currentReviews(report, finding)) {
      card.append(
        el(
          'div',
          `${formatDateTime(e.reviewedAt)} · ${decisions[e.decision]}${e.note ? ` — ${e.note}` : ''}`,
          'review-item',
        ),
      );
    }
    doc.body.append(card);
  });

  tab.focus();
  tab.print();
  return true;
}

type OverviewTab = 'sources' | 'chapters' | 'history';

export function ReviewOverview({
  report,
  select,
  activeScope,
}: {
  report: SimilarityReport;
  select: (value: string, chapter: boolean) => void;
  activeScope?: { label: string; chapter: boolean } | null;
}) {
  const [blocked, setBlocked] = useState(false);
  const [activeTab, setActiveTab] = useState<OverviewTab | null>(null);
  const stats = report.reviewSummary;
  if (report.status !== 'Completed' || !stats) return null;

  const history = report.reviews ?? [];
  const adjustedPercent =
    stats.adjustedCoverage != null ? normalizeSimilarityPercent(stats.adjustedCoverage) : null;
  const rawPercent =
    report.summary != null ? normalizeSimilarityPercent(report.summary.similarityCoverage) : null;
  const delta =
    adjustedPercent != null && rawPercent != null ? adjustedPercent - rawPercent : null;

  const adjustedTone =
    adjustedPercent == null
      ? 'text-ink-muted'
      : adjustedPercent >= 30
        ? 'text-tone-danger-text'
        : adjustedPercent >= 15
          ? 'text-tone-warning-text'
          : 'text-tone-success-text';

  const tabs: { key: OverviewTab; label: string; count: number; icon: typeof FileText }[] = [];
  if (stats.sources.length > 0) {
    tabs.push({ key: 'sources', label: 'Theo nguồn', count: stats.sources.length, icon: FileText });
  }
  if (stats.chapters.length > 0) {
    tabs.push({
      key: 'chapters',
      label: 'Theo chương',
      count: stats.chapters.length,
      icon: BookOpen,
    });
  }
  if (history.length > 0) {
    tabs.push({
      key: 'history',
      label: 'Lịch sử đánh giá',
      count: history.length,
      icon: History,
    });
  }

  const effectiveTab = activeTab && tabs.some((t) => t.key === activeTab) ? activeTab : null;
  const contextMeta = [
    report.students?.length ? report.students.join(', ') : null,
    report.advisorName ? `GVHD: ${report.advisorName}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <section
      aria-label="Rà soát tương đồng"
      className="rounded-2xl border border-line/80 bg-surface-card divide-y divide-line-subtle overflow-hidden shadow-2xs"
    >
      <div className="px-4 py-3.5 sm:px-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className={cn('text-sm font-bold tabular-nums', adjustedTone)}>
              Sau rà soát ·{' '}
              {stats.adjustedCoverage == null
                ? 'Chưa đủ dữ liệu'
                : formatSimilarityPercent(stats.adjustedCoverage)}
            </h4>
            {delta != null && Math.abs(delta) >= 0.05 && (
              <StatusBadge tone={delta < 0 ? 'success' : 'neutral'}>
                {delta > 0 ? '+' : ''}
                {delta.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}% so với AI ban đầu
              </StatusBadge>
            )}
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Chỉ loại các đoạn được xác nhận loại trừ. Phần trùng với nguồn khác vẫn được tính.
          </p>
          {(report.topicTitle || contextMeta) && (
            <div className="pt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-secondary">
              {report.topicTitle && (
                <span className="font-medium text-ink-heading">{report.topicTitle}</span>
              )}
              {report.topicTitle && contextMeta && (
                <span aria-hidden="true" className="text-ink-subtle">
                  ·
                </span>
              )}
              {contextMeta && <span className="text-ink-muted">{contextMeta}</span>}
            </div>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 rounded-lg bg-surface-card text-xs shrink-0"
          onClick={() => setBlocked(!printReport(report))}
        >
          <Printer className="size-3.5 mr-1.5 text-ink-muted" />
          In / Lưu PDF
        </Button>
      </div>

      {blocked && (
        <div
          role="alert"
          className="px-4 py-2.5 sm:px-5 bg-tone-danger-bg text-tone-danger-text text-xs flex items-center gap-2"
        >
          <AlertCircle className="size-3.5 shrink-0" />
          <span>Hãy cho phép mở cửa sổ in trên trình duyệt để xuất báo cáo PDF.</span>
        </div>
      )}

      {tabs.length > 0 && (
        <div className="bg-surface-subtle/40">
          <div className="px-4 py-2.5 sm:px-5 flex flex-wrap items-center gap-1.5">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isOpen = effectiveTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setActiveTab(isOpen ? null : tab.key)}
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
                    isOpen
                      ? 'border-primary/40 bg-primary/10 text-primary'
                      : 'border-line-input/80 bg-surface-card text-ink-secondary hover:bg-surface-hover',
                  )}
                >
                  <Icon className="size-3.5 shrink-0 opacity-80" />
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'rounded-md px-1.5 py-0 text-[11px] font-semibold tabular-nums',
                      isOpen ? 'bg-primary/15 text-primary' : 'bg-surface-muted text-ink-muted',
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {effectiveTab && (
            <div className="border-t border-line-subtle bg-surface-card px-4 py-3 sm:px-5 space-y-2.5">
              {(effectiveTab === 'sources' || effectiveTab === 'chapters') && (
                <>
                  <p className="text-[11px] text-ink-muted">
                    {effectiveTab === 'sources'
                      ? 'Tỷ lệ trên toàn bài. Các nguồn có thể chồng lấn. Bấm vào một dòng để lọc các đoạn đối chiếu tương ứng.'
                      : 'Tỷ lệ trong từng chương, phân theo vị trí bắt đầu đoạn. Bấm vào một chương để lọc đoạn đối chiếu.'}
                  </p>
                  <div className="max-h-60 overflow-y-auto divide-y divide-line-subtle/70">
                    {(effectiveTab === 'sources' ? stats.sources : stats.chapters).map((row, i) => {
                      const pct = normalizeSimilarityPercent(rowRatio(row));
                      const isSelected =
                        activeScope?.label === row.label &&
                        activeScope.chapter === (effectiveTab === 'chapters');
                      const barTone =
                        pct >= 30
                          ? 'bg-rose-500'
                          : pct >= 15
                            ? 'bg-amber-500'
                            : 'bg-primary/70';

                      return (
                        <button
                          type="button"
                          key={`${row.label}-${i}`}
                          onClick={() => select(row.label, effectiveTab === 'chapters')}
                          className={cn(
                            'group flex w-full items-center gap-3 px-2.5 py-2 text-left text-xs transition-colors cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
                            isSelected
                              ? 'bg-primary/8 text-primary'
                              : 'hover:bg-surface-hover text-ink-primary',
                          )}
                        >
                          <span
                            className={cn(
                              'min-w-0 flex-1 truncate font-medium',
                              isSelected ? 'text-primary' : 'group-hover:text-primary',
                            )}
                            title={row.label}
                          >
                            {row.label}
                          </span>
                          <div className="hidden sm:block h-1.5 w-24 shrink-0 rounded-full bg-surface-muted overflow-hidden">
                            <div
                              className={cn('h-full rounded-full', barTone)}
                              style={{ width: `${Math.min(100, Math.max(4, pct))}%` }}
                            />
                          </div>
                          <span className="w-12 shrink-0 text-right font-semibold tabular-nums text-ink-secondary">
                            {rowPercent(row)}
                          </span>
                          <ChevronRight className="size-3.5 shrink-0 text-ink-subtle group-hover:text-primary transition-colors" />
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {effectiveTab === 'history' && (
                <ol className="max-h-60 overflow-y-auto divide-y divide-line-subtle text-xs">
                  {history.map((e, i) => {
                    const isPreviousScan =
                      e.completedAt !== report.completedAt || e.jobId !== report.jobId;
                    return (
                      <li
                        key={`${e.reviewedAt}-${e.findingIndex}-${i}`}
                        className="py-2 first:pt-0 last:pb-0 flex flex-wrap items-start justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge tone={decisionTones[e.decision]}>
                              {decisions[e.decision]}
                            </StatusBadge>
                            <span className="font-semibold text-ink-heading tabular-nums">
                              Đối chiếu {e.findingIndex + 1}
                            </span>
                            {isPreviousScan && (
                              <span className="rounded-md bg-surface-muted px-1.5 py-0.5 text-[11px] font-medium text-ink-muted">
                                Lượt quét cũ
                              </span>
                            )}
                          </div>
                          {e.note && (
                            <p className="text-ink-body leading-relaxed break-words">{e.note}</p>
                          )}
                        </div>
                        <div className="shrink-0 text-right text-[11px] text-ink-muted tabular-nums space-y-0.5">
                          <p>{formatDateTime(e.reviewedAt)}</p>
                          <p className="text-ink-subtle">ID: {e.reviewerId.slice(0, 8)}</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          )}
        </div>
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

  const classText = classification(finding);
  const canOpenPdfPage = Boolean(
    report.submissionFileId &&
      report.fileName?.toLowerCase().endsWith('.pdf') &&
      finding.submissionPage,
  );
  const canReviewFinding = Boolean(report.canReview && finding.findingIndex != null);

  if (!classText && !canOpenPdfPage && !canReviewFinding && !last && !error) {
    return null;
  }

  return (
    <div className="pt-2.5 border-t border-line-subtle/80 text-xs space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {classText && (
            <span
              className={cn(
                'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium',
                finding.possibleTranslation && !finding.spans?.length
                  ? 'border-tone-warning-border bg-tone-warning-bg text-tone-warning-strong'
                  : 'border-line/80 bg-surface-muted/70 text-ink-secondary',
              )}
            >
              {classText}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canOpenPdfPage && (
            <button
              type="button"
              onClick={openPage}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-transparent px-2.5 text-xs font-medium text-primary hover:bg-primary/8 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            >
              <ExternalLink className="size-3.5 shrink-0" />
              <span>Mở trang {finding.submissionPage} của bản nộp</span>
            </button>
          )}
          {canReviewFinding && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 rounded-lg bg-surface-card text-xs"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              <ClipboardCheck className="size-3.5 mr-1.5 text-ink-muted" />
              {last ? 'Sửa đánh giá' : 'Đánh giá đoạn'}
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-tone-danger-border bg-tone-danger-bg px-3 py-2 text-xs text-tone-danger-text"
        >
          <AlertCircle className="size-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {last && (
        <div
          role="status"
          className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-line/80 bg-surface-subtle/70 px-3 py-2"
        >
          <div className="min-w-0 flex-1 flex flex-wrap items-center gap-2">
            <StatusBadge tone={decisionTones[last.decision]}>
              <strong>{decisions[last.decision]}</strong>
            </StatusBadge>
            {last.note && (
              <span className="text-ink-body leading-relaxed break-words">{last.note}</span>
            )}
          </div>
          {last.reviewedAt && (
            <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted tabular-nums shrink-0">
              <Clock className="size-3 text-ink-subtle" />
              {formatDateTime(last.reviewedAt)}
            </span>
          )}
        </div>
      )}

      {report.canReview && open && (
        <form
          className="space-y-3 rounded-xl border border-line/90 bg-surface-subtle/60 p-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <fieldset disabled={save.isPending} className="space-y-2">
            <legend className="text-xs font-semibold text-ink-heading">
              Quyết định của giảng viên
            </legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(decisions) as ReviewEvent['decision'][]).map(
                (key) =>
                  (key !== 'Reset' || last) && (
                    <label
                      key={key}
                      className={cn(
                        'inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer select-none focus-within:ring-2 focus-within:ring-primary/30',
                        decision === key
                          ? decisionOptionStyles[key].active
                          : decisionOptionStyles[key].idle,
                      )}
                    >
                      <input
                        type="radio"
                        name={`decision-${finding.findingIndex}`}
                        className="sr-only"
                        checked={decision === key}
                        onChange={() => setDecision(key)}
                      />
                      <span>{decisions[key]}</span>
                    </label>
                  ),
              )}
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`review-note-${finding.findingIndex}`}
                className="text-xs font-medium text-ink-secondary"
              >
                Nhận xét{' '}
                {decision === 'Exclude' && (
                  <span className="text-tone-danger-text font-normal">
                    (bắt buộc nêu lý do loại trừ)
                  </span>
                )}
              </label>
              <span className="text-[11px] text-ink-subtle tabular-nums">{note.length}/1000</span>
            </div>
            <textarea
              id={`review-note-${finding.findingIndex}`}
              rows={2}
              className="w-full rounded-lg border border-line-input bg-surface-card px-3 py-2 text-xs sm:text-sm text-ink-primary placeholder:text-ink-subtle focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 transition-colors"
              placeholder={
                decision === 'Exclude'
                  ? 'Nêu rõ lý do loại đoạn này khỏi tỷ lệ tương đồng...'
                  : 'Ghi chú thẩm định thêm (không bắt buộc)...'
              }
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {save.isError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-tone-danger-border bg-tone-danger-bg px-3 py-2 text-xs text-tone-danger-text"
            >
              <AlertCircle className="size-3.5 shrink-0" />
              <span>Chưa lưu được. Tải lại báo cáo để kiểm tra thay đổi và quyền đánh giá.</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-0.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 rounded-lg text-xs"
              disabled={save.isPending}
              onClick={() => setOpen(false)}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              size="sm"
              className="h-8 rounded-lg text-xs"
              disabled={save.isPending || (decision === 'Exclude' && !note.trim())}
            >
              {save.isPending ? 'Đang lưu…' : 'Lưu đánh giá'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
