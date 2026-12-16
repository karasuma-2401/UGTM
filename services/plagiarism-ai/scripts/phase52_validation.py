"""Second, frozen comparison after the initial threshold trial. No source documents."""
CASES = [
    ("Mỗi lần lưu tài liệu, ứng dụng tự động tạo một bản sao trên ổ đĩa dự phòng.",
     "Ổ đĩa thứ hai nhận một bản sao mới của tệp bất cứ khi nào người soạn ghi lại các thay đổi.",
     "Every time a document is saved, the application creates a copy on the backup drive.",
     "Ứng dụng cho phép chọn ổ đĩa dự phòng để lưu bản sao của tài liệu.",
     "The application displays the free space on the backup drive before saving a document."),
    ("Các phiếu khảo sát thiếu thông tin về độ tuổi bị loại trước khi phân tích kết quả.",
     "Chỉ những người đã khai tuổi trong bảng hỏi mới được đưa vào bước tổng hợp và phân tích.",
     "Survey forms without age information are removed before the results are analyzed.",
     "Kết quả khảo sát được phân tích theo từng nhóm độ tuổi của người điền phiếu.",
     "The survey asks for the age of each participant on the last page."),
    ("Khi xe đến gần giao lộ, hệ thống giảm tốc độ để đảm bảo an toàn cho người đi bộ.",
     "Nhằm bảo vệ khách bộ hành, phương tiện tự chạy chậm lại lúc sắp tới ngã tư.",
     "The system slows the vehicle as it approaches an intersection to protect pedestrians.",
     "Hệ thống ghi lại tốc độ xe và số người đi bộ tại mỗi giao lộ.",
     "The vehicle displays the distance to the nearest intersection on the dashboard."),
    ("Các đoạn ghi âm dài hơn một phút được tách thành các phần ngắn trước khi nhận dạng giọng nói.",
     "Để đưa âm thanh vào bộ nhận dạng, phần mềm chia nhỏ mọi bản thu vượt quá sáu mươi giây.",
     "Recordings longer than a minute are split into shorter segments before speech recognition.",
     "Hệ thống nhận dạng giọng nói thống kê số bản ghi âm dài hơn một phút.",
     "The speech recognition system marks the beginning of each word in the recording."),
    ("Khách hàng có thể đổi địa chỉ nhận hàng cho tới khi kiện hàng được bàn giao cho đơn vị vận chuyển.",
     "Người mua vẫn sửa được nơi giao nếu bên chuyển phát chưa tiếp nhận gói hàng.",
     "Customers can change the delivery address until the parcel is handed to the carrier.",
     "Khách hàng cần xác nhận địa chỉ nhận hàng trước khi thanh toán phí vận chuyển.",
     "The carrier sends the parcel number and delivery address to the customer by email."),
    ("Tín hiệu từ các cảm biến được lấy trung bình để hạn chế ảnh hưởng của nhiễu ngẫu nhiên.",
     "Mục đích của việc tính giá trị trung bình giữa các đầu đo là làm giảm sai lệch do nhiễu phát sinh ngẫu nhiên.",
     "The signals from the sensors are averaged to reduce the effect of random noise.",
     "Các cảm biến truyền tín hiệu về máy chủ theo khoảng thời gian ngẫu nhiên.",
     "The sensors record the average temperature of the room at random intervals."),
    ("Ảnh có chiều rộng vượt quá giới hạn được thu nhỏ mà vẫn giữ nguyên tỷ lệ giữa hai chiều.",
     "Với hình quá rộng, phần mềm giảm chiều dài và chiều rộng theo cùng một hệ số để tránh méo hình.",
     "Images wider than the limit are scaled down while preserving the original aspect ratio.",
     "Người dùng có thể xem chiều rộng và tỷ lệ của ảnh trước khi thu nhỏ.",
     "The editor allows users to set the maximum width of uploaded images."),
    ("Nếu số ghế trống không đủ cho cả nhóm thì hệ thống sẽ từ chối yêu cầu đặt chỗ.",
     "Việc giữ chỗ cho đoàn chỉ được chấp nhận khi mọi thành viên đều còn ghế.",
     "If there are too few seats for the entire group, the system rejects the booking request.",
     "Hệ thống hiển thị số ghế trống trước khi khách gửi yêu cầu đặt chỗ cho nhóm.",
     "The system sends a copy of the booking request to the group leader."),
    ("Hệ thống chỉ gửi thông báo cho những người đã đăng ký theo dõi chủ đề vừa cập nhật.",
     "Muốn nhận tin về thay đổi của một chủ đề, người dùng phải theo dõi chủ đề đó từ trước.",
     "The system notifies only the users who subscribed to the topic that was updated.",
     "Người dùng có thể xem thời gian cập nhật của các chủ đề đã đăng ký theo dõi.",
     "The system orders the subscribed topics by the date of the latest update."),
    ("Sau mỗi vòng huấn luyện, mô hình được đánh giá bằng một tập dữ liệu riêng không dùng để cập nhật trọng số.",
     "Kết thúc từng lượt học, nhóm đo hiệu quả trên những mẫu được để riêng và không tham gia vào quá trình điều chỉnh tham số.",
     "After each training epoch the model is evaluated on a separate dataset that is never used to update its weights.",
     "Kích thước tập dữ liệu huấn luyện quyết định số lần cập nhật trọng số trong mỗi vòng.",
     "The model saves a copy of its weights after every training epoch."),
]


def validation():
    for index, (source, rewrite, translated, control, other) in enumerate(CASES):
        yield "external", "paraphrase", rewrite, source, 1
        yield "external", "same_topic", control, source, 0
        for kind, text, label in [("translation", translated, 1), ("bilingual_negative", other, 0)]:
            q, s = (text, source) if index % 2 else (source, text)
            yield "external", kind, q, s, label
