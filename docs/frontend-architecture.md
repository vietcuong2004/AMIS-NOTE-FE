# AMIS NOTE – Cấu trúc mã nguồn Frontend

## 1. Tổng quan

AMIS-NOTE-FE là ứng dụng Frontend độc lập, sử dụng React, TypeScript, Vite và Tailwind CSS. Mã nguồn được tổ chức theo **Feature-based Architecture**: các thành phần thuộc cùng một nghiệp vụ được đặt gần nhau, đồng thời phân biệt màn hình, bố cục, giao diện dùng chung và hạ tầng kỹ thuật.

Tài liệu hướng dẫn lập trình viên tìm kiếm mã nguồn, hiểu trách nhiệm của từng thư mục và xác định vị trí phù hợp khi phát triển chức năng mới.

## 2. Cấu trúc thư mục

Cây thư mục dưới đây mô tả cách phân nhóm theo kiến trúc của dự án. Các thư mục con chỉ cần tồn tại khi có mã nguồn tương ứng.

```text
AMIS-NOTE-FE/
├── public/                 # Tài nguyên tĩnh
├── docs/                   # Tài liệu dự án
├── scripts/                # Script hỗ trợ
├── src/                    # Mã nguồn ứng dụng
│   ├── app/                # Khởi tạo và điều phối ứng dụng
│   ├── pages/              # Màn hình theo URL
│   ├── features/           # Các nhóm chức năng nghiệp vụ
│   ├── layouts/            # Bố cục ứng dụng
│   ├── components/         # Thành phần giao diện dùng chung
│   ├── services/           # Hạ tầng kỹ thuật dùng chung
│   ├── mocks/              # Dữ liệu mô phỏng
│   ├── types/              # Kiểu dữ liệu dùng chung
│   ├── utils/              # Hàm tiện ích dùng chung
│   ├── styles/             # CSS toàn cục
│   └── main.tsx            # Điểm khởi chạy React
├── .env.example            # Mẫu cấu hình môi trường
├── .gitignore              # Quy tắc loại trừ file khỏi Git
├── index.html              # HTML đầu vào của Vite
├── package.json            # Dependencies và lệnh thực thi
├── package-lock.json       # Khóa phiên bản dependencies
├── tsconfig.json           # Cấu hình TypeScript
├── vite.config.ts          # Cấu hình Vite
├── vercel.json             # Cấu hình triển khai Vercel
└── README.md               # Giới thiệu và hướng dẫn dự án
```

Các thư mục như `hooks/`, `stores/`, `constants/`, `config/`, `assets/` và `tests/` có thể được sử dụng khi có thành phần dùng chung tương ứng; không cần tạo thư mục rỗng.

## 3. Trách nhiệm của các thư mục trong src

| Thư mục | Trách nhiệm | Ví dụ nội dung |
| --- | --- | --- |
| `app/` | Khởi tạo, điều phối ứng dụng, định tuyến, cấu hình cấp ứng dụng | App, Router, Theme, cấu hình Sidebar |
| `pages/` | Tổ chức nội dung từng màn hình theo URL | Trang ghi chép cá nhân, thư viện, chi tiết tài liệu, thùng rác |
| `features/` | Tập hợp giao diện, xử lý và dữ liệu riêng của từng nghiệp vụ | Editor, Quick Note, tìm kiếm, chia sẻ |
| `layouts/` | Tổ chức khung giao diện dùng cho nhiều màn hình | Header, Sidebar, thành phần điều hướng |
| `components/` | Giao diện dùng chung, không gắn với nghiệp vụ cụ thể | Toast, nút bấm, hộp thoại xác nhận chung |
| `services/` | Cung cấp hạ tầng kỹ thuật cho các chức năng | Lưu trữ trong bộ nhớ, lớp giao tiếp API khi cần |
| `mocks/` | Dữ liệu mô phỏng và dữ liệu khởi tạo | Tài liệu, thư mục, người dùng, mẫu tài liệu |
| `types/` | Định nghĩa kiểu dữ liệu được nhiều phần của ứng dụng sử dụng | Document, Folder, Block, SpaceType |
| `utils/` | Hàm tiện ích không thuộc một nghiệp vụ riêng | Định dạng ngày giờ, xử lý dữ liệu chung |
| `styles/` | CSS toàn cục và quy tắc giao diện chung | Global CSS, biến màu, kiểu chữ |
| `main.tsx` | Khởi tạo React root và render ứng dụng | Entry point |

### 3.1. `app/` – Điều phối ứng dụng

Đây là điểm kết nối các thành phần cấp ứng dụng. `App.tsx` điều phối trạng thái, các thao tác cấp ứng dụng và giao diện tổng thể; `AppPages.tsx` lựa chọn màn hình tương ứng với trạng thái điều hướng. Router xử lý ánh xạ giữa URL và màn hình, bao gồm đường dẫn chi tiết tài liệu, thư mục và tìm kiếm. Cấu hình theme và bố cục cấp ứng dụng thuộc phạm vi của `app/`.

Khi cần bổ sung URL, thay đổi điều hướng hoặc cấu hình ứng dụng, hãy bắt đầu từ đây. Không đưa các component nghiệp vụ mới vào `app/` nếu chúng có thể thuộc một Feature cụ thể.

### 3.2. `pages/` – Màn hình

Mỗi Page đại diện cho một màn hình hoặc một nhóm màn hình được Router điều hướng tới. Page có nhiệm vụ tiếp nhận tham số điều hướng, bố trí nội dung và kết hợp các chức năng cần thiết.

| Nhóm màn hình | Nội dung |
| --- | --- |
| `private`, `company` | Không gian ghi chép cá nhân và tài liệu công ty |
| `documents`, `folders` | Chi tiết tài liệu và nội dung thư mục |
| `library`, `recent`, `favorites` | Thư viện, tài liệu gần đây, tài liệu yêu thích |
| `unclassified`, `shared`, `meetings` | Chưa phân loại, được chia sẻ, biên bản cuộc họp |
| `templates` | Thư viện mẫu tài liệu, mẫu sơ đồ tư duy, mẫu bảng tính |
| `search` | Kết quả tìm kiếm |
| `trash` | Thùng rác |
| `errors` | Màn hình lỗi hoặc không tìm thấy |

Một Page có thể sử dụng nhiều Feature. Ví dụ trang thư mục có thể sử dụng chức năng quản lý thư mục, quản lý tài liệu, tìm kiếm và chia sẻ. Hộp thoại hay thao tác không có URL riêng không nhất thiết phải tạo Page.

### 3.3. `features/` – Chức năng nghiệp vụ

Đây là nơi ưu tiên tìm kiếm khi cần phát triển hoặc sửa một tính năng. Một Feature có thể được sử dụng tại nhiều Page hoặc Layout.

| Nhóm Feature | Phạm vi nghiệp vụ | File tiêu biểu để nhận diện |
| --- | --- | --- |
| `documents` | Thao tác tài liệu, đổi tên, di chuyển, menu tài liệu | `DocumentActionMenu.tsx`, `MoveModal.tsx` |
| `folders` | Cây thư mục, tạo, sửa, xóa và di chuyển thư mục | `FolderModal.tsx`, `FolderTree.tsx`, `MoveFolderModal.tsx` |
| `workspace` | Không gian làm việc, thao tác liên quan đến không gian | `WorkspacePicker.tsx`, `SpaceCreateMenu.tsx` |
| `editor` | Soạn thảo theo Block, bảng, hình ảnh, sơ đồ tư duy, bảng tính, phím tắt | `BlockEditor.tsx`, `BlockItem.tsx`, `SlashMenu.tsx` |
| `quick-notes` | Tạo, chỉnh sửa và quản lý ghi chú nhanh | `QuickNoteModal.tsx`, `quickNotes.ts` |
| `library` | Danh sách tài liệu, chế độ xem, lọc và sắp xếp | `LibraryView.tsx` |
| `search` | Tìm kiếm tài liệu và thư mục, tìm kiếm nhanh | `SpotlightSearchModal.tsx`, `workspaceSearch.ts` |
| `sharing`, `permissions` | Chia sẻ, thiết lập quyền truy cập và vai trò | `ShareDialog.tsx`, `ShareRolePicker.tsx`, `documentSharing.ts` |
| `comments` | Nhận xét tài liệu, liên kết nhận xét với nội dung | `CommentsPanel.tsx`, `useDocumentComments.ts`, `commentAnchors.ts` |
| `templates` | Hiển thị, lựa chọn và sử dụng mẫu | `TemplateGallery.tsx`, `TemplateCard.tsx` |
| `trash` | Thao tác khôi phục và xóa vĩnh viễn | Các thao tác trên tài liệu trong thùng rác |
| `import`, `export` | Nhập và xuất tài liệu | `ImportDocumentModal.tsx`, `ExportModal.tsx` |
| `ai-assistant` | Giao diện trợ lý AI | `OneAIModal.tsx` |

Bảng trên là bản đồ trách nhiệm nghiệp vụ. Thành phần dùng chung giữa các nghiệp vụ có thể thuộc nhóm khác phù hợp hơn; tên Feature không đồng nghĩa với việc bắt buộc có một thư mục riêng.

#### Cấu trúc bên trong một Feature

Ví dụ tổ chức chức năng Quick Note:

```text
features/quick-notes/
├── components/             # Giao diện của chức năng
├── hooks/                  # React hooks riêng của chức năng (khi cần)
├── services/               # Xử lý truy cập dữ liệu riêng (khi cần)
├── types/                  # Kiểu dữ liệu riêng (khi cần)
├── utils/                  # Hàm hỗ trợ riêng
└── tests/                  # Kiểm thử riêng (khi cần)
```

Không bắt buộc một Feature phải có đầy đủ các thư mục. Các bài kiểm thử cũng có thể đặt cạnh file được kiểm thử theo quy ước của dự án.

### 3.4. `layouts/` – Bố cục

Chứa các thành phần tạo khung giao diện, chẳng hạn Header, Sidebar, thanh điều hướng và các thành phần hỗ trợ bố cục. AMIS Note có hai biến thể Sidebar, vì vậy cần kiểm tra cả hai khi thay đổi hành vi điều hướng dùng chung.

Layout có thể sử dụng component nghiệp vụ từ `features/`. Ví dụ Sidebar có thể sử dụng chức năng cây thư mục, menu tài liệu và tạo ghi chú nhanh. Không phải mọi component xuất hiện bên trong Sidebar đều thuộc `layouts/`.

### 3.5. `components/` – Giao diện dùng chung

Các thành phần trong thư mục này có thể được sử dụng tại nhiều nơi mà không cần biết ngữ cảnh nghiệp vụ cụ thể.

| Loại thành phần | Mục đích |
| --- | --- |
| `ui/` | Thành phần giao diện cơ bản như Button, Input, Modal nếu được xây dựng dùng chung |
| `common/` | Thành phần kết hợp dùng chung như Toast, Loading, EmptyState nếu có |

Ví dụ: Modal là một thành phần giao diện chung; QuickNoteModal là thành phần nghiệp vụ của Quick Note. Không đưa component vào thư mục dùng chung chỉ vì component được sử dụng ở hai màn hình.

### 3.6. `services/` và `mocks/` – Dữ liệu và hạ tầng

Ứng dụng sử dụng dữ liệu mô phỏng để vận hành các chức năng Frontend. Các thao tác lưu trữ tài liệu và thư mục được hỗ trợ bởi `storage.ts` và `memoryStorage.ts`. `memoryStorage` sử dụng `Map` trong bộ nhớ, giữ dữ liệu khi điều hướng nội bộ nhưng không duy trì dữ liệu qua lần tải lại trang.

```mermaid
flowchart TD
    UI[Page / Feature / App] --> S[Thao tác lưu trữ]
    S --> M[Memory Storage]
    D[Dữ liệu mô phỏng] -->|Khởi tạo| S
```

`mocks/` chứa dữ liệu mẫu; `services/` là nơi đặt hạ tầng lưu trữ dùng chung. Khi kết nối Backend, có thể bổ sung lớp HTTP client và API theo từng nghiệp vụ. Không đưa thông tin bí mật hoặc API key bí mật vào mã nguồn Frontend.

### 3.7. Kiểu dữ liệu, tiện ích và CSS

- `types/`: kiểu dữ liệu được dùng chung giữa nhiều Feature, ví dụ Document, Folder và Block. Kiểu dữ liệu riêng của một Feature nên đặt cùng Feature đó.
- `utils/`: hàm tiện ích chung như định dạng ngày giờ. Các hàm xử lý Block, tìm kiếm hoặc ghi chú nhanh nên thuộc phạm vi nghiệp vụ tương ứng.
- `styles/`: CSS toàn cục và các quy tắc giao diện chung. CSS dành riêng cho một component hoặc Feature có thể đặt cạnh mã nguồn tương ứng.
- `public/`: tài nguyên tĩnh được phục vụ trực tiếp, ví dụ ảnh SVG. Tài nguyên được import từ mã nguồn có thể đặt cạnh Feature hoặc trong `assets/` nếu dùng chung.

## 4. Luồng hoạt động của Frontend

```mermaid
flowchart TD
    A[main.tsx] --> B[App]
    B --> R[Router / AppPages]
    B --> L[Layouts]
    R --> P[Pages]
    P --> F[Features]
    L --> F
    F --> C[Shared Components]
    F --> S[Shared Services / Utils / Types]
    B --> S
```

Ví dụ người dùng mở một tài liệu:

1. Router xác định màn hình tài liệu từ URL `/documents/:id`.
2. AppPages hiển thị DocumentPage và chuyển thông tin tài liệu cần thiết.
3. DocumentPage kết hợp BlockEditor để hiển thị và chỉnh sửa nội dung.
4. Khi có thay đổi, Editor gọi callback cập nhật; App điều phối thao tác lưu trữ và cập nhật trạng thái.
5. React hiển thị dữ liệu mới lên màn hình.

## 5. Quy tắc tổ chức và phụ thuộc mã nguồn

Chiều phụ thuộc định hướng: `app` → `pages/layouts` → `features` → các thành phần dùng chung (`components`, `services`, `types`, `utils`). Page và Layout cũng có thể trực tiếp sử dụng các thành phần dùng chung.

- Ưu tiên import tương đối đối với các file trong cùng một Feature; sử dụng alias `@/` cho import liên nhóm nếu alias đã được cấu hình trỏ đến `src/` trong Vite và TypeScript.
- Feature không nên phụ thuộc ngược vào Page. Component giao diện dùng chung không nên import Feature nghiệp vụ.
- Khi hai Feature dùng chung một thành phần, ưu tiên xác định rõ Feature sở hữu hoặc trích xuất thành phần dùng chung nếu thực sự phù hợp; tránh phụ thuộc vòng tròn.
- Giữ tên component React theo PascalCase, hook theo tiền tố `use`, tên thư mục nghiệp vụ theo kebab-case và file kiểm thử theo hậu tố `.test.ts` hoặc `.test.tsx`.
- Các quy tắc trên là quy ước phát triển mã nguồn; không mặc định rằng mọi phụ thuộc trong dự án đều đã được kiểm tra hoặc cưỡng chế tự động.

## 6. Hướng dẫn phát triển tính năng

| Nhu cầu | Nơi bắt đầu |
| --- | --- |
| Thêm màn hình có URL riêng | `pages/` và Router trong `app/` |
| Thêm hộp thoại tạo tài liệu | `features/documents/components/` |
| Thêm loại Block mới | Feature `editor` |
| Thay đổi chức năng ghi chú nhanh | Feature `quick-notes` |
| Thay đổi tìm kiếm | Feature `search` |
| Bổ sung nhận xét tài liệu | Feature `comments` |
| Thay đổi Header, Sidebar | `layouts/` |
| Thêm thành phần giao diện dùng chung | `components/` |
| Thêm hàm định dạng dùng chung | `utils/` |
| Thêm dữ liệu mô phỏng | `mocks/` |
| Thay đổi lớp lưu trữ | `services/` |

**Ví dụ: thêm chức năng sao chép ghi chú nhanh.** Đặt nút và xử lý liên quan trong Feature `quick-notes`. Chỉ sử dụng `components/` nếu có một thành phần giao diện trung lập có thể dùng lại ở những nghiệp vụ khác. Nếu chức năng cần lưu dữ liệu, sử dụng cơ chế lưu trữ của dự án thay vì tự tạo một kho dữ liệu độc lập trong component.

**Ví dụ: thêm một màn hình mới.** Tạo Page theo nhóm nghiệp vụ, khai báo URL và kiểu trạng thái điều hướng cần thiết trong Router, đăng ký màn hình trong thành phần điều phối Page, sau đó lắp ghép các Feature liên quan. Bổ sung kiểm thử cho điều hướng và chức năng.

## 7. Khởi chạy và kiểm thử

Cài đặt dependencies theo lockfile và khởi chạy môi trường phát triển:

```bash
npm ci
npm run dev
```

Các lệnh kiểm tra mã nguồn:

| Lệnh | Mục đích |
| --- | --- |
| `npm run lint` | Kiểm tra kiểu dữ liệu TypeScript (theo script `tsc --noEmit`) |
| `npm run test` | Chạy các bài kiểm thử được khai báo trong package.json |
| `npm run build` | Biên dịch ứng dụng để triển khai |
| `npm run preview` | Xem bản build trên môi trường cục bộ |

Khi thay đổi một Feature, bổ sung hoặc cập nhật bài kiểm thử của Feature đó. Với thay đổi liên quan đến điều hướng, trình soạn thảo, lưu trữ hoặc bố cục chung, cần kiểm tra thêm các màn hình và chức năng sử dụng chung thành phần bị ảnh hưởng.
