# Khóa ngoại và bội số quan hệ

Danh mục gồm 83 khai báo khóa ngoại trong snapshot tại mốc khảo sát. Mỗi quan hệ được vẽ trong hình chi tiết chứa bảng con. Cột bội số ghi số bản ghi cha mà một bản ghi con có thể tham chiếu và số con có thể gắn với một cha.

| Bảng cha | Bảng con | Cột FK của bảng con | Cha trên một con | Con trên một cha | DeleteBehavior (EF) |
| --- | --- | --- | --- | --- | --- |
| `academic.schedule_template_version` | `academic.kltn_batch` | `schedule_template_version_id` | 0..1 | 0..n | Restrict |
| `academic.score_weight_config` | `academic.score_component_config` | `config_id` | 1 | 0..n | Cascade |
| `academic.kltn_batch` | `academic.score_weight_config` | `batch_id` | 1 | 0..n | Restrict |
| `academic.kltn_batch` | `academic.stage` | `batch_id` | 1 | 0..n | Cascade |
| `academic.schedule_template_version` | `academic.stage_template_definition` | `template_version_id` | 1 | 0..n | Cascade |
| `identity.user` | `councils.advisor_evaluation` | `decision_by` | 0..1 | 0..n | Restrict |
| `identity.user` | `councils.advisor_evaluation` | `evaluated_by` | 0..1 | 0..n | Restrict |
| `thesis.final_report` | `councils.advisor_evaluation` | `final_report_id` | 0..1 | 0..n | Restrict |
| `thesis.student_group` | `councils.advisor_evaluation` | `group_id` | 1 | 0..1 | Cascade |
| `thesis.submission_file` | `councils.advisor_evaluation` | `submission_file_id` | 0..1 | 0..n | Restrict |
| `identity.user` | `councils.council` | `approved_by` | 0..1 | 0..n | SetNull |
| `academic.kltn_batch` | `councils.council` | `batch_id` | 1 | 0..n | Restrict |
| `councils.council` | `councils.council_assignment` | `council_id` | 1 | 0..n | Cascade |
| `thesis.student_group` | `councils.council_assignment` | `group_id` | 1 | 0..1 | Cascade |
| `councils.council` | `councils.council_member` | `council_id` | 1 | 0..n | Cascade |
| `identity.user` | `councils.council_member` | `user_id` | 1 | 0..n | Restrict |
| `councils.council_assignment` | `councils.council_minute` | `council_assignment_id` | 1 | 0..1 | Cascade |
| `identity.user` | `councils.council_minute` | `locked_by` | 0..1 | 0..n | SetNull |
| `identity.user` | `councils.council_minute` | `unlocked_by` | 0..1 | 0..n | SetNull |
| `councils.council_assignment` | `councils.council_score` | `council_assignment_id` | 1 | 0..n | Cascade |
| `councils.council_member` | `councils.council_score` | `council_member_id` | 1 | 0..n | Cascade |
| `councils.grading_criteria` | `councils.evaluation_detail` | `criteria_id` | 1 | 0..n | Restrict |
| `academic.kltn_batch` | `councils.grading_criteria` | `batch_id` | 1 | 0..n | Restrict |
| `identity.user` | `councils.reviewer_assignment` | `assigned_by` | 1 | 0..n | Restrict |
| `thesis.student_group` | `councils.reviewer_assignment` | `group_id` | 1 | 0..n | Cascade |
| `identity.user` | `councils.reviewer_assignment` | `reviewer_id` | 1 | 0..n | Restrict |
| `councils.reviewer_assignment` | `councils.reviewer_evaluation` | `assignment_id` | 1 | 0..1 | Restrict |
| `thesis.student_group` | `councils.score_summary` | `group_id` | 1 | 0..1 | Cascade |
| `identity.user` | `councils.score_summary` | `published_by` | 0..1 | 0..n | SetNull |
| `councils.score_summary` | `councils.score_summary_component` | `summary_id` | 1 | 0..n | Restrict |
| `councils.score_summary_revision` | `councils.score_summary_component` | `revision_id, summary_id` | 0..1 | 0..n | Restrict |
| `councils.score_summary` | `councils.score_summary_revision` | `summary_id` | 1 | 0..n | Restrict |
| `identity.user` | `identity.authentication_session` | `user_id` | 1 | 0..n | Restrict |
| `identity.user` | `identity.one_time_challenge` | `user_id` | 1 | 0..n | Cascade |
| `identity.refresh_token` | `identity.refresh_token` | `replaced_by_token_id` | 0..1 | 0..n | Restrict |
| `identity.authentication_session` | `identity.refresh_token` | `session_id` | 1 | 0..n | Cascade |
| `identity.permission` | `identity.role_permission` | `permission_id` | 1 | 0..n | Cascade |
| `identity.role` | `identity.role_permission` | `role_id` | 1 | 0..n | Cascade |
| `identity.role` | `identity.user_role` | `role_id` | 1 | 0..n | Cascade |
| `identity.user` | `identity.user_role` | `user_id` | 1 | 0..n | Cascade |
| `identity.user` | `notifications.device_registration` | `user_id` | 1 | 0..n | Cascade |
| `academic.kltn_batch` | `notifications.notification` | `academic_batch_id` | 0..1 | 0..n | SetNull |
| `identity.user` | `notifications.notification` | `recipient_id` | 1 | 0..n | Cascade |
| `notifications.notification` | `notifications.notification_delivery` | `notification_id` | 1 | 0..n | Cascade |
| `identity.user` | `notifications.notification_preference` | `user_id` | 1 | 0..n | Cascade |
| `thesis.student_group` | `thesis.final_report` | `group_id` | 1 | 0..n | Cascade |
| `thesis.final_report` | `thesis.final_report_plagiarism_scan` | `final_report_id` | 1 | 0..n | Cascade |
| `thesis.submission_file` | `thesis.final_report_plagiarism_scan` | `submission_file_id` | 1 | 0..n | Restrict |
| `identity.user` | `thesis.final_submission` | `advisor_confirmed_by` | 0..1 | 0..n | Restrict |
| `identity.user` | `thesis.final_submission` | `archived_confirmed_by` | 0..1 | 0..n | Restrict |
| `thesis.student_group` | `thesis.final_submission` | `group_id` | 1 | 0..1 | Restrict |
| `thesis.final_submission` | `thesis.final_submission_corpus_index` | `final_submission_id` | 1 | 0..n | Cascade |
| `thesis.final_submission_package` | `thesis.final_submission_corpus_index` | `package_id` | 1 | 0..n | Restrict |
| `thesis.submission_file` | `thesis.final_submission_corpus_index` | `submission_file_id` | 1 | 0..n | Restrict |
| `thesis.final_submission` | `thesis.final_submission_package` | `submission_id` | 1 | 0..n | Restrict |
| `thesis.final_submission_package` | `thesis.final_submission_package_file` | `package_id, submission_id, version_no` | 1 | 0..n | Restrict |
| `thesis.submission_file` | `thesis.final_submission_package_file` | `submission_file_id, entity_type, submission_id, version_no` | 1 | 0..n | Restrict |
| `thesis.final_submission_package` | `thesis.final_submission_review` | `package_id, submission_id, package_version_no` | 1 | 0..n | Restrict |
| `thesis.final_submission_package` | `thesis.final_submission_upload_attempt` | `committed_package_id` | 0..1 | 0..n | Restrict |
| `thesis.student_group` | `thesis.final_submission_upload_attempt` | `group_id` | 1 | 0..n | Restrict |
| `thesis.student_group` | `thesis.midterm_report` | `group_id` | 1 | 0..1 | Cascade |
| `identity.user` | `thesis.midterm_report` | `reviewed_by` | 0..1 | 0..n | SetNull |
| `identity.user` | `thesis.progress_milestone` | `created_by` | 1 | 0..n | Restrict |
| `thesis.student_group` | `thesis.progress_milestone` | `group_id` | 1 | 0..n | Cascade |
| `thesis.student_group` | `thesis.progress_report` | `group_id` | 1 | 0..n | Cascade |
| `thesis.progress_milestone` | `thesis.progress_report` | `milestone_id` | 1 | 0..n | Cascade |
| `thesis.progress_report` | `thesis.progress_report_version` | `progress_report_id` | 1 | 0..n | Cascade |
| `thesis.student_group` | `thesis.rename_request` | `group_id` | 1 | 0..n | Cascade |
| `academic.kltn_batch` | `thesis.review_gate_configuration` | `batch_id` | 1 | 0..n | Restrict |
| `identity.user` | `thesis.review_gate_configuration` | `created_by` | 1 | 0..n | Restrict |
| `identity.user` | `thesis.review_gate_configuration` | `updated_by` | 1 | 0..n | Restrict |
| `topics.topic` | `thesis.student_group` | `topic_id` | 1 | 0..n | Restrict |
| `academic.kltn_batch` | `thesis.student_group_member` | `batch_id` | 1 | 0..n | Restrict |
| `thesis.student_group` | `thesis.student_group_member` | `group_id` | 1 | 0..n | Cascade |
| `identity.user` | `thesis.student_group_member` | `invited_by_student_id` | 0..1 | 0..n | SetNull |
| `identity.user` | `thesis.student_group_member` | `student_id` | 1 | 0..n | Restrict |
| `identity.user` | `thesis.student_registration_penalty` | `student_id` | 1 | 0..n | Cascade |
| `identity.user` | `thesis.submission_file` | `uploaded_by` | 1 | 0..n | Restrict |
| `identity.user` | `thesis.submission_review` | `reviewed_by` | 1 | 0..n | Restrict |
| `thesis.student_group` | `thesis.syllabus` | `group_id` | 1 | 0..1 | Cascade |
| `identity.user` | `thesis.syllabus` | `reviewed_by` | 0..1 | 0..n | SetNull |
| `identity.user` | `topics.topic` | `advisor_id` | 1 | 0..n | Restrict |
| `academic.kltn_batch` | `topics.topic` | `batch_id` | 1 | 0..n | Restrict |

## Phân biệt khóa vật lý và liên kết nghiệp vụ

Một số trường như EntityId của tệp hoặc EvaluationId của chi tiết đánh giá dùng để nhận diện loại đối tượng và hồ sơ ở tầng ứng dụng. Danh mục chỉ vẽ quan hệ có khai báo HasForeignKey. Các ràng buộc về phiên bản, trạng thái, package và quyền được đọc cùng SRS.

Hai cột cùng chứa UUID chưa đủ để xác định một FK. Bảng tạo bằng SQL có định nghĩa riêng trong migration. Các trạng thái và chỉ mục duy nhất tiếp tục giới hạn cách dữ liệu được ghi.
