# Customer References — Materials

## 1. Căn cứ lập hồ sơ

Người yêu cầu là đại diện nhóm UGTM. Nhóm xác nhận codebase đã chốt và dự án ở giai đoạn kiểm thử production. Phạm vi khảo sát được cố định tại commit `b6f6ddc98ed4ad5133bba7ce487cabcf575b3e96`.

Nguồn nghiệp vụ hiện hành của lần biên soạn là các luồng, điều kiện và cấu trúc được thực thi trong source. Đề tài mẫu quy định cách tổ chức sản phẩm nộp. Slide và tài liệu môn học hướng dẫn cách đặt mục tiêu, phân rã, mô tả tương tác và kiểm tra chất lượng yêu cầu.

## 2. Đề tài mẫu của giảng viên

Thư mục người dùng cung cấp mang tên “Sinh viên làm theo mẫu - Đề tài mẫu”, đề tài Watch Store Management Website. Các sản phẩm được vận dụng gồm Project's Scope, ba bảng BRD, Diagrams, Designs, List Description, View Description, DB Sheet, Presentation, Customer References, Meeting Minutes, Q&A và SRS. Trường thông tin của bảng được chuyển sang Markdown.

Mẫu SRS có Introduction, Use Case Overview theo tác nhân và Use Case Description. Từng chức năng có Sequence Flow, Activities Flow và Business Rules. Hồ sơ UGTM giữ các thành phần này cho mỗi Use Case.

## 3. Slide bài giảng

| Tệp trong bộ Slides bài giảng-20261207.zip | Cách vận dụng vào hồ sơ |
| --- | --- |
| Bài 1-2-3.pdf | Xác định vấn đề, các bên liên quan và phạm vi |
| Bài 4- Khám phá yêu cầu.pdf | Khảo sát tài liệu, xác định câu hỏi và điểm chưa đủ bằng chứng |
| Bài 5.pdf | Viết yêu cầu có điều kiện và khả năng kiểm tra |
| Bài 6.pdf | Rà tính nhất quán và quyết định cần làm rõ |
| Bài 7.pdf | Liên hệ mục tiêu với tác nhân và trách nhiệm |
| Bài 8.pdf | Phân rã và trình bày mô hình tương tác, kiểm tra yêu cầu |

## 4. Tài liệu tham khảo

| Tài liệu trong Tài liệu tham khảo-20261207.zip | Phần áp dụng |
| --- | --- |
| Requirements Engineering — From System Goals to UML Models | Mục tiêu, ranh giới và trách nhiệm tác nhân |
| Software Requirements, Third Edition | Scope, Use Case, chất lượng đặc tả và tiêu chí chấp nhận |
| Business Analysis Best Practices | Giá trị nghiệp vụ và các bên liên quan |
| Business Analysis for Practitioners — Practice Guide | Khám phá, xác nhận và quản lý quyết định |
| Requirements Engineering | Tính đầy đủ, nhất quán và kiểm chứng yêu cầu |
| BABOK v3 | Khai thác, hợp tác và làm rõ thay đổi |
| UML for the IT Business Analyst | Use Case, luồng hoạt động và tương tác theo tác nhân |

## 5. Nguồn khảo sát phần mềm

| Thành phần | Vị trí |
| --- | --- |
| Định tuyến giao diện | [router.tsx](../../../frontend/src/app/router.tsx) |
| Identity | [Source](../../../backend/Modules/Identity) |
| AcademicPeriods | [Source](../../../backend/Modules/AcademicPeriods) |
| TopicCatalog | [Source](../../../backend/Modules/TopicCatalog) |
| ThesisManagement | [Source](../../../backend/Modules/ThesisManagement) |
| DefenseCouncil | [Source](../../../backend/Modules/DefenseCouncil) |
| Notifications | [Source](../../../backend/Modules/Notifications) |
| Database chính | [Snapshot EF](../../../backend/Database.Migrations/Migrations/UGTMDbContextModelSnapshot.cs) |
| Khóa liên module | [CrossModuleForeignKeys](../../../backend/Database.Migrations/CrossModuleForeignKeys.cs) |
| SQL ngoài model EF | [Migrations](../../../backend/Database.Migrations/Migrations) |
| API và job AI | [main.py](../../../services/plagiarism-ai/app/main.py) |
| Tác vụ xử lý | [tasks.py](../../../services/plagiarism-ai/app/tasks.py) |
| SQL AI | [Migration SQL](../../../services/plagiarism-ai/sql) |
| Kiểm thử backend | [Test projects](../../../backend/tests) |
| Kiểm thử AI | [Tests](../../../services/plagiarism-ai/tests) |

## 6. Màn hình hiện thực

| View | Thành phần trong source |
| --- | --- |
| VIEW-01 — Đăng nhập | [Mở thành phần](../../../frontend/src/features/auth/pages/LoginPage.tsx) |
| VIEW-02 — Kích hoạt | [Mở thành phần](../../../frontend/src/features/auth/pages/ActivatePage.tsx) |
| VIEW-03 — Quên mật khẩu | [Mở thành phần](../../../frontend/src/features/auth/pages/ForgotPasswordPage.tsx) |
| VIEW-04 — Xác minh OTP | [Mở thành phần](../../../frontend/src/features/auth/pages/OtpPage.tsx) |
| VIEW-05 — Đặt mật khẩu mới | [Mở thành phần](../../../frontend/src/features/auth/pages/ResetPasswordPage.tsx) |
| VIEW-06 — Tổng quan | [Mở thành phần](../../../frontend/src/pages/DashboardPage.tsx) |
| VIEW-07 — Hồ sơ cá nhân | [Mở thành phần](../../../frontend/src/features/profile/pages/ProfilePage.tsx) |
| VIEW-08 — Sinh viên | [Mở thành phần](../../../frontend/src/features/identity/pages/UsersPage.tsx) |
| VIEW-09 — Nhân sự | [Mở thành phần](../../../frontend/src/features/identity/pages/UsersPage.tsx) |
| VIEW-10 — Vai trò | [Mở thành phần](../../../frontend/src/features/identity/pages/RoleManagementPage.tsx) |
| VIEW-11 — Quyền của vai trò | [Mở thành phần](../../../frontend/src/features/identity/pages/RolePermissionPage.tsx) |
| VIEW-12 — Nhật ký | [Mở thành phần](../../../frontend/src/features/audit/pages/AuditLogPage.tsx) |
| VIEW-13 — Đợt khóa luận | [Mở thành phần](../../../frontend/src/features/academic/pages/PeriodPage.tsx) |
| VIEW-14 — Danh sách trường | [Mở thành phần](../../../frontend/src/features/academic/pages/SchoolRosterPage.tsx) |
| VIEW-15 — Cấu hình điểm | [Mở thành phần](../../../frontend/src/features/academic/pages/ScoreConfigPage.tsx) |
| VIEW-16 — Đề tài hướng dẫn | [Mở thành phần](../../../frontend/src/features/topics/pages/TopicAdvisingPage.tsx) |
| VIEW-17 — Khoa thẩm định đề tài | [Mở thành phần](../../../frontend/src/features/topics/pages/TopicReviewPage.tsx) |
| VIEW-18 — Danh mục đề tài | [Mở thành phần](../../../frontend/src/features/topics/pages/StudentTopicCatalogPage.tsx) |
| VIEW-19 — Nộp đề cương | [Mở thành phần](../../../frontend/src/features/thesis/pages/SyllabusSubmissionPage.tsx) |
| VIEW-20 — Xét đề cương | [Mở thành phần](../../../frontend/src/features/thesis/pages/SyllabusReviewPage.tsx) |
| VIEW-21 — Lập mốc | [Mở thành phần](../../../frontend/src/features/thesis/pages/AdvisorMilestoneSetupPage.tsx) |
| VIEW-22 — Sinh viên nộp tiến độ | [Mở thành phần](../../../frontend/src/features/thesis/pages/StudentMilestoneSubmissionPage.tsx) |
| VIEW-23 — GVHD xét tiến độ | [Mở thành phần](../../../frontend/src/features/thesis/pages/AdvisorMilestoneReviewPage.tsx) |
| VIEW-24 — Nộp giữa kỳ | [Mở thành phần](../../../frontend/src/features/thesis/pages/MidtermSubmissionPage.tsx) |
| VIEW-25 — Xét giữa kỳ | [Mở thành phần](../../../frontend/src/features/thesis/pages/MidtermReviewPage.tsx) |
| VIEW-26 — Lập đơn đổi tên | [Mở thành phần](../../../frontend/src/features/topics/pages/StudentRenameRequestPage.tsx) |
| VIEW-27 — Duyệt đổi tên ba cấp | [Mở thành phần](../../../frontend/src/features/topics/pages/RenameReviewPage.tsx) |
| VIEW-28 — Nộp cuối kỳ | [Mở thành phần](../../../frontend/src/features/thesis/pages/FinalReportSubmissionPage.tsx) |
| VIEW-29 — Giảng viên chấm và phản biện | [Mở thành phần](../../../frontend/src/features/thesis/pages/LecturerGradingPage.tsx) |
| VIEW-30 — Phân công phản biện | [Mở thành phần](../../../frontend/src/features/councils/pages/ReviewerAssignmentPage.tsx) |
| VIEW-31 — Hồ sơ tương đồng Hội đồng | [Mở thành phần](../../../frontend/src/features/thesis/pages/CouncilSimilarityReportsPage.tsx) |
| VIEW-32 — Thành phần và lịch Hội đồng | [Mở thành phần](../../../frontend/src/features/councils/pages/CouncilMembersPage.tsx) |
| VIEW-33 — Phê duyệt Hội đồng | [Mở thành phần](../../../frontend/src/features/councils/pages/CouncilApprovalPage.tsx) |
| VIEW-34 — Chấm bảo vệ | [Mở thành phần](../../../frontend/src/features/councils/pages/CouncilGradingPage.tsx) |
| VIEW-35 — Biên bản bảo vệ | [Mở thành phần](../../../frontend/src/features/councils/pages/CouncilMinutesPage.tsx) |
| VIEW-36 — Sinh viên lưu chiểu | [Mở thành phần](../../../frontend/src/features/thesis/pages/StudentArchivalPage.tsx) |
| VIEW-37 — GVHD xác nhận lưu chiểu | [Mở thành phần](../../../frontend/src/features/thesis/pages/AdvisorArchivalPage.tsx) |
| VIEW-38 — Khoa nghiệm thu lưu chiểu | [Mở thành phần](../../../frontend/src/features/thesis/pages/ArchivalReviewPage.tsx) |
| VIEW-39 — Kết quả cá nhân | [Mở thành phần](../../../frontend/src/features/councils/pages/StudentResultsPage.tsx) |
| VIEW-40 — Kết quả quản lý | [Mở thành phần](../../../frontend/src/features/councils/pages/AcademicResultsPage.tsx) |
| VIEW-41 — Thư viện công khai | [Mở thành phần](../../../frontend/src/features/library/LibraryPage.tsx) |
| VIEW-42 — Chi tiết công trình | [Mở thành phần](../../../frontend/src/features/library/ThesisDetailPage.tsx) |
| VIEW-43 — Trang giới thiệu | [Mở thành phần](../../../frontend/src/features/landing/LandingPage.tsx) |

## 7. Nguồn cần bổ sung từ nhóm

Mã lớp, tên giảng viên, người rà và ký, biểu mẫu hoặc quy định đào tạo gốc, bản triển khai production đang kiểm thử và kết quả từng kịch bản cần do nhóm cung cấp. Bốn thành viên và mã sinh viên đã được đại diện nhóm xác nhận ngày 08/12/2026 và ghi ở bìa. Các thông tin còn mở được quản lý trong Q&A.

## Giao diện dịch vụ AI

| View | Thành phần source |
| --- | --- |
| AI-VIEW-01 — Khóa truy cập dịch vụ | [ApiKeyModal](../../../services/plagiarism-ai/frontend/src/components/ApiKeyModal.tsx) |
| AI-VIEW-02 — Quét tài liệu | [ScanTab](../../../services/plagiarism-ai/frontend/src/components/ScanTab.tsx) |
| AI-VIEW-03 — Báo cáo bằng chứng | [ReportTab](../../../services/plagiarism-ai/frontend/src/components/ReportTab.tsx) |
| AI-VIEW-04 — Kho nguồn | [CorpusTab](../../../services/plagiarism-ai/frontend/src/components/CorpusTab.tsx) |
| AI-VIEW-05 — Lịch sử công việc | [HistoryTab](../../../services/plagiarism-ai/frontend/src/components/HistoryTab.tsx) |
| AI-VIEW-06 — Thông tin hệ thống AI | [SystemTab](../../../services/plagiarism-ai/frontend/src/components/SystemTab.tsx) |
