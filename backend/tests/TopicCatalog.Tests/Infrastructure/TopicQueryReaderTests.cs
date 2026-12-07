using UGTM.Modules.Identity.Contracts.Users;
using UGTM.Modules.ThesisManagement.Contracts.TopicRegistrations;
using UGTM.Modules.TopicCatalog.Application.Topics.GetAllTopics;
using UGTM.Modules.TopicCatalog.Application.Topics.GetMyTopics;
using UGTM.Modules.TopicCatalog.Domain.Entities;
using UGTM.Modules.TopicCatalog.Domain.Enums;
using UGTM.Modules.TopicCatalog.Infrastructure.Persistence.Repositories;

namespace UGTM.Modules.TopicCatalog.Tests.Infrastructure;

public sealed class TopicQueryReaderTests
{
    [Theory]
    [InlineData("title", "asc", "Alpha", null)]
    [InlineData("title", "desc", "Zeta", null)]
    [InlineData("studentNumber", "asc", "Alpha", null)]
    [InlineData("studentNumber", "desc", "Zeta", null)]
    [InlineData("createdAt", "asc", "Alpha", null)]
    [InlineData("createdAt", "desc", "Zeta", null)]
    [InlineData("title", "asc", "Alpha", "Empty")]
    [InlineData("studentNumber", "desc", "Zeta", "Empty")]
    public async Task My_topics_sort_before_paging_with_or_without_registration_filter(
        string field, string direction, string expectedFirst, string? registrationStatus)
    {
        var advisor = Guid.NewGuid();
        var topics = new List<Topic>
        {
            new() { Id = Guid.NewGuid(), AdvisorId = advisor, TitleVi = "Zeta", StudentNumber = 2, CreatedAt = BaseTime.AddDays(1) },
            new() { Id = Guid.NewGuid(), AdvisorId = advisor, TitleVi = "Alpha", StudentNumber = 1, CreatedAt = BaseTime },
            new() { Id = Guid.NewGuid(), AdvisorId = Guid.NewGuid(), TitleVi = "Another advisor", CreatedAt = BaseTime.AddDays(2) }
        };
        var reader = TopicQueryReader.CreateInMemory(topics, new FakeRegistrationContract(), new FakeStudentInfoReader());
        var query = new GetMyTopicsQuery(PageSize: 1, SortBy: field, SortOrder: direction, RegistrationStatus: registrationStatus);
        var first = await reader.GetMyTopicsAsync(query, advisor, false);
        var second = await reader.GetMyTopicsAsync(query with { PageNumber = 2 }, advisor, false);
        Assert.Equal(2, first.TotalCount);
        Assert.Equal(expectedFirst, Assert.Single(first.Items).TitleVi);
        Assert.NotEqual(first.Items[0].Id, Assert.Single(second.Items).Id);
    }

    private static readonly DateTime BaseTime = new(2026, 10, 17, 8, 0, 0, DateTimeKind.Utc);

    [Theory]
    [InlineData("asc")]
    [InlineData("desc")]
    public async Task My_topic_capacity_sort_keeps_missing_capacity_last_and_breaks_ties_by_id(string direction)
    {
        var advisor = Guid.NewGuid();
        var low = Guid.Parse("00000000-0000-0000-0000-000000000001");
        var high = Guid.Parse("00000000-0000-0000-0000-000000000002");
        var topics = new List<Topic>
        {
            new() { Id = low, AdvisorId = advisor, TitleVi = "Same", StudentNumber = 1 },
            new() { Id = high, AdvisorId = advisor, TitleVi = "Same", StudentNumber = 1 },
            new() { Id = Guid.NewGuid(), AdvisorId = advisor, TitleVi = "Unknown", StudentNumber = null }
        };
        var reader = TopicQueryReader.CreateInMemory(topics, new FakeRegistrationContract(), new FakeStudentInfoReader());
        var page = await reader.GetMyTopicsAsync(new GetMyTopicsQuery(SortBy: "studentNumber", SortOrder: direction), advisor, false);
        Assert.Equal(high, page.Items[0].Id);
        Assert.Equal(low, page.Items[1].Id);
        Assert.Null(page.Items[2].StudentNumber);
    }

    [Fact]
    public async Task GetAllTopicsAsync_only_returns_published_topics_and_orders_deterministically()
    {
        var batch1 = Guid.NewGuid();
        var batch2 = Guid.NewGuid();
        var advisorId = Guid.NewGuid();

        var idLow = Guid.Parse("00000000-0000-0000-0000-000000000001");
        var idHigh = Guid.Parse("00000000-0000-0000-0000-000000000099");

        var topics = new List<Topic>
        {
            new()
            {
                Id = idLow,
                BatchId = batch1,
                AdvisorId = advisorId,
                TitleVi = "Ứng dụng Trí tuệ nhân tạo",
                TitleEn = "Artificial Intelligence App",
                Status = TopicStatus.Published,
                StudentNumber = 2,
                CreatedAt = BaseTime // Identical CreatedAt to test tie-breaker ThenByDescending(Id)
            },
            new()
            {
                Id = idHigh,
                BatchId = batch1,
                AdvisorId = advisorId,
                TitleVi = "Phân tích dữ liệu với Trí tuệ nhân tạo",
                TitleEn = "Data Analysis with AI",
                Status = TopicStatus.Published,
                StudentNumber = 2,
                CreatedAt = BaseTime // Identical CreatedAt
            },
            // Topics NOT published must NOT be visible to students in GetAllTopicsAsync:
            new()
            {
                Id = Guid.NewGuid(),
                BatchId = batch1,
                AdvisorId = advisorId,
                TitleVi = "Trí tuệ nhân tạo mới Approved nhưng chưa công bố",
                Status = TopicStatus.Approved,
                StudentNumber = 2,
                CreatedAt = BaseTime.AddMinutes(5)
            },
            new()
            {
                Id = Guid.NewGuid(),
                BatchId = batch1,
                AdvisorId = advisorId,
                TitleVi = "Trí tuệ nhân tạo đang chờ duyệt",
                Status = TopicStatus.Submitted,
                StudentNumber = 2,
                CreatedAt = BaseTime.AddMinutes(6)
            },
            new()
            {
                Id = Guid.NewGuid(),
                BatchId = batch1,
                AdvisorId = advisorId,
                TitleVi = "Trí tuệ nhân tạo bản nháp",
                Status = TopicStatus.Draft,
                StudentNumber = 2,
                CreatedAt = BaseTime.AddMinutes(7)
            },
            new()
            {
                Id = Guid.NewGuid(),
                BatchId = batch1,
                AdvisorId = advisorId,
                TitleVi = "Trí tuệ nhân tạo yêu cầu sửa",
                Status = TopicStatus.NeedRevision,
                StudentNumber = 2,
                CreatedAt = BaseTime.AddMinutes(8)
            },
            new()
            {
                Id = Guid.NewGuid(),
                BatchId = batch1,
                AdvisorId = advisorId,
                TitleVi = "Trí tuệ nhân tạo bị từ chối",
                Status = TopicStatus.Rejected,
                StudentNumber = 2,
                CreatedAt = BaseTime.AddMinutes(9)
            },
            new()
            {
                Id = Guid.NewGuid(),
                BatchId = batch2,
                AdvisorId = advisorId,
                TitleVi = "Trí tuệ nhân tạo đợt khác",
                Status = TopicStatus.Published,
                StudentNumber = 2,
                CreatedAt = BaseTime.AddMinutes(10)
            }
        };

        var reader = TopicQueryReader.CreateInMemory(
            topics,
            new FakeRegistrationContract(),
            new FakeStudentInfoReader());

        var result = await reader.GetAllTopicsAsync(
            new GetAllTopicsQuery("trí tuệ nhân tạo", batch1, 1, 10),
            CancellationToken.None);

        Assert.Equal(2, result.TotalCount);
        Assert.Equal(2, result.Items.Count);
        Assert.All(result.Items, item =>
        {
            Assert.Equal("Published", item.Status);
            Assert.True(item.IsPublished);
        });
        // Tie-breaker: idHigh must come before idLow when CreatedAt is equal
        Assert.Equal(idHigh, result.Items[0].Id);
        Assert.Equal(idLow, result.Items[1].Id);
    }

    [Theory]
    [InlineData("title", "asc", null, 3, "Alpha")]
    [InlineData("title", "desc", null, 3, "Zeta")]
    [InlineData("availableSlots", "desc", null, 3, "Beta")]
    [InlineData("availableSlots", "asc", null, 3, "Zeta")]
    [InlineData("createdAt", "desc", "available", 2, "Beta")]
    [InlineData("createdAt", "desc", "full", 1, "Zeta")]
    public async Task GetAllTopicsAsync_sorts_and_filters_by_availability_before_paging(
        string sortBy,
        string sortOrder,
        string? availability,
        int expectedTotal,
        string expectedFirstTitle)
    {
        var batchId = Guid.NewGuid();
        var advisorId = Guid.NewGuid();
        var fullTopic = new Topic
        {
            Id = Guid.NewGuid(),
            BatchId = batchId,
            AdvisorId = advisorId,
            TitleVi = "Zeta",
            Status = TopicStatus.Published,
            StudentNumber = 1,
            CreatedAt = BaseTime.AddMinutes(1)
        };
        var oneSlotLeftTopic = new Topic
        {
            Id = Guid.NewGuid(),
            BatchId = batchId,
            AdvisorId = advisorId,
            TitleVi = "Alpha",
            Status = TopicStatus.Published,
            StudentNumber = 2,
            CreatedAt = BaseTime.AddMinutes(2)
        };
        var twoSlotsLeftTopic = new Topic
        {
            Id = Guid.NewGuid(),
            BatchId = batchId,
            AdvisorId = advisorId,
            TitleVi = "Beta",
            Status = TopicStatus.Published,
            StudentNumber = 2,
            CreatedAt = BaseTime.AddMinutes(3)
        };
        var registrations = new Dictionary<Guid, TopicRegistrationContractDto>
        {
            [fullTopic.Id] = new(
                Guid.NewGuid(),
                fullTopic.Id,
                "Registered",
                BaseTime,
                [new TopicMemberContractDto(Guid.NewGuid(), batchId, BaseTime, "Confirmed", null)]),
            [oneSlotLeftTopic.Id] = new(
                Guid.NewGuid(),
                oneSlotLeftTopic.Id,
                "Registered",
                BaseTime,
                [
                    new TopicMemberContractDto(Guid.NewGuid(), batchId, BaseTime, "Confirmed", null),
                    new TopicMemberContractDto(Guid.NewGuid(), batchId, BaseTime, "Pending", BaseTime.AddMinutes(-5)) // expired -> does NOT take slot
                ])
        };

        var reader = TopicQueryReader.CreateInMemory(
            [fullTopic, oneSlotLeftTopic, twoSlotsLeftTopic],
            new FakeRegistrationContract(registrations),
            new FakeStudentInfoReader(),
            new FixedTimeProvider(BaseTime));

        var result = await reader.GetAllTopicsAsync(
            new GetAllTopicsQuery(null, batchId, 1, 1, availability, sortBy, sortOrder),
            CancellationToken.None);

        Assert.Equal(expectedTotal, result.TotalCount);
        Assert.Equal(expectedFirstTitle, Assert.Single(result.Items).TitleVi);
    }

    [Theory]
    [InlineData("Empty", 1, "Empty")]
    [InlineData("Registered", 1, "Registered")]
    [InlineData("Full", 1, "Full")]
    [InlineData("All", 3, null)]
    public async Task GetMyTopicsAsync_filters_accurately_by_registration_status_without_mixing_registered_and_full(
        string registrationFilter,
        int expectedCount,
        string? expectedSingleStatus)
    {
        var advisorId = Guid.NewGuid();
        var batchId = Guid.NewGuid();

        var emptyTopicId = Guid.NewGuid();
        var partialTopicId = Guid.NewGuid();
        var fullTopicId = Guid.NewGuid();

        var topics = new List<Topic>
        {
            new()
            {
                Id = emptyTopicId,
                BatchId = batchId,
                AdvisorId = advisorId,
                TitleVi = "Đề tài trống",
                Status = TopicStatus.Approved,
                StudentNumber = 2,
                CreatedAt = BaseTime.AddMinutes(3)
            },
            new()
            {
                Id = partialTopicId,
                BatchId = batchId,
                AdvisorId = advisorId,
                TitleVi = "Đề tài 1/2 sinh viên",
                Status = TopicStatus.Approved,
                StudentNumber = 2,
                CreatedAt = BaseTime.AddMinutes(2)
            },
            new()
            {
                Id = fullTopicId,
                BatchId = batchId,
                AdvisorId = advisorId,
                TitleVi = "Đề tài đã đủ 2/2 sinh viên",
                Status = TopicStatus.Approved,
                StudentNumber = 2,
                CreatedAt = BaseTime.AddMinutes(1)
            }
        };

        var student1 = Guid.NewGuid();
        var student2 = Guid.NewGuid();
        var student3 = Guid.NewGuid();

        var regContract = new FakeRegistrationContract(new Dictionary<Guid, TopicRegistrationContractDto>
        {
            [partialTopicId] = new(
                Guid.NewGuid(),
                partialTopicId,
                "Registered",
                BaseTime,
                [new TopicMemberContractDto(student1, batchId, BaseTime)]),
            [fullTopicId] = new(
                Guid.NewGuid(),
                fullTopicId,
                "Registered",
                BaseTime,
                [
                    new TopicMemberContractDto(student2, batchId, BaseTime),
                    new TopicMemberContractDto(student3, batchId, BaseTime.AddMinutes(1))
                ])
        });

        var studentReader = new FakeStudentInfoReader(new Dictionary<Guid, StudentInfoContractDto>
        {
            [student1] = new(student1, "sv1@uit.edu.vn", "Sinh Viên 1", "SV001", "0901111111"),
            [student2] = new(student2, "sv2@uit.edu.vn", "Sinh Viên 2", "SV002", "0902222222"),
            [student3] = new(student3, "sv3@uit.edu.vn", "Sinh Viên 3", "SV003", "0903333333")
        });

        var reader = TopicQueryReader.CreateInMemory(topics, regContract, studentReader);

        var result = await reader.GetMyTopicsAsync(
            new GetMyTopicsQuery(null, batchId, "Approved", registrationFilter, null, 1, 10),
            advisorId,
            isPrivileged: false,
            CancellationToken.None);

        Assert.Equal(expectedCount, result.TotalCount);
        Assert.Equal(expectedCount, result.Items.Count);

        if (expectedSingleStatus is not null)
        {
            var item = Assert.Single(result.Items);
            Assert.Equal(expectedSingleStatus, item.RegistrationStatus);
        }
    }

    [Fact]
    public async Task GetMyTopicsAsync_treats_group_with_zero_members_as_empty_and_null_group()
    {
        var advisorId = Guid.NewGuid();
        var topicId = Guid.NewGuid();
        var batchId = Guid.NewGuid();

        var topics = new List<Topic>
        {
            new()
            {
                Id = topicId,
                BatchId = batchId,
                AdvisorId = advisorId,
                TitleVi = "Đề tài có nhóm rỗng",
                Status = TopicStatus.Approved,
                StudentNumber = 2,
                CreatedAt = BaseTime
            }
        };

        var regContract = new FakeRegistrationContract(new Dictionary<Guid, TopicRegistrationContractDto>
        {
            [topicId] = new(Guid.NewGuid(), topicId, "Registered", BaseTime, [])
        });

        var reader = TopicQueryReader.CreateInMemory(topics, regContract, new FakeStudentInfoReader());

        var result = await reader.GetMyTopicsAsync(
            new GetMyTopicsQuery(null, null, null, null, null, 1, 10),
            advisorId,
            isPrivileged: false,
            CancellationToken.None);

        var item = Assert.Single(result.Items);
        Assert.Equal(0, item.RegisteredStudentsCount);
        Assert.Equal(2, item.RemainingSlots);
        Assert.Equal("Empty", item.RegistrationStatus);
        Assert.False(item.HasRegistration);
        Assert.True(item.IsAvailable);
        Assert.Null(item.Group);
    }

    [Fact]
    public async Task GetTopicTrackingDetailAsync_returns_registered_status_and_orders_students_by_joined_at()
    {
        var advisorId = Guid.NewGuid();
        var topicId = Guid.NewGuid();
        var batchId = Guid.NewGuid();

        var topics = new List<Topic>
        {
            new()
            {
                Id = topicId,
                BatchId = batchId,
                AdvisorId = advisorId,
                TitleVi = "Đề tài chi tiết",
                Status = TopicStatus.Published,
                StudentNumber = 2,
                CreatedAt = BaseTime
            }
        };

        var studentLater = Guid.NewGuid();
        var studentEarlier = Guid.NewGuid();

        var regContract = new FakeRegistrationContract(new Dictionary<Guid, TopicRegistrationContractDto>
        {
            [topicId] = new(
                Guid.NewGuid(),
                topicId,
                "Registered",
                BaseTime,
                [
                    new TopicMemberContractDto(studentLater, batchId, BaseTime.AddMinutes(10)),
                    new TopicMemberContractDto(studentEarlier, batchId, BaseTime.AddMinutes(1))
                ])
        });

        var studentReader = new FakeStudentInfoReader(new Dictionary<Guid, StudentInfoContractDto>
        {
            [studentEarlier] = new(studentEarlier, "first@uit.edu.vn", "Sinh Viên Vào Trước", "SV001", "0901"),
            [studentLater] = new(studentLater, "second@uit.edu.vn", "Sinh Viên Vào Sau", "SV002", "0902")
        });

        var reader = TopicQueryReader.CreateInMemory(topics, regContract, studentReader);

        var detail = await reader.GetTopicTrackingDetailAsync(topicId, CancellationToken.None);

        Assert.NotNull(detail);
        Assert.Equal("Full", detail.RegistrationStatus);
        Assert.True(detail.IsPublished);
        Assert.Equal(2, detail.RegisteredStudentsCount);
        Assert.Equal(0, detail.RemainingSlots);
        Assert.NotNull(detail.Group);
        Assert.Equal(2, detail.Group.Students.Count);
        // Must be ordered by JoinedAt ascending!
        Assert.Equal(studentEarlier, detail.Group.Students[0].StudentId);
        Assert.Equal(studentLater, detail.Group.Students[1].StudentId);
    }

    [Theory]
    [InlineData(2, 0, false, null, 0, 0, 2)]
    [InlineData(2, 1, false, null, 1, 0, 1)]
    [InlineData(2, 2, false, null, 2, 0, 0)]
    [InlineData(1, 1, false, null, 1, 0, 0)]
    [InlineData(2, 1, true, 1, 1, 1, 0)]
    [InlineData(2, 1, true, 0, 1, 0, 1)]
    [InlineData(2, 1, true, -1, 1, 0, 1)]
    [InlineData(2, 1, true, null, 1, 1, 0)]
    public async Task Public_catalog_separates_confirmed_members_and_live_reservations_without_waiting_for_cleanup(
        int capacity, int memberCount, bool pending, int? expiryMinutes,
        int expectedConfirmed, int expectedReserved, int expectedAvailable)
    {
        var topic = new Topic
        {
            Id = Guid.NewGuid(),
            BatchId = Guid.NewGuid(),
            AdvisorId = Guid.NewGuid(),
            TitleVi = "Public topic",
            Status = TopicStatus.Published,
            StudentNumber = capacity,
            CreatedAt = BaseTime
        };
        var members = Enumerable.Range(0, memberCount)
            .Select(_ => new TopicMemberContractDto(Guid.NewGuid(), topic.BatchId, BaseTime.AddDays(-1)))
            .ToList();
        if (pending)
            members.Add(new TopicMemberContractDto(Guid.NewGuid(), topic.BatchId, BaseTime.AddDays(-1),
                "Pending", expiryMinutes.HasValue ? BaseTime.AddMinutes(expiryMinutes.Value) : null));
        var registration = new TopicRegistrationContractDto(Guid.NewGuid(), topic.Id, "Registered", BaseTime, members);
        var reader = TopicQueryReader.CreateInMemory([topic],
            new FakeRegistrationContract(new Dictionary<Guid, TopicRegistrationContractDto> { [topic.Id] = registration }),
            new FakeStudentInfoReader(), new FixedTimeProvider(BaseTime));

        var page = await reader.GetAllTopicsAsync(new GetAllTopicsQuery(null, topic.BatchId, 1, 10));
        var item = Assert.Single(page.Items);
        Assert.Equal((int?)expectedConfirmed, item.ConfirmedStudentsCount);
        Assert.Equal((int?)expectedReserved, item.ReservedSlots);
        Assert.Equal((int?)expectedAvailable, item.AvailableSlots);
        var tracking = Assert.Single((await reader.GetMyTopicsAsync(
            new GetMyTopicsQuery(BatchId: topic.BatchId), topic.AdvisorId, false)).Items);
        Assert.Equal(expectedConfirmed, tracking.ConfirmedStudentsCount);
        Assert.Equal(expectedReserved, tracking.PendingConfirmationsCount);
        var detail = await reader.GetTopicTrackingDetailAsync(topic.Id, CancellationToken.None);
        Assert.NotNull(detail);
        Assert.Equal(expectedConfirmed, detail.ConfirmedStudentsCount);
        Assert.Equal(expectedReserved, detail.PendingConfirmationsCount);
        Assert.Equal(memberCount + (pending ? 1 : 0), registration.Members.Count);
        Assert.Null(item.ReviewNote);
        var json = System.Text.Json.JsonSerializer.Serialize(item);
        Assert.DoesNotContain(registration.GroupId.ToString(), json);
        foreach (var member in members) Assert.DoesNotContain(member.StudentId.ToString(), json);
    }

    [Fact]
    public async Task Public_catalog_does_not_invent_capacity_for_legacy_topics()
    {
        var topic = new Topic
        {
            Id = Guid.NewGuid(),
            BatchId = Guid.NewGuid(),
            AdvisorId = Guid.NewGuid(),
            TitleVi = "Legacy",
            Status = TopicStatus.Published,
            StudentNumber = null,
            CreatedAt = BaseTime
        };
        var reader = TopicQueryReader.CreateInMemory([topic], new FakeRegistrationContract(), new FakeStudentInfoReader());
        var result = await reader.GetAllTopicsAsync(new GetAllTopicsQuery(null, null, 1, 10));
        Assert.Null(Assert.Single(result.Items).AvailableSlots);
    }

    [Fact]
    public async Task Public_catalog_reads_advisor_names_once_for_only_the_current_published_page()
    {
        var advisorId = Guid.NewGuid();
        var missingAdvisor = Guid.NewGuid();
        var draftAdvisor = Guid.NewGuid();
        var offPageAdvisor = Guid.NewGuid();
        var topics = new[] { advisorId, advisorId, missingAdvisor, offPageAdvisor, draftAdvisor }
            .Select((id, index) => new Topic
            {
                Id = Guid.NewGuid(),
                BatchId = Guid.NewGuid(),
                AdvisorId = id,
                TitleVi = $"Topic {index}",
                CreatedAt = BaseTime.AddMinutes(-index),
                Status = index == 4 ? TopicStatus.Draft : TopicStatus.Published,
                StudentNumber = 2
            }).ToList();
        var names = new FakeAdvisorNameReader(advisorId);
        var reader = TopicQueryReader.CreateInMemory(topics, new FakeRegistrationContract(),
            new FakeStudentInfoReader(), advisorNameReader: names);
        using var cancellation = new CancellationTokenSource();
        var page = await reader.GetAllTopicsAsync(new GetAllTopicsQuery(null, null, 1, 3), cancellation.Token);

        Assert.Equal(1, names.Calls);
        Assert.Equal(cancellation.Token, names.Token);
        Assert.Equal(2, names.RequestedIds.Count);
        Assert.Contains(advisorId, names.RequestedIds);
        Assert.Contains(missingAdvisor, names.RequestedIds);
        Assert.Equal("Nguyễn Văn An", page.Items[0].AdvisorName);
        Assert.Equal("Nguyễn Văn An", page.Items[1].AdvisorName);
        Assert.Null(page.Items[2].AdvisorName);
        var json = System.Text.Json.JsonSerializer.Serialize(page.Items[0]);
        Assert.DoesNotContain("Email", json);
        Assert.DoesNotContain("PhoneNumber", json);
    }

    [Fact]
    public async Task Availability_sort_and_filter_compute_occupancy_lightweight_and_hydrate_registrations_only_for_paged_topics()
    {
        var advisorId = Guid.NewGuid();
        var t1 = new Topic { Id = Guid.NewGuid(), BatchId = Guid.NewGuid(), AdvisorId = advisorId, TitleVi = "Available 2 slots", Status = TopicStatus.Published, StudentNumber = 2, CreatedAt = BaseTime };
        var t2 = new Topic { Id = Guid.NewGuid(), BatchId = Guid.NewGuid(), AdvisorId = advisorId, TitleVi = "Available 1 slot A", Status = TopicStatus.Published, StudentNumber = 2, CreatedAt = BaseTime.AddMinutes(1) };
        var t3 = new Topic { Id = Guid.NewGuid(), BatchId = Guid.NewGuid(), AdvisorId = advisorId, TitleVi = "Available 1 slot B", Status = TopicStatus.Published, StudentNumber = 2, CreatedAt = BaseTime.AddMinutes(2) };
        var t4 = new Topic { Id = Guid.NewGuid(), BatchId = Guid.NewGuid(), AdvisorId = advisorId, TitleVi = "Full topic", Status = TopicStatus.Published, StudentNumber = 1, CreatedAt = BaseTime.AddMinutes(3) };

        var regMap = new Dictionary<Guid, TopicRegistrationContractDto>
        {
            [t2.Id] = new(Guid.NewGuid(), t2.Id, "InProgress", BaseTime, [new TopicMemberContractDto(Guid.NewGuid(), t2.BatchId, BaseTime)]),
            [t3.Id] = new(Guid.NewGuid(), t3.Id, "InProgress", BaseTime, [new TopicMemberContractDto(Guid.NewGuid(), t3.BatchId, BaseTime)]),
            [t4.Id] = new(Guid.NewGuid(), t4.Id, "InProgress", BaseTime, [new TopicMemberContractDto(Guid.NewGuid(), t4.BatchId, BaseTime)])
        };
        var contract = new FakeRegistrationContract(regMap);
        var reader = TopicQueryReader.CreateInMemory([t1, t2, t3, t4], contract, new FakeStudentInfoReader(), new FixedTimeProvider(BaseTime));

        // 1. GetAllTopicsAsync with availability=available & pageSize=1: uses lightweight occupancy counts only (0 full registration graph queries!).
        var availablePage = await reader.GetAllTopicsAsync(new GetAllTopicsQuery(null, null, PageNumber: 1, PageSize: 1, SortBy: "availableSlots", SortOrder: "desc", Availability: "available"));
        Assert.Equal(3, availablePage.TotalCount);
        Assert.Equal(t1.Id, Assert.Single(availablePage.Items).Id);
        Assert.Equal(1, contract.OccupancyCalls);
        Assert.Equal(0, contract.RegistrationBatchCalls);

        // 2. GetMyTopicsAsync with RegistrationStatus="Registered" (matches t2 & t3) & pageSize=1:
        //    filters all candidates via lightweight occupancy, then hydrates full registrations ONLY for the 1 paged topic!
        contract.ResetCounts();
        var myPage = await reader.GetMyTopicsAsync(new GetMyTopicsQuery(PageNumber: 1, PageSize: 1, RegistrationStatus: "Registered", SortBy: "createdAt", SortOrder: "desc"), advisorId, false);
        Assert.Equal(2, myPage.TotalCount);
        Assert.Equal(t3.Id, Assert.Single(myPage.Items).Id);
        Assert.Equal(1, contract.OccupancyCalls);
        Assert.Equal(1, contract.RegistrationBatchCalls);
        Assert.Equal([t3.Id], contract.LastRegistrationBatchIds);
    }

    [Fact]
    public async Task Pagination_with_extreme_page_number_returns_empty_page_without_overflow()
    {
        var advisorId = Guid.NewGuid();
        var topics = new List<Topic>
        {
            new() { Id = Guid.NewGuid(), BatchId = Guid.NewGuid(), AdvisorId = advisorId, TitleVi = "Published Topic", Status = TopicStatus.Published, StudentNumber = 2, CreatedAt = BaseTime }
        };
        var contract = new FakeRegistrationContract();
        var reader = TopicQueryReader.CreateInMemory(topics, contract, new FakeStudentInfoReader(), new FixedTimeProvider(BaseTime));

        var allPage = await reader.GetAllTopicsAsync(new GetAllTopicsQuery(null, null, PageNumber: int.MaxValue, PageSize: 20));
        Assert.Equal(1, allPage.TotalCount);
        Assert.Empty(allPage.Items);

        var availPage = await reader.GetAllTopicsAsync(new GetAllTopicsQuery(null, null, PageNumber: int.MaxValue, PageSize: 20, Availability: "available"));
        Assert.Equal(1, availPage.TotalCount);
        Assert.Empty(availPage.Items);

        var myPage = await reader.GetMyTopicsAsync(new GetMyTopicsQuery(PageNumber: int.MaxValue, PageSize: 20), advisorId, false);
        Assert.Equal(1, myPage.TotalCount);
        Assert.Empty(myPage.Items);
    }

    private sealed class FakeAdvisorNameReader(Guid advisorId) : IAdvisorNameReader
    {
        public int Calls { get; private set; }
        public List<Guid> RequestedIds { get; private set; } = [];
        public CancellationToken Token { get; private set; }
        public Task<IReadOnlyDictionary<Guid, string>> GetNamesByIdsAsync(
            IEnumerable<Guid> advisorIds, CancellationToken cancellationToken = default)
        {
            Calls++;
            RequestedIds = advisorIds.ToList();
            Token = cancellationToken;
            return Task.FromResult<IReadOnlyDictionary<Guid, string>>(
                new Dictionary<Guid, string> { [advisorId] = "Nguyễn Văn An" });
        }
    }

    private sealed class FixedTimeProvider(DateTime now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => new(now);
    }

    private sealed class FakeRegistrationContract(
        IReadOnlyDictionary<Guid, TopicRegistrationContractDto>? data = null) : IThesisRegistrationContract
    {
        private readonly IReadOnlyDictionary<Guid, TopicRegistrationContractDto> _data =
            data ?? new Dictionary<Guid, TopicRegistrationContractDto>();

        public int OccupancyCalls { get; private set; }
        public int RegistrationBatchCalls { get; private set; }
        public List<Guid> LastRegistrationBatchIds { get; private set; } = [];

        public void ResetCounts()
        {
            OccupancyCalls = 0;
            RegistrationBatchCalls = 0;
            LastRegistrationBatchIds = [];
        }

        public Task<IReadOnlyDictionary<Guid, TopicOccupancyContractDto>> GetOccupancyByTopicIdsAsync(
            IEnumerable<Guid> topicIds,
            DateTime nowUtc,
            CancellationToken cancellationToken = default)
        {
            OccupancyCalls++;
            var ids = topicIds.Distinct().ToArray();
            var result = new Dictionary<Guid, TopicOccupancyContractDto>();
            foreach (var id in ids)
            {
                if (_data.TryGetValue(id, out var reg))
                {
                    result[id] = new TopicOccupancyContractDto(
                        reg.Members.Count(m => m.ConfirmationStatus == "Confirmed"),
                        reg.Members.Count(m => m.ConfirmationStatus == "Pending"
                            && (!m.ConfirmationExpiresAtUtc.HasValue || m.ConfirmationExpiresAtUtc.Value > nowUtc)),
                        reg.Members.Count);
                }
            }

            return Task.FromResult<IReadOnlyDictionary<Guid, TopicOccupancyContractDto>>(result);
        }

        public Task<IReadOnlyDictionary<Guid, TopicRegistrationContractDto>> GetRegistrationsByTopicIdsAsync(
            IEnumerable<Guid> topicIds,
            CancellationToken cancellationToken = default)
        {
            RegistrationBatchCalls++;
            var ids = topicIds.Distinct().ToArray();
            LastRegistrationBatchIds = ids.ToList();
            var result = ids
                .Where(_data.ContainsKey)
                .ToDictionary(id => id, id => _data[id]);
            return Task.FromResult<IReadOnlyDictionary<Guid, TopicRegistrationContractDto>>(result);
        }

        public Task<TopicRegistrationContractDto?> GetRegistrationByTopicIdAsync(
            Guid topicId,
            CancellationToken cancellationToken = default)
        {
            _data.TryGetValue(topicId, out var dto);
            return Task.FromResult(dto);
        }

        public Task<AdvisorAssignStudentsContractResultDto> AssignStudentsByAdvisorAsync(
            Guid topicId,
            Guid actorUserId,
            bool isAdmin,
            IReadOnlyCollection<AdvisorStudentAssignmentInputDto> students,
            CancellationToken cancellationToken = default)
            => Task.FromResult(AdvisorAssignStudentsContractResultDto.Success(Guid.NewGuid(), topicId, Guid.NewGuid(), Array.Empty<Guid>()));

        public Task<AdvisorUnassignStudentsContractResultDto> UnassignStudentsByAdvisorAsync(
            Guid topicId,
            Guid actorUserId,
            bool isAdmin,
            CancellationToken cancellationToken = default)
            => Task.FromResult(AdvisorUnassignStudentsContractResultDto.Success());
    }

    private sealed class FakeStudentInfoReader(
        IReadOnlyDictionary<Guid, StudentInfoContractDto>? data = null) : IStudentInfoReader
    {
        private readonly IReadOnlyDictionary<Guid, StudentInfoContractDto> _data =
            data ?? new Dictionary<Guid, StudentInfoContractDto>();

        public Task<IReadOnlyDictionary<Guid, StudentInfoContractDto>> GetStudentsByIdsAsync(
            IEnumerable<Guid> studentIds,
            CancellationToken cancellationToken = default)
        {
            var result = studentIds
                .Distinct()
                .Where(_data.ContainsKey)
                .ToDictionary(id => id, id => _data[id]);
            return Task.FromResult<IReadOnlyDictionary<Guid, StudentInfoContractDto>>(result);
        }

        public Task<StudentInfoContractDto?> GetStudentByIdOrCodeAsync(
            Guid? studentId,
            string? userCode,
            CancellationToken cancellationToken = default)
        {
            if (studentId.HasValue && _data.TryGetValue(studentId.Value, out var byId))
            {
                return Task.FromResult<StudentInfoContractDto?>(byId);
            }

            if (!string.IsNullOrWhiteSpace(userCode))
            {
                var byCode = _data.Values.FirstOrDefault(s => string.Equals(s.UserCode, userCode.Trim(), StringComparison.OrdinalIgnoreCase));
                return Task.FromResult<StudentInfoContractDto?>(byCode);
            }

            return Task.FromResult<StudentInfoContractDto?>(null);
        }
    }
}
