import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import { ChevronDown, ChevronRight, RotateCcw, X } from 'lucide-react';
import type { DocumentVersion } from '../types/history';
import { formatHistoryDateTime, formatHistoryGroupLabel } from '../utils/historyStore';
import { compareDocumentVersions } from '../utils/versionDiff';
import { memoryStorage } from '@/services/storage/memoryStorage';

const WIDTH_KEY = 'misa_history_sidebar_width';
const DEFAULT_WIDTH = 340;
const MIN_WIDTH = 280;
const MAX_WIDTH = 540;

interface VersionHistoryPanelProps {
  versions: DocumentVersion[];
  selectedVersionId: string;
  highlightChanges: boolean;
  canRestore: boolean;
  onSelectVersion: (versionId: string) => void;
  onToggleHighlight: (highlight: boolean) => void;
  onRestoreVersion: (version: DocumentVersion) => void;
  onClose: () => void;
}

export function VersionHistoryPanel({
  versions,
  selectedVersionId,
  highlightChanges,
  canRestore,
  onSelectVersion,
  onToggleHighlight,
  onRestoreVersion,
  onClose,
}: VersionHistoryPanelProps) {
  const [width, setWidth] = useState(() => Number(memoryStorage.getItem(WIDTH_KEY)) || DEFAULT_WIDTH);
  const [resizing, setResizing] = useState(false);
  const [authorFilter, setAuthorFilter] = useState<string>('ALL');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const panelRef = useRef<HTMLElement>(null);
  const endResizeRef = useRef<(() => void) | null>(null);

  useEffect(() => () => endResizeRef.current?.(), []);

  const authors = useMemo(() => {
    const map = new Map<string, string>();
    for (const v of versions) {
      if (!map.has(v.author.id)) map.set(v.author.id, v.author.name);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [versions]);

  const versionIndexById = useMemo(() => {
    const map = new Map<string, number>();
    versions.forEach((v, idx) => map.set(v.id, idx));
    return map;
  }, [versions]);

  const filteredVersions = useMemo(
    () => (authorFilter === 'ALL' ? versions : versions.filter(v => v.author.id === authorFilter)),
    [versions, authorFilter],
  );

  const groupedVersions = useMemo(() => {
    const groups: Array<{ label: string; items: DocumentVersion[] }> = [];
    for (const item of filteredVersions) {
      const label = formatHistoryGroupLabel(item.createdAt);
      const lastGroup = groups[groups.length - 1];
      if (lastGroup && lastGroup.label === label) {
        lastGroup.items.push(item);
      } else {
        groups.push({ label, items: [item] });
      }
    }
    return groups;
  }, [filteredVersions]);

  const changeCountsById = useMemo(() => {
    const map = new Map<string, { added: number; removed: number; updated: number; total: number }>();
    for (let idx = 0; idx < versions.length; idx += 1) {
      const curr = versions[idx];
      const prev = versions[idx + 1];
      const cmp = compareDocumentVersions(curr, prev);
      map.set(curr.id, {
        added: cmp.addedCount,
        removed: cmp.removedCount,
        updated: cmp.updatedCount,
        total: cmp.totalChanges,
      });
    }
    return map;
  }, [versions]);

  const resizeLimit = () => {
    const available = panelRef.current?.parentElement?.clientWidth;
    return available ? Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Math.floor(available * 0.55))) : MAX_WIDTH;
  };

  const changeWidth = (next: number) => {
    const value = Math.max(MIN_WIDTH, Math.min(resizeLimit(), Math.round(next)));
    setWidth(value);
    memoryStorage.setItem(WIDTH_KEY, String(value));
  };

  const resetWidth = () => {
    setWidth(DEFAULT_WIDTH);
    memoryStorage.removeItem(WIDTH_KEY);
  };

  const startResize = (event: MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    endResizeRef.current?.();
    const startX = event.clientX;
    const startWidth = panelRef.current?.getBoundingClientRect().width || width;
    const { cursor, userSelect } = document.body.style;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    setResizing(true);
    const move = (next: globalThis.MouseEvent) => changeWidth(startWidth + startX - next.clientX);
    const stop = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', stop);
      window.removeEventListener('blur', stop);
      document.body.style.cursor = cursor;
      document.body.style.userSelect = userSelect;
      endResizeRef.current = null;
      setResizing(false);
    };
    endResizeRef.current = stop;
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', stop);
    window.addEventListener('blur', stop);
  };

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <aside
      ref={panelRef}
      aria-label="Lịch sử chỉnh sửa"
      data-history-sidebar
      style={{ '--history-width': `${width}px` } as CSSProperties}
      className="no-print absolute inset-y-0 right-0 z-30 flex w-full max-w-96 shrink-0 flex-col border-l border-[var(--ui-border)] bg-[var(--ui-surface)] shadow-xl lg:relative lg:w-[var(--history-width)] lg:max-w-[55%] lg:shadow-none"
    >
      <div
        role="separator"
        aria-label="Chỉnh chiều rộng sidebar lịch sử chỉnh sửa"
        aria-orientation="vertical"
        aria-valuemin={MIN_WIDTH}
        aria-valuemax={MAX_WIDTH}
        aria-valuenow={width}
        tabIndex={0}
        title="Kéo để đổi chiều rộng. Nhấp đúp để đặt lại."
        onMouseDown={startResize}
        onDoubleClick={resetWidth}
        onKeyDown={event => {
          if (event.key === 'Enter') resetWidth();
          else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            const currentWidth = panelRef.current?.getBoundingClientRect().width || width;
            changeWidth(currentWidth + (event.key === 'ArrowLeft' ? 16 : -16));
          } else return;
          event.preventDefault();
        }}
        className="group absolute inset-y-0 -left-1 z-10 hidden w-2.5 cursor-col-resize select-none justify-center lg:flex"
      >
        <span
          aria-hidden="true"
          className={`h-full w-0.5 transition-colors ${resizing ? 'bg-[var(--ui-primary)]' : 'bg-transparent group-hover:bg-[var(--ui-primary)]/30'}`}
        />
      </div>

      <header className="flex shrink-0 items-center justify-between gap-2 px-4 pt-4 pb-3">
        <h2 className="text-base font-semibold text-[var(--ui-text)]">Lịch sử chỉnh sửa</h2>
        <button
          type="button"
          aria-label="Đóng lịch sử chỉnh sửa"
          title="Đóng lịch sử chỉnh sửa"
          onClick={onClose}
          className="rounded-lg p-1.5 text-[var(--ui-muted)] hover:bg-[var(--ui-hover)] hover:text-[var(--ui-text)] cursor-pointer"
        >
          <X className="size-4" />
        </button>
      </header>

      <div className="shrink-0 border-b border-[var(--ui-border)] px-4 pb-3">
        <select
          aria-label="Lọc phiên bản"
          value={authorFilter}
          onChange={event => setAuthorFilter(event.target.value)}
          className="w-full rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] focus:outline-none focus:ring-2 focus:ring-[#1a73e8]/40"
        >
          <option value="ALL">Tất cả phiên bản ({versions.length})</option>
          {authors.map(author => (
            <option key={author.id} value={author.id}>
              Chỉnh sửa bởi: {author.name}
            </option>
          ))}
        </select>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {groupedVersions.length === 0 ? (
          <p className="py-8 text-center text-xs text-[var(--ui-muted)]">
            Không có phiên bản phù hợp bộ lọc.
          </p>
        ) : (
          groupedVersions.map(group => (
            <section key={group.label} aria-label={group.label} className="space-y-2">
              <h3 className="px-1 text-xs font-medium text-[var(--ui-muted)]">{group.label}</h3>
              <div className="space-y-2">
                {group.items.map(version => {
                  const isCurrent = versionIndexById.get(version.id) === 0;
                  const isSelected = version.id === selectedVersionId;
                  const isExpanded = !!expandedIds[version.id];
                  const counts = changeCountsById.get(version.id);

                  return (
                    <div
                      key={version.id}
                      data-history-version-card={version.id}
                      data-selected={isSelected ? 'true' : undefined}
                      className={`rounded-xl border transition-all ${
                        isSelected
                          ? 'border-2 border-[#1a73e8] bg-[#e8f0fe]/45 shadow-xs'
                          : 'border-[var(--ui-border)] bg-[var(--ui-surface)] hover:bg-[var(--ui-hover)]/50'
                      }`}
                    >
                      <div className="flex items-start gap-1.5 p-2.5">
                        <button
                          type="button"
                          aria-label={isExpanded ? 'Thu gọn chi tiết phiên bản' : 'Mở rộng chi tiết phiên bản'}
                          aria-expanded={isExpanded}
                          onClick={event => {
                            event.stopPropagation();
                            toggleExpand(version.id);
                          }}
                          className="mt-0.5 rounded p-0.5 text-[var(--ui-muted)] hover:bg-black/5 hover:text-[var(--ui-text)] cursor-pointer shrink-0"
                        >
                          {isExpanded ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectVersion(version.id)}
                          className="min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-none"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-semibold text-[var(--ui-text)]">
                              {formatHistoryDateTime(version.createdAt)}
                            </span>
                          </div>

                          {(isCurrent || version.isRestored) && (
                            <p className="mt-0.5 text-[11px] font-medium text-[var(--ui-muted)]">
                              {isCurrent ? 'Phiên bản hiện tại' : 'Đã khôi phục phiên bản'}
                            </p>
                          )}

                          <div className="mt-1.5 flex items-center gap-1.5">
                            <span
                              aria-hidden="true"
                              className="inline-block size-2 shrink-0 rounded-full"
                              style={{ backgroundColor: version.author.color }}
                            />
                            <span className="truncate text-xs font-medium text-[var(--ui-text-secondary)]">
                              {version.author.name}
                            </span>
                          </div>
                        </button>
                      </div>

                      {(isExpanded || isSelected) && (
                        <div className="border-t border-[var(--ui-border)]/70 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {counts && counts.total > 0 ? (
                              <>
                                {(counts.added + counts.updated) > 0 && (
                                  <span className="rounded-full bg-[#d6f5e3] px-2 py-0.5 font-medium text-[#064e3b]">
                                    +{counts.added + counts.updated} thêm/sửa
                                  </span>
                                )}
                                {counts.removed > 0 && (
                                  <span className="rounded-full bg-[#fde2e1] px-2 py-0.5 font-medium text-[#991b1b]">
                                    -{counts.removed} xóa
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="text-[var(--ui-muted)]">Không có thay đổi văn bản</span>
                            )}
                          </div>

                          {!isCurrent && canRestore && (
                            <button
                              type="button"
                              onClick={() => onRestoreVersion(version)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#1a73e8] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#1557b0] cursor-pointer"
                            >
                              <RotateCcw className="size-3" />
                              <span>Khôi phục</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>

      <footer className="shrink-0 border-t border-[var(--ui-border)] px-4 py-3 bg-[var(--ui-surface)]">
        <label className="flex items-center gap-2.5 text-xs font-medium text-[var(--ui-text)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={highlightChanges}
            onChange={event => onToggleHighlight(event.target.checked)}
            className="size-4 rounded border-[var(--ui-border)] accent-[#1a73e8] cursor-pointer"
          />
          <span>Làm nổi bật nội dung thay đổi</span>
        </label>
      </footer>
    </aside>
  );
}
