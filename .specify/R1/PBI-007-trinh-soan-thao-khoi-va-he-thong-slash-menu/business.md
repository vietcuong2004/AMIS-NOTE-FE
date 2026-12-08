# Đặc tả yêu cầu nghiệp vụ

## Trình soạn thảo khối và hệ thống Slash Menu

**PBI:** PBI-007  
**Vòng lặp:** R1

## 1. Mục đích

Là người dùng, tôi muốn gõ '/' để chèn các khối văn bản, đề mục, danh sách phân cấp, bảng và phương tiện để ghi chép phong phú.

**Mục tiêu:**

- Đặc tả đầy đủ hành vi hiện có của Trình soạn thảo khối và hệ thống Slash Menu phục vụ triển khai và kiểm thử chất lượng.

**Giá trị nghiệp vụ:** Đảm bảo năng lực Trình soạn thảo khối và hệ thống Slash Menu hoạt động ổn định, chính xác và nhất quán theo hiện trạng.

## 2. Nghiệp vụ

**Câu chuyện nghiệp vụ:** Là người dùng, tôi muốn gõ '/' để chèn các khối văn bản, đề mục, danh sách phân cấp, bảng và phương tiện để ghi chép phong phú.

**Hiện trạng:**

- Hệ thống hỗ trợ Slash Menu với các khối: Văn bản, Đề mục H1-H4, Bullet list, Numbered list (phân cấp 1.1.1.1), Checklist, Callout, Table, Media (Ảnh, Video, Âm thanh, File), Link, Mention và SlashCommandPreview.

**Khó khăn:**

- Nhu cầu nghiệp vụ đối với Trình soạn thảo khối và hệ thống Slash Menu cần được chuẩn hóa tài liệu chi tiết làm căn cứ kỹ thuật.

**Nhu cầu KH:**

- Đặc tả chi tiết bộ lệnh Slash Menu và hành vi các khối nội dung.

**Quy tắc nghiệp vụ:**

- BR-007 — Hành vi của Trình soạn thảo khối và Slash Menu phải tuân thủ đúng ràng buộc không gian, kiểm tra dữ liệu hợp lệ và duy trì tính toàn vẹn trạng thái.

## 3. Giải pháp phần mềm

**Vị trí áp dụng:**

- Màn hình ứng dụng MISA Note theo các luồng tương tác hiện có

### 3.1. Quy định xử lý

| Vị trí / thành phần | Thao tác | Dữ liệu / xử lý | Phản hồi | Quyền / quy tắc |
| --- | --- | --- | --- | --- |
| Màn hình ứng dụng MISA Note theo các luồng tương tác hiện có — Các thành phần giao diện đã được khảo sát và ghi nhận | Gõ '/' tại vị trí soạn thảo kích hoạt Slash Menu hiển thị danh mục lệnh, Tìm kiếm lệnh theo từ khóa và hiển thị preview cấu trúc khối khi hover, Chèn khối văn bản, đề mục H1–H4, danh sách đánh số phân cấp (Tab/Shift+Tab giới hạn 4 cấp), Chèn bảng biểu hỗ trợ thêm/xóa hàng cột (không cho xóa cột cuối cùng), Chèn hình ảnh, video, âm thanh, tệp đính kèm và nhắc đến người dùng | Dữ liệu được cập nhật đúng quy tắc lưu trữ phiên | Hệ thống phản hồi tức thời qua giao diện và thông báo | Áp dụng theo phân quyền không gian làm việc tương ứng, BR-007 |

**Phạm vi ảnh hưởng:**

- Tài liệu hóa hành vi hiện có của Trình soạn thảo khối và hệ thống Slash Menu

**Ngoài phạm vi:**

- Các thay đổi nghiệp vụ mới chưa được khảo sát

**Phụ thuộc:**

- PBI-001
