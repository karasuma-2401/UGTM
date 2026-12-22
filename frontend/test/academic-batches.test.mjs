import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';
import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import * as icons from 'lucide-react';

function loadModule(path, dependencies = {}) {
  const source = readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  });
  const exports = {};
  new Function('require', 'exports', outputText)((name) => {
    assert.ok(name in dependencies, `Unexpected dependency: ${name}`);
    return { __esModule: true, ...dependencies[name] };
  }, exports);
  return exports;
}

const { getCurrentBatches } = loadModule('shared/academic-periods/currentBatches.ts');
const { STANDARD_7_STAGES } = loadModule('features/academic/types/period.types.ts');
const { buildTimelineStagesView, formatShortDateVi } = loadModule(
  'shared/academic-periods/timelineStages.ts',
  {
    '@/features/academic/types/period.types': { STANDARD_7_STAGES },
  },
);
const baseBatch = {
  id: 'current',
  batchName: 'Khóa luận thử nghiệm',
  academicYear: '2026-2027',
  semester: 1,
  startDate: '2026-10-01',
  endDate: '2026-11-01',
  timeZoneId: 'Asia/Ho_Chi_Minh',
  status: 'Open',
};
const now = new Date('2026-10-22T05:00:00Z');

test('only Open batches covering today are current; future, expired and closed batches are excluded', () => {
  const batches = [
    baseBatch,
    { ...baseBatch, id: 'draft', status: 'Draft' },
    { ...baseBatch, id: 'closed', status: 'Closed' },
    { ...baseBatch, id: 'archived', status: 'Archived' },
    { ...baseBatch, id: 'past', startDate: '2025-01-01', endDate: '2025-12-01' },
    { ...baseBatch, id: 'future', startDate: '2027-01-01', endDate: '2027-12-01' },
  ];
  assert.deepEqual(getCurrentBatches(batches, now), [baseBatch]);
  assert.deepEqual(getCurrentBatches([], now), []);
});

test('start and end dates are inclusive in each batch timezone, not the browser timezone', () => {
  const boundary = new Date('2026-10-21T17:30:00Z');
  const starting = { ...baseBatch, startDate: '2026-10-22' };
  assert.equal(getCurrentBatches([starting], boundary).length, 1);
  assert.equal(getCurrentBatches([{ ...starting, timeZoneId: 'UTC' }], boundary).length, 0);
  const ending = { ...baseBatch, endDate: '2026-10-22' };
  assert.equal(getCurrentBatches([ending], new Date('2026-10-22T16:59:59Z')).length, 1);
  assert.equal(getCurrentBatches([ending], new Date('2026-10-22T17:00:00Z')).length, 0);
});

test('overlapping current batches are all retained in stable order without mutating API data', () => {
  const later = { ...baseBatch, id: 'later', startDate: '2026-10-15' };
  const batches = [baseBatch, later];
  assert.deepEqual(getCurrentBatches(batches, now), [later, baseBatch]);
  assert.deepEqual(batches, [baseBatch, later]);
  assert.deepEqual(getCurrentBatches([{ ...baseBatch, timeZoneId: 'Invalid/Zone' }], now), []);
});

function apiFixture(get) {
  return loadModule('shared/academic-periods/academicBatchApi.ts', {
    '@/shared/api': { httpClient: { get } },
  }).academicBatchApi;
}

test('shared batch API reads all pages, preserving cancellation and backend values', async () => {
  const requests = [];
  const signal = new AbortController().signal;
  const api = apiFixture(async (path, options) => {
    requests.push([path, options]);
    const page = options.params.pageNumber;
    return {
      data: {
        success: true,
        data: {
          items: [{ ...baseBatch, id: `batch-${page}` }],
          hasNextPage: page === 1,
        },
      },
    };
  });
  const batches = await api.getAll(signal);
  assert.deepEqual(
    batches.map((batch) => batch.id),
    ['batch-1', 'batch-2'],
  );
  assert.equal(batches[0].timeZoneId, baseBatch.timeZoneId);
  assert.deepEqual(
    requests,
    [1, 2].map((pageNumber) => [
      '/api/academic-periods/batches',
      { params: { pageNumber, pageSize: 100 }, signal },
    ]),
  );
});

test('a failed batch request cannot be mistaken for an empty successful list', async () => {
  const api = apiFixture(async () => ({
    data: {
      success: false,
      error: { message: 'Không có quyền đọc đợt KLTN.' },
    },
  }));
  await assert.rejects(api.getAll(), /Không có quyền đọc đợt KLTN/);
});

test('timeline API uses the existing batch endpoint and forwards cancellation', async () => {
  const requests = [];
  const timeline = { batchId: 'batch-1', stages: [] };
  const api = apiFixture(async (...args) => {
    requests.push(args);
    return { data: { success: true, data: timeline } };
  });
  const signal = new AbortController().signal;
  assert.deepEqual(await api.getTimeline('batch-1', signal), timeline);
  assert.deepEqual(requests, [['/api/academic-periods/batches/batch-1/timeline', { signal }]]);
});

test('proposal schedule displays the configured stage and timezone without inventing a deadline', () => {
  let queryOptions;
  let data = {
    batchId: 'batch-1',
    currentLocalDate: '2026-10-03',
    timeZoneId: 'Asia/Ho_Chi_Minh',
    stages: [
      {
        stageCode: 'TOPIC_PREPARATION',
        stageName: 'Chuẩn bị và công bố đề tài',
        startDate: '2026-10-01',
        endDate: '2026-10-07',
        deadlineAtUtc: '2026-10-07T09:00:00Z',
      },
    ],
  };
  const { TopicProposalSchedule } = loadModule(
    'features/topics/components/TopicProposalSchedule.tsx',
    {
      'react/jsx-runtime': jsxRuntime,
      '@tanstack/react-query': {
        useQuery: (options) => {
          queryOptions = options;
          return { data, isPending: false, isError: false };
        },
      },
      'lucide-react': { CalendarDays: () => null },
      '@/components/ui/button': { Button: () => null },
      '@/shared/auth': {
        useAuth: () => ({ user: { id: 'lecturer-1' }, hasPermission: () => true }),
      },
      '@/shared/academic-periods/academicBatchApi': { academicBatchApi: {} },
    },
  );
  const render = () =>
    renderToStaticMarkup(React.createElement(TopicProposalSchedule, { batchId: 'batch-1' }));
  const html = render();
  assert.deepEqual(queryOptions.queryKey, ['academic-batch-timeline', 'lecturer-1', 'batch-1']);
  assert.match(html, /Chuẩn bị và công bố đề tài/);
  assert.match(html, /16:00/);
  assert.match(html, /Đang trong giai đoạn/);
  data = { ...data, stages: [] };
  assert.match(render(), /chưa có lịch chuẩn bị đề tài/);
  assert.doesNotMatch(render(), /16:00/);
});

test('shared query scopes cache by user and only fetches with read permission', async () => {
  let options;
  let user = { id: 'user-1' };
  let permitted = true;
  let forwarded;
  const { useAcademicBatches } = loadModule('shared/academic-periods/useAcademicBatches.ts', {
    '@tanstack/react-query': {
      useQuery: (value) => {
        options = value;
        return value;
      },
    },
    '@/shared/auth': {
      useAuth: () => ({
        user,
        hasPermission: (permission) => {
          assert.equal(permission, 'academic.batches.read');
          return permitted;
        },
      }),
    },
    './academicBatchApi': {
      academicBatchApi: {
        getAll: async (signal) => {
          forwarded = signal;
          return [];
        },
      },
    },
  });
  useAcademicBatches();
  assert.deepEqual(options.queryKey, ['academic-batches', 'user-1']);
  assert.equal(options.enabled, true);
  assert.equal(options.refetchInterval, 60_000);
  assert.equal(options.refetchOnWindowFocus, 'always');
  assert.equal(options.refetchOnReconnect, 'always');
  const signal = new AbortController().signal;
  await options.queryFn({ signal });
  assert.equal(forwarded, signal);
  user = { id: 'user-2' };
  useAcademicBatches();
  assert.deepEqual(options.queryKey, ['academic-batches', 'user-2']);
  permitted = false;
  useAcademicBatches();
  assert.equal(options.enabled, false);
  user = null;
  useAcademicBatches();
  assert.equal(options.enabled, false);
});

function renderCurrentBatch(query = {}, canRead = true) {
  let retry;
  let dialogProps;
  const { CurrentAcademicBatch } = loadModule('shared/layout/CurrentAcademicBatch.tsx', {
    react: React,
    'react/jsx-runtime': jsxRuntime,
    'lucide-react': icons,
    '@/components/ui/button': {
      Button: ({ children, onClick, ...props }) => {
        retry = onClick;
        return React.createElement('button', props, children);
      },
    },
    '@/shared/auth': { useAuth: () => ({ hasPermission: () => canRead }) },
    '@/shared/academic-periods/currentBatches': { getCurrentBatches },
    '@/shared/academic-periods/timelineStages': { formatShortDateVi },
    '@/shared/academic-periods/useAcademicBatches': {
      useAcademicBatches: () => ({
        data: [],
        isPending: false,
        isError: false,
        isFetching: false,
        refetch() {},
        ...query,
      }),
    },
    './CurrentBatchTimelineDialog': {
      CurrentBatchTimelineDialog: (props) => {
        dialogProps = props;
        return null;
      },
    },
  });
  return {
    html: renderToStaticMarkup(React.createElement(CurrentAcademicBatch)),
    retry: () => retry?.(),
    dialogProps,
  };
}

test('sidebar distinguishes loading, empty, missing permission and retryable API failure', () => {
  assert.match(renderCurrentBatch({ isPending: true }).html, /Đang tải thông tin đợt/);
  assert.match(renderCurrentBatch().html, /Chưa có đợt hiện hành/);
  assert.match(renderCurrentBatch({}, false).html, /chưa có quyền xem đợt KLTN/);
  let retries = 0;
  const error = renderCurrentBatch({
    isError: true,
    refetch: () => {
      retries++;
    },
  });
  assert.match(error.html, /Chưa tải được thông tin đợt KLTN/);
  assert.doesNotMatch(error.html, /Chưa có đợt hiện hành/);
  error.retry();
  assert.equal(retries, 1);
});

test('sidebar uses API names/year/semester and displays every current batch without the old mock', () => {
  const ongoing = { ...baseBatch, startDate: '2000-01-01', endDate: '2099-12-31' };
  const { html } = renderCurrentBatch({
    data: [ongoing, { ...ongoing, id: 'second', batchName: 'Đợt bổ sung' }],
  });
  assert.match(html, /Có 2 đợt đang diễn ra/);
  assert.match(html, /Khóa luận thử nghiệm/);
  assert.match(html, /Đợt bổ sung/);
  assert.match(html, /HK1/);
  assert.match(html, /2026-2027/);
  assert.doesNotMatch(html, /2025-2026/);
});

test('usePeriod invalidates shared academic-batches query when opening or saving a batch', async () => {
  const invalidatedKeys = [];
  const { usePeriod } = loadModule('features/academic/hooks/periods/usePeriod.ts', {
    react: {
      useEffect: () => {},
      useCallback: (fn) => fn,
    },
    '@tanstack/react-query': {
      useQueryClient: () => ({
        invalidateQueries: async ({ queryKey }) => {
          invalidatedKeys.push(queryKey);
        },
      }),
    },
    '@/shared/auth': {
      useAuth: () => ({ hasPermission: () => true }),
    },
    './usePeriodModals': {
      usePeriodModals: () => ({
        setNotice: () => {},
        setErrorMessage: () => {},
        setIsChangeReasonOpen: () => {},
      }),
    },
    './usePeriodData': {
      usePeriodData: () => ({
        selectedBatchId: 'batch-1',
        setSelectedBatchId: () => {},
        currentBatch: { id: 'batch-1', status: 'Draft' },
        setCurrentBatch: () => {},
        isLoadingDetail: false,
        fetchBatches: async () => [],
        loadBatchDetail: async () => null,
      }),
    },
    './usePeriodSchedule': {
      usePeriodSchedule: () => ({
        resetForm: () => {},
        populateFromDetail: () => {},
        startDate: '2026-10-01',
        batchName: 'Đợt 1',
        academicYear: '2026-2027',
        semester: 1,
        computedStages: [],
        syllabusDeadline: '',
        midtermDeadline: '',
        finalEvaluationDeadline: '',
        defenseDeadline: '',
        syllabusGateDraft: {},
        midtermGateDraft: {},
        setGateDrafts: () => {},
      }),
    },
    './usePeriodActions': {
      usePeriodActions: () => ({
        isSaving: false,
        isOpenLoading: false,
        failedGateUpdates: [],
        clearFailedGateUpdates: () => {},
        executeSave: async ({ onSuccess }) => {
          await onSuccess('batch-1', 'ok', false);
        },
        retryFailedGates: async () => {},
        handleOpenBatch: async ({ onSuccess }) => {
          await onSuccess({ id: 'batch-1', status: 'Open' });
        },
      }),
    },
  });

  const period = usePeriod();
  await period.actions.handleOpenBatch();
  assert.deepEqual(invalidatedKeys, [['academic-batches'], ['academic-batch-timeline']]);

  invalidatedKeys.length = 0;
  await period.actions.executeSave();
  assert.deepEqual(invalidatedKeys, [['academic-batches'], ['academic-batch-timeline']]);
});

const sampleTimeline = {
  batchId: 'batch-1',
  batchName: 'Đợt KLTN Demo 2026-2027',
  status: 'Open',
  currentLocalDate: '2026-10-05',
  timeZoneId: 'Asia/Ho_Chi_Minh',
  stages: [
    {
      id: 'st-1',
      orderIndex: 1,
      stageCode: 'TOPIC_PREPARATION',
      stageName: 'Chuẩn bị và công bố đề tài',
      startDate: '2026-09-14',
      endDate: '2026-09-20',
      deadlineAtUtc: '2026-09-20T16:59:00Z',
      state: 'Completed',
    },
    {
      id: 'st-2',
      orderIndex: 2,
      stageCode: 'REGISTRATION_AND_SYLLABUS',
      stageName: 'Đăng ký và đề cương',
      startDate: '2026-09-21',
      endDate: '2026-09-27',
      deadlineAtUtc: '2026-09-27T16:59:00Z',
      state: 'Completed',
    },
    {
      id: 'st-3',
      orderIndex: 3,
      stageCode: 'PROGRESS_EXECUTION',
      stageName: 'Thực hiện và theo dõi tiến độ',
      startDate: '2026-09-28',
      endDate: '2026-11-15',
      deadlineAtUtc: '2026-11-15T16:59:00Z',
      state: 'Current',
    },
    {
      id: 'st-4',
      orderIndex: 4,
      stageCode: 'MIDTERM_GATE',
      stageName: 'Đánh giá giữa kỳ',
      startDate: '2026-11-16',
      endDate: '2026-11-22',
      deadlineAtUtc: '2026-11-22T16:59:00Z',
      state: 'Upcoming',
    },
    {
      id: 'st-5',
      orderIndex: 5,
      stageCode: 'FINAL_EVALUATION',
      stageName: 'Báo cáo cuối kỳ và phản biện',
      startDate: '2026-11-23',
      endDate: '2027-01-17',
      deadlineAtUtc: '2027-01-17T16:59:00Z',
      state: 'Upcoming',
    },
    {
      id: 'st-6',
      orderIndex: 6,
      stageCode: 'DEFENSE',
      stageName: 'Hội đồng và bảo vệ',
      startDate: '2027-01-18',
      endDate: '2027-01-31',
      deadlineAtUtc: '2027-01-31T16:59:00Z',
      state: 'Upcoming',
    },
    {
      id: 'st-7',
      orderIndex: 7,
      stageCode: 'ARCHIVAL_AND_PUBLICATION',
      stageName: 'Lưu chiểu và công bố kết quả',
      startDate: '2027-02-01',
      endDate: '2027-02-07',
      deadlineAtUtc: '2027-02-07T16:59:00Z',
      state: 'Upcoming',
    },
  ],
};

test('buildTimelineStagesView builds 7 stages, 4 milestone deadlines and identifies active stage', () => {
  const view = buildTimelineStagesView(sampleTimeline);
  assert.equal(view.stages.length, 7);
  assert.equal(view.totalWeeks, 21);
  assert.equal(view.currentStage?.stageCode, 'PROGRESS_EXECUTION');
  assert.equal(view.currentStage?.state, 'Current');
  assert.equal(view.stages[0].state, 'Completed');
  assert.equal(view.stages[2].weekLabel, 'Tuần 3–9');
  assert.equal(view.syllabusDeadline, '2026-09-27');
  assert.equal(view.midtermDeadline, '2026-11-22');
  assert.equal(view.finalEvaluationDeadline, '2027-01-17');
  assert.equal(view.defenseDeadline, '2027-01-31');

  const withoutState = {
    ...sampleTimeline,
    currentLocalDate: '2026-11-18',
    stages: sampleTimeline.stages.map(({ state: _state, ...rest }) => rest),
  };
  const derived = buildTimelineStagesView(withoutState);
  assert.equal(derived.currentStage?.stageCode, 'MIDTERM_GATE');
  assert.equal(derived.stages[2].state, 'Completed');
  assert.equal(derived.stages[3].state, 'Current');
  assert.equal(derived.stages[4].state, 'Upcoming');

  const outsideRange = {
    ...sampleTimeline,
    currentLocalDate: '2026-08-01',
    stages: sampleTimeline.stages.map(({ state: _state, ...rest }) => rest),
  };
  assert.equal(buildTimelineStagesView(outsideRange).currentStage, null);
  assert.equal(buildTimelineStagesView({ ...sampleTimeline, stages: [] }).stages.length, 0);
});

test('PeriodStagesCard in read-only mode hides edit controls and highlights the current stage', () => {
  const { PeriodTimeline } = loadModule('features/academic/components/periods/PeriodTimeline.tsx', {
    react: React,
    'react/jsx-runtime': jsxRuntime,
    'lucide-react': icons,
  });
  const { PeriodStagesCard } = loadModule('features/academic/components/periods/PeriodStagesCard.tsx', {
    react: React,
    'react/jsx-runtime': jsxRuntime,
    'lucide-react': icons,
    '@/components/ui/button': {
      Button: ({ children, ...props }) => React.createElement('button', props, children),
    },
    './PeriodTimeline': { PeriodTimeline },
  });

  const view = buildTimelineStagesView(sampleTimeline);
  const html = renderToStaticMarkup(
    React.createElement(PeriodStagesCard, {
      computedStages: view.stages,
      canEdit: false,
      totalWeeks: view.totalWeeks,
      syllabusDeadline: view.syllabusDeadline,
      midtermDeadline: view.midtermDeadline,
      finalEvaluationDeadline: view.finalEvaluationDeadline,
      defenseDeadline: view.defenseDeadline,
    }),
  );

  assert.match(html, /Đang diễn ra/);
  assert.match(html, /Thực hiện và theo dõi tiến độ/);
  assert.match(html, /27\/09\/2026/);
  assert.doesNotMatch(html, /Đặt lại 21 tuần mẫu/);
  assert.doesNotMatch(html, /Điều chỉnh số tuần/);
});

test('sidebar renders clickable button trigger for each current batch', () => {
  const ongoing = { ...baseBatch, startDate: '2000-01-01', endDate: '2099-12-31' };
  const { html, dialogProps } = renderCurrentBatch({ data: [ongoing] });
  assert.match(html, /<button[^>]*aria-haspopup="dialog"/);
  assert.match(html, /lucide-chevron-right/);
  assert.equal(dialogProps.batch, null);
});

test('CurrentBatchTimelineDialog fetches batch timeline with shared query key and renders read-only stages', () => {
  let capturedQueryOptions;
  let capturedStagesProps;
  let retryCount = 0;

  function renderDialog(queryState, batch = baseBatch) {
    capturedStagesProps = null;
    const { CurrentBatchTimelineDialog } = loadModule(
      'shared/layout/CurrentBatchTimelineDialog.tsx',
      {
        react: React,
        'react/jsx-runtime': jsxRuntime,
        'lucide-react': icons,
        '@tanstack/react-query': {
          useQuery: (options) => {
            capturedQueryOptions = options;
            return {
              data: undefined,
              isPending: false,
              isError: false,
              isFetching: false,
              refetch: () => {
                retryCount += 1;
              },
              ...queryState,
            };
          },
        },
        '@/components/ui/dialog': {
          Dialog: ({ open, title, children }) =>
            open ? React.createElement('div', { 'data-dialog': 'open' }, title, children) : null,
        },
        '@/components/ui/button': {
          Button: ({ children, onClick, ...props }) =>
            React.createElement('button', { ...props, onClick }, children),
        },
        '@/shared/auth': {
          useAuth: () => ({ user: { id: 'student-1' }, hasPermission: () => true }),
        },
        '@/shared/academic-periods/academicBatchApi': {
          academicBatchApi: { getTimeline: async () => sampleTimeline },
        },
        '@/shared/academic-periods/timelineStages': {
          buildTimelineStagesView,
          formatShortDateVi,
        },
        '@/features/academic/components/periods/PeriodStagesCard': {
          PeriodStagesCard: (props) => {
            capturedStagesProps = props;
            return React.createElement('div', { 'data-stages': String(props.computedStages.length) });
          },
        },
      },
    );

    return renderToStaticMarkup(
      React.createElement(CurrentBatchTimelineDialog, {
        batch,
        onClose: () => {},
      }),
    );
  }

  assert.equal(renderDialog({}, null), '');
  assert.equal(capturedQueryOptions.enabled, false);

  const loadingHtml = renderDialog({ isPending: true });
  assert.deepEqual(capturedQueryOptions.queryKey, ['academic-batch-timeline', 'student-1', 'current']);
  assert.equal(capturedQueryOptions.enabled, true);
  assert.match(loadingHtml, /Đang tải kế hoạch đợt/);

  const errorHtml = renderDialog({ isError: true });
  assert.match(errorHtml, /Chưa tải được kế hoạch đợt KLTN/);
  assert.match(errorHtml, /Thử lại/);

  const emptyHtml = renderDialog({ data: { ...sampleTimeline, stages: [] } });
  assert.match(emptyHtml, /chưa có lịch trình 7 giai đoạn/i);

  const loadedHtml = renderDialog({ data: sampleTimeline });
  assert.match(loadedHtml, /Khóa luận thử nghiệm/);
  assert.match(loadedHtml, /Thực hiện và theo dõi tiến độ/);
  assert.equal(capturedStagesProps.canEdit, false);
  assert.equal(capturedStagesProps.computedStages.length, 7);
  assert.equal(retryCount, 0);
});
