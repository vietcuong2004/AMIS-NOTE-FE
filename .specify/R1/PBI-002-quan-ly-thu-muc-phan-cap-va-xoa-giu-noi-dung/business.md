# Đặc tả yêu cầu nghiệp vụ

## Quản lý thư mục phân cấp và xóa giữ nội dung

**PBI:** PBI-002  
**Vòng lặp:** R1

## 1. Mục đích

Là người dùng, tôi muốn tạo thư mục phân cấp nhiều tầng và xóa an toàn giữ nội dung con để tổ chức dữ liệu gọn gàng.

**Mục tiêu:**

- Đặc tả đầy đủ hành vi hiện có của Quản lý thư mục phân cấp và xóa giữ nội dung phục vụ triển khai và kiểm thử chất lượng.

**Giá trị nghiệp vụ:** Đảm bảo năng lực Quản lý thư mục phân cấp và xóa giữ nội dung hoạt động ổn định, chính xác và nhất quán theo hiện trạng.

## 2. Nghiệp vụ

**Câu chuyện nghiệp vụ:** Là người dùng, tôi muốn tạo thư mục phân cấp nhiều tầng và xóa an toàn giữ nội dung con để tổ chức dữ liệu gọn gàng.

**Hiện trạng:**

- Hệ thống hỗ trợ tạo thư mục lồng nhau, kiểm tra validateFolderParent chống vòng lặp, di chuyển cây thư mục và xóa an toàn bằng deleteFolderAndReassign.

**Khó khăn:**

- Nhu cầu nghiệp vụ đối với Quản lý thư mục phân cấp và xóa giữ nội dung cần được chuẩn hóa tài liệu chi tiết làm căn cứ kỹ thuật.

**Nhu cầu KH:**

- Chuẩn hóa đặc tả quản lý cây thư mục phân cấp và giải thuật xóa giữ dữ liệu con.

**Quy tắc nghiệp vụ:**

- BR-002 — Hành vi của Quản lý thư mục phân cấp phải tuân thủ đúng ràng buộc không gian, kiểm tra dữ liệu hợp lệ và duy trì tính toàn vẹn trạng thái.

## 3. Giải pháp phần mềm

**Vị trí áp dụng:**

- Màn hình ứng dụng MISA Note theo các luồng tương tác hiện có

### 3.1. Quy định xử lý

| Vị trí / thành phần | Thao tác | Dữ liệu / xử lý | Phản hồi | Quyền / quy tắc |
| --- | --- | --- | --- | --- |
| Màn hình ứng dụng MISA Note theo các luồng tương tác hiện có — Các thành phần giao diện đã được khảo sát và ghi nhận | Tạo thư mục tại gốc hoặc thư mục con trong FolderActions (nút + hoặc Ctrl+Alt+F), Đổi tên thư mục và cập nhật tức thời trên cây Sidebar và breadcrumbs, Di chuyển cây thư mục và cập nhật không gian toàn bộ con cháu, Xóa thư mục an toàn có hộp thoại DeleteFolderDialog thông báo vị trí tiếp nhận | Dữ liệu được cập nhật đúng quy tắc lưu trữ phiên | Hệ thống phản hồi tức thời qua giao diện và thông báo | Áp dụng theo phân quyền không gian làm việc tương ứng, BR-002 |

**Phạm vi ảnh hưởng:**

- Tài liệu hóa hành vi hiện có của Quản lý thư mục phân cấp và xóa giữ nội dung

**Ngoài phạm vi:**

- Các thay đổi nghiệp vụ mới chưa được khảo sát

**Phụ thuộc:**

- PBI-001
