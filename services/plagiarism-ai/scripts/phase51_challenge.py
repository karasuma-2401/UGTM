"""Fresh diagnostic topics, separate from tuning and the Phase 5 split."""

CASES = [
    ("Thư viện chỉ thu phí trả muộn từ ngày làm việc đầu tiên sau khi hết hạn mượn sách.",
     "Độc giả chưa bị phạt ngay lúc quá hạn. Phải tới buổi làm việc kế tiếp khoản tiền này mới bắt đầu được tính.",
     "The library starts charging a late fee on the first business day after the book is due.",
     "The library emails a reminder on the first business day after the book is due."),
    ("Những đơn hàng đã giao nhưng bị trả lại trong vòng một tuần sẽ không được cộng vào tiền thưởng của nhân viên.",
     "Khi khách hoàn món đồ trong bảy ngày kể từ lúc nhận, người bán mất quyền hưởng hoa hồng cho lần bán đó.",
     "Orders returned within a week of delivery are excluded from the employee bonus.",
     "Orders returned within a week of delivery are listed on the employee dashboard."),
    ("Sau ba lần đo liên tiếp vượt mức cho phép, bộ điều khiển sẽ tự tắt máy bơm.",
     "Một hay hai chỉ số bất thường chưa đủ làm bơm dừng. Đến lần thứ ba liền nhau cao hơn giới hạn thì thiết bị mới tự ngắt.",
     "The controller switches off the pump after three consecutive readings exceed the limit.",
     "The controller stores the last three readings for each pump in a file."),
    ("Nếu chuyến tàu bị hủy, hành khách được chuyển sang chuyến kế tiếp mà không phải trả thêm tiền.",
     "Vé của lượt chạy không thành có thể dùng ngay cho lượt ngay sau đó. Nhà ga không thu khoản chênh lệch nào.",
     "Passengers can take the next train at no additional cost if their train is cancelled.",
     "The station displays the departure time of the next train when a train is cancelled."),
    ("Bài nộp được tính đúng hạn nếu tệp cuối cùng tải lên thành công trước khi đồng hồ đếm ngược kết thúc.",
     "Thời điểm chọn tài liệu không quyết định việc trễ hạn. Điều quan trọng là lần truyền bản sau cùng đã hoàn tất khi vẫn còn thời gian.",
     "A submission is on time if the final file finishes uploading before the countdown ends.",
     "The countdown is shown beside the name of the final file during the upload."),
    ("Khi hai đội bằng điểm, đội có ít thẻ phạt hơn sẽ được xếp trên bảng tổng sắp.",
     "Số điểm chưa phân định được thứ tự thì thành tích kỷ luật quyết định. Bên nhận nhiều thẻ hơn xếp sau.",
     "When two teams have the same score, the team with fewer penalty cards ranks higher.",
     "The referee records the number of penalty cards for each team at the end of the match."),
    ("Với mỗi lô hàng, kho lấy ngẫu nhiên hai sản phẩm để kiểm tra trước khi nhập.",
     "Không phải mọi món đồ đều được xét duyệt riêng. Hai mẫu được chọn bằng cách bốc thăm trong từng đợt giao để kiểm định trước lúc tiếp nhận.",
     "The warehouse randomly selects two products from each batch for inspection before acceptance.",
     "The warehouse keeps two photographs of each batch after the inspection."),
    ("Phòng họp sẽ được mở lại cho người khác đăng ký nếu người đặt không đến sau mười lăm phút.",
     "Quyền giữ chỗ chỉ kéo dài một phần tư giờ kể từ lịch hẹn. Quá khoảng đó mà chủ cuộc họp vẫn vắng mặt thì người khác có thể đặt phòng.",
     "The room becomes available to others if the person who booked it has not arrived after fifteen minutes.",
     "The person who booked the room receives a reminder fifteen minutes before the meeting."),
]


def challenge():
    for i, (source, rewrite, translated, negative) in enumerate(CASES):
        yield "external", "paraphrase", rewrite, source, 1
        for kind, text, label in [("translation", translated, 1), ("bilingual_negative", negative, 0)]:
            query, reference = (source, text) if i % 2 else (text, source)
            yield "external", kind, query, reference, label
