using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using UGTM.Modules.AcademicPeriods.Contracts.Batches;
using UGTM.Modules.Identity.Contracts.Users;
using UGTM.Modules.ThesisManagement.Application.Library;
using UGTM.Modules.ThesisManagement.Domain.Enums;
using UGTM.Modules.ThesisManagement.Infrastructure.Persistence;
using UGTM.Modules.TopicCatalog.Contracts.ReviewerAssignments;

namespace UGTM.Modules.ThesisManagement.Infrastructure.Library;

internal sealed class DatabaseThesisLibraryCatalog(
    ThesisManagementDbContext db,
    IReviewerAssignmentTopicReader topics,
    IBatchSummaryReader batches,
    IAdvisorNameReader names,
    IOptions<ThesisLibraryOptions> options,
    TimeProvider clock) : IThesisLibraryCatalog
{
    public async Task<IReadOnlyList<ThesisLibraryPublication>> GetPublicationsAsync(CancellationToken token)
    {
        var now = clock.GetUtcNow();
        var configured = options.Value.Publications;
        var publications = configured.ToList();
        var slugs = configured.Select(p => p.Slug).ToHashSet(StringComparer.Ordinal);
        var imported = await db.ImportedThesisPublications.AsNoTracking()
            .Where(p => p.PublishedAt != null && p.PublishedAt <= now)
            .Select(p => new ThesisLibraryPublication
            {
                Slug = p.Slug,
                Title = p.Title,
                Abstract = p.Abstract,
                Authors = p.Authors,
                Advisor = p.Advisor,
                Department = p.Department,
                AcademicYear = p.AcademicYear,
                Semester = p.Semester,
                Keywords = p.Keywords,
                PublishedAt = p.PublishedAt!.Value
            }).ToListAsync(token);
        foreach (var entry in imported)
            if (slugs.Add(entry.Slug)) publications.Add(entry);
        var rows = await db.FinalSubmissions.AsNoTracking()
            .Where(s => s.Status == FinalSubmissionStatus.ArchiveConfirmed
                && s.ArchivedConfirmedAt != null && s.ArchivedConfirmedAt <= now.UtcDateTime)
            .Select(s => new
            {
                s.Id,
                s.GroupId,
                s.Group.TopicId,
                s.AbstractVi,
                s.KeywordsVi,
                ConfirmedAt = s.ArchivedConfirmedAt!.Value
            }).ToListAsync(token);
        if (rows.Count == 0) return publications;

        // Owner contracts keep cross-module reads batched and avoid exposing identity details.
        var topicRows = await topics.GetManyAsync(rows.Select(s => s.TopicId).Distinct().ToArray(), token);
        var topicById = topicRows.ToDictionary(t => t.TopicId);
        var batchById = await batches.GetByIdsAsync(topicRows.Select(t => t.BatchId), token);
        var groupIds = rows.Select(s => s.GroupId).ToArray();
        var members = await db.StudentGroupMembers.AsNoTracking()
            .Where(m => groupIds.Contains(m.GroupId) && m.ConfirmationStatus == MemberConfirmationStatus.Confirmed)
            .OrderBy(m => m.JoinedAt).ThenBy(m => m.StudentId)
            .Select(m => new { m.GroupId, m.StudentId, m.BatchId }).ToListAsync(token);
        // This existing reader returns names for any supplied user ID, without email or user code.
        var nameById = await names.GetNamesByIdsAsync(
            members.Select(m => m.StudentId).Concat(topicRows.Select(t => t.AdvisorId)), token);
        var membersByGroup = members.ToLookup(m => m.GroupId);
        var boundSubmissions = configured.Where(p => p.PublishedAt <= now && p.SubmissionId.HasValue)
            .Select(p => p.SubmissionId!.Value).ToHashSet();
        foreach (var row in rows)
        {
            // Existing editorial entries retain their slug, metadata and explicit PDF grant.
            if (boundSubmissions.Contains(row.Id)
                || !topicById.TryGetValue(row.TopicId, out var topic)
                || !batchById.TryGetValue(topic.BatchId, out var batch)
                || string.IsNullOrWhiteSpace(batch.AcademicYear)
                || string.IsNullOrWhiteSpace(topic.TitleVi)
                || string.IsNullOrWhiteSpace(row.AbstractVi)) continue;
            var authors = membersByGroup[row.GroupId].Where(m => m.BatchId == topic.BatchId)
                .Select(m => nameById.GetValueOrDefault(m.StudentId))
                .Where(name => !string.IsNullOrWhiteSpace(name)).Select(name => name!).ToArray();
            if (authors.Length == 0) continue;

            // Stable public links do not reveal the private submission identifier.
            var slug = "khoa-luan-" + Convert.ToHexStringLower(SHA256.HashData(row.Id.ToByteArray()));
            if (!slugs.Add(slug)) continue;
            publications.Add(new ThesisLibraryPublication
            {
                Slug = slug,
                Title = topic.TitleVi,
                Abstract = row.AbstractVi,
                Authors = authors,
                Advisor = nameById.GetValueOrDefault(topic.AdvisorId) ?? "",
                // The current domain has no faculty/major field; do not infer one from the title.
                Department = "",
                AcademicYear = batch.AcademicYear,
                Semester = batch.Semester.HasValue ? $"Học kỳ {batch.Semester.Value}" : batch.BatchName,
                Keywords = (row.KeywordsVi ?? "").Split([',', ';', '\r', '\n'],
                    StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                    .Distinct(StringComparer.OrdinalIgnoreCase).ToArray(),
                PublishedAt = new DateTimeOffset(DateTime.SpecifyKind(row.ConfirmedAt, DateTimeKind.Utc))
                // No document binding: metadata publication never expands file permissions.
            });
        }
        return publications;
    }
}
