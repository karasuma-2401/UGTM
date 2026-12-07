namespace UGTM.Modules.Identity.Application.Roles.DeleteRole;

public sealed record DeleteRoleCommand(int RoleId);

public sealed record DeleteRoleResultDto(int RoleId, string RoleName);
