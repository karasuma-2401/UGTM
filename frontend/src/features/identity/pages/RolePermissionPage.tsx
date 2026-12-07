import { OperationToast } from '@/shared/notifications';
import { useEffect, useState } from 'react';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useBlocker } from 'react-router-dom';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { RoleListCard } from '../components/role-permissions/RoleListCard';
import { RolePermissionEditor } from '../components/role-permissions/RolePermissionEditor';
import { useRoles, roleDisplay } from '../hooks/useRoles';
import { Skeleton } from '@/components/ui/skeleton';
import { rolePermissionApi } from '../services/rolePermissionApi';
import type { RolePermissionsDto } from '../types/rolePermission.types';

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
  const roleCatalog = useRoles();
  const roleList = (roleCatalog.data ?? []).map(roleDisplay);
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
  const selectedIndex = roleList.findIndex((role) => role.id === selectedRoleId);
  const selectedRole = roleList[selectedIndex];
  const roleQuery = roles[selectedIndex];
  const serverIds = new Set(roleQuery?.data?.permissions.map((permission) => permission.id) ?? []);
  const activeEdits = edits?.roleId === selectedRoleId ? edits : null;
  const selectedIds = activeEdits?.ids ?? serverIds;
  const initialIds = activeEdits?.initial ?? serverIds;
  const dirty =
    selectedIds.size !== initialIds.size || [...selectedIds].some((id) => !initialIds.has(id));
  const ready = catalog.isSuccess && !!roleQuery?.isSuccess && !roleQuery.isFetching;
  const save = useMutation({
    mutationFn: async ({ roleId, ids }: { roleId: number; ids: number[] }) => {
      const res = await rolePermissionApi.updateRolePermissions(roleId, ids);
      if (!res.success) throw new Error(res.error?.message || 'Không thể lưu phân quyền.');
      return res.data;
    },
    onSuccess: (result: RolePermissionsDto) => {
      queryClient.setQueryData(['identity-role-permissions', result.roleId], result);
      setEdits(null);
      setNotice('Đã lưu phân quyền thành công.');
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
    if (!ready || save.isPending || selectedRoleId === 1) return;
    setEdits((previous) => {
      const current =
        previous?.roleId === selectedRoleId
          ? previous
          : { roleId: selectedRoleId, ids: serverIds, initial: serverIds };
      const next = new Set(current.ids);
      ids.forEach((id) => (checked ? next.add(id) : next.delete(id)));
      return { ...current, ids: next };
    });
    setNotice('');
    save.reset();
  };
  const allIds =
    catalog.data?.flatMap((module) => module.permissions.map((permission) => permission.id)) ?? [];
  const loadError = catalog.isError || roleQuery?.isError;

  return (
    <div className="min-w-0 space-y-4">
      <PageHeader compact accent title="Phân quyền" />
      <OperationToast message={notice} onConsumed={() => setNotice('')} />
      {save.isError && (
        <p role="alert" className="rounded-lg bg-tone-danger-bg p-3 text-sm text-tone-danger-text">
          {save.error.message} Thay đổi của bạn vẫn được giữ lại.
        </p>
      )}
      {roleCatalog.isPending ? <div className="space-y-3" aria-label="Đang tải vai trò"><Skeleton className="h-12 w-full" /><Skeleton className="h-64 w-full" /></div> : roleCatalog.isError ? <div role="alert" className="p-4 text-tone-danger-text">{roleCatalog.error.message} <Button variant="outline" onClick={() => void roleCatalog.refetch()}>Thử lại</Button></div> : !selectedRole ? <p>Không có vai trò để phân quyền.</p> : <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <RoleListCard
          roles={roleList}
          selectedRoleId={selectedRoleId}
          disabled={save.isPending}
          onSelectRole={(role) => {
            if (save.isPending || role.id === selectedRoleId) return;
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
          failedRoleIds={roleList.filter((_, index) => roles[index].isError).map(
            (role) => role.id,
          )}
          totalPermissionsCount={allIds.length}
        />
        <div className="min-w-0">
          {loadError ? (
            <div role="alert" className="rounded-xl border border-tone-danger-border bg-surface-card p-6 text-sm">
              <p className="mb-3 text-tone-danger-text">
                {catalog.error?.message || roleQuery?.error?.message} Chưa thể chỉnh sửa phân quyền.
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
              key={selectedRoleId}
              role={selectedRole}
              modulePermissions={catalog.data ?? []}
              selectedPermissionIds={selectedIds}
              initialPermissionIds={initialIds}
              isLoading={!ready}
              isSaving={save.isPending}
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
                if (ready && dirty && selectedRoleId !== 1 && !save.isPending)
                  save.mutate({ roleId: selectedRoleId, ids: [...selectedIds] });
              }}
            />
          )}
        </div>
      </div>}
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
