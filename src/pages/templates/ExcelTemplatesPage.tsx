import { FileSpreadsheet } from 'lucide-react';
import { EXCEL_TEMPLATES } from '@/mocks/excelTemplates';
import { SpreadsheetGrid } from '@/features/editor/components/SpreadsheetBlock';
import type { Folder, SpaceType } from '@/types';
import { TemplateGallery } from '@/features/templates/components/TemplateGallery';

export function ExcelTemplatesPage({ space, folder, onBack, onUseTemplate }: {
  space: SpaceType; folder?: Folder; onBack: () => void; onUseTemplate: (id: string) => void;
}) {
  return <TemplateGallery
    backLabel={folder?.name ?? (space === 'company' ? 'Tài liệu công ty' : 'Ghi chép của tôi')}
    pageLabel="Tạo mẫu Excel" title="Tạo file Excel từ mẫu" templateLabel="mẫu Excel"
    Icon={FileSpreadsheet} tone="green" templates={EXCEL_TEMPLATES}
    renderPreview={template => <SpreadsheetGrid sheet={template.sheet} compact minRows={8} />}
    onBack={onBack} onUseTemplate={onUseTemplate}
  />;
}
