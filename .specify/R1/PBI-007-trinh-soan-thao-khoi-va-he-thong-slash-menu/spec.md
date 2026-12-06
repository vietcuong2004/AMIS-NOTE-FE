# Feature Specification: Trình soạn thảo khối và hệ thống Slash Menu

**Feature Branch:** [CHƯA CÓ]  
**Created:** [CHƯA CÓ]  
**Status:** Approved  
**PBI:** PBI-007  
**Platform:** [CHƯA CÓ]  
**Vòng phát hành:** R1

**Link Figma:** [CHƯA CÓ]

## User Scenarios & Testing

### User Story 1 — Trình soạn thảo khối và hệ thống Slash Menu (Priority: [CẦN XÁC NHẬN])

Là Người dùng MISA Note, tôi muốn Trình soạn thảo khối và hệ thống Slash Menu, để Quản lý và ghi chép thông tin hiệu quả trong công việc.

**Why this priority:** [CẦN XÁC NHẬN]

**Independent Test:** Gõ ký tự '/' trong vùng soạn thảo văn bản → Gõ '/' tại vị trí soạn thảo → Dùng phím mũi tên hoặc bấm chuột chọn lệnh (ví dụ Bảng biểu) → Khối mới sẵn sàng nhận dữ liệu nhập

**Acceptance Scenarios:**

1. **Given** Con trỏ đang ở vị trí soạn thảo có thể chỉnh sửa, **When** Gõ '/' và nhập từ khóa tìm kiếm, **Then** Hiện popover menu lọc các lệnh tương ứng; hover hiển thị khung xem trước preview trực quan.
2. **Given** Vị trí chèn khối đang mở, **When** Chọn Đề mục 1–4 trong menu hoặc dùng phím tắt Ctrl+Alt+1..4, **Then** Tạo khối đề mục đúng cấp, cỡ chữ lớn và tự co giãn chiều cao theo nội dung.
3. **Given** Khối danh sách đánh số đang có nội dung, **When** Nhấn Enter tạo item mới và nhấn Tab để tăng cấp, **Then** Tự động đánh số phân cấp 1, 1.1, 1.1.1, 1.1.1.1 (giới hạn tối đa 4 cấp); Shift+Tab giảm cấp.
4. **Given** Khối bảng biểu đang hiển thị, **When** Thao tác trên tay nắm hàng/cột để thêm hoặc xóa, **Then** Thêm hàng/cột tương ứng; bảo vệ không cho phép xóa cột nếu bảng chỉ còn lại 1 cột duy nhất.

## Edge Cases

Chưa ghi nhận trong tài liệu nguồn.

## Requirements

### Functional Requirements

- **FR-007:** Khi Người dùng thực hiện thao tác tương tác liên quan đến Trình soạn thảo khối và Slash Menu: Hệ thống đáp ứng đúng hành vi của Trình soạn thảo khối và Slash Menu và cập nhật trạng thái tương ứng
- **BR-007:** Hành vi của Trình soạn thảo khối và Slash Menu phải tuân thủ đúng ràng buộc không gian, kiểm tra dữ liệu hợp lệ và duy trì tính toàn vẹn trạng thái.
- Người dùng có quyền thực hiện các thao tác thuộc Trình soạn thảo khối và hệ thống Slash Menu trong không gian làm việc của mình.
- Dữ liệu của Trình soạn thảo khối và hệ thống Slash Menu có các trạng thái hợp lệ trong bộ nhớ phiên (Hoạt động, Đã lưu, Đã cập nhật).

### Non-Functional Requirements

- **NFR-001:** Hiệu năng soạn thảo: Thao tác gõ phím, chèn khối và lọc Slash Menu phải phản hồi tức thời (< 16ms), hỗ trợ đầy đủ phím tắt thao tác nhanh.

## Success Criteria

- Hiện popover menu lọc các lệnh tương ứng; hover hiển thị khung xem trước preview trực quan
- Tạo khối đề mục đúng cấp, cỡ chữ lớn và tự co giãn chiều cao theo nội dung
- Tự động đánh số phân cấp 1, 1.1, 1.1.1, 1.1.1.1 (giới hạn tối đa 4 cấp); Shift+Tab giảm cấp
- Thêm hàng/cột tương ứng; bảo vệ không cho phép xóa cột nếu bảng chỉ còn lại 1 cột duy nhất

## Assumptions

- Hệ thống hỗ trợ Slash Menu với các khối: Văn bản, Đề mục H1-H4, Bullet list, Numbered list (phân cấp 1.1.1.1), Checklist, Callout, Table, Media (Ảnh, Video, Âm thanh, File), Link, Mention và SlashCommandPreview.

## Dependencies

- PBI-001
