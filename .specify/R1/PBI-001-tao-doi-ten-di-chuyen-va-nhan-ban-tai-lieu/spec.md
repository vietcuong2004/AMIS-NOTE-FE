# Feature Specification: Tạo, đổi tên, di chuyển và nhân bản tài liệu

**Feature Branch:** [CHƯA CÓ]  
**Created:** [CHƯA CÓ]  
**Status:** Approved  
**PBI:** PBI-001  
**Platform:** [CHƯA CÓ]  
**Vòng phát hành:** R1

**Link Figma:** [CHƯA CÓ]

## User Scenarios & Testing

### User Story 1 — Tạo, đổi tên, di chuyển và nhân bản tài liệu (Priority: [CẦN XÁC NHẬN])

Là Người dùng MISA Note, tôi muốn Tạo, đổi tên, di chuyển và nhân bản tài liệu, để Quản lý và ghi chép thông tin hiệu quả trong công việc.

**Why this priority:** [CẦN XÁC NHẬN]

**Independent Test:** Bấm nút Tạo tài liệu trong thư mục hoặc tại gốc không gian → Bấm nút Tạo tài liệu → Nhập tiêu đề và nội dung → Tài liệu xuất hiện trong danh sách và sẵn sàng chỉnh sửa

**Acceptance Scenarios:**

1. **Given** Người dùng đang mở một thư mục đích trong không gian làm việc, **When** Bấm nút Tạo tài liệu hoặc nhấn Ctrl+Alt+N, **Then** Tài liệu mới được tạo thuộc đúng thư mục và không gian đó, đồng thời mở màn hình editor.
2. **Given** Tài liệu đang tồn tại và người dùng mở menu Tiện ích chọn Đổi tên, **When** Nhập tên mới hợp lệ và bấm Lưu, **Then** Tên tài liệu được cập nhật trên giao diện, giữ nguyên ID và toàn bộ nội dung khối.
3. **Given** Người dùng chọn Di chuyển đến trên menu Tiện ích tài liệu, **When** Chọn thư mục/không gian đích trong MoveModal và xác nhận, **Then** Tài liệu chuyển sang vị trí mới, tự động cập nhật cờ isPrivate tương ứng với không gian.
4. **Given** Người dùng chọn Nhân bản trên menu Tiện ích tài liệu, **When** Thao tác nhân bản hoàn tất, **Then** Tạo bản sao độc lập có tên dạng 'Bản sao của ...' với block ID mới, chỉnh sửa bản sao không ảnh hưởng bản gốc.

## Edge Cases

Chưa ghi nhận trong tài liệu nguồn.

## Requirements

### Functional Requirements

- **FR-001:** Khi Người dùng thực hiện thao tác tương tác liên quan đến Quản lý vòng đời tài liệu: Hệ thống đáp ứng đúng hành vi của Quản lý vòng đời tài liệu và cập nhật trạng thái tương ứng
- **BR-001:** Hành vi của Quản lý vòng đời tài liệu phải tuân thủ đúng ràng buộc không gian, kiểm tra dữ liệu hợp lệ và duy trì tính toàn vẹn trạng thái.
- Người dùng có quyền thực hiện các thao tác thuộc Tạo, đổi tên, di chuyển và nhân bản tài liệu trong không gian làm việc của mình.
- Dữ liệu của Tạo, đổi tên, di chuyển và nhân bản tài liệu có các trạng thái hợp lệ trong bộ nhớ phiên (Hoạt động, Đã lưu, Đã cập nhật).

### Non-Functional Requirements

- **NFR-001:** Hiệu năng soạn thảo: Thao tác gõ phím, chèn khối và lọc Slash Menu phải phản hồi tức thời (< 16ms), hỗ trợ đầy đủ phím tắt thao tác nhanh.

## Success Criteria

- Tài liệu mới được tạo thuộc đúng thư mục và không gian đó, đồng thời mở màn hình editor
- Tên tài liệu được cập nhật trên giao diện, giữ nguyên ID và toàn bộ nội dung khối
- Tài liệu chuyển sang vị trí mới, tự động cập nhật cờ isPrivate tương ứng với không gian
- Tạo bản sao độc lập có tên dạng 'Bản sao của ...' với block ID mới, chỉnh sửa bản sao không ảnh hưởng bản gốc

## Assumptions

- Hệ thống hiện quản lý danh sách Document trong RAM qua memoryStorage; hỗ trợ tạo ở gốc hoặc thư mục, đổi tên qua modal hoặc tiêu đề, di chuyển qua MoveModal và nhân bản bản ghi.

## Dependencies

Chưa ghi nhận trong tài liệu nguồn.
