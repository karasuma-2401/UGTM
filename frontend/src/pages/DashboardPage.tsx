import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarRange,
  CheckCircle2,
  Clock3,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/ui/status-badge';
import { useAuth } from '@/shared/auth';
import { getCurrentBatches } from '@/shared/academic-periods/currentBatches';
import { useAcademicBatches } from '@/shared/academic-periods/useAcademicBatches';
import { navigationSections } from '@/shared/layout/navigationConfig';

const ROLE_LABELS: Record<string, string> = {
  Admin: 'Quản trị hệ thống',
  AcademicAffairs: 'Phòng Đào tạo / Giáo vụ',
  Faculty: 'Ban chủ nhiệm Khoa',
  Lecturer: 'Giảng viên hướng dẫn',
  CouncilMember: 'Hội đồng chấm KLTN',
  Student: 'Sinh viên thực hiện KLTN',
};

const WORKFLOW_DESCRIPTIONS: Record<string, string> = {
  '/modules/identity/students': 'Quản lý danh sách tài khoản sinh viên, giảng viên và cán bộ.',
  '/modules/identity/permissions': 'Thiết lập và phân quyền truy cập theo từng vai trò hệ thống.',
  '/admin/grade-config': 'Thiết lập tỷ trọng điểm hướng dẫn, phản biện, hội đồng theo từng đợt.',
  '/admin/audit-logs': 'Tra cứu lịch sử thao tác và truy vết bảo mật trên toàn hệ thống.',
  '/academic/periods': 'Khởi tạo đợt khóa luận, cấu hình mốc thời gian và cổng nộp hồ sơ.',
  '/academic/roster': 'Import và đồng bộ danh sách sinh viên, giảng viên đủ điều kiện trong đợt.',
  '/topics/advising': 'Đề xuất đề tài mới, quản lý danh sách nhóm đăng ký và tiến độ hướng dẫn.',
  '/advisor/milestones': 'Thiết lập các mốc báo cáo tiến độ và nhận xét bài nộp của nhóm sinh viên.',
  '/advisor/archival': 'Kiểm tra bản chỉnh sửa sau bảo vệ và xác nhận chuyển hồ sơ lưu chiểu.',
  '/topics/catalog': 'Tra cứu danh mục đề tài công bố, đăng ký cá nhân hoặc mời thành viên nhóm.',
  '/topics/rename': 'Gửi đơn đề nghị điều chỉnh tên đề tài khóa luận trong giai đoạn cho phép.',
  '/topics/rename/review': 'Xem xét và phê duyệt yêu cầu đổi tên đề tài theo cấp thẩm quyền.',
  '/thesis/milestones': 'Nộp đề cương, báo cáo giữa kỳ, mốc tiến độ và báo cáo cuối kỳ.',
  '/topics/review': 'Thẩm định nội dung đề tài do giảng viên đề xuất và công bố danh mục.',
  '/thesis/review/syllabus': 'Thẩm định hồ sơ đề cương và báo cáo giữa kỳ của các nhóm sinh viên.',
  '/councils/reviewer-assignments': 'Phân công giảng viên phản biện và thành lập hội đồng bảo vệ.',
  '/councils/similarity-reports': 'Xem báo cáo tương đồng của các nhóm được phân công trong Hội đồng.',
  '/councils/approval': 'Rà soát và phê duyệt danh sách hội đồng bảo vệ khóa luận chính thức.',
};

function formatShortDateVi(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return value;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function DashboardPage() {
  const { user, hasPermission, hasRole } = useAuth();
  const batchesQuery = useAcademicBatches();
  const canReadBatches = hasPermission('academic.batches.read');
  const currentBatches = useMemo(
    () => getCurrentBatches(batchesQuery.data ?? []),
    [batchesQuery.data],
  );
  const allBatches = batchesQuery.data ?? [];

  const accessibleWorkflows = useMemo(() => {
    return navigationSections
      .flatMap((section) => {
        if (section.roles && !hasRole(section.roles)) return [];
        if (section.permissions && !hasPermission(section.permissions)) return [];
        return section.items
          .filter((item) => {
            if (item.path === '/' || item.path === '/dashboard') return false;
            const requiredPerms = item.permissions || item.permission;
            if (requiredPerms) {
              const perms = Array.isArray(requiredPerms) ? requiredPerms : [requiredPerms];
              if (perms.length > 0) {
                const ok = item.requireAllPermissions
                  ? perms.every((p) => hasPermission(p))
                  : hasPermission(perms);
                if (!ok) return false;
              }
            }
            const requiredRoles = item.roles || item.role;
            if (requiredRoles) {
              const roles = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];
              if (roles.length > 0 && !hasRole(roles)) return false;
            }
            return true;
          })
          .map((item) => ({
            ...item,
            sectionTitle: section.title || 'Nghiệp vụ',
            description:
              WORKFLOW_DESCRIPTIONS[item.path] ||
              `Truy cập và thực hiện các tác vụ thuộc phân hệ ${item.label}.`,
          }));
      });
  }, [hasPermission, hasRole]);

  const workflowsBySection = useMemo(() => {
    const groups = new Map<string, typeof accessibleWorkflows>();
    for (const item of accessibleWorkflows) {
      const list = groups.get(item.sectionTitle) ?? [];
      list.push(item);
      groups.set(item.sectionTitle, list);
    }
    return Array.from(groups.entries()).map(([sectionTitle, items]) => ({
      sectionTitle,
      items,
    }));
  }, [accessibleWorkflows]);

  const roleBadges = useMemo(() => {
    if (!user?.roles || user.roles.length === 0) return ['Thành viên'];
    return user.roles.map((r) => ROLE_LABELS[r] || r);
  }, [user]);

  return (
    <div className="space-y-6">
      {/* Top Asymmetric Bento Grid: Hero Workspace (8 cols) + Live Period Status (4 cols) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Primary Workspace Banner */}
        <Card className="relative overflow-hidden border-line/80 bg-surface-card lg:col-span-8 flex flex-col justify-between">
          <div
            aria-hidden="true"
            className="h-1 bg-[linear-gradient(90deg,#2054a5_0%,#2563eb_55%,#fa7921_100%)]"
          />
          <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {roleBadges.map((roleLabel) => (
                  <StatusBadge key={roleLabel} tone="info">
                    {roleLabel}
                  </StatusBadge>
                ))}
              </div>

              <div className="space-y-2 max-w-2xl">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink-primary">
                  Xin chào, {user?.fullName || 'bạn'}
                </h1>
                <p className="text-sm sm:text-base text-ink-body leading-relaxed">
                  Hệ thống quản lý khóa luận tốt nghiệp UGTM. Chọn nhanh không gian làm việc bên dưới
                  hoặc nhấn{' '}
                  <kbd className="rounded-md border border-line-input bg-surface-muted px-1.5 py-0.5 font-mono text-xs font-medium text-ink-secondary">
                    Ctrl K
                  </kbd>{' '}
                  để chuyển nhanh tới bất kỳ phân hệ nào bạn được phân quyền.
                </p>
              </div>
            </div>

            {accessibleWorkflows.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-2.5 pt-4 border-t border-line-subtle">
                {accessibleWorkflows.slice(0, 3).map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <Button
                      key={item.path}
                      asChild
                      variant={index === 0 ? 'default' : 'outline'}
                      size="sm"
                      className="h-9 rounded-xl px-4"
                    >
                      <Link to={item.path}>
                        <Icon className="size-4" />
                        <span>{item.label}</span>
                        {index === 0 && <ArrowRight className="size-3.5 ml-0.5" />}
                      </Link>
                    </Button>
                  );
                })}
              </div>
            )}
          </div>
        </Card>

        {/* Live Academic Batch Status Bento Card */}
        <Card className="border-line/80 bg-gradient-to-b from-surface-subtle/70 to-surface-card p-6 lg:col-span-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl border border-tone-info-border bg-tone-info-bg text-primary">
                  <CalendarRange className="size-4.5" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-ink-primary">Đợt khóa luận</h2>
                  <p className="text-xs text-ink-muted">Trạng thái thời gian thực</p>
                </div>
              </div>
              {canReadBatches && !batchesQuery.isPending && !batchesQuery.isError && (
                <StatusBadge tone={currentBatches.length > 0 ? 'success' : 'neutral'}>
                  {currentBatches.length > 0 ? `${currentBatches.length} đang mở` : 'Chưa mở'}
                </StatusBadge>
              )}
            </div>

            {!canReadBatches ? (
              <div className="rounded-xl border border-line/70 bg-surface-card p-4 text-xs text-ink-body leading-relaxed">
                Tài khoản hiện tại chưa được cấp quyền tra cứu danh sách đợt khóa luận.
              </div>
            ) : batchesQuery.isPending ? (
              <div className="space-y-2.5" role="status" aria-label="Đang tải đợt khóa luận">
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
            ) : batchesQuery.isError ? (
              <div
                role="alert"
                className="rounded-xl border border-tone-danger-border bg-tone-danger-bg p-3.5 space-y-2.5"
              >
                <p className="text-xs text-tone-danger-text font-medium">
                  Không tải được thông tin đợt khóa luận từ máy chủ.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<RefreshCw className="size-3.5" />}
                  disabled={batchesQuery.isFetching}
                  onClick={() => void batchesQuery.refetch()}
                >
                  Thử lại
                </Button>
              </div>
            ) : currentBatches.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line-input bg-surface-card p-4 text-xs text-ink-muted leading-relaxed">
                Hiện không có đợt khóa luận nào đang trong thời gian mở hoạt động.
                {allBatches.length > 0 && (
                  <span className="block mt-1 font-medium text-ink-secondary">
                    Tổng số đợt đã cấu hình: {allBatches.length} đợt.
                  </span>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {currentBatches.slice(0, 2).map((batch) => (
                  <div
                    key={batch.id}
                    className="rounded-xl border border-line/80 bg-surface-card p-3.5 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-ink-primary leading-snug">
                        {batch.batchName}
                      </p>
                      <CheckCircle2 className="size-4 text-tone-success-icon shrink-0 mt-0.5" />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                      <span className="rounded-md bg-surface-muted px-2 py-0.5 font-medium text-ink-secondary">
                        Học kỳ {batch.semester} · {batch.academicYear}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock3 className="size-3.5 text-ink-subtle" />
                        {formatShortDateVi(batch.startDate)} → {formatShortDateVi(batch.endDate)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-line-subtle flex items-center justify-between text-xs text-ink-muted">
            <span>Phân hệ khả dụng</span>
            <span className="font-semibold text-ink-heading tabular-nums">
              {accessibleWorkflows.length} chức năng
            </span>
          </div>
        </Card>
      </div>

      {/* Role-Based Quick Workflows Grouped by Domain Section */}
      {workflowsBySection.length > 0 && (
        <section className="space-y-5" aria-label="Không gian làm việc theo vai trò">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-ink-primary">
              Không gian làm việc của bạn
            </h2>
            <p className="text-xs text-ink-muted">
              Các chức năng nghiệp vụ được nhóm theo giai đoạn và quyền hạn của tài khoản hiện tại
            </p>
          </div>

          <div className="space-y-5">
            {workflowsBySection.map((group) => (
              <div key={group.sectionTitle} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    {group.sectionTitle}
                  </h3>
                  <span className="text-xs text-ink-subtle tabular-nums">
                    {group.items.length} chức năng
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link key={item.path} to={item.path} className="group block">
                        <Card className="h-full border-line/80 bg-surface-card p-4 transition-all duration-150 hover:border-primary/40 hover:shadow-[0_8px_24px_-8px_rgba(37,99,235,0.12)] group-hover:-translate-y-0.5 dark:hover:shadow-[0_8px_24px_-8px_rgba(59,130,246,0.2)]">
                          <div className="flex items-start gap-3">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-line/80 bg-surface-muted/80 text-ink-secondary transition-colors group-hover:border-tone-info-border group-hover:bg-tone-info-bg group-hover:text-primary">
                              <Icon className="size-4.5" />
                            </span>
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <h4 className="text-sm font-semibold tracking-tight text-ink-primary group-hover:text-primary transition-colors truncate">
                                  {item.label}
                                </h4>
                                <ArrowUpRight className="size-4 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary shrink-0" />
                              </div>
                              <p className="text-xs text-ink-muted leading-relaxed line-clamp-2">
                                {item.description}
                              </p>
                            </div>
                          </div>
                        </Card>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
