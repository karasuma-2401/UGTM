using System.Net;
using System.Text.Json;
using System.Security.Cryptography;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Microsoft.EntityFrameworkCore;
using UGTM.Modules.ThesisManagement.Application.Library;
using UGTM.Modules.ThesisManagement.Contracts.FinalSubmissions;
using UGTM.Modules.ThesisManagement.Infrastructure.Library;
using UGTM.Modules.ThesisManagement.Domain.Entities;
using UGTM.Modules.ThesisManagement.Infrastructure.Persistence;
using UGTM.Modules.TopicCatalog.Application.Topics;
using UGTM.Modules.TopicCatalog.Application.Topics.GetAllTopics;
using UGTM.Modules.TopicCatalog.Application.Topics.GetMyTopics;
using UGTM.Modules.TopicCatalog.Domain.Entities;
using UGTM.Modules.TopicCatalog.Domain.Enums;
using UGTM.Modules.TopicCatalog.Infrastructure.Persistence;

namespace UGTM.Modules.ThesisManagement.Tests.Integration;

public sealed partial class FinalReportWorkflowIntegrationTests
{
    [Fact]
    public async Task Library_database_normalization_matches_existing_unicode_search()
    {
        await using var db = Db<ThesisManagementDbContext>();
        foreach (var text in new[] { "ĐỀ TÀI Nguyễn Văn An", "a\u0301", "Αθήνα", "مَرْحَبًا", "한글", "O'Reilly_%" })
        {
            var folded = await db.Database.SqlQuery<string>($"SELECT thesis.library_fold({text}) AS \"Value\"")
                .ToArrayAsync();
            Assert.Equal(ThesisLibrarySearch.Fold(text), Assert.Single(folded));
        }
    }

    [Fact]
    public async Task Topic_occupancy_projection_filters_and_pages_on_PostgreSql()
    {
        await using (var db = Db<TopicCatalogDbContext>())
        {
            for (var index = 0; index < 8; index++)
            {
                db.Topics.Add(new Topic
                {
                    Id = Guid.NewGuid(),
                    BatchId = _batchId,
                    AdvisorId = _advisorId,
                    TitleVi = $"Available {index}",
                    StudentNumber = 2,
                    Status = TopicStatus.Published,
                    CreatedAt = SeedTime.AddMinutes(index + 1)
                });
            }
            await db.SaveChangesAsync();
        }
        using var scope = _app.Services.CreateScope();
        var reader = scope.ServiceProvider.GetRequiredService<ITopicQueryReader>();
        var available = await reader.GetAllTopicsAsync(new GetAllTopicsQuery(
            BatchId: _batchId, Availability: "available", SortBy: "availableSlots", PageNumber: 2, PageSize: 2));
        Assert.Equal(8, available.TotalCount);
        Assert.Equal(2, available.Items.Count);
        Assert.All(available.Items, item => Assert.Equal(2, item.AvailableSlots));

        var full = await reader.GetAllTopicsAsync(new GetAllTopicsQuery(BatchId: _batchId, Availability: "full"));
        Assert.Equal(_topicId, Assert.Single(full.Items).Id);
        var tracked = await reader.GetMyTopicsAsync(new GetMyTopicsQuery(
            BatchId: _batchId, RegistrationStatus: "Full"), _advisorId, false);
        Assert.Equal(_topicId, Assert.Single(tracked.Items).Id);
    }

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
        var submissionId = confirmed.GetProperty("submissionId").GetGuid();
        Assert.Equal("khoa-luan-" + Convert.ToHexStringLower(SHA256.HashData(submissionId.ToByteArray())), slug);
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

    [Fact]
    public async Task Library_db_pushed_search_and_slug_lookup_preserve_facets_sorting_pagination_and_draft_filtering()
    {
        await using (var db = Db<ThesisManagementDbContext>())
        {
            db.ImportedThesisPublications.AddRange(
                new ImportedThesisPublication
                {
                    Id = Guid.NewGuid(),
                    Slug = "alpha-2025",
                    SourceCorpusId = "hist",
                    SourceKey = "k-alpha",
                    SourceVersion = 1,
                    SourceFileSha256 = new string('1', 64),
                    Title = "Alpha Hệ thống",
                    Abstract = "Phân tích dữ liệu lớn",
                    Authors = ["Lê Thị Mai"],
                    Advisor = "TS. Nguyễn Nam",
                    Department = "Hệ thống Thông tin",
                    AcademicYear = "2024-2025",
                    Semester = "Học kỳ 1",
                    PublishedAt = _clock.UtcNow.AddDays(-5)
                },
                new ImportedThesisPublication
                {
                    Id = Guid.NewGuid(),
                    Slug = "zeta-2026",
                    SourceCorpusId = "hist",
                    SourceKey = "k-zeta",
                    SourceVersion = 1,
                    SourceFileSha256 = new string('2', 64),
                    Title = "Zeta Thị giác",
                    Abstract = "Nhận dạng ảnh y tế",
                    Authors = ["Trần Văn Bình"],
                    Advisor = "PGS. Hoàng Long",
                    Department = "Khoa học Máy tính",
                    AcademicYear = "2025-2026",
                    Semester = "Học kỳ 2",
                    PublishedAt = _clock.UtcNow.AddDays(-1)
                },
                new ImportedThesisPublication
                {
                    Id = Guid.NewGuid(),
                    Slug = "beta-draft",
                    SourceCorpusId = "hist",
                    SourceKey = "k-draft",
                    SourceVersion = 1,
                    SourceFileSha256 = new string('3', 64),
                    Title = "Beta Nháp",
                    Authors = ["Ẩn danh"],
                    Department = "Kỹ thuật Phần mềm",
                    AcademicYear = "2025-2026",
                    Semester = "Học kỳ 2",
                    PublishedAt = null
                },
                new ImportedThesisPublication
                {
                    Id = Guid.NewGuid(),
                    Slug = "gamma-future",
                    SourceCorpusId = "hist",
                    SourceKey = "k-future",
                    SourceVersion = 1,
                    SourceFileSha256 = new string('4', 64),
                    Title = "Gamma Tương lai",
                    Authors = ["Hẹn lịch"],
                    PublishedAt = _clock.UtcNow.AddDays(3)
                });
            await db.SaveChangesAsync();
        }

        // Fast SQL pagination path (no configured/archived rows, no q)
        var newestPage1 = await LibraryAsync("?sort=newest&page=1&pageSize=1");
        Assert.Equal(2, newestPage1.GetProperty("totalCount").GetInt32());
        Assert.Equal("zeta-2026", Assert.Single(newestPage1.GetProperty("items").EnumerateArray()).GetProperty("slug").GetString());

        var titlePage1 = await LibraryAsync("?sort=title&page=1&pageSize=1");
        Assert.Equal("alpha-2025", Assert.Single(titlePage1.GetProperty("items").EnumerateArray()).GetProperty("slug").GetString());

        var titlePage2 = await LibraryAsync("?sort=title&page=2&pageSize=1");
        Assert.Equal("zeta-2026", Assert.Single(titlePage2.GetProperty("items").EnumerateArray()).GetProperty("slug").GetString());

        var yearFiltered = await LibraryAsync("?year=2024-2025&department=H%E1%BB%87%20th%E1%BB%91ng%20Th%C3%B4ng%20tin");
        Assert.Equal(1, yearFiltered.GetProperty("totalCount").GetInt32());
        Assert.Equal("alpha-2025", Assert.Single(yearFiltered.GetProperty("items").EnumerateArray()).GetProperty("slug").GetString());
        // Facets include all published entries, excluding drafts/future ones
        Assert.Equal(2, yearFiltered.GetProperty("years").GetArrayLength());
        Assert.Equal(2, yearFiltered.GetProperty("departments").GetArrayLength());

        // Diacritic-insensitive search pushed cleanly after DB facet narrowing
        var searchPage = await LibraryAsync("?q=phan%20tich%20du%20lieu&year=2024-2025");
        Assert.Equal(1, searchPage.GetProperty("totalCount").GetInt32());
        Assert.Equal("alpha-2025", Assert.Single(searchPage.GetProperty("items").EnumerateArray()).GetProperty("slug").GetString());

        // Direct GetBySlugAsync checks
        using var scope = _app.Services.CreateScope();
        var catalog = scope.ServiceProvider.GetRequiredService<IThesisLibraryCatalog>();
        Assert.NotNull(await catalog.GetBySlugAsync("alpha-2025", _clock.UtcNow, CancellationToken.None));
        Assert.Null(await catalog.GetBySlugAsync("beta-draft", _clock.UtcNow, CancellationToken.None));
        Assert.Null(await catalog.GetBySlugAsync("gamma-future", _clock.UtcNow, CancellationToken.None));
        Assert.Null(await catalog.GetBySlugAsync("does-not-exist", _clock.UtcNow, CancellationToken.None));
    }
}
