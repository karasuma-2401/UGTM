import { lazy } from 'react';
export { LoginPage } from '../features/auth/pages/LoginPage';

export const HomeEntry = lazy(() =>
  import('../features/landing/LandingPage').then((m) => ({ default: m.HomeEntry })),
);
export const LandingPage = lazy(() =>
  import('../features/landing/LandingPage').then((m) => ({ default: m.LandingPage })),
);
export const LibraryPage = lazy(() =>
  import('../features/library/LibraryPage').then((m) => ({ default: m.LibraryPage })),
);
export const ThesisDetailPage = lazy(() =>
  import('../features/library/ThesisDetailPage').then((m) => ({ default: m.ThesisDetailPage })),
);

export const ActivatePage = lazy(() =>
  import('../features/auth/pages/ActivatePage').then((m) => ({ default: m.ActivatePage })),
);
export const ForgotPasswordPage = lazy(() =>
  import('../features/auth/pages/ForgotPasswordPage').then((m) => ({
    default: m.ForgotPasswordPage,
  })),
);
export const OtpPage = lazy(() =>
  import('../features/auth/pages/OtpPage').then((m) => ({ default: m.OtpPage })),
);
export const ResetPasswordPage = lazy(() =>
  import('../features/auth/pages/ResetPasswordPage').then((m) => ({
    default: m.ResetPasswordPage,
  })),
);

export const DashboardPage = lazy(() =>
  import('../pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
export const ProfilePage = lazy(() =>
  import('../features/profile/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);

export const TopicReviewPage = lazy(() =>
  import('../features/topics/pages/TopicReviewPage').then((m) => ({ default: m.TopicReviewPage })),
);
export const TopicGuidancePage = lazy(() =>
  import('../features/topics/pages/TopicGuidancePage').then((m) => ({
    default: m.TopicGuidancePage,
  })),
);
export const StudentTopicCatalogPage = lazy(() =>
  import('../features/topics/pages/StudentTopicCatalogPage').then((m) => ({
    default: m.StudentTopicCatalogPage,
  })),
);
export const StudentRenameRequestPage = lazy(() =>
  import('../features/topics/pages/StudentRenameRequestPage').then((m) => ({
    default: m.StudentRenameRequestPage,
  })),
);
export const RenameReviewEntryPage = lazy(() =>
  import('../features/topics/pages/RenameReviewPage').then((m) => ({
    default: m.RenameReviewEntryPage,
  })),
);
export const RenameReviewPage = lazy(() =>
  import('../features/topics/pages/RenameReviewPage').then((m) => ({
    default: m.RenameReviewPage,
  })),
);

export const SyllabusSubmissionPage = lazy(() =>
  import('../features/thesis/pages/SyllabusSubmissionPage').then((m) => ({
    default: m.SyllabusSubmissionPage,
  })),
);
export const SyllabusReviewPage = lazy(() =>
  import('../features/thesis/pages/SyllabusReviewPage').then((m) => ({
    default: m.SyllabusReviewPage,
  })),
);
export const MidtermSubmissionPage = lazy(() =>
  import('../features/thesis/pages/MidtermSubmissionPage').then((m) => ({
    default: m.MidtermSubmissionPage,
  })),
);
export const MidtermReviewPage = lazy(() =>
  import('../features/thesis/pages/MidtermReviewPage').then((m) => ({
    default: m.MidtermReviewPage,
  })),
);
export const StudentMilestoneSubmissionPage = lazy(() =>
  import('../features/thesis/pages/StudentMilestoneSubmissionPage').then((m) => ({
    default: m.StudentMilestoneSubmissionPage,
  })),
);
export const AdvisorMilestoneSetupPage = lazy(() =>
  import('../features/thesis/pages/AdvisorMilestoneSetupPage').then((m) => ({
    default: m.AdvisorMilestoneSetupPage,
  })),
);
export const AdvisorMilestoneReviewPage = lazy(() =>
  import('../features/thesis/pages/AdvisorMilestoneReviewPage').then((m) => ({
    default: m.AdvisorMilestoneReviewPage,
  })),
);
export const FinalReportSubmissionPage = lazy(() =>
  import('../features/thesis/pages/FinalReportSubmissionPage').then((m) => ({
    default: m.FinalReportSubmissionPage,
  })),
);
export const StudentArchivalPage = lazy(() =>
  import('../features/thesis/pages/StudentArchivalPage').then((m) => ({
    default: m.StudentArchivalPage,
  })),
);
export const ArchivalReviewPage = lazy(() =>
  import('../features/thesis/pages/ArchivalReviewPage').then((m) => ({
    default: m.ArchivalReviewPage,
  })),
);
export const AdvisorArchivalPage = lazy(() =>
  import('../features/thesis/pages/AdvisorArchivalPage').then((m) => ({
    default: m.AdvisorArchivalPage,
  })),
);
export const CouncilSimilarityReportsPage = lazy(() =>
  import('../features/thesis/pages/CouncilSimilarityReportsPage').then((m) => ({
    default: m.CouncilSimilarityReportsPage,
  })),
);
export const LecturerGradingPage = lazy(() =>
  import('../features/thesis/pages/LecturerGradingPage').then((m) => ({
    default: m.LecturerGradingPage,
  })),
);

export const ReviewerAssignmentPage = lazy(() =>
  import('../features/councils/pages/ReviewerAssignmentPage').then((m) => ({
    default: m.ReviewerAssignmentPage,
  })),
);
export const CouncilApprovalPage = lazy(() =>
  import('../features/councils/pages/CouncilApprovalPage').then((m) => ({
    default: m.CouncilApprovalPage,
  })),
);
export const CouncilMinutesPage = lazy(() =>
  import('../features/councils/pages/CouncilMinutesPage').then((m) => ({
    default: m.CouncilMinutesPage,
  })),
);
export const ResultsEntryPage = lazy(() =>
  import('../features/councils/pages/ResultsEntryPage').then((m) => ({
    default: m.ResultsEntryPage,
  })),
);
export const CouncilGradingPage = lazy(() =>
  import('../features/councils/pages/CouncilGradingPage').then((m) => ({
    default: m.CouncilGradingPage,
  })),
);
export const CouncilMembersPage = lazy(() =>
  import('../features/councils/pages/CouncilMembersPage').then((m) => ({
    default: m.CouncilMembersPage,
  })),
);

export const IdentityLayout = lazy(() =>
  import('../features/identity/layouts/IdentityLayout').then((m) => ({
    default: m.IdentityLayout,
  })),
);
export const IdentityIndexRedirect = lazy(() =>
  import('../features/identity/layouts/IdentityLayout').then((m) => ({
    default: m.IdentityIndexRedirect,
  })),
);
export const UsersPage = lazy(() =>
  import('../features/identity/pages/UsersPage').then((m) => ({ default: m.UsersPage })),
);
export const RolePermissionPage = lazy(() =>
  import('../features/identity/pages/RolePermissionPage').then((m) => ({
    default: m.RolePermissionPage,
  })),
);
export const RoleManagementPage = lazy(() =>
  import('../features/identity/pages/RoleManagementPage').then((m) => ({
    default: m.RoleManagementPage,
  })),
);
export const AuditLogPage = lazy(() =>
  import('../features/audit/pages/AuditLogPage').then((m) => ({ default: m.AuditLogPage })),
);
export const ScoreConfigPage = lazy(() =>
  import('../features/academic/pages/ScoreConfigPage').then((m) => ({
    default: m.ScoreConfigPage,
  })),
);
export const PeriodPage = lazy(() =>
  import('../features/academic/pages/PeriodPage').then((m) => ({ default: m.PeriodPage })),
);
export const SchoolRosterPage = lazy(() =>
  import('../features/academic/pages/SchoolRosterPage').then((m) => ({
    default: m.SchoolRosterPage,
  })),
);
