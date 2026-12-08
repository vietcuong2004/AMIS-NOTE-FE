# Feature Specification: Tìm kiếm toàn cục Spotlight Search (Ctrl+K)

**Feature Branch:** [CHƯA CÓ]  
**Created:** [CHƯA CÓ]  
**Status:** Approved  
**PBI:** PBI-006  
**Platform:** [CHƯA CÓ]  
**Vòng phát hành:** R1

**Link Figma:** [CHƯA CÓ]

## User Scenarios & Testing

### User Story 1 — Tìm kiếm toàn cục Spotlight Search (Ctrl+K) (Priority: [CẦN XÁC NHẬN])

Là Người dùng MISA Note, tôi muốn Tìm kiếm toàn cục Spotlight Search (Ctrl+K), để Quản lý và ghi chép thông tin hiệu quả trong công việc.

**Why this priority:** [CẦN XÁC NHẬN]

**Independent Test:** Nhấn phím tắt Ctrl+K hoặc bấm icon tìm kiếm trên Header → Nhấn Ctrl+K → Gõ từ khóa tìm kiếm → Dùng phím mũi tên chọn kết quả và nhấn Enter → Người dùng truy cập ngay vào tài liệu cần tìm

**Acceptance Scenarios:**

1. **Given** Ứng dụng đang ở bất kỳ trang nào, **When** Nhấn Ctrl+K hoặc bấm tìm kiếm trên AMIS Header, **Then** Hộp thoại Spotlight mở tức thì; nhấn Escape thì đóng hộp thoại và giữ nguyên màn hình hiện tại.
2. **Given** Hộp thoại Spotlight đang mở, **When** Nhập từ khóa tìm kiếm, **Then** Hiển thị các tài liệu chưa xóa có tiêu đề, tag hoặc nội dung khớp từ khóa; hiển thị trạng thái rỗng nếu không tìm thấy.
3. **Given** Danh sách kết quả tìm kiếm đang hiển thị, **When** Dùng phím mũi tên lên/xuống và nhấn Enter vào một kết quả, **Then** Đóng hộp thoại và chuyển đến đúng tài liệu được chọn.

## Edge Cases

Chưa ghi nhận trong tài liệu nguồn.

## Requirements

### Functional Requirements

- **FR-006:** Khi Người dùng thực hiện thao tác tương tác liên quan đến Tìm kiếm toàn cục Spotlight Search: Hệ thống đáp ứng đúng hành vi của Tìm kiếm toàn cục Spotlight Search và cập nhật trạng thái tương ứng
- **BR-006:** Hành vi của Tìm kiếm toàn cục Spotlight Search phải tuân thủ đúng ràng buộc không gian, kiểm tra dữ liệu hợp lệ và duy trì tính toàn vẹn trạng thái.
- Người dùng có quyền thực hiện các thao tác thuộc Tìm kiếm toàn cục Spotlight Search (Ctrl+K) trong không gian làm việc của mình.
- Dữ liệu của Tìm kiếm toàn cục Spotlight Search (Ctrl+K) có các trạng thái hợp lệ trong bộ nhớ phiên (Hoạt động, Đã lưu, Đã cập nhật).

### Non-Functional Requirements

- **NFR-001:** Hiệu năng soạn thảo: Thao tác gõ phím, chèn khối và lọc Slash Menu phải phản hồi tức thời (< 16ms), hỗ trợ đầy đủ phím tắt thao tác nhanh.

## Success Criteria

- Hộp thoại Spotlight mở tức thì; nhấn Escape thì đóng hộp thoại và giữ nguyên màn hình hiện tại
- Hiển thị các tài liệu chưa xóa có tiêu đề, tag hoặc nội dung khớp từ khóa; hiển thị trạng thái rỗng nếu không tìm thấy
- Đóng hộp thoại và chuyển đến đúng tài liệu được chọn

## Assumptions

- Hệ thống hỗ trợ phím tắt toàn cục Ctrl+K mở SpotlightSearchModal, lọc tài liệu chưa xóa theo tiêu đề, tag và khối nội dung, hỗ trợ phím mũi tên.

## Dependencies

- PBI-001
