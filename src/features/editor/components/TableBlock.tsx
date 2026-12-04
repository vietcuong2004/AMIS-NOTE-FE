import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GripHorizontal, GripVertical, Plus } from 'lucide-react';
import { Block, BlockProperties, BlockTableData, InlineLink } from '@/types';
import { LinkedTextarea, shiftInlineRanges } from './LinkedTextarea';

type Selection = { kind: 'row' | 'column'; index: number };

const DEFAULT_COLUMN_WIDTH = 160;
const MIN_COLUMN_WIDTH = 72;
const MAX_COLUMN_WIDTH = 640;
const DEFAULT_ROW_HEIGHT = 40;
const MIN_ROW_HEIGHT = 28;
const MAX_ROW_HEIGHT = 360;

const clampColumnWidth = (width: number) => Math.max(MIN_COLUMN_WIDTH, Math.min(MAX_COLUMN_WIDTH, Math.round(width)));
const clampRowHeight = (height: number) => Math.max(MIN_ROW_HEIGHT, Math.min(MAX_ROW_HEIGHT, Math.round(height)));

function shiftSizeMapOnInsert(map: Record<number, number> | undefined, index: number): Record<number, number> | undefined {
  if (!map) return undefined;
  const next: Record<number, number> = {};
  for (const [keyStr, value] of Object.entries(map)) {
    const key = Number(keyStr);
    next[key >= index ? key + 1 : key] = value;
  }
  return Object.keys(next).length ? next : undefined;
}

function shiftSizeMapOnRemove(map: Record<number, number> | undefined, index: number): Record<number, number> | undefined {
  if (!map) return undefined;
  const next: Record<number, number> = {};
  for (const [keyStr, value] of Object.entries(map)) {
    const key = Number(keyStr);
    if (key === index) continue;
    next[key > index ? key - 1 : key] = value;
  }
  return Object.keys(next).length ? next : undefined;
}

function pruneSizeMapFrom(map: Record<number, number> | undefined, limit: number): Record<number, number> | undefined {
  if (!map) return undefined;
  const next: Record<number, number> = {};
  for (const [keyStr, value] of Object.entries(map)) {
    const key = Number(keyStr);
    if (key < limit) next[key] = value;
  }
  return Object.keys(next).length ? next : undefined;
}

function shiftCellLinks(
  links: Record<string, InlineLink[]> | undefined,
  axis: 'row' | 'column',
  mode: 'insert' | 'remove' | 'prune',
  index: number,
): Record<string, InlineLink[]> | undefined {
  if (!links) return undefined;
  const next: Record<string, InlineLink[]> = {};
  for (const [coord, list] of Object.entries(links)) {
    const [rStr, cStr] = coord.split(':');
    let r = Number(rStr);
    let c = Number(cStr);
    if (Number.isNaN(r) || Number.isNaN(c)) continue;
    const target = axis === 'row' ? r : c;
    if (mode === 'prune' && target >= index) continue;
    if (mode === 'remove') {
      if (target === index) continue;
      if (target > index) {
        if (axis === 'row') r -= 1;
        else c -= 1;
      }
    } else if (mode === 'insert' && target >= index) {
      if (axis === 'row') r += 1;
      else c += 1;
    }
    if (list.length) next[`${r}:${c}`] = list;
  }
  return Object.keys(next).length ? next : undefined;
}

function TableCellField({
  value,
  links,
  readOnly,
  ariaLabel,
  placeholder,
  onChange,
}: {
  value: string;
  links?: InlineLink[];
  readOnly: boolean;
  ariaLabel: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = fieldRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <LinkedTextarea
      ref={fieldRef}
      rows={1}
      aria-label={ariaLabel}
      disabled={readOnly}
      value={value}
      links={links}
      placeholder={placeholder}
      onChange={event => onChange(event.target.value)}
      className="block w-full resize-none overflow-hidden bg-transparent leading-relaxed outline-none placeholder:text-[var(--ui-tertiary)]"
    />
  );
}

export function TableBlock({ block, readOnly, onChange }: {
  block: Block; readOnly: boolean; onChange: (content: string, properties: BlockProperties) => void;
}) {
  const data = block.properties?.tableData || { headers: ['Công việc', 'Người phụ trách', 'Trạng thái'], rows: [['', '', '']] };
  const templatePlaceholder = block.properties?.placeholder;
  const [selection, setSelection] = useState<Selection | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [menuPosition, setMenuPosition] = useState({ left: 0, top: 0 });
  const start = useRef<{ row: number; column: number } | null>(null);
  const [resizingColumn, setResizingColumn] = useState<{ index: number; width: number } | null>(null);
  const [resizingRow, setResizingRow] = useState<{ index: number; height: number } | null>(null);
  useEffect(() => {
    const outside = (event: MouseEvent) => { if (!root.current?.contains(event.target as Node) && !menu.current?.contains(event.target as Node)) setSelection(null); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setSelection(null); };
    const release = () => { start.current = null; };
    document.addEventListener('mousedown', outside);
    document.addEventListener('mouseup', release);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('mouseup', release);
      document.removeEventListener('keydown', escape);
    };
  }, []);
  useLayoutEffect(() => {
    if (!selection || readOnly) return;
    const update = () => {
      const label = `Chọn ${selection.kind === 'row' ? 'hàng' : 'cột'} ${selection.index + 1}`;
      const anchor = root.current?.querySelector(`[aria-label="${label}"]`);
      if (!anchor || !menu.current) return;
      const rect = anchor.getBoundingClientRect();
      const { width, height } = menu.current.getBoundingClientRect();
      const gap = 6;
      let left = selection.kind === 'row' ? rect.right + gap : rect.left;
      let top = selection.kind === 'row' ? rect.top : rect.bottom + gap;
      if (left + width > window.innerWidth - 8) left = selection.kind === 'row' ? rect.left - width - gap : rect.right - width;
      if (top + height > window.innerHeight - 8) top = rect.top - height - gap;
      setMenuPosition({ left: Math.max(8, Math.min(left, window.innerWidth - width - 8)), top: Math.max(8, Math.min(top, window.innerHeight - height - 8)) });
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => { window.removeEventListener('scroll', update, true); window.removeEventListener('resize', update); };
  }, [selection, readOnly]);
  const save = (next: BlockTableData) => onChange(block.content, { ...block.properties, tableData: next });
  const dataRef = useRef(data);
  dataRef.current = data;
  const saveRef = useRef(save);
  saveRef.current = save;
  const [draggingAxis, setDraggingAxis] = useState<'row' | 'column' | null>(null);
  const suppressClickRef = useRef(false);

  const createEmptyRow = (headers: string[]) =>
    headers.map(header => (header.toLowerCase().includes('trạng thái') ? 'Chưa bắt đầu' : ''));

  const insertRow = (index: number) => {
    const rows = data.rows.map(row => [...row]);
    rows.splice(index, 0, createEmptyRow(data.headers));
    save({
      ...data,
      rows,
      rowHeights: shiftSizeMapOnInsert(data.rowHeights, index),
      cellInlineLinks: shiftCellLinks(data.cellInlineLinks, 'row', 'insert', index),
    });
    setSelection(null);
  };
  const insertColumn = (index: number) => {
    const headers = [...data.headers]; headers.splice(index, 0, '');
    const rows = data.rows.map(row => { const next = [...row]; next.splice(index, 0, ''); return next; });
    save({
      ...data,
      headers,
      rows,
      columnWidths: shiftSizeMapOnInsert(data.columnWidths, index),
      cellInlineLinks: shiftCellLinks(data.cellInlineLinks, 'column', 'insert', index),
    });
    setSelection(null);
  };
  const columnWidthAt = (index: number): number | undefined =>
    resizingColumn?.index === index ? resizingColumn.width : data.columnWidths?.[index];
  const rowHeightAt = (rowIndex: number): number | undefined =>
    resizingRow?.index === rowIndex ? resizingRow.height : data.rowHeights?.[rowIndex];

  const commitColumnWidth = (index: number, width: number | undefined) => {
    if (readOnly) return;
    const latest = dataRef.current;
    const nextWidths = { ...latest.columnWidths };
    if (width === undefined) {
      delete nextWidths[index];
    } else {
      nextWidths[index] = clampColumnWidth(width);
      const allExplicit = latest.headers.every((_, col) => nextWidths[col] !== undefined);
      const containerWidth = tableRef.current?.parentElement?.clientWidth ?? 0;
      const gripWidth = readOnly ? 0 : 28;
      if (allExplicit && containerWidth > 0 && latest.headers.length > 1) {
        const total = gripWidth + latest.headers.reduce((sum, _, col) => sum + nextWidths[col], 0);
        if (total < containerWidth) {
          const neighbor = index < latest.headers.length - 1 ? index + 1 : index - 1;
          nextWidths[neighbor] = clampColumnWidth(nextWidths[neighbor] + (containerWidth - total));
        }
      }
    }
    saveRef.current({ ...latest, columnWidths: Object.keys(nextWidths).length ? nextWidths : undefined });
  };

  const commitRowHeight = (rowIndex: number, height: number | undefined) => {
    if (readOnly) return;
    const latest = dataRef.current;
    const nextHeights = { ...latest.rowHeights };
    if (height === undefined) delete nextHeights[rowIndex];
    else nextHeights[rowIndex] = clampRowHeight(height);
    saveRef.current({ ...latest, rowHeights: Object.keys(nextHeights).length ? nextHeights : undefined });
  };

  const startColumnResize = (index: number, event: React.MouseEvent<HTMLDivElement>) => {
    if (readOnly || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const headerCell = event.currentTarget.closest('th');
    const measuredWidth = headerCell?.getBoundingClientRect().width;
    const startWidth = columnWidthAt(index)
      ?? (measuredWidth && measuredWidth > 0 ? Math.round(measuredWidth) : DEFAULT_COLUMN_WIDTH);
    let latestWidth = startWidth;
    setResizingColumn({ index, width: startWidth });
    const onMove = (moveEvent: MouseEvent) => {
      latestWidth = clampColumnWidth(startWidth + (moveEvent.clientX - startX));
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
    if (readOnly || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const startY = event.clientY;
    const rowEl = event.currentTarget.closest('tr');
    const measuredHeight = rowEl?.getBoundingClientRect().height;
    const startHeight = dataRef.current.rowHeights?.[rowIndex]
      ?? (measuredHeight && measuredHeight > 0 ? Math.round(measuredHeight) : DEFAULT_ROW_HEIGHT);
    let latestHeight = startHeight;
    setResizingRow({ index: rowIndex, height: startHeight });
    const onMove = (moveEvent: MouseEvent) => {
      latestHeight = clampRowHeight(startHeight + (moveEvent.clientY - startY));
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
  const startAddBarDrag = (axis: 'row' | 'column', event: React.MouseEvent) => {
    if (readOnly || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const startPos = axis === 'row' ? event.clientY : event.clientX;
    const baseCount = axis === 'row' ? dataRef.current.rows.length : dataRef.current.headers.length;
    const step = axis === 'row' ? 32 : 88;
    let didDrag = false;
    suppressClickRef.current = false;
    setDraggingAxis(axis);

    const onMove = (moveEvent: MouseEvent) => {
      const delta = (axis === 'row' ? moveEvent.clientY : moveEvent.clientX) - startPos;
      if (Math.abs(delta) >= 6) {
        didDrag = true;
        suppressClickRef.current = true;
      }
      if (!didDrag) return;
      const targetCount = Math.max(1, baseCount + Math.round(delta / step));
      const latest = dataRef.current;
      if (axis === 'row') {
        if (targetCount === latest.rows.length) return;
        const rows = targetCount > latest.rows.length
          ? [
              ...latest.rows.map(r => [...r]),
              ...Array.from({ length: targetCount - latest.rows.length }, () => createEmptyRow(latest.headers)),
            ]
          : latest.rows.slice(0, targetCount).map(r => [...r]);
        const next = {
          ...latest,
          rows,
          rowHeights: targetCount < latest.rows.length ? pruneSizeMapFrom(latest.rowHeights, targetCount) : latest.rowHeights,
          cellInlineLinks: targetCount < latest.rows.length ? shiftCellLinks(latest.cellInlineLinks, 'row', 'prune', targetCount) : latest.cellInlineLinks,
        };
        dataRef.current = next;
        saveRef.current(next);
      } else {
        if (targetCount === latest.headers.length) return;
        const headers = targetCount > latest.headers.length
          ? [...latest.headers, ...Array.from({ length: targetCount - latest.headers.length }, () => '')]
          : latest.headers.slice(0, targetCount);
        const rows = latest.rows.map(row =>
          targetCount > latest.headers.length
            ? [...row, ...Array.from({ length: targetCount - latest.headers.length }, () => '')]
            : row.slice(0, targetCount),
        );
        const next = {
          ...latest,
          headers,
          rows,
          columnWidths: targetCount < latest.headers.length ? pruneSizeMapFrom(latest.columnWidths, targetCount) : latest.columnWidths,
          cellInlineLinks: targetCount < latest.headers.length ? shiftCellLinks(latest.cellInlineLinks, 'column', 'prune', targetCount) : latest.cellInlineLinks,
        };
        dataRef.current = next;
        saveRef.current(next);
      }
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      setDraggingAxis(null);
      if (didDrag) {
        setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
      }
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };
  const remove = () => {
    if (!selection) return;
    if (selection.kind === 'row') {
      save({
        ...data,
        rows: data.rows.filter((_, index) => index !== selection.index),
        rowHeights: shiftSizeMapOnRemove(data.rowHeights, selection.index),
        cellInlineLinks: shiftCellLinks(data.cellInlineLinks, 'row', 'remove', selection.index),
      });
    } else if (data.headers.length > 1) {
      save({
        ...data,
        headers: data.headers.filter((_, index) => index !== selection.index),
        rows: data.rows.map(row => row.filter((_, index) => index !== selection.index)),
        columnWidths: shiftSizeMapOnRemove(data.columnWidths, selection.index),
        cellInlineLinks: shiftCellLinks(data.cellInlineLinks, 'column', 'remove', selection.index),
      });
    }
    setSelection(null);
  };
  const select = (kind: Selection['kind'], index: number) => { if (!readOnly) setSelection({ kind, index }); };
  const selected = (row: number, column: number) => selection && (selection.kind === 'row' ? selection.index === row : selection.index === column);
  const finishDrag = (row: number, column: number) => {
    const from = start.current; start.current = null;
    if (!from || readOnly) return;
    if (row >= 0 && from.row === row && Math.min(from.column, column) === 0 && Math.max(from.column, column) === data.headers.length - 1 && from.column !== column) select('row', row);
    else if (from.column === column && Math.min(from.row, row) <= 0 && Math.max(from.row, row) === data.rows.length - 1 && from.row !== row) select('column', column);
  };
  const cellClass = 'border-r border-[var(--ui-border)] px-3.5 py-2.5 last:border-r-0';
  const allColumnsExplicit = data.headers.every((_, column) => columnWidthAt(column) !== undefined);
  const explicitTableWidth = (readOnly ? 0 : 28)
    + data.headers.reduce((sum, _, column) => sum + (columnWidthAt(column) ?? DEFAULT_COLUMN_WIDTH), 0);
  const headerRowHeight = rowHeightAt(-1);
  return <div ref={root} data-table-block={block.id} className="group/table relative my-2.5 w-full">
    <div className="flex items-stretch gap-1">
    <div className="min-w-0 flex-1 overflow-x-auto rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)]">
      <table
        ref={tableRef}
        style={allColumnsExplicit ? { width: `${explicitTableWidth}px`, minWidth: '100%' } : undefined}
        className="w-full table-fixed border-collapse text-left text-xs"
      >
        <colgroup>
          {!readOnly && <col style={{ width: '28px' }} />}
          {data.headers.map((_, column) => {
            const explicitWidth = columnWidthAt(column);
            return (
              <col
                key={column}
                style={explicitWidth !== undefined ? { width: `${explicitWidth}px` } : undefined}
              />
            );
          })}
        </colgroup>
        <thead className="border-b border-[var(--ui-border)] bg-[var(--ui-panel)]">
          {!readOnly && <tr aria-label="Chọn cột">
            <th className="w-7" />
            {data.headers.map((_, column) => <th key={column} className={`relative ${selected(-1, column) ? 'bg-blue-100' : ''}`}>
              <button type="button" aria-label={`Chọn cột ${column + 1}`} onClick={() => select('column', column)}
                className="flex h-5 w-full items-center justify-center text-[var(--ui-tertiary)] hover:bg-[var(--ui-hover)]"><GripHorizontal className="h-3.5 w-3.5" /></button>
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label={`Chỉnh độ rộng cột ${column + 1}`}
                tabIndex={0}
                data-resize-table-column={column}
                onMouseDown={event => startColumnResize(column, event)}
                onDoubleClick={event => {
                  event.stopPropagation();
                  commitColumnWidth(column, undefined);
                }}
                onKeyDown={event => {
                  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                  event.preventDefault();
                  event.stopPropagation();
                  const measured = event.currentTarget.closest('th')?.getBoundingClientRect().width;
                  const base = columnWidthAt(column) ?? (measured && measured > 0 ? Math.round(measured) : DEFAULT_COLUMN_WIDTH);
                  commitColumnWidth(column, base + (event.key === 'ArrowRight' ? 12 : -12));
                }}
                className={`print:hidden absolute top-0 right-0 bottom-0 z-10 w-1.5 cursor-col-resize transition-colors ${
                  resizingColumn?.index === column ? 'bg-blue-500' : 'hover:bg-blue-400/70'
                }`}
              />
            </th>)}
          </tr>}
          <tr style={headerRowHeight ? { height: `${headerRowHeight}px` } : undefined} data-table-row-height={headerRowHeight}>
            {!readOnly && (
              <th className="relative w-7" style={headerRowHeight ? { height: `${headerRowHeight}px` } : undefined}>
                <div
                  role="separator"
                  aria-orientation="horizontal"
                  aria-label="Chỉnh chiều cao hàng tiêu đề"
                  tabIndex={0}
                  data-resize-table-row={-1}
                  onMouseDown={event => startRowResize(-1, event)}
                  onDoubleClick={event => {
                    event.stopPropagation();
                    commitRowHeight(-1, undefined);
                  }}
                  onKeyDown={event => {
                    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                    event.preventDefault();
                    event.stopPropagation();
                    const base = rowHeightAt(-1) ?? DEFAULT_ROW_HEIGHT;
                    commitRowHeight(-1, base + (event.key === 'ArrowDown' ? 8 : -8));
                  }}
                  className={`print:hidden absolute right-0 bottom-0 left-0 z-10 h-1.5 cursor-row-resize transition-colors ${
                    resizingRow?.index === -1 ? 'bg-blue-500' : 'hover:bg-blue-400/70'
                  }`}
                />
              </th>
            )}
            {data.headers.map((header, column) => <th key={column}
              data-table-column-width={columnWidthAt(column)}
              style={headerRowHeight ? { height: `${headerRowHeight}px` } : undefined}
              className={`relative ${cellClass} ${selected(-1, column) ? 'bg-blue-100' : ''}`}
              onMouseDown={() => { start.current = { row: -1, column }; }} onMouseUp={() => finishDrag(-1, column)}>
              <input aria-label={`Tiêu đề cột ${column + 1}`} disabled={readOnly} value={header}
                onChange={event => save({ ...data, headers: data.headers.map((value, index) => index === column ? event.target.value : value) })}
                className="w-full bg-transparent font-semibold outline-none" />
              {!readOnly && (
                <div
                  role="separator"
                  aria-orientation="vertical"
                  aria-hidden="true"
                  onMouseDown={event => startColumnResize(column, event)}
                  onDoubleClick={event => {
                    event.stopPropagation();
                    commitColumnWidth(column, undefined);
                  }}
                  className={`print:hidden absolute top-0 right-0 bottom-0 z-10 w-1.5 cursor-col-resize transition-colors ${
                    resizingColumn?.index === column ? 'bg-blue-500' : 'hover:bg-blue-400/70'
                  }`}
                />
              )}
            </th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--ui-border)]">
          {data.rows.map((row, rowIndex) => {
            const customRowHeight = rowHeightAt(rowIndex);
            return <tr key={rowIndex} style={customRowHeight ? { height: `${customRowHeight}px` } : undefined} data-table-row-height={customRowHeight}>
            {!readOnly && <td style={customRowHeight ? { height: `${customRowHeight}px` } : undefined}
              className={`relative ${selection?.kind === 'row' && selection.index === rowIndex ? 'bg-blue-100' : ''}`}>
              <button type="button" aria-label={`Chọn hàng ${rowIndex + 1}`} onClick={() => select('row', rowIndex)}
                className="flex h-full min-h-8 w-7 items-center justify-center text-[var(--ui-tertiary)] hover:bg-[var(--ui-hover)]"><GripVertical className="h-3.5 w-3.5" /></button>
              <div
                role="separator"
                aria-orientation="horizontal"
                aria-label={`Chỉnh chiều cao hàng ${rowIndex + 1}`}
                tabIndex={0}
                data-resize-table-row={rowIndex}
                onMouseDown={event => startRowResize(rowIndex, event)}
                onDoubleClick={event => {
                  event.stopPropagation();
                  commitRowHeight(rowIndex, undefined);
                }}
                onKeyDown={event => {
                  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                  event.preventDefault();
                  event.stopPropagation();
                  const base = rowHeightAt(rowIndex) ?? DEFAULT_ROW_HEIGHT;
                  commitRowHeight(rowIndex, base + (event.key === 'ArrowDown' ? 8 : -8));
                }}
                className={`print:hidden absolute right-0 bottom-0 left-0 z-10 h-1.5 cursor-row-resize transition-colors ${
                  resizingRow?.index === rowIndex ? 'bg-blue-500' : 'hover:bg-blue-400/70'
                }`}
              />
            </td>}
            {data.headers.map((header, column) => {
              const cell = row[column] || '';
              const cellKey = `${rowIndex}:${column}`;
              const links = data.cellInlineLinks?.[cellKey];
              const placeholder = templatePlaceholder && header ? `Nhập ${header.toLocaleLowerCase('vi')}…` : templatePlaceholder ?? '...';
              const update = (value: string) => {
                const shiftedLinks = links?.length ? shiftInlineRanges(links, cell, value) : undefined;
                let nextCellLinks = data.cellInlineLinks;
                if (links?.length) {
                  nextCellLinks = { ...data.cellInlineLinks };
                  if (shiftedLinks?.length) nextCellLinks[cellKey] = shiftedLinks;
                  else delete nextCellLinks[cellKey];
                  if (!Object.keys(nextCellLinks).length) nextCellLinks = undefined;
                }
                save({
                  ...data,
                  rows: data.rows.map((values, index) => index === rowIndex ? data.headers.map((_, col) => col === column ? value : values[col] || '') : values),
                  ...(nextCellLinks !== data.cellInlineLinks ? { cellInlineLinks: nextCellLinks } : {}),
                });
              };
              return <td key={column} style={customRowHeight ? { height: `${customRowHeight}px` } : undefined}
                className={`${cellClass} align-top ${selected(rowIndex, column) ? 'bg-blue-100' : ''}`}
                onMouseDown={() => { start.current = { row: rowIndex, column }; }} onMouseUp={() => finishDrag(rowIndex, column)}>
                {header.toLowerCase().includes('trạng thái') ? <button type="button" disabled={readOnly}
                  onClick={() => { const statuses = ['Chưa bắt đầu', 'Đang thực hiện', 'Hoàn thành', 'Chờ duyệt']; update(statuses[(statuses.indexOf(cell) + 1) % statuses.length]); }}
                  className={`inline-flex items-center gap-1.5 rounded-full bg-[#EAEAEC] px-2.5 py-1 text-xs font-medium text-[var(--ui-text)] ${!cell && templatePlaceholder ? 'print:hidden' : ''}`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#6E6E73]" />
                  {cell || (templatePlaceholder ? <span className="text-[var(--ui-tertiary)]">Chọn trạng thái…</span> : 'Chưa bắt đầu')}
                </button> : <TableCellField
                  ariaLabel={`Hàng ${rowIndex + 1}, cột ${column + 1}`}
                  readOnly={readOnly}
                  value={cell}
                  links={links}
                  placeholder={placeholder}
                  onChange={update}
                />}
              </td>;
            })}
          </tr>;
          })}
        </tbody>
      </table>
    </div>
    {!readOnly && (
      <div
        className={`print:hidden relative flex w-5 shrink-0 items-stretch transition-opacity duration-150 group/add-col ${
          draggingAxis === 'column'
            ? 'opacity-100'
            : 'opacity-0 group-hover/table:opacity-100 focus-within:opacity-100'
        }`}
      >
        <button
          type="button"
          aria-label="Thêm cột mới"
          onMouseDown={(event) => startAddBarDrag('column', event)}
          onClick={() => {
            if (suppressClickRef.current) {
              suppressClickRef.current = false;
              return;
            }
            insertColumn(data.headers.length);
          }}
          className="flex w-full items-center justify-center rounded-md border border-[var(--ui-border)]/80 bg-[var(--ui-hover)]/85 text-[var(--ui-muted)] transition-colors hover:bg-[var(--ui-selected)] hover:text-[var(--ui-text)] cursor-pointer"
        >
          <Plus aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
        {draggingAxis !== 'column' && (
          <div
            role="tooltip"
            className="pointer-events-none absolute right-full top-1/2 z-40 mr-2 -translate-y-1/2 whitespace-nowrap rounded-lg bg-[#262626] px-2.5 py-1.5 text-[11px] leading-snug text-white opacity-0 shadow-lg transition-opacity group-hover/add-col:opacity-100 group-focus-within/add-col:opacity-100"
          >
            <p><strong className="font-semibold">Nhấp</strong> để thêm cột mới</p>
            <p><strong className="font-semibold">Kéo</strong> để thêm hoặc xóa cột</p>
          </div>
        )}
      </div>
    )}
    </div>
    {!readOnly && (
      <div
        className={`print:hidden relative mt-1 flex items-center gap-1 transition-opacity duration-150 group/add-row ${
          draggingAxis === 'row'
            ? 'opacity-100'
            : 'opacity-0 group-hover/table:opacity-100 focus-within:opacity-100'
        }`}
      >
        <div className="relative min-w-0 flex-1">
          <button
            type="button"
            aria-label="Thêm hàng mới"
            onMouseDown={(event) => startAddBarDrag('row', event)}
            onClick={() => {
              if (suppressClickRef.current) {
                suppressClickRef.current = false;
                return;
              }
              insertRow(data.rows.length);
            }}
            className="flex h-5 w-full items-center justify-center rounded-md border border-[var(--ui-border)]/80 bg-[var(--ui-hover)]/85 text-[var(--ui-muted)] transition-colors hover:bg-[var(--ui-selected)] hover:text-[var(--ui-text)] cursor-pointer"
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
          {draggingAxis !== 'row' && (
            <div
              role="tooltip"
              className="pointer-events-none absolute left-1/2 top-full z-40 mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#262626] px-2.5 py-1.5 text-[11px] leading-snug text-white opacity-0 shadow-lg transition-opacity group-hover/add-row:opacity-100 group-focus-within/add-row:opacity-100"
            >
              <p><strong className="font-semibold">Nhấp</strong> để thêm hàng mới</p>
              <p><strong className="font-semibold">Kéo</strong> để thêm hoặc xóa hàng</p>
            </div>
          )}
        </div>
        <span aria-hidden="true" className="w-5 shrink-0" />
      </div>
    )}
    {!readOnly && selection && createPortal(<div ref={menu} role="dialog" aria-label={selection.kind === 'row' ? 'Thao tác hàng' : 'Thao tác cột'}
      style={menuPosition} onMouseDown={event => event.stopPropagation()} onClick={event => event.stopPropagation()}
      className="fixed z-[100] w-52 max-w-[calc(100vw-16px)] max-h-[calc(100dvh-16px)] overflow-y-auto rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-1.5 text-xs text-[var(--ui-text)] shadow-lg">
      <button type="button" onClick={remove} disabled={selection.kind === 'column' && data.headers.length <= 1}
        className="block w-full rounded-md px-3 py-2 text-left text-red-500 hover:bg-[var(--ui-hover)] disabled:opacity-40">{selection.kind === 'row' ? 'Xóa hàng' : 'Xóa cột'}</button>
      <button type="button" onClick={() => selection.kind === 'row' ? insertRow(selection.index) : insertColumn(selection.index)} className="block w-full rounded-md px-3 py-2 text-left hover:bg-[var(--ui-hover)]">{selection.kind === 'row' ? 'Thêm hàng phía trên' : 'Thêm cột bên trái'}</button>
      <button type="button" onClick={() => selection.kind === 'row' ? insertRow(selection.index + 1) : insertColumn(selection.index + 1)} className="block w-full rounded-md px-3 py-2 text-left hover:bg-[var(--ui-hover)]">{selection.kind === 'row' ? 'Thêm hàng bên dưới' : 'Thêm cột bên phải'}</button>
    </div>, document.body)}
  </div>;
}
