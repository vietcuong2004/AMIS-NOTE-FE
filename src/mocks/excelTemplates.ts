import type { Block, SpreadsheetData } from '@/types';

const statuses = ['Chưa bắt đầu', 'Đang thực hiện', 'Hoàn thành'];
export const EXCEL_CATEGORIES = ['Kế hoạch', 'Theo dõi', 'Thống kê', 'Báo cáo'] as const;

interface ExcelTemplate {
  id: string;
  title: string;
  description: string;
  category: typeof EXCEL_CATEGORIES[number];
  sheet: SpreadsheetData;
}

const templates: ExcelTemplate[] = [
  {
    id: 'excel-project-plan', title: 'Kế hoạch dự án', category: 'Kế hoạch',
    description: 'Sắp xếp các mốc, đầu việc và người phụ trách theo từng giai đoạn.',
    sheet: {
      headers: ['Giai đoạn', 'Đầu việc', 'Người phụ trách', 'Bắt đầu', 'Kết thúc', 'Trạng thái'],
      rows: [['Khởi động', 'Xác định phạm vi', 'Nhóm dự án', '', '', 'Hoàn thành'], ['Triển khai', 'Thực hiện kế hoạch', 'Nhóm triển khai', '', '', 'Đang thực hiện'], ['Nghiệm thu', 'Bàn giao kết quả', '', '', '', 'Chưa bắt đầu']],
      columnOptions: { 5: statuses },
    },
  },
];

export function spreadsheetText(sheet: SpreadsheetData): string {
  return [sheet.headers, ...sheet.rows].filter(row => row.some(Boolean)).map(row => row.join('\t')).join('\n');
}

export const EXCEL_TEMPLATES = templates.map(template => ({
  ...template,
  space: 'personal' as const,
  type: 'plan' as const,
  tags: ['Excel', template.category],
  createBlocks: (): Block[] => {
    const spreadsheet = structuredClone(template.sheet);
    spreadsheet.rows.push(...Array.from({ length: 5 }, () => spreadsheet.headers.map(() => '')));
    return [{
      id: template.id,
      type: 'spreadsheet',
      content: spreadsheetText(spreadsheet),
      properties: { spreadsheet, spreadsheetName: 'Bảng 1', spreadsheetTabs: [] },
    }];
  },
}));
