import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter, AlignLeft, AlignRight, Bold, Check, ChevronRight, Columns3,
  FileSpreadsheet, Italic, Menu, Plus, Redo2, Rows3, Underline, Undo2,
} from 'lucide-react';
import { spreadsheetText } from '@/mocks/excelTemplates';
import {
  cellPosition, changeSpreadsheetColumns, changeSpreadsheetRows,
  setSpreadsheetCell, spreadsheetCell,
} from '../utils/spreadsheet';
import type { Block, BlockProperties, SpreadsheetCellStyle, SpreadsheetData, SpreadsheetTab } from '@/types';
import { SpreadsheetGrid } from './SpreadsheetBlock';
import type { SpreadsheetCellClipboard } from './SpreadsheetCellContextMenu';

const fonts = ['Arial', 'Calibri', 'Times New Roman', 'Verdana'] as const;
const fontSizes = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32];

export function spreadsheetTabs(block: Block): SpreadsheetTab[] {
  const sheet = block.properties?.spreadsheet;
  if (!sheet) return [];
  return [{ id: 'primary', name: block.properties?.spreadsheetName || 'Bảng 1', sheet }, ...(block.properties?.spreadsheetTabs ?? [])];
}

export function SpreadsheetWorkspace({ block, title, readOnly, saved, onChange }: {
  block: Block; title: string; readOnly: boolean; saved: boolean;
  onChange: (content: string, properties: BlockProperties) => void;
}) {
  const tabs = spreadsheetTabs(block);
  const [tabId, setTabId] = useState('primary');
  const [insertMenuOpen, setInsertMenuOpen] = useState(false);
  const [insertSubmenu, setInsertSubmenu] = useState<'row' | 'column' | null>(null);
  const [address, setAddress] = useState('A1');
  const [cellClipboard, setCellClipboard] = useState<SpreadsheetCellClipboard | null>(null);
  const [allSheetsOpen, setAllSheetsOpen] = useState(false);
  const [tabMenu, setTabMenu] = useState<{ id: string; left: number } | null>(null);
  const [renamingTabId, setRenamingTabId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [history, setHistory] = useState<{ past: SpreadsheetTab[][]; future: SpreadsheetTab[][] }>({ past: [], future: [] });
  const insertMenuRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLElement>(null);
  const active = tabs.find(tab => tab.id === tabId) ?? tabs[0];

  useEffect(() => {
    if (!allSheetsOpen && !tabMenu && !insertMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (footerRef.current && !footerRef.current.contains(target)) {
        setAllSheetsOpen(false);
        setTabMenu(null);
      }
      if (insertMenuRef.current && !insertMenuRef.current.contains(target)) {
        setInsertMenuOpen(false);
        setInsertSubmenu(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAllSheetsOpen(false);
        setTabMenu(null);
        setRenamingTabId(null);
        setInsertMenuOpen(false);
        setInsertSubmenu(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [allSheetsOpen, tabMenu, insertMenuOpen]);
  const sheet = active.sheet;
  const selected = cellPosition(address);
  const activeAddress = selected && selected.column < sheet.headers.length && selected.row <= sheet.rows.length ? address : 'A1';
  const position = cellPosition(activeAddress)!;
  const style = sheet.cellStyles?.[activeAddress];

  const persist = ([first, ...rest]: SpreadsheetTab[]) => onChange(
    [first, ...rest].map(tab => spreadsheetText(tab.sheet)).join('\n\n'),
    { ...block.properties, spreadsheet: first.sheet, spreadsheetName: first.name, spreadsheetTabs: rest },
  );
  const replace = (next: SpreadsheetTab[]) => {
    if (readOnly) return;
    setHistory(previous => ({ past: [...previous.past.slice(-39), tabs], future: [] }));
    persist(next);
  };
  const edit = (next: SpreadsheetData) => {
    if (next !== sheet) replace(tabs.map(tab => tab.id === active.id ? { ...tab, sheet: next } : tab));
  };
  const editFormat = (format: Partial<SpreadsheetCellStyle>) => edit({ ...sheet,
    cellStyles: { ...sheet.cellStyles, [activeAddress]: { ...style, ...format } },
  });
  const selectTab = (id: string) => {
    setTabId(id);
    setAddress('A1');
    setAllSheetsOpen(false);
    setTabMenu(null);
  };
  const addTab = () => {
    let index = tabs.length + 1;
    while (tabs.some(tab => tab.name === `Bảng ${index}`)) index++;
    const next: SpreadsheetTab = {
      id: crypto.randomUUID(), name: `Bảng ${index}`,
      sheet: { headers: ['Cột A', 'Cột B', 'Cột C', 'Cột D', 'Cột E', 'Cột F'], rows: Array.from({ length: 8 }, () => ['', '', '', '', '', '']) },
    };
    replace([...tabs, next]);
    selectTab(next.id);
  };
  const renameTab = (id: string, nextName: string) => {
    const trimmed = nextName.trim();
    setRenamingTabId(null);
    if (!trimmed || readOnly) return;
    const current = tabs.find(tab => tab.id === id);
    if (!current || current.name === trimmed) return;
    replace(tabs.map(tab => tab.id === id ? { ...tab, name: trimmed } : tab));
  };
  const openTabMenu = (id: string, tabElement: HTMLElement | null, forceOpen = false) => {
    if (readOnly) return;
    setAllSheetsOpen(false);
    const footerRect = footerRef.current?.getBoundingClientRect();
    const tabRect = tabElement?.getBoundingClientRect();
    const left = footerRect && tabRect ? Math.max(8, tabRect.left - footerRect.left) : 0;
    setTabMenu(current => (!forceOpen && current?.id === id ? null : { id, left }));
  };
  const deleteTab = (id: string) => {
    if (readOnly || tabs.length <= 1) return;
    const index = tabs.findIndex(tab => tab.id === id);
    if (index < 0) return;
    const nextTabs = tabs.filter(tab => tab.id !== id);
    replace(nextTabs);
    if (active.id === id) {
      const fallback = nextTabs[Math.max(0, index - 1)];
      selectTab(fallback.id);
    } else {
      setTabMenu(null);
    }
  };
  const undo = () => {
    const previous = history.past.at(-1);
    if (!previous || readOnly) return;
    setHistory({ past: history.past.slice(0, -1), future: [tabs, ...history.future] });
    persist(previous);
  };
  const redo = () => {
    const next = history.future[0];
    if (!next || readOnly) return;
    setHistory({ past: [...history.past, tabs], future: history.future.slice(1) });
    persist(next);
  };

  return <section className="spreadsheet-workspace flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[var(--ui-surface)] print:overflow-visible" aria-label="Trình chỉnh sửa bảng tính Excel">
    <header className="flex min-w-0 shrink-0 items-center gap-3 border-b border-[var(--ui-border)] px-4 py-3 sm:px-6">
      <span className="rounded-lg bg-green-100 p-2 text-green-800 print:hidden"><FileSpreadsheet aria-hidden="true" className="h-5 w-5" /></span>
      <h1 className="truncate text-xl font-bold sm:text-2xl" title={title}>{title}</h1>
      <span className="flex shrink-0 items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800 print:hidden" role="status">
        {saved && <Check aria-hidden="true" className="h-3.5 w-3.5" />}{saved ? 'Đã lưu' : 'Đang lưu…'}
      </span>
    </header>

    <div className="relative shrink-0 border-b border-[var(--ui-border)] bg-[var(--ui-subtle)] px-3 print:hidden" role="group" aria-label="Nhóm công cụ bảng tính">
      <div className="flex w-max items-center gap-1">
        <button
          type="button"
          aria-pressed={!insertMenuOpen}
          onClick={() => {
            setInsertMenuOpen(false);
            setInsertSubmenu(null);
          }}
          className={`border-b-2 px-3 py-2 text-sm hover:bg-[var(--ui-hover)] cursor-pointer ${
            !insertMenuOpen ? 'border-blue-600 font-semibold text-blue-700' : 'border-transparent text-[var(--ui-text)]'
          }`}
        >
          Trang chủ
        </button>

        <div className="relative" ref={insertMenuRef}>
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={insertMenuOpen}
            aria-pressed={insertMenuOpen}
            onClick={() => {
              setInsertMenuOpen(open => !open);
              setInsertSubmenu(null);
            }}
            className={`border-b-2 px-3 py-2 text-sm hover:bg-[var(--ui-hover)] cursor-pointer ${
              insertMenuOpen ? 'border-blue-600 bg-[var(--ui-hover)] font-semibold text-blue-700' : 'border-transparent text-[var(--ui-text)]'
            }`}
          >
            Chèn
          </button>

          {insertMenuOpen && (
            <div
              role="menu"
              aria-label="Menu chèn"
              className="absolute top-full left-0 mt-0.5 min-w-44 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] py-1 shadow-lg z-40"
            >
              <div
                className="relative"
                onMouseEnter={() => setInsertSubmenu('row')}
                onMouseLeave={() => setInsertSubmenu(current => (current === 'row' ? null : current))}
              >
                <button
                  type="button"
                  role="menuitem"
                  aria-haspopup="menu"
                  aria-expanded={insertSubmenu === 'row'}
                  onClick={() => setInsertSubmenu(current => (current === 'row' ? null : 'row'))}
                  className={`flex w-full items-center justify-between gap-3 px-3 py-1.5 text-left text-sm text-[var(--ui-text)] cursor-pointer ${
                    insertSubmenu === 'row' ? 'bg-[var(--ui-hover)]' : 'hover:bg-[var(--ui-hover)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Rows3 aria-hidden="true" className="h-4 w-4 text-[var(--ui-muted)]" />
                    <span>Hàng</span>
                  </span>
                  <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 text-[var(--ui-muted)]" />
                </button>
                {insertSubmenu === 'row' && (
                  <div
                    role="menu"
                    aria-label="Chèn hàng"
                    className="absolute left-full -top-1 ml-0.5 min-w-44 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] py-1 shadow-lg z-50"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      disabled={readOnly}
                      onClick={() => {
                        edit(changeSpreadsheetRows(sheet, Math.max(0, position.row - 1)));
                        setInsertMenuOpen(false);
                        setInsertSubmenu(null);
                      }}
                      className="flex w-full items-center px-3 py-1.5 text-left text-sm text-[var(--ui-text)] hover:bg-[var(--ui-hover)] disabled:opacity-40 cursor-pointer"
                    >
                      Chèn hàng bên trên
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      disabled={readOnly}
                      onClick={() => {
                        edit(changeSpreadsheetRows(sheet, position.row));
                        setInsertMenuOpen(false);
                        setInsertSubmenu(null);
                      }}
                      className="flex w-full items-center px-3 py-1.5 text-left text-sm text-[var(--ui-text)] hover:bg-[var(--ui-hover)] disabled:opacity-40 cursor-pointer"
                    >
                      Chèn hàng bên dưới
                    </button>
                  </div>
                )}
              </div>

              <div
                className="relative"
                onMouseEnter={() => setInsertSubmenu('column')}
                onMouseLeave={() => setInsertSubmenu(current => (current === 'column' ? null : current))}
              >
                <button
                  type="button"
                  role="menuitem"
                  aria-haspopup="menu"
                  aria-expanded={insertSubmenu === 'column'}
                  onClick={() => setInsertSubmenu(current => (current === 'column' ? null : 'column'))}
                  className={`flex w-full items-center justify-between gap-3 px-3 py-1.5 text-left text-sm text-[var(--ui-text)] cursor-pointer ${
                    insertSubmenu === 'column' ? 'bg-[var(--ui-hover)]' : 'hover:bg-[var(--ui-hover)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Columns3 aria-hidden="true" className="h-4 w-4 text-[var(--ui-muted)]" />
                    <span>Cột</span>
                  </span>
                  <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 text-[var(--ui-muted)]" />
                </button>
                {insertSubmenu === 'column' && (
                  <div
                    role="menu"
                    aria-label="Chèn cột"
                    className="absolute left-full -top-1 ml-0.5 min-w-44 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] py-1 shadow-lg z-50"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      disabled={readOnly}
                      onClick={() => {
                        edit(changeSpreadsheetColumns(sheet, position.column));
                        setInsertMenuOpen(false);
                        setInsertSubmenu(null);
                      }}
                      className="flex w-full items-center px-3 py-1.5 text-left text-sm text-[var(--ui-text)] hover:bg-[var(--ui-hover)] disabled:opacity-40 cursor-pointer"
                    >
                      Chèn cột bên trái
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      disabled={readOnly}
                      onClick={() => {
                        edit(changeSpreadsheetColumns(sheet, position.column + 1));
                        setInsertMenuOpen(false);
                        setInsertSubmenu(null);
                      }}
                      className="flex w-full items-center px-3 py-1.5 text-left text-sm text-[var(--ui-text)] hover:bg-[var(--ui-hover)] disabled:opacity-40 cursor-pointer"
                    >
                      Chèn cột bên phải
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                role="menuitem"
                disabled={readOnly}
                onMouseEnter={() => setInsertSubmenu(null)}
                onClick={() => {
                  addTab();
                  setInsertMenuOpen(false);
                  setInsertSubmenu(null);
                }}
                className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-sm text-[var(--ui-text)] hover:bg-[var(--ui-hover)] disabled:opacity-40 cursor-pointer"
              >
                <FileSpreadsheet aria-hidden="true" className="h-4 w-4 text-[var(--ui-muted)]" />
                <span>Trang tính</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
    <div className="shrink-0 overflow-x-auto border-b border-[var(--ui-border)] px-3 py-1.5 print:hidden" role="group" aria-label="Thanh công cụ bảng tính">
      <div className="flex min-h-8 w-max items-center gap-1.5">
        <button type="button" className="sheet-action" title="Hoàn tác" aria-label="Hoàn tác" onClick={undo} disabled={readOnly || !history.past.length}><Undo2 aria-hidden="true" className="h-4 w-4" /></button>
        <button type="button" className="sheet-action" title="Làm lại" aria-label="Làm lại" onClick={redo} disabled={readOnly || !history.future.length}><Redo2 aria-hidden="true" className="h-4 w-4" /></button>
        <span aria-hidden="true" className="mx-1 h-5 border-l border-[var(--ui-border)]" />
        <select className="sheet-action min-w-28" aria-label="Phông chữ" value={style?.font ?? 'Arial'} disabled={readOnly}
          onChange={event => editFormat({ font: fonts[event.currentTarget.selectedIndex] })}>
          {fonts.map(font => <option key={font}>{font}</option>)}
        </select>
        <select className="sheet-action" aria-label="Cỡ chữ" value={style?.fontSize ?? 11} disabled={readOnly}
          onChange={event => editFormat({ fontSize: Number(event.currentTarget.value) })}>
          {fontSizes.map(size => <option key={size}>{size}</option>)}
        </select>
        {([{ key: 'bold', label: 'In đậm', Icon: Bold }, { key: 'italic', label: 'In nghiêng', Icon: Italic }, { key: 'underline', label: 'Gạch chân', Icon: Underline }] as const)
          .map(({ key, label, Icon }) => <button key={key} type="button" className="sheet-action spreadsheet-format" aria-label={label} title={label} disabled={readOnly}
            aria-pressed={style?.[key] ?? (key === 'bold' && position.row === 0)}
            onClick={() => editFormat({ [key]: !(style?.[key] ?? (key === 'bold' && position.row === 0)) })}><Icon aria-hidden="true" className="h-4 w-4" /></button>)}
        <span aria-hidden="true" className="mx-1 h-5 border-l border-[var(--ui-border)]" />
        {([{ key: 'left', label: 'Căn trái', Icon: AlignLeft }, { key: 'center', label: 'Căn giữa', Icon: AlignCenter }, { key: 'right', label: 'Căn phải', Icon: AlignRight }] as const)
          .map(({ key, label, Icon }) => <button key={key} type="button" className="sheet-action spreadsheet-format" aria-label={label} title={label} disabled={readOnly}
            aria-pressed={style?.align === key} onClick={() => editFormat({ align: key })}><Icon aria-hidden="true" className="h-4 w-4" /></button>)}
      </div>
    </div>

    <div className="flex shrink-0 items-center gap-2 border-b border-[var(--ui-border)] px-3 py-1.5 print:hidden">
      <output className="min-w-16 rounded-md border border-[var(--ui-border)] px-2 py-1.5 text-center text-sm font-medium" aria-label="Ô đang chọn">{activeAddress}</output>
      <span aria-hidden="true" className="px-1 font-serif text-lg italic text-[var(--ui-muted)]">fx</span>
      <input aria-label="Thanh công thức" value={spreadsheetCell(sheet, activeAddress)} readOnly={readOnly}
        onChange={event => edit(setSpreadsheetCell(sheet, activeAddress, event.target.value))}
        className="min-w-0 flex-1 rounded-md border border-[var(--ui-border)] px-2.5 py-1.5 text-sm outline-none focus:border-blue-600" />
    </div>

    <div className="flex min-h-0 min-w-0 flex-1 flex-col px-2 pt-2 print:overflow-visible">
      <SpreadsheetGrid key={active.id} workbook sheet={sheet} activeCell={activeAddress} onActiveCell={setAddress}
        cellClipboard={cellClipboard} onCellClipboardChange={setCellClipboard}
        onChange={readOnly ? undefined : edit} />
    </div>

    <footer ref={footerRef} className="relative flex shrink-0 items-center justify-between border-t border-[var(--ui-border)] bg-[var(--ui-subtle)] print:hidden">
      <div className="flex min-w-0 flex-1 items-center" role="group" aria-label="Trang tính">
        <div className="relative flex shrink-0 items-center gap-1 px-2 py-1">
          {!readOnly && (
            <button
              type="button"
              onClick={addTab}
              aria-label="Thêm trang tính"
              title="Thêm trang tính"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ui-text-secondary)] transition-colors hover:bg-[var(--ui-hover)] cursor-pointer"
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setTabMenu(null);
              setAllSheetsOpen(open => !open);
            }}
            aria-label="Tất cả trang tính"
            title="Tất cả trang tính"
            aria-haspopup="menu"
            aria-expanded={allSheetsOpen}
            className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer ${
              allSheetsOpen
                ? 'bg-[var(--ui-selected)] text-[var(--ui-text)]'
                : 'text-[var(--ui-text-secondary)] hover:bg-[var(--ui-hover)]'
            }`}
          >
            <Menu aria-hidden="true" className="h-4 w-4" />
          </button>

          {allSheetsOpen && (
            <div
              role="menu"
              aria-label="Danh sách trang tính"
              className="absolute bottom-full left-2 mb-1.5 min-w-44 max-w-64 max-h-64 overflow-y-auto rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] py-1 shadow-lg z-40"
            >
              {tabs.map(tab => {
                const isActive = tab.id === active.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="menuitem"
                    onClick={() => selectTab(tab.id)}
                    className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[var(--ui-hover)] font-medium text-[var(--ui-text)]'
                        : 'text-[var(--ui-text)] hover:bg-[var(--ui-hover)]'
                    }`}
                  >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                      {isActive && <Check aria-hidden="true" className="h-3.5 w-3.5" />}
                    </span>
                    <span className="truncate">{tab.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 items-center overflow-x-auto">
          {tabs.map(tab => {
            const isActive = active.id === tab.id;
            const isRenaming = renamingTabId === tab.id;
            return (
              <div
                key={tab.id}
                onContextMenu={event => {
                  if (readOnly || isRenaming) return;
                  event.preventDefault();
                  openTabMenu(tab.id, event.currentTarget, true);
                }}
                className={`flex shrink-0 items-center border-r border-[var(--ui-border)] transition-colors ${
                  isActive
                    ? 'bg-[var(--ui-active-note)] text-[var(--ui-active-note-text)] font-semibold'
                    : 'text-[var(--ui-text-secondary)] hover:bg-[var(--ui-hover)]'
                }`}
              >
                {isRenaming ? (
                  <input
                    type="text"
                    autoFocus
                    aria-label={`Đổi tên ${tab.name}`}
                    value={renameDraft}
                    onChange={event => setRenameDraft(event.target.value)}
                    onBlur={() => renameTab(tab.id, renameDraft)}
                    onKeyDown={event => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        renameTab(tab.id, renameDraft);
                      } else if (event.key === 'Escape') {
                        event.preventDefault();
                        setRenamingTabId(null);
                      }
                    }}
                    className="mx-1.5 my-1 w-24 rounded border border-blue-600 bg-[var(--ui-surface)] px-1.5 py-0.5 text-sm font-medium text-[var(--ui-text)] outline-none"
                  />
                ) : (
                  <>
                    <button
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => selectTab(tab.id)}
                      onDoubleClick={() => {
                        if (readOnly) return;
                        setTabMenu(null);
                        setRenamingTabId(tab.id);
                        setRenameDraft(tab.name);
                      }}
                      className="flex items-center pl-3 pr-1 py-2 text-sm cursor-pointer"
                    >
                      {tab.name}
                    </button>
                    {!readOnly && (
                      <button
                        type="button"
                        aria-label={`Tùy chọn ${tab.name}`}
                        title={`Tùy chọn ${tab.name}`}
                        aria-haspopup="menu"
                        aria-expanded={tabMenu?.id === tab.id}
                        onClick={event => {
                          event.stopPropagation();
                          openTabMenu(tab.id, event.currentTarget.parentElement);
                        }}
                        className={`mr-1.5 flex h-5 w-5 items-center justify-center rounded-full transition-colors cursor-pointer ${
                          tabMenu?.id === tab.id
                            ? 'bg-black/10 opacity-100'
                            : 'opacity-75 hover:bg-black/5 hover:opacity-100'
                        }`}
                      >
                        <svg aria-hidden="true" viewBox="0 0 10 6" className="h-1.5 w-2 fill-current">
                          <path d="M0 0h10L5 6z" />
                        </svg>
                      </button>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {tabMenu && (
        <div
          role="menu"
          aria-label="Thao tác trang tính"
          style={{ left: `${tabMenu.left}px` }}
          className="absolute bottom-full mb-1.5 min-w-36 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] py-1 shadow-lg z-40"
        >
          <button
            type="button"
            role="menuitem"
            disabled={tabs.length <= 1}
            onClick={() => deleteTab(tabMenu.id)}
            className="flex w-full items-center px-3 py-1.5 text-left text-sm text-[var(--ui-text)] hover:bg-[var(--ui-hover)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Xóa
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const target = tabs.find(tab => tab.id === tabMenu.id);
              setTabMenu(null);
              if (!target) return;
              setRenamingTabId(target.id);
              setRenameDraft(target.name);
            }}
            className="flex w-full items-center px-3 py-1.5 text-left text-sm text-[var(--ui-text)] hover:bg-[var(--ui-hover)] cursor-pointer"
          >
            Đổi tên
          </button>
        </div>
      )}
    </footer>
  </section>;
}
