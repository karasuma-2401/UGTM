# Phase 5 — Đánh giá bộ đối chiếu văn bản UGTM

Lượt đo ngày 15/12/2026 dùng worker Azure của Phase 3 khi không có tác vụ chờ hoặc đang xử lý. Cấu hình gồm BGE-M3, BGE-reranker-v2-m3, nhánh heuristic và 253 nguồn đang hoạt động. Các truy vấn Neon đặt giao dịch chỉ đọc. Không lưu nội dung khóa luận vào kết quả và không dùng lại tập test niêm phong.

## Đánh giá từng cặp khi biết trước nguồn

Bộ chẩn đoán tự soạn gồm 12 chủ đề, mỗi chủ đề có 3 cặp cùng nội dung và 2 cặp khác nội dung. Sáu chủ đề đầu dùng để thử ngưỡng, sáu chủ đề sau để chấm. Kết quả phản ánh quyết định đưa một cặp có sẵn vào diện rà soát. Không suy ra xác suất vi phạm, khả năng tìm nguồn chưa biết hay độ chính xác trên toàn bộ khóa luận.

| Nhóm chấm cuối | Cảnh báo / số cặp | Diễn giải |
| --- | ---: | --- |
| Nguyên văn | 6/6 | Tìm đủ |
| Diễn đạt lại | 5/6 | Bỏ sót một cặp |
| Dịch Anh–Việt và Việt–Anh | 6/6 | Nhận ra tương đồng, nhãn chuyển ngữ cũ chỉ hiện 0/6 |
| Chung thuật ngữ, khác ý | 0/6 | Không báo nhầm trong mẫu |
| Không liên quan | 0/6 | Không báo nhầm trong mẫu |

TP 17, FP 0, FN 1, TN 12. Precision 100%, recall 94,44%, F1 97,14%, tỷ lệ dương tính giả 0/12. Mẫu âm nhỏ và không có cặp âm song ngữ. Không dùng các tỷ lệ này để cam kết hiệu năng thực tế.

Trong tập hiệu chỉnh, cả bốn ngưỡng reranker 0,85 / 0,90 / 0,94 / 0,97 của nhánh không cần khớp từ vựng đều đạt TP 15, FP 1, FN 3, TN 11 và F1 88,24%. Giữ 0,94. Thời gian mã hóa 48 câu phân biệt là 34,508 giây. Chấm lại 60 cặp gồm một lần kiểm tra hàng đợi mất 4,009 giây. Đây là một lượt đo, không phải độ trễ quét một PDF.

## Tìm nguồn, trích dẫn và dung lượng

- Lấy tối đa một đoạn 300–900 ký tự cho mỗi nguồn theo thứ tự xác định, dùng chính văn bản và embedding đã lưu để tìm lại nguồn bằng truy vấn kết hợp. Trong 20 đoạn, đúng nguồn đầu tiên 12/20 và trong 5 nguồn trả về đầu tiên 19/20, tổng 1,29 giây. Thứ hạng tính theo dòng kết quả (có thể lặp nguồn). Phép thử không chạy bước xếp hạng lại hoặc lọc văn bản mẫu. Chưa xác định nguyên nhân của các trường hợp sai hạng.
- Kiểm thử cấu trúc trích dẫn trên 12 câu cho mỗi nhóm. Cả 48 ca cho kết quả mong đợi về khớp nguồn và cảnh báo thiếu dấu ngoặc kép. Bốn nhóm gồm trích đúng, sai tiêu đề nguồn, thiếu mục tham khảo và thiếu dấu trích nguyên văn. Không đánh giá mức độ nguồn thực sự hỗ trợ nhận định.
- Đo lại chênh lệch từ CSV lịch sử của 80 truy vấn với ef_search 100. Recall@50 từ 98,8% xuống 98,525% (giảm 0,275 điểm phần trăm), top 1 vẫn 80/80. Trung vị từ 14,3875 xuống 4,2825 ms. Chỉ mục giảm 341.000.192 byte. Đây là thử nghiệm chỉ mục riêng, không so trực tiếp với thứ hạng hỗn hợp nêu trên.

## Chạy lại

Trong thư mục dịch vụ với môi trường Python của dự án đã cấu hình, chạy bộ kiểm thử và phép đo offline.

```sh
python -m pytest -c pytest.unit.ini
python -m scripts.phase5_benchmark
python -m scripts.phase5_benchmark --halfvec-csv data/batch-20261215/halfvec-benchmark.csv
```

CSV là dữ liệu cục bộ tùy chọn. Lệnh dưới đây dùng tài nguyên mô hình và cần kết nối database. Chọn worker rảnh với cấu hình heuristic. Lệnh kiểm tra trạng thái tác vụ trước các bước chính nhưng không giữ chỗ độc quyền trên GPU.

```sh
python -m scripts.phase5_benchmark --worker --corpus uit_thesis
```

## Sau phép đo

Bản sửa local bổ sung gợi ý ở cấp đoạn nếu không có câu căn chỉnh, hai ngôn ngữ được nhận diện khác nhau và điểm dense ≥ 0,78 cùng reranker ≥ 0,94. Không thay đổi ngưỡng đối chiếu hoặc tạo vùng tô sáng giả. Kết quả Azure phía trên đo trước bản sửa. Cần đánh giá tiếp nhãn trên dữ liệu song ngữ độc lập có cả cặp cùng chủ đề nhưng khác ý, kiểm tra đoạn mẫu dùng chung và đo trên bài nộp có nguồn đã được giảng viên xác nhận.
