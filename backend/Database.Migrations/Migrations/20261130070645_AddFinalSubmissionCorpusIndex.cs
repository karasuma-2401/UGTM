using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UGTM.Database.Migrations.Migrations
{
    /// <inheritdoc />
    public partial class AddFinalSubmissionCorpusIndex : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "final_submission_corpus_index",
                schema: "thesis",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    final_submission_id = table.Column<Guid>(type: "uuid", nullable: false),
                    package_id = table.Column<Guid>(type: "uuid", nullable: false),
                    submission_file_id = table.Column<Guid>(type: "uuid", nullable: false),
                    version_no = table.Column<int>(type: "integer", nullable: false),
                    corpus_id = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: false),
                    job_id = table.Column<Guid>(type: "uuid", nullable: true),
                    status = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false, defaultValue: "PendingSubmission"),
                    error_code = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: true),
                    error_message = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    attempt_count = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                    created_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    last_polled_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    completed_at_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    next_check_after_utc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    worker_partition = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_final_submission_corpus_index", x => x.id);
                    table.CheckConstraint("ck_final_submission_corpus_index_version_no", "version_no > 0");
                    table.ForeignKey(
                        name: "fk_final_submission_corpus_index_final_submission_id",
                        column: x => x.final_submission_id,
                        principalSchema: "thesis",
                        principalTable: "final_submission",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_final_submission_corpus_index_package_id",
                        column: x => x.package_id,
                        principalSchema: "thesis",
                        principalTable: "final_submission_package",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_final_submission_corpus_index_submission_file_id",
                        column: x => x.submission_file_id,
                        principalSchema: "thesis",
                        principalTable: "submission_file",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_final_submission_corpus_index_job_id",
                schema: "thesis",
                table: "final_submission_corpus_index",
                column: "job_id");

            migrationBuilder.CreateIndex(
                name: "ix_final_submission_corpus_index_package_id",
                schema: "thesis",
                table: "final_submission_corpus_index",
                column: "package_id");

            migrationBuilder.CreateIndex(
                name: "ix_final_submission_corpus_index_status",
                schema: "thesis",
                table: "final_submission_corpus_index",
                column: "status");

            migrationBuilder.CreateIndex(
                name: "ix_final_submission_corpus_index_submission_file_id",
                schema: "thesis",
                table: "final_submission_corpus_index",
                column: "submission_file_id");

            migrationBuilder.CreateIndex(
                name: "ix_final_submission_corpus_index_worker_partition",
                schema: "thesis",
                table: "final_submission_corpus_index",
                column: "worker_partition");

            migrationBuilder.CreateIndex(
                name: "ux_final_submission_corpus_index_submission_id_version_no",
                schema: "thesis",
                table: "final_submission_corpus_index",
                columns: new[] { "final_submission_id", "version_no" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "final_submission_corpus_index",
                schema: "thesis");
        }
    }
}
