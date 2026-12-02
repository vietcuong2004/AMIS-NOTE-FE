import React from 'react';
import { Calendar, FileSpreadsheet, FileText, Network, Users, X } from 'lucide-react';

interface QuickActionMenuProps {
  positionClassName: string;
  onClose: () => void;
  onOpenMindMaps: () => void;
  onOpenExcelTemplates: () => void;
  onSelectTemplate: (templateId: string) => void;
}

const QUICK_TEMPLATES = [
  { id: 'tpl_personal_note', label: 'Ghi chú', Icon: FileText },
  { id: 'tpl_meeting_minutes', label: 'Biên bản cuộc họp', Icon: Users },
  { id: 'tpl_weekly_plan', label: 'Kế hoạch tuần', Icon: Calendar },
];

/** Shared sidebar quick-action popover. */
export const QuickActionMenu: React.FC<QuickActionMenuProps> = ({
  positionClassName,
  onClose,
  onOpenMindMaps,
  onOpenExcelTemplates,
  onSelectTemplate,
}) => {
  return (
    <div
      id="quick-action-dialog"
      role="dialog"
      aria-label="Thao tác nhanh"
      className={`absolute ${positionClassName} z-50 w-52 max-h-[calc(100dvh-120px)] overflow-y-auto bg-[var(--ui-surface)] rounded-2xl ios-elevated-shadow border border-[var(--ui-border)] py-2 animate-in fade-in zoom-in-95 duration-100 space-y-0.5`}
    >
      <div className="px-3.5 py-1 flex items-center justify-between text-[11px] font-semibold text-[var(--ui-tertiary)]">
        <span>Thao tác nhanh</span>
        <button
          type="button"
          autoFocus
          aria-label="Đóng thao tác nhanh"
          title="Đóng thao tác nhanh"
          onClick={onClose}
          className="p-1 rounded-md hover:bg-[var(--ui-hover)] hover:text-[var(--ui-text)]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {QUICK_TEMPLATES.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => {
            onSelectTemplate(id);
            onClose();
          }}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[var(--ui-text)] hover:bg-[var(--ui-hover)] transition-colors cursor-pointer"
        >
          <Icon aria-hidden="true" className="w-4 h-4 text-[var(--ui-text)] stroke-[1.75] shrink-0" />
          <span className="truncate">{label}</span>
        </button>
      ))}
      <button type="button" onClick={() => { onOpenExcelTemplates(); onClose(); }}
        className="mx-1.5 flex w-[calc(100%_-_12px)] items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[var(--ui-text)] hover:bg-[var(--ui-hover)]">
        <FileSpreadsheet aria-hidden="true" className="h-4 w-4 shrink-0 text-green-700" />Tạo mẫu Excel
      </button>
      <button type="button" onClick={() => { onOpenMindMaps(); onClose(); }}
        className="mx-1.5 flex w-[calc(100%_-_12px)] items-center gap-2.5 rounded-lg bg-blue-500/10 px-2.5 py-2 text-sm font-semibold text-[var(--ui-accent)] hover:bg-blue-500/20">
        <Network aria-hidden="true" className="h-4 w-4 shrink-0" />Sơ đồ tư duy
      </button>
    </div>
  );
};
