# Đặc tả yêu cầu nghiệp vụ

## Tìm kiếm toàn cục Spotlight Search (Ctrl+K)

**PBI:** PBI-006  
**Vòng lặp:** R1

## 1. Mục đích

Là người dùng, tôi muốn nhấn Ctrl+K để tìm nhanh tài liệu theo tiêu đề và nội dung để truy xuất tức thời.

**Mục tiêu:**

- Đặc tả đầy đủ hành vi hiện có của Tìm kiếm toàn cục Spotlight Search (Ctrl+K) phục vụ triển khai và kiểm thử chất lượng.

**Giá trị nghiệp vụ:** Đảm bảo năng lực Tìm kiếm toàn cục Spotlight Search (Ctrl+K) hoạt động ổn định, chính xác và nhất quán theo hiện trạng.

## 2. Nghiệp vụ

**Câu chuyện nghiệp vụ:** Là người dùng, tôi muốn nhấn Ctrl+K để tìm nhanh tài liệu theo tiêu đề và nội dung để truy xuất tức thời.

**Hiện trạng:**

- Hệ thống hỗ trợ phím tắt toàn cục Ctrl+K mở SpotlightSearchModal, lọc tài liệu chưa xóa theo tiêu đề, tag và khối nội dung, hỗ trợ phím mũi tên.

**Khó khăn:**

- Nhu cầu nghiệp vụ đối với Tìm kiếm toàn cục Spotlight Search (Ctrl+K) cần được chuẩn hóa tài liệu chi tiết làm căn cứ kỹ thuật.

**Nhu cầu KH:**

- Chuẩn hóa đặc tả tính năng tìm kiếm nhanh Spotlight Search trên nền tảng desktop.

**Quy tắc nghiệp vụ:**

- BR-006 — Hành vi của Tìm kiếm toàn cục Spotlight Search phải tuân thủ đúng ràng buộc không gian, kiểm tra dữ liệu hợp lệ và duy trì tính toàn vẹn trạng thái.

## 3. Giải pháp phần mềm

**Vị trí áp dụng:**

- Màn hình ứng dụng MISA Note theo các luồng tương tác hiện có

### 3.1. Quy định xử lý

| Vị trí / thành phần | Thao tác | Dữ liệu / xử lý | Phản hồi | Quyền / quy tắc |
| --- | --- | --- | --- | --- |
| Màn hình ứng dụng MISA Note theo các luồng tương tác hiện có — Các thành phần giao diện đã được khảo sát và ghi nhận | Bắt sự kiện Ctrl+K hoặc Cmd+K mở modal tìm kiếm nhanh từ bất kỳ màn hình nào, Tìm kiếm thời gian thực theo tiêu đề, thẻ tag và nội dung các khối văn bản, Điều khiển lựa chọn kết quả bằng phím mũi tên lên/xuống và Enter để mở tài liệu, Loại bỏ các tài liệu trong thùng rác khỏi kết quả tìm kiếm | Dữ liệu được cập nhật đúng quy tắc lưu trữ phiên | Hệ thống phản hồi tức thời qua giao diện và thông báo | Áp dụng theo phân quyền không gian làm việc tương ứng, BR-006 |

**Phạm vi ảnh hưởng:**

- Tài liệu hóa hành vi hiện có của Tìm kiếm toàn cục Spotlight Search (Ctrl+K)

**Ngoài phạm vi:**

- Các thay đổi nghiệp vụ mới chưa được khảo sát

**Phụ thuộc:**

- PBI-001
