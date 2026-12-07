using Microsoft.EntityFrameworkCore;
using UGTM.BuildingBlocks.Application.Responses;
using UGTM.Modules.Identity.Application.Users.Dtos;
using UGTM.Modules.Identity.Application.Users.GetUsers;
using UGTM.Modules.Identity.Domain.Enums;

namespace UGTM.Modules.Identity.Infrastructure.Persistence.Repositories;

public sealed class UserQueryReader(IdentityDbContext db) : IUserQueryReader
{
    public async Task<PagedResult<UserSummaryDto>> GetUsersAsync(
        GetUsersQuery query,
        CancellationToken cancellationToken)
    {
        var usersQuery = db.Users.AsNoTracking().FilterByAccountGroup(query.AccountGroup);

        if (!string.IsNullOrWhiteSpace(query.Keyword))
        {
            var keyword = query.Keyword.Trim();
            var normalized = keyword.ToUpperInvariant();
            var escapedKeyword = keyword
                .Replace(@"\", @"\\")
                .Replace("%", @"\%")
                .Replace("_", @"\_");
            usersQuery = usersQuery.Where(u =>
                u.NormalizedEmail.Contains(normalized)
                || EF.Functions.ILike(u.FullName, $"%{escapedKeyword}%", @"\")
                || (u.UserCode != null && EF.Functions.ILike(u.UserCode, $"%{escapedKeyword}%", @"\")));
        }

        if (!string.IsNullOrWhiteSpace(query.Status)
            && !int.TryParse(query.Status.Trim(), out _)
            && Enum.TryParse<AccountStatus>(query.Status.Trim(), ignoreCase: true, out var statusEnum)
            && Enum.IsDefined(statusEnum))
        {
            usersQuery = usersQuery.Where(u => u.Status == statusEnum);
        }

        if (!string.IsNullOrWhiteSpace(query.Role))
        {
            var normalizedRole = query.Role.Trim().ToUpperInvariant();
            usersQuery = usersQuery.Where(u => u.UserRoles.Any(ur => ur.Role.RoleName.ToUpper() == normalizedRole));
        }

        var totalCount = await usersQuery.CountAsync(cancellationToken);
        var offset = ((long)query.PageNumber - 1) * query.PageSize;
        if (offset >= totalCount || offset > int.MaxValue)
        {
            return new PagedResult<UserSummaryDto>([], totalCount, query.PageNumber, query.PageSize);
        }

        var isAsc = string.IsNullOrWhiteSpace(query.SortOrder) ? false : string.Equals(query.SortOrder, "asc", StringComparison.OrdinalIgnoreCase);
        var sortedUsers = (query.SortBy?.ToLowerInvariant()) switch
        {
            "fullname" => isAsc
                ? usersQuery.OrderBy(u => u.FullName).ThenBy(u => u.Id)
                : usersQuery.OrderByDescending(u => u.FullName).ThenBy(u => u.Id),
            "usercode" => isAsc
                ? usersQuery.OrderBy(u => u.UserCode == null).ThenBy(u => u.UserCode).ThenBy(u => u.Id)
                : usersQuery.OrderBy(u => u.UserCode == null).ThenByDescending(u => u.UserCode).ThenBy(u => u.Id),
            "lastloginat" => isAsc
                ? usersQuery.OrderBy(u => u.LastLoginAt == null).ThenBy(u => u.LastLoginAt).ThenBy(u => u.Id)
                : usersQuery.OrderBy(u => u.LastLoginAt == null).ThenByDescending(u => u.LastLoginAt).ThenBy(u => u.Id),
            "status" => isAsc
                ? usersQuery.OrderBy(u => u.Status).ThenBy(u => u.Id)
                : usersQuery.OrderByDescending(u => u.Status).ThenBy(u => u.Id),
            _ => isAsc
                ? usersQuery.OrderBy(u => u.CreatedAt).ThenBy(u => u.Id)
                : usersQuery.OrderByDescending(u => u.CreatedAt).ThenBy(u => u.Id),
        };

        var pagedUsers = await sortedUsers
            .Skip((int)offset)
            .Take(query.PageSize)
            .Select(u => new
            {
                u.Id,
                u.Email,
                u.FullName,
                u.UserCode,
                u.PhoneNumber,
                Status = u.Status.ToString(),
                Roles = u.UserRoles.Select(ur => ur.Role.RoleName).ToList(),
                u.CreatedAt,
                u.LastLoginAt,
                u.MustChangePassword
            })
            .ToListAsync(cancellationToken);

        var items = pagedUsers.Select(u => new UserSummaryDto(
            u.Id,
            u.Email,
            u.FullName,
            u.UserCode,
            u.PhoneNumber,
            u.Status,
            u.Roles,
            u.CreatedAt,
            u.LastLoginAt,
            u.MustChangePassword)).ToList();

        return new PagedResult<UserSummaryDto>(items, totalCount, query.PageNumber, query.PageSize);
    }

    public async Task<string?> ResolveRoleNameAsync(
        string roleName,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(roleName))
        {
            return null;
        }

        var normalized = roleName.Trim().ToUpperInvariant();
        return await db.Roles
            .AsNoTracking()
            .Where(r => r.RoleName.ToUpper() == normalized)
            .Select(r => r.RoleName)
            .FirstOrDefaultAsync(cancellationToken);
    }
}
