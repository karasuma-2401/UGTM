namespace UGTM.Modules.ThesisManagement.Infrastructure.Persistence.Configurations;

public sealed class ImportedThesisPublicationConfiguration : IEntityTypeConfiguration<ImportedThesisPublication>
{
    public void Configure(EntityTypeBuilder<ImportedThesisPublication> builder)
    {
        builder.ToTable("imported_thesis_publication", "thesis", table =>
        {
            table.HasCheckConstraint("ck_imported_thesis_publication_source_version", "source_version > 0");
            table.HasCheckConstraint("ck_imported_thesis_publication_sha256", "source_file_sha256 ~ '^[a-f0-9]{64}$'");
            table.HasCheckConstraint("ck_imported_thesis_publication_title", "length(btrim(title)) > 0");
            table.HasCheckConstraint(
                "ck_imported_thesis_publication_document_pair",
                "(document_object_key IS NULL AND document_file_name IS NULL) OR (length(btrim(document_object_key)) > 0 AND length(btrim(document_file_name)) > 0)");
            table.HasCheckConstraint(
                "ck_imported_thesis_publication_document_key",
                "document_object_key IS NULL OR document_object_key ~ '^library/legacy/[A-Za-z0-9._/-]+$'");
            table.HasCheckConstraint(
                "ck_imported_thesis_publication_document_size",
                "document_file_size IS NULL OR document_file_size > 0");
            table.HasCheckConstraint(
                "ck_imported_thesis_publication_document_pages",
                "document_page_count IS NULL OR document_page_count > 0");
        });
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Slug).HasMaxLength(100).IsRequired();
        builder.Property(p => p.SourceCorpusId).HasMaxLength(128).IsRequired();
        builder.Property(p => p.SourceKey).HasMaxLength(128).IsRequired();
        builder.Property(p => p.SourceFileSha256).HasMaxLength(64).IsRequired();
        builder.Property(p => p.Title).HasMaxLength(500).IsRequired();
        builder.Property(p => p.Abstract).HasMaxLength(10000).IsRequired();
        builder.Property(p => p.Authors).HasColumnType("text[]").IsRequired();
        builder.Property(p => p.Advisor).HasMaxLength(200).IsRequired();
        builder.Property(p => p.Department).HasMaxLength(100).IsRequired();
        builder.Property(p => p.AcademicYear).HasMaxLength(20).IsRequired();
        builder.Property(p => p.Semester).HasMaxLength(100).IsRequired();
        builder.Property(p => p.Keywords).HasColumnType("text[]").IsRequired();
        builder.Property(p => p.DocumentObjectKey).HasMaxLength(500);
        builder.Property(p => p.DocumentFileName).HasMaxLength(255);
        builder.HasIndex(p => p.Slug).IsUnique();
        builder.HasIndex(p => new { p.SourceCorpusId, p.SourceKey }).IsUnique();
        builder.HasIndex(p => new { p.SourceCorpusId, p.SourceFileSha256 }).IsUnique();
    }
}
