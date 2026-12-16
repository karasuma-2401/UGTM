# Phase 5.1 — Kiểm tra thứ hạng nguồn và nhãn chuyển ngữ

Đo thử trên worker Azure với cấu hình suy luận của Phase 3, giao dịch Neon chỉ đọc. Bản thử được nạp vào tiến trình riêng. Không thay đổi dữ liệu, chỉ mục, bộ lọc hay ngưỡng của dịch vụ đang chạy.

## Tìm lại đoạn có sẵn

Lấy một đoạn dài 300–900 ký tự và embedding đã lưu cho mỗi nguồn. Đo truy vấn kết hợp trước bước lọc đoạn mẫu và chấm lại bằng GPU. Hai phiên bản dùng cùng dữ liệu, giới hạn 5 dòng cho mỗi truy vấn. Một tài liệu có thể xuất hiện nhiều lần. “Đúng tài liệu” nghĩa là trùng khóa nguồn đã lấy mẫu. “Đúng nội dung” nghĩa là văn bản giống hệt.

| Mẫu | Bản | Đúng tài liệu đầu | Đúng tài liệu trong 5 dòng | Đúng nội dung đầu | Thời gian cả nhóm |
|---|---|---:|---:|---:|---:|
| 20 nguồn cũ | Phase 3 | 12 | 19 | 12 | 1,026 s |
| 20 nguồn cũ | Phase 5.1 | 19 | 19 | 20 | 1,034 s |
| 20 nguồn mới, sau trang 15 và chunk 20 | Phase 3 | 17 | 20 | 15 | 3,470 s |
| 20 nguồn mới, sau trang 15 và chunk 20 | Phase 5.1 | 20 | 20 | 20 | 1,199 s |

Mỗi nhóm chỉ đo một lần, bản cũ chạy trước. Cache có thể ảnh hưởng thời gian. Không suy ra tốc độ cải thiện hay khả năng tìm lại bài diễn đạt khác từ phép đo này.

### Vì sao 8 tài liệu không đứng đầu

Số thứ tự theo truy vấn gốc của Phase 5. Để xem ứng viên bị loại, mở rộng giới hạn hợp nhất lên 24 dòng trong lượt chẩn đoán. Sáu đoạn bị bộ lọc nội dung mẫu nhận diện, nên đây không nhất thiết là lỗi mà giảng viên nhìn thấy.

| Mẫu | Hạng tài liệu | Hạng các đoạn giống hệt | Bộ lọc đánh dấu mẫu |
|---:|---:|---|---|
| 2 | 2 | 2 | Có |
| 3 | 4 | 4 | Có |
| 5 | 2 | 2 | Không |
| 7 | 4 | 4 | Có |
| 10 | 2 | 2 | Có |
| 13 | 2 | 2 | Có |
| 15 | 13 | 2, 4, 6, 9, 12, 13, 15, 18 | Không |
| 18 | 2 | 2, 4 | Có |

Các mẫu 2, 5, 10, 13 và 18 có điểm RRF của nguồn đứng đầu bằng điểm của ứng viên trùng nội dung ở hạng hai. Ở mẫu 3 và 7, nguồn khác được điểm hợp nhất cao hơn. Tìm kiếm theo từ khóa chọn lọc có thể bỏ qua một đoạn mà nhánh vector xếp cao. Bản mới ưu tiên khớp nguyên văn trong tập ứng viên trước khi cắt danh sách, sau đó dùng điểm RRF và mã đoạn để phân xử. Không mở rộng sang nguồn đã loại. Trường hợp 15 vẫn thiếu đúng tài liệu trong top 5 vì cả 5 dòng đều trùng nguyên văn. Không đủ căn cứ xác định tác giả gốc từ thứ tự này.

## Thử nghiệm với nguồn đã biết

Trong 6 cặp dịch của bộ cũ, nhãn hiển thị từ 0/6 ở Phase 3 lên 4/6 khi thêm gợi ý cấp đoạn và 6/6 khi mở rộng danh sách từ chức năng tiếng Anh. Đây là số đo hồi quy sau khi đã quan sát lỗi. F1 phát hiện tương đồng trên 30 cặp cũ không đổi (97,14%).

Bộ tự soạn mới có 8 chủ đề khác, mỗi chủ đề có một cách diễn đạt phức tạp, một bản dịch và một phát biểu khác nghĩa cùng chủ đề ở ngôn ngữ kia. Phát hiện 2/8 bản diễn đạt, 7/8 bản dịch, gắn nhãn chuyển ngữ 6/8, báo nhầm 0/8 câu đối chứng. TP 9, FP 0, FN 7, TN 8. Precision 100%, recall 56,25%, F1 72%. Lượt chấm kết hợp với bộ cũ mã hóa 80 câu phân biệt trong 106,678 s, kiểm tra trạng thái và chấm lại trong 2,905 s.

### Mẫu từ PDF

Chọn 8 câu tại các trang xác định trong 8 PDF bằng tiền tố SHA-256, số trang và cụm từ đầu câu. Mỗi câu có ba đối chiếu do trợ lý soạn và gán nhãn theo ý nghĩa. Chưa có thẩm định độc lập của giảng viên. Ở local, chỉ tính căn chỉnh câu thì tìm được 2/8 bản diễn đạt và 0/8 bản dịch, không khớp 8 câu khác ý.

Lượt GPU riêng chỉ nhận 8 câu gốc cùng 24 câu đối chiếu được phép, không nhận PDF hay tên sinh viên. Mã hóa 32 câu trong 1,967 s, kiểm tra hàng đợi và chấm lại trong 0,790 s.

| Nhóm từ PDF | Kết quả |
|---|---:|
| Diễn đạt khác | 3/8 phát hiện |
| Bản dịch | 4/8 phát hiện, cả 4 có nhãn |
| Đối chứng song ngữ khác ý | 0/8 báo nhầm |

TP 7, FP 0, FN 9, TN 8. Precision 100%, recall 43,75%, F1 60,87%. Mẫu đối chứng nhỏ. Đây là phép thử chấm một cặp đã cho sẵn, không đo toàn bộ luồng tải tài liệu, chia đoạn, tìm nguồn và ra báo cáo. Cần phân tích các trường hợp bỏ sót theo từng bước trên dữ liệu mới trước khi cân nhắc đổi ngưỡng. Không dùng các nhóm đã xem kết quả này làm bộ chấm mù.

## Cách chạy lại

Từ thư mục dịch vụ, dùng môi trường đã cấu hình. Hai lệnh đầu dùng Neon và lệnh thứ hai gọi mô hình. Lệnh cuối chỉ xử lý PDF cục bộ.

```sh
python -m scripts.audit_source_ranking
python -m scripts.phase5_benchmark --worker --challenge
python -m scripts.phase5_benchmark --reviewed-pdfs data/batch-20261215/ready
```

Để so hai phiên bản, chạy phép đo xếp hạng trên mỗi phiên bản với cùng ảnh chụp dữ liệu. Chỉ dùng thêm `--worker --allow-reviewed-excerpts` với bộ PDF nếu được phép gửi trích đoạn tới dịch vụ suy luận. Không đưa file gốc hoặc dữ liệu riêng vào Git.
