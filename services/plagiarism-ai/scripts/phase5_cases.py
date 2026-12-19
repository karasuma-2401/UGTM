"""Parallel examples written for diagnostic use, independent of the sealed test split.

Each topic contains a source, paraphrase, translation and a distinct claim with shared terms.
The first six topics are for calibration only. Do not pick thresholds using later topics.
"""
TOPICS = [
    ("Bộ nhớ đệm lưu kết quả truy vấn trong năm phút để giảm số lần truy cập cơ sở dữ liệu.",
     "Để hạn chế việc đọc cơ sở dữ liệu, hệ thống giữ câu trả lời trong cache suốt năm phút.",
     "The cache stores query results for five minutes to reduce the number of database accesses.",
     "Nhật ký truy vấn được lưu trong cơ sở dữ liệu để thống kê tỷ lệ sử dụng bộ nhớ đệm."),
    ("Hệ thống tưới chỉ mở van khi độ ẩm đất thấp hơn ngưỡng do người dùng thiết lập.",
     "Van cấp nước sẽ không hoạt động nếu đất chưa khô tới mức người trồng đã chọn.",
     "The irrigation system opens the valve only when soil moisture falls below the user-defined threshold.",
     "Người dùng có thể xem biểu đồ độ ẩm đất và lịch bảo trì van của hệ thống tưới."),
    ("Mỗi ảnh được chuyển sang thang xám trước khi thuật toán tìm đường biên của vật thể.",
     "Quá trình xác định ranh giới đối tượng bắt đầu bằng việc loại bỏ màu sắc khỏi từng ảnh.",
     "Each image is converted to grayscale before the algorithm detects the boundaries of the object.",
     "Thuật toán phân loại vật thể dựa trên màu sắc của ảnh và vị trí tâm của đường biên."),
    ("Mô hình dự báo lượng điện tiêu thụ trong ngày tiếp theo dựa trên nhiệt độ và lịch sử sử dụng.",
     "Nhiệt độ cùng dữ liệu dùng điện trước đây giúp ước lượng nhu cầu điện năng cho ngày mai.",
     "The model predicts electricity consumption for the next day using temperature and historical usage.",
     "Mô hình hiển thị lịch sử nhiệt độ trong ngày và chi phí sử dụng điện của từng phòng."),
    ("Khi kết nối mạng bị gián đoạn, ứng dụng lưu các thay đổi trên thiết bị rồi đồng bộ sau.",
     "Dữ liệu chỉnh sửa lúc ngoại tuyến được giữ cục bộ cho tới khi thiết bị có mạng trở lại.",
     "When the network connection is lost, the application stores changes on the device and synchronizes them later.",
     "Ứng dụng đo độ trễ kết nối mạng trên từng thiết bị để hiển thị trạng thái đồng bộ."),
    ("Nhóm nghiên cứu chia tập dữ liệu theo bệnh nhân để các ảnh của cùng một người không xuất hiện ở hai tập.",
     "Mọi hình chụp của một bệnh nhân được xếp chung vào một phần dữ liệu nhằm tránh rò rỉ giữa các tập.",
     "The researchers split the data by patient to prevent images of the same person from appearing in both sets.",
     "Nhóm nghiên cứu ghi nhận số lượng ảnh của từng bệnh nhân để tính dung lượng tập dữ liệu."),
    ("Máy chủ gom các yêu cầu trong khoảng hai giây rồi gửi một lần nhằm tiết kiệm băng thông.",
     "Việc chuyển cả lô yêu cầu sau mỗi hai giây giúp máy chủ giảm lưu lượng truyền đi.",
     "The server groups requests over two seconds and sends them together to save bandwidth.",
     "Máy chủ từ chối các yêu cầu vượt quá giới hạn băng thông được cấp cho từng tài khoản."),
    ("Ứng dụng đề xuất các tuyến xe buýt có ít lần chuyển tuyến nhất cho hành khách.",
     "Hành trình được gợi ý ưu tiên việc giảm số lần khách phải đổi xe buýt.",
     "The application recommends bus routes with the fewest transfers for passengers.",
     "Ứng dụng hiển thị số hành khách tối đa và giá vé cho các tuyến xe buýt."),
    ("Các bản ghi có cùng mã đơn hàng được hợp nhất trước khi tính tổng doanh thu theo tháng.",
     "Muốn thống kê doanh số hàng tháng, trước tiên phải gộp những dòng trùng định danh đơn hàng.",
     "Records with the same order identifier are merged before calculating monthly revenue.",
     "Mã đơn hàng được tạo từ tháng đặt hàng và số thứ tự của bản ghi trong ngày."),
    ("Hệ thống ưu tiên các tài liệu mới xuất bản khi hai kết quả có cùng điểm liên quan.",
     "Nếu mức độ phù hợp bằng nhau thì bài được công bố gần đây hơn sẽ đứng trước.",
     "The system gives priority to newer publications when two results have the same relevance score.",
     "Điểm liên quan của tài liệu được hiển thị bên cạnh tên nhà xuất bản trong danh sách kết quả."),
    ("Thiết bị gửi cảnh báo cho người chăm sóc nếu cảm biến không ghi nhận chuyển động trong mười phút.",
     "Sau mười phút liên tục không phát hiện hoạt động, bộ cảm biến sẽ báo cho người phụ trách chăm sóc.",
     "The device alerts the caregiver if the sensor detects no movement for ten minutes.",
     "Người chăm sóc có thể thay đổi âm lượng cảnh báo và vị trí của cảm biến chuyển động."),
    ("Mỗi phiên bản tài liệu được gắn một mã băm để phát hiện nội dung thay đổi sau khi nộp.",
     "Việc kiểm tra xem tệp đã nộp có bị sửa hay không dựa trên giá trị băm riêng của từng phiên bản.",
     "Each document version is assigned a hash to detect changes to its content after submission.",
     "Giao diện nộp tài liệu cho phép sao chép mã băm của phiên bản mới nhất vào bộ nhớ tạm."),
]


def examples():
    for i, (source, rewrite, english, negative) in enumerate(TOPICS):
        split = "calibration" if i < 6 else "holdout"
        vi, en = (source, english) if i % 2 else (english, source)
        for kind, query, reference, label in [
            ("copy", source, source, 1),
            ("paraphrase", rewrite, source, 1),
            ("translation", vi, en, 1),
            ("terminology", negative, source, 0),
            ("unrelated", TOPICS[(i + 1) % 6 + (i // 6) * 6][0], source, 0),
        ]:
            yield split, kind, query, reference, label
