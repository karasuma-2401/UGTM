using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace UGTM.Database.Migrations.Migrations;

[DbContext(typeof(UGTMDbContext))]
[Migration("20261215160000_AddSimilarityReviewHistory")]
public sealed class AddSimilarityReviewHistory : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
        => migrationBuilder.AddColumn<string>("review_history_json", "final_report_plagiarism_scan",
            type: "jsonb", schema: "thesis", nullable: true);

    protected override void Down(MigrationBuilder migrationBuilder)
        => migrationBuilder.DropColumn("review_history_json", "final_report_plagiarism_scan", "thesis");
}
