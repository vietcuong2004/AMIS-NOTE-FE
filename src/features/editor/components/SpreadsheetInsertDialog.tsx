import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CircleChevronDown, Link2, X } from 'lucide-react';
import type { SpreadsheetData } from '@/types';
import { setSpreadsheetCellControl, setSpreadsheetCellLink, spreadsheetCell } from '../utils/spreadsheet';

export interface SpreadsheetInsertDialogState {
  kind: 'link' | 'dropdown';
  coordinate: string;
}

interface SpreadsheetInsertDialogProps {
  dialog: SpreadsheetInsertDialogState;
  sheet: SpreadsheetData;
  onUpdateSheet: (next: SpreadsheetData) => void;
  onClose: () => void;
}

/** Modal dialog for configuring a cell hyperlink or dropdown list in spreadsheets. */
export function SpreadsheetInsertDialog({
  dialog,
  sheet,
  onUpdateSheet,
  onClose,
}: SpreadsheetInsertDialogProps) {
  const existingLink = sheet.cellLinks?.[dialog.coordinate];
  const existingControl = sheet.cellControls?.[dialog.coordinate];
  const existingDropdown = existingControl?.type === 'dropdown' ? existingControl.options : undefined;
  const currentCellValue = spreadsheetCell(sheet, dialog.coordinate);

  const [url, setUrl] = useState(existingLink?.url ?? '');
  const [label, setLabel] = useState(existingLink?.label ?? currentCellValue);
  const [optionsText, setOptionsText] = useState(
    existingDropdown?.join(', ') || 'Lựa chọn 1, Lựa chọn 2, Lựa chọn 3',
  );
  const [error, setError] = useState('');

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (dialog.kind === 'link') {
      try {
        const parsed = new URL(url.trim());
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Invalid URL');
        onUpdateSheet(setSpreadsheetCellLink(sheet, dialog.coordinate, {
          url: parsed.href,
          label: label.trim() || parsed.href,
        }));
        onClose();
      } catch {
        setError('Nhập URL hợp lệ bắt đầu bằng https:// hoặc http://.');
      }
      return;
    }

    const parsedOptions = Array.from(
      new Set(
        optionsText
          .split(/[,\n]/)
          .map(item => item.trim())
          .filter(Boolean),
      ),
    );
    if (!parsedOptions.length) {
      setError('Nhập ít nhất một lựa chọn cho trình đơn thả xuống.');
      return;
    }
    onUpdateSheet(setSpreadsheetCellControl(sheet, dialog.coordinate, {
      type: 'dropdown',
      options: parsedOptions,
    }));
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[140] flex items-center justify-center bg-black/30 p-4 print:hidden"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-label={dialog.kind === 'link' ? 'Chèn đường liên kết' : 'Cấu hình trình đơn thả xuống'}
        onSubmit={handleSubmit}
        onMouseDown={event => event.stopPropagation()}
        className="w-full max-w-md rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 shadow-xl"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ui-text)]">
            {dialog.kind === 'link' ? (
              <>
                <Link2 aria-hidden="true" className="h-4 w-4 text-blue-600" />
                <span>Chèn đường liên kết ({dialog.coordinate})</span>
              </>
            ) : (
              <>
                <CircleChevronDown aria-hidden="true" className="h-4 w-4 text-blue-600" />
                <span>Trình đơn thả xuống ({dialog.coordinate})</span>
              </>
            )}
          </div>
          <button
            type="button"
            aria-label="Đóng hộp thoại"
            onClick={onClose}
            className="rounded-md p-1 text-[var(--ui-muted)] hover:bg-[var(--ui-hover)] cursor-pointer"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        {dialog.kind === 'link' ? (
          <div className="space-y-3">
            <label className="block space-y-1 text-xs font-medium text-[var(--ui-muted)]">
              <span>URL</span>
              <input
                type="text"
                autoFocus
                aria-label="URL liên kết"
                value={url}
                placeholder="https://example.com"
                onChange={event => { setUrl(event.target.value); setError(''); }}
                className="block w-full rounded-md border border-[var(--ui-border)] bg-transparent px-3 py-2 text-sm text-[var(--ui-text)] outline-none focus:border-blue-600"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium text-[var(--ui-muted)]">
              <span>Nội dung hiển thị</span>
              <input
                type="text"
                aria-label="Nội dung hiển thị"
                value={label}
                placeholder="Nhập văn bản hiển thị..."
                onChange={event => setLabel(event.target.value)}
                className="block w-full rounded-md border border-[var(--ui-border)] bg-transparent px-3 py-2 text-sm text-[var(--ui-text)] outline-none focus:border-blue-600"
              />
            </label>
          </div>
        ) : (
          <div className="space-y-2">
            <label className="block space-y-1 text-xs font-medium text-[var(--ui-muted)]">
              <span>Các lựa chọn (phân cách bằng dấu phẩy hoặc xuống dòng)</span>
              <textarea
                autoFocus
                rows={4}
                aria-label="Các lựa chọn"
                value={optionsText}
                placeholder="Chưa bắt đầu, Đang thực hiện, Hoàn thành"
                onChange={event => { setOptionsText(event.target.value); setError(''); }}
                className="block w-full rounded-md border border-[var(--ui-border)] bg-transparent px-3 py-2 text-sm text-[var(--ui-text)] outline-none focus:border-blue-600"
              />
            </label>
          </div>
        )}

        {error && <p role="alert" className="mt-2 text-xs text-red-600">{error}</p>}

        <div className="mt-4 flex items-center justify-between gap-2">
          <div>
            {dialog.kind === 'link' && existingLink && (
              <button
                type="button"
                onClick={() => {
                  onUpdateSheet(setSpreadsheetCellLink(sheet, dialog.coordinate, null));
                  onClose();
                }}
                className="rounded-md px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
              >
                Xóa liên kết
              </button>
            )}
            {dialog.kind === 'dropdown' && existingDropdown && (
              <button
                type="button"
                onClick={() => {
                  onUpdateSheet(setSpreadsheetCellControl(sheet, dialog.coordinate, null));
                  onClose();
                }}
                className="rounded-md px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
              >
                Xóa trình đơn
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[var(--ui-border)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] hover:bg-[var(--ui-hover)] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
            >
              Áp dụng
            </button>
          </div>
        </div>
      </form>
    </div>,
    document.body,
  );
}
