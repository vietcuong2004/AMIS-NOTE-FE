import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Building2,
  ChevronDown,
  FileText,
  LayoutGrid,
  List as ListIcon,
  Lock,
  MoreHorizontal,
  Search,
  Star,
} from 'lucide-react';
import { CURRENT_USER } from '@/mocks/mockData';
import { Document, Folder } from '@/types';
import { DocumentActions } from '@/features/library/types/pageTypes';
import { getFolderPath } from '@/features/folders/utils/folders';
import { formatDateTime } from '@/utils/dateTime';
import { DocumentActionMenu } from '@/features/documents/components/DocumentActionMenu';
import { DocumentLinkShare } from '@/features/sharing/components/DocumentLinkShare';
import { RenameDialog } from '@/components/common/RenameDialog';

interface WorkspaceDocumentListViewProps {
  title: string;
  documents: Document[];
  folders: Folder[];
  actions: DocumentActions;
  emptyMessage: string;
  pageId: 'recent' | 'shared-documents' | 'favorites';
}

type TypeFilter = 'all' | 'personal' | 'company';
type SortOption = 'updated_desc' | 'updated_asc' | 'title_asc';

export const WorkspaceDocumentListView: React.FC<WorkspaceDocumentListViewProps> = ({
  title,
  documents,
  folders,
  actions,
  emptyMessage,
  pageId,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [authorFilter, setAuthorFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('updated_desc');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  const [openMenu, setOpenMenu] = useState<'type' | 'folder' | 'author' | 'sort' | null>(null);
  const [docMenuState, setDocMenuState] = useState<{ id: string; top: number; left: number } | null>(null);
  const [renameDocId, setRenameDocId] = useState<string | null>(null);
  const [shareDocId, setShareDocId] = useState<string | null>(null);

  const toolbarRef = useRef<HTMLDivElement>(null);
  const docMenuTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [openMenu]);

  const isMe = (author: Document['author']) =>
    author.id === CURRENT_USER.id || author.name === CURRENT_USER.name;

  const authorOptions = useMemo(() => {
    const names = new Set<string>();
    let hasMe = false;
    for (const doc of documents) {
      if (isMe(doc.author)) hasMe = true;
      else if (doc.author.name) names.add(doc.author.name);
    }
    return {
      hasMe,
      others: Array.from(names).sort((a, b) => a.localeCompare(b, 'vi')),
    };
  }, [documents]);

  const folderOptions = useMemo(() => {
    const usedIds = new Set(documents.map((d) => d.folderId).filter((id): id is string => Boolean(id)));
    return folders
      .filter((f) => usedIds.has(f.id) || folders.length <= 20)
      .map((f) => ({
        id: f.id,
        label: `${f.space === 'personal' ? 'Của tôi' : 'Công ty'} / ${getFolderPath(f.id, folders)}`,
      }));
  }, [documents, folders]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...documents]
      .filter((doc) => {
        if (q && !(doc.title || 'Không có tiêu đề').toLowerCase().includes(q)) return false;
        if (typeFilter !== 'all' && doc.space !== typeFilter) return false;
        if (folderFilter === 'unclassified') {
          if (doc.folderId && folders.some((f) => f.id === doc.folderId)) return false;
        } else if (folderFilter !== 'all') {
          if (doc.folderId !== folderFilter) return false;
        }
        if (authorFilter === 'me') {
          if (!isMe(doc.author)) return false;
        } else if (authorFilter !== 'all') {
          if (doc.author.name !== authorFilter) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'updated_desc') return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
        if (sortBy === 'updated_asc') return Date.parse(a.updatedAt) - Date.parse(b.updatedAt);
        return (a.title || 'Không có tiêu đề').localeCompare(b.title || 'Không có tiêu đề', 'vi');
      });
  }, [documents, folders, searchQuery, typeFilter, folderFilter, authorFilter, sortBy]);

  const resolveLocation = (doc: Document) => {
    const prefix = doc.space === 'personal' ? 'Của tôi' : 'Công ty';
    if (!doc.folderId) return `${prefix} / Chưa phân loại`;
    const folderPath = getFolderPath(doc.folderId, folders);
    return folderPath ? `${prefix} / ${folderPath}` : `${prefix} / Chưa phân loại`;
  };

  const activeMenuDoc = documents.find((d) => d.id === docMenuState?.id && !d.isTrash);
  const renameDoc = documents.find((d) => d.id === renameDocId && !d.isTrash);
  const shareDoc = documents.find((d) => d.id === shareDocId && !d.isTrash);

  const openDocumentRowMenu = (event: React.MouseEvent<HTMLButtonElement>, docId: string) => {
    event.stopPropagation();
    if (docMenuState?.id === docId) {
      docMenuTriggerRef.current = null;
      setDocMenuState(null);
      return;
    }
    docMenuTriggerRef.current = event.currentTarget;
    const rect = event.currentTarget.getBoundingClientRect();
    setDocMenuState({
      id: docId,
      top: Math.max(8, Math.min(rect.bottom + 4, window.innerHeight - 260)),
      left: Math.max(8, Math.min(rect.right - 256, window.innerWidth - 264)),
    });
  };

  return (
    <div
      data-workspace-doc-list={pageId}
      className="flex-1 min-h-0 flex flex-col bg-[var(--ui-surface)] text-[var(--ui-text)] overflow-hidden"
    >
      <h1 className="sr-only">{title}</h1>

      <div className="flex-1 min-h-0 overflow-y-auto px-[5%] py-5 space-y-4">
        {/* Top Filter & View Controls Bar matching screenshot */}
        <div
          ref={toolbarRef}
          className="flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          {/* Left: Search + Dropdown Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-tertiary)]"
              />
              <input
                type="search"
                aria-label="Tìm tên tài liệu"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tên tài liệu..."
                className="w-56 rounded-full border border-[var(--ui-border)] bg-[var(--ui-surface)] pl-8 pr-3 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-tertiary)] focus:border-[var(--ui-primary)] focus:outline-none"
              />
            </div>

            {/* Loại tài liệu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'type' ? null : 'type')}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  typeFilter !== 'all'
                    ? 'border-[var(--ui-primary)] bg-[var(--ui-hover)] text-[var(--ui-text)]'
                    : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-secondary)] hover:bg-[var(--ui-hover)]'
                }`}
              >
                <span>
                  {typeFilter === 'all'
                    ? 'Loại tài liệu'
                    : typeFilter === 'personal'
                      ? 'Ghi chép của tôi'
                      : 'Tài liệu công ty'}
                </span>
                <ChevronDown className="h-3 w-3 text-[var(--ui-tertiary)]" />
              </button>
              {openMenu === 'type' && (
                <div className="absolute left-0 top-full mt-1.5 z-40 w-44 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] py-1 shadow-xl">
                  {(
                    [
                      { id: 'all', label: 'Tất cả' },
                      { id: 'personal', label: 'Ghi chép của tôi' },
                      { id: 'company', label: 'Tài liệu công ty' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTypeFilter(item.id);
                        setOpenMenu(null);
                      }}
                      className={`flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[var(--ui-hover)] cursor-pointer ${
                        typeFilter === item.id ? 'font-semibold text-[var(--ui-text)]' : 'text-[var(--ui-text-secondary)]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {typeFilter === item.id && <span className="text-[10px]">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Thư mục */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'folder' ? null : 'folder')}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  folderFilter !== 'all'
                    ? 'border-[var(--ui-primary)] bg-[var(--ui-hover)] text-[var(--ui-text)]'
                    : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-secondary)] hover:bg-[var(--ui-hover)]'
                }`}
              >
                <span className="max-w-[140px] truncate">
                  {folderFilter === 'all'
                    ? 'Thư mục'
                    : folderFilter === 'unclassified'
                      ? 'Chưa phân loại'
                      : folders.find((f) => f.id === folderFilter)?.name || 'Thư mục'}
                </span>
                <ChevronDown className="h-3 w-3 text-[var(--ui-tertiary)]" />
              </button>
              {openMenu === 'folder' && (
                <div className="absolute left-0 top-full mt-1.5 z-40 w-56 max-h-64 overflow-y-auto rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] py-1 shadow-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setFolderFilter('all');
                      setOpenMenu(null);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[var(--ui-hover)] cursor-pointer ${
                      folderFilter === 'all' ? 'font-semibold text-[var(--ui-text)]' : 'text-[var(--ui-text-secondary)]'
                    }`}
                  >
                    <span>Tất cả thư mục</span>
                    {folderFilter === 'all' && <span className="text-[10px]">✓</span>}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFolderFilter('unclassified');
                      setOpenMenu(null);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[var(--ui-hover)] cursor-pointer ${
                      folderFilter === 'unclassified'
                        ? 'font-semibold text-[var(--ui-text)]'
                        : 'text-[var(--ui-text-secondary)]'
                    }`}
                  >
                    <span>Chưa phân loại</span>
                    {folderFilter === 'unclassified' && <span className="text-[10px]">✓</span>}
                  </button>
                  {folderOptions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setFolderFilter(item.id);
                        setOpenMenu(null);
                      }}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left hover:bg-[var(--ui-hover)] cursor-pointer ${
                        folderFilter === item.id
                          ? 'font-semibold text-[var(--ui-text)]'
                          : 'text-[var(--ui-text-secondary)]'
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      {folderFilter === item.id && <span className="text-[10px] shrink-0">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Người tạo */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'author' ? null : 'author')}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  authorFilter !== 'all'
                    ? 'border-[var(--ui-primary)] bg-[var(--ui-hover)] text-[var(--ui-text)]'
                    : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-secondary)] hover:bg-[var(--ui-hover)]'
                }`}
              >
                <span>
                  {authorFilter === 'all' ? 'Người tạo' : authorFilter === 'me' ? 'Tôi' : authorFilter}
                </span>
                <ChevronDown className="h-3 w-3 text-[var(--ui-tertiary)]" />
              </button>
              {openMenu === 'author' && (
                <div className="absolute left-0 top-full mt-1.5 z-40 w-48 max-h-60 overflow-y-auto rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] py-1 shadow-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthorFilter('all');
                      setOpenMenu(null);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[var(--ui-hover)] cursor-pointer ${
                      authorFilter === 'all' ? 'font-semibold text-[var(--ui-text)]' : 'text-[var(--ui-text-secondary)]'
                    }`}
                  >
                    <span>Tất cả</span>
                    {authorFilter === 'all' && <span className="text-[10px]">✓</span>}
                  </button>
                  {authorOptions.hasMe && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthorFilter('me');
                        setOpenMenu(null);
                      }}
                      className={`flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[var(--ui-hover)] cursor-pointer ${
                        authorFilter === 'me' ? 'font-semibold text-[var(--ui-text)]' : 'text-[var(--ui-text-secondary)]'
                      }`}
                    >
                      <span>Tôi</span>
                      {authorFilter === 'me' && <span className="text-[10px]">✓</span>}
                    </button>
                  )}
                  {authorOptions.others.map((authorName) => (
                    <button
                      key={authorName}
                      type="button"
                      onClick={() => {
                        setAuthorFilter(authorName);
                        setOpenMenu(null);
                      }}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left hover:bg-[var(--ui-hover)] cursor-pointer ${
                        authorFilter === authorName
                          ? 'font-semibold text-[var(--ui-text)]'
                          : 'text-[var(--ui-text-secondary)]'
                      }`}
                    >
                      <span className="truncate">{authorName}</span>
                      {authorFilter === authorName && <span className="text-[10px] shrink-0">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Sort & View Mode Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'sort' ? null : 'sort')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] hover:bg-[var(--ui-hover)] transition-colors cursor-pointer"
              >
                <ArrowUpDown className="h-3.5 w-3.5 text-[var(--ui-tertiary)]" />
                <span>
                  {sortBy === 'updated_desc'
                    ? 'Mới cập nhật'
                    : sortBy === 'updated_asc'
                      ? 'Cũ nhất'
                      : 'Tên (A → Z)'}
                </span>
                <ChevronDown className="h-3 w-3 text-[var(--ui-tertiary)]" />
              </button>
              {openMenu === 'sort' && (
                <div className="absolute right-0 top-full mt-1.5 z-40 w-44 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] py-1 shadow-xl">
                  {(
                    [
                      { id: 'updated_desc', label: 'Mới cập nhật' },
                      { id: 'updated_asc', label: 'Cũ nhất' },
                      { id: 'title_asc', label: 'Tên (A → Z)' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSortBy(item.id);
                        setOpenMenu(null);
                      }}
                      className={`flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[var(--ui-hover)] cursor-pointer ${
                        sortBy === item.id ? 'font-semibold text-[var(--ui-text)]' : 'text-[var(--ui-text-secondary)]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {sortBy === item.id && <span className="text-[10px]">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="inline-flex items-center rounded-full border border-[var(--ui-border)] bg-[var(--ui-subtle)]/50 p-0.5">
              <button
                type="button"
                aria-label="Dạng danh sách"
                aria-pressed={viewMode === 'list'}
                onClick={() => setViewMode('list')}
                className={`rounded-full p-1.5 transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[var(--ui-surface)] text-[var(--ui-text)] shadow-2xs'
                    : 'text-[var(--ui-tertiary)] hover:text-[var(--ui-text)]'
                }`}
              >
                <ListIcon className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Dạng lưới"
                aria-pressed={viewMode === 'grid'}
                onClick={() => setViewMode('grid')}
                className={`rounded-full p-1.5 transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[var(--ui-surface)] text-[var(--ui-text)] shadow-2xs'
                    : 'text-[var(--ui-tertiary)] hover:text-[var(--ui-text)]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Main Table / Grid */}
        {filteredDocs.length === 0 ? (
          <div className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-6 py-12 text-center text-xs text-[var(--ui-muted)]">
            {emptyMessage}
          </div>
        ) : viewMode === 'list' ? (
          <div className="overflow-x-auto border-y border-[var(--ui-border)]">
            <table className="w-full border-collapse text-left text-xs min-w-[700px]">
              <thead>
                <tr className="border-b border-[var(--ui-border)] text-[var(--ui-tertiary)] font-medium">
                  <th className="py-2.5 pr-3 pl-2 font-medium">Tên tài liệu</th>
                  <th className="py-2.5 px-3 font-medium w-40">Loại</th>
                  <th className="py-2.5 px-3 font-medium w-52">Vị trí</th>
                  <th className="py-2.5 px-3 font-medium w-40">Người tạo</th>
                  <th className="py-2.5 px-3 font-medium w-40">Cập nhật</th>
                  <th className="py-2.5 px-2 w-10 text-center">···</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ui-border)]/60">
                {filteredDocs.map((doc) => (
                  <tr
                    key={doc.id}
                    data-doc-list-row={doc.id}
                    className="group hover:bg-[var(--ui-hover)]/50 transition-colors"
                  >
                    <td className="py-2.5 pr-3 pl-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {doc.space === 'personal' ? (
                          <button
                            type="button"
                            aria-label={doc.isFavorite ? 'Bỏ yêu thích' : 'Yêu thích'}
                            onClick={() => actions.onToggleFavorite(doc.id)}
                            className="shrink-0 text-[var(--ui-tertiary)] hover:text-amber-500 cursor-pointer"
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${
                                doc.isFavorite ? 'fill-amber-400 text-amber-400' : ''
                              }`}
                            />
                          </button>
                        ) : (
                          <span className="w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--ui-muted)]" />
                        <button
                          type="button"
                          onClick={() => actions.onOpenDocument(doc.id)}
                          className="min-w-0 flex-1 truncate text-left font-medium text-[var(--ui-text)] hover:underline cursor-pointer"
                        >
                          {doc.title || 'Không có tiêu đề'}
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      {doc.space === 'personal' ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 whitespace-nowrap">
                          <Lock className="h-3 w-3" />
                          <span>Ghi chép của tôi</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-700 whitespace-nowrap">
                          <Building2 className="h-3 w-3" />
                          <span>Tài liệu công ty</span>
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-[var(--ui-text-secondary)] truncate max-w-[220px]">
                      {resolveLocation(doc)}
                    </td>
                    <td className="py-2.5 px-3 text-[var(--ui-text-secondary)] truncate">
                      {isMe(doc.author) ? 'Tôi' : doc.author.name}
                    </td>
                    <td className="py-2.5 px-3 text-[var(--ui-tertiary)] tabular-nums whitespace-nowrap">
                      {formatDateTime(doc.updatedAt)}
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <button
                        type="button"
                        aria-label={`Tùy chọn tài liệu ${doc.title || 'Không có tiêu đề'}`}
                        onClick={(e) => openDocumentRowMenu(e, doc.id)}
                        className="rounded-md p-1 text-[var(--ui-tertiary)] hover:bg-[var(--ui-hover)] hover:text-[var(--ui-text)] cursor-pointer"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDocs.map((doc) => (
              <div
                key={doc.id}
                data-doc-list-card={doc.id}
                onClick={() => actions.onOpenDocument(doc.id)}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 hover:border-[var(--ui-primary)] transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="h-4 w-4 shrink-0 text-[var(--ui-muted)]" />
                    <span className="truncate text-sm font-semibold text-[var(--ui-text)]">
                      {doc.title || 'Không có tiêu đề'}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label={`Tùy chọn tài liệu ${doc.title || 'Không có tiêu đề'}`}
                    onClick={(e) => openDocumentRowMenu(e, doc.id)}
                    className="rounded-md p-1 text-[var(--ui-tertiary)] hover:bg-[var(--ui-hover)] cursor-pointer"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  {doc.space === 'personal' ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
                      <Lock className="h-3 w-3" />
                      <span>Ghi chép của tôi</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-100 px-2 py-0.5 font-medium text-gray-700">
                      <Building2 className="h-3 w-3" />
                      <span>Tài liệu công ty</span>
                    </span>
                  )}
                  <span className="text-[var(--ui-tertiary)] tabular-nums">
                    {formatDateTime(doc.updatedAt)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--ui-muted)]">
                  <span className="truncate">{resolveLocation(doc)}</span>
                  <span className="shrink-0">{isMe(doc.author) ? 'Tôi' : doc.author.name}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bottom Summary Line matching screenshots */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--ui-tertiary)]">
          <span data-doc-list-count>{filteredDocs.length} tài liệu</span>
          <span>Chỉ hiển thị nội dung bạn có quyền truy cập.</span>
        </div>
      </div>

      <DocumentActionMenu
        isOpen={!!activeMenuDoc}
        isFavorite={activeMenuDoc?.isFavorite}
        triggerRef={docMenuTriggerRef}
        position={docMenuState || undefined}
        onClose={() => {
          docMenuTriggerRef.current = null;
          setDocMenuState(null);
        }}
        onToggleFavorite={
          activeMenuDoc?.space === 'personal'
            ? () => actions.onToggleFavorite(activeMenuDoc.id)
            : undefined
        }
        onDuplicate={
          actions.onDuplicateDocument
            ? () => {
                if (activeMenuDoc) actions.onDuplicateDocument?.(activeMenuDoc.id);
              }
            : undefined
        }
        onRename={() => {
          if (activeMenuDoc) setRenameDocId(activeMenuDoc.id);
        }}
        onShare={() => {
          if (activeMenuDoc) setShareDocId(activeMenuDoc.id);
        }}
        onMove={() => {
          if (activeMenuDoc) actions.onMoveDocumentRequest?.(activeMenuDoc);
        }}
        onDelete={() => {
          if (activeMenuDoc) actions.onSoftDeleteDocument(activeMenuDoc.id);
        }}
      />
      {renameDoc && (
        <RenameDialog
          kind="document"
          initialName={renameDoc.title || ''}
          onClose={() => setRenameDocId(null)}
          onSave={(name) => actions.onRenameDocument?.(renameDoc.id, name)}
        />
      )}
      {shareDoc && <DocumentLinkShare document={shareDoc} onClose={() => setShareDocId(null)} />}
    </div>
  );
};
