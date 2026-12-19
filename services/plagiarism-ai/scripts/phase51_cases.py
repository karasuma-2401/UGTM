"""Locally reviewed examples. Source sentences stay out of version control.

A label describes whether the two claims have similar meaning, not misconduct.
The digest prefix and PDF page identify the original; fail closed on ambiguous text.
"""
import hashlib
import re
from pathlib import Path

import pymupdf

# digest prefix, page, sentence prefix, paraphrase, translation, bilingual hard negative
SAMPLES = [
    ("01df27de8a95050b", 36, "Khi User chấp nhận",
     "Lịch gọi được chốt theo thời điểm mà nghệ sĩ vừa đề nghị thay đổi, với điều kiện khách hàng đã đồng ý.",
     "The call is confirmed for the revised time proposed by the artist once the user accepts it.",
     "The user can see the artist's previous calls and the duration of each appointment."),
    ("024159e075c00171", 24, "Khi bắt đầu tạo máy chủ",
     "Bước khởi tạo cho phép chọn hệ điều hành cùng dung lượng lưu trữ và bộ xử lý của máy chủ.",
     "When creating a server, the user can select the processor, the storage capacity and the operating system.",
     "The server records the processor usage of each application in a log file every minute."),
    ("059239466bd3d4fa", 26, "Với hệ thống mà khóa luận",
     "Các vị trí tuyển dụng đã được công bố là những mục mà công cụ gợi ý của đề tài hướng đến.",
     "The items recommended by the system in this thesis are published job vacancies.",
     "The system ranks candidates for a job according to the date of their application."),
    ("06f095e787cac58c", 24, "Mô hình sẽ nhận dữ liệu",
     "Để vận hành xe, khối xử lý biến thông tin do các bộ phận tự hành cung cấp thành lệnh tác động lên phương tiện.",
     "The model converts input from the autonomous functions into signals for controlling the vehicle.",
     "The vehicle archives the signals from the autonomous functions for a later review by the driver."),
    ("09b78824a787092c", 29, "Với rất nhiều tính năng",
     "Việc phát triển dịch vụ phía máy chủ theo chuẩn REST trở nên thuận tiện nhờ các tiện ích mà NestJS cung cấp.",
     "The features of NestJS make it easy for developers to build backend applications and RESTful APIs.",
     "The team measured the response time of a NestJS service under an increasing number of API requests."),
    ("0ec61ad1fea9681d", 25, "Các phương pháp truyền thống",
     "Cách làm cũ vừa chậm vừa cần chuyên gia. Công cụ thông minh sẵn có lại ít chú trọng côn trùng gây hại mùa vụ hoặc còn bất tiện trên điện thoại.",
     "Traditional methods take time and expertise, while existing AI tools lack mobile optimization or a focus on insects in agriculture.",
     "The mobile application shows a map of the farms and a calendar of insect observations."),
    ("0f65a6b84ecf6760", 31, "Các khái niệm cơ bản trong DialogFlow",
     "Trong DialogFlow, việc nối lời yêu cầu của người dùng với thao tác mà chương trình cần thực hiện được biểu diễn bằng intent.",
     "An intent in DialogFlow maps the input of a user to the action performed by the software.",
     "The developer can export the names of all intents from a DialogFlow project to a spreadsheet."),
    ("136dbb83c9ccfeb6", 24, "Các mặt hàng có số lượng",
     "Mỗi xe chỉ chở được đến một giới hạn nhất định, còn tải của từng món hàng được biểu thị qua các đại lượng như trọng lượng.",
     "Each item has a quantity such as weight or volume, and each vehicle has a limit on the load it can carry.",
     "The cost of a delivery is calculated from the distance and the fuel consumption of the vehicle."),
]


def local_examples(root):
    files = {}
    for path in Path(root).glob("*.pdf"):
        with path.open("rb") as stream:
            digest = hashlib.file_digest(stream, "sha256").hexdigest()[:16]
        if digest in files:
            raise ValueError("Duplicate PDF digest prefix")
        files[digest] = path
    for digest, number, prefix, rewrite, translation, negative in SAMPLES:
        with pymupdf.open(files[digest]) as doc:
            text = " ".join(doc[number - 1].get_text().split())
        source, = [s for s in re.split(r"(?<=[.!?]) ", text) if s.startswith(prefix)]
        for kind, query, label in [("paraphrase", rewrite, 1), ("translation", translation, 1),
                                   ("bilingual_negative", negative, 0)]:
            yield "external", kind, query, source, label
