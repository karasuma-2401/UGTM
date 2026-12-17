using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using UGTM.BuildingBlocks.Domain;
using UGTM.Modules.ThesisManagement.Application.Library;
using UGTM.Modules.ThesisManagement.Infrastructure.Persistence;

namespace UGTM.Modules.ThesisManagement.Infrastructure.Library;

internal sealed class DatabaseThesisLibraryCatalog(
    ThesisManagementDbContext db,
    IOptions<ThesisLibraryOptions> options,
    TimeProvider clock) : IThesisLibraryCatalog
{
    public async Task<ThesisLibraryPublication?> GetBySlugAsync(string slug, DateTimeOffset now, CancellationToken token)
    {
        if (string.IsNullOrWhiteSpace(slug)) return null;
        var configured = options.Value.Publications.SingleOrDefault(p => p.Slug == slug);
        if (configured is not null) return configured.PublishedAt <= now ? configured : null;
        return await Publications(now, lookupSlug: slug).SingleOrDefaultAsync(token);
    }

    public async Task<Result<PublicThesisPageDto>> SearchAsync(ThesisLibraryQuery query, DateTimeOffset now, CancellationToken token)
    {
        if (!ThesisLibrarySearch.IsValid(query))
            return Result.Failure<PublicThesisPageDto>(ThesisLibrarySearch.InvalidQuery);

        var publications = Publications(now);
        var facets = await publications
            .Select(p => new { p.AcademicYear, p.Semester, p.Department })
            .Distinct().ToListAsync(token);
        var filtered = Publications(now, query);

        var count = await filtered.CountAsync(token);
        var ordered = query.Sort == "title"
            ? filtered.OrderBy(p => p.Title).ThenBy(p => p.Slug)
            : filtered.OrderByDescending(p => p.PublishedAt).ThenBy(p => p.Slug);
        var offset = ((long)query.Page - 1) * query.PageSize;
        var rows = offset >= count ? [] : await ordered.Skip((int)offset).Take(query.PageSize).ToListAsync(token);

        return Result.Success(new PublicThesisPageDto(
            rows.Select(p => p.ToPublic()).ToArray(), count, query.Page, query.PageSize,
            facets.Select(f => f.AcademicYear).Where(y => !string.IsNullOrWhiteSpace(y)).Distinct().OrderDescending(StringComparer.Ordinal).ToArray(),
            facets.Select(f => f.Semester).Where(s => !string.IsNullOrWhiteSpace(s)).Distinct().Order(StringComparer.Ordinal).ToArray(),
            facets.Select(f => f.Department).Where(d => !string.IsNullOrWhiteSpace(d)).Distinct()
                .Order(StringComparer.Create(System.Globalization.CultureInfo.GetCultureInfo("vi-VN"), false)).ToArray()));
    }

    public async Task<IReadOnlyList<ThesisLibraryPublication>> GetPublicationsAsync(CancellationToken token)
        => await Publications(clock.GetUtcNow()).ToListAsync(token);

    private IQueryable<ThesisLibraryPublication> Publications(
        DateTimeOffset now, ThesisLibraryQuery? query = null, string lookupSlug = "")
    {
        // Configuration entries reserve their slugs even before their publication date.
        var configured = options.Value.Publications;
        var reservedSlugs = configured.Select(p => p.Slug).ToArray();
        var boundSubmissions = configured.Where(p => p.PublishedAt <= now && p.SubmissionId.HasValue)
            .Select(p => p.SubmissionId!.Value).ToArray();
        var configJson = JsonSerializer.Serialize(configured.Where(p => p.PublishedAt <= now
            && (lookupSlug.Length == 0 || p.Slug == lookupSlug)));
        var year = query?.Year ?? "";
        var semester = query?.Semester ?? "";
        var department = query?.Department ?? "";
        var terms = ThesisLibrarySearch.Fold(query?.Q ?? "")
            .Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

        return db.Database.SqlQuery<ThesisLibraryPublication>($"""
            WITH candidates AS (
                SELECT slug AS "Slug", title AS "Title", abstract AS "Abstract", authors AS "Authors",
                    advisor AS "Advisor", department AS "Department", academic_year AS "AcademicYear",
                    semester AS "Semester", keywords AS "Keywords", published_at AS "PublishedAt",
                    NULL::uuid AS "SubmissionId", NULL::integer AS "PackageVersion",
                    NULL::text AS "ManifestSha256",
                    document_object_key AS "DocumentObjectKey", document_file_name AS "DocumentFileName",
                    document_file_size AS "DocumentFileSize", document_page_count AS "DocumentPageCount",
                    source_order
                FROM thesis.library_publication
                WHERE published_at <= {now} AND NOT (slug = ANY ({reservedSlugs}))
                    AND (archive_id IS NULL OR NOT (archive_id = ANY ({boundSubmissions})))
                    AND ({lookupSlug} = '' OR slug = {lookupSlug})
                UNION ALL
                SELECT c.*, -1 FROM jsonb_to_recordset({configJson}::jsonb) AS c(
                    "Slug" text, "Title" text, "Abstract" text, "Authors" text[], "Advisor" text,
                    "Department" text, "AcademicYear" text, "Semester" text, "Keywords" text[],
                    "PublishedAt" timestamptz, "SubmissionId" uuid, "PackageVersion" integer, "ManifestSha256" text,
                    "DocumentObjectKey" text, "DocumentFileName" text, "DocumentFileSize" bigint, "DocumentPageCount" integer)
            )
            , publications AS (SELECT DISTINCT ON ("Slug") * FROM candidates ORDER BY "Slug", source_order)
            SELECT "Slug" COLLATE "C" AS slug, "Title" COLLATE thesis.library_vi AS title, "Abstract" AS abstract, "Authors" AS authors,
                "Advisor" AS advisor, "Department" AS department, "AcademicYear" AS academic_year,
                "Semester" AS semester, "Keywords" AS keywords, "PublishedAt" AS published_at,
                "SubmissionId" AS submission_id, "PackageVersion" AS package_version, "ManifestSha256" AS manifest_sha256,
                "DocumentObjectKey" AS document_object_key, "DocumentFileName" AS document_file_name,
                "DocumentFileSize" AS document_file_size, "DocumentPageCount" AS document_page_count
            FROM publications
            WHERE ({year} = '' OR "AcademicYear" = {year})
                AND ({semester} = '' OR "Semester" = {semester})
                AND ({department} = '' OR "Department" = {department})
                AND NOT EXISTS (SELECT 1 FROM unnest({terms}) term
                    WHERE strpos(thesis.library_fold("Title" || ' ' || "Abstract" || ' ' || array_to_string("Authors", ' ')
                        || ' ' || "Advisor" || ' ' || array_to_string("Keywords", ' ')), term) = 0)
            """);
    }
}
