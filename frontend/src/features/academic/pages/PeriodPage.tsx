import React, { useMemo, useState } from 'react';
import { Plus, RefreshCw, RotateCcw } from 'lucide-react';
import { OperationToast } from '@/shared/notifications';
import { InlineAlert } from '@/components/ui/inline-alert';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Select } from '@/components/ui/select';
import { PageHeader } from '@/components/ui/page-header';
import {
  PeriodStagesCard,
  PeriodInfoCard,
  PeriodDeadlinesCard,
  PeriodSummaryCard,
  PeriodActionBar,
  PeriodReviewGateDialog,
} from '../components/periods';
import { ScoreConfigCloneReasonDialog } from '../components/score-config/ScoreConfigCloneReasonDialog';
import { usePeriod } from '../hooks/periods';

export const PeriodPage: React.FC = () => {
  const { data, form, modals, actions, permissions } = usePeriod();
  const [confirmOpenBatch, setConfirmOpenBatch] = useState(false);
  const [confirmResetWeeks, setConfirmResetWeeks] = useState(false);

  const otherOpenBatch = useMemo(
    () =>
      data.batches.find(
        (b) => b.status === 'Open' && b.id !== data.currentBatch?.id,
      ) ?? null,
    [data.batches, data.currentBatch?.id],
  );

  const batchOptions = useMemo(
    () => [
      { value: 'new', label: '+ Khởi tạo đợt mới' },
      ...data.batches.map((b) => ({
        value: b.id,
        label: `${b.batchName} (${b.academicYear} - HK${b.semester})`,
      })),
    ],
    [data.batches],
  );

  return (
    <div className="space-y-6 pb-12 animate-in fade-in-50 duration-300">
      <PageHeader title="Khởi tạo đợt và deadline">
        <div className="w-full sm:w-80 md:w-96">
          <Select
            options={batchOptions}
            value={data.selectedBatchId}
            onChange={(val) => data.setSelectedBatchId(String(val ?? 'new'))}
            disabled={data.isLoadingBatches}
            size="lg"
            triggerClassName="h-10 rounded-xl border-line-input/90 bg-surface-card text-xs font-semibold text-ink-heading shadow-2xs hover:border-line-strong transition-all select-none"
            contentClassName="w-max min-w-full sm:min-w-[440px] max-w-[90vw] sm:right-0 sm:left-auto p-1.5 rounded-xl border-line/90 shadow-lg"
            optionClassName="text-xs py-2 px-3 rounded-lg font-medium text-ink-secondary hover:bg-surface-hover transition-colors"
          />
        </div>

        {permissions.canManageBatch && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => data.setSelectedBatchId('new')}
            className="h-10 gap-1.5 rounded-xl border-line-input bg-surface-elevated px-3.5 text-xs font-semibold text-ink-secondary shadow-2xs hover:bg-surface-hover hover:text-ink-primary active:scale-[0.98] transition-all"
          >
            <Plus className="size-3.5" />
            Đợt mới
          </Button>
        )}

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={actions.reloadCurrentBatch}
          disabled={data.isLoadingDetail}
          className="size-10 rounded-xl border-line-input bg-surface-elevated text-ink-muted hover:text-ink-primary shadow-2xs active:scale-[0.98] transition-all"
          title="Tải lại dữ liệu"
          aria-label="Tải lại dữ liệu"
        >
          <RefreshCw className={`size-4 ${data.isLoadingDetail ? 'animate-spin' : ''}`} />
        </Button>
      </PageHeader>

      <OperationToast message={modals.notice} onConsumed={() => modals.setNotice(null)} />

      {modals.errorMessage && (
        <InlineAlert
          onDismiss={() => modals.setErrorMessage(null)}
          action={
            actions.failedGateUpdates.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={actions.isSaving || data.isLoadingDetail}
                onClick={actions.handleRetryFailedGates}
                className="h-8 text-xs border-tone-danger-border bg-surface-card text-tone-danger-text hover:bg-tone-danger-bg shrink-0"
              >
                <RotateCcw className="size-3.5 mr-1.5" />
                Thử lại cập nhật cổng ({actions.failedGateUpdates.length})
              </Button>
            ) : undefined
          }
        >
          {modals.errorMessage}
        </InlineAlert>
      )}

      {/* Row 1: Core Form + Summary Widget */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <PeriodInfoCard
            academicYear={form.academicYear}
            semester={form.semester}
            batchName={form.batchName}
            startDate={form.startDate}
            canEdit={permissions.canEdit}
            onAcademicYearChange={form.setAcademicYear}
            onSemesterChange={form.setSemester}
            onBatchNameChange={form.setBatchName}
            onStartDateChange={form.setStartDate}
          />

          <PeriodDeadlinesCard
            syllabusDeadline={form.syllabusDeadline}
            midtermDeadline={form.midtermDeadline}
            finalEvaluationDeadline={form.finalEvaluationDeadline}
            defenseDeadline={form.defenseDeadline}
            syllabusMinDate={form.computedStages[1]?.startDate}
            midtermMinDate={form.computedStages[3]?.startDate}
            finalEvaluationMinDate={form.computedStages[4]?.startDate}
            defenseMinDate={form.computedStages[5]?.startDate}
            canEdit={permissions.canEdit}
            onSyllabusDeadlineChange={form.handleSyllabusDeadlineChange}
            onMidtermDeadlineChange={form.handleMidtermDeadlineChange}
            onFinalEvaluationDeadlineChange={form.handleFinalEvaluationDeadlineChange}
            onDefenseDeadlineChange={form.handleDefenseDeadlineChange}
            onOpenGateDetails={() => modals.setIsGateDetailsOpen(true)}
          />
        </div>

        <div>
          <PeriodSummaryCard
            academicYear={form.academicYear}
            semester={form.semester}
            batchName={form.batchName}
            status={data.currentBatch?.status || 'Draft'}
            totalWeeks={form.totalWeeks}
            canEdit={permissions.canEdit}
            onOpenBatch={() => setConfirmOpenBatch(true)}
            isOpenLoading={actions.isOpenLoading}
            activeOpenBatchName={otherOpenBatch?.batchName ?? null}
          />
        </div>
      </div>

      {/* Row 2: 7 Stages Table và Interactive Timeline */}
      <PeriodStagesCard
        computedStages={form.computedStages}
        canEdit={permissions.canEdit}
        onWeeksChange={form.handleStageWeeksChange}
        onResetDefaultWeeks={() => setConfirmResetWeeks(true)}
        totalWeeks={form.totalWeeks}
        syllabusDeadline={form.syllabusDeadline}
        midtermDeadline={form.midtermDeadline}
        finalEvaluationDeadline={form.finalEvaluationDeadline}
        defenseDeadline={form.defenseDeadline}
      />

      {/* Floating Action Bar */}
      <PeriodActionBar
        canEdit={permissions.canEdit}
        isSaving={actions.isSaving}
        isDisabled={data.isLoadingDetail || !data.isSelectionSynced}
        onSave={actions.handleSaveClick}
      />

      {/* Dialogs */}
      <PeriodReviewGateDialog
        open={modals.isGateDetailsOpen}
        onClose={() => modals.setIsGateDetailsOpen(false)}
        canEdit={permissions.canEdit}
        syllabusGateDraft={form.syllabusGateDraft}
        midtermGateDraft={form.midtermGateDraft}
        defaultSyllabusDeadline={form.syllabusDeadline}
        defaultMidtermDeadline={form.midtermDeadline}
        onSaveGates={actions.handleSaveGates}
      />

      <ScoreConfigCloneReasonDialog
        open={modals.isChangeReasonOpen}
        onClose={() => modals.setIsChangeReasonOpen(false)}
        onConfirm={actions.handleConfirmChangeReason}
      />

      <ConfirmDialog
        open={confirmOpenBatch}
        onClose={() => {
          if (!actions.isOpenLoading) setConfirmOpenBatch(false);
        }}
        onConfirm={async () => {
          await actions.handleOpenBatch();
          setConfirmOpenBatch(false);
        }}
        type="success"
        title="Mở đợt vận hành?"
        description={
          <div className="space-y-2.5 text-left text-xs text-ink-body">
            <p>
              Đợt khóa luận sẽ chuyển sang trạng thái{' '}
              <strong className="font-semibold text-ink-primary">Đang hoạt động</strong> để sinh
              viên, giảng viên và Khoa bắt đầu quy trình thực hiện KLTN.
            </p>
            <div className="rounded-lg border border-line-input/80 bg-surface-subtle/60 p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Tên đợt:</span>
                <span className="font-medium text-ink-primary truncate max-w-[220px]">
                  {form.batchName || 'Chưa đặt tên'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Niên khóa:</span>
                <span className="font-medium text-ink-primary">
                  {form.academicYear || '—'} (HK{form.semester})
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Tổng thời lượng:</span>
                <span className="font-medium text-ink-primary tabular-nums">
                  {form.totalWeeks} tuần
                </span>
              </div>
            </div>
          </div>
        }
        confirmText="Mở đợt vận hành"
        cancelText="Kiểm tra lại"
        isConfirming={actions.isOpenLoading}
      />

      <ConfirmDialog
        open={confirmResetWeeks}
        onClose={() => setConfirmResetWeeks(false)}
        onConfirm={() => {
          form.handleResetDefaultWeeks();
          setConfirmResetWeeks(false);
        }}
        type="warning"
        title="Khôi phục chu kỳ mặc định 21 tuần?"
        description="Toàn bộ thời lượng tùy chỉnh của 7 giai đoạn hiện tại sẽ được đặt lại theo chu kỳ chuẩn 21 tuần của UIT."
        confirmText="Khôi phục mặc định"
        cancelText="Hủy"
      />
    </div>
  );
};
