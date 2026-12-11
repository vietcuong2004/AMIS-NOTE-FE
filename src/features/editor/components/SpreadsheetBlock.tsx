import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import { spreadsheetText } from '@/mocks/excelTemplates';
import { cellPosition, changeSpreadsheetColumns, changeSpreadsheetRows, columnName, setSpreadsheetCell, spreadsheetValue } from '../utils/spreadsheet';
import {
  SpreadsheetCellContextMenu,
  type SpreadsheetCellClipboard,
  type SpreadsheetCellContextTarget,
} from './SpreadsheetCellContextMenu';
import {
  SpreadsheetInsertDialog,
  type SpreadsheetInsertDialogState,
} from './SpreadsheetInsertDialog';
import type { Block, BlockProperties, SpreadsheetData } from '@/types';

const statusColors: Record<string, string> = {
  'Hoàn thành': 'bg-green-100 text-green-900',
  'Đang thực hiện': 'bg-blue-100 text-blue-900',
  'Chưa bắt đầu': 'bg-slate-100 text-slate-700',
};

const DEFAULT_COLUMN_WIDTH = 144;
const MIN_COLUMN_WIDTH = 64;
const MAX_COLUMN_WIDTH = 640;
const DEFAULT_ROW_HEIGHT = 34;
const MIN_ROW_HEIGHT = 24;
const MAX_ROW_HEIGHT = 400;

const clampColumnWidth = (width: number) => Math.max(MIN_COLUMN_WIDTH, Math.min(MAX_COLUMN_WIDTH, Math.round(width)));
const clampRowHeight = (height: number) => Math.max(MIN_ROW_HEIGHT, Math.min(MAX_ROW_HEIGHT, Math.round(height)));

type SheetSelection = { axis: 'row' | 'column'; index: number; anchor: HTMLButtonElement; menuReady: boolean };

export function SpreadsheetGrid({
  sheet, compact = false, minRows = 0, onChange, activeCell, onActiveCell, workbook = false, filter = '', zoom = 100,
  cellClipboard: cellClipboardProp, onCellClipboardChange,
  insertDialog: insertDialogProp, onInsertDialogChange,
}: {
  sheet: SpreadsheetData; compact?: boolean; minRows?: number;
  onChange?: (sheet: SpreadsheetData) => void;
  activeCell?: string;
  onActiveCell?: (address: string) => void;
  workbook?: boolean;
  filter?: string;
  zoom?: number;
  cellClipboard?: SpreadsheetCellClipboard | null;
  onCellClipboardChange?: (entry: SpreadsheetCellClipboard) => void;
  insertDialog?: SpreadsheetInsertDialogState | null;
  onInsertDialogChange?: (dialog: SpreadsheetInsertDialogState | null) => void;
}) {
  const table = useRef<HTMLTableElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<string | null>(null);
  const [editingCell, setEditingCell] = useState<string>();
  const [selection, setSelection] = useState<SheetSelection | null>(null);
  const [cellMenu, setCellMenu] = useState<SpreadsheetCellContextTarget | null>(null);
  const [internalClipboard, setInternalClipboard] = useState<SpreadsheetCellClipboard | null>(null);
  const [internalInsertDialog, setInternalInsertDialog] = useState<SpreadsheetInsertDialogState | null>(null);
  const [resizingColumn, setResizingColumn] = useState<{ index: number; width: number } | null>(null);
  const [resizingRow, setResizingRow] = useState<{ index: number; height: number } | null>(null);
  const cellClipboard = cellClipboardProp !== undefined ? cellClipboardProp : internalClipboard;
  const setCellClipboard = onCellClipboardChange ?? setInternalClipboard;
  const insertDialog = insertDialogProp !== undefined ? insertDialogProp : internalInsertDialog;
  const setInsertDialog = onInsertDialogChange ?? setInternalInsertDialog;
  const [menuPosition, setMenuPosition] = useState({ left: 0, top: 0 });
  const editable = !!onChange;
  const selectedRow = selection?.axis === 'row' ? selection.index : undefined;
  const selectedColumn = selection?.axis === 'column' ? selection.index : undefined;
  const activePosition = activeCell ? cellPosition(activeCell) : undefined;
  const focusCell = (coordinate: string) => {
    const field = table.current?.querySelector<HTMLInputElement | HTMLSelectElement>(`[data-sheet-cell="${coordinate}"]`);
    field?.focus();
    if (field instanceof HTMLInputElement) field.select();
  };
  useLayoutEffect(() => {
    if (!pendingFocus.current) return;
    focusCell(pendingFocus.current);
    pendingFocus.current = null;
  }, [sheet.headers.length, sheet.rows.length]);

  useEffect(() => {
    if (!selection || !editable) return;
    const { anchor } = selection;
    const closeOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!anchor.contains(target) && !menu.current?.contains(target)) setSelection(null);
    };
    document.addEventListener('mousedown', closeOutside);
    return () => document.removeEventListener('mousedown', closeOutside);
  }, [selection, editable]);

  useEffect(() => {
    if (!selection || selection.menuReady || !editable) return;
    const timer = window.setTimeout(() => {
      setSelection(current => current === selection ? { ...selection, menuReady: true } : current);
    }, 100);
    return () => window.clearTimeout(timer);
  }, [selection, editable]);

  useLayoutEffect(() => {
    const menuElement = menu.current;
    if (!selection?.menuReady || !editable || !menuElement) return;
    const { anchor, axis } = selection;
    const updatePosition = () => {
      const rect = anchor.getBoundingClientRect();
      const { width, height } = menuElement.getBoundingClientRect();
      const left = axis === 'row' ? rect.right + 6 : rect.left;
      const top = axis === 'row' ? rect.top : rect.bottom + 6;
      setMenuPosition({ left: Math.max(8, Math.min(left, window.innerWidth - width - 8)),
        top: Math.max(8, Math.min(top, window.innerHeight - height - 8)) });
    };
    updatePosition();
    menuElement.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [selection, editable]);

  const rows = Array.from({ length: Math.max(minRows, compact ? Math.min(sheet.rows.length, 3) : sheet.rows.length) },
    (_, index) => sheet.rows[index] ?? []);
  const selectAxis = (axis: SheetSelection['axis'], index: number, anchor: HTMLButtonElement) => {
    setSelection(current => current?.axis === axis && current.index === index ? null : { axis, index, anchor, menuReady: false });
  };

  const addRow = (index: number) => {
    pendingFocus.current = `A${index + 2}`;
    setSelection(null);
    onChange?.(changeSpreadsheetRows(sheet, index));
  };
  const removeRow = () => {
    if (selectedRow === undefined) return;
    onChange?.(changeSpreadsheetRows(sheet, selectedRow - 1, true));
    setSelection(null);
  };
  const addColumn = (index: number) => {
    pendingFocus.current = `${columnName(index)}1`;
    setSelection(null);
    onChange?.(changeSpreadsheetColumns(sheet, index));
  };
  const removeColumn = () => {
    if (selectedColumn === undefined || sheet.headers.length <= 1) return;
    onChange?.(changeSpreadsheetColumns(sheet, selectedColumn, true));
    setSelection(null);
  };

  const columnWidthAt = (index: number): number | undefined =>
    resizingColumn?.index === index ? resizingColumn.width : sheet.columnWidths?.[index];
  const rowHeightAt = (rowIndex: number) =>
    resizingRow?.index === rowIndex ? resizingRow.height : sheet.rowHeights?.[rowIndex];

  const commitColumnWidth = (index: number, width: number | undefined) => {
    if (!onChange) return;
    const nextWidths = { ...sheet.columnWidths };
    if (width === undefined) {
      delete nextWidths[index];
    } else {
      nextWidths[index] = clampColumnWidth(width);
      const allExplicit = sheet.headers.every((_, col) => nextWidths[col] !== undefined);
      const scale = zoom / 100 || 1;
      const containerWidth = table.current?.parentElement?.clientWidth
        ? Math.round(table.current.parentElement.clientWidth / scale)
        : 0;
      if (allExplicit && containerWidth > 0 && sheet.headers.length > 1) {
        const total = 32 + sheet.headers.reduce((sum, _, col) => sum + nextWidths[col], 0);
        if (total < containerWidth) {
          const neighbor = index < sheet.headers.length - 1 ? index + 1 : index - 1;
          nextWidths[neighbor] = clampColumnWidth(nextWidths[neighbor] + (containerWidth - total));
        }
      }
    }
    onChange({ ...sheet, columnWidths: Object.keys(nextWidths).length ? nextWidths : undefined });
  };

  const commitRowHeight = (rowIndex: number, height: number | undefined) => {
    if (!onChange) return;
    const nextHeights = { ...sheet.rowHeights };
    if (height === undefined) delete nextHeights[rowIndex];
    else nextHeights[rowIndex] = clampRowHeight(height);
    onChange({ ...sheet, rowHeights: Object.keys(nextHeights).length ? nextHeights : undefined });
  };

  const startColumnResize = (index: number, event: React.MouseEvent<HTMLDivElement>) => {
    if (!onChange || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const scale = zoom / 100 || 1;
    const headerCell = event.currentTarget.closest('th');
    const measuredWidth = headerCell?.getBoundingClientRect().width;
    const startWidth = columnWidthAt(index)
      ?? (measuredWidth && measuredWidth > 0 ? Math.round(measuredWidth / scale) : DEFAULT_COLUMN_WIDTH);
    let latestWidth = startWidth;
    setResizingColumn({ index, width: startWidth });
    const onMove = (moveEvent: MouseEvent) => {
      latestWidth = clampColumnWidth(startWidth + (moveEvent.clientX - startX) / scale);
      setResizingColumn({ index, width: latestWidth });
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      setResizingColumn(null);
      if (latestWidth !== startWidth) commitColumnWidth(index, latestWidth);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startRowResize = (rowIndex: number, event: React.MouseEvent<HTMLDivElement>) => {
    if (!onChange || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const startY = event.clientY;
    const rowEl = event.currentTarget.closest('tr');
    const measured = rowEl?.getBoundingClientRect().height;
    const scale = zoom / 100 || 1;
    const startHeight = sheet.rowHeights?.[rowIndex] ?? (measured ? Math.round(measured / scale) : DEFAULT_ROW_HEIGHT);
    let latestHeight = startHeight;
    setResizingRow({ index: rowIndex, height: startHeight });
    const onMove = (moveEvent: MouseEvent) => {
      latestHeight = clampRowHeight(startHeight + (moveEvent.clientY - startY) / scale);
      setResizingRow({ index: rowIndex, height: latestHeight });
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      setResizingRow(null);
      if (latestHeight !== startHeight) commitRowHeight(rowIndex, latestHeight);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const renderRow = (row: string[], rowIndex: number) => {
    const Cell = rowIndex === 0 ? 'th' : 'td';
    const customRowHeight = rowHeightAt(rowIndex);
    return <tr key={rowIndex} style={customRowHeight ? { height: `${customRowHeight}px` } : undefined} data-row-height={customRowHeight}>
      <th scope="row" data-sheet-coordinate-active={activePosition?.row === rowIndex || undefined}
        data-sheet-highlight={selectedRow === rowIndex ? 'row' : undefined}
        style={customRowHeight ? { height: `${customRowHeight}px` } : undefined}
        className="relative bg-[var(--ui-subtle)] text-center font-medium text-[var(--ui-muted)]">
        {onChange && rowIndex > 0 ? <>
          <button type="button" className="sheet-axis-button" aria-label={`Chọn hàng ${rowIndex + 1}`} aria-pressed={selectedRow === rowIndex}
            onClick={event => selectAxis('row', rowIndex, event.currentTarget)}>{rowIndex + 1}</button>
          <span className="hidden print:inline">{rowIndex + 1}</span>
        </> : rowIndex + 1}
        {onChange && !compact && (
          <div
            role="separator"
            aria-orientation="horizontal"
            aria-label={`Chỉnh chiều cao hàng ${rowIndex + 1}`}
            tabIndex={0}
            data-resize-row={rowIndex}
            onMouseDown={event => startRowResize(rowIndex, event)}
            onDoubleClick={event => {
              event.stopPropagation();
              commitRowHeight(rowIndex, undefined);
            }}
            onKeyDown={event => {
              if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
              event.preventDefault();
              event.stopPropagation();
              const base = sheet.rowHeights?.[rowIndex] ?? DEFAULT_ROW_HEIGHT;
              commitRowHeight(rowIndex, base + (event.key === 'ArrowDown' ? 8 : -8));
            }}
            className={`absolute right-0 bottom-0 left-0 z-10 h-1.5 cursor-row-resize transition-colors print:hidden ${
              resizingRow?.index === rowIndex ? 'bg-blue-500' : 'hover:bg-blue-400/70'
            }`}
          />
        )}
      </th>
      {sheet.headers.map((_, column) => {
        const value = row[column] ?? '';
        const coordinate = `${columnName(column)}${rowIndex + 1}`;
        const cellControl = rowIndex > 0 ? sheet.cellControls?.[coordinate] : undefined;
        const cellLink = sheet.cellLinks?.[coordinate];
        const options = cellControl?.type === 'dropdown' ? cellControl.options : (rowIndex > 0 ? sheet.columnOptions?.[column] : undefined);
        const status = options && value ? statusColors[value] : undefined;
        const displayedValue = value.startsWith('=') ? String(spreadsheetValue(sheet, coordinate)) : value;
        const cellStyle = sheet.cellStyles?.[coordinate];
        const verticalAlign = cellStyle?.verticalAlign ?? 'middle';
        const wrapMode = compact ? 'clip' : (cellStyle?.wrap ?? 'overflow');
        const hasContentOrFill = Boolean(value || cellStyle?.backgroundColor);
        const cellStyleCss: React.CSSProperties = {
          fontFamily: cellStyle?.font,
          fontSize: cellStyle?.fontSize ? `${cellStyle.fontSize}pt` : undefined,
          fontWeight: cellStyle?.bold === undefined ? undefined : cellStyle.bold ? 700 : 400,
          fontStyle: cellStyle?.italic ? 'italic' : undefined,
          textDecoration: cellStyle?.underline ? 'underline' : undefined,
          textAlign: cellStyle?.align,
          verticalAlign,
          color: cellStyle?.color,
          backgroundColor: cellStyle?.backgroundColor ?? (rowIndex > 0 && hasContentOrFill ? 'var(--ui-surface)' : undefined),
          ...(customRowHeight ? { height: `${customRowHeight}px` } : undefined),
        };
        const fieldStyle: React.CSSProperties = {
          fontFamily: cellStyleCss.fontFamily,
          fontSize: cellStyleCss.fontSize,
          fontWeight: cellStyleCss.fontWeight,
          fontStyle: cellStyleCss.fontStyle,
          textDecoration: cellStyleCss.textDecoration,
          textAlign: cellStyleCss.textAlign,
          color: cellStyleCss.color,
        };
        const fieldProps = {
          'aria-label': `Ô ${coordinate}`,
          'data-sheet-cell': coordinate,
          value: options || editingCell === coordinate ? value : displayedValue,
          onFocus: () => {
            setSelection(null);
            setEditingCell(coordinate);
            onActiveCell?.(coordinate);
          },
          onBlur: () => setEditingCell(undefined),
          onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
            onChange?.(setSpreadsheetCell(sheet, coordinate, event.currentTarget.value)),
        };
        const overflowVerticalClass = verticalAlign === 'top' ? 'items-start' : verticalAlign === 'bottom' ? 'items-end' : 'items-center';
        const overflowAlignClass = cellStyle?.align === 'right' ? 'right-0' : cellStyle?.align === 'center' ? 'left-1/2 -translate-x-1/2' : 'left-0';
        const showOverflowOverlay = !compact && !cellControl && !options && wrapMode === 'overflow' && editingCell !== coordinate && Boolean(displayedValue);
        const cellWrapClass = wrapMode === 'overflow' ? 'overflow-visible' : 'overflow-hidden';
        const cellStackClass = hasContentOrFill && wrapMode !== 'overflow' ? 'z-[2]' : '';
        return <Cell key={column} style={cellStyleCss} data-sheet-active={activeCell === coordinate || undefined} scope={rowIndex === 0 ? 'col' : undefined}
          data-cell-wrap={wrapMode}
          data-cell-vertical-align={verticalAlign}
          tabIndex={workbook && !onChange ? 0 : undefined}
          onFocus={workbook && !onChange ? () => onActiveCell?.(coordinate) : undefined}
          onContextMenu={onChange && !compact ? event => {
            event.preventDefault();
            event.stopPropagation();
            setSelection(null);
            onActiveCell?.(coordinate);
            setCellMenu({ coordinate, row: rowIndex, column, x: event.clientX, y: event.clientY });
          } : undefined}
          data-sheet-highlight={selectedRow === rowIndex ? 'row' : selectedColumn === column ? 'column' : undefined} className={`relative ${cellWrapClass} ${cellStackClass} ${rowIndex === 0 && sheet.headers.some(Boolean)
          ? 'bg-green-100 text-left font-semibold text-green-950' : 'text-[var(--ui-text)]'}`}>
          {onChange ? <>
            {cellControl?.type === 'checkbox'
              ? <div className="flex min-h-8 items-center justify-center">
                  <input
                    type="checkbox"
                    aria-label={`Ô ${coordinate}`}
                    data-sheet-cell={coordinate}
                    checked={value === 'TRUE'}
                    onFocus={() => {
                      setSelection(null);
                      onActiveCell?.(coordinate);
                    }}
                    onChange={event => onChange(setSpreadsheetCell(sheet, coordinate, event.currentTarget.checked ? 'TRUE' : 'FALSE'))}
                    className="h-4 w-4 accent-blue-600 cursor-pointer"
                  />
                </div>
              : options
              ? <select {...fieldProps} style={fieldStyle} className={`cell-field ${status ?? ''}`}><option value="">—</option>
                  {value && !options.includes(value) && <option>{value}</option>}
                  {options.map(option => <option key={option}>{option}</option>)}
                </select>
              : wrapMode === 'wrap'
              ? <div className={cellLink ? 'flex items-start' : undefined}>
                  <textarea
                    {...fieldProps}
                    rows={1}
                    ref={el => {
                      if (!el) return;
                      el.style.height = 'auto';
                      el.style.height = `${el.scrollHeight}px`;
                    }}
                    style={fieldStyle}
                    title={cellLink?.url}
                    className={`cell-field resize-none overflow-hidden whitespace-pre-wrap break-words ${cellLink ? 'text-[#0563c1] underline' : ''}`}
                    autoComplete="off"
                  />
                  {cellLink && (
                    <a
                      href={cellLink.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Mở liên kết ${cellLink.url}`}
                      title={cellLink.url}
                      onMouseDown={event => event.stopPropagation()}
                      className="mr-1.5 mt-1 shrink-0 rounded p-0.5 text-[#0563c1] hover:bg-blue-50 print:hidden"
                    >
                      <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              : cellLink
              ? <div className="relative flex items-center">
                  <input {...fieldProps} style={fieldStyle} title={cellLink.url} className={`cell-field text-[#0563c1] underline ${showOverflowOverlay ? 'opacity-0 focus:opacity-100' : ''}`} autoComplete="off" />
                  {showOverflowOverlay && (
                    <div
                      data-cell-overflow
                      aria-hidden="true"
                      style={fieldStyle}
                      className={`pointer-events-none absolute inset-y-0 z-[1] flex w-max min-w-full whitespace-nowrap px-2 py-1 text-[#0563c1] underline ${overflowAlignClass} ${overflowVerticalClass}`}
                    >
                      {displayedValue}
                    </div>
                  )}
                  <a
                    href={cellLink.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Mở liên kết ${cellLink.url}`}
                    title={cellLink.url}
                    onMouseDown={event => event.stopPropagation()}
                    className="relative z-[3] mr-1.5 shrink-0 rounded p-0.5 text-[#0563c1] hover:bg-blue-50 print:hidden"
                  >
                    <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                  </a>
                </div>
              : <div className="relative">
                  <input
                    {...fieldProps}
                    style={fieldStyle}
                    className={`cell-field whitespace-nowrap ${wrapMode === 'clip' ? 'overflow-hidden text-clip' : ''} ${showOverflowOverlay ? 'opacity-0 focus:opacity-100' : ''}`}
                    autoComplete="off"
                  />
                  {showOverflowOverlay && (
                    <div
                      data-cell-overflow
                      aria-hidden="true"
                      style={fieldStyle}
                      className={`pointer-events-none absolute inset-y-0 z-[1] flex w-max min-w-full whitespace-nowrap px-2 py-1 ${overflowAlignClass} ${overflowVerticalClass}`}
                    >
                      {displayedValue}
                    </div>
                  )}
                </div>}
            <span className="hidden whitespace-pre-wrap px-2 py-1 print:block">
              {cellControl?.type === 'checkbox' ? (value === 'TRUE' ? '☑' : '☐') : displayedValue}
            </span>
          </> : cellControl?.type === 'checkbox'
            ? <span className="flex items-center justify-center"><input type="checkbox" checked={value === 'TRUE'} disabled aria-label={`Ô ${coordinate}`} className="h-4 w-4 accent-blue-600" /></span>
            : cellLink
            ? <a href={cellLink.url} target="_blank" rel="noopener noreferrer" className={`text-[#0563c1] underline ${wrapMode === 'wrap' ? 'whitespace-pre-wrap break-words' : 'whitespace-nowrap'}`}>{displayedValue || cellLink.url}</a>
            : <span className={`${status ? `rounded px-1.5 py-0.5 ${status}` : ''} ${wrapMode === 'wrap' ? 'block whitespace-pre-wrap break-words' : wrapMode === 'clip' ? 'block truncate' : 'block whitespace-nowrap'}`}>{displayedValue || '\u00a0'}</span>}
        </Cell>;
      })}
    </tr>;
  };

  const keepEditing = onChange ? (event: React.SyntheticEvent) => event.stopPropagation() : undefined;
  return <div data-spreadsheet className={`overflow-auto rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] ${compact ? 'overflow-hidden' : ''} ${workbook ? 'spreadsheet-workspace-grid' : ''}`}
    onKeyDown={onChange ? event => {
      event.stopPropagation();
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        const coord = (event.target instanceof HTMLElement ? event.target.dataset.sheetCell : undefined) || activeCell || 'A1';
        event.preventDefault();
        event.nativeEvent.stopPropagation();
        setInsertDialog({ kind: 'link', coordinate: coord });
        return;
      }
      if (event.key === 'Escape' && selection) {
        selection.anchor.focus();
        setSelection(null);
        return;
      }
      if (event.key !== 'Enter' || event.nativeEvent.isComposing || !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)) return;
      if (event.target instanceof HTMLTextAreaElement && event.altKey) return;
      const field = event.target.dataset.sheetCell?.match(/^([A-Z]+)(\d+)$/);
      if (!field) return;
      event.preventDefault();
      const nextRow = Number(field[2]) + (event.shiftKey ? -1 : 1);
      table.current?.querySelector<HTMLElement>(`[data-sheet-cell="${field[1]}${nextRow}"]`)?.focus();
    } : undefined} onPaste={keepEditing} onCopy={keepEditing} onCut={keepEditing}>
    <table ref={table} aria-label="Bảng tính"
      style={{
        ...(zoom === 100 ? undefined : { zoom: zoom / 100 }),
        ...(workbook && !compact
          ? {
              width: `${32 + sheet.headers.reduce((total, _, index) => total + (columnWidthAt(index) ?? DEFAULT_COLUMN_WIDTH), 0)}px`,
              minWidth: '100%',
            }
          : undefined),
      }}
      className={`spreadsheet-grid border-collapse ${compact ? 'spreadsheet-grid--compact w-full table-fixed' : workbook ? 'table-fixed text-sm' : 'w-full min-w-[650px] text-sm'}`}>
      {workbook && !compact && (
        <colgroup>
          <col style={{ width: '2rem' }} />
          {sheet.headers.map((_, index) => {
            const explicitWidth = columnWidthAt(index);
            return <col key={index} style={explicitWidth !== undefined ? { width: `${explicitWidth}px` } : undefined} />;
          })}
        </colgroup>
      )}
      <thead>
        <tr className="bg-[var(--ui-subtle)] text-center text-[var(--ui-muted)]"><th aria-label="Số dòng" />
          {sheet.headers.map((_, index) => <th key={index} scope="col" className="relative font-medium"
            data-column-width={columnWidthAt(index) ?? DEFAULT_COLUMN_WIDTH}
            data-sheet-coordinate-active={activePosition?.column === index || undefined}
            data-sheet-highlight={selectedColumn === index ? 'column' : undefined}>
            {onChange ? <>
              <button type="button" className="sheet-axis-button" aria-label={`Chọn cột ${columnName(index)}`} aria-pressed={selectedColumn === index}
                onClick={event => selectAxis('column', index, event.currentTarget)}>{columnName(index)}</button>
              <span className="hidden print:inline">{columnName(index)}</span>
              {!compact && (
                <div
                  role="separator"
                  aria-orientation="vertical"
                  aria-label={`Chỉnh độ rộng cột ${columnName(index)}`}
                  tabIndex={0}
                  data-resize-column={index}
                  onMouseDown={event => startColumnResize(index, event)}
                  onDoubleClick={event => {
                    event.stopPropagation();
                    commitColumnWidth(index, undefined);
                  }}
                  onKeyDown={event => {
                    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                    event.preventDefault();
                    event.stopPropagation();
                    const scale = zoom / 100 || 1;
                    const measured = event.currentTarget.closest('th')?.getBoundingClientRect().width;
                    const base = columnWidthAt(index) ?? (measured && measured > 0 ? Math.round(measured / scale) : DEFAULT_COLUMN_WIDTH);
                    commitColumnWidth(index, base + (event.key === 'ArrowRight' ? 12 : -12));
                  }}
                  className={`absolute top-0 right-0 bottom-0 z-10 w-1.5 cursor-col-resize transition-colors print:hidden ${
                    resizingColumn?.index === index ? 'bg-blue-500' : 'hover:bg-blue-400/70'
                  }`}
                />
              )}
            </> : columnName(index)}
          </th>)}
        </tr>
      </thead>
      <tbody>{renderRow(sheet.headers, 0)}{rows.map((row, index) => !filter || row.some(value => value.toLowerCase().includes(filter))
        ? renderRow(row, index + 1) : null)}</tbody>
    </table>
    {onChange && !rows.length && <button type="button" className="sheet-action m-2 print:hidden" onClick={() => addRow(0)}>
      <Plus aria-hidden="true" className="h-4 w-4" />Thêm hàng
    </button>}
    {onChange && selection?.menuReady && createPortal(<div ref={menu} role="group" aria-label={selection.axis === 'row' ? 'Thao tác hàng' : 'Thao tác cột'}
      style={menuPosition} onMouseDown={event => event.stopPropagation()}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget) && event.relatedTarget !== selection.anchor) setSelection(null);
      }}
      className="fixed z-[100] flex w-52 max-w-[calc(100vw-16px)] flex-col rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-1.5 shadow-lg print:hidden">
      {selection.axis === 'row' ? <>
        <button type="button" className="sheet-action" onClick={() => addRow(selection.index - 1)}><Plus aria-hidden="true" className="h-4 w-4" />Thêm hàng phía trên</button>
        <button type="button" className="sheet-action" onClick={() => addRow(selection.index)}><Plus aria-hidden="true" className="h-4 w-4" />Thêm hàng bên dưới</button>
        <button type="button" className="sheet-action text-red-700" onClick={removeRow}><Trash2 aria-hidden="true" className="h-4 w-4" />Xóa hàng</button>
      </> : <>
        <button type="button" className="sheet-action" onClick={() => addColumn(selection.index)}><Plus aria-hidden="true" className="h-4 w-4" />Thêm cột bên trái</button>
        <button type="button" className="sheet-action" onClick={() => addColumn(selection.index + 1)}><Plus aria-hidden="true" className="h-4 w-4" />Thêm cột bên phải</button>
        <button type="button" className="sheet-action text-red-700" disabled={sheet.headers.length <= 1} onClick={removeColumn}><Trash2 aria-hidden="true" className="h-4 w-4" />Xóa cột</button>
      </>}
    </div>, document.body)}
    {onChange && !compact && cellMenu && (
      <SpreadsheetCellContextMenu
        target={cellMenu}
        sheet={sheet}
        clipboard={cellClipboard}
        onCopyToClipboard={setCellClipboard}
        onUpdateSheet={next => onChange(next)}
        onOpenInsertDialog={(kind, coordinate) => setInsertDialog({ kind, coordinate })}
        onClose={() => setCellMenu(null)}
      />
    )}
    {onChange && !compact && insertDialog && (
      <SpreadsheetInsertDialog
        dialog={insertDialog}
        sheet={sheet}
        onUpdateSheet={next => onChange(next)}
        onClose={() => setInsertDialog(null)}
      />
    )}
  </div>;
}

export function SpreadsheetBlock({ block, readOnly, onChange }: {
  block: Block; readOnly: boolean; onChange: (content: string, props: BlockProperties) => void;
}) {
  const sheet = block.properties?.spreadsheet;
  if (!sheet) return null;
  return <SpreadsheetGrid sheet={sheet} onChange={readOnly ? undefined : spreadsheet => {
    onChange(spreadsheetText(spreadsheet), { ...block.properties, spreadsheet });
  }} />;
}
