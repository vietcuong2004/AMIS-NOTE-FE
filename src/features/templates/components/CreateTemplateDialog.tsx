import React, { useEffect, useState } from 'react';
import { LayoutTemplate, X } from 'lucide-react';
import type { SpaceType } from '@/types';
import type { CustomNoteTemplate } from '../types/templates';
import { createCustomTemplate } from '../utils/templateStore';

export function CreateTemplateDialog({
  isOpen,
  defaultSpace = 'personal',
  onClose,
  onCreated,
}: {
  isOpen: boolean;
  defaultSpace?: SpaceType;
  onClose: () => void;
  onCreated: (template: CustomNoteTemplate) => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTitle('');
    setDescription('');
    setError('');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Vui lòng nhập tên mẫu.');
      return;
    }
    const created = createCustomTemplate({
      title: cleanTitle,
      description: description.trim() || 'Mẫu ghi chú do bạn tự tạo.',
      space: defaultSpace,
      tags: ['Mẫu của tôi'],
      blocks: [{ id: `blk_${crypto.randomUUID()}`, type: 'paragraph', content: '' }],
    });
    onCreated(created);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-template-dialog-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-lg bg-blue-50 text-[#1f59b6]">
              <LayoutTemplate className="size-4" />
            </span>
            <h2 id="create-template-dialog-title" className="text-base font-semibold text-[var(--ui-text)]">
              Tạo mẫu ghi chú
            </h2>
          </div>
          <button
            type="button"
            aria-label="Đóng hộp thoại tạo mẫu"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--ui-muted)] hover:bg-[var(--ui-hover)] cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-3">
          <label className="block">
            <span className="block text-xs font-medium text-[var(--ui-text-secondary)] mb-1">Tên mẫu *</span>
            <input
              type="text"
              autoFocus
              aria-label="Tên mẫu"
              value={title}
              onChange={event => {
                setTitle(event.target.value);
                setError('');
              }}
              placeholder="Nhập tên mẫu ghi chú..."
              className="w-full rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-sm text-[var(--ui-text)] focus:border-[#1f59b6] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-[var(--ui-text-secondary)] mb-1">Mô tả ngắn</span>
            <textarea
              rows={3}
              aria-label="Mô tả ngắn"
              value={description}
              onChange={event => setDescription(event.target.value)}
              placeholder="Nhập mô tả ngắn cho mẫu..."
              className="w-full resize-none rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-sm text-[var(--ui-text)] focus:border-[#1f59b6] focus:outline-none"
            />
          </label>

          {error && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {error}
            </p>
          )}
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
            Tạo
          </button>
        </div>
      </form>
    </div>
  );
}
