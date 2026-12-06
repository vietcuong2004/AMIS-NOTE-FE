import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, DropletOff, Plus } from 'lucide-react';

const PALETTE_ROWS: string[][] = [
  ['#000000', '#434343', '#666666', '#999999', '#b7b7b7', '#cccccc', '#d9d9d9', '#efefef', '#f3f3f3', '#ffffff'],
  ['#980000', '#ff0000', '#ff9900', '#ffff00', '#00ff00', '#00ffff', '#4a86e8', '#0000ff', '#9900ff', '#ff00ff'],
  ['#e6b8af', '#f4cccc', '#fce5cd', '#fff2cc', '#d9ead3', '#d0e0e3', '#c9daf8', '#cfe2f3', '#d9d2e9', '#ead1dc'],
  ['#dd7e6b', '#ea9999', '#f9cb9c', '#ffe599', '#b6d7a8', '#a2c4c9', '#a4c2f4', '#9fc5e8', '#b4a7d6', '#d5a6bd'],
  ['#cc4125', '#e06666', '#f6b26b', '#ffd966', '#93c47d', '#76a5af', '#6d9eeb', '#6fa8dc', '#8e7cc3', '#c27ba0'],
  ['#a61c00', '#cc0000', '#e69138', '#f1c232', '#6aa84f', '#45818e', '#3c78d8', '#3d85c6', '#674ea7', '#a64d79'],
  ['#85200c', '#990000', '#b45f06', '#bf9000', '#38761d', '#134f5c', '#1155cc', '#0b5394', '#351c75', '#741b47'],
  ['#5b0f00', '#660000', '#783f04', '#7f6000', '#274e13', '#0c343d', '#1c4587', '#073763', '#20124d', '#4c1130'],
];

const STANDARD_COLORS = ['#000000', '#ffffff', '#4285f4', '#ea4335', '#fbbc04', '#34a853', '#ff6d01', '#46bdc6'];

function isLightColor(hex: string): boolean {
  const normalized = hex.replace('#', '');
  if (normalized.length !== 6) return false;
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 165;
}

interface SpreadsheetColorPickerProps {
  label: string;
  value?: string;
  anchorEl: HTMLElement;
  defaultColor: string;
  customColors: string[];
  onAddCustomColor: (color: string) => void;
  onSelect: (color: string | undefined) => void;
  onClose: () => void;
}

/** Google Sheets-style color palette popover for text color and cell fill color. */
export function SpreadsheetColorPicker({
  label,
  value,
  anchorEl,
  defaultColor,
  customColors,
  onAddCustomColor,
  onSelect,
  onClose,
}: SpreadsheetColorPickerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const activeColor = (value ?? defaultColor).toLowerCase();

  useLayoutEffect(() => {
    const updatePosition = () => {
      const anchorRect = anchorEl.getBoundingClientRect();
      const panelRect = panelRef.current?.getBoundingClientRect();
      const width = panelRect?.width ?? 232;
      const height = panelRect?.height ?? 310;
      const left = Math.max(8, Math.min(anchorRect.left, window.innerWidth - width - 8));
      const top = Math.max(8, Math.min(anchorRect.bottom + 4, window.innerHeight - height - 8));
      setPosition({ left, top });
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [anchorEl]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!anchorEl.contains(target) && !panelRef.current?.contains(target)) {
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
  }, [anchorEl, onClose]);

  const renderSwatch = (hex: string, keyPrefix: string) => {
    const isActive = activeColor === hex.toLowerCase();
    return (
      <button
        key={`${keyPrefix}-${hex}`}
        type="button"
        aria-label={`${label} ${hex}`}
        aria-pressed={isActive}
        title={hex.toUpperCase()}
        onClick={() => {
          onSelect(hex);
          onClose();
        }}
        style={{ backgroundColor: hex }}
        className={`flex h-5 w-5 items-center justify-center rounded-full border transition-transform hover:scale-110 cursor-pointer ${
          hex.toLowerCase() === '#ffffff' ? 'border-gray-300' : 'border-black/10'
        } ${isActive ? 'ring-2 ring-blue-600 ring-offset-1' : ''}`}
      >
        {isActive && (
          <Check aria-hidden="true" className={`h-3 w-3 stroke-[2.5] ${isLightColor(hex) ? 'text-gray-900' : 'text-white'}`} />
        )}
      </button>
    );
  };

  return createPortal(
    <div
      ref={panelRef}
      role="dialog"
      aria-label={`Bảng ${label.toLowerCase()}`}
      style={{ left: `${position.left}px`, top: `${position.top}px` }}
      onMouseDown={event => event.stopPropagation()}
      className="fixed z-[130] w-60 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-2.5 shadow-xl select-none print:hidden"
    >
      <button
        type="button"
        onClick={() => {
          onSelect(undefined);
          onClose();
        }}
        className="mb-2 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs font-medium text-[var(--ui-text)] hover:bg-[var(--ui-hover)] cursor-pointer"
      >
        <DropletOff aria-hidden="true" className="h-3.5 w-3.5 text-[var(--ui-muted)]" />
        <span>Đặt lại</span>
      </button>

      <div className="space-y-1">
        {PALETTE_ROWS.map((row, rowIndex) => (
          <div key={rowIndex} className="grid grid-cols-10 gap-1">
            {row.map(hex => renderSwatch(hex, `grid-${rowIndex}`))}
          </div>
        ))}
      </div>

      <div className="mt-2.5 border-t border-[var(--ui-border)] pt-2">
        <div className="mb-1.5 text-[10px] font-semibold tracking-wider text-[var(--ui-muted)] uppercase">Chuẩn</div>
        <div className="flex flex-wrap gap-1.5">
          {STANDARD_COLORS.map(hex => renderSwatch(hex, 'std'))}
        </div>
      </div>

      <div className="mt-2.5 border-t border-[var(--ui-border)] pt-2">
        <div className="mb-1.5 text-[10px] font-semibold tracking-wider text-[var(--ui-muted)] uppercase">Tùy chỉnh</div>
        <div className="flex flex-wrap items-center gap-1.5">
          {customColors.map(hex => renderSwatch(hex, 'custom'))}
          <label
            title="Chọn màu tùy chỉnh"
            className="relative flex h-5 w-5 items-center justify-center rounded-full border border-[var(--ui-border-strong)] text-[var(--ui-text)] hover:bg-[var(--ui-hover)] cursor-pointer"
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            <input
              type="color"
              aria-label={`Màu tùy chỉnh ${label.toLowerCase()}`}
              value={/^#[0-9a-f]{6}$/i.test(activeColor) ? activeColor : defaultColor}
              onChange={event => {
                const picked = event.target.value;
                onAddCustomColor(picked);
                onSelect(picked);
              }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
        </div>
      </div>
    </div>,
    document.body,
  );
}
