import { formatDateTime } from '@/utils/dateTime';
import { Block, BlockType, Document, Folder, User } from '@/types';
import { BRIEFING_SAMPLE_BLOCKS } from './briefingSample';

export const CURRENT_USER: User = {
  id: 'usr_vc',
  name: 'Người dùng Demo',
  avatar: '/assets/avatar-demo.svg',
  email: 'user@example.com',
  department: 'Công ty cổ phần MISA',
  currentRole: 'owner',
};

export const TEAM_MEMBERS = [
  { id: 'usr_vc', name: 'Việt Cường', email: 'cuong.viet@congty.vn', phone: '+1 202-555-0100', role: 'Quản lý Sản phẩm' },
  { id: 'usr_02', name: 'Trần Thị Thu Hà', email: 'ha.tran@congty.vn', phone: '+1 202-555-0101', role: 'Kỹ sư Trưởng (Lead Dev)' },
  { id: 'usr_03', name: 'Lê Hoàng Nam', email: 'nam.le@congty.vn', phone: '+1 202-555-0102', role: 'Thiết kế Trải nghiệm UI/UX' },
  { id: 'usr_04', name: 'Phạm Quỳnh Anh', email: 'anh.pham@congty.vn', phone: '+1 202-555-0103', role: 'Quản lý Dự án (PM)' },
  { id: 'usr_05', name: 'Đặng Tuấn Kiệt', email: 'kiet.dang@congty.vn', phone: '+1 202-555-0104', role: 'QA & Kiểm thử Hệ thống' },
  { id: 'usr_06', name: 'Nguyễn Minh Anh', email: 'minhanh.nguyen@congty.vn', phone: '+1 202-555-0105', role: 'Chuyên viên Phân tích nghiệp vụ' },
  { id: 'usr_07', name: 'Vũ Đức Huy', email: 'huy.vu@congty.vn', phone: '+1 202-555-0106', role: 'Lập trình viên Backend' },
  { id: 'usr_08', name: 'Đỗ Ngọc Linh', email: 'linh.do@congty.vn', phone: '+1 202-555-0107', role: 'Lập trình viên Frontend' },
  { id: 'usr_09', name: 'Bùi Thanh Tùng', email: 'tung.bui@congty.vn', phone: '+1 202-555-0108', role: 'Kỹ sư DevOps' },
  { id: 'usr_10', name: 'Lê Thu Trang', email: 'trang.le@congty.vn', phone: '+1 202-555-0109', role: 'Chuyên viên Nhân sự' },
];

export const INITIAL_FOLDERS: Folder[] = [
  {
    id: 'fld_bbh_giao_ban',
    name: 'BBH Giao ban',
    space: 'company',
    icon: '📁',
    createdAt: '2026-12-01T03:00:00Z',
    updatedAt: '2026-12-01T03:35:00Z',
  },
];

const NOW = Date.now();

function templateHint(id: string, type: BlockType, placeholder: string, properties: Block['properties'] = {}): Block {
  return { id, type, content: '', properties: { ...properties, placeholder } };
}

function templateList(
  id: string,
  type: 'bullet' | 'checklist',
  hints: Array<string | { placeholder: string; level?: number }>,
): Block {
  return {
    id, type, content: '',
    properties: {
      listItems: hints.map((hint, index) => ({
        id: `${id}_${index}`,
        content: '',
        placeholder: typeof hint === 'string' ? hint : hint.placeholder,
        ...(typeof hint === 'string' || !hint.level ? {} : { level: hint.level }),
      })),
    },
  };
}

function templateTable(id: string, headers: string[], rowCount: number): Block {
  return templateHint(id, 'table', 'Nhập nội dung…', {
    tableData: { headers, rows: Array.from({ length: rowCount }, () => headers.map(() => '')) },
  });
}

export const TEMPLATES = [
  {
    id: 'tpl_personal_note',
    title: 'Ghi chú cá nhân',
    description: 'Sắp xếp mục tiêu, việc cần làm, ghi chú, ý tưởng và tổng kết để theo dõi công việc mỗi ngày.',
    type: 'note' as const,
    space: 'personal' as const,
    icon: '📝',
    tags: ['Cá nhân', 'Ý tưởng', 'Ghi chú nhanh'],
    createBlocks: (): Block[] => [
      { id: 'b_t1_1', type: 'h1', content: 'Ghi chú & Kế hoạch cá nhân' },
      templateHint('b_t1_2', 'paragraph', 'Ghi lại điều bạn muốn tập trung trong ngày…'),
      { id: 'b_t1_3', type: 'h2', content: '1. Mục tiêu hôm nay' },
      templateHint('b_t1_4', 'paragraph', 'Bạn muốn đạt được điều gì hôm nay?'),
      templateList('b_t1_5', 'bullet', ['Nhập mục tiêu chính…', 'Nhập mục tiêu tiếp theo…', 'Nhập mục tiêu bổ sung…']),
      { id: 'b_t1_6', type: 'h2', content: '2. Việc cần làm' },
      templateList('b_t1_7', 'checklist', [1, 2, 3, 4, 5].map(index => `Nhập việc cần làm ${index}…`)),
      { id: 'b_t1_8', type: 'h2', content: '3. Ghi chép trong ngày' },
      { id: 'b_t1_9', type: 'h3', content: 'Buổi sáng' },
      templateHint('b_t1_10', 'paragraph', 'Ghi lại những điều đáng chú ý trong buổi sáng…'),
      { id: 'b_t1_11', type: 'h3', content: 'Buổi chiều' },
      templateHint('b_t1_12', 'paragraph', 'Ghi lại những điều đáng chú ý trong buổi chiều…'),
      { id: 'b_t1_13', type: 'h2', content: '4. Ý tưởng & Cảm hứng' },
      templateList('b_t1_14', 'bullet', ['Ghi lại một ý tưởng…', 'Ghi điều đã gợi ra ý tưởng…', 'Ghi bước có thể thử tiếp theo…']),
      templateHint('b_t1_15', 'callout', 'Ghi nhanh một ý tưởng bạn muốn phát triển…', { calloutIcon: '💡' }),
      { id: 'b_t1_16', type: 'h2', content: '5. Những việc cần theo dõi' },
      templateList('b_t1_17', 'bullet', [1, 2, 3].map(index => `Nhập việc cần theo dõi ${index}…`)),
      { id: 'b_t1_18', type: 'h2', content: '6. Tổng kết cuối ngày' },
      templateHint('b_t1_19', 'paragraph', 'Điều gì đã làm tốt? Bạn muốn cải thiện điều gì?'),
      { id: 'b_t1_20', type: 'h3', content: 'Chuẩn bị cho ngày mai' },
      templateList('b_t1_21', 'checklist', ['Nhập việc ưu tiên cho ngày mai…', 'Ghi tài liệu hoặc câu hỏi cần chuẩn bị…', 'Ghi việc còn lại cần chuyển sang ngày mai…']),
    ],
  },
  {
    id: 'tpl_meeting_minutes',
    title: 'Biên bản cuộc họp',
    description: 'Biên bản họp giao ban chuẩn theo cấu trúc chỉ đạo, công nghệ, quy trình, sự cố, lỗi/an ninh và nhân sự.',
    type: 'meeting' as const,
    space: 'company' as const,
    icon: '📋',
    tags: ['Biên bản họp', 'Giao ban', 'Nội bộ', 'Theo dõi'],
    createBlocks: (): Block[] => [
      templateHint('b_t2_title', 'h1', 'Nhập chủ đề cuộc họp…'),
      { id: 'b_t2_1', type: 'meeting_info', content: '',
        properties: { meetingDate: '', meetingTime: '', meetingLocation: '', meetingLink: '' } },
      { id: 'b_t2_2', type: 'h2', content: 'Thành phần tham dự' },
      templateTable('b_t2_attendees', ['Họ và tên', 'Bộ phận / Vai trò'], 2),
      { id: 'b_t2_3', type: 'h2', content: '1. Chỉ đạo chung' },
      templateList('b_t2_4', 'bullet', [
        'Nhập thông báo / chỉ đạo chung…',
        { placeholder: 'Chịu trách nhiệm thực hiện: …', level: 2 },
        { placeholder: 'Thời hạn: …', level: 2 },
      ]),
      { id: 'b_t2_5', type: 'h2', content: '2. Kiến trúc, công nghệ' },
      templateList('b_t2_6', 'bullet', [
        'Nhập chỉ đạo về kiến trúc, công nghệ…',
        { placeholder: 'Phạm vi áp dụng: …', level: 2 },
        { placeholder: 'Thời hạn hoàn thành: …', level: 2 },
        { placeholder: 'Chuyên gia xác nhận: …', level: 2 },
      ]),
      { id: 'b_t2_7', type: 'h2', content: '3. Chỉ đạo, truyền thông chung của Ngạch thi công' },
      templateList('b_t2_8', 'bullet', [
        'Báo cáo các chỉ số hoạt động của KSX…',
        'Báo cáo Ngạch thi công…',
      ]),
      { id: 'b_t2_9', type: 'h2', content: '3. Quy trình, bài học kinh nghiệm, tình hình xử lý yêu cầu' },
      { id: 'b_t2_10', type: 'h3', content: '1. Bài học kinh nghiệm' },
      templateList('b_t2_11', 'bullet', [
        'Tên bài học kinh nghiệm / bài viết…',
        { placeholder: 'Tác giả: …', level: 2 },
        { placeholder: 'Tóm tắt nội dung: …', level: 2 },
      ]),
      { id: 'b_t2_12', type: 'h3', content: '2. Tình hình tuân thủ quy trình' },
      templateList('b_t2_13', 'bullet', [
        'Đánh giá tuân thủ quy trình trong tuần…',
        'Nội dung truyền thông nhắc lại / lưu ý…',
      ]),
      { id: 'b_t2_14', type: 'h3', content: '3.1. Dự thảo quy trình' },
      templateTable('b_t2_15', ['STT', 'Tên tài liệu', 'Phiên bản', 'Lý do viết sửa', 'Nội dung đã sửa', 'Đối tượng đào tạo'], 2),
      { id: 'b_t2_16', type: 'h3', content: '3.2. Ban hành Quy trình' },
      templateHint('b_t2_17', 'paragraph', 'Nhập danh sách quy trình ban hành (hoặc NA)…'),
      { id: 'b_t2_18', type: 'h3', content: '4.1. Sự cố phát sinh mới trong tuần' },
      templateTable('b_t2_19', ['STT', 'Phân loại sự cố', 'Bộ phận chịu trách nhiệm phân tích', 'Mô tả chi tiết sự cố', 'Downtime/SD (phút)', 'Tgian khắc phục', 'Thời gian phát hiện', 'Thời gian PT sự cố (ngày)', 'Người phân tích', 'Các sản phẩm khác bị ảnh hưởng'], 1),
      { id: 'b_t2_20', type: 'h3', content: '4.2. Các sự cố truyền thông trong tuần' },
      templateTable('b_t2_21', ['STT', 'Phân loại sự cố', 'Bộ phận chịu trách nhiệm phân tích', 'Mô tả chi tiết sự cố', 'Downtime/SD (phút)', 'Tgian khắc phục', 'Thời gian phát hiện', 'Thời gian PT sự cố (ngày)', 'Người phân tích', 'Các sản phẩm khác bị ảnh hưởng'], 1),
      { id: 'b_t2_22', type: 'h3', content: '4.3. Các sự cố đã họp phân tích xong, chưa truyền thông' },
      templateTable('b_t2_23', ['STT', 'Phân loại sự cố', 'Bộ phận chịu trách nhiệm phân tích', 'Mô tả chi tiết sự cố', 'Downtime/SD (phút)', 'Tgian khắc phục', 'Thời gian phát hiện', 'Thời gian PT sự cố (ngày)', 'Người phân tích', 'Các sản phẩm khác bị ảnh hưởng'], 1),
      { id: 'b_t2_24', type: 'h3', content: '4.4. Các sự cố cần họp phân tích trong tuần' },
      templateTable('b_t2_25', ['STT', 'Phân loại sự cố', 'Sản phẩm', 'Mô tả chi tiết sự cố', 'Downtime/SD (phút)', 'Tgian khắc phục', 'Thời gian phát hiện', 'Thời gian PT sự cố (ngày)', 'Người phân tích', 'Các sản phẩm khác bị ảnh hưởng'], 1),
      { id: 'b_t2_26', type: 'h2', content: '4. Chỉ đạo xử lý lỗi & An ninh phần mềm' },
      { id: 'b_t2_27', type: 'h3', content: '4.2. Thống kê lỗi phát sinh & Biểu đồ xu hướng lỗi' },
      templateList('b_t2_28', 'bullet', [
        'Thống kê tỷ lệ Bug tồn trong TFS…',
        'Số lỗi tồn cuối kỳ trên JIRA…',
        'Tuổi thọ trung bình các sản phẩm SaaS / Desktop…',
        'Báo cáo tồn dự án chưa có phương án khắc phục tạm…',
      ]),
      { id: 'b_t2_29', type: 'h3', content: '4.3. Tình hình an ninh' },
      templateList('b_t2_30', 'bullet', ['Thống kê lỗi an ninh và phương án xử lý…']),
      { id: 'b_t2_31', type: 'h2', content: 'III. TÌNH HÌNH HÀNH CHÍNH NHÂN SỰ' },
      { id: 'b_t2_32', type: 'h3', content: '1. Chỉ đạo, thông báo chung về hành chính nhân sự' },
      templateList('b_t2_33', 'bullet', [
        'Nhập thông báo chế độ làm việc / lịch nghỉ / chính sách mới…',
        'Nhập hướng dẫn và lưu ý cho CBNV…',
      ]),
      { id: 'b_t2_34', type: 'h3', content: '3. Công tác đào tạo, đánh giá' },
      templateHint('b_t2_35', 'paragraph', 'Lịch đào tạo trong tuần:'),
      templateTable('b_t2_36', ['STT', 'Nội dung/Chủ đề', 'Giảng viên/Người chủ trì', 'Hình thức', 'Thời gian', 'Địa điểm', 'Đối tượng'], 2),
      templateHint('b_t2_37', 'paragraph', 'Cập nhật tiến độ các khóa đào tạo:'),
      templateTable('b_t2_38', ['STT', 'Bộ phận', 'Khóa đào tạo', 'Tỷ lệ hoàn thành', 'Ghi chú'], 2),
      { id: 'b_t2_39', type: 'h3', content: '4. Các công tác khác về nhân sự' },
      templateList('b_t2_40', 'bullet', [
        'Tình hình đi muộn / kỷ luật lao động…',
        'Link báo cáo chi tiết…',
      ]),
      { id: 'b_t2_41', type: 'h3', content: '5. Quy trình, quy định ISO' },
      templateHint('b_t2_42', 'paragraph', '5.1. Dự thảo (Truyền thông đến cấp EM, PM, PO để ghi nhận các góp ý, sửa đổi)'),
      templateTable('b_t2_43', ['STT', 'Tên tài liệu', 'Phiên bản', 'Lý do viết sửa', 'Nội dung đã sửa', 'Đối tượng đào tạo'], 2),
      templateHint('b_t2_44', 'paragraph', '5.2. Ban hành chính thức (Truyền thông, đào tạo đến toàn thể CBNV)'),
      templateTable('b_t2_45', ['Tên tài liệu', 'Phiên bản', 'Lý do sửa đổi', 'Nội dung sửa đổi', 'Phạm vi áp dụng'], 2),
      { id: 'b_t2_46', type: 'h3', content: '6. Thảo luận khác' },
      templateList('b_t2_47', 'bullet', ['Nhập nội dung trao đổi, đề xuất khác…']),
    ],
  },
  {
    id: 'tpl_work_plan',
    title: 'Kế hoạch công việc',
    description: 'Bản kế hoạch hành động chi tiết theo mục tiêu, bảng theo dõi và các mốc thời gian.',
    type: 'plan' as const,
    space: 'company' as const,
    icon: '🎯',
    tags: ['Kế hoạch', 'Dự án', 'Mục tiêu'],
    createBlocks: (): Block[] => [
      templateHint('b_t3_1', 'h1', 'Nhập tên kế hoạch hoặc dự án…'),
      templateHint('b_t3_2', 'callout', 'Mô tả mục tiêu và phạm vi của kế hoạch…', { calloutType: 'info' }),
      { id: 'b_t3_3', type: 'h2', content: '1. Bảng phân kỳ giai đoạn' },
      templateTable('b_t3_4', ['Giai đoạn', 'Nội dung triển khai', 'Thời gian', 'Người phụ trách', 'Trạng thái'], 3),
      { id: 'b_t3_5', type: 'h2', content: '2. Các tiêu chí nghiệm thu' },
      templateHint('b_t3_6', 'checklist', 'Nhập tiêu chí nghiệm thu…'),
      templateHint('b_t3_7', 'checklist', 'Nhập tiêu chí tiếp theo…'),
    ],
  },
  {
    id: 'tpl_weekly_plan',
    title: 'Kế hoạch tuần',
    description: 'Xác định mục tiêu tuần, sắp xếp công việc và tổng kết kết quả thực hiện.',
    type: 'plan' as const,
    space: 'personal' as const,
    icon: '📅',
    tags: ['Kế hoạch', 'Công việc', 'Theo tuần'],
    createBlocks: (): Block[] => [
      { id: 'b_week_1', type: 'h1', content: 'Kế hoạch tuần' },
      templateHint('b_week_2', 'paragraph', 'Nhập khoảng thời gian của tuần…'),
      { id: 'b_week_3', type: 'h2', content: 'Mục tiêu tuần này' },
      templateHint('b_week_4', 'checklist', 'Nhập mục tiêu ưu tiên…'),
      templateHint('b_week_5', 'checklist', 'Nhập mục tiêu tiếp theo…'),
      { id: 'b_week_6', type: 'h2', content: 'Công việc chính' },
      templateTable('b_week_7', ['Ngày', 'Công việc', 'Kết quả mong đợi', 'Trạng thái'], 5),
      { id: 'b_week_8', type: 'h2', content: 'Vướng mắc và hỗ trợ cần thiết' },
      templateHint('b_week_9', 'paragraph', 'Ghi lại vướng mắc và đề xuất hỗ trợ…'),
      { id: 'b_week_10', type: 'h2', content: 'Tổng kết cuối tuần' },
      templateHint('b_week_11', 'bullet', 'Ghi kết quả đạt được…'),
      templateHint('b_week_12', 'bullet', 'Ghi việc cần chuyển sang tuần sau…'),
      templateHint('b_week_13', 'bullet', 'Ghi điều cần cải thiện…'),
    ],
  },
  {
    id: 'tpl_internal_doc',
    title: 'Tài liệu nội bộ',
    description: 'Tài liệu hướng dẫn, quy trình vận hành và cẩm nang chia sẻ cho toàn thể công ty.',
    type: 'internal_doc' as const,
    space: 'company' as const,
    icon: '📚',
    tags: ['Tài liệu công ty', 'Quy trình', 'Hướng dẫn'],
    createBlocks: (): Block[] => [
      templateHint('b_t4_1', 'h1', 'Nhập tên tài liệu hoặc quy trình…'),
      templateHint('b_t4_2', 'paragraph', 'Mô tả mục đích và phạm vi áp dụng…'),
      { id: 'b_t4_3', type: 'divider', content: '' },
      { id: 'b_t4_4', type: 'h2', content: '1. Quy định chung' },
      templateHint('b_t4_5', 'bullet', 'Nhập một quy định hoặc bước thực hiện…'),
      templateHint('b_t4_6', 'bullet', 'Nhập nội dung tiếp theo…'),
      { id: 'b_t4_7', type: 'h2', content: '2. Các câu hỏi thường gặp (FAQ)' },
      templateHint('b_t4_8', 'toggle', 'Nhập câu hỏi thường gặp…', { open: false }),
    ],
  },
];

const createSampleMeetingBlocks = (): Block[] => [
  {
    id: 'b_t2_1',
    type: 'meeting_info',
    content: 'Chủ đề: Cuộc họp định kỳ thảo luận tiến độ công việc',
    properties: {
      meetingDate: formatDateTime(new Date()),
      meetingTime: '10:00 - 11:30',
      meetingLocation: 'Phòng họp chính & Online',
      meetingLink: 'https://meet.google.com/internal-sync',
    },
  },
  {
    id: 'b_t2_2',
    type: 'meeting_attendees',
    content: 'Thành phần tham dự',
    properties: {
      attendees: [
        { name: 'Nguyễn Văn Minh', role: 'Chủ trì cuộc họp', status: 'present' },
        { name: 'Trần Thị Thu Hà', role: 'Thành viên tham dự', status: 'present' },
        { name: 'Phạm Quỳnh Anh', role: 'Thư ký cuộc họp', status: 'present' },
      ],
    },
  },
  { id: 'b_t2_3', type: 'h2', content: '1. Chương trình cuộc họp' },
  {
    id: 'b_t2_4',
    type: 'meeting_agenda',
    content: 'Nội dung chi tiết',
    properties: {
      agenda: [
        { id: 'ag_tpl_1', title: 'Báo cáo tổng kết tuần vừa qua', duration: '15 phút', speaker: 'Quỳnh Anh' },
        { id: 'ag_tpl_2', title: 'Thảo luận các vướng mắc và giải pháp tháo gỡ', duration: '30 phút', speaker: 'Cả nhóm' },
      ],
    },
  },
  { id: 'b_t2_5', type: 'h2', content: '2. Kết luận cuộc họp' },
  {
    id: 'b_t2_6',
    type: 'callout',
    content: 'Các bên thống nhất giải pháp và kế hoạch triển khai cho tuần tới mà không có ý kiến phản đối.',
    properties: { calloutType: 'success' },
  },
  { id: 'b_t2_7', type: 'h2', content: '3. Đầu việc phân công (Action Items)' },
  {
    id: 'b_t2_8',
    type: 'meeting_action_items',
    content: 'Nhiệm vụ cụ thể sau cuộc họp',
    properties: {
      actionItems: [
        {
          id: 'act_tpl_1',
          task: 'Soạn thảo tài liệu hướng dẫn và gửi cho các bên liên quan',
          assignee: 'Phạm Quỳnh Anh',
          dueDate: 'Hết ngày mai',
          completed: false,
          priority: 'high',
        },
        {
          id: 'act_tpl_2',
          task: 'Cập nhật lại trạng thái trên hệ thống quản lý dự án',
          assignee: 'Trần Thị Thu Hà',
          dueDate: 'Cuối tuần',
          completed: false,
          priority: 'medium',
        },
      ],
    },
  },
];


const mockDocuments: Document[] = [
  {
    id: 'doc_amis_note_plan',
    title: 'Kế hoạch dự án AMIS NOTE',
    icon: '📄',
    space: 'personal',
    folderId: null,
    type: 'plan',
    tags: ['Kế hoạch', 'AMIS NOTE'],
    permission: 'owner',
    isPrivate: true,
    author: CURRENT_USER,
    isFavorite: false,
    isTrash: false,
    createdAt: new Date(NOW - 30 * 60 * 1000).toISOString(),
    updatedAt: new Date(NOW - 2 * 60 * 1000).toISOString(),
    blocks: [
      {
        id: 'blk_an_01',
        type: 'h1',
        content: 'Kế hoạch dự án AMIS NOTE',
      },
      {
        id: 'blk_an_02',
        type: 'paragraph',
        content:
          'Xây dựng AMIS NOTE — sản phẩm quản lý ghi chú và tài liệu kiểu Notion & Lark: ghi chú theo khối, biên bản cuộc họp, bảng tính nhúng, chia sẻ theo không gian làm việc và phân quyền chi tiết.',
      },
      {
        id: 'blk_an_03',
        type: 'h2',
        content: '1. Mục tiêu & phạm vi',
      },
      {
        id: 'blk_an_04',
        type: 'bullet',
        content: '',
        properties: {
          listItems: [
            { id: 'an_li_1', content: 'Hoàn thiện trình soạn thảo khối: tiêu đề, danh sách, bảng biểu, callout, hình ảnh.' },
            { id: 'an_li_2', content: 'Thanh tab nhiều tài liệu và quy tắc lưu theo không gian (cá nhân tự lưu, công ty lưu thủ công).' },
            { id: 'an_li_3', content: 'Thư viện mẫu: biên bản họp giao ban, bảng tính Excel, sơ đồ tư duy.' },
          ],
        },
      },
      {
        id: 'blk_an_05',
        type: 'h2',
        content: '2. Mốc thời gian',
      },
      {
        id: 'blk_an_06',
        type: 'table',
        content: 'Bảng mốc thời gian dự án',
        properties: {
          tableData: {
            headers: ['Giai đoạn', 'Thời gian', 'Đầu việc chính', 'Trạng thái'],
            rows: [
              ['GĐ1 — Nền tảng', 'Tuần 1-2', 'Khung ứng dụng, sidebar, router, trình soạn thảo cơ bản', '• Hoàn thành'],
              ['GĐ2 — Tính năng lõi', 'Tuần 3-5', 'Tab nhiều tài liệu, quy tắc lưu theo workspace, chia sẻ & phân quyền', '• Đang thực hiện'],
              ['GĐ3 — Hoàn thiện', 'Tuần 6-7', 'Thư viện mẫu, bảng tính nâng cao, tối ưu hiệu năng', '• Chưa bắt đầu'],
            ],
          },
        },
      },
      {
        id: 'blk_an_07',
        type: 'h2',
        content: '3. Phân công thực hiện',
      },
      {
        id: 'blk_an_08',
        type: 'bullet',
        content: '',
        properties: {
          listItems: [
            { id: 'an_li_4', content: 'Frontend: xây dựng trình soạn thảo, thanh tab, thư viện mẫu.' },
            { id: 'an_li_5', content: 'Backend: API tài liệu, phân quyền, lưu trữ theo không gian làm việc.' },
          ],
        },
      },
    ],
  },
  {
    id: 'doc_personal_meeting_minutes',
    title: 'Biên bản cuộc họp',
    icon: '📋',
    space: 'personal',
    folderId: null,
    type: 'meeting',
    tags: ['Biên bản họp', 'Nội bộ', 'Theo dõi'],
    permission: 'owner',
    isPrivate: true,
    author: CURRENT_USER,
    isFavorite: true,
    isTrash: false,
    createdAt: new Date(NOW - 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(NOW - 5 * 60 * 1000).toISOString(),
    blocks: createSampleMeetingBlocks()
      .map(block => ({ ...block, id: 'personal_minutes_' + block.id })),
  },
  {
    id: 'doc_company_briefing_minutes',
    title: 'Biên bản họp giao ban',
    icon: '📋',
    space: 'company',
    folderId: 'fld_bbh_giao_ban',
    type: 'meeting',
    tags: ['Biên bản họp', 'Giao ban', 'Tài liệu công ty'],
    permission: 'editor',
    isPrivate: false,
    author: {
      id: 'usr_long',
      name: 'Nguyễn Đức Long',
      avatar: 'NL',
      email: 'long.nguyen@congty.vn',
      department: 'Công ty cổ phần MISA',
    },
    isFavorite: false,
    isTrash: false,
    createdAt: '2026-12-01T03:35:00Z',
    updatedAt: '2026-12-01T03:35:00Z',
    blocks: BRIEFING_SAMPLE_BLOCKS,
  },
];

export const INITIAL_DOCUMENTS: Document[] = mockDocuments;


export interface SlashMenuItem {
  type: BlockType;
  title: string;
  description: string;
  iconName: string;
  shortcut?: string;
  group: 'text' | 'list' | 'insert' | 'layout' | 'meeting';
}

export const SLASH_GROUPS = [
  { id: 'text', name: '1. Văn bản' },
  { id: 'list', name: '2. Danh sách' },
  { id: 'insert', name: '3. Chèn' },
  { id: 'layout', name: '4. Trình bày' },
  { id: 'meeting', name: '5. Cuộc họp' },
] as const;

export const SLASH_COMMANDS: SlashMenuItem[] = [
  // Nhóm 1: Văn bản (4 mục)
  {
    type: 'paragraph',
    title: 'Đoạn văn',
    description: 'Văn bản thuần túy không định dạng đặc biệt',
    iconName: 'Type',
    shortcut: 'p',
    group: 'text',
  },
  {
    type: 'h1',
    title: 'Tiêu đề 1 (H1)',
    description: 'Tiêu đề phân đoạn lớn nhất',
    iconName: 'Heading1',
    shortcut: '#',
    group: 'text',
  },
  {
    type: 'h2',
    title: 'Tiêu đề 2 (H2)',
    description: 'Tiêu đề phân mục vừa phải',
    iconName: 'Heading2',
    shortcut: '##',
    group: 'text',
  },
  {
    type: 'h3',
    title: 'Tiêu đề 3 (H3)',
    description: 'Tiêu đề phụ phân cấp chi tiết',
    iconName: 'Heading3',
    shortcut: '###',
    group: 'text',
  },

  // Nhóm 2: Danh sách (4 mục)
  {
    type: 'bullet',
    title: 'Danh sách dấu chấm',
    description: 'Danh sách liệt kê ý cơ bản',
    iconName: 'List',
    shortcut: '-',
    group: 'list',
  },
  {
    type: 'numbered',
    title: 'Danh sách đánh số',
    description: 'Liệt kê theo thứ tự tuần tự 1, 2, 3...',
    iconName: 'ListOrdered',
    shortcut: '1.',
    group: 'list',
  },
  {
    type: 'checklist',
    title: 'Danh sách việc cần làm',
    description: 'Ô kiểm việc có thể tích hoàn thành',
    iconName: 'CheckSquare',
    shortcut: '[]',
    group: 'list',
  },
  {
    type: 'toggle',
    title: 'Danh sách thu gọn',
    description: 'Khối nội dung có thể đóng/mở',
    iconName: 'ChevronRight',
    shortcut: '>',
    group: 'list',
  },

  // Nhóm 3: Chèn (4 mục)
  {
    type: 'image',
    title: 'Hình ảnh',
    description: 'Tải lên hoặc dán liên kết ảnh',
    iconName: 'Image',
    shortcut: 'img',
    group: 'insert',
  },
  {
    type: 'file',
    title: 'Tệp đính kèm',
    description: 'Tài liệu PDF, bảng tính hoặc tệp nén',
    iconName: 'Paperclip',
    shortcut: 'file',
    group: 'insert',
  },
  {
    type: 'link',
    title: 'Liên kết web',
    description: 'Nhúng đường dẫn website có xem trước',
    iconName: 'Link',
    shortcut: 'link',
    group: 'insert',
  },
  {
    type: 'table',
    title: 'Bảng dữ liệu',
    description: 'Tạo bảng cột và dòng có thể tùy biến',
    iconName: 'Table',
    shortcut: 'table',
    group: 'insert',
  },

  // Nhóm 4: Trình bày (4 mục)
  {
    type: 'quote',
    title: 'Trích dẫn',
    description: 'Khối trích dẫn danh ngôn hoặc ghi chú nổi bật',
    iconName: 'Quote',
    shortcut: '"',
    group: 'layout',
  },
  {
    type: 'callout',
    title: 'Khối chú thích (Callout)',
    description: 'Hộp thông tin nổi bật với biểu tượng cảm xúc',
    iconName: 'AlertCircle',
    shortcut: 'box',
    group: 'layout',
  },
  {
    type: 'divider',
    title: 'Đường phân cách',
    description: 'Đường kẻ ngang phân đoạn trang',
    iconName: 'Minus',
    shortcut: '---',
    group: 'layout',
  },
  {
    type: 'code',
    title: 'Đoạn mã nguồn',
    description: 'Khối viết code có định dạng chuyên biệt',
    iconName: 'Code',
    shortcut: '```',
    group: 'layout',
  },

  // Nhóm 5: Cuộc họp (4 mục)
  {
    type: 'meeting_info',
    title: 'Thông tin cuộc họp',
    description: 'Thời gian, địa điểm và liên kết phòng họp',
    iconName: 'Calendar',
    shortcut: 'info',
    group: 'meeting',
  },
  {
    type: 'meeting_attendees',
    title: 'Người tham dự',
    description: 'Danh sách thành viên có mặt, vắng mặt',
    iconName: 'Users',
    shortcut: 'team',
    group: 'meeting',
  },
  {
    type: 'meeting_agenda',
    title: 'Chương trình họp',
    description: 'Mục tiêu thảo luận theo khung thời lượng',
    iconName: 'Clock',
    shortcut: 'agenda',
    group: 'meeting',
  },
  {
    type: 'meeting_action_items',
    title: 'Việc cần làm (Action Items)',
    description: 'Giao đầu việc kèm người phụ trách và hạn chót',
    iconName: 'CheckCheck',
    shortcut: 'todo',
    group: 'meeting',
  },
];
