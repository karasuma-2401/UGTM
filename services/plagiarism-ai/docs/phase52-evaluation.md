# Phase 5.2 — Nhận diện diễn đạt lại và dịch thuật

## Kết luận

Thử nghiệm trên 40 cặp mới thuộc 10 chủ đề giúp phát hiện thêm một bản diễn đạt lại và giữ nguyên một cảnh báo sai. F1 tăng từ 76,47% lên 80%. Mới chỉ phát hiện 4/10 bản diễn đạt lại của nhóm này. Mẫu còn nhỏ và do trợ lý soạn, chưa có gán nhãn độc lập từ giảng viên. Giữ tính năng ở chế độ thử nghiệm.

## Các bước và dữ liệu

Đo với BGE-M3 và BGE reranker trên worker Azure khi rảnh. Dùng giao dịch Neon chỉ đọc để tính điểm từ vựng và kiểm tra hàng đợi. Không tạo job hay ghi báo cáo lên production. Mỗi ca cung cấp sẵn một cặp văn bản, nên kết quả không đo khả năng tìm nguồn chưa biết, giới hạn ba nguồn, cạnh tranh giữa ứng viên hoặc thời gian quét cả PDF.

Trên 48 cặp của hai nhóm Phase 5.1, 16 ca tương đồng bị bỏ sót. Tám ca không qua điều kiện xét điểm ban đầu, tám ca không qua bước xác minh bằng chứng. Không ca dương nào bị loại bởi bộ lọc mặc định trước reranker. Đánh số từ 1 theo thứ tự sinh mẫu.

| Bộ | Loại ở bước xét điểm | Loại ở bước xác minh | Phục hồi bằng chấm ngược |
|---|---|---|---|
| PDF | 1, 8, 10 | 4, 5, 7, 11, 20, 22 | 4, 5, 7, 20, 22 |
| Tự soạn Phase 5.1 | 1, 4, 10, 13, 16 | 2, 19 | 2, 19 |

Phương án đầu dùng mức điểm kết hợp linh hoạt hơn chỉ theo một chiều. Trên 48 cặp tự soạn thuộc 12 chủ đề mới, số phát hiện đúng vẫn là 16 nhưng số báo nhầm tăng từ 1 lên 2. Phương án đó đã được loại bỏ. Do đã xem kết quả, nhóm 48 cặp này trở thành dữ liệu phát triển. Sau khi chốt quy tắc hai chiều, dùng riêng nhóm cuối 40 cặp để kiểm tra.

## Cơ chế thử nghiệm

Biến môi trường worker `BIDIRECTIONAL_REVIEW_ENABLED` mặc định là `false`. Chỉ áp dụng cho nhánh heuristic. Giữ nguyên bộ lọc trước GPU, xếp hạng nguồn và đường xác minh cũ. Với cặp chưa đủ bằng chứng điểm cao, thử đảo vị trí văn bản trong reranker nếu đồng thời có đủ các điều kiện sau.

- Điểm từ vựng dưới 0,35, cosine từ 0,65 và reranker chiều đầu từ 0,72.
- Mỗi đoạn có ít nhất 8 từ tách bằng khoảng trắng và tỷ lệ độ dài không vượt 2 lần.
- Mỗi đoạn truy vấn chọn tối đa một ứng viên theo tích cosine và điểm reranker. Mỗi bài chỉ chấm thêm tối đa 32 cặp trong một lô.
- Cả hai chiều cần đạt 0,72 và ít nhất một chiều đạt 0,95.

Cặp bổ sung có `decision_source=semantic_review`, lưu điểm chiều ngược trong `feature_values.reverse_reranker_score`. Nếu hai ngôn ngữ được nhận diện khác nhau thì có thể hiện gợi ý chuyển ngữ. Không tạo vị trí tô sáng giả. Các cặp được giữ đi vào báo cáo và phép tính độ phủ hiện hành, nên có thể tăng tỷ lệ tương đồng. Cảnh báo không kết luận vi phạm. Lỗi suy luận ở lượt chấm ngược được ghi log và worker vẫn tiếp tục xử lý với kết quả cũ. Tắt cờ và khởi động lại worker để ngừng chấm thêm, không cần migration.

## Kết quả

| Bộ cặp | Diễn đạt lại | Bản dịch được phát hiện | Cảnh báo sai | F1 trước → sau |
|---|---:|---:|---:|---:|
| Dựa trên 8 câu từ PDF, 24 cặp | 3 → 6/8 | 4 → 6/8 | 0 → 0/8 | 60,87% → 85,71% |
| Tự soạn Phase 5.1, 24 cặp | 2 → 3/8 | 7 → 8/8 | 0 → 0/8 | 72% → 81,48% |
| Phát triển, 48 cặp | 5 → 7/12 | 11 → 12/12 | 1 → 1/24 | 78,05% → 86,36% |
| Kiểm tra cuối, 40 cặp | 3 → 4/10 | 10 → 10/10 | 1 → 1/20 | 76,47% → 80% |

Ba nhóm đầu dùng điểm GPU hai chiều làm tròn bốn chữ số thập phân để phát lại local. Nhóm PDF dùng đúng 8 câu kỹ thuật đã được phép và 24 câu đối chiếu tự soạn. Trên hai nhóm tự soạn đầu, mỗi nhóm có một bản dịch được phát hiện tương đồng nhưng chưa được gắn nhãn chuyển ngữ.

Nhóm kiểm tra cuối chạy trực tiếp trên worker bằng mã thử nạp trong bộ nhớ. TP 13 → 14, FP 1 → 1, TN 19 → 19, FN 7 → 6. Precision 92,86% → 93,33%, recall 65% → 70%. Cả 10 bản dịch đều có nhãn. Ca 2 về ổ sao lưu là báo nhầm còn tồn tại. Các ca 5, 25, 33 không vượt bước xét điểm và 1, 17, 29 không qua xác minh. Lượt mã hóa 50 câu phân biệt mất 23,006 giây, chấm thuận kèm kiểm tra hàng đợi mất 2,545 giây. Chấm thêm 3 cặp mất 0,413 giây trong một lượt. Không ngoại suy thành chi phí mỗi bài.

## Tái lập

Chạy từ thư mục dịch vụ. Các lệnh benchmark cần worker có kết nối tới dịch vụ suy luận và cấu hình database. Bộ so sánh chạy cả hai nhánh trên cùng điểm, độc lập với cờ bật chức năng của worker.

```sh
python -m pytest -c pytest.unit.ini
python -m scripts.phase52_benchmark --suite challenge
python -m scripts.phase52_benchmark --suite independent
python -m scripts.phase52_benchmark --suite validation
```

Nhóm `independent` là tên của bộ từng dùng để kiểm tra phương án đầu, nay là bộ phát triển. Chỉ chạy `--suite pdf --reviewed-pdfs data/batch-20261215/ready --allow-reviewed-excerpts` khi được phép gửi các câu tới dịch vụ suy luận. Để kiểm chứng trước khi bật rộng rãi cần bộ bài nộp mới có nguồn và nhãn do giảng viên xác nhận, đo cả độ phủ, báo nhầm và độ trễ trên toàn luồng.
