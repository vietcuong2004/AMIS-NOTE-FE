import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CircleChevronDown,
  ClipboardList,
  ClipboardPaste,
  Copy,
  Link2,
  Plus,
  Scissors,
  SquareCheck,
  Trash2,
} from 'lucide-react';
import type { SpreadsheetCellStyle, SpreadsheetData } from '@/types';
import {
  changeSpreadsheetColumns,
  changeSpreadsheetRows,
  setSpreadsheetCell,
  setSpreadsheetCellControl,
  shiftSpreadsheetColumnCell,
  shiftSpreadsheetRowCell,
  spreadsheetCell,
  spreadsheetValue,
} from '../utils/spreadsheet';

export interface SpreadsheetCellClipboard {
  value: string;
  evaluated: string;
  style?: SpreadsheetCellStyle;
}

export interface SpreadsheetCellContextTarget {
  coordinate: string;
  row: number;
  column: number;
  x: number;
  y: number;
}

interface SpreadsheetCellContextMenuProps {
  target: SpreadsheetCellContextTarget;
  sheet: SpreadsheetData;
  clipboard: SpreadsheetCellClipboard | null;
  onCopyToClipboard: (entry: SpreadsheetCellClipboard) => void;
  onUpdateSheet: (next: SpreadsheetData) => void;
  onOpenInsertDialog: (kind: 'link' | 'dropdown', coordinate: string) => void;
  onClose: () => void;
}

type SubmenuKey = 'pasteSpecial' | 'insertCell' | 'deleteCell';

function SubmenuArrow() {
  return (
    <svg aria-hidden="true" viewBox="0 0 6 10" className="h-2 w-1.5 shrink-0 fill-current text-[var(--ui-muted)]">
      <path d="M0 0l6 5-6 5z" />
    </svg>
  );
}

/** Google Sheets-style context menu opened when right-clicking a spreadsheet cell. */
export function SpreadsheetCellContextMenu({
  target,
  sheet,
  clipboard,
  onCopyToClipboard,
  onUpdateSheet,
  onOpenInsertDialog,
  onClose,
}: SpreadsheetCellContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: target.x, top: target.y });
  const [submenu, setSubmenu] = useState<SubmenuKey | null>(null);
  const [flipSubmenuLeft, setFlipSubmenuLeft] = useState(false);

  useLayoutEffect(() => {
    const element = menuRef.current;
    if (!element) return;
    const updatePosition = () => {
      const rect = element.getBoundingClientRect();
      const left = Math.max(8, Math.min(target.x, window.innerWidth - rect.width - 8));
      const top = Math.max(8, Math.min(target.y, window.innerHeight - rect.height - 8));
      setPosition({ left, top });
      setFlipSubmenuLeft(left + rect.width + 200 > window.innerWidth);
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [target.x, target.y]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [onClose]);

  const captureCell = (): SpreadsheetCellClipboard => {
    const raw = spreadsheetCell(sheet, target.coordinate);
    const computed = raw.startsWith('=') ? String(spreadsheetValue(sheet, target.coordinate)) : raw;
    return {
      value: raw,
      evaluated: computed,
      style: sheet.cellStyles?.[target.coordinate],
    };
  };

  const writeBrowserClipboard = (text: string) => {
    try {
      navigator.clipboard?.writeText(text)?.catch(() => {});
    } catch {
      // Ignore clipboard write errors in restricted environments.
    }
  };

  const readPasteText = async (): Promise<string | null> => {
    try {
      if (navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text) return text;
      }
    } catch {
      // Fall back to internal clipboard when browser clipboard read is unavailable.
    }
    return clipboard?.value ?? null;
  };

  const handleCut = () => {
    const entry = captureCell();
    onCopyToClipboard(entry);
    writeBrowserClipboard(entry.value);
    onUpdateSheet(setSpreadsheetCell(sheet, target.coordinate, ''));
    onClose();
  };

  const handleCopy = () => {
    const entry = captureCell();
    onCopyToClipboard(entry);
    writeBrowserClipboard(entry.value);
    onClose();
  };

  const handlePaste = async () => {
    const text = await readPasteText();
    if (text !== null) {
      onUpdateSheet(setSpreadsheetCell(sheet, target.coordinate, text));
    }
    onClose();
  };

  const handlePasteValuesOnly = async () => {
    if (clipboard) {
      onUpdateSheet(setSpreadsheetCell(sheet, target.coordinate, clipboard.evaluated));
    } else {
      const text = await readPasteText();
      if (text !== null) {
        onUpdateSheet(setSpreadsheetCell(sheet, target.coordinate, text));
      }
    }
    onClose();
  };

  const handlePasteStyleOnly = () => {
    if (clipboard?.style) {
      onUpdateSheet({
        ...sheet,
        cellStyles: {
          ...sheet.cellStyles,
          [target.coordinate]: { ...clipboard.style },
        },
      });
    }
    onClose();
  };

  const submenuPositionClass = flipSubmenuLeft ? 'right-full mr-0.5' : 'left-full ml-0.5';
  const itemClass =
    'flex w-full items-center justify-between gap-4 px-3 py-1.5 text-left text-sm text-[var(--ui-text)] hover:bg-[var(--ui-hover)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer';

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label="Thao tác ô bảng tính"
      style={{ left: `${position.left}px`, top: `${position.top}px` }}
      onMouseDown={event => event.stopPropagation()}
      onContextMenu={event => event.preventDefault()}
      className="fixed z-[120] w-64 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] py-1 shadow-xl select-none print:hidden"
    >
      <button type="button" role="menuitem" onClick={handleCut} onMouseEnter={() => setSubmenu(null)} className={itemClass}>
        <span className="flex items-center gap-3">
          <Scissors aria-hidden="true" className="h-4 w-4 text-[var(--ui-muted)]" />
          <span>Cắt</span>
        </span>
        <span className="text-xs text-[var(--ui-muted)]">Ctrl+X</span>
      </button>

      <button type="button" role="menuitem" onClick={handleCopy} onMouseEnter={() => setSubmenu(null)} className={itemClass}>
        <span className="flex items-center gap-3">
          <Copy aria-hidden="true" className="h-4 w-4 text-[var(--ui-muted)]" />
          <span>Sao chép</span>
        </span>
        <span className="text-xs text-[var(--ui-muted)]">Ctrl+C</span>
      </button>

      <button type="button" role="menuitem" onClick={() => { void handlePaste(); }} onMouseEnter={() => setSubmenu(null)} className={itemClass}>
        <span className="flex items-center gap-3">
          <ClipboardPaste aria-hidden="true" className="h-4 w-4 text-[var(--ui-muted)]" />
          <span>Dán</span>
        </span>
        <span className="text-xs text-[var(--ui-muted)]">Ctrl+V</span>
      </button>

      <div
        className="relative"
        onMouseEnter={() => setSubmenu('pasteSpecial')}
        onMouseLeave={() => setSubmenu(current => (current === 'pasteSpecial' ? null : current))}
      >
        <button
          type="button"
          role="menuitem"
          aria-haspopup="menu"
          aria-expanded={submenu === 'pasteSpecial'}
          onClick={() => setSubmenu(current => (current === 'pasteSpecial' ? null : 'pasteSpecial'))}
          className={`${itemClass} ${submenu === 'pasteSpecial' ? 'bg-[var(--ui-hover)]' : ''}`}
        >
          <span className="flex items-center gap-3">
            <ClipboardList aria-hidden="true" className="h-4 w-4 text-[var(--ui-muted)]" />
            <span>Dán đặc biệt</span>
          </span>
          <SubmenuArrow />
        </button>
        {submenu === 'pasteSpecial' && (
          <div
            role="menu"
            aria-label="Tùy chọn dán đặc biệt"
            className={`absolute -top-1 ${submenuPositionClass} min-w-44 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] py-1 shadow-xl z-[130]`}
          >
            <button type="button" role="menuitem" onClick={() => { void handlePasteValuesOnly(); }} className={itemClass}>
              <span>Chỉ dán giá trị</span>
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={!clipboard?.style}
              onClick={handlePasteStyleOnly}
              className={itemClass}
            >
              <span>Chỉ dán định dạng</span>
            </button>
          </div>
        )}
      </div>

      <div role="separator" className="my-1 border-t border-[var(--ui-border)]" />

      <button
        type="button"
        role="menuitem"
        disabled={target.row === 0}
        onMouseEnter={() => setSubmenu(null)}
        onClick={() => {
          onUpdateSheet(changeSpreadsheetRows(sheet, target.row - 1));
          onClose();
        }}
        className={itemClass}
      >
        <span className="flex items-center gap-3">
          <Plus aria-hidden="true" className="h-4 w-4 text-[var(--ui-muted)]" />
          <span>Chèn 1 hàng lên trên</span>
        </span>
      </button>

      <button
        type="button"
        role="menuitem"
        onMouseEnter={() => setSubmenu(null)}
        onClick={() => {
          onUpdateSheet(changeSpreadsheetColumns(sheet, target.column));
          onClose();
        }}
        className={itemClass}
      >
        <span className="flex items-center gap-3">
          <Plus aria-hidden="true" className="h-4 w-4 text-[var(--ui-muted)]" />
          <span>Chèn 1 cột bên trái</span>
        </span>
      </button>

      <div
        className="relative"
        onMouseEnter={() => setSubmenu('insertCell')}
        onMouseLeave={() => setSubmenu(current => (current === 'insertCell' ? null : current))}
      >
        <button
          type="button"
          role="menuitem"
          aria-haspopup="menu"
          aria-expanded={submenu === 'insertCell'}
          onClick={() => setSubmenu(current => (current === 'insertCell' ? null : 'insertCell'))}
          className={`${itemClass} ${submenu === 'insertCell' ? 'bg-[var(--ui-hover)]' : ''}`}
        >
          <span className="flex items-center gap-3">
            <Plus aria-hidden="true" className="h-4 w-4 text-[var(--ui-muted)]" />
            <span>Chèn ô</span>
          </span>
          <SubmenuArrow />
        </button>
        {submenu === 'insertCell' && (
          <div
            role="menu"
            aria-label="Tùy chọn chèn ô"
            className={`absolute -top-1 ${submenuPositionClass} min-w-52 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] py-1 shadow-xl z-[130]`}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onUpdateSheet(shiftSpreadsheetRowCell(sheet, target.row, target.column, 'right'));
                onClose();
              }}
              className={itemClass}
            >
              <span>Chèn ô và dịch sang phải</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onUpdateSheet(shiftSpreadsheetColumnCell(sheet, target.row, target.column, 'down'));
                onClose();
              }}
              className={itemClass}
            >
              <span>Chèn ô và dịch xuống dưới</span>
            </button>
          </div>
        )}
      </div>

      <div role="separator" className="my-1 border-t border-[var(--ui-border)]" />

      <button
        type="button"
        role="menuitem"
        disabled={target.row === 0}
        onMouseEnter={() => setSubmenu(null)}
        onClick={() => {
          onUpdateSheet(changeSpreadsheetRows(sheet, target.row - 1, true));
          onClose();
        }}
        className={itemClass}
      >
        <span className="flex items-center gap-3">
          <Trash2 aria-hidden="true" className="h-4 w-4 text-[var(--ui-muted)]" />
          <span>Xóa hàng</span>
        </span>
      </button>

      <button
        type="button"
        role="menuitem"
        disabled={sheet.headers.length <= 1}
        onMouseEnter={() => setSubmenu(null)}
        onClick={() => {
          onUpdateSheet(changeSpreadsheetColumns(sheet, target.column, true));
          onClose();
        }}
        className={itemClass}
      >
        <span className="flex items-center gap-3">
          <Trash2 aria-hidden="true" className="h-4 w-4 text-[var(--ui-muted)]" />
          <span>Xóa cột</span>
        </span>
      </button>

      <div
        className="relative"
        onMouseEnter={() => setSubmenu('deleteCell')}
        onMouseLeave={() => setSubmenu(current => (current === 'deleteCell' ? null : current))}
      >
        <button
          type="button"
          role="menuitem"
          aria-haspopup="menu"
          aria-expanded={submenu === 'deleteCell'}
          onClick={() => setSubmenu(current => (current === 'deleteCell' ? null : 'deleteCell'))}
          className={`${itemClass} ${submenu === 'deleteCell' ? 'bg-[var(--ui-hover)]' : ''}`}
        >
          <span className="flex items-center gap-3">
            <Trash2 aria-hidden="true" className="h-4 w-4 text-[var(--ui-muted)]" />
            <span>Xóa ô</span>
          </span>
          <SubmenuArrow />
        </button>
        {submenu === 'deleteCell' && (
          <div
            role="menu"
            aria-label="Tùy chọn xóa ô"
            className={`absolute -top-1 ${submenuPositionClass} min-w-52 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] py-1 shadow-xl z-[130]`}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onUpdateSheet(shiftSpreadsheetRowCell(sheet, target.row, target.column, 'left'));
                onClose();
              }}
              className={itemClass}
            >
              <span>Xóa ô và dịch sang trái</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onUpdateSheet(shiftSpreadsheetColumnCell(sheet, target.row, target.column, 'up'));
                onClose();
              }}
              className={itemClass}
            >
              <span>Xóa ô và dịch lên trên</span>
            </button>
          </div>
        )}
      </div>

      <div role="separator" className="my-1 border-t border-[var(--ui-border)]" />

      <button
        type="button"
        role="menuitem"
        onMouseEnter={() => setSubmenu(null)}
        onClick={() => {
          onOpenInsertDialog('link', target.coordinate);
          onClose();
        }}
        className={itemClass}
      >
        <span className="flex items-center gap-3">
          <Link2 aria-hidden="true" className="h-4 w-4 text-[var(--ui-muted)]" />
          <span>Đường liên kết</span>
        </span>
        <span className="text-xs text-[var(--ui-muted)]">Ctrl+K</span>
      </button>

      <button
        type="button"
        role="menuitem"
        disabled={target.row === 0}
        onMouseEnter={() => setSubmenu(null)}
        onClick={() => {
          const isCheckbox = sheet.cellControls?.[target.coordinate]?.type === 'checkbox';
          onUpdateSheet(setSpreadsheetCellControl(sheet, target.coordinate, isCheckbox ? null : { type: 'checkbox' }));
          onClose();
        }}
        className={itemClass}
      >
        <span className="flex items-center gap-3">
          <SquareCheck aria-hidden="true" className="h-4 w-4 text-[var(--ui-muted)]" />
          <span>Hộp kiểm</span>
        </span>
      </button>

      <button
        type="button"
        role="menuitem"
        disabled={target.row === 0}
        onMouseEnter={() => setSubmenu(null)}
        onClick={() => {
          onOpenInsertDialog('dropdown', target.coordinate);
          onClose();
        }}
        className={itemClass}
      >
        <span className="flex items-center gap-3">
          <CircleChevronDown aria-hidden="true" className="h-4 w-4 text-[var(--ui-muted)]" />
          <span>Trình đơn thả xuống</span>
        </span>
      </button>
    </div>,
    document.body,
  );
}
