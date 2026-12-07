using System.Globalization;
using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using UGTM.BuildingBlocks.Domain;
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
    public async Task<ThesisLibraryPublication?> GetBySlugAsync(string slug, DateTimeOffset now, CancellationToken token)
    {
        if (string.IsNullOrWhiteSpace(slug))
        {
            return null;
        }

        var configured = options.Value.Publications;
        var configuredEntry = configured.SingleOrDefault(p => p.Slug == slug);
        if (configuredEntry is not null)
        {
            return configuredEntry.PublishedAt <= now ? configuredEntry : null;
        }

        var imported = await db.ImportedThesisPublications.AsNoTracking()
            .Where(p => p.Slug == slug && p.PublishedAt != null && p.PublishedAt <= now)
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
            })
            .SingleOrDefaultAsync(token);
        if (imported is not null)
        {
            return imported;
        }

        if (!slug.StartsWith("khoa-luan-", StringComparison.Ordinal) || slug.Length != 74)
        {
            return null;
        }

        var boundSubmissions = configured.Where(p => p.PublishedAt <= now && p.SubmissionId.HasValue)
            .Select(p => p.SubmissionId!.Value).ToHashSet();

        var candidateIds = await db.FinalSubmissions.AsNoTracking()
            .Where(s => s.Status == FinalSubmissionStatus.ArchiveConfirmed
                && s.ArchivedConfirmedAt != null && s.ArchivedConfirmedAt <= now.UtcDateTime)
            .Select(s => s.Id)
            .ToListAsync(token);

        Guid? matchedId = null;
        foreach (var id in candidateIds)
        {
            if (boundSubmissions.Contains(id))
            {
                continue;
            }

            if (BuildArchivedSlug(id) == slug)
            {
                matchedId = id;
                break;
            }
        }

        if (!matchedId.HasValue)
        {
            return null;
        }

        var row = await db.FinalSubmissions.AsNoTracking()
            .Where(s => s.Id == matchedId.Value)
            .Select(s => new
            {
                s.Id,
                s.GroupId,
                s.Group.TopicId,
                s.AbstractVi,
                s.KeywordsVi,
                ConfirmedAt = s.ArchivedConfirmedAt!.Value
            })
            .SingleOrDefaultAsync(token);
        if (row is null || string.IsNullOrWhiteSpace(row.AbstractVi))
        {
            return null;
        }

        var topicRows = await topics.GetManyAsync([row.TopicId], token);
        var topic = topicRows.SingleOrDefault();
        if (topic is null || string.IsNullOrWhiteSpace(topic.TitleVi))
        {
            return null;
        }

        var batchById = await batches.GetByIdsAsync([topic.BatchId], token);
        if (!batchById.TryGetValue(topic.BatchId, out var batch) || string.IsNullOrWhiteSpace(batch.AcademicYear))
        {
            return null;
        }

        var members = await db.StudentGroupMembers.AsNoTracking()
            .Where(m => m.GroupId == row.GroupId
                && m.ConfirmationStatus == MemberConfirmationStatus.Confirmed
                && m.BatchId == topic.BatchId)
            .OrderBy(m => m.JoinedAt).ThenBy(m => m.StudentId)
            .Select(m => m.StudentId)
            .ToListAsync(token);
        if (members.Count == 0)
        {
            return null;
        }

        var nameById = await names.GetNamesByIdsAsync(members.Append(topic.AdvisorId), token);
        var authors = members
            .Select(id => nameById.GetValueOrDefault(id))
            .Where(name => !string.IsNullOrWhiteSpace(name))
            .Select(name => name!)
            .ToArray();
        if (authors.Length == 0)
        {
            return null;
        }

        return new ThesisLibraryPublication
        {
            Slug = slug,
            Title = topic.TitleVi,
            Abstract = row.AbstractVi,
            Authors = authors,
            Advisor = nameById.GetValueOrDefault(topic.AdvisorId) ?? "",
            Department = "",
            AcademicYear = batch.AcademicYear,
            Semester = batch.Semester.HasValue ? $"Học kỳ {batch.Semester.Value}" : batch.BatchName,
            Keywords = SplitKeywords(row.KeywordsVi),
            PublishedAt = new DateTimeOffset(DateTime.SpecifyKind(row.ConfirmedAt, DateTimeKind.Utc))
        };
    }

    public async Task<Result<PublicThesisPageDto>> SearchAsync(ThesisLibraryQuery query, DateTimeOffset now, CancellationToken token)
    {
        if (!ThesisLibrarySearch.IsValid(query))
        {
            return Result.Failure<PublicThesisPageDto>(ThesisLibrarySearch.InvalidQuery);
        }

        var configured = options.Value.Publications;
        var configuredAll = configured.Where(p => p.PublishedAt <= now).ToArray();
        var reservedSlugs = configured.Select(p => p.Slug).ToHashSet(StringComparer.Ordinal);
        var boundSubmissions = configured.Where(p => p.PublishedAt <= now && p.SubmissionId.HasValue)
            .Select(p => p.SubmissionId!.Value).ToHashSet();

        var importedBase = db.ImportedThesisPublications.AsNoTracking()
            .Where(p => p.PublishedAt != null && p.PublishedAt <= now);
        if (reservedSlugs.Count > 0)
        {
            importedBase = importedBase.Where(p => !reservedSlugs.Contains(p.Slug));
        }

        var importedFacets = await importedBase
            .Select(p => new { p.AcademicYear, p.Semester, p.Department })
            .Distinct()
            .ToListAsync(token);

        var archivedCandidateQuery = db.FinalSubmissions.AsNoTracking()
            .Where(s => s.Status == FinalSubmissionStatus.ArchiveConfirmed
                && s.ArchivedConfirmedAt != null
                && s.ArchivedConfirmedAt <= now.UtcDateTime
                && !string.IsNullOrWhiteSpace(s.AbstractVi));
        if (boundSubmissions.Count > 0)
        {
            archivedCandidateQuery = archivedCandidateQuery.Where(s => !boundSubmissions.Contains(s.Id));
        }

        var archivedMetadata = await archivedCandidateQuery
            .Select(s => new
            {
                s.Id,
                s.GroupId,
                s.Group.TopicId,
                s.AbstractVi,
                s.KeywordsVi,
                ConfirmedAt = s.ArchivedConfirmedAt!.Value
            })
            .ToListAsync(token);

        // Fast SQL pagination when neither configured nor archived rows exist and search text is empty.
        if (configuredAll.Length == 0 && archivedMetadata.Count == 0 && string.IsNullOrWhiteSpace(query.Q))
        {
            var filteredImported = importedBase;
            if (!string.IsNullOrEmpty(query.Year))
            {
                filteredImported = filteredImported.Where(p => p.AcademicYear == query.Year);
            }
            if (!string.IsNullOrEmpty(query.Semester))
            {
                filteredImported = filteredImported.Where(p => p.Semester == query.Semester);
            }
            if (!string.IsNullOrEmpty(query.Department))
            {
                filteredImported = filteredImported.Where(p => p.Department == query.Department);
            }

            var totalCount = await filteredImported.CountAsync(token);
            var orderedImported = query.Sort == "title"
                ? filteredImported.OrderBy(p => p.Title).ThenBy(p => p.Slug)
                : filteredImported.OrderByDescending(p => p.PublishedAt).ThenBy(p => p.Slug);

            var offset = ((long)query.Page - 1) * query.PageSize;
            IReadOnlyList<PublicThesisDto> pageDtos;
            if (offset >= totalCount || offset > int.MaxValue)
            {
                pageDtos = [];
            }
            else if (query.Sort == "title")
            {
                // Keep exact vi-VN title collation parity by sorting filtered page candidates when sorting by title.
                var allFiltered = await filteredImported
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
                    })
                    .ToListAsync(token);
                pageDtos = allFiltered
                    .OrderBy(p => p.Title, StringComparer.Create(CultureInfo.GetCultureInfo("vi-VN"), false))
                    .ThenBy(p => p.Slug, StringComparer.Ordinal)
                    .Skip((int)offset)
                    .Take(query.PageSize)
                    .Select(p => p.ToPublic())
                    .ToArray();
            }
            else
            {
                var pagedImported = await orderedImported
                    .Skip((int)offset)
                    .Take(query.PageSize)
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
                    })
                    .ToListAsync(token);
                pageDtos = pagedImported.Select(p => p.ToPublic()).ToArray();
            }

            return Result.Success(new PublicThesisPageDto(
                pageDtos,
                totalCount,
                query.Page,
                query.PageSize,
                importedFacets.Select(f => f.AcademicYear).Where(y => !string.IsNullOrWhiteSpace(y)).Distinct().OrderDescending(StringComparer.Ordinal).ToArray(),
                importedFacets.Select(f => f.Semester).Where(s => !string.IsNullOrWhiteSpace(s)).Distinct().Order(StringComparer.Ordinal).ToArray(),
                importedFacets.Select(f => f.Department).Where(d => !string.IsNullOrWhiteSpace(d)).Distinct().Order(StringComparer.Create(CultureInfo.GetCultureInfo("vi-VN"), false)).ToArray()));
        }

        // General path: still pushes Year/Semester/Department filters to SQL before hydrating page or search corpus.
        var allYears = importedFacets.Select(f => f.AcademicYear)
            .Concat(configuredAll.Select(p => p.AcademicYear))
            .Where(y => !string.IsNullOrWhiteSpace(y))
            .ToHashSet(StringComparer.Ordinal);
        var allSemesters = importedFacets.Select(f => f.Semester)
            .Concat(configuredAll.Select(p => p.Semester))
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .ToHashSet(StringComparer.Ordinal);
        var allDepartments = importedFacets.Select(f => f.Department)
            .Concat(configuredAll.Select(p => p.Department))
            .Where(d => !string.IsNullOrWhiteSpace(d))
            .ToHashSet(StringComparer.Create(CultureInfo.GetCultureInfo("vi-VN"), false));

        var importedFilteredQuery = importedBase;
        if (!string.IsNullOrEmpty(query.Year))
        {
            importedFilteredQuery = importedFilteredQuery.Where(p => p.AcademicYear == query.Year);
        }
        if (!string.IsNullOrEmpty(query.Semester))
        {
            importedFilteredQuery = importedFilteredQuery.Where(p => p.Semester == query.Semester);
        }
        if (!string.IsNullOrEmpty(query.Department))
        {
            importedFilteredQuery = importedFilteredQuery.Where(p => p.Department == query.Department);
        }

        var filteredPublications = new List<ThesisLibraryPublication>();
        filteredPublications.AddRange(configuredAll.Where(p =>
            (string.IsNullOrEmpty(query.Year) || p.AcademicYear == query.Year)
            && (string.IsNullOrEmpty(query.Semester) || p.Semester == query.Semester)
            && (string.IsNullOrEmpty(query.Department) || p.Department == query.Department)));

        var importedRows = await importedFilteredQuery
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
            })
            .ToListAsync(token);
        filteredPublications.AddRange(importedRows);

        if (archivedMetadata.Count > 0)
        {
            var topicRows = await topics.GetManyAsync(archivedMetadata.Select(s => s.TopicId).Distinct().ToArray(), token);
            var topicById = topicRows.ToDictionary(t => t.TopicId);
            var batchById = await batches.GetByIdsAsync(topicRows.Select(t => t.BatchId), token);
            var groupIds = archivedMetadata.Select(s => s.GroupId).ToArray();
            var members = await db.StudentGroupMembers.AsNoTracking()
                .Where(m => groupIds.Contains(m.GroupId) && m.ConfirmationStatus == MemberConfirmationStatus.Confirmed)
                .OrderBy(m => m.JoinedAt).ThenBy(m => m.StudentId)
                .Select(m => new { m.GroupId, m.StudentId, m.BatchId })
                .ToListAsync(token);
            var membersByGroup = members.ToLookup(m => m.GroupId);

            // Narrow down valid archived submissions and record global facets before resolving names.
            var qualifyingArchived = new List<(
                string Slug,
                string Title,
                string Abstract,
                string[] Keywords,
                DateTimeOffset ConfirmedAt,
                Guid AdvisorId,
                Guid[] AuthorIds,
                string AcademicYear,
                string Semester)>();

            var takenSlugs = reservedSlugs.Union(importedRows.Select(p => p.Slug), StringComparer.Ordinal).ToHashSet(StringComparer.Ordinal);
            foreach (var row in archivedMetadata)
            {
                if (!topicById.TryGetValue(row.TopicId, out var topic)
                    || !batchById.TryGetValue(topic.BatchId, out var batch)
                    || string.IsNullOrWhiteSpace(batch.AcademicYear)
                    || string.IsNullOrWhiteSpace(topic.TitleVi)
                    || string.IsNullOrWhiteSpace(row.AbstractVi))
                {
                    continue;
                }

                var authorIds = membersByGroup[row.GroupId]
                    .Where(m => m.BatchId == topic.BatchId)
                    .Select(m => m.StudentId)
                    .ToArray();
                if (authorIds.Length == 0)
                {
                    continue;
                }

                var slug = BuildArchivedSlug(row.Id);
                if (!takenSlugs.Add(slug))
                {
                    continue;
                }

                var semester = batch.Semester.HasValue ? $"Học kỳ {batch.Semester.Value}" : batch.BatchName;
                allYears.Add(batch.AcademicYear);
                if (!string.IsNullOrWhiteSpace(semester))
                {
                    allSemesters.Add(semester);
                }

                if ((!string.IsNullOrEmpty(query.Year) && batch.AcademicYear != query.Year)
                    || (!string.IsNullOrEmpty(query.Semester) && semester != query.Semester)
                    || !string.IsNullOrEmpty(query.Department))
                {
                    continue;
                }

                qualifyingArchived.Add((
                    slug,
                    topic.TitleVi,
                    row.AbstractVi,
                    SplitKeywords(row.KeywordsVi),
                    new DateTimeOffset(DateTime.SpecifyKind(row.ConfirmedAt, DateTimeKind.Utc)),
                    topic.AdvisorId,
                    authorIds,
                    batch.AcademicYear,
                    semester));
            }

            if (qualifyingArchived.Count > 0)
            {
                var nameById = await names.GetNamesByIdsAsync(
                    qualifyingArchived.SelectMany(q => q.AuthorIds.Append(q.AdvisorId)).Distinct(),
                    token);

                foreach (var item in qualifyingArchived)
                {
                    var authors = item.AuthorIds
                        .Select(id => nameById.GetValueOrDefault(id))
                        .Where(name => !string.IsNullOrWhiteSpace(name))
                        .Select(name => name!)
                        .ToArray();
                    if (authors.Length == 0)
                    {
                        continue;
                    }

                    filteredPublications.Add(new ThesisLibraryPublication
                    {
                        Slug = item.Slug,
                        Title = item.Title,
                        Abstract = item.Abstract,
                        Authors = authors,
                        Advisor = nameById.GetValueOrDefault(item.AdvisorId) ?? "",
                        Department = "",
                        AcademicYear = item.AcademicYear,
                        Semester = item.Semester,
                        Keywords = item.Keywords,
                        PublishedAt = item.ConfirmedAt
                    });
                }
            }
        }

        var normalized = ThesisLibrarySearch.Fold(query.Q ?? "")
            .Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        var matched = normalized.Length == 0
            ? filteredPublications
            : filteredPublications.Where(p => ThesisLibrarySearch.Matches(p, normalized)).ToList();

        var ordered = query.Sort == "title"
            ? matched.OrderBy(p => p.Title, StringComparer.Create(CultureInfo.GetCultureInfo("vi-VN"), false)).ThenBy(p => p.Slug, StringComparer.Ordinal)
            : matched.OrderByDescending(p => p.PublishedAt).ThenBy(p => p.Slug, StringComparer.Ordinal);

        var offsetAll = ((long)query.Page - 1) * query.PageSize;
        var items = offsetAll >= matched.Count || offsetAll > int.MaxValue
            ? []
            : ordered.Skip((int)offsetAll).Take(query.PageSize).Select(p => p.ToPublic()).ToArray();

        return Result.Success(new PublicThesisPageDto(
            items,
            matched.Count,
            query.Page,
            query.PageSize,
            allYears.OrderDescending(StringComparer.Ordinal).ToArray(),
            allSemesters.Order(StringComparer.Ordinal).ToArray(),
            allDepartments.Order(StringComparer.Create(CultureInfo.GetCultureInfo("vi-VN"), false)).ToArray()));
    }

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
            var slug = BuildArchivedSlug(row.Id);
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
                Keywords = SplitKeywords(row.KeywordsVi),
                PublishedAt = new DateTimeOffset(DateTime.SpecifyKind(row.ConfirmedAt, DateTimeKind.Utc))
                // No document binding: metadata publication never expands file permissions.
            });
        }
        return publications;
    }

    private static string BuildArchivedSlug(Guid submissionId)
        => "khoa-luan-" + Convert.ToHexStringLower(SHA256.HashData(submissionId.ToByteArray()));

    private static string[] SplitKeywords(string? keywordsVi)
        => (keywordsVi ?? "").Split([',', ';', '\r', '\n'],
                StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray();
}
