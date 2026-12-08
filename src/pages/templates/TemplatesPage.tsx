import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  FileSpreadsheet,
  FileText,
  Network,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { MIND_MAP_TEMPLATES } from '@/mocks/mindMapTemplates';
import { EXCEL_TEMPLATES } from '@/mocks/excelTemplates';
import { MindMap } from '@/features/editor/components/MindMapBlock';
import { SpreadsheetGrid } from '@/features/editor/components/SpreadsheetBlock';
import { Block, SpaceType } from '@/types';
import { TemplateCard, templateCardGridClass } from '@/features/templates/components/TemplateCard';
import { CreateTemplateDialog } from '@/features/templates/components/CreateTemplateDialog';
import {
  deleteCustomTemplate,
  getCustomTemplates,
  useNoteTemplates,
} from '@/features/templates/utils/templateStore';

const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

function NoteTemplatePreview({ blocks, compact = false }: { blocks: Block[]; compact?: boolean }) {
  return <div className={`bg-[var(--ui-surface)] rounded-lg border border-[var(--ui-border)] text-left overflow-hidden ${compact ? 'max-h-full p-3 space-y-2 text-[10px]' : 'p-5 space-y-4 text-xs'}`}>
    {blocks.slice(0, compact ? 5 : undefined).map(block => {
      if (block.type === 'divider') return <hr key={block.id} className="border-[var(--ui-border)]" />;
      if (block.type === 'table') return <div key={block.id} className="overflow-hidden">
        <table className="w-full text-[10px] border-collapse"><thead><tr>{block.properties?.tableData?.headers.slice(0, 3).map((header, index) => <th key={index} className="border border-[var(--ui-border)] p-1 font-medium">{header}</th>)}</tr></thead>
          <tbody>{block.properties?.tableData?.rows.slice(0, 3).map((row, index) => <tr key={index}>{row.slice(0, 3).map((cell, index) => <td key={index} className="border border-[var(--ui-border)] p-1">{cell}</td>)}</tr>)}</tbody></table>
      </div>;
      if (block.type === 'meeting_info') return <div key={block.id} className="space-y-1"><p className="font-semibold">Thông tin cuộc họp</p><p>Ngày: __________</p><p>Thành phần: __________</p><p>Mục tiêu: __________</p></div>;
      if (block.type === 'meeting_attendees') return <div key={block.id}><p className="font-semibold mb-1">Thành phần tham dự</p>{block.properties?.attendees?.slice(0, 3).map((attendee, index) => <p key={index}>{attendee.name} · {attendee.role}</p>)}</div>;
      if (block.type === 'meeting_agenda') return <div key={block.id}>{block.properties?.agenda?.map(item => <p key={item.id} className="mb-1">• {item.title}</p>)}</div>;
      if (block.type === 'meeting_action_items') return <div key={block.id}>{block.properties?.actionItems?.map(item => <p key={item.id} className="flex gap-1 mb-1"><CheckSquare className="w-3 h-3 shrink-0" />{item.task}</p>)}</div>;
      const marker = block.type === 'checklist' ? '☐ ' : block.type === 'bullet' ? '• ' : '';
      if (block.properties?.listItems?.length) return <div key={block.id} className="space-y-1">
        {block.properties.listItems.slice(0, compact ? 2 : undefined).map(item => <p key={item.id} className="text-[var(--ui-tertiary)]">{marker}{item.content || item.placeholder}</p>)}
      </div>;
      const isHeading = /^h[1-4]$/.test(block.type);
      const tone = !block.content ? 'text-[var(--ui-tertiary)]' : isHeading ? '' : 'text-[var(--ui-muted)]';
      return <p key={block.id} className={`${isHeading ? 'font-semibold' : ''} ${tone} ${block.type === 'h1' && !compact ? 'text-base' : ''} ${compact ? 'line-clamp-2' : ''}`}>
        {marker}{block.content || block.properties?.placeholder}
      </p>;
    })}
  </div>;
}

type ScopeFilter = 'ALL' | 'CUSTOM' | 'SYSTEM';

const SCOPE_OPTIONS: Array<{ value: ScopeFilter; label: string }> = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'CUSTOM', label: 'Của tôi' },
  { value: 'SYSTEM', label: 'Có sẵn' },
];

export const TemplatesPage: React.FC<{
  activeSpace?: SpaceType;
  onEditTemplate?: (templateId: string) => void;
  onUseTemplate: (templateId: string, space?: SpaceType) => void;
}> = ({ activeSpace = 'personal', onEditTemplate, onUseTemplate }) => {
  const noteTemplates = useNoteTemplates();
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('');
  const [scope, setScope] = useState<ScopeFilter>('ALL');
  const [sort, setSort] = useState('default');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const templates = useMemo(
    () => [...noteTemplates, ...MIND_MAP_TEMPLATES, ...EXCEL_TEMPLATES].map(template => ({
      ...template,
      displayTitle: 'sheet' in template ? `${template.title} (Excel)` : template.title,
      blocks: template.createBlocks(),
    })),
    [noteTemplates],
  );

  const tags = [...new Set(templates.flatMap(template => template.tags))];
  const filtered = templates.filter(template => {
    const isCustom = 'isCustom' in template && !!template.isCustom;
    if (scope === 'CUSTOM' && !isCustom) return false;
    if (scope === 'SYSTEM' && isCustom) return false;
    return (!topic || template.tags.includes(topic))
      && normalize([template.title, template.description, ...template.tags].join(' ')).includes(normalize(query.trim()));
  });
  if (sort === 'name') filtered.sort((a, b) => a.title.localeCompare(b.title, 'vi'));

  const selectedIndex = selectedId ? filtered.findIndex(template => template.id === selectedId) : -1;
  const selected = selectedIndex >= 0 ? filtered[selectedIndex] : null;
  const selectedIsCustom = !!(selected && 'isCustom' in selected && selected.isCustom);
  const selectedCustomRecord = selectedIsCustom && selected
    ? getCustomTemplates().find(item => item.id === selected.id)
    : undefined;

  useEffect(() => {
    if (!selected || createDialogOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedId(null);
        setConfirmDeleteId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected, createDialogOpen]);

  const controlClass = 'rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-xs focus:outline-none focus:border-[#86868B]';

  return <div className="flex-1 min-h-0 overflow-y-auto bg-[var(--ui-surface)] p-5 md:p-8 space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Mẫu ghi chú</h1>
        <p className="text-sm text-[var(--ui-muted)] mt-1">Bắt đầu nhanh với cấu trúc ghi chú có sẵn hoặc tự thiết kế mẫu riêng.</p>
      </div>
      <button
        type="button"
        aria-label="Tạo mẫu"
        onClick={() => setCreateDialogOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#1f59b6] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#194b9b] shadow-2xs cursor-pointer"
      >
        <Plus className="size-4" />
        <span>Tạo mẫu</span>
      </button>
    </div>

    <div className="space-y-3">
      <div role="group" aria-label="Phạm vi mẫu" className="flex flex-wrap items-center gap-2">
        {SCOPE_OPTIONS.map(option => (
          <button
            key={option.value}
            type="button"
            aria-pressed={scope === option.value}
            onClick={() => setScope(option.value)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
              scope === option.value
                ? 'border-[#1f59b6] bg-blue-50 text-[#1f59b6]'
                : 'border-[var(--ui-border)] text-[var(--ui-text-secondary)] hover:bg-[var(--ui-hover)]'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative flex-1 min-w-44 max-w-sm"><Search className="absolute left-3 top-2.5 w-4 h-4 text-[var(--ui-tertiary)]" />
          <input aria-label="Tìm kiếm mẫu" value={query} onChange={event => setQuery(event.target.value)} placeholder="Tìm kiếm mẫu..." className={`${controlClass} w-full pl-9`} />
        </label>
        <select aria-label="Chủ đề mẫu" className={controlClass} value={topic} onChange={event => setTopic(event.target.value)}><option value="">Tất cả chủ đề</option>{tags.map(tag => <option key={tag} value={tag}>{tag}</option>)}</select>
        <select aria-label="Sắp xếp mẫu" className={controlClass} value={sort} onChange={event => setSort(event.target.value)}><option value="default">Sắp xếp mặc định</option><option value="name">Tên A–Z</option></select>
      </div>
    </div>

    {!filtered.length ? <div className="py-16 text-center space-y-3"><p className="text-sm text-[var(--ui-muted)]">Không tìm thấy mẫu phù hợp.</p><button type="button" className="text-xs underline cursor-pointer" onClick={() => { setQuery(''); setTopic(''); setScope('ALL'); }}>Xóa bộ lọc</button></div> :
      <div className="@container min-w-0">
        <div className={templateCardGridClass}>
          {filtered.map(template => {
            const icon = 'diagram' in template ? Network : 'sheet' in template ? FileSpreadsheet : FileText;
            const tone = 'diagram' in template ? 'blue' : 'sheet' in template ? 'green' : undefined;
            const isCustom = 'isCustom' in template && !!template.isCustom;
            const preview = 'diagram' in template ? <MindMap root={template.diagram} preview />
              : 'sheet' in template ? <SpreadsheetGrid sheet={template.sheet} compact minRows={8} />
              : <NoteTemplatePreview blocks={template.blocks} compact />;
            return <TemplateCard key={template.id} id={template.id} title={template.displayTitle} description={template.description}
              Icon={icon} tone={tone} badge={isCustom ? 'Của tôi' : 'Có sẵn'} badgeTone={isCustom ? 'custom' : 'system'}
              preview={preview} selected={selected?.id === template.id}
              onPreview={() => {
                setSelectedId(template.id);
                setConfirmDeleteId(null);
              }}
              onUse={() => onUseTemplate(template.id, activeSpace)} />;
          })}
        </div>
      </div>}

    {selected && (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Xem trước ${selected.displayTitle}`}
        data-template-preview-dialog
        className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        onMouseDown={event => {
          if (event.target === event.currentTarget) {
            setSelectedId(null);
            setConfirmDeleteId(null);
          }
        }}
      >
        <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] shadow-2xl">
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--ui-border)] px-5 py-3.5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-lg font-semibold text-[var(--ui-text)]">{selected.displayTitle}</h2>
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                    selectedIsCustom
                      ? 'border-blue-200 bg-blue-50 text-[#1f59b6]'
                      : 'border-neutral-200 bg-neutral-100 text-neutral-600'
                  }`}
                >
                  {selectedIsCustom ? 'Của tôi' : 'Có sẵn'}
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-[var(--ui-muted)]">{selected.description}</p>
            </div>

            <button
              type="button"
              aria-label="Đóng xem trước"
              title="Đóng xem trước"
              onClick={() => {
                setSelectedId(null);
                setConfirmDeleteId(null);
              }}
              className="shrink-0 rounded-lg p-1.5 text-[var(--ui-muted)] hover:bg-[var(--ui-hover)] hover:text-[var(--ui-text)] cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto bg-[var(--ui-subtle)]/40 p-5 space-y-4">
            <div className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-3">
              {'diagram' in selected ? <MindMap root={selected.diagram} preview /> : 'sheet' in selected
                ? <SpreadsheetGrid sheet={selected.sheet} minRows={8} /> : <NoteTemplatePreview blocks={selected.blocks} />}
            </div>
            {!('diagram' in selected) && !('sheet' in selected) && (
              <div className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 space-y-2">
                <p className="text-xs font-semibold text-[var(--ui-text)]">Bao gồm các phần:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {selected.blocks
                    .filter(block => (/^h[1-4]$/.test(block.type) && block.content) || block.type.startsWith('meeting_'))
                    .map(block => (
                      <p key={block.id} className="flex items-center gap-2 text-xs text-[var(--ui-muted)]">
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{block.type === 'meeting_info' ? 'Thông tin cuộc họp' : block.content}</span>
                      </p>
                    ))}
                </div>
              </div>
            )}
          </div>

          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--ui-border)] bg-[var(--ui-surface)] px-5 py-3.5">
            <div className="flex flex-wrap items-center gap-2">
              {!('diagram' in selected) && !('sheet' in selected) && selectedCustomRecord && (
                <>
                  <button
                    type="button"
                    onClick={() => onEditTemplate?.(selectedCustomRecord.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-xs font-medium text-[var(--ui-text)] hover:bg-[var(--ui-hover)] cursor-pointer"
                  >
                    <Pencil className="size-3.5" />
                    <span>Chỉnh sửa</span>
                  </button>
                  {confirmDeleteId === selectedCustomRecord.id ? (
                    <div className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs">
                      <span className="font-medium text-red-700">Xóa mẫu này?</span>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded px-2 py-1 text-[var(--ui-text)] hover:bg-white cursor-pointer"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteCustomTemplate(selectedCustomRecord.id);
                          setConfirmDeleteId(null);
                          setSelectedId(null);
                        }}
                        className="rounded bg-red-600 px-2 py-1 font-medium text-white hover:bg-red-700 cursor-pointer"
                      >
                        Xóa
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Xóa mẫu ${selected.displayTitle}`}
                      onClick={() => setConfirmDeleteId(selectedCustomRecord.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-[var(--ui-surface)] px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                      <span>Xóa</span>
                    </button>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  setConfirmDeleteId(null);
                }}
                className="rounded-lg border border-[var(--ui-border)] px-4 py-2 text-xs font-medium text-[var(--ui-text)] hover:bg-[var(--ui-hover)] cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => onUseTemplate(selected.id, activeSpace)}
                className="rounded-lg theme-primary bg-[var(--ui-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--ui-primary-hover)] cursor-pointer"
              >
                Sử dụng mẫu
              </button>
            </div>
          </footer>
        </div>
      </div>
    )}

    <CreateTemplateDialog
      isOpen={createDialogOpen}
      defaultSpace={activeSpace}
      onClose={() => setCreateDialogOpen(false)}
      onCreated={created => {
        setSelectedId(created.id);
        onEditTemplate?.(created.id);
      }}
    />
  </div>;
};
