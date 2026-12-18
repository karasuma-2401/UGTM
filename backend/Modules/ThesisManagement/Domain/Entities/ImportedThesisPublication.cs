namespace UGTM.Modules.ThesisManagement.Domain.Entities;

// Historical library metadata imported independently of the archival workflow and AI vectors.
public sealed class ImportedThesisPublication
{
    public Guid Id { get; set; }
    public string Slug { get; set; } = "";
    public string SourceCorpusId { get; set; } = "";
    public string SourceKey { get; set; } = "";
    public int SourceVersion { get; set; }
    public string SourceFileSha256 { get; set; } = "";
    public string Title { get; set; } = "";
    public string Abstract { get; set; } = "";
    public string[] Authors { get; set; } = [];
    public string Advisor { get; set; } = "";
    public string Department { get; set; } = "";
    public string AcademicYear { get; set; } = "";
    public string Semester { get; set; } = "";
    public string[] Keywords { get; set; } = [];
    public DateTimeOffset? PublishedAt { get; set; }
    public string? DocumentObjectKey { get; set; }
    public string? DocumentFileName { get; set; }
    public long? DocumentFileSize { get; set; }
    public int? DocumentPageCount { get; set; }
}
