import React, { useEffect, useState } from 'react';
import { LayoutTemplate, X } from 'lucide-react';
import type { Block, Document, SpaceType } from '@/types';
import type { CustomNoteTemplate } from '../types/templates';
import { createCustomTemplate } from '../utils/templateStore';

const TEMPLATE_ICONS = ['📄', '📝', '📋', '🎯', '📅', '📖', '💡', '🚀'];

function prepareBlocksForTemplate(blocks: Block[], convertEmptyToPlaceholder: boolean): Block[] {
  return blocks.map(original => {
    const block = structuredClone(original);
    if (convertEmptyToPlaceholder) {
      if (block.type === 'paragraph' && !block.content.trim()) {
        block.properties = { ...block.properties, placeholder: block.properties?.placeholder || 'Nhập nội dung…' };
      } else if (block.type === 'table' && block.properties?.tableData) {
        block.properties = {
          ...block.properties,
          placeholder: block.properties.placeholder || 'Nhập nội dung…',
        };
      }
    }
    return block;
  });
}

export function SaveAsTemplateModal({
  isOpen,
  document,
  onClose,
  onSaved,
}: {
  isOpen: boolean;
  document: Document;
  onClose: () => void;
  onSaved: (template: CustomNoteTemplate) => void;
}) {
  const [title, setTitle] = useState(document.title || 'Mẫu ghi chú mới');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState(document.icon || '📄');
  const [tagsText, setTagsText] = useState(document.tags.join(', '));
  const [space, setSpace] = useState<SpaceType>(document.space);
  const [usePlaceholders, setUsePlaceholders] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTitle(document.title.trim() || 'Mẫu ghi chú mới');
    setDescription('');
    setIcon(document.icon || '📄');
    setTagsText(document.tags.join(', '));
    setSpace(document.space);
    setUsePlaceholders(true);
    setError('');
  }, [isOpen, document.id, document.title, document.icon, document.tags, document.space]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Vui lòng nhập tên mẫu ghi chú.');
      return;
    }
    const parsedTags = tagsText
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);
    const created = createCustomTemplate({
      title: trimmed,
      description: description.trim() || `Tạo từ tài liệu "${document.title || 'Ghi chú'}"`,
      icon,
      type: document.type,
      space,
      tags: parsedTags.length ? parsedTags : [space === 'personal' ? 'Mẫu của tôi' : 'Mẫu công ty'],
      blocks: prepareBlocksForTemplate(document.blocks, usePlaceholders),
    });
    onSaved(created);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-template-modal-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-lg bg-blue-50 text-[#1f59b6]">
              <LayoutTemplate className="size-4" />
            </span>
            <div>
              <h2 id="save-template-modal-title" className="text-base font-semibold text-[var(--ui-text)]">
                Lưu thành mẫu ghi chú
              </h2>
              <p className="text-xs text-[var(--ui-muted)]">
                Tái sử dụng nhanh cấu trúc tài liệu này cho các ghi chú sau.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Đóng hộp thoại lưu mẫu"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--ui-muted)] hover:bg-[var(--ui-hover)] cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <span className="block text-xs font-medium text-[var(--ui-text-secondary)] mb-1.5">Biểu tượng</span>
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATE_ICONS.map(emoji => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setIcon(emoji)}
                  className={`size-8 rounded-lg border text-base transition-colors cursor-pointer ${
                    icon === emoji
                      ? 'border-[#1f59b6] bg-blue-50'
                      : 'border-[var(--ui-border)] hover:bg-[var(--ui-hover)]'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-[var(--ui-text-secondary)] mb-1">Tên mẫu *</span>
            <input
              type="text"
              autoFocus
              aria-label="Tên mẫu"
              value={title}
              onChange={event => { setTitle(event.target.value); setError(''); }}
              placeholder="Nhập tên mẫu ghi chú..."
              className="w-full rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-sm text-[var(--ui-text)] focus:border-[#1f59b6] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-[var(--ui-text-secondary)] mb-1">Mô tả ngắn</span>
            <textarea
              rows={2}
              aria-label="Mô tả mẫu"
              value={description}
              onChange={event => setDescription(event.target.value)}
              placeholder="Mô tả mục đích sử dụng của mẫu..."
              className="w-full resize-none rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-sm text-[var(--ui-text)] focus:border-[#1f59b6] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-[var(--ui-text-secondary)] mb-1">Chủ đề / Thẻ (cách nhau bằng dấu phẩy)</span>
            <input
              type="text"
              aria-label="Chủ đề mẫu"
              value={tagsText}
              onChange={event => setTagsText(event.target.value)}
              placeholder="VD: Biên bản họp, Nội bộ, Kế hoạch"
              className="w-full rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-sm text-[var(--ui-text)] focus:border-[#1f59b6] focus:outline-none"
            />
          </label>

          <div>
            <span className="block text-xs font-medium text-[var(--ui-text-secondary)] mb-1.5">Phạm vi lưu mẫu</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-label="Mẫu của tôi"
                aria-pressed={space === 'personal'}
                onClick={() => setSpace('personal')}
                className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                  space === 'personal'
                    ? 'border-[#1f59b6] bg-blue-50/70 text-[#1f59b6] font-semibold'
                    : 'border-[var(--ui-border)] text-[var(--ui-text)] hover:bg-[var(--ui-hover)]'
                }`}
              >
                <div>Mẫu của tôi</div>
                <div className="mt-0.5 text-[11px] font-normal text-[var(--ui-muted)]">Lưu vào không gian cá nhân</div>
              </button>
              <button
                type="button"
                aria-label="Mẫu công ty"
                aria-pressed={space === 'company'}
                onClick={() => setSpace('company')}
                className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                  space === 'company'
                    ? 'border-[#1f59b6] bg-blue-50/70 text-[#1f59b6] font-semibold'
                    : 'border-[var(--ui-border)] text-[var(--ui-text)] hover:bg-[var(--ui-hover)]'
                }`}
              >
                <div>Mẫu công ty</div>
                <div className="mt-0.5 text-[11px] font-normal text-[var(--ui-muted)]">Chia sẻ cho toàn công ty</div>
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--ui-text-secondary)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={usePlaceholders}
              onChange={event => setUsePlaceholders(event.target.checked)}
              className="size-4 rounded border-[var(--ui-border)] accent-[#1f59b6]"
            />
            <span>Đặt gợi ý nhập liệu cho các đoạn/bảng trống</span>
          </label>

          {error && <p className="text-xs text-red-600">{error}</p>}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--ui-border)] pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--ui-border)] px-4 py-2 text-xs font-medium text-[var(--ui-text)] hover:bg-[var(--ui-hover)] cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#1f59b6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#194b9b] cursor-pointer"
          >
            Lưu mẫu
          </button>
        </div>
      </form>
    </div>
  );
}
