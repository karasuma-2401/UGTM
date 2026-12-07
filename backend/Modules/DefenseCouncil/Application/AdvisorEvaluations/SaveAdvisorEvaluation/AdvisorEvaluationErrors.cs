using UGTM.BuildingBlocks.Domain;

namespace UGTM.Modules.DefenseCouncil.Application.AdvisorEvaluations.SaveAdvisorEvaluation;

public static class AdvisorEvaluationErrors
{
    public static readonly Error InvalidRequest = Error.Validation(
        "AdvisorEvaluation.InvalidRequest", "Thông tin phiếu chấm của GVHD không hợp lệ.");
    public static readonly Error InvalidScore = Error.Validation(
        "AdvisorEvaluation.InvalidScore", "Điểm GVHD phải nằm trong khoảng từ 0 đến 10.");
    public static readonly Error InvalidComment = Error.Validation(
        "AdvisorEvaluation.InvalidComment", "Nhận xét GVHD phải có từ 1 đến 2000 ký tự.");
    public static readonly Error InvalidDecision = Error.Validation(
        "AdvisorEvaluation.InvalidDecision", "Quyết định duyệt không hợp lệ; từ chối phải có lý do và đồng ý không kèm lý do từ chối.");
    public static readonly Error AuthenticationRequired = Error.Unauthorized(
        "AdvisorEvaluation.AuthenticationRequired", "Bạn cần đăng nhập để chấm báo cáo cuối kỳ.");
    public static readonly Error AccessDenied = Error.Forbidden(
        "AdvisorEvaluation.AccessDenied", "Chỉ GVHD hiện được phân công hoặc Admin được chấm báo cáo cuối kỳ.");
    public static readonly Error FinalReportNotFound = Error.NotFound(
        "FinalReport.ReportNotFound", "Không tìm thấy báo cáo cuối kỳ.");
    public static readonly Error GroupNotFound = Error.NotFound(
        "FinalReport.GroupNotFound", "Không tìm thấy nhóm khóa luận.");
    public static readonly Error FileNotFound = Error.NotFound(
        "FinalReport.FileNotFound", "Không tìm thấy tệp báo cáo cuối kỳ đã được khóa để chấm.");
    public static readonly Error InvalidEvaluationState = Error.Conflict(
        "FinalReport.InvalidEvaluationState", "Báo cáo phải là InitialFinal đang ở trạng thái UnderEvaluation.");
    public static readonly Error InvalidGroupState = Error.Conflict(
        "FinalReport.InvalidGroupState", "Nhóm phải ở trạng thái đã nộp báo cáo cuối kỳ để GVHD chấm.");
    public static readonly Error ConcurrencyConflict = Error.Conflict(
        "FinalReport.ConcurrencyConflict", "Báo cáo hoặc nhóm vừa được thay đổi. Vui lòng tải lại và thử lại.");
    public static readonly Error VersionConflict = Error.Conflict(
        "AdvisorEvaluation.VersionConflict", "Phiếu chấm đã được thay đổi. Vui lòng tải lại trước khi cập nhật.");
    public static readonly Error AlreadyExists = Error.Conflict(
        "AdvisorEvaluation.AlreadyExists", "Phiếu chấm của GVHD đã tồn tại; cần cung cấp phiên bản hiện tại để cập nhật.");
    public static readonly Error NotFound = Error.NotFound(
        "AdvisorEvaluation.NotFound", "Không tìm thấy phiếu chấm của GVHD.");
    public static readonly Error Locked = Error.Conflict(
        "AdvisorEvaluation.Locked", "Phiếu chấm đã được duyệt và không thể chỉnh sửa.");
    public static readonly Error IdempotencyKeyReused = Error.Conflict(
        "AdvisorEvaluation.IdempotencyKeyReused", "Idempotency-Key này đã được dùng cho nội dung yêu cầu khác.");
    public static readonly Error LegacyRecordNeedsResolution = Error.Conflict(
        "AdvisorEvaluation.LegacyRecordNeedsResolution", "Phiếu chấm cũ chưa có liên kết báo cáo khóa; cần được xử lý riêng trước khi chấm.");

    public static readonly Error CriteriaRequired = Error.Validation(
        "AdvisorEvaluation.CriteriaRequired", "Danh sách tiêu chí đánh giá không được để trống.");
    public static readonly Error DuplicateCriteria = Error.Validation(
        "AdvisorEvaluation.DuplicateCriteria", "Có tiêu chí bị gửi trùng lặp trong yêu cầu đánh giá.");
    public static Error CriteriaNotFound(Guid criteriaId) => Error.Validation(
        "AdvisorEvaluation.CriteriaNotFound", $"Tiêu chí '{criteriaId}' không thuộc danh mục tiêu chí của đợt.");
    public static Error CriteriaScoreNegative(string criteriaName) => Error.Validation(
        "AdvisorEvaluation.CriteriaScoreNegative", $"Điểm tiêu chí '{criteriaName}' không được là số âm.");
    public static Error ScoreExceedsMaxScore(string criteriaName, decimal score, decimal maxScore) => Error.Validation(
        "AdvisorEvaluation.ScoreExceedsMaxScore", $"Điểm tiêu chí '{criteriaName}' ({score}) vượt quá điểm tối đa ({maxScore}).");
    public static Error MissingRequiredCriteria(string criteriaName) => Error.Validation(
        "AdvisorEvaluation.MissingRequiredCriteria", $"Chưa chấm đủ tiêu chí bắt buộc: '{criteriaName}'.");
    public static readonly Error NoConfirmedGroupMembers = Error.Conflict(
        "AdvisorEvaluation.NoConfirmedGroupMembers", "Nhóm đề tài chưa có sinh viên xác nhận tham gia để chấm điểm theo từng sinh viên.");
    public static Error StudentNotInGroup(Guid studentId) => Error.Validation(
        "AdvisorEvaluation.StudentNotInGroup", $"Sinh viên '{studentId}' không phải là thành viên đã xác nhận của nhóm đề tài này.");
    public static readonly Error MissingGroupStudentScores = Error.Validation(
        "AdvisorEvaluation.MissingGroupStudentScores", "Khi chấm điểm theo từng sinh viên, phải nhập đầy đủ điểm cho toàn bộ thành viên đã xác nhận của nhóm.");
}
