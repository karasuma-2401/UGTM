import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';
import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import axios from 'axios';
import * as icons from 'lucide-react';

let currentQuery;
let queryOptions;
const dependencies = {
  react: React,
  'react/jsx-runtime': jsxRuntime,
  '@tanstack/react-query': {
    useQuery: (options) => {
      queryOptions = options;
      return currentQuery;
    },
    useQueryClient: () => ({ invalidateQueries: () => Promise.resolve() }),
    useMutation: () => ({ isPending: false, isError: false, mutate() {} }),
  },
  axios: { default: axios },
  'lucide-react': icons,
  '@/components/ui/button': {
    Button: ({ children }) => React.createElement('button', null, children),
  },
  '@/components/ui/confirm-dialog': {
    ConfirmDialog: ({ open, children }) =>
      open ? React.createElement('dialog', { open: true }, children) : null,
  },
  '@/components/ui/input': {
    Input: (props) => React.createElement('input', props),
  },
  '@/components/ui/skeleton': {
    Skeleton: ({ className }) => React.createElement('span', { className }),
  },
  '@/components/ui/status-badge': {
    StatusBadge: ({ tone, children }) =>
      React.createElement('span', { 'data-tone': tone }, children),
  },
  '@/lib/utils': {
    cn: (...classes) => classes.filter(Boolean).join(' '),
  },
  '@/shared/auth': { useAuth: () => ({ user: { id: 'current-user' } }) },
  '../services/similarityApi': { similarityApi: {} },
  '../utils/similarity': {
    normalizeSimilarityPercent: (v) => (v <= 1 ? v * 100 : v),
    formatSimilarityPercent: (v) =>
      `${(v <= 1 ? v * 100 : v).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`,
    formatRerankerScore: (v) =>
      v.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    getSimilarityScanDisplay: (status) => ({
      label: status === 'Completed' ? 'Đã hoàn tất' : status || 'Chưa có lượt quét',
      tone: status === 'Completed' ? 'success' : 'info',
    }),
  },
};
dependencies['../services/finalReportApi'] = { finalReportApi: {} };
const reviewSource = readFileSync(new URL('../src/features/thesis/components/SimilarityReview.tsx', import.meta.url), 'utf8');
const reviewModule = {};
new Function('require', 'exports', ts.transpileModule(reviewSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText)(name => dependencies[name], reviewModule);
dependencies['./SimilarityReview'] = reviewModule;

const source = readFileSync(
  new URL('../src/features/thesis/components/SimilarityReportPanel.tsx', import.meta.url),
  'utf8',
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX,
    esModuleInterop: true,
  },
});
const exports = {};
new Function('require', 'exports', outputText)((name) => {
  assert.ok(name in dependencies, `Unexpected dependency: ${name}`);
  return { __esModule: true, ...dependencies[name] };
}, exports);
const { SimilarityReportPanel } = exports;
const render = () =>
  renderToStaticMarkup(
    React.createElement(SimilarityReportPanel, { reportId: 'report-1', versionNo: 2 }),
  );

test('student receipt shows status and filename without exposing detailed matches', () => {
  currentQuery = {
    isPending: false,
    isError: false,
    isFetching: false,
    data: {
      status: 'Completed',
      statusDescription: 'Hoàn tất',
      fileName: 'report.pdf',
      fileSize: 1024,
      checksumSha256: null,
      notice: 'Chỉ xem biên nhận',
      versionNo: 2,
    },
  };
  const html = render();
  assert.match(html, /report\.pdf/);
  assert.match(html, /Chỉ xem biên nhận/);
  assert.doesNotMatch(html, /Các đoạn cần đối chiếu|Yêu cầu quét lại/);
  assert.deepEqual(queryOptions.queryKey, ['similarity-report', 'current-user', 'report-1', 2]);
});

test('authorized detailed report shows evidence and only permits retry in terminal states', () => {
  const report = {
    status: 'Completed',
    statusDescription: 'Hoàn tất',
    canRescan: true,
    summary: { similarityCoverage: 0.185, maxRerankerScore: 0.82 },
    findings: [
      {
        passageGroupId: 'g1',
        submissionPage: 2,
        submissionText: 'Đoạn bài nộp',
        sourceFilename: 'source.pdf',
        sourcePage: 3,
        sourceText: 'Đoạn nguồn',
        rerankerScore: 0.8,
        reviewRequired: true,
      },
    ],
    disclaimer: 'Không tự động kết luận.',
  };
  currentQuery = { isPending: false, isError: false, isFetching: false, data: report };
  let html = render();
  assert.match(html, /18,5%/);
  assert.match(html, /Đoạn bài nộp/);
  assert.match(html, /Đoạn nguồn/);
  assert.doesNotMatch(html, /Tài liệu tham khảo/);
  report.summary.bibliography = { entries: 12, unresolvedCount: 2, unusedCount: 3, duplicateCount: 4 };
  report.findings[0].citationStatus = 'Uncertain';
  report.summary.uncertainFindings = 1;
  html = render();
  assert.match(html, /1 cần đối chiếu/);
  report.reviewSummary = { adjustedCoverage: 0.12, sources: [], chapters: [] };
  Object.assign(report.findings[0], { findingIndex: 0, spans: [{ submission: 'bài nộp', source: 'nguồn', kind: 'verbatim' }] });
  assert.match(render(), /<mark[^>]*>bài nộp<\/mark>/);
  assert.match(render(), /Sau rà soát · 12%/);
  assert.doesNotMatch(render(), /Đánh giá đoạn/);
  report.canReview = true;
  assert.match(render(), /Đánh giá đoạn/);
  Object.assign(report.findings[0], { possibleTranslation: true, spans: [] });
  assert.match(render(), /Có thể chuyển ngữ · Chưa xác định câu tương ứng/);
  assert.doesNotMatch(render(), /<mark/);
  assert.match(html, /Mục có dấu hiệu trùng/);
  assert.match(html, />12<\/dd>/);
  report.summary.bibliography.entries = 0;
  assert.match(render(), /Chưa đọc được danh mục/);
  assert.match(html, /Yêu cầu quét lại/);
  currentQuery = { ...currentQuery, data: { ...report, status: 'Processing' } };
  html = render();
  assert.doesNotMatch(html, /Yêu cầu quét lại/);
  assert.equal(queryOptions.refetchInterval({ state: { data: currentQuery.data } }), 10000);
});

test('a forbidden response hides any previously cached detailed evidence', () => {
  currentQuery = {
    isPending: false,
    isError: true,
    isFetching: false,
    error: new axios.AxiosError('forbidden', 'ERR_BAD_REQUEST', {}, {}, { status: 403, data: {} }),
    data: { status: 'Completed', findings: [{ submissionText: 'Văn bản mật' }] },
  };
  const html = render();
  assert.match(html, /không có quyền/);
  assert.doesNotMatch(html, /Văn bản mật/);
});

test('format rejection can be retried only when the API permits recovery', () => {
  const report = {
    status: 'UnsupportedFormat',
    statusDescription: 'Dịch vụ AI không chấp nhận nội dung tệp.',
    summary: null,
    findings: [],
  };
  currentQuery = { isPending: false, isError: false, isFetching: false, data: { ...report, canRescan: true } };
  assert.match(render(), /Yêu cầu quét lại/);

  currentQuery.data = { ...report, canRescan: false };
  assert.doesNotMatch(render(), /Yêu cầu quét lại/);

  currentQuery.data = { ...report, fileName: 'Cuối kì.pdf', fileSize: 1024, notice: 'Chỉ xem biên nhận' };
  assert.doesNotMatch(render(), /Yêu cầu quét lại/);
});

let historyQuery;
let historyOptions;
const historyRequests = [];
const advisorDependencies = {
  'react/jsx-runtime': jsxRuntime,
  '@tanstack/react-query': {
    useQuery: (options) => {
      historyOptions = options;
      return historyQuery;
    },
  },
  '@/components/ui/button': dependencies['@/components/ui/button'],
  '@/components/ui/dialog': {
    Dialog: ({ title, children }) => React.createElement('section', null, title, children),
  },
  '@/components/ui/inline-alert': {
    InlineAlert: ({ title, children, action }) => React.createElement('div', { role: 'alert' }, title, children, action),
  },
  '@/shared/auth': dependencies['@/shared/auth'],
  '../../services/finalReportApi': {
    finalReportApi: {
      getFinalReportHistory: async (groupId, signal) => {
        historyRequests.push({ groupId, signal });
        return null;
      },
    },
  },
  '../../utils/thesisErrors': { getThesisErrorMessage: (error) => error.message },
  '../SimilarityReportPanel': {
    SimilarityReportPanel: ({ reportId, versionNo }) => React.createElement('div', {
      'data-report-id': reportId,
      'data-version': versionNo,
    }),
  },
};
const advisorSource = readFileSync(
  new URL('../src/features/thesis/components/similarity/FinalReportSimilarityDialog.tsx', import.meta.url),
  'utf8',
);
const advisorOutput = ts.transpileModule(advisorSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
});
const advisorExports = {};
new Function('require', 'exports', advisorOutput.outputText)((name) => {
  assert.ok(name in advisorDependencies, `Unexpected dependency: ${name}`);
  return { __esModule: true, ...advisorDependencies[name] };
}, advisorExports);
const renderAdvisor = (groupId = 'advised-group', report) => renderToStaticMarkup(
  React.createElement(advisorExports.FinalReportSimilarityDialog, {
    group: { groupId, groupCode: 'NH-DEMO', studentNames: 'Sinh viên hướng dẫn', topicTitleVi: 'Đề tài đang chọn' },
    onClose() {},
    report,
  }),
);

test('advisor opens the selected group latest report independently of council assignments', async () => {
  historyQuery = { isPending: false, isError: false, data: { finalReportId: 'report-3', currentVersionNo: 3 } };
  const html = renderAdvisor();
  assert.match(html, /Sinh viên hướng dẫn/);
  assert.match(html, /Phiên bản v3/);
  assert.match(html, /data-report-id="report-3" data-version="3"/);
  assert.deepEqual(historyOptions.queryKey, ['topic-advising-final-report', 'current-user', 'advised-group']);
  const signal = new AbortController().signal;
  await historyOptions.queryFn({ signal });
  assert.deepEqual(historyRequests.at(-1), { groupId: 'advised-group', signal });
  renderAdvisor('another-group');
  assert.equal(historyOptions.queryKey[2], 'another-group');
});

test('advisor report distinguishes loading, missing submission and denied access without cached evidence', () => {
  historyQuery = { isPending: true, isError: false };
  assert.match(renderAdvisor(), /Đang tải báo cáo cuối kỳ/);
  historyQuery = { isPending: false, isError: false, data: null };
  assert.match(renderAdvisor(), /Nhóm chưa nộp báo cáo cuối kỳ/);
  historyQuery = {
    isPending: false, isError: true, error: new Error('Không có quyền truy cập'),
    data: { finalReportId: 'cached-report', currentVersionNo: 3 },
  };
  const html = renderAdvisor();
  assert.match(html, /Không có quyền truy cập/);
  assert.match(html, /Thử lại/);
  assert.doesNotMatch(html, /data-report-id|cached-report/);
});

test('reviewer opens only the assignment version without fetching full group history', () => {
  historyQuery = { isPending: true, isError: false };
  const html = renderAdvisor('reviewed-group', { finalReportId: 'approved-report', versionNo: 2, fileName: 'Bản được giao.pdf' });
  assert.equal(historyOptions.enabled, false);
  assert.match(html, /data-report-id="approved-report" data-version="2"/);
  assert.match(html, /Bản được giao.pdf/);
  assert.doesNotMatch(html, /Đang tải báo cáo cuối kỳ/);
});
