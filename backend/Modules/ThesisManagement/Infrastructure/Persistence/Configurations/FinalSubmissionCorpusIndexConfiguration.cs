using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using UGTM.Modules.ThesisManagement.Domain.Entities;
using UGTM.Modules.ThesisManagement.Domain.Enums;

namespace UGTM.Modules.ThesisManagement.Infrastructure.Persistence.Configurations;

public sealed class FinalSubmissionCorpusIndexConfiguration : IEntityTypeConfiguration<FinalSubmissionCorpusIndex>
{
    public void Configure(EntityTypeBuilder<FinalSubmissionCorpusIndex> builder)
    {
        builder.ToTable("final_submission_corpus_index", "thesis", table =>
        {
            table.HasCheckConstraint(
                "ck_final_submission_corpus_index_version_no",
                "version_no > 0");
        });

        builder.HasKey(x => x.Id);

        builder.HasIndex(x => new { x.FinalSubmissionId, x.VersionNo })
            .HasDatabaseName("ux_final_submission_corpus_index_submission_id_version_no")
            .IsUnique();

        builder.HasIndex(x => x.Status)
            .HasDatabaseName("ix_final_submission_corpus_index_status");

        builder.HasIndex(x => x.JobId)
            .HasDatabaseName("ix_final_submission_corpus_index_job_id");

        builder.HasIndex(x => x.WorkerPartition)
            .HasDatabaseName("ix_final_submission_corpus_index_worker_partition");

        builder.Property(x => x.FinalSubmissionId)
            .IsRequired();

        builder.Property(x => x.PackageId)
            .IsRequired();

        builder.Property(x => x.SubmissionFileId)
            .IsRequired();

        builder.Property(x => x.VersionNo)
            .IsRequired();

        builder.Property(x => x.CorpusId)
            .HasMaxLength(128)
            .IsRequired();

        builder.Property(x => x.JobId)
            .IsRequired(false);

        builder.Property(x => x.Status)
            .HasDefaultValue(PlagiarismScanStatus.PendingSubmission)
            .HasSentinel(PlagiarismScanStatus.PendingSubmission)
            .IsRequired();

        builder.Property(x => x.ErrorCode)
            .HasMaxLength(128)
            .IsRequired(false);

        builder.Property(x => x.ErrorMessage)
            .HasMaxLength(2000)
            .IsRequired(false);

        builder.Property(x => x.AttemptCount)
            .HasDefaultValue(0)
            .HasSentinel(0)
            .IsRequired();

        builder.Property(x => x.CreatedAtUtc)
            .IsRequired();

        builder.Property(x => x.LastPolledAtUtc)
            .IsRequired(false);

        builder.Property(x => x.CompletedAtUtc)
            .IsRequired(false);

        builder.Property(x => x.NextCheckAfterUtc)
            .IsRequired(false);

        builder.Property(x => x.WorkerPartition)
            .HasMaxLength(100)
            .IsRequired(false);

        builder.Property(x => x.Version)
            .IsRowVersion();

        builder.HasOne(x => x.FinalSubmission)
            .WithMany()
            .HasForeignKey(x => x.FinalSubmissionId)
            .HasConstraintName("fk_final_submission_corpus_index_final_submission_id")
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.Package)
            .WithMany()
            .HasForeignKey(x => x.PackageId)
            .HasConstraintName("fk_final_submission_corpus_index_package_id")
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.SubmissionFile)
            .WithMany()
            .HasForeignKey(x => x.SubmissionFileId)
            .HasConstraintName("fk_final_submission_corpus_index_submission_file_id")
            .OnDelete(DeleteBehavior.Restrict);
    }
}
