# Đặc tả yêu cầu nghiệp vụ

## Tạo, đổi tên, di chuyển và nhân bản tài liệu

**PBI:** PBI-001  
**Vòng lặp:** R1

## 1. Mục đích

Là người dùng, tôi muốn tạo, đổi tên, di chuyển và nhân bản tài liệu để quản lý các nội dung ghi chép cá nhân và công việc.

**Mục tiêu:**

- Đặc tả đầy đủ hành vi hiện có của Tạo, đổi tên, di chuyển và nhân bản tài liệu phục vụ triển khai và kiểm thử chất lượng.

**Giá trị nghiệp vụ:** Đảm bảo năng lực Tạo, đổi tên, di chuyển và nhân bản tài liệu hoạt động ổn định, chính xác và nhất quán theo hiện trạng.

## 2. Nghiệp vụ

**Câu chuyện nghiệp vụ:** Là người dùng, tôi muốn tạo, đổi tên, di chuyển và nhân bản tài liệu để quản lý các nội dung ghi chép cá nhân và công việc.

**Hiện trạng:**

- Hệ thống hiện quản lý danh sách Document trong RAM qua memoryStorage; hỗ trợ tạo ở gốc hoặc thư mục, đổi tên qua modal hoặc tiêu đề, di chuyển qua MoveModal và nhân bản bản ghi.

**Khó khăn:**

- Nhu cầu nghiệp vụ đối với Tạo, đổi tên, di chuyển và nhân bản tài liệu cần được chuẩn hóa tài liệu chi tiết làm căn cứ kỹ thuật.

**Nhu cầu KH:**

- Chuẩn hóa tài liệu nghiệp vụ và đặc tả kịch bản kiểm thử cho toàn bộ vòng đời tài liệu làm căn cứ phát triển backend.

**Quy tắc nghiệp vụ:**

- BR-001 — Hành vi của Quản lý vòng đời tài liệu phải tuân thủ đúng ràng buộc không gian, kiểm tra dữ liệu hợp lệ và duy trì tính toàn vẹn trạng thái.

## 3. Giải pháp phần mềm

**Vị trí áp dụng:**

- Màn hình ứng dụng MISA Note theo các luồng tương tác hiện có

### 3.1. Quy định xử lý

| Vị trí / thành phần | Thao tác | Dữ liệu / xử lý | Phản hồi | Quyền / quy tắc |
| --- | --- | --- | --- | --- |
| Màn hình ứng dụng MISA Note theo các luồng tương tác hiện có — Các thành phần giao diện đã được khảo sát và ghi nhận | Tạo tài liệu tại gốc không gian hoặc trong thư mục đích (qua nút + hoặc phím tắt Ctrl+Alt+N), Đổi tên tài liệu qua hộp thoại RenameDialog hoặc gõ trực tiếp tiêu đề trong editor, Di chuyển tài liệu sang thư mục khác hoặc chuyển giữa Cá nhân/Công ty qua MoveModal, Nhân bản tài liệu thành bản sao độc lập mang ID mới | Dữ liệu được cập nhật đúng quy tắc lưu trữ phiên | Hệ thống phản hồi tức thời qua giao diện và thông báo | Áp dụng theo phân quyền không gian làm việc tương ứng, BR-001 |

**Phạm vi ảnh hưởng:**

- Tài liệu hóa hành vi hiện có của Tạo, đổi tên, di chuyển và nhân bản tài liệu

**Ngoài phạm vi:**

- Các thay đổi nghiệp vụ mới chưa được khảo sát
