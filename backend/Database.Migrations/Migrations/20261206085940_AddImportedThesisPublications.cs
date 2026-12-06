using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UGTM.Database.Migrations.Migrations
{
    /// <inheritdoc />
    public partial class AddImportedThesisPublications : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "imported_thesis_publication",
                schema: "thesis",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    slug = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    source_corpus_id = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: false),
                    source_key = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: false),
                    source_version = table.Column<int>(type: "integer", nullable: false),
                    source_file_sha256 = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    title = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    @abstract = table.Column<string>(name: "abstract", type: "character varying(10000)", maxLength: 10000, nullable: false),
                    authors = table.Column<string[]>(type: "text[]", nullable: false),
                    advisor = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    department = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    academic_year = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    semester = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    keywords = table.Column<string[]>(type: "text[]", nullable: false),
                    published_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_imported_thesis_publication", x => x.id);
                    table.CheckConstraint("ck_imported_thesis_publication_sha256", "source_file_sha256 ~ '^[a-f0-9]{64}$'");
                    table.CheckConstraint("ck_imported_thesis_publication_source_version", "source_version > 0");
                    table.CheckConstraint("ck_imported_thesis_publication_title", "length(btrim(title)) > 0");
                });

            migrationBuilder.CreateIndex(
                name: "ix_imported_thesis_publication_slug",
                schema: "thesis",
                table: "imported_thesis_publication",
                column: "slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_imported_thesis_publication_source_corpus_id_source_file_sh",
                schema: "thesis",
                table: "imported_thesis_publication",
                columns: new[] { "source_corpus_id", "source_file_sha256" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_imported_thesis_publication_source_corpus_id_source_key",
                schema: "thesis",
                table: "imported_thesis_publication",
                columns: new[] { "source_corpus_id", "source_key" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "imported_thesis_publication",
                schema: "thesis");
        }
    }
}
