using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using System.Globalization;
using System.Text;

namespace UGTM.Database.Migrations.Migrations;

[DbContext(typeof(UGTMDbContext))]
[Migration("20261208020000_AddLibraryAndTopicReadProjections")]
public sealed class AddLibraryAndTopicReadProjections : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // Use the same Unicode category as ThesisLibrarySearch.Fold for existing
        // non-Vietnamese titles as well as Vietnamese decomposed accents.
        var marks = new StringBuilder();
        var sourceLetters = new StringBuilder();
        var foldedLetters = new StringBuilder();
        for (var codePoint = 1; codePoint <= char.MaxValue; codePoint++)
        {
            var character = (char)codePoint;
            if (CharUnicodeInfo.GetUnicodeCategory(character) == UnicodeCategory.NonSpacingMark)
                marks.Append(character);
            var folded = character is 'đ' or 'Đ' ? 'd' : char.ToLowerInvariant(character);
            if (folded != character)
            {
                sourceLetters.Append(character);
                foldedLetters.Append(folded);
            }
        }
        // Compose cross-module public read models centrally. Runtime contexts continue
        // to own only their module's entities and query projections in their own schema.
        migrationBuilder.Sql($$"""
            CREATE COLLATION thesis.library_vi (provider = icu, locale = 'vi', deterministic = true);

            CREATE FUNCTION thesis.library_fold(value text) RETURNS text
            LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
                SELECT normalize(translate(regexp_replace(normalize(value, NFD), '[{{marks}}]', '', 'g'),
                    '{{sourceLetters}}', '{{foldedLetters}}'), NFC)
            $$;

            CREATE FUNCTION thesis.library_slug(value uuid) RETURNS text
            LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
                SELECT 'khoa-luan-' || encode(sha256(
                    substring(b FROM 4 FOR 1) || substring(b FROM 3 FOR 1) ||
                    substring(b FROM 2 FOR 1) || substring(b FROM 1 FOR 1) ||
                    substring(b FROM 6 FOR 1) || substring(b FROM 5 FOR 1) ||
                    substring(b FROM 8 FOR 1) || substring(b FROM 7 FOR 1) || substring(b FROM 9)
                ), 'hex') FROM (SELECT uuid_send(value) AS b) bytes
            $$;

            CREATE INDEX ix_final_submission_library_slug
                ON thesis.final_submission (thesis.library_slug(id)) WHERE status = 'ArchiveConfirmed';

            CREATE VIEW thesis.library_publication AS
            SELECT p.slug, p.title, p.abstract, p.authors, p.advisor, p.department,
                p.academic_year, p.semester, p.keywords, p.published_at,
                NULL::uuid AS archive_id, 0 AS source_order
            FROM thesis.imported_thesis_publication p
            WHERE p.published_at IS NOT NULL
            UNION ALL
            SELECT thesis.library_slug(s.id), t.title_vi, s.abstract_vi, a.authors,
                coalesce(advisor.full_name, ''), '', b.academic_year,
                coalesce('Học kỳ ' || b.semester::text, b.batch_name),
                ARRAY(SELECT word FROM (
                    SELECT DISTINCT ON (lower(btrim(keyword))) btrim(keyword) AS word, ordinal
                    FROM unnest(regexp_split_to_array(coalesce(s.keywords_vi, ''), E'[,;\\r\\n]'))
                        WITH ORDINALITY AS k(keyword, ordinal)
                    WHERE btrim(keyword) <> '' ORDER BY lower(btrim(keyword)), ordinal
                ) words ORDER BY ordinal),
                s.archived_confirmed_at, s.id, 1
            FROM thesis.final_submission s
            JOIN thesis.student_group g ON g.id = s.group_id
            JOIN topics.topic t ON t.id = g.topic_id
            JOIN academic.kltn_batch b ON b.id = t.batch_id
            LEFT JOIN identity."user" advisor ON advisor.id = t.advisor_id
            JOIN LATERAL (
                SELECT array_agg(u.full_name ORDER BY m.joined_at, m.student_id) AS authors
                FROM thesis.student_group_member m
                JOIN identity."user" u ON u.id = m.student_id
                WHERE m.group_id = g.id AND m.batch_id = t.batch_id
                    AND m.confirmation_status = 'Confirmed' AND btrim(u.full_name) <> ''
            ) a ON cardinality(a.authors) > 0
            WHERE s.status = 'ArchiveConfirmed' AND s.archived_confirmed_at IS NOT NULL
                AND btrim(s.abstract_vi) <> '' AND btrim(t.title_vi) <> '' AND btrim(b.academic_year) <> '';

            CREATE FUNCTION topics.topic_occupancy(at_utc timestamptz)
            RETURNS TABLE (topic_id uuid, confirmed_count int, active_pending_count int, total_member_count int)
            LANGUAGE sql STABLE PARALLEL SAFE AS $$
                SELECT t.id,
                    count(m.id) FILTER (WHERE m.confirmation_status = 'Confirmed')::int,
                    count(m.id) FILTER (WHERE m.confirmation_status = 'Pending'
                        AND (m.confirmation_expires_at_utc IS NULL OR m.confirmation_expires_at_utc > at_utc))::int,
                    count(m.id)::int
                FROM topics.topic t
                LEFT JOIN LATERAL (
                    SELECT g.id FROM thesis.student_group g
                    WHERE g.topic_id = t.id AND g.status <> 'Stopped'
                    ORDER BY g.created_at DESC, g.id DESC LIMIT 1
                ) latest ON true
                LEFT JOIN thesis.student_group_member m ON m.group_id = latest.id
                GROUP BY t.id
            $$;
            """);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("""
            DROP FUNCTION topics.topic_occupancy(timestamptz);
            DROP VIEW thesis.library_publication;
            DROP INDEX thesis.ix_final_submission_library_slug;
            DROP FUNCTION thesis.library_slug(uuid);
            DROP FUNCTION thesis.library_fold(text);
            DROP COLLATION thesis.library_vi;
            """);
    }
}
