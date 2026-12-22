import { STANDARD_7_STAGES } from '@/features/academic/types/period.types';
import type { AcademicBatchTimeline } from './types';

export type StageTimelineState = 'Completed' | 'Current' | 'Upcoming';

export interface TimelineStageItem {
  orderIndex: number;
  stageCode: string;
  stageName: string;
  shortName: string;
  actor: string;
  weeks: number;
  startWeek: number;
  endWeek: number;
  weekLabel: string;
  startDate: string;
  endDate: string;
  state?: StageTimelineState;
}

export interface TimelineStagesView {
  stages: TimelineStageItem[];
  totalWeeks: number;
  currentStage: TimelineStageItem | null;
  syllabusDeadline: string;
  midtermDeadline: string;
  finalEvaluationDeadline: string;
  defenseDeadline: string;
}

const MS_PER_DAY = 86_400_000;
const DAYS_PER_WEEK = 7;

export function formatShortDateVi(dateStr?: string | null): string | null {
  if (!dateStr) return null;
  const parts = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!parts) return null;
  return `${parts[3]}/${parts[2]}/${parts[1]}`;
}

const MILESTONE_STAGE_CODES = {
  syllabus: 'REGISTRATION_AND_SYLLABUS',
  midterm: 'MIDTERM_GATE',
  finalEvaluation: 'FINAL_EVALUATION',
  defense: 'DEFENSE',
} as const;

function parseIsoDateUtcMs(dateStr?: string | null): number | null {
  if (!dateStr) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return Date.UTC(year, month - 1, day);
}

function computeWeeksBetween(startDate: string, endDate: string): number {
  const startMs = parseIsoDateUtcMs(startDate);
  const endMs = parseIsoDateUtcMs(endDate);
  if (startMs === null || endMs === null || endMs < startMs) {
    return 1;
  }
  const inclusiveDays = Math.round((endMs - startMs) / MS_PER_DAY) + 1;
  return Math.max(1, Math.round(inclusiveDays / DAYS_PER_WEEK));
}

function normalizeIsoDate(dateStr?: string | null): string {
  if (!dateStr) return '';
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(dateStr.trim());
  return match ? match[1] : '';
}

function resolveStageState(
  serverState: string | undefined,
  startDate: string,
  endDate: string,
  currentLocalDate: string,
): StageTimelineState | undefined {
  if (serverState === 'Completed' || serverState === 'Current' || serverState === 'Upcoming') {
    return serverState;
  }
  if (!currentLocalDate || !startDate || !endDate) {
    return undefined;
  }
  if (currentLocalDate < startDate) return 'Upcoming';
  if (currentLocalDate > endDate) return 'Completed';
  return 'Current';
}

function findMilestoneEndDate(
  stages: readonly TimelineStageItem[],
  stageCode: string,
  fallbackIndex: number,
): string {
  const byCode = stages.find((stage) => stage.stageCode === stageCode);
  return byCode?.endDate ?? stages[fallbackIndex]?.endDate ?? '';
}

export function buildTimelineStagesView(
  timeline?: AcademicBatchTimeline | null,
): TimelineStagesView {
  const rawStages = timeline?.stages ?? [];
  if (rawStages.length === 0) {
    return {
      stages: [],
      totalWeeks: 0,
      currentStage: null,
      syllabusDeadline: '',
      midtermDeadline: '',
      finalEvaluationDeadline: '',
      defenseDeadline: '',
    };
  }

  const currentLocalDate = normalizeIsoDate(timeline?.currentLocalDate);
  const sorted = rawStages
    .map((stage, idx) => ({ stage, originalIndex: idx }))
    .sort(
      (a, b) =>
        (a.stage.orderIndex ?? a.originalIndex + 1) -
        (b.stage.orderIndex ?? b.originalIndex + 1),
    );

  let cumulativeWeek = 0;
  const stages: TimelineStageItem[] = sorted.map(({ stage, originalIndex }, idx) => {
    const orderIndex = stage.orderIndex ?? originalIndex + 1;
    const standardMeta =
      STANDARD_7_STAGES.find((meta) => meta.stageCode === stage.stageCode) ??
      STANDARD_7_STAGES.find((meta) => meta.orderIndex === orderIndex) ??
      STANDARD_7_STAGES[idx];

    const startDate = normalizeIsoDate(stage.startDate);
    const endDate = normalizeIsoDate(stage.endDate);
    const weeks = computeWeeksBetween(startDate, endDate);
    const startWeek = cumulativeWeek + 1;
    const endWeek = cumulativeWeek + weeks;
    cumulativeWeek = endWeek;

    const state = resolveStageState(stage.state, startDate, endDate, currentLocalDate);

    return {
      orderIndex,
      stageCode: stage.stageCode,
      stageName: stage.stageName || standardMeta?.stageName || `Giai đoạn ${orderIndex}`,
      shortName: standardMeta?.shortName || stage.stageName || `GĐ ${orderIndex}`,
      actor: standardMeta?.actor || '—',
      weeks,
      startWeek,
      endWeek,
      weekLabel: weeks === 1 ? `Tuần ${startWeek}` : `Tuần ${startWeek}–${endWeek}`,
      startDate,
      endDate,
      state,
    };
  });

  const currentStage = stages.find((stage) => stage.state === 'Current') ?? null;

  return {
    stages,
    totalWeeks: cumulativeWeek,
    currentStage,
    syllabusDeadline: findMilestoneEndDate(stages, MILESTONE_STAGE_CODES.syllabus, 1),
    midtermDeadline: findMilestoneEndDate(stages, MILESTONE_STAGE_CODES.midterm, 3),
    finalEvaluationDeadline: findMilestoneEndDate(stages, MILESTONE_STAGE_CODES.finalEvaluation, 4),
    defenseDeadline: findMilestoneEndDate(stages, MILESTONE_STAGE_CODES.defense, 5),
  };
}
