import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { SelectionIndicator } from '@/components/ui/selection-indicator';
import type { SystemRoleInfo } from '../../types/rolePermission.types';

type RoleVisibilityFilter = 'all' | 'active' | 'hidden';

export interface RoleListCardProps {
  roles: SystemRoleInfo[];
  selectedRoleId: number;
  disabled?: boolean;
  failedRoleIds?: number[];
  onSelectRole: (role: SystemRoleInfo) => void;
  onAddRole?: () => void;
  rolePermissionCounts?: Record<number, number>;
  totalPermissionsCount?: number;
}

export function RoleListCard({
  roles,
  selectedRoleId,
  disabled = false,
  failedRoleIds = [],
  onSelectRole,
  onAddRole,
  rolePermissionCounts = {},
  totalPermissionsCount = 0,
}: RoleListCardProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<RoleVisibilityFilter>('all');

  const hiddenCount = roles.filter((role) => role.isHidden).length;
  const activeCount = roles.length - hiddenCount;

  const filteredRoles = roles.filter((role) => {
    if (visibilityFilter === 'active' && role.isHidden) return false;
    if (visibilityFilter === 'hidden' && !role.isHidden) return false;
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      role.title.toLowerCase().includes(term) ||
      role.roleName.toLowerCase().includes(term) ||
      role.description.toLowerCase().includes(term)
    );
  });

  const filterOptions: { value: RoleVisibilityFilter; label: string }[] = [
    { value: 'all', label: 'Tất cả' },
    { value: 'active', label: 'Hoạt động' },
    { value: 'hidden', label: 'Đã ẩn' },
  ];

  return (
    <Card className="h-full border-line/80 bg-surface-card flex flex-col shadow-sm">
      <CardHeader className="p-4 pb-3 border-b border-line-subtle">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold text-ink-heading">
              Vai trò
            </CardTitle>
            <CardDescription className="text-xs text-ink-muted mt-0.5">
              Chọn vai trò để xem và cấu hình danh mục quyền
            </CardDescription>
          </div>
        </div>

        <div className="mt-3 space-y-2">
          <Input
            placeholder="Tìm kiếm vai trò..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="size-4 text-ink-subtle" />}
            className="h-8.5 text-xs bg-surface-subtle border-line-input"
          />

          <div
            role="group"
            aria-label="Lọc trạng thái vai trò"
            className="grid grid-cols-3 gap-1 rounded-lg bg-surface-subtle p-1 border border-line-subtle"
          >
            {filterOptions.map((option) => {
              const active = visibilityFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setVisibilityFilter(option.value)}
                  className={cn(
                    'rounded-md px-1.5 py-1 text-[11px] font-medium transition-colors select-none truncate',
                    active
                      ? 'bg-surface-card text-brand-ink shadow-2xs border border-line/80'
                      : 'text-ink-muted hover:text-ink-heading border border-transparent',
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </CardHeader>

      <CardContent className="relative isolate grid grid-cols-2 gap-1.5 p-2.5 lg:grid-cols-1">
        <SelectionIndicator
          activeKey={`${selectedRoleId}:${searchTerm}:${visibilityFilter}`}
          selector='button[aria-pressed="true"]'
          className="rounded-lg border border-transparent shadow-xs [background:linear-gradient(180deg,#f8fbff_0%,#eff6ff_100%)_padding-box,var(--gradient-brand)_border-box] dark:[background:linear-gradient(180deg,#162033_0%,#131c2e_100%)_padding-box,var(--gradient-brand)_border-box]"
        />
        {filteredRoles.length === 0 ? (
          <div className="col-span-2 lg:col-span-1 py-8 text-center text-xs text-ink-muted">
            Không tìm thấy vai trò phù hợp
          </div>
        ) : (
          filteredRoles.map((role) => {
            const isSelected = role.id === selectedRoleId;
            const count = rolePermissionCounts[role.id];

            return (
              <button
                key={role.id}
                data-selection-item
                type="button"
                disabled={disabled}
                aria-pressed={isSelected}
                onClick={() => onSelectRole(role)}
                className={cn(
                  'relative z-10 w-full text-left p-3 rounded-lg border border-transparent transition-colors select-none',
                  isSelected
                    ? 'bg-transparent'
                    : 'bg-transparent hover:bg-surface-hover hover:border-line-subtle',
                  role.isHidden && !isSelected && 'opacity-75',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          'text-sm font-semibold truncate',
                          isSelected ? 'text-brand-ink' : 'text-ink-heading',
                        )}
                      >
                        {role.title}
                      </span>
                      {role.isHidden && (
                        <Badge variant="secondary" className="shrink-0 px-1.5 py-0 text-[10px]">
                          Đã ẩn
                        </Badge>
                      )}
                    </div>

                    <p className="hidden lg:block text-xs text-ink-muted mt-1.5 line-clamp-2 leading-relaxed">
                      {role.description || 'Chưa có mô tả.'}
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-line-subtle/70 flex items-center justify-between text-[11px]">
                  <span className="text-ink-muted">Phân quyền:</span>
                  <span
                    className={cn(
                      'font-medium',
                      role.id === 1
                        ? 'text-brand-ink font-semibold'
                        : count !== undefined && count > 0
                          ? 'text-tone-success-text'
                          : 'text-ink-muted',
                    )}
                  >
                    {role.id === 1
                      ? 'Toàn quyền'
                      : count !== undefined
                        ? `${count} / ${totalPermissionsCount} quyền`
                        : failedRoleIds.includes(role.id)
                          ? 'Không tải được'
                          : 'Đang tải...'}
                  </span>
                </div>
              </button>
            );
          })
        )}

        {onAddRole && (
          <button
            type="button"
            disabled={disabled}
            onClick={onAddRole}
            aria-label="Thêm vai trò"
            title="Thêm vai trò"
            className="relative z-10 col-span-2 lg:col-span-1 flex min-h-[36px] w-full items-center justify-center rounded-lg border-2 border-dashed border-line-input bg-surface-subtle/40 text-ink-muted transition-colors duration-150 hover:border-primary hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="size-5 stroke-[2.25]" aria-hidden="true" />
          </button>
        )}
      </CardContent>
    </Card>
  );
}
