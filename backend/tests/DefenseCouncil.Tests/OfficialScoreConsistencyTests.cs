using ClosedXML.Excel;
using UGTM.Modules.AcademicPeriods.Contracts.Batches;
using UGTM.Modules.AcademicPeriods.Contracts.FinalSubmissions;
using UGTM.Modules.AcademicPeriods.Contracts.ScoreSummaries;
using UGTM.Modules.DefenseCouncil.Application.AcademicResults.Common;
using UGTM.Modules.DefenseCouncil.Application.AcademicResults.GetAcademicResults;
using UGTM.Modules.DefenseCouncil.Application.ScoreSummaries;
using UGTM.Modules.DefenseCouncil.Domain.Entities;
using UGTM.Modules.DefenseCouncil.Domain.Enums;
using UGTM.Modules.DefenseCouncil.Domain.Grading;
using UGTM.Modules.DefenseCouncil.Domain.Repositories;
using UGTM.Modules.DefenseCouncil.Infrastructure.Exporting;
using UGTM.Modules.Identity.Contracts.Authorization;
using UGTM.Modules.Identity.Contracts.FinalSubmissions;
using UGTM.Modules.Identity.Contracts.Users;
using UGTM.Modules.ThesisManagement.Contracts.DefenseCouncils;
using UGTM.Modules.ThesisManagement.Contracts.FinalSubmissions;
using UGTM.Modules.ThesisManagement.Contracts.ReviewerAssignments;
using UGTM.Modules.ThesisManagement.Contracts.ReviewerEvaluations;
using UGTM.Modules.TopicCatalog.Contracts.DefenseCouncils;
using UGTM.Modules.TopicCatalog.Contracts.ReviewerAssignments;

namespace UGTM.Modules.DefenseCouncil.Tests;

public sealed class OfficialScoreConsistencyTests
{
    private static readonly DateTime Now = new(2026, 11, 20, 8, 0, 0, DateTimeKind.Utc);
    private const string Sha = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    [Fact]
    public async Task Excluded_council_ballot_does_not_leak_from_ScoreSummaryResolver_into_StudentScoreSummaryHandler()
    {
        var scenario = CreateScenario(
            advisorWeight: 20m,
            reviewerWeight: 20m,
            councilWeight: 60m,
            advisorStudentScore: 8.0m,
            reviewerStudentScore: 7.0m,
            chairmanStudentScore: 9.0m,
            secretaryStudentScore: 3.0m,
            ignoreSecretary: true);

        var resolved = scenario.ResolveOfficial();
        Assert.True(resolved.IsSuccess);

        var councilComp = resolved.Value.Components.Single(c => c.Source == "CouncilAverage");
        Assert.Equal(9.0m, councilComp.Score);
        Assert.Contains(scenario.ChairmanScore.Id.ToString("N"), councilComp.SourceReferences!, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain(scenario.SecretaryScore.Id.ToString("N"), councilComp.SourceReferences!, StringComparison.OrdinalIgnoreCase);

        var published = scenario.CreatePublishedHistory(resolved.Value);
        var store = new StoreFixture(scenario.Facts, published);
        var studentResult = await scenario.CallStudentSummaryAsync(store, includeFacts: true);

        Assert.True(studentResult.IsSuccess);
        Assert.Equal(resolved.Value.Final, studentResult.Value.FinalScore);
        // 0.2 * 8 + 0.2 * 7 + 0.6 * 9 = 1.6 + 1.4 + 5.4 = 8.40 (leaked 3 would produce 6.0 council -> 6.60)
        Assert.Equal(8.40m, studentResult.Value.FinalScore);
        Assert.Equal(9.0m, studentResult.Value.Components.Single(c => c.ComponentName == "Hội đồng").Score);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Legacy_revision_containing_ignored_council_ballot_reference_still_excludes_it_for_student(bool includeLiveFacts)
    {
        var scenario = CreateScenario(
            advisorWeight: 20m,
            reviewerWeight: 20m,
            councilWeight: 60m,
            advisorStudentScore: 8.0m,
            reviewerStudentScore: 7.0m,
            chairmanStudentScore: 9.0m,
            secretaryStudentScore: 3.0m,
            ignoreSecretary: true);

        var resolved = scenario.ResolveOfficial();
        Assert.True(resolved.IsSuccess);

        // Simulate legacy revision whose CouncilAverage SourceReferences included BOTH ballots (even the ignored one).
        var published = scenario.CreatePublishedHistory(
            resolved.Value,
            overrideCouncilRefs: $"{scenario.ChairmanScore.Id:N},{scenario.SecretaryScore.Id:N}");

        // Without live details, only StudentId-scoped details exist in snapshot/facts: verify snapshot fallback as well.
        var factsForStore = includeLiveFacts
            ? scenario.Facts
            : new ScoreFacts([], [], [], [], [], [], [], [],
                scenario.Facts.Details.Where(d => d.StudentId == scenario.StudentId).ToList());

        var store = new StoreFixture(includeLiveFacts ? factsForStore : null, published);

        var resolvedStudent = StudentScoreCalculationHelper.Resolve(
            published.Revisions[0],
            published.Components,
            factsForStore,
            scenario.StudentId);

        Assert.Equal(9.0m, resolvedStudent.Components.Single(c => c.Source == "CouncilAverage").Score);
        Assert.Equal(8.40m, resolvedStudent.FinalScore);

        if (includeLiveFacts)
        {
            var studentResult = await scenario.CallStudentSummaryAsync(store, includeFacts: true);
            Assert.True(studentResult.IsSuccess);
            Assert.Equal(8.40m, studentResult.Value.FinalScore);
            Assert.Equal(9.0m, studentResult.Value.Components.Single(c => c.ComponentName == "Hội đồng").Score);
        }
    }

    [Fact]
    public async Task Academic_affairs_loader_screen_and_export_match_student_score_summary_for_30_30_40_and_ignored_source()
    {
        // With 30/30/40 and scores 9 / 7 / 5 (with an ignored council ballot 3):
        // Real score = 0.3*9 + 0.3*7 + 0.4*5 = 2.7 + 2.1 + 2.0 = 6.80.
        // Old hardcoded 20/20/60 gave 0.2*9 + 0.2*7 + 0.6*5 = 6.20.
        var scenario = CreateScenario(
            advisorWeight: 30m,
            reviewerWeight: 30m,
            councilWeight: 40m,
            advisorStudentScore: 9.0m,
            reviewerStudentScore: 7.0m,
            chairmanStudentScore: 5.0m,
            secretaryStudentScore: 3.0m,
            ignoreSecretary: true);

        var resolved = scenario.ResolveOfficial();
        Assert.True(resolved.IsSuccess);
        Assert.Equal(6.80m, resolved.Value.Final);

        var published = scenario.CreatePublishedHistory(resolved.Value);
        var store = new StoreFixture(scenario.Facts, published);

        var studentSummary = await scenario.CallStudentSummaryAsync(store, includeFacts: true);
        Assert.True(studentSummary.IsSuccess);
        Assert.Equal(6.80m, studentSummary.Value.FinalScore);

        var loader = scenario.CreateWorkspaceLoader(store);
        var loadedRows = await loader.LoadAllAsync(scenario.BatchId, "Final", ct: CancellationToken.None);
        var row = Assert.Single(loadedRows);

        var studentDetail = Assert.Single(row.Detail.Students);
        var exportRow = Assert.Single(row.ExportRows);

        Assert.Equal(6.80m, studentDetail.FinalScore);
        Assert.Equal(studentSummary.Value.FinalScore, studentDetail.FinalScore);
        Assert.Equal("6.80", exportRow.FinalScoreText);
        Assert.DoesNotContain("20% GVHD + 20% GVPB + 60% Hội đồng", row.Detail.FormulaSnapshot, StringComparison.OrdinalIgnoreCase);
        Assert.Equal(resolved.Value.Formula, row.Detail.FormulaSnapshot);

        var exportFile = await new AcademicResultsExportFileGenerator().GenerateAsync(
            row.ExportRows,
            "xlsx",
            "Final");
        using var ms = new MemoryStream(exportFile.FileBytes);
        using var wb = new XLWorkbook(ms);
        var ws = wb.Worksheets.First();
        var exportedText = ws.RowsUsed().SelectMany(r => r.CellsUsed()).Select(c => c.GetString()).ToArray();
        Assert.Contains("6.80", exportedText);
        Assert.DoesNotContain("6.20", exportedText);
    }

    [Fact]
    public async Task Academic_affairs_loader_without_revision_uses_active_config_instead_of_hardcoded_20_20_60()
    {
        var scenario = CreateScenario(
            advisorWeight: 30m,
            reviewerWeight: 30m,
            councilWeight: 40m,
            advisorStudentScore: 9.0m,
            reviewerStudentScore: 7.0m,
            chairmanStudentScore: 5.0m,
            secretaryStudentScore: 3.0m,
            ignoreSecretary: true);

        var store = new StoreFixture(scenario.Facts, history: null);
        var loader = scenario.CreateWorkspaceLoader(store, new SingleConfigReader(scenario.Config));

        var loadedRows = await loader.LoadAllAsync(scenario.BatchId, "Final", ct: CancellationToken.None);
        var row = Assert.Single(loadedRows);
        var studentDetail = Assert.Single(row.Detail.Students);
        var exportRow = Assert.Single(row.ExportRows);

        Assert.Equal(6.80m, studentDetail.FinalScore);
        Assert.Equal("6.80", exportRow.FinalScoreText);
        Assert.DoesNotContain("20% GVHD + 20% GVPB + 60% Hội đồng", row.Detail.FormulaSnapshot, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("30", row.Detail.FormulaSnapshot, StringComparison.Ordinal);
        Assert.Contains("40", row.Detail.FormulaSnapshot, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Fractional_council_average_is_rounded_only_after_weighting_in_student_screen_and_export()
    {
        var scenario = CreateScenario(30m, 30m, 40m, 9.04m, 7m, 5m, 5.01m, ignoreSecretary: false);
        var official = scenario.ResolveOfficial();
        Assert.True(official.IsSuccess);
        Assert.Equal(6.814m, official.Value.Raw);
        Assert.Equal(6.81m, official.Value.Final);

        var history = scenario.CreatePublishedHistory(official.Value);
        var store = new StoreFixture(scenario.Facts, history);
        var student = await scenario.CallStudentSummaryAsync(store, includeFacts: true);
        Assert.True(student.IsSuccess);
        Assert.Equal(5.005m, student.Value.Components.Single(c => c.ComponentName == "Hội đồng").Score);
        Assert.Equal(6.81m, student.Value.FinalScore);

        var row = Assert.Single(await scenario.CreateWorkspaceLoader(store).LoadAllAsync(scenario.BatchId, "Final"));
        Assert.Equal(student.Value.FinalScore, Assert.Single(row.Detail.Students).FinalScore);
        Assert.Equal("6.81", Assert.Single(row.ExportRows).FinalScoreText);
    }

    private static void Set(object target, string property, object? value)
        => target.GetType().GetProperty(property)!.SetValue(target, value);

    [Fact]
    public async Task GetAcademicResultsHandler_with_extreme_page_number_returns_empty_page_without_overflow()
    {
        var scenario = CreateScenario(20m, 20m, 60m, 8m, 8m, 8m, 8m, ignoreSecretary: false);
        var resolved = scenario.ResolveOfficial();
        var published = scenario.CreatePublishedHistory(resolved.Value);
        var store = new StoreFixture(scenario.Facts, published);
        var loader = scenario.CreateWorkspaceLoader(store);

        var currentUser = new FakeCurrentUser
        {
            IsAuthenticated = true,
            UserId = Guid.NewGuid(),
            Roles = new HashSet<string> { "AcademicAffairs" }
        };
        var handler = new GetAcademicResultsHandler(loader, currentUser);

        var result = await handler.HandleAsync(new GetAcademicResultsQuery(
            scenario.BatchId,
            "Final",
            PageIndex: int.MaxValue,
            PageSize: 20));

        Assert.True(result.IsSuccess);
        Assert.Equal(1, result.Value.TotalCount);
        Assert.Empty(result.Value.Items);
    }

    private static Scenario CreateScenario(
        decimal advisorWeight,
        decimal reviewerWeight,
        decimal councilWeight,
        decimal advisorStudentScore,
        decimal reviewerStudentScore,
        decimal chairmanStudentScore,
        decimal secretaryStudentScore,
        bool ignoreSecretary)
    {
        var batchId = Guid.NewGuid();
        var topicId = Guid.NewGuid();
        var groupId = Guid.NewGuid();
        var studentId = Guid.NewGuid();
        var advisorId = Guid.NewGuid();
        var reviewerId = Guid.NewGuid();
        var chairmanUserId = Guid.NewGuid();
        var secretaryUserId = Guid.NewGuid();
        var reportId = Guid.NewGuid();
        var fileId = Guid.NewGuid();
        var summaryId = Guid.NewGuid();
        var councilId = Guid.NewGuid();

        var advisor = AdvisorEvaluation.Create(
            Guid.NewGuid(), groupId, reportId, 1, fileId, Sha,
            advisorStudentScore, "advisor", advisorId, Now.AddMinutes(-20));
        advisor.TryDecide(true, null, advisorId, Now.AddMinutes(-15));
        Set(advisor, "Version", 1u);

        var revAssign = ReviewerAssignment.Create(
            Guid.NewGuid(), groupId, reviewerId, advisorId, advisor.Id,
            reportId, 1, fileId, Sha, advisorId, Now.AddMinutes(-14));
        Set(revAssign, "Version", 2u);
        var revEval = ReviewerEvaluation.CreateDraft(
            Guid.NewGuid(), revAssign.Id, reviewerStudentScore, "reviewer",
            DefenseApprovalStatus.Approved, reviewerId, Now.AddMinutes(-12));
        revEval.TrySubmit(reviewerStudentScore, "reviewer", DefenseApprovalStatus.Approved, reviewerId, Now.AddMinutes(-10));
        Set(revEval, "Version", 3u);

        var council = new Council
        {
            Id = councilId,
            BatchId = batchId,
            CouncilCode = "HD-TEST",
            DefenseDate = new DateOnly(2026, 12, 1),
            TimeSlot = "08:00 - 11:00",
            Room = "A101",
            Status = CouncilStatus.Active
        };

        var chairMember = new CouncilMember
        {
            Id = Guid.NewGuid(),
            CouncilId = councilId,
            UserId = chairmanUserId,
            RoleInCouncil = CouncilMemberRole.Chairman,
            Version = 4u
        };
        var secMember = new CouncilMember
        {
            Id = Guid.NewGuid(),
            CouncilId = councilId,
            UserId = secretaryUserId,
            RoleInCouncil = CouncilMemberRole.Secretary,
            Version = 5u
        };
        var assignment = new CouncilAssignment
        {
            Id = Guid.NewGuid(),
            CouncilId = councilId,
            GroupId = groupId,
            OrderNumber = 1,
            Council = council,
            Version = 6u
        };
        var minute = new CouncilMinute
        {
            Id = Guid.NewGuid(),
            CouncilAssignmentId = assignment.Id,
            LockStatus = CouncilMinuteLockStatus.Locked,
            LockedBy = secretaryUserId,
            LockedAt = Now.AddMinutes(-2),
            Assignment = assignment,
            Version = 7u
        };
        assignment.Minute = minute;
        council.Members.Add(chairMember);
        council.Members.Add(secMember);
        council.Assignments.Add(assignment);

        var chairScore = new CouncilScore
        {
            Id = Guid.NewGuid(),
            CouncilAssignmentId = assignment.Id,
            CouncilMemberId = chairMember.Id,
            Score = chairmanStudentScore,
            EvaluatedAt = Now.AddMinutes(-5),
            Version = 8u
        };
        var secScore = new CouncilScore
        {
            Id = Guid.NewGuid(),
            CouncilAssignmentId = assignment.Id,
            CouncilMemberId = secMember.Id,
            Score = secretaryStudentScore,
            IsIgnoredInCalculation = ignoreSecretary,
            ExclusionReason = ignoreSecretary ? "Chênh lệch điểm" : null,
            EvaluatedAt = Now.AddMinutes(-5),
            Version = 9u
        };

        var advCritId = Guid.NewGuid();
        var revCritId = Guid.NewGuid();
        var councilCritId = Guid.NewGuid();

        var details = new List<EvaluationDetail>
        {
            new() { Id = Guid.NewGuid(), EvaluationId = advisor.Id, CriteriaId = advCritId, StudentId = studentId, Score = advisorStudentScore },
            new() { Id = Guid.NewGuid(), EvaluationId = revEval.Id, CriteriaId = revCritId, StudentId = studentId, Score = reviewerStudentScore },
            new() { Id = Guid.NewGuid(), EvaluationId = chairScore.Id, CriteriaId = councilCritId, StudentId = studentId, Score = chairmanStudentScore },
            new() { Id = Guid.NewGuid(), EvaluationId = secScore.Id, CriteriaId = councilCritId, StudentId = studentId, Score = secretaryStudentScore }
        };

        var config = new ScoreSummaryConfigurationDto(
            Guid.NewGuid(),
            batchId,
            1,
            1,
            "Percentage",
            true,
            [
                new ScoreSummaryComponentDefinition(Guid.NewGuid(), "GVHD", "GVHD", "Advisor", "Always", advisorWeight, true, null, false, 1),
                new ScoreSummaryComponentDefinition(Guid.NewGuid(), "GVPB", "GVPB", "Reviewer", "Always", reviewerWeight, true, null, false, 2),
                new ScoreSummaryComponentDefinition(Guid.NewGuid(), "COUNCIL", "Hội đồng", "CouncilAverage", "Always", councilWeight, true, null, false, 3)
            ]);

        var facts = new ScoreFacts(
            [advisor],
            [revAssign],
            [revEval],
            [assignment],
            [council],
            [chairMember, secMember],
            [minute],
            [chairScore, secScore],
            details);

        return new Scenario(
            batchId,
            topicId,
            groupId,
            studentId,
            advisorId,
            reviewerId,
            chairmanUserId,
            secretaryUserId,
            reportId,
            fileId,
            summaryId,
            council,
            assignment,
            minute,
            chairScore,
            secScore,
            config,
            facts);
    }

    private sealed record Scenario(
        Guid BatchId,
        Guid TopicId,
        Guid GroupId,
        Guid StudentId,
        Guid AdvisorId,
        Guid ReviewerId,
        Guid ChairmanUserId,
        Guid SecretaryUserId,
        Guid ReportId,
        Guid FileId,
        Guid SummaryId,
        Council Council,
        CouncilAssignment Assignment,
        CouncilMinute Minute,
        CouncilScore ChairmanScore,
        CouncilScore SecretaryScore,
        ScoreSummaryConfigurationDto Config,
        ScoreFacts Facts)
    {
        public UGTM.BuildingBlocks.Domain.Result<ResolvedScoreCalculation> ResolveOfficial()
        {
            var group = new ReviewerAssignmentThesisContractDto(GroupId, TopicId, BatchId, false, ReportId, true, 1, FileId, Sha);
            var topic = new ReviewerAssignmentTopicContractDto(TopicId, BatchId, AdvisorId, "Đề tài kiểm thử điểm", null);
            var packageId = Guid.NewGuid();
            var archive = new FinalSubmissionArchiveProofContractDto(
                ArchiveProofOutcome.Succeeded, GroupId, BatchId, Guid.NewGuid(), 1, packageId, 1, Sha,
                Guid.NewGuid(), Guid.NewGuid(), AdvisorId, Now.AddMinutes(-3), AdvisorId, Now.AddMinutes(-1),
                [
                    new ArchiveFileProofContractDto(FileId, packageId, 1, "ThesisPdf", "application/pdf", 1024, Sha),
                    new ArchiveFileProofContractDto(Guid.NewGuid(), packageId, 1, "SourceCode", "application/zip", 2048, Sha)
                ]);
            return new ScoreSummaryResolver(new ThesisGradeCalculator()).Resolve(group, topic, Facts, archive, Config, Now);
        }

        public ScoreHistory CreatePublishedHistory(ResolvedScoreCalculation resolved, string? overrideCouncilRefs = null)
        {
            var summary = new ScoreSummary { Id = SummaryId, GroupId = GroupId };
            var revision = new ScoreSummaryRevision
            {
                Id = Guid.NewGuid(),
                SummaryId = SummaryId,
                RevisionNo = 1,
                GroupId = GroupId,
                BatchId = BatchId,
                CalculatedBy = AdvisorId,
                CalculatedAtUtc = Now,
                ConfigId = Config.Id,
                ConfigVersionNo = Config.VersionNo,
                ConfigSnapshot = resolved.ConfigSnapshot,
                SourceSnapshot = resolved.SourceSnapshot,
                InputFingerprint = resolved.Fingerprint,
                FinalScoreRaw = resolved.Raw,
                FinalScore = resolved.Final,
                TotalWeight = resolved.TotalWeight,
                CalculationFormula = resolved.Formula
            };

            var components = resolved.Components.Select(c => new ScoreSummaryComponent
            {
                Id = Guid.NewGuid(),
                SummaryId = SummaryId,
                RevisionId = revision.Id,
                ComponentCode = c.ComponentCode,
                ComponentName = c.ComponentName,
                Source = c.Source,
                SourceKey = c.Source,
                Score = c.Score,
                Weight = c.Weight,
                IsIgnoredInCalculation = c.IsIgnoredInCalculation,
                ExclusionReason = c.ExclusionReason,
                SourceReferences = c.Source == "CouncilAverage" && overrideCouncilRefs is not null
                    ? overrideCouncilRefs
                    : c.SourceReferences
            }).ToArray();

            summary.ApplyCalculation(revision);
            summary.AdvisorScore = resolved.AdvisorScore;
            summary.ReviewerScore = resolved.ReviewerScore;
            summary.CouncilScore = resolved.CouncilScore;
            summary.Publish(AdvisorId, Now);

            return new ScoreHistory(summary, [revision], components);
        }

        public async Task<UGTM.BuildingBlocks.Domain.Result<StudentScoreSummaryDto>> CallStudentSummaryAsync(
            StoreFixture store,
            bool includeFacts)
        {
            var studentUser = new FakeCurrentUser
            {
                IsAuthenticated = true,
                UserId = StudentId,
                Roles = new HashSet<string> { "Student" }
            };
            var access = new ScoreSummaryAccess(
                studentUser,
                new TestScoreAuthority(studentUser),
                new SingleThesisReader(GroupId, TopicId, BatchId, ReportId, FileId),
                new SingleTopicReader(TopicId, BatchId, AdvisorId),
                new SingleBatchReader(BatchId),
                store);
            var groups = new SingleFeedbackGroupReader(GroupId, BatchId, TopicId);
            var handler = new StudentScoreSummaryHandler(access, groups, store);
            return await handler.HandleAsync(GroupId, CancellationToken.None);
        }

        public AcademicResultsWorkspaceLoader CreateWorkspaceLoader(
            StoreFixture store,
            IScoreSummaryConfigurationReader? configReader = null)
        {
            var thesisReader = new SingleAcademicThesisReader(
                new AcademicResultGroupSnapshotContractDto(
                    GroupId, TopicId, BatchId, "InProgress", Now.AddDays(-30),
                    [new DefenseGroupMemberContractDto(StudentId, BatchId, "Confirmed")],
                    null,
                    "ArchiveConfirmed"));

            var topicContract = new FakeTopicDefenseContract();
            topicContract.Topics[TopicId] = new TopicDefenseDetailsContractDto(TopicId, BatchId, AdvisorId, "Đề tài kiểm thử điểm", null);

            var userInfo = new FakeCouncilUserInfoReader();
            userInfo.Users[StudentId] = new CouncilUserInfoContractDto(StudentId, "Nguyễn Văn Kiểm Thử", "sv@uit.edu.vn", "22529999", true);
            userInfo.Users[AdvisorId] = new CouncilUserInfoContractDto(AdvisorId, "TS. GVHD", "gvhd@uit.edu.vn", "GV01", true);
            userInfo.Users[ReviewerId] = new CouncilUserInfoContractDto(ReviewerId, "TS. GVPB", "gvpb@uit.edu.vn", "GV02", true);
            userInfo.Users[ChairmanUserId] = new CouncilUserInfoContractDto(ChairmanUserId, "PGS. Chủ Tịch", "ct@uit.edu.vn", "GV03", true);
            userInfo.Users[SecretaryUserId] = new CouncilUserInfoContractDto(SecretaryUserId, "ThS. Thư Ký", "tk@uit.edu.vn", "GV04", true);

            var councilRepo = new FakeCouncilRepository();
            councilRepo.Councils.Add(Council);
            councilRepo.Assignments.Add(Assignment);
            councilRepo.Members.AddRange(Facts.Members);
            councilRepo.Minutes.Add(Minute);

            return new AcademicResultsWorkspaceLoader(
                thesisReader,
                topicContract,
                userInfo,
                new EmptyStudentSearchReader(),
                councilRepo,
                store,
                new SingleArchiveProofContract(GroupId, BatchId, AdvisorId),
                cache: null,
                scoreConfigReader: configReader);
        }
    }

    private sealed class StoreFixture(ScoreFacts? facts, ScoreHistory? history) : IScoreSummaryStore
    {
        public Task<IReadOnlyDictionary<Guid, ScoreFacts>> FactsAsync(IReadOnlyCollection<Guid> groups, bool locked, CancellationToken token)
            => Task.FromResult<IReadOnlyDictionary<Guid, ScoreFacts>>(
                facts is null
                    ? new Dictionary<Guid, ScoreFacts>()
                    : groups.ToDictionary(g => g, _ => facts));

        public Task<IReadOnlyDictionary<Guid, ScoreHistory>> HistoriesAsync(IReadOnlyCollection<Guid> groups, CancellationToken token)
            => Task.FromResult<IReadOnlyDictionary<Guid, ScoreHistory>>(
                history is null
                    ? new Dictionary<Guid, ScoreHistory>()
                    : groups.Where(g => g == history.Summary.GroupId).ToDictionary(g => g, _ => history));

        public Task KeyLockAsync(Guid actor, string operation, Guid key, CancellationToken token) => Task.CompletedTask;
        public Task<ScoreSummaryIdempotency?> ReceiptAsync(Guid actor, string operation, Guid key, CancellationToken token) => Task.FromResult<ScoreSummaryIdempotency?>(null);
        public Task LockAdvisorsAsync(IReadOnlyCollection<Guid> groups, CancellationToken token) => Task.CompletedTask;
        public Task<ScoreSummary?> SummaryAsync(Guid group, bool locked, CancellationToken token) => Task.FromResult(history?.Summary.GroupId == group ? history.Summary : null);
        public Task<Guid?> AssignmentGroupAsync(Guid assignment, CancellationToken token) => Task.FromResult<Guid?>(null);
        public Task<IReadOnlyList<Guid>> CouncilGroupsAsync(Guid council, CancellationToken token) => Task.FromResult<IReadOnlyList<Guid>>([]);
        public Task<bool> PublishedAsync(IReadOnlyCollection<Guid> groups, CancellationToken token) => Task.FromResult(false);
        public void Add(ScoreSummary summary) { }
        public void Add(ScoreSummaryRevision revision, IReadOnlyList<ScoreSummaryComponent> components) { }
        public void Add(ScoreSummaryIdempotency receipt) { }
    }

    private sealed class SingleConfigReader(ScoreSummaryConfigurationDto config) : IScoreSummaryConfigurationReader
    {
        public Task<ScoreSummaryConfigurationDto?> GetAsync(Guid batchId, CancellationToken token = default)
            => Task.FromResult<ScoreSummaryConfigurationDto?>(config.BatchId == batchId ? config : null);

        public Task<ScoreSummaryConfigurationDto?> LockAsync(Guid batchId, CancellationToken token = default)
            => GetAsync(batchId, token);
    }

    private sealed class SingleFeedbackGroupReader(Guid groupId, Guid batchId, Guid topicId) : IReviewerFeedbackGroupReader
    {
        public Task<ReviewerFeedbackGroupContractDto?> GetAsync(Guid reqGroupId, Guid actorId, CancellationToken cancellationToken = default)
            => Task.FromResult<ReviewerFeedbackGroupContractDto?>(reqGroupId == groupId
                ? new ReviewerFeedbackGroupContractDto(groupId, topicId, batchId, true, true)
                : null);

        public Task<bool> IsReportSnapshotValidAsync(ReviewerFeedbackReportSnapshotContractDto snapshot, CancellationToken cancellationToken = default)
            => Task.FromResult(true);
    }

    private sealed class SingleThesisReader(Guid groupId, Guid topicId, Guid batchId, Guid reportId, Guid fileId) : IReviewerAssignmentThesisReader
    {
        public Task<ReviewerAssignmentThesisContractDto?> GetAsync(Guid id, CancellationToken cancellationToken = default)
            => Task.FromResult<ReviewerAssignmentThesisContractDto?>(id == groupId
                ? new ReviewerAssignmentThesisContractDto(groupId, topicId, batchId, false, reportId, true, 1, fileId, Sha)
                : null);

        public Task<ReviewerAssignmentThesisContractDto?> LockAsync(Guid id, CancellationToken cancellationToken = default) => GetAsync(id, cancellationToken);
        public Task<IReadOnlyList<ReviewerAssignmentThesisContractDto>> GetManyAsync(IReadOnlyCollection<Guid> groupIds, CancellationToken cancellationToken = default) => Task.FromResult<IReadOnlyList<ReviewerAssignmentThesisContractDto>>([]);
        public Task<IReadOnlyList<ReviewerAssignmentThesisContractDto>> GetByTopicIdsAsync(IReadOnlyCollection<Guid> topicIds, CancellationToken cancellationToken = default) => Task.FromResult<IReadOnlyList<ReviewerAssignmentThesisContractDto>>([]);
        public Task<IReadOnlyList<ReviewerAssignmentGroupLinkContractDto>> GetGroupLinksAsync(IReadOnlyCollection<Guid>? groupIds, IReadOnlyCollection<Guid>? topicIds, CancellationToken cancellationToken = default) => Task.FromResult<IReadOnlyList<ReviewerAssignmentGroupLinkContractDto>>([]);
    }

    private sealed class SingleTopicReader(Guid topicId, Guid batchId, Guid advisorId) : IReviewerAssignmentTopicReader
    {
        public Task<ReviewerAssignmentTopicContractDto?> GetAsync(Guid id, CancellationToken cancellationToken = default)
            => Task.FromResult<ReviewerAssignmentTopicContractDto?>(id == topicId ? new ReviewerAssignmentTopicContractDto(topicId, batchId, advisorId, "Đề tài kiểm thử điểm", null) : null);

        public Task<ReviewerAssignmentTopicContractDto?> LockAsync(Guid id, CancellationToken cancellationToken = default) => GetAsync(id, cancellationToken);
        public Task<IReadOnlyList<ReviewerAssignmentTopicContractDto>> GetManyAsync(IReadOnlyCollection<Guid> topicIds, CancellationToken cancellationToken = default) => Task.FromResult<IReadOnlyList<ReviewerAssignmentTopicContractDto>>([]);
        public Task<IReadOnlyList<Guid>> FindIdsAsync(Guid? batchIdArg, string? keyword, CancellationToken cancellationToken = default) => Task.FromResult<IReadOnlyList<Guid>>([]);
    }

    private sealed class SingleBatchReader(Guid batchId) : IFinalSubmissionBatchReader
    {
        public Task<FinalSubmissionBatchContractDto?> GetAsync(Guid id, CancellationToken cancellationToken = default)
            => Task.FromResult<FinalSubmissionBatchContractDto?>(id == batchId ? new FinalSubmissionBatchContractDto(batchId, "Open", null, null, "fp") : null);
        public Task<FinalSubmissionBatchContractDto?> LockAsync(Guid id, CancellationToken cancellationToken = default) => GetAsync(id, cancellationToken);
    }

    private sealed class SingleAcademicThesisReader(AcademicResultGroupSnapshotContractDto group) : IAcademicResultsThesisReader
    {
        public Task<IReadOnlyList<AcademicResultGroupSnapshotContractDto>> GetGroupsByBatchIdAsync(Guid batchId, CancellationToken cancellationToken = default)
            => Task.FromResult<IReadOnlyList<AcademicResultGroupSnapshotContractDto>>(group.BatchId == batchId ? [group] : []);

        public Task<AcademicResultGroupSnapshotContractDto?> GetGroupByIdAsync(Guid groupId, CancellationToken cancellationToken = default)
            => Task.FromResult<AcademicResultGroupSnapshotContractDto?>(group.GroupId == groupId ? group : null);
    }

    private sealed class EmptyStudentSearchReader : IStudentSearchReader
    {
        public Task<IReadOnlyList<Guid>> FindIdsByNameOrCodeAsync(string keyword, CancellationToken cancellationToken = default)
            => Task.FromResult<IReadOnlyList<Guid>>([]);
    }

    private sealed class SingleArchiveProofContract(Guid groupId, Guid batchId, Guid actorId) : IFinalSubmissionArchiveProofContract
    {
        public Task<FinalSubmissionArchiveProofContractDto> GetArchiveProofAsync(Guid reqGroupId, CancellationToken cancellationToken = default)
            => Task.FromResult(new FinalSubmissionArchiveProofContractDto(
                ArchiveProofOutcome.Succeeded, groupId, batchId, Guid.NewGuid(), 1, Guid.NewGuid(), 1, Sha,
                Guid.NewGuid(), Guid.NewGuid(), actorId, Now.AddMinutes(-3), actorId, Now.AddMinutes(-1), []));

        public Task<IReadOnlyList<FinalSubmissionArchiveProofContractDto>> GetManyArchiveProofsAsync(IReadOnlyCollection<Guid> groupIds, CancellationToken cancellationToken = default)
            => Task.FromResult<IReadOnlyList<FinalSubmissionArchiveProofContractDto>>(
                [new FinalSubmissionArchiveProofContractDto(
                    ArchiveProofOutcome.Succeeded, groupId, batchId, Guid.NewGuid(), 1, Guid.NewGuid(), 1, Sha,
                    Guid.NewGuid(), Guid.NewGuid(), actorId, Now.AddMinutes(-3), actorId, Now.AddMinutes(-1), [])]);

        public Task<FinalSubmissionArchiveProofContractDto> LockArchiveProofForCalculationAsync(Guid reqGroupId, CancellationToken cancellationToken = default)
            => GetArchiveProofAsync(reqGroupId, cancellationToken);
    }
}
