# Phase 6 — Đồng bộ khóa luận lưu chiểu

Khi khoa xác nhận lưu chiểu, UGTM dùng hàng đợi lập chỉ mục hiện có. Worker gửi mã nhóm lấy từ hồ sơ khi lập chỉ mục và khi quét. API và worker AI cần cập nhật trước backend UGTM và frontend. Dùng schema đã có đến migration 007.

## Quy tắc đối chiếu

- Nguồn và bài quét có cùng `document_family` dạng `ugtm-group-<UUID>` được loại khỏi đối chiếu với nhau. Hồ sơ cũ thiếu mã nhóm cần đối soát riêng. Không suy đoán nhóm từ tên tệp.
- Kiểm tra SHA-256 trong các nguồn đang hoạt động của cùng kho trước khi mã hóa và trong giao dịch ghi có khóa. Chỉ phát hiện tệp giống từng byte. Bản xuất PDF khác có thể có mã khác.
- Từ chối phiên bản lưu chiểu thấp hơn bản đang dùng của cùng khóa nguồn. Phiên bản cũ đã lưu vẫn giữ dữ liệu. Giới hạn dung lượng được kiểm tra lại trước khi ghi.
- Màn hình lưu chiểu hiển thị kết quả tác vụ, không phản ánh thay đổi trạng thái nguồn do quản trị viên thực hiện sau đó. Khi thiếu dung lượng, chỉ thử lại sau khi kiểm tra dung lượng thực tế. Khi xung đột nhóm hoặc phiên bản, kiểm tra hồ sơ gốc.

## Ngừng dùng một nguồn

Quản trị viên kiểm tra đúng môi trường và quyền truy cập cơ sở dữ liệu. Chạy từ thư mục dịch vụ để xem trước.

```sh
python -m scripts.deactivate_source --corpus uit_thesis --source-key <key> --version <version>
```

Đối chiếu SHA-256 với tệp cần loại rồi chạy lại cùng lệnh kèm `--apply-sha256 <sha256>`. Thao tác chỉ ngừng dùng phiên bản chỉ định cho truy vấn mới. Không tự bật phiên bản trước, xóa tệp trên MinIO, xóa embedding hay giải phóng dung lượng. Bản nộp mới vẫn có thể được lập chỉ mục. Nếu cần thay nguồn trùng, quản trị viên có thể thử lại hồ sơ bị chặn sau khi loại nguồn cũ.
