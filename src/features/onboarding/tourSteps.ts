export const ONBOARDING_STATUS_KEY = 'misa_notes_onboarding_v1';
export const ONBOARDING_DEFERRED_KEY = 'misa_notes_onboarding_deferred_v1';
export const ONBOARDING_STEP_KEY = 'misa_notes_onboarding_step_v1';

export const tourSteps = [
  {
    target: 'workspace',
    placement: 'right',
    title: 'Không gian làm việc của bạn',
    description: 'Bạn có thể dễ dàng chuyển đổi giữa không gian ghi chép cá nhân và kho tài liệu chung của công ty. Mỗi không gian phục vụ một nhu cầu làm việc riêng của bạn.',
  },
  {
    target: 'create-document',
    placement: 'right',
    title: 'Bắt đầu với một tài liệu mới',
    description: 'Mọi ý tưởng đều bắt đầu từ một trang giấy trắng. Hãy tạo tài liệu mới để lưu lại ý tưởng, ghi chép cuộc họp hoặc lên kế hoạch cho công việc của bạn.',
  },
  {
    target: 'create-folder',
    placement: 'right',
    title: 'Sắp xếp tài liệu theo cách của bạn',
    description: 'Tạo thư mục để tổ chức tài liệu theo chủ đề, công việc hoặc dự án, giúp bạn dễ dàng quản lý và tìm lại thông tin khi cần.',
  },
  {
    target: 'quick-actions',
    placement: 'right',
    title: 'Ghi chép nhanh hơn với các mẫu có sẵn',
    description: 'Không cần bắt đầu mọi thứ từ đầu. Khám phá các mẫu tài liệu và tiện ích có sẵn để tiết kiệm thời gian và bắt đầu công việc nhanh chóng hơn.',
  },
  {
    target: 'folder-tree',
    placement: 'right',
    title: 'Mọi tài liệu trong tầm tay',
    description: 'Dễ dàng truy cập, điều hướng và quản lý tài liệu của bạn tại đây. Bạn cũng có thể đánh dấu yêu thích những tài liệu thường xuyên sử dụng để truy cập nhanh hơn.',
  },
  {
    target: 'search',
    placement: 'bottom',
    title: 'Tìm đúng thông tin, nhanh chóng',
    description: 'Chỉ cần nhập từ khóa, bạn có thể nhanh chóng tìm thấy tài liệu mình cần mà không phải mở từng thư mục.',
  },
  {
    target: 'quick-note',
    placement: 'right',
    title: 'Ghi lại ý tưởng với Ghi chú nhanh',
    description: 'Ghi lại ý tưởng ngay trên trang đang mở. Dùng biểu tượng bút ở cuối thanh bên hoặc phím tắt Ctrl + / để mở Ghi chú nhanh.',
  },
] as const;

export type TourStep = (typeof tourSteps)[number];
export type TourPhase = 'welcome' | 'complete' | number;
