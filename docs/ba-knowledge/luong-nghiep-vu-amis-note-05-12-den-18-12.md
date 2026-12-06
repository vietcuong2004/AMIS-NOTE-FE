# Đặc tả nghiệp vụ AMIS Note — Phạm vi R&D (05/12 – 18/12/2026)

**Vai trò biên soạn:** Business Analyst (BA) phụ trách AMIS Note  
**Đối tượng sử dụng:** Thiết kế (UI/UX), Frontend, Backend, QA  
**Phạm vi tài liệu:** Chuẩn hóa luồng nghiệp vụ, nhãn giao diện hiện tại và quy tắc phân quyền cho đợt bàn giao 05/12 – 18/12/2026.

---

## 1. Không gian làm việc, thư mục và phân quyền

### Mục tiêu
- Giúp người dùng truy cập đúng không gian làm việc cá nhân (**Ghi chép của tôi**, tương ứng không gian "Tài liệu của tôi") hoặc dùng chung (**Tài liệu công ty**), tổ chức hệ thống thư mục đa cấp và tạo/mở tài liệu để soạn thảo.
- Thống nhất quan hệ giữa các thực thể nghiệp vụ và hai lớp phân quyền (**Quyền cấp ứng dụng** và **Quyền trên tài liệu**) để đội kỹ thuật thiết kế schema dữ liệu và API kiểm tra quyền phía backend.

### Luồng chính
1. **Truy cập ứng dụng và chọn không gian làm việc:**
   - Người dùng mở AMIS Note. Hệ thống xác thực tài khoản và kiểm tra quyền tối thiểu ở cấp ứng dụng là **Xem**.
   - Nếu hợp lệ, hệ thống mở mặc định không gian **Ghi chép của tôi** (cá nhân).
   - Tại đầu thanh điều hướng bên trái (sidebar), người dùng mở bộ chọn **Không gian tài liệu** (hoặc tab **Của tôi** / **Công ty** ở biến thể sidebar cổ điển) để chuyển qua lại giữa **Ghi chép của tôi** và **Tài liệu công ty**.
   - Khi chuyển không gian, cây thư mục trên sidebar và danh sách thư mục/tài liệu ở vùng nội dung chính cập nhật theo không gian đã chọn.
2. **Mở thư mục và xem nội dung:**
   - Trên cây sidebar, người dùng bấm mũi tên cạnh tên thư mục để mở rộng/thu gọn nhánh thư mục con, hoặc bấm trực tiếp vào tên thư mục để mở màn hình danh sách nội dung của thư mục đó.
   - Hệ thống hiển thị breadcrumb không gian/thư mục cha, danh sách thư mục con và các tài liệu nằm trong thư mục (hoặc thông báo *Thư mục trống. Tạo tài liệu hoặc thư mục con để bắt đầu.* nếu chưa có dữ liệu).
3. **Tạo thư mục mới:**
   - Người dùng bấm **Tạo thư mục** trên sidebar (phím tắt `Ctrl+Alt+F`), trong danh sách thư mục, hoặc chọn **Tạo thư mục** từ menu thao tác của thư mục cha.
   - Người dùng nhập tên thư mục và xác nhận. Hệ thống tạo thư mục tại gốc không gian đang chọn hoặc làm thư mục con của thư mục cha tương ứng và cập nhật ngay lên cây thư mục.
4. **Tạo mới hoặc mở tài liệu:**
   - Người dùng bấm **Tạo tài liệu** trên sidebar (phím tắt `Ctrl+Alt+N`), nút tạo trong thư mục, hoặc chọn từ **Thao tác nhanh**. Hệ thống tạo tài liệu mới tại đúng không gian và thư mục ngữ cảnh, sau đó mở ngay trình soạn thảo tài liệu.
   - Để mở tài liệu sẵn có, người dùng bấm vào tên tài liệu trên cây sidebar, danh sách trong thư mục, hoặc các màn hình **Thư viện**. Hệ thống mở trình soạn thảo và hiển thị pill vai trò quyền hiệu lực của người dùng trên thanh đầu tài liệu (**Chủ sở hữu**, **Người chỉnh sửa**, **Người nhận xét**, **Người xem**).

### Quy tắc nghiệp vụ
- **Quan hệ thực thể để thiết kế schema:**

| Thực thể | Quan hệ và ràng buộc nghiệp vụ |
| --- | --- |
| **Người dùng (User)** | Định danh bằng ID tài khoản AMIS (kèm tên hiển thị, email, ảnh đại diện, phòng ban/đơn vị). Dùng ID tài khoản làm khóa chính khi gán quyền. |
| **Không gian (Space)** | Gồm 2 loại: `personal` (**Ghi chép của tôi**, gắn với 1 người dùng) và `company` (**Tài liệu công ty**, gắn với tổ chức/công ty). |
| **Thư mục (Folder)** | Chỉ dùng để tổ chức và phân cấp chứa tài liệu; không phải đối tượng soạn thảo nội dung. Mỗi thư mục thuộc đúng 1 không gian, có `parentId` trỏ về thư mục cha cùng không gian (hoặc `null` ở gốc) và không được tạo vòng lặp (cycle). |
| **Tài liệu (Document)** | Thuộc đúng 1 không gian và nằm tại gốc hoặc bên trong 1 thư mục (`folderId`, cùng không gian). Có ID ổn định không đổi khi đổi tên hoặc di chuyển thư mục để giữ nguyên hiệu lực của liên kết chia sẻ. Là thực thể duy nhất diễn ra hoạt động soạn thảo nội dung (khối văn bản hoặc bảng tính). |
| **Nội dung tài liệu (Content)** | Lưu danh sách khối có thứ tự (ID khối, loại khối, nội dung văn bản, thuộc tính theo loại như liên kết, danh sách, bảng biểu, bảng tính nhiều trang tính, tham chiếu tệp media). |
| **Quyền (Permission)** | Chia tách rõ 2 lớp độc lập: quyền ở cấp ứng dụng AMIS Note và quyền chi tiết theo từng tài liệu (gán theo người dùng, nhóm người dùng hoặc cấu hình liên kết chia sẻ). |

- **Lớp 1 — Quyền vào ứng dụng (cấp ứng dụng AMIS Note):**
  - Gồm 3 quyền: **Xem**, **Sửa**, **Xóa**. Trong đợt bàn giao này, quyền áp dụng đồng nhất ở cấp ứng dụng, chưa phân mảnh theo từng tập dữ liệu.
  - **Xem** là điều kiện tối thiểu bắt buộc để truy cập vào AMIS Note (bao gồm cả khi mở trực tiếp URL tài liệu được chia sẻ). Tài khoản không có quyền **Xem** bị chặn ở cửa ứng dụng.
  - Thao tác xóa tài liệu (chuyển vào **Thùng rác** hoặc xóa vĩnh viễn) bắt buộc phải vượt qua kiểm tra quyền **Xóa** ở cấp ứng dụng, kể cả khi người dùng đang là **Chủ sở hữu** trên tài liệu.
- **Lớp 2 — Quyền trên tài liệu:**
  - Gồm 3 quyền cấp cho người được chia sẻ: **Người xem** (Xem), **Người nhận xét** (Góp ý), **Người chỉnh sửa** (Chỉnh sửa), cùng vai trò quản lý cao nhất **Chủ sở hữu** hiển thị trên tài liệu của người tạo/sở hữu.
  - Ma trận thao tác cho phép (khi đã đáp ứng quyền ứng dụng tương ứng):

| Quyền trên tài liệu | Nhãn pill hiển thị | Thao tác được phép |
| --- | --- | --- |
| **Xem** | **Người xem** | Đọc tiêu đề, nội dung khối văn bản, xem bảng tính và mở các đường liên kết trong tài liệu; có thể **In** và **Xem toàn màn hình**. Mọi vùng nhập nội dung đều khóa ở chế độ chỉ đọc; không thể sửa, xóa hoặc gửi nhận xét. |
| **Góp ý** | **Người nhận xét** | Có toàn bộ quyền của **Người xem**, cộng thêm quyền xem, tạo mới, phản hồi hoặc xử lý nhận xét trên tài liệu. Tiêu đề và nội dung tài liệu vẫn ở chế độ chỉ đọc. |
| **Chỉnh sửa** | **Người chỉnh sửa** | Có toàn bộ quyền của **Góp ý**, cộng thêm quyền sửa tiêu đề, soạn thảo/thêm/xóa khối, thao tác bảng tính, đổi tên và di chuyển tài liệu. |
| **Quản lý gốc** | **Chủ sở hữu** | Có toàn bộ quyền chỉnh sửa và quyền quản lý thiết lập chia sẻ (thêm/xóa người, nhóm, đổi **Quyền truy cập chung**). Thao tác xóa tài liệu vẫn phụ thuộc quyền **Xóa** cấp ứng dụng. |

- **Cần xác nhận:**
  - Để tài khoản có vai trò **Người nhận xét** trên tài liệu được gửi góp ý mới, ngoài quyền ứng dụng tối thiểu **Xem**, hệ thống có yêu cầu thêm quyền ứng dụng **Sửa** hay chỉ cần quyền ứng dụng **Xem**.
  - Cơ chế xác định **Chủ sở hữu**, ai được quyền cấp/thu hồi quyền cho tài liệu trong không gian **Tài liệu công ty**, và quy tắc có kế thừa quyền từ thư mục xuống tài liệu hay không.
  - Quy tắc ưu tiên tính quyền hiệu lực khi một tài khoản đồng thời nhận nhiều nguồn quyền khác nhau (cấp trực tiếp cho cá nhân, cấp qua nhóm nhân viên và qua **Bất kỳ ai có liên kết**).
  - Giao diện/thông báo chuẩn của nền tảng AMIS khi tài khoản đã đăng nhập nhưng thiếu quyền tối thiểu **Xem** của ứng dụng AMIS Note.

---

## 2. Trình soạn thảo và menu lệnh `/`

### Mục tiêu
- Cho phép người dùng tạo, mở xem, soạn thảo đa định dạng và tự động lưu nội dung ghi chú một cách liên tục.
- Cung cấp menu lệnh `/` (cùng các phím tắt tương ứng) giúp chèn và định dạng nhanh 5 nhóm thành phần cơ bản bằng chuột hoặc bàn phím.

### Luồng chính
1. **Tạo, mở và chỉnh sửa ghi chú:**
   - Khi tạo ghi chú mới (**Tạo tài liệu** hoặc `Ctrl+Alt+N`), hệ thống mở trình soạn thảo với tiêu đề mặc định `Ghi chú mới` (được tự động focus vào ô `Tiêu đề trang...`) và một khối đoạn văn trống bên dưới. Nhấn `Enter` tại tiêu đề sẽ lưu tiêu đề và chuyển con trỏ xuống khối nội dung đầu tiên.
   - Khi mở ghi chú có sẵn, thanh đầu tài liệu hiển thị breadcrumb (`Không gian / Thư mục / Tên tài liệu`) bên trái và nhóm nút hành động bên phải (pill quyền, **Xem toàn màn hình**, **Chia sẻ**, **In**, nút **Tùy chọn khác** `•••`).
   - Người dùng có quyền chỉnh sửa bấm vào khối để nhập liệu. Nhấn `Enter` tạo khối đoạn văn hoặc mục danh sách kế tiếp; nhấn `Shift+Enter` để xuống dòng bên trong cùng khối.
   - Hệ thống tự động lưu (autosave với độ trễ 350 ms sau khi ngừng gõ) mọi thay đổi về tiêu đề, thứ tự khối, loại khối, nội dung và thuộc tính khối; nếu người dùng điều hướng rời tài liệu khi vẫn còn dữ liệu chờ lưu, hệ thống đẩy lưu ngay trước khi chuyển trang.
2. **Mở và thao tác menu lệnh `/`:**
   - Tại vị trí đầu dòng/khối văn bản có quyền chỉnh sửa (hiển thị gợi ý *Gõ nội dung hoặc gõ / để mở tiện ích...*), người dùng gõ ký tự `/`.
   - Hệ thống hiển thị menu lệnh `/` nổi gần vị trí con trỏ (tự lật lên trên nếu gần mép dưới màn hình và hỗ trợ cuộn nội bộ).
   - Người dùng có thể gõ tiếp từ khóa ngay sau `/` (hỗ trợ tìm có dấu hoặc không dấu) để lọc danh sách lệnh; dùng phím `↑` / `↓` hoặc rê chuột để chọn lệnh (các lệnh có hỗ trợ sẽ hiện khung xem trước bên cạnh).
   - Nhấn `Enter` hoặc click chuột vào lệnh: hệ thống xóa chuỗi `/từ khóa`, chuyển đổi khối hiện tại (hoặc chèn khối mới phía dưới nếu là lệnh phương tiện trên khối đang có chữ), áp dụng loại khối/màu sắc tương ứng và đặt con trỏ vào vùng nhập mới. Nhấn `Esc` hoặc bấm ra ngoài để đóng menu mà không chèn.

### Quy tắc nghiệp vụ
- **Kiểm soát quyền trên trình soạn thảo:**
  - Người dùng chỉ có quyền **Người xem** hoặc **Người nhận xét** không thể gõ ký tự `/`, không kích hoạt phím tắt biến đổi khối và mọi vùng nhập tiêu đề/nội dung đều bị khóa chỉnh sửa.
- **Đặc tả đủ 5 nhóm lệnh trong menu `/` và phím tắt hiện tại:**

| Nhóm trong đặc tả | Nhãn nhóm trên UI hiện tại | Lệnh hiển thị | Kết quả sau khi chọn | Phím tắt hiện tại |
| --- | --- | --- | --- | --- |
| **1. Tiêu đề** | **Thành phần nội dung cơ bản** | **Văn bản** | Chuyển khối về đoạn văn bản thường và focus vùng nhập. | `Ctrl+Alt+0` |
| **1. Tiêu đề** | **Thành phần nội dung cơ bản** | **Đề mục 1**, **Đề mục 2**, **Đề mục 3**, **Đề mục 4** | Hiển thị tiêu đề tương ứng cấp 1 đến cấp 4; giữ nguyên nội dung chữ nếu đổi bằng phím tắt. | `Ctrl+Alt+1` đến `Ctrl+Alt+4` (hoặc gõ `#`..`####` + `Space`) |
| **2. Tạo tiện ích** | **Tiện ích** | **Danh sách gạch đầu dòng** | Tạo mục gạch đầu dòng (`bullet`), focus vào mục đầu tiên. | `Ctrl+Shift+8` (hoặc gõ `-` + `Space`) |
| **2. Tạo tiện ích** | **Tiện ích** | **Danh sách đánh số** | Tạo danh sách đánh số (`numbered`), tự cập nhật số thứ tự và tự thêm mục kế tiếp khi nhấn `Enter`. | `Ctrl+Shift+7` (hoặc gõ `1.` + `Space`) |
| **2. Tạo tiện ích** | **Tiện ích** | **Danh sách việc cần làm** | Tạo danh sách có ô checkbox đánh dấu hoàn thành (đáp ứng cả todo list và checkbox list). | `Ctrl+Shift+9` (hoặc gõ `[]` + `Space`) |
| **2. Tạo tiện ích** | **Tiện ích** | **Bảng biểu** | Chèn bảng ngay trong ghi chú gồm hàng tiêu đề và các ô nhập; bấm nút chọn hàng/cột để thêm hàng trên/dưới, thêm cột trái/phải hoặc xóa hàng/cột. | `Ctrl+Alt+T` |
| **2. Tạo tiện ích** | **Tiện ích** | **Khung chú thích** | Tạo khung ghi chú nổi bật có icon bóng đèn và vùng nhập nội dung. | `Ctrl+Alt+C` |
| **3. Chèn phương tiện** | **Phương tiện** | **Hình ảnh** | Mở hộp thoại **Chọn hình ảnh** (hoặc nút **Thêm hình ảnh**) với 2 tab **Tải lên** (**Tải tệp lên**) và **Liên kết** (**Liên kết hình ảnh** → **Nhúng hình ảnh**). | `Ctrl+Alt+I` |
| **3. Chèn phương tiện** | **Phương tiện** | **Video** | Mở hộp thoại **Chọn video** (hoặc nút **Thêm video**) với 2 tab **Tải lên** (**Tải tệp lên**) và **Liên kết** (`Dán liên kết video...` → **Nhúng video**), hiển thị trình phát video. | `Ctrl+Alt+V` |
| **3. Chèn phương tiện** | **Phương tiện** | **Âm thanh** | Hiển thị nút **Thêm tệp âm thanh**, bấm để mở hộp thoại **Chọn âm thanh** (**Tải tệp lên** từ máy tính) và phát bằng trình phát audio. | `Ctrl+Alt+A` |
| **3. Chèn phương tiện** | **Phương tiện** | **Liên kết đến trang (URL)** | Mở form **Thêm liên kết** gồm **URL trang** và **Nội dung hiển thị**, bấm **Thêm** để chèn liên kết gạch chân màu xanh (lấy URL làm chữ hiển thị nếu bỏ trống nội dung hiển thị). | `Ctrl+Alt+K` |
| **4. Màu chữ** | **Màu chữ** | **Chữ mặc định** và 9 màu (**Chữ màu xám**, **nâu**, **cam**, **vàng**, **xanh lá**, **xanh lam**, **tím**, **hồng**, **đỏ**) | Áp dụng màu chữ tương ứng cho khối hiện tại; chọn **Chữ mặc định** để gỡ màu chữ tùy chỉnh. | Chưa gán phím tắt |
| **5. Màu nền** | **Màu nền** | **Nền mặc định** và 9 màu (**Nền xám**, **nâu**, **cam**, **vàng**, **xanh lá**, **xanh lam**, **tím**, **hồng**, **đỏ**) | Áp dụng màu nền tương ứng cho khối hiện tại và giữ nguyên màu chữ/định dạng hiện có; chọn **Nền mặc định** để gỡ màu nền. | Chưa gán phím tắt |

- **Ràng buộc nhập liệu phương tiện & bộ gõ:**
  - Khi người dùng nhập URL cho **Hình ảnh**, **Video** hoặc **Liên kết đến trang (URL)**, hệ thống chỉ chấp nhận địa chỉ hợp lệ bắt đầu bằng `http://` hoặc `https://`. Nếu sai định dạng hoặc tệp không đọc được, hiển thị thông báo lỗi ngay trên form và giữ nguyên dữ liệu vừa nhập để sửa.
  - Khi người dùng đang gõ bộ gõ tiếng Việt (`isComposing`), trình soạn thảo không bắt sự kiện phím điều hướng/Enter của menu `/` cho đến khi kết thúc tổ hợp phím.
  - Ngoài 5 nhóm trong phạm vi cốt lõi, menu `/` hiện tại còn hiển thị thêm mục AI (**Ghi chép cuộc họp với AI** gắn nhãn **Đang phát triển**), mục **Tệp** trong nhóm **Phương tiện** và nhóm **Nội tuyến** (`@` nhắc người/nhóm).
- **Cần xác nhận:**
  - Ngưỡng dung lượng tối đa và danh sách định dạng tệp được phép tải lên cho **Hình ảnh**, **Video**, **Âm thanh** khi tích hợp lưu trữ backend (hiện tại frontend giới hạn tệp ảnh dưới 2 MB trong bộ nhớ trình duyệt).
  - Có cần đổi nhãn nhóm **Thành phần nội dung cơ bản** → **Tiêu đề** và **Tiện ích** → **Tạo tiện ích** trên giao diện menu `/` cho đồng nhất tên gọi với tài liệu nghiệp vụ hay giữ nhãn hiện tại.
  - Thiết kế hiển thị trạng thái lưu/báo lỗi autosave trên thanh đầu tài liệu văn bản khi kết nối API backend thất bại (hiện trình soạn thảo văn bản chưa hiển thị nhãn trạng thái **Đang lưu…** / **Đã lưu** như giao diện bảng tính Excel).

---

## 3. Tạo tài liệu từ mẫu

### Mục tiêu
- Giúp người dùng khởi tạo nhanh **ghi chú thông thường** có sẵn cấu trúc hoặc **bảng tính từ mẫu Excel** có sẵn lưới dữ liệu, sau đó chỉnh sửa trực tiếp trên giao diện chuyên biệt của từng loại.

### Luồng chính
1. **Luồng A — Tạo ghi chú thông thường từ mẫu:**
   - **Điểm chọn mẫu:** Người dùng chọn **Ghi chú**, **Biên bản cuộc họp** hoặc **Kế hoạch tuần** trong popover **Thao tác nhanh** trên sidebar; hoặc vào mục **Mẫu ghi chú** (`/templates`) ở cuối sidebar để xem trước cấu trúc và bấm **Sử dụng mẫu**; hoặc bấm trực tiếp vào dải pill gợi ý **Tạo nhanh bằng các mẫu** ở đáy một ghi chú trống vừa tạo.
   - **Thời điểm tạo tài liệu và giao diện mở:**
     - Khi chọn từ **Thao tác nhanh** hoặc **Mẫu ghi chú**, hệ thống tạo ngay một tài liệu ghi chú mới có ID độc lập với bộ khối từ mẫu và mở giao diện soạn thảo khối (`BlockEditor`).
     - Khi chọn từ dải pill gợi ý trên ghi chú trống, hệ thống áp dụng cấu trúc mẫu trực tiếp vào tài liệu trống đang mở (cập nhật tiêu đề nếu vẫn đang để tiêu đề mặc định), đặt con trỏ vào khối nhập đầu tiên và ẩn dải gợi ý.
     - Các vùng nhập liệu trong mẫu hiển thị chữ gợi ý màu nhạt (placeholder), tự biến mất khi người dùng gõ vào.
2. **Luồng B — Tạo bảng tính từ mẫu Excel:**
   - **Điểm chọn mẫu:** Người dùng chọn **Tạo mẫu Excel** trong **Thao tác nhanh** trên sidebar để mở màn hình **Tạo file Excel từ mẫu** (`/private/excel-templates` hoặc `/company/excel-templates`), hoặc chọn các thẻ có hậu tố `(Excel)` trong màn hình **Mẫu ghi chú** (`/templates`).
   - **Thời điểm tạo tài liệu và giao diện mở:** Khi người dùng bấm **Sử dụng mẫu** trên một thẻ mẫu Excel, hệ thống tạo ngay tài liệu bảng tính mới có ID độc lập, gắn biểu tượng bảng tính (tên hiển thị kèm hậu tố `.xlsx`) và mở ngay giao diện **Trình chỉnh sửa bảng tính Excel** (`SpreadsheetWorkspace`) gồm: tiêu đề tài liệu, trạng thái **Đã lưu** / **Đang lưu…**, thanh công cụ (**Trang chủ**, **Chèn**), ô địa chỉ **Ô đang chọn**, **Thanh công thức** (`fx`), lưới bảng tính và thanh tab trang tính ở cuối màn hình.
3. **Các thao tác cơ bản trên bảng tính (tương tự Google Sheets):**
   - **Chỉnh sửa ô:** Bấm vào một ô bất kỳ trên lưới (ví dụ `B4`). Hệ thống đánh dấu ô đang chọn, hiển thị tọa độ trong **Ô đang chọn** và giá trị/công thức gốc trong **Thanh công thức**. Người dùng gõ trực tiếp tại ô hoặc sửa trên **Thanh công thức**, nhấn `Enter` để xác nhận và chuyển xuống ô phía dưới (`Shift+Enter` lên ô trên).
   - **Thao tác trên hàng qua tiêu đề hàng:** Bấm vào ô số thứ tự hàng ở cột đầu bên trái (ví dụ nút số `2`, `3`, ...). Hệ thống bôi xanh toàn bộ hàng và ô tiêu đề hàng tương ứng, sau đó hiển thị menu **Thao tác hàng** ngay cạnh vị trí chọn gồm 3 tùy chọn: **Thêm hàng phía trên**, **Thêm hàng bên dưới**, **Xóa hàng**.
   - **Thao tác trên cột qua tiêu đề cột:** Bấm vào ô chữ cái cột ở hàng tiêu đề trên cùng (ví dụ nút `A`, `B`, `C`, ...). Hệ thống bôi xanh toàn bộ cột và ô tiêu đề cột tương ứng, sau đó hiển thị menu **Thao tác cột** ngay bên dưới tiêu đề cột gồm 3 tùy chọn: **Thêm cột bên trái**, **Thêm cột bên phải**, **Xóa cột**.
   - **Đóng menu hàng/cột và cập nhật dữ liệu:** Nhấn `Esc` hoặc bấm ra vùng khác để đóng menu và bỏ vùng bôi xanh. Khi chèn hoặc xóa hàng/cột, hệ thống tự động dịch chuyển dữ liệu, định dạng và cập nhật các tham chiếu công thức liên quan (hiển thị `#REF!` nếu vùng tham chiếu bị xóa).

### Quy tắc nghiệp vụ
- **Độc lập giữa các bản tạo từ mẫu:** Mỗi lần bấm **Sử dụng mẫu** phải sinh ID tài liệu mới và bản sao độc lập các khối/trang tính; thao tác sửa trên tài liệu mới không ảnh hưởng đến dữ liệu mẫu gốc hoặc các bản đã tạo trước đó.
- **Khóa áp dụng đè mẫu:** Gợi ý **Tạo nhanh bằng các mẫu** trên ghi chú chỉ hiển thị khi tài liệu chưa có nội dung và bị ẩn ngay khi tài liệu đã có nội dung hoặc đã áp dụng mẫu.
- **Ràng buộc thao tác bảng tính:**
  - Người dùng chỉ có quyền **Người xem** hoặc **Người nhận xét** không thể sửa giá trị ô, không thể chèn/xóa hàng cột hay thay đổi trang tính.
  - Nút **Xóa cột** bị vô hiệu hóa khi bảng tính chỉ còn duy nhất 1 cột.
  - Giao diện tiêu đề hàng/cột chỉ mở menu cấu trúc (thêm/xóa); chỉnh sửa giá trị dữ liệu thực hiện trên từng ô hoặc qua **Thanh công thức**.
  - Các công thức cơ bản hỗ trợ trong bảng tính: tham chiếu ô (`=B4`) và hàm `SUM`, `AVERAGE`, `MIN`, `MAX`, `COUNT`.
- **Cần xác nhận:**
  - Quy tắc chọn thư mục đích mặc định khi tạo tài liệu từ `/templates` hoặc **Thao tác nhanh** nếu trước đó người dùng chưa mở thư mục nào (hiện tại mẫu ghi chú trong **Ghi chép của tôi** đặt mặc định vào thư mục `Công việc` nếu tồn tại, còn mẫu Excel đưa về gốc không gian nếu URL không truyền ngữ cảnh thư mục `?folder=...`).
  - Có cần bổ sung bước chọn không gian/thư mục đích khi tạo từ `/templates` hay giữ cơ chế tạo trực tiếp một bước như hiện tại.

---

## 4. Chia sẻ tài liệu qua liên kết

### Mục tiêu
- Cho phép người có quyền quản lý trên tài liệu cấu hình phạm vi truy cập và sao chép liên kết chia sẻ để gửi cho đồng nghiệp.
- Đảm bảo khi người nhận mở liên kết, hệ thống kiểm tra tuần tự **Quyền ứng dụng AMIS Note** trước rồi mới xét **Quyền trên tài liệu**, đồng thời tập hợp các tài liệu được chia sẻ trong màn hình **Thư viện → Được chia sẻ**.

### Luồng chính
1. **Người gửi cấu hình và sao chép liên kết chia sẻ:**
   - Người dùng có quyền quản lý mở tài liệu và bấm nút **Chia sẻ** trên thanh đầu tài liệu để mở hộp thoại **Chia sẻ "<tên tài liệu>"**.
   - Người dùng có thể thêm người nhận ở mục **Thêm người** (gán vai trò **Người xem**, **Người nhận xét**, **Người chỉnh sửa**) và cấu hình mục **Quyền truy cập chung** giữa **Bị hạn chế** hoặc **Bất kỳ ai có liên kết** (kèm vai trò mặc định cho người có liên kết). Bấm **Xong** để lưu thiết lập quyền.
   - Người dùng bấm **Sao chép liên kết** để chép URL tài liệu (`/documents/<documentId>`) vào clipboard. Khi thành công, hệ thống hiển thị thông báo **Đã sao chép đường liên kết** (nhãn nút giữ nguyên). Nếu trình duyệt chặn quyền ghi clipboard, hệ thống hiển thị ô **Liên kết tài liệu** chứa URL được bôi chọn sẵn kèm hướng dẫn nhấn `Ctrl+C` để sao chép thủ công.
2. **Người nhận mở liên kết và kiểm tra 2 lớp quyền:**
   - Người nhận mở URL tài liệu được gửi.
   - **Kiểm tra đăng nhập và quyền cấp ứng dụng:** Nếu chưa đăng nhập AMIS, chuyển luồng đăng nhập rồi quay lại URL. Nếu đã đăng nhập nhưng thiếu quyền tối thiểu **Xem** của ứng dụng AMIS Note, hệ thống dừng ngay tại đây, hiển thị màn hình/thông báo thiếu quyền truy cập ứng dụng AMIS Note và không kiểm tra tiếp quyền tài liệu.
   - **Kiểm tra trạng thái tài liệu và quyền trên tài liệu:** Nếu tài liệu không tồn tại hoặc đã bị xóa vào thùng rác, hiển thị màn hình **Tài liệu không khả dụng** kèm nút **Về Ghi chép của tôi**. Nếu tài liệu tồn tại:
     - Có quyền trực tiếp, qua nhóm hoặc qua chế độ **Bất kỳ ai có liên kết**: mở tài liệu đúng với vai trò hiệu lực trên pill quyền và bật/khóa các thao tác tương ứng (**Xem**, **Góp ý**, **Chỉnh sửa**).
     - Thiếu quyền trên tài liệu (tài liệu đang ở chế độ **Bị hạn chế** và tài khoản chưa được cấp quyền): hiển thị thông báo thiếu quyền truy cập tài liệu và không trả nội dung tài liệu về trình duyệt.
3. **Truy cập danh sách trong Thư viện → Được chia sẻ:**
   - Người dùng bấm biểu tượng **Thư viện** ở cuối sidebar (hoặc truy cập `/library/shared`) và chọn tab **Được chia sẻ**.
   - Hệ thống hiển thị danh sách các tài liệu được chia sẻ với tài khoản đang đăng nhập (bao gồm quyền cấp trực tiếp và quyền cấp qua nhóm), mỗi tài liệu hiển thị tên, không gian/thư mục, vai trò và thời gian cập nhật. Nếu chưa có dữ liệu phù hợp, hiển thị trạng thái trống.
   - Khi người dùng bấm mở một tài liệu trong danh sách, hệ thống điều hướng đến URL tài liệu đó và vẫn chạy đầy đủ kiểm tra 2 lớp quyền trước khi mở nội dung.

### Quy tắc nghiệp vụ
- **Thứ tự kiểm tra 2 lớp quyền bắt buộc:**
  - **Quyền vào ứng dụng AMIS Note (tối thiểu: Xem)** luôn được kiểm tra trước **Quyền trên tài liệu**. Dù tài liệu bật chế độ **Bất kỳ ai có liên kết**, tài khoản không có quyền vào AMIS Note vẫn bị từ chối bằng thông báo thiếu quyền ứng dụng.
  - Phản hồi khi thiếu quyền không được phép lộ nội dung khối dữ liệu hoặc danh sách người có quyền của tài liệu bị chặn.
- **Tách biệt thao tác sao chép và lưu cấu hình quyền:** Bấm **Sao chép liên kết** chỉ sao chép URL; thay đổi ở mục **Thêm người** hoặc **Quyền truy cập chung** chỉ có hiệu lực sau khi bấm **Xong**.
- **Quy tắc hiển thị trong Thư viện → Được chia sẻ:**
  - Chỉ hiển thị tài liệu chưa nằm trong **Thùng rác** mà tài khoản đang đăng nhập được cấp quyền hợp lệ theo dữ liệu quyền phía backend (loại bỏ mục khỏi danh sách ngay sau khi bị thu hồi quyền).
  - Mỗi tài liệu chỉ xuất hiện **một dòng duy nhất** (khử trùng lặp theo ID tài liệu nếu một tài khoản vừa được chia sẻ trực tiếp vừa nằm trong nhiều nhóm được cấp quyền).
  - *(Lưu ý kỹ thuật tích hợp: Hiện tại dữ liệu mock trên frontend đang lọc tab **Được chia sẻ** theo điều kiện thuộc `Tài liệu công ty` hoặc có tag `Được chia sẻ`; khi tích hợp backend cần chuyển sang truy vấn theo bảng phân quyền thực tế của tài khoản).*
- **Cần xác nhận:**
  - Phạm vi tài khoản áp dụng cho tùy chọn **Bất kỳ ai có liên kết**: chỉ giới hạn trong cùng công ty/tenant trên AMIS, hay mở cho mọi tài khoản AMIS liên công ty, hoặc có hỗ trợ truy cập công khai không cần đăng nhập AMIS hay không.
  - Khi người nhận chỉ mở được tài liệu nhờ **Bất kỳ ai có liên kết** (chưa có bản ghi gán quyền đích danh theo user/nhóm), tài liệu đó có tự động được thêm vào danh sách **Thư viện → Được chia sẻ** của người nhận sau lần mở đầu tiên hay không.
  - Câu chữ thông báo chính thức trên UI cho hai trường hợp bị chặn: thiếu quyền ứng dụng AMIS Note (*Bạn chưa có quyền truy cập AMIS Note*) và thiếu quyền tài liệu (*Bạn chưa có quyền truy cập tài liệu này*).
