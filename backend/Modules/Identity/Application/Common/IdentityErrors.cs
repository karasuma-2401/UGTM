namespace UGTM.Modules.Identity.Application.Common;

public static class IdentityErrors
{
    public static readonly Error StudentRoleConflict = Error.Validation(
        "Identity.StudentRoleConflict",
        "Vai trò Sinh viên không được kết hợp với vai trò khác.");

    public static readonly Error CannotBecomeStudent = Error.Validation(
        "Identity.CannotBecomeStudent",
        "Tài khoản đã có vai trò khác không được chuyển thành Sinh viên.");

    public static readonly Error InvalidCredentials = Error.Unauthorized(
        "Identity.InvalidCredentials",
        "Email, mã sinh viên hoặc mật khẩu không đúng.");

    public static readonly Error AccountPendingActivation = Error.Forbidden(
        "Identity.AccountPendingActivation",
        "Tài khoản chưa được kích hoạt.");

    public static readonly Error AccountSuspended = Error.Forbidden(
        "Identity.AccountSuspended",
        "Tài khoản đang bị tạm ngưng.");

    public static readonly Error AccountDisabled = Error.Forbidden(
        "Identity.AccountDisabled",
        "Tài khoản đã bị vô hiệu hóa.");

    public static readonly Error AccountLocked = Error.TooManyRequests(
        "Identity.AccountLocked",
        "Tài khoản đang bị khóa tạm thời. Vui lòng thử lại sau.");

    public static readonly Error DuplicateAccount = Error.Conflict(
        "Identity.DuplicateAccount",
        "Email hoặc mã sinh viên đã tồn tại.");

    public static readonly Error UserNotFound = Error.NotFound(
        "Identity.UserNotFound",
        "Không tìm thấy tài khoản.");

    public static readonly Error InvalidActivationToken = Error.Validation(
        "Identity.InvalidActivationToken",
        "Liên kết kích hoạt không hợp lệ hoặc đã hết hạn.");

    public static readonly Error InvalidOtp = Error.Validation(
        "Identity.InvalidOtp",
        "Mã xác thực không hợp lệ hoặc đã hết hạn.");

    public static readonly Error InvalidResetGrant = Error.Validation(
        "Identity.InvalidResetGrant",
        "Quyền đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.");

    public static readonly Error WeakPassword = Error.Validation(
        "Identity.WeakPassword",
        "Mật khẩu không đáp ứng chính sách bảo mật.");

    public static readonly Error CurrentPasswordIncorrect = Error.Validation(
        "Identity.CurrentPasswordIncorrect",
        "Mật khẩu hiện tại không đúng.");

    public static readonly Error InvalidSession = Error.Unauthorized(
        "Identity.InvalidSession",
        "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.");

    public static readonly Error SessionNotFound = Error.NotFound(
        "Identity.SessionNotFound",
        "Không tìm thấy phiên đăng nhập đang hoạt động.");

    public static readonly Error InvalidInput = Error.Validation(
        "Identity.InvalidInput",
        "Dữ liệu đầu vào không hợp lệ.");

    public static readonly Error InvalidRole = Error.Validation(
        "Identity.InvalidRole",
        "Vai trò người dùng không hợp lệ hoặc không được để trống.");

    public static readonly Error InvalidStatus = Error.Validation(
        "Identity.InvalidStatus",
        "Trạng thái tài khoản không hợp lệ.");

    public static readonly Error InvalidAccountGroup = Error.Validation(
        "Identity.InvalidAccountGroup",
        "Nhóm tài khoản không hợp lệ. Chỉ chấp nhận Student hoặc Staff.");

    public static readonly Error InvalidStatusTransition = Error.Validation(
        "Identity.InvalidStatusTransition",
        "Không thể chuyển đổi trạng thái tài khoản theo yêu cầu.");

    public static readonly Error InvalidPhoneNumber = Error.Validation(
        "Identity.InvalidPhoneNumber",
        "Số điện thoại không hợp lệ (yêu cầu định dạng 10 chữ số, ví dụ: 0901234567 hoặc +84901234567).");

    public static readonly Error InvalidImportFile = Error.Validation(
        "Identity.InvalidImportFile",
        "Tệp import phải là tệp Excel .xlsx hợp lệ, không rỗng và không vượt quá giới hạn cho phép.");

    public static readonly Error InvalidImportRole = Error.Validation(
        "Identity.InvalidImportRole",
        "Import tài khoản chỉ hỗ trợ vai trò Student hoặc Lecturer.");

    public static readonly Error ImportValidationFailed = Error.Validation(
        "Identity.ImportValidationFailed",
        "Tệp import có dữ liệu không hợp lệ. Không có tài khoản nào được tạo.");

    public static readonly Error RoleNotFound = Error.NotFound(
        "Identity.RoleNotFound",
        "Không tìm thấy vai trò người dùng.");

    public static readonly Error RoleAlreadyExists = Error.Conflict(
        "Identity.RoleAlreadyExists",
        "Vai trò người dùng đã tồn tại trong hệ thống.");

    public static readonly Error InvalidRoleName = Error.Validation(
        "Identity.InvalidRoleName",
        "Tên vai trò không được để trống, phải từ 2 đến 50 ký tự và không chứa ký tự đặc biệt không hợp lệ.");

    public static readonly Error InvalidPermission = Error.Validation(
        "Identity.InvalidPermission",
        "Một hoặc nhiều quyền được chọn không tồn tại hoặc không hợp lệ.");

    public static readonly Error CannotHideSystemRole = Error.Validation(
        "Identity.CannotHideSystemRole",
        "Không thể ẩn vai trò mặc định của hệ thống.");

    public static readonly Error CannotDeleteSystemRole = Error.Validation(
        "Identity.CannotDeleteSystemRole",
        "Không thể xóa vai trò mặc định của hệ thống.");

    public static readonly Error RoleInUse = Error.Conflict(
        "Identity.RoleInUse",
        "Không thể ẩn vai trò đang được gán cho người dùng.");

    public static readonly Error CannotDeleteRoleInUse = Error.Conflict(
        "Identity.RoleInUse",
        "Không thể xóa vai trò đang được gán cho người dùng.");

    public static readonly Error RoleAlreadyHidden = Error.Conflict(
        "Identity.RoleAlreadyHidden",
        "Vai trò này đã ở trạng thái ẩn.");

    public static readonly Error RoleNotHidden = Error.Conflict(
        "Identity.RoleNotHidden",
        "Vai trò này đang hiển thị, không ở trạng thái ẩn.");

    public static readonly Error RoleIsHidden = Error.Validation(
        "Identity.RoleIsHidden",
        "Vai trò đang bị ẩn. Vui lòng hiển thị lại vai trò trước khi thao tác.");

    public static readonly Error CannotRevokeAllAdminPermissions = Error.Validation(
        "Identity.CannotRevokeAllAdminPermissions",
        "Không thể gỡ bỏ toàn bộ quyền của vai trò Quản trị viên (Admin).");

    public static readonly Error CannotDisableLastAdmin = Error.Validation(
        "Identity.CannotDisableLastAdmin",
        "Không thể tạm ngưng hoặc vô hiệu hóa tài khoản Quản trị viên (Admin) đang hoạt động cuối cùng của hệ thống.");

    public static readonly Error CannotRemoveLastAdminRole = Error.Validation(
        "Identity.CannotRemoveLastAdminRole",
        "Không thể gỡ bỏ vai trò Quản trị viên (Admin) khỏi tài khoản Admin cuối cùng của hệ thống.");

    public static readonly Error AdminAlreadyExists = Error.Conflict(
        "Identity.AdminAlreadyExists",
        "Hệ thống đã có tài khoản Quản trị viên (Admin). Không thể khởi tạo thêm bằng cơ chế bootstrap.");

    public static readonly Error InvalidAuditLogFilter = Error.Validation(
        "Identity.InvalidAuditLogFilter",
        "Bộ lọc nhật ký hệ thống không hợp lệ.");

    public static readonly Error InvalidSort = Error.Validation(
        "Identity.InvalidSort",
        "Tham số sắp xếp không hợp lệ.");

    public static readonly Error CannotResetOwnPassword = Error.Validation(
        "Identity.CannotResetOwnPassword",
        "Không thể dùng chức năng quản trị để tự đặt lại mật khẩu của chính mình. Vui lòng sử dụng chức năng đổi mật khẩu cá nhân.");

    public static readonly Error CannotManageAdminPassword = Error.Forbidden(
        "Identity.CannotManageAdminPassword",
        "Chỉ tài khoản mang vai trò Quản trị viên (Admin) mới được đặt lại mật khẩu của tài khoản Admin khác.");

    public static readonly Error CannotResetPasswordForPendingAccount = Error.Validation(
        "Identity.CannotResetPasswordForPendingAccount",
        "Không thể đặt lại mật khẩu cho tài khoản đang ở trạng thái chờ kích hoạt (PendingActivation).");

    public static readonly Error InvalidPasswordResetMode = Error.Validation(
        "Identity.InvalidPasswordResetMode",
        "Chế độ đặt lại mật khẩu không hợp lệ (chỉ chấp nhận 'Custom' hoặc 'Generated').");

    public static readonly Error ReauthenticationFailed = Error.Validation(
        "Identity.ReauthenticationFailed",
        "Mật khẩu xác nhận của quản trị viên không đúng.");

    public static readonly Error PasswordChangeRequired = Error.Forbidden(
        "Identity.PasswordChangeRequired",
        "Tài khoản của bạn được yêu cầu đổi mật khẩu trước khi tiếp tục sử dụng hệ thống.");

    public static readonly Error PasswordMustDifferFromCurrent = Error.Validation(
        "Identity.PasswordMustDifferFromCurrent",
        "Mật khẩu mới không được trùng với mật khẩu hiện tại.");
}
