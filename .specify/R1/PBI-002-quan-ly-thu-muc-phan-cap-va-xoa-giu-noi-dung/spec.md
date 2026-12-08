# Feature Specification: Quản lý thư mục phân cấp và xóa giữ nội dung

**Feature Branch:** [CHƯA CÓ]  
**Created:** [CHƯA CÓ]  
**Status:** Approved  
**PBI:** PBI-002  
**Platform:** [CHƯA CÓ]  
**Vòng phát hành:** R1

**Link Figma:** [CHƯA CÓ]

## User Scenarios & Testing

### User Story 1 — Quản lý thư mục phân cấp và xóa giữ nội dung (Priority: [CẦN XÁC NHẬN])

Là Người dùng MISA Note, tôi muốn Quản lý thư mục phân cấp và xóa giữ nội dung, để Quản lý và ghi chép thông tin hiệu quả trong công việc.

**Why this priority:** [CẦN XÁC NHẬN]

**Independent Test:** Bấm nút Tạo thư mục hoặc nhấn Ctrl+Alt+F → Bấm Tạo thư mục và nhập tên → Thư mục mới hiển thị sẵn sàng chứa tài liệu

**Acceptance Scenarios:**

1. **Given** Người dùng đang ở không gian làm việc hoặc trong thư mục cha, **When** Bấm nút Tạo thư mục hoặc nhấn Ctrl+Alt+F và nhập tên hợp lệ, **Then** Thư mục mới được tạo đúng cấp và không gian, hiển thị tức thời trên cây Sidebar.
2. **Given** Thư mục đang tồn tại, **When** Mở menu Tiện ích chọn Đổi tên, nhập tên mới và xác nhận, **Then** Tên thư mục được cập nhật đồng bộ trên trang, Sidebar và breadcrumbs.
3. **Given** Người dùng chọn Di chuyển đến trên thư mục, **When** Chọn thư mục cha hợp lệ và xác nhận, **Then** Di chuyển thư mục kèm toàn bộ cây con cháu, cập nhật đồng bộ space nếu chuyển không gian.
4. **Given** Thư mục chứa tài liệu hoặc thư mục con cần xóa, **When** Chọn Xóa thư mục và xác nhận trên DeleteFolderDialog, **Then** Xóa đúng thư mục đích, chuyển toàn bộ tài liệu và thư mục con trực tiếp về thư mục cha an toàn.

## Edge Cases

Chưa ghi nhận trong tài liệu nguồn.

## Requirements

### Functional Requirements

- **FR-002:** Khi Người dùng thực hiện thao tác tương tác liên quan đến Quản lý thư mục phân cấp: Hệ thống đáp ứng đúng hành vi của Quản lý thư mục phân cấp và cập nhật trạng thái tương ứng
- **BR-002:** Hành vi của Quản lý thư mục phân cấp phải tuân thủ đúng ràng buộc không gian, kiểm tra dữ liệu hợp lệ và duy trì tính toàn vẹn trạng thái.
- Người dùng có quyền thực hiện các thao tác thuộc Quản lý thư mục phân cấp và xóa giữ nội dung trong không gian làm việc của mình.
- Dữ liệu của Quản lý thư mục phân cấp và xóa giữ nội dung có các trạng thái hợp lệ trong bộ nhớ phiên (Hoạt động, Đã lưu, Đã cập nhật).

### Non-Functional Requirements

- **NFR-001:** Hiệu năng soạn thảo: Thao tác gõ phím, chèn khối và lọc Slash Menu phải phản hồi tức thời (< 16ms), hỗ trợ đầy đủ phím tắt thao tác nhanh.

## Success Criteria

- Thư mục mới được tạo đúng cấp và không gian, hiển thị tức thời trên cây Sidebar
- Tên thư mục được cập nhật đồng bộ trên trang, Sidebar và breadcrumbs
- Di chuyển thư mục kèm toàn bộ cây con cháu, cập nhật đồng bộ space nếu chuyển không gian
- Xóa đúng thư mục đích, chuyển toàn bộ tài liệu và thư mục con trực tiếp về thư mục cha an toàn

## Assumptions

- Hệ thống hỗ trợ tạo thư mục lồng nhau, kiểm tra validateFolderParent chống vòng lặp, di chuyển cây thư mục và xóa an toàn bằng deleteFolderAndReassign.

## Dependencies

- PBI-001
