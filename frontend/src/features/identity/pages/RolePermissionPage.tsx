import { OperationToast } from '@/shared/notifications';
import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useBlocker } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { InlineAlert } from '@/components/ui/inline-alert';
import { Skeleton } from '@/components/ui/skeleton';
import { RoleListCard } from '../components/role-permissions/RoleListCard';
import { RolePermissionEditor } from '../components/role-permissions/RolePermissionEditor';
import { RoleDetailsDrawer } from '../components/role-permissions/RoleDetailsDrawer';
import { useRoles, roleDisplay } from '../hooks/useRoles';
import { rolePermissionApi } from '../services/rolePermissionApi';
import { getUserErrorMessage } from '../services/userApi';
import type { RolePermissionsDto, RoleSummaryDto } from '../types/rolePermission.types';

export function RolePermissionPage() {
  const queryClient = useQueryClient();
  const [selectedRoleId, setSelectedRoleId] = useState(1);
  const [pendingRoleId, setPendingRoleId] = useState<number | null>(null);
  const [pendingReset, setPendingReset] = useState(false);
  const [edits, setEdits] = useState<{
    roleId: number;
    ids: Set<number>;
    initial: Set<number>;
  } | null>(null);
  const [notice, setNotice] = useState('');

  // Role management state (merged from RoleManagementPage)
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDescription, setNewRoleDescription] = useState('');
  const [viewRole, setViewRole] = useState<RoleSummaryDto | null>(null);
  const [visibilityTarget, setVisibilityTarget] = useState<RoleSummaryDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RoleSummaryDto | null>(null);

  const roleCatalog = useRoles(true);
  const rawRoles = roleCatalog.data ?? [];
  const roleList = rawRoles.map(roleDisplay);

  const catalog = useQuery({
    queryKey: ['identity-permissions'],
    queryFn: async () => {
      const res = await rolePermissionApi.getPermissions();
      if (!res.success) throw new Error(res.error?.message || 'Không thể tải danh mục quyền.');
      return res.data;
    },
  });

  // Separate cache entries prevent a late response from replacing another role's permissions.
  const roles = useQueries({
    queries: roleList.map((role) => ({
      queryKey: ['identity-role-permissions', role.id],
      queryFn: async () => {
        const res = await rolePermissionApi.getRolePermissions(role.id);
        if (!res.success)
          throw new Error(res.error?.message || 'Không thể tải quyền của vai trò này.');
        return res.data;
      },
    })),
  });

  const resolvedSelectedIndex = roleList.findIndex((role) => role.id === selectedRoleId);
  const selectedIndex = resolvedSelectedIndex >= 0 ? resolvedSelectedIndex : 0;
  const selectedRole = roleList[selectedIndex];
  const selectedRoleSummary = rawRoles[selectedIndex] ?? null;
  const activeRoleId = selectedRole?.id ?? selectedRoleId;
  const roleQuery = roles[selectedIndex];
  const serverIds = new Set(roleQuery?.data?.permissions.map((permission) => permission.id) ?? []);
  const activeEdits = edits?.roleId === activeRoleId ? edits : null;
  const selectedIds = activeEdits?.ids ?? serverIds;
  const initialIds = activeEdits?.initial ?? serverIds;
  const dirty =
    selectedIds.size !== initialIds.size || [...selectedIds].some((id) => !initialIds.has(id));
  const ready = catalog.isSuccess && !!roleQuery?.isSuccess && !roleQuery.isFetching;

  const refreshRoles = () => queryClient.invalidateQueries({ queryKey: ['identity-roles'] });

  const save = useMutation({
    mutationFn: async ({ roleId, ids }: { roleId: number; ids: number[] }) => {
      const res = await rolePermissionApi.updateRolePermissions(roleId, ids);
      if (!res.success) throw new Error(res.error?.message || 'Không thể lưu phân quyền.');
      return res.data;
    },
    onSuccess: (result: RolePermissionsDto) => {
      queryClient.setQueryData(['identity-role-permissions', result.roleId], result);
      void refreshRoles();
      setEdits(null);
      setNotice('Đã lưu phân quyền thành công.');
    },
  });

  const createRole = useMutation({
    mutationFn: async () => {
      const result = await rolePermissionApi.createRole(
        newRoleName.trim(),
        newRoleDescription.trim(),
      );
      if (!result.success) throw new Error(result.error?.message || 'Không thể tạo vai trò.');
      return result.data;
    },
    onSuccess: (created) => {
      void refreshRoles();
      setIsCreateOpen(false);
      setNewRoleName('');
      setNewRoleDescription('');
      if (!dirty) {
        setSelectedRoleId(created.roleId);
        setEdits(null);
      }
      setNotice('Đã thêm vai trò.');
    },
  });

  const toggleVisibility = useMutation({
    mutationFn: async (role: RoleSummaryDto) => {
      const result = await rolePermissionApi.setVisibility(role.roleId, !role.isHidden);
      if (!result.success) throw new Error(result.error?.message || 'Không thể cập nhật vai trò.');
      return result.data;
    },
    onSuccess: (role) => {
      void refreshRoles();
      setVisibilityTarget(null);
      setNotice(role.isHidden ? 'Đã ẩn vai trò.' : 'Đã hiển thị lại vai trò.');
    },
    onError: () => {
      void refreshRoles();
    },
  });

  const updateDescription = useMutation({
    mutationFn: async ({ id, description }: { id: number; description: string }) => {
      const result = await rolePermissionApi.updateDescription(id, description);
      if (!result.success) throw new Error(result.error?.message || 'Không thể lưu mô tả.');
      return result.data;
    },
    onSuccess: (role) => {
      void refreshRoles();
      void queryClient.invalidateQueries({ queryKey: ['identity-role-permissions', role.roleId] });
      setViewRole(null);
      setNotice('Đã cập nhật mô tả vai trò.');
    },
  });

  const deleteRole = useMutation({
    mutationFn: async (role: RoleSummaryDto) => {
      const result = await rolePermissionApi.deleteRole(role.roleId);
      if (!result.success) throw new Error(result.error?.message || 'Không thể xóa vai trò.');
      return result.data;
    },
    onSuccess: (deleted) => {
      queryClient.removeQueries({ queryKey: ['identity-role-permissions', deleted.roleId] });
      void refreshRoles();
      setDeleteTarget(null);
      if (edits?.roleId === deleted.roleId) {
        setEdits(null);
      }
      if (activeRoleId === deleted.roleId) {
        const fallback = rawRoles.find((item) => item.roleId !== deleted.roleId);
        setSelectedRoleId(fallback?.roleId ?? 1);
      }
      setNotice(`Đã xóa vĩnh viễn vai trò ${deleted.roleName}.`);
    },
    onError: () => {
      void refreshRoles();
    },
  });

  const blocker = useBlocker(dirty || save.isPending);
  useEffect(() => {
    if (!dirty && !save.isPending) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty, save.isPending]);

  const toggle = (ids: number[], checked: boolean) => {
    if (!ready || save.isPending || activeRoleId === 1) return;
    setEdits((previous) => {
      const current =
        previous?.roleId === activeRoleId
          ? previous
          : { roleId: activeRoleId, ids: serverIds, initial: serverIds };
      const next = new Set(current.ids);
      ids.forEach((id) => (checked ? next.add(id) : next.delete(id)));
      return { ...current, ids: next };
    });
    setNotice('');
    save.reset();
  };

  const handleOpenCreateDialog = () => {
    createRole.reset();
    setNewRoleName('');
    setNewRoleDescription('');
    setIsCreateOpen(true);
  };

  const handleSubmitCreateRole = (event: FormEvent) => {
    event.preventDefault();
    if (!createRole.isPending) {
      createRole.mutate();
    }
  };

  const allIds =
    catalog.data?.flatMap((module) => module.permissions.map((permission) => permission.id)) ?? [];
  const loadError = catalog.isError || roleQuery?.isError;

  return (
    <div className="min-w-0 space-y-4">
      <PageHeader compact accent title="Phân quyền">
        <Button
          type="button"
          leftIcon={<Plus />}
          disabled={save.isPending}
          onClick={handleOpenCreateDialog}
          className="h-10 rounded-xl px-4 shadow-2xs"
        >
          Thêm vai trò
        </Button>
      </PageHeader>
      <OperationToast message={notice} onConsumed={() => setNotice('')} />
      {save.isError && (
        <p role="alert" className="rounded-lg bg-tone-danger-bg p-3 text-sm text-tone-danger-text">
          {save.error.message} Thay đổi của bạn vẫn được giữ lại.
        </p>
      )}
      {roleCatalog.isPending ? (
        <div className="space-y-3" aria-label="Đang tải vai trò">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : roleCatalog.isError ? (
        <div role="alert" className="p-4 text-tone-danger-text">
          {roleCatalog.error.message}{' '}
          <Button variant="outline" onClick={() => void roleCatalog.refetch()}>
            Thử lại
          </Button>
        </div>
      ) : !selectedRole ? (
        <p>Không có vai trò để phân quyền.</p>
      ) : (
        <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
          <RoleListCard
            roles={roleList}
            selectedRoleId={activeRoleId}
            disabled={save.isPending}
            onAddRole={handleOpenCreateDialog}
            onSelectRole={(role) => {
              if (save.isPending || role.id === activeRoleId) return;
              if (dirty) {
                setPendingRoleId(role.id);
                return;
              }
              setSelectedRoleId(role.id);
              setEdits(null);
              setNotice('');
              save.reset();
            }}
            rolePermissionCounts={Object.fromEntries(
              roleList.flatMap((role, index) =>
                roles[index].isSuccess ? [[role.id, roles[index].data.permissions.length]] : [],
              ),
            )}
            failedRoleIds={roleList
              .filter((_, index) => roles[index].isError)
              .map((role) => role.id)}
            totalPermissionsCount={allIds.length}
          />
          <div className="min-w-0">
            {loadError ? (
              <div
                role="alert"
                className="rounded-xl border border-tone-danger-border bg-surface-card p-6 text-sm"
              >
                <p className="mb-3 text-tone-danger-text">
                  {catalog.error?.message || roleQuery?.error?.message} Chưa thể chỉnh sửa phân
                  quyền.
                </p>
                <Button
                  variant="outline"
                  disabled={catalog.isFetching || roleQuery?.isFetching}
                  onClick={() => {
                    if (catalog.isError) void catalog.refetch();
                    if (roleQuery?.isError) void roleQuery.refetch();
                  }}
                >
                  Thử lại
                </Button>
              </div>
            ) : (
              <RolePermissionEditor
                key={activeRoleId}
                role={selectedRole}
                modulePermissions={catalog.data ?? []}
                selectedPermissionIds={selectedIds}
                initialPermissionIds={initialIds}
                isLoading={!ready}
                isSaving={save.isPending}
                isTogglingVisibility={toggleVisibility.isPending}
                isDeletingRole={deleteRole.isPending}
                onViewDetails={
                  selectedRoleSummary
                    ? () => {
                        updateDescription.reset();
                        setViewRole(selectedRoleSummary);
                      }
                    : undefined
                }
                onToggleVisibility={
                  selectedRoleSummary
                    ? () => {
                        toggleVisibility.reset();
                        setVisibilityTarget(selectedRoleSummary);
                      }
                    : undefined
                }
                onDeleteRole={
                  selectedRoleSummary
                    ? () => {
                        deleteRole.reset();
                        setDeleteTarget(selectedRoleSummary);
                      }
                    : undefined
                }
                onTogglePermission={(id, checked) => toggle([id], checked)}
                onToggleModule={toggle}
                onSelectAll={() => toggle(allIds, true)}
                onDeselectAll={() => toggle(allIds, false)}
                onReset={() => {
                  if (dirty && !save.isPending) {
                    setPendingReset(true);
                  }
                }}
                onSave={() => {
                  if (ready && dirty && activeRoleId !== 1 && !save.isPending)
                    save.mutate({ roleId: activeRoleId, ids: [...selectedIds] });
                }}
              />
            )}
          </div>
        </div>
      )}

      {viewRole && (
        <RoleDetailsDrawer
          key={viewRole.roleId}
          role={viewRole}
          saving={updateDescription.isPending}
          error={updateDescription.isError ? getUserErrorMessage(updateDescription.error) : null}
          onClose={() => {
            updateDescription.reset();
            setViewRole(null);
          }}
          onSave={(description) => updateDescription.mutate({ id: viewRole.roleId, description })}
        />
      )}

      <Dialog
        title="Thêm vai trò"
        open={isCreateOpen}
        busy={createRole.isPending}
        onClose={() => setIsCreateOpen(false)}
      >
        <form onSubmit={handleSubmitCreateRole} className="space-y-4 p-5">
          <label className="block space-y-1 text-sm font-medium text-ink-heading">
            <span>
              Tên vai trò <span className="text-tone-danger-icon">*</span>
            </span>
            <Input
              value={newRoleName}
              onChange={(event) => setNewRoleName(event.target.value)}
              required
              minLength={2}
              maxLength={50}
              disabled={createRole.isPending}
              placeholder="Ví dụ: Reviewer"
            />
          </label>
          <label className="block space-y-1 text-sm font-medium text-ink-heading">
            <span>
              Mô tả <span className="font-normal text-ink-muted">(không bắt buộc)</span>
            </span>
            <Input
              value={newRoleDescription}
              onChange={(event) => setNewRoleDescription(event.target.value)}
              maxLength={255}
              disabled={createRole.isPending}
              placeholder="Mô tả ngắn gọn trách nhiệm của vai trò..."
            />
          </label>
          {createRole.isError && (
            <InlineAlert tone="error">{getUserErrorMessage(createRole.error)}</InlineAlert>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={createRole.isPending}
              onClick={() => setIsCreateOpen(false)}
            >
              Hủy
            </Button>
            <Button type="submit" isLoading={createRole.isPending}>
              Thêm vai trò
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={visibilityTarget !== null}
        title={visibilityTarget?.isHidden ? 'Hiển thị lại vai trò?' : 'Ẩn vai trò?'}
        description={
          <>
            <p>
              {visibilityTarget?.isHidden
                ? `Vai trò ${visibilityTarget.roleName} sẽ có thể được gán và phân quyền trở lại.`
                : `Vai trò ${visibilityTarget?.roleName} sẽ không còn xuất hiện khi gán cho tài khoản.`}
            </p>
            {toggleVisibility.isError && (
              <p role="alert" className="mt-3 text-tone-danger-text">
                {getUserErrorMessage(toggleVisibility.error)}
              </p>
            )}
          </>
        }
        confirmText={visibilityTarget?.isHidden ? 'Hiển thị lại' : 'Ẩn vai trò'}
        cancelText="Hủy"
        type={visibilityTarget?.isHidden ? 'brand' : 'warning'}
        isConfirming={toggleVisibility.isPending}
        onClose={() => setVisibilityTarget(null)}
        onConfirm={() => {
          if (visibilityTarget) toggleVisibility.mutate(visibilityTarget);
        }}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Xóa vĩnh viễn vai trò?"
        description={
          <div className="space-y-2">
            <p>
              Bạn sắp xóa vĩnh viễn vai trò{' '}
              <strong className="font-semibold text-ink-primary">
                {deleteTarget ? roleDisplay(deleteTarget).title : ''}
              </strong>
              {deleteTarget ? (
                <span className="text-ink-muted"> ({deleteTarget.roleName})</span>
              ) : null}{' '}
              khỏi hệ thống.
            </p>
            <p className="text-xs leading-relaxed text-ink-muted">
              Toàn bộ cấu hình phân quyền của vai trò này cũng sẽ bị xóa và không thể khôi phục.
            </p>
            {deleteRole.isError && (
              <p role="alert" className="mt-2 text-tone-danger-text">
                {getUserErrorMessage(deleteRole.error)}
              </p>
            )}
          </div>
        }
        confirmText="Xóa vĩnh viễn"
        cancelText="Hủy"
        type="error"
        isConfirming={deleteRole.isPending}
        onClose={() => {
          if (!deleteRole.isPending) setDeleteTarget(null);
        }}
        onConfirm={() => {
          if (deleteTarget) deleteRole.mutate(deleteTarget);
        }}
      />

      <ConfirmDialog
        open={pendingRoleId !== null || pendingReset || blocker.state === 'blocked'}
        title={pendingReset ? 'Hủy các thay đổi phân quyền?' : 'Bạn có thay đổi chưa lưu'}
        description={
          pendingReset
            ? 'Toàn bộ các quyền vừa chỉnh sửa cho vai trò hiện tại sẽ được khôi phục về trạng thái đã lưu.'
            : 'Rời phần chỉnh sửa sẽ bỏ các thay đổi phân quyền hiện tại.'
        }
        confirmText={pendingReset ? 'Hủy thay đổi' : 'Bỏ thay đổi và tiếp tục'}
        cancelText="Tiếp tục chỉnh sửa"
        type="warning"
        isConfirming={save.isPending}
        onClose={() => {
          setPendingRoleId(null);
          setPendingReset(false);
          if (blocker.state === 'blocked') blocker.reset();
        }}
        onConfirm={() => {
          if (save.isPending) return;
          setEdits(null);
          if (pendingReset) {
            setPendingReset(false);
            setNotice('');
            save.reset();
            return;
          }
          if (pendingRoleId !== null) {
            setSelectedRoleId(pendingRoleId);
            setPendingRoleId(null);
            setNotice('');
            save.reset();
          }
          if (blocker.state === 'blocked') blocker.proceed();
        }}
      />
    </div>
  );
}
