# Đặc tả yêu cầu nghiệp vụ

## Lưu trữ dữ liệu phiên và khởi tạo mockup

**PBI:** PBI-003  
**Vòng lặp:** R1

## 1. Mục đích

Là người dùng, tôi muốn dữ liệu tự động lưu trong phiên làm việc để không bị mất nội dung khi thao tác.

**Mục tiêu:**

- Đặc tả đầy đủ hành vi hiện có của Lưu trữ dữ liệu phiên và khởi tạo mockup phục vụ triển khai và kiểm thử chất lượng.

**Giá trị nghiệp vụ:** Đảm bảo năng lực Lưu trữ dữ liệu phiên và khởi tạo mockup hoạt động ổn định, chính xác và nhất quán theo hiện trạng.

## 2. Nghiệp vụ

**Câu chuyện nghiệp vụ:** Là người dùng, tôi muốn dữ liệu tự động lưu trong phiên làm việc để không bị mất nội dung khi thao tác.

**Hiện trạng:**

- Bộ nhớ RAM phiên duyệt web được triển khai qua memoryStorage mô phỏng interface Storage; INITIAL_DOCUMENTS và INITIAL_FOLDERS được nạp khi khởi tạo.

**Khó khăn:**

- Nhu cầu nghiệp vụ đối với Lưu trữ dữ liệu phiên và khởi tạo mockup cần được chuẩn hóa tài liệu chi tiết làm căn cứ kỹ thuật.

**Nhu cầu KH:**

- Đặc tả kiến trúc lưu trữ phiên client-side làm tiền đề tích hợp cơ chế đồng bộ CSDL.

**Quy tắc nghiệp vụ:**

- BR-003 — Hành vi của Lưu trữ dữ liệu trong bộ nhớ phiên phải tuân thủ đúng ràng buộc không gian, kiểm tra dữ liệu hợp lệ và duy trì tính toàn vẹn trạng thái.

## 3. Giải pháp phần mềm

**Vị trí áp dụng:**

- Màn hình ứng dụng MISA Note theo các luồng tương tác hiện có

### 3.1. Quy định xử lý

| Vị trí / thành phần | Thao tác | Dữ liệu / xử lý | Phản hồi | Quyền / quy tắc |
| --- | --- | --- | --- | --- |
| Màn hình ứng dụng MISA Note theo các luồng tương tác hiện có — Các thành phần giao diện đã được khảo sát và ghi nhận | Tự động lưu debounce mỗi khi người dùng gõ phím hoặc thay đổi khối, Khởi tạo dữ liệu mẫu mặc định khi truy cập ứng dụng lần đầu hoặc tải lại trang, Duy trì các khóa lưu trữ tài liệu, thư mục và vai trò người dùng trong phiên | Dữ liệu được cập nhật đúng quy tắc lưu trữ phiên | Hệ thống phản hồi tức thời qua giao diện và thông báo | Áp dụng theo phân quyền không gian làm việc tương ứng, BR-003 |

**Phạm vi ảnh hưởng:**

- Tài liệu hóa hành vi hiện có của Lưu trữ dữ liệu phiên và khởi tạo mockup

**Ngoài phạm vi:**

- Các thay đổi nghiệp vụ mới chưa được khảo sát
