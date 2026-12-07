using UGTM.Modules.Identity.Application.AuditLogs;
using UGTM.Modules.Identity.Application.Common;
using UGTM.Modules.Identity.Application.Persistence;
using UGTM.Modules.Identity.Domain.Repositories;

namespace UGTM.Modules.Identity.Application.Roles.DeleteRole;

/// <summary>Xử lý xóa vĩnh viễn vai trò tùy chỉnh không có người dùng nào sử dụng.</summary>
public sealed class DeleteRoleHandler(
    IRolePermissionRepository repository,
    IIdentityUnitOfWork unitOfWork,
    IAuditLogWriter auditLogs)
{
    public Task<Result<DeleteRoleResultDto>> HandleAsync(
        DeleteRoleCommand command,
        CancellationToken cancellationToken)
    {
        if (command.RoleId <= 0)
        {
            return Task.FromResult(Result.Failure<DeleteRoleResultDto>(IdentityErrors.RoleNotFound));
        }

        return unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var role = await repository.GetRoleByIdForUpdateAsync(command.RoleId, ct);
            if (role is null)
            {
                return Result.Failure<DeleteRoleResultDto>(IdentityErrors.RoleNotFound);
            }

            if (role.IsSystemRole())
            {
                return Result.Failure<DeleteRoleResultDto>(IdentityErrors.CannotDeleteSystemRole);
            }

            var userCount = await repository.GetRoleUserCountAsync(role.Id, ct);
            if (userCount > 0)
            {
                return Result.Failure<DeleteRoleResultDto>(IdentityErrors.CannotDeleteRoleInUse);
            }

            var permissionCount = await repository.GetRolePermissionCountAsync(role.Id, ct);
            var roleId = role.Id;
            var roleName = role.RoleName;
            var wasHidden = role.IsHidden;

            await repository.DeleteRoleAsync(role, ct);

            auditLogs.Add(new AuditEntry(
                TargetType: "Role",
                TargetId: roleId.ToString(),
                Action: AuditActions.RoleDeleted,
                Outcome: AuditOutcomes.Success,
                ReasonCode: null,
                Metadata: new
                {
                    RoleName = roleName,
                    WasHidden = wasHidden,
                    PermissionCount = permissionCount
                }));

            await unitOfWork.SaveChangesAsync(ct);

            return Result.Success(new DeleteRoleResultDto(roleId, roleName));
        }, cancellationToken);
    }
}
