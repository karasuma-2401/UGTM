using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace UGTM.Database.Migrations.Migrations;

[DbContext(typeof(UGTMDbContext))]
[Migration("20261218000000_AddImportedThesisDocumentMetadata")]
public sealed class AddImportedThesisDocumentMetadata : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "document_object_key",
            schema: "thesis",
            table: "imported_thesis_publication",
            type: "character varying(500)",
            maxLength: 500,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "document_file_name",
            schema: "thesis",
            table: "imported_thesis_publication",
            type: "character varying(255)",
            maxLength: 255,
            nullable: true);

        migrationBuilder.AddColumn<long>(
            name: "document_file_size",
            schema: "thesis",
            table: "imported_thesis_publication",
            type: "bigint",
            nullable: true);

        migrationBuilder.AddColumn<int>(
            name: "document_page_count",
            schema: "thesis",
            table: "imported_thesis_publication",
            type: "integer",
            nullable: true);

        migrationBuilder.AddCheckConstraint(
            name: "ck_imported_thesis_publication_document_pair",
            schema: "thesis",
            table: "imported_thesis_publication",
            sql: "(document_object_key IS NULL AND document_file_name IS NULL) OR (length(btrim(document_object_key)) > 0 AND length(btrim(document_file_name)) > 0)");

        migrationBuilder.AddCheckConstraint(
            name: "ck_imported_thesis_publication_document_key",
            schema: "thesis",
            table: "imported_thesis_publication",
            sql: "document_object_key IS NULL OR document_object_key ~ '^library/legacy/[A-Za-z0-9._/-]+$'");

        migrationBuilder.AddCheckConstraint(
            name: "ck_imported_thesis_publication_document_size",
            schema: "thesis",
            table: "imported_thesis_publication",
            sql: "document_file_size IS NULL OR document_file_size > 0");

        migrationBuilder.AddCheckConstraint(
            name: "ck_imported_thesis_publication_document_pages",
            schema: "thesis",
            table: "imported_thesis_publication",
            sql: "document_page_count IS NULL OR document_page_count > 0");

        migrationBuilder.Sql("""
            CREATE OR REPLACE VIEW thesis.library_publication AS
            SELECT p.slug, p.title, p.abstract, p.authors, p.advisor, p.department,
                p.academic_year, p.semester, p.keywords, p.published_at,
                NULL::uuid AS archive_id, 0 AS source_order,
                p.document_object_key, p.document_file_name, p.document_file_size, p.document_page_count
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
                s.archived_confirmed_at, s.id, 1,
                NULL::character varying(500), NULL::character varying(255), NULL::bigint, NULL::integer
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
            """);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("""
            DROP VIEW thesis.library_publication;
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
            """);

        migrationBuilder.DropCheckConstraint(
            name: "ck_imported_thesis_publication_document_pages",
            schema: "thesis",
            table: "imported_thesis_publication");

        migrationBuilder.DropCheckConstraint(
            name: "ck_imported_thesis_publication_document_size",
            schema: "thesis",
            table: "imported_thesis_publication");

        migrationBuilder.DropCheckConstraint(
            name: "ck_imported_thesis_publication_document_key",
            schema: "thesis",
            table: "imported_thesis_publication");

        migrationBuilder.DropCheckConstraint(
            name: "ck_imported_thesis_publication_document_pair",
            schema: "thesis",
            table: "imported_thesis_publication");

        migrationBuilder.DropColumn(
            name: "document_page_count",
            schema: "thesis",
            table: "imported_thesis_publication");

        migrationBuilder.DropColumn(
            name: "document_file_size",
            schema: "thesis",
            table: "imported_thesis_publication");

        migrationBuilder.DropColumn(
            name: "document_file_name",
            schema: "thesis",
            table: "imported_thesis_publication");

        migrationBuilder.DropColumn(
            name: "document_object_key",
            schema: "thesis",
            table: "imported_thesis_publication");
    }
}
