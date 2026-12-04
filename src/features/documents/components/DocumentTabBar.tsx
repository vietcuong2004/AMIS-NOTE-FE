import React from 'react';
import { FileSpreadsheet, FileText, GitFork, X } from 'lucide-react';
import { Document } from '@/types';

export interface DocumentTabBarProps {
  tabs: Document[];
  activeDocumentId: string;
  dirtyDocumentIds?: string[];
  onSelectTab: (documentId: string) => void;
  onCloseTab: (documentId: string) => void;
}

function getTabPresentation(doc: Document) {
  const isSpreadsheet =
    /\.xlsx$/i.test(doc.title) || doc.blocks.some((block) => block.type === 'spreadsheet');
  const isMindMap = doc.blocks.some((block) => block.type === 'mind_map');
  const rawTitle = doc.title?.trim() || 'Không có tiêu đề';
  const title = isSpreadsheet && !/\.xlsx$/i.test(rawTitle) ? `${rawTitle}.xlsx` : rawTitle;
  const Icon = isSpreadsheet ? FileSpreadsheet : isMindMap ? GitFork : FileText;
  return { title, Icon, isSpreadsheet };
}

export const DocumentTabBar: React.FC<DocumentTabBarProps> = ({
  tabs,
  activeDocumentId,
  dirtyDocumentIds = [],
  onSelectTab,
  onCloseTab,
}) => {
  if (tabs.length === 0) return null;

  return (
    <div
      data-doc-tab-bar
      style={{ backgroundColor: 'var(--ui-active-note)' }}
      className="no-print relative w-full max-w-full overflow-hidden px-2.5 pt-1.5 select-none border-b border-[var(--ui-border)]"
    >
      <div role="tablist" aria-label="Các tài liệu đang mở" className="flex w-full min-w-0 items-end">
        {tabs.map((tab, index) => {
          const isActive = tab.id === activeDocumentId;
          const nextIsActive = tabs[index + 1]?.id === activeDocumentId;
          const showDivider = !isActive && !nextIsActive && index < tabs.length - 1;
          const { title, Icon, isSpreadsheet } = getTabPresentation(tab);

          return (
            <React.Fragment key={tab.id}>
              <div
                data-doc-tab={tab.id}
                data-active={isActive || undefined}
                onAuxClick={(event) => {
                  if (event.button === 1) {
                    event.preventDefault();
                    onCloseTab(tab.id);
                  }
                }}
                className={`group relative flex h-9 min-w-0 flex-1 basis-0 max-w-[220px] items-center transition-colors ${
                  isActive
                    ? 'z-10 -mb-px pb-px rounded-t-[10px] bg-[var(--ui-surface)] text-[var(--ui-text)] shadow-[0_-1px_3px_rgba(15,23,42,0.05)]'
                    : 'rounded-t-[10px] text-[var(--ui-text-secondary)] hover:bg-[var(--ui-surface)]/55 hover:text-[var(--ui-text)]'
                }`}
              >
                {isActive && (
                  <>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 10 10"
                      className="pointer-events-none absolute -left-[9px] bottom-0 h-[10px] w-[10px]"
                    >
                      <path d="M 10 0 A 10 10 0 0 1 0 10 L 10 10 Z" fill="var(--ui-surface)" />
                    </svg>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 10 10"
                      className="pointer-events-none absolute -right-[9px] bottom-0 h-[10px] w-[10px]"
                    >
                      <path d="M 0 0 A 10 10 0 0 0 10 10 L 0 10 Z" fill="var(--ui-surface)" />
                    </svg>
                  </>
                )}

                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  title={dirtyDocumentIds.includes(tab.id) ? `${title} (Chưa lưu thay đổi)` : title}
                  onClick={() => onSelectTab(tab.id)}
                  className="flex h-full min-w-0 flex-1 items-center gap-1.5 overflow-hidden pl-2.5 pr-1 text-left text-[13px] outline-none cursor-pointer"
                >
                  <Icon
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isSpreadsheet
                        ? 'text-emerald-600'
                        : isActive
                          ? 'text-[var(--ui-text)]'
                          : 'text-[var(--ui-muted)]'
                    }`}
                  />
                  <span className={`min-w-0 flex-1 truncate ${isActive ? 'font-semibold' : 'font-normal'}`}>
                    {title}
                  </span>
                </button>

                {dirtyDocumentIds.includes(tab.id) && (
                  <span
                    data-doc-tab-dirty={tab.id}
                    aria-label="Chưa lưu thay đổi"
                    title="Chưa lưu thay đổi"
                    className="mr-1 h-2 w-2 shrink-0 rounded-full bg-amber-500"
                  />
                )}

                <button
                  type="button"
                  aria-label={`Đóng tab ${title}`}
                  title="Đóng tab"
                  onClick={(event) => {
                    event.stopPropagation();
                    onCloseTab(tab.id);
                  }}
                  className="mr-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[var(--ui-muted)] transition-colors hover:bg-black/10 hover:text-[var(--ui-text)] cursor-pointer"
                >
                  <X aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              </div>

              {showDivider && (
                <span
                  aria-hidden="true"
                  className="mx-0.5 mb-2.5 h-4 w-px shrink-0 bg-[var(--ui-border-strong)]/70"
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
