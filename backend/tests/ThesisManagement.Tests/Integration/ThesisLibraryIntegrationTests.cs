using System.Net;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using UGTM.Modules.ThesisManagement.Application.Library;
using UGTM.Modules.ThesisManagement.Contracts.FinalSubmissions;
using UGTM.Modules.ThesisManagement.Infrastructure.Library;
using UGTM.Modules.ThesisManagement.Domain.Entities;
using UGTM.Modules.ThesisManagement.Infrastructure.Persistence;

namespace UGTM.Modules.ThesisManagement.Tests.Integration;

public sealed partial class FinalReportWorkflowIntegrationTests
{
    [Fact]
    public async Task Library_reads_imported_history_without_archival_groups_and_hides_source_bindings()
    {
        await using (var db = Db<ThesisManagementDbContext>())
        {
            db.ImportedThesisPublications.AddRange(
                new ImportedThesisPublication
                {
                    Id = Guid.NewGuid(),
                    Slug = "lich-su-da-cong-bo",
                    SourceCorpusId = "private-corpus",
                    SourceKey = "kltn-private-key",
                    SourceVersion = 1,
                    SourceFileSha256 = new string('a', 64),
                    Title = "Nghiên cứu từ thư viện cũ",
                    Authors = ["Nguyễn Văn An"],
                    PublishedAt = _clock.UtcNow.AddDays(-1)
                },
                new ImportedThesisPublication
                {
                    Id = Guid.NewGuid(),
                    Slug = "lich-su-chua-cong-bo",
                    SourceCorpusId = "private-corpus",
                    SourceKey = "kltn-draft-key",
                    SourceVersion = 1,
                    SourceFileSha256 = new string('b', 64),
                    Title = "Bản chưa công bố",
                    Authors = ["Nguyễn Văn An"]
                },
                new ImportedThesisPublication
                {
                    Id = Guid.NewGuid(),
                    Slug = "lich-su-tuong-lai",
                    SourceCorpusId = "private-corpus",
                    SourceKey = "kltn-future-key",
                    SourceVersion = 1,
                    SourceFileSha256 = new string('c', 64),
                    Title = "Bản hẹn công bố",
                    Authors = ["Nguyễn Văn An"],
                    PublishedAt = _clock.UtcNow.AddDays(1)
                });
            await db.SaveChangesAsync();
        }
        var page = await LibraryAsync("?q=nguyen%20van%20an");
        Assert.Equal(1, page.GetProperty("totalCount").GetInt32());
        var item = Assert.Single(page.GetProperty("items").EnumerateArray());
        Assert.Equal("Nghiên cứu từ thư viện cũ", item.GetProperty("title").GetString());
        Assert.Equal("", item.GetProperty("academicYear").GetString());
        Assert.Empty(page.GetProperty("years").EnumerateArray());
        Assert.Empty(page.GetProperty("semesters").EnumerateArray());
        Assert.False(item.GetProperty("hasDocument").GetBoolean());
        foreach (var value in new[] { "private-corpus", "kltn-private-key", new string('a', 64), "sourceKey", "sourceVersion" })
            Assert.DoesNotContain(value, page.GetRawText(), StringComparison.OrdinalIgnoreCase);
        using var detail = await _client.GetAsync("/api/library/theses/lich-su-da-cong-bo");
        Assert.Equal(item.GetRawText(), (await ArchivalDataAsync(detail)).GetRawText());
        using var draft = await _client.GetAsync("/api/library/theses/lich-su-chua-cong-bo");
        Assert.Equal(HttpStatusCode.NotFound, draft.StatusCode);
        using var reader = await SendAsync(HttpMethod.Get, "/api/library/theses/lich-su-da-cong-bo/document", _studentId, "Student");
        Assert.Equal(HttpStatusCode.NotFound, reader.StatusCode);
    }

    private async Task<JsonElement> LibraryAsync(string query = "")
    {
        using var response = await _client.GetAsync("/api/library/theses" + query);
        return await ArchivalDataAsync(response);
    }

    [Fact]
    public async Task Library_reads_confirmed_metadata_without_ai_indexing_or_expanding_document_permissions()
    {
        var submitted = await StartArchivalReviewAsync();
        Assert.Equal(0, (await LibraryAsync()).GetProperty("totalCount").GetInt32());
        using var advisorResponse = await ConfirmArchivalAsync(submitted);
        var advisor = await ArchivalDataAsync(advisorResponse);
        Assert.Equal(0, (await LibraryAsync()).GetProperty("totalCount").GetInt32());
        using var facultyResponse = await ConfirmArchivalAsync(advisor, "FacultyConfirm", _adminId, "Admin");
        var confirmed = await ArchivalDataAsync(facultyResponse);

        // No AI worker is running in this host: publication depends solely on archive approval.
        var page = await LibraryAsync("?q=tom%20tat&year=2026-2027&semester=H%E1%BB%8Dc%20k%E1%BB%B3%201&pageSize=4");
        Assert.Equal(1, page.GetProperty("totalCount").GetInt32());
        var item = Assert.Single(page.GetProperty("items").EnumerateArray());
        Assert.Equal("Final report workflow", item.GetProperty("title").GetString());
        Assert.Equal("Tóm tắt", item.GetProperty("abstract").GetString());
        Assert.Equal(new[] { "Workflow 0", "Workflow 1" },
            item.GetProperty("authors").EnumerateArray().Select(a => a.GetString()).Order());
        Assert.Equal("Workflow 2", item.GetProperty("advisor").GetString());
        Assert.Equal("2026-2027", Assert.Single(page.GetProperty("years").EnumerateArray()).GetString());
        Assert.Empty(page.GetProperty("departments").EnumerateArray());
        Assert.False(item.GetProperty("hasDocument").GetBoolean());
        var slug = item.GetProperty("slug").GetString()!;
        using var detailResponse = await _client.GetAsync($"/api/library/theses/{slug}");
        var detail = await ArchivalDataAsync(detailResponse);
        Assert.Equal(item.GetRawText(), detail.GetRawText());
        foreach (var privateValue in new[]
        {
            confirmed.GetProperty("submissionId").GetGuid().ToString("N"), _groupId.ToString("N"),
            "submissionId", "manifest", "objectKey", "downloadUrl", "@test.example", "WF000", "facultyFeedback"
        }) Assert.DoesNotContain(privateValue, page.GetRawText(), StringComparison.OrdinalIgnoreCase);
        Assert.Equal(0, (await LibraryAsync("?year=2025-2026")).GetProperty("totalCount").GetInt32());
        Assert.Empty((await LibraryAsync("?page=2&pageSize=1")).GetProperty("items").EnumerateArray());

        using var anonymous = await _client.GetAsync($"/api/library/theses/{slug}/document");
        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
        using var activeReader = await SendAsync(HttpMethod.Get, $"/api/library/theses/{slug}/document", _studentId, "Student");
        Assert.Equal(HttpStatusCode.NotFound, activeReader.StatusCode);
        // The existing owner download route remains available to the student.
        using var owner = await SendAsync(HttpMethod.Get,
            $"{ArchivalRoute}/{confirmed.GetProperty("submissionId").GetGuid()}/packages/1/files/ThesisPdf/download",
            _studentId, "Student");
        Assert.Equal(HttpStatusCode.OK, owner.StatusCode);
    }

    [Fact]
    public async Task Library_preserves_editorial_links_and_explicit_pdf_grants_without_duplicate_archives()
    {
        await SealArchivalAsync();
        using var scope = _app.Services.CreateScope();
        var proof = await scope.ServiceProvider.GetRequiredService<IFinalSubmissionArchiveProofContract>()
            .GetArchiveProofAsync(_groupId);
        var options = scope.ServiceProvider.GetRequiredService<IOptions<ThesisLibraryOptions>>().Value;
        options.Publications = [new ThesisLibraryPublication
        {
            Slug = "da-duoc-cong-bo", Title = "Thông tin biên tập", Abstract = "Tóm tắt đã duyệt",
            Authors = ["Tác giả đã duyệt"], Advisor = "GVHD đã duyệt", Department = "Khoa học Máy tính",
            AcademicYear = "2026-2027", Semester = "Học kỳ 1", PublishedAt = _clock.UtcNow.AddMinutes(-1),
            SubmissionId = proof.SubmissionId, PackageVersion = proof.PackageVersionNo, ManifestSha256 = proof.ManifestSha256
        }];
        var page = await LibraryAsync();
        Assert.Equal(1, page.GetProperty("totalCount").GetInt32());
        var item = Assert.Single(page.GetProperty("items").EnumerateArray());
        Assert.Equal("da-duoc-cong-bo", item.GetProperty("slug").GetString());
        Assert.True(item.GetProperty("hasDocument").GetBoolean());
        using var document = await SendAsync(HttpMethod.Get, "/api/library/theses/da-duoc-cong-bo/document", _studentId, "Student");
        var data = await ArchivalDataAsync(document);
        Assert.NotEmpty(data.GetProperty("downloadUrl").GetString()!);
    }
}
