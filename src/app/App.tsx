import { memoryStorage } from '@/services/storage/memoryStorage';
import { MIND_MAP_TEMPLATES } from '@/mocks/mindMapTemplates';
import { EXCEL_TEMPLATES } from '@/mocks/excelTemplates';
import React, { useState, useEffect } from 'react';
import { OnboardingTour } from '@/features/onboarding/OnboardingTour';
import { UnsavedChangesDialog } from '@/features/documents/components/UnsavedChangesDialog';
import { initializeDocumentHistory } from '@/features/history/utils/historyStore';
import { findNoteTemplateById } from '@/features/templates/utils/templateStore';
import { getSaveSettings } from '@/features/settings/utils/saveSettingsStore';
import {
  Document,
  Block,
  Folder,
  MindMapNode,
  QuickNote,
  SpaceType,
  UserRole,
  ViewState,
} from '@/types';
import {
  getStoredDocuments,
  getStoredFolders,
  saveStoredFolders,
  saveStoredDocuments,
  upsertDocument,
  softDeleteDocument,
  restoreDocumentFromTrash,
  permanentDeleteDocument,
  emptyTrashPermanently,
  moveDocumentToFolderOrSpace,
  moveFolderToParentOrSpace,
  toggleDocumentFavorite,
  upsertFolder,
  deleteFolderAndReassign,
} from '@/services/storage/storage';
import { TEMPLATES, CURRENT_USER } from '@/mocks/mockData';
import { Sidebar } from '@/layouts/sidebar/Sidebar';
import { Sidebar2 } from '@/layouts/sidebar/Sidebar2';
import { layoutConfig, SIDEBAR_DEFAULT_WIDTH, SIDEBAR2_DEFAULT_WIDTH } from './config/layoutConfig';
import { Header } from '@/layouts/header/Header';
import { ToastContainer, ToastMessage } from '@/components/ui/Toast';
import { FolderModal } from '@/features/folders/components/FolderModal';
import { DeleteFolderDialog } from '@/features/folders/components/DeleteFolderDialog';
import { getFolderPath } from '@/features/folders/utils/folders';
import { MoveModal } from '@/features/documents/components/MoveModal';
import { MoveFolderModal } from '@/features/folders/components/MoveFolderModal';
import { NewChatModal } from '@/features/chat/components/NewChatModal';
import { SpotlightSearchModal } from '@/features/search/components/SpotlightSearchModal';
import { ImportDocumentModal } from '@/features/import/components/ImportDocumentModal';
import { QuickNoteModal } from '@/features/quick-notes/components/QuickNoteModal';
import { DocumentTabBar } from '@/features/documents/components/DocumentTabBar';
import { getQuickNoteDisplayTitle } from '@/features/quick-notes/utils/quickNotes';
import { useOnboardingTour } from '@/features/onboarding/useOnboardingTour';
import { AppPages } from './AppPages';
import { useAppRouter } from './router/useAppRouter';
import { useTheme } from './providers/theme/useTheme';

export default function App() {
  const [useSidebar2, setUseSidebar2] = useState(() => {
    const saved = memoryStorage.getItem('misa_sidebar_variant');
    return saved ? saved === '2' : layoutConfig.useSidebar2;
  });
  const ActiveSidebar = useSidebar2 ? Sidebar2 : Sidebar;
  const [documents, setDocuments] = useState<Document[]>(getStoredDocuments);
  const [folders, setFolders] = useState<Folder[]>(getStoredFolders);
  const { view: viewState, navigate: rawNavigate } = useAppRouter();
  const { theme, setTheme } = useTheme();
  const tour = useOnboardingTour();
  const tourActive = tour.phase !== null;
  const [currentRole, setCurrentRole] = useState<UserRole>('owner');
  const [activeSpace, setActiveSpace] = useState<SpaceType>(() => {
    if (viewState.type === 'company' || viewState.type === 'shared' || viewState.type === 'meeting_notes') return 'company';
    if (viewState.type === 'space_root') return viewState.space;
    if (viewState.type === 'folder') return folders.find(f => f.id === viewState.folderId)?.space ?? 'personal';
    if (viewState.type === 'document') return documents.find(d => d.id === viewState.documentId)?.space ?? 'personal';
    return 'personal';
  });
  useEffect(() => {
    if (viewState.type === 'space_root') setActiveSpace(viewState.space);
    else if (viewState.type === 'unclassified' && viewState.space) setActiveSpace(viewState.space);
    else if (viewState.type === 'folder') {
      const space = folders.find(f => f.id === viewState.folderId)?.space;
      if (space) setActiveSpace(space);
    } else if (viewState.type === 'document') {
      const space = documents.find(d => d.id === viewState.documentId)?.space;
      if (space) setActiveSpace(space);
    }
  }, [viewState, folders, documents]);
  const [isDocumentFullscreen, setIsDocumentFullscreen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    try {
      const saved = memoryStorage.getItem('misa_sidebar_width');
      if (saved) {
        const parsed = Number(saved);
        if (!isNaN(parsed) && parsed >= 200 && parsed <= 520) {
          if (parsed === 260) return SIDEBAR2_DEFAULT_WIDTH;
          return parsed;
        }
      }
    } catch (e) {}
    return useSidebar2 ? SIDEBAR2_DEFAULT_WIDTH : SIDEBAR_DEFAULT_WIDTH;
  });

  // Modals
  const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);
  const [folderModalState, setFolderModalState] = useState<{
    isOpen: boolean;
    folderToEdit?: Folder | null;
    parentFolder?: Folder | null;
    defaultSpace?: SpaceType;
  }>({ isOpen: false });
  const [folderToDelete, setFolderToDelete] = useState<Folder | null>(null);
  const [newFolderId, setNewFolderId] = useState<string | null>(null);
  const [newDocumentId, setNewDocumentId] = useState<string | null>(null);
  const [initialEditDocId, setInitialEditDocId] = useState<string | null>(null);
  const [dirtyDocumentIds, setDirtyDocumentIds] = useState<string[]>([]);
  const [pendingLeaveAction, setPendingLeaveAction] = useState<
    | { kind: 'navigate'; view: ViewState }
    | { kind: 'close_tab'; docId: string }
    | null
  >(null);
  const manualSaveRef = React.useRef<{ save: () => boolean; discard: () => void } | null>(null);

  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [quickNoteOpen, setQuickNoteOpen] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [moveModalDoc, setMoveModalDoc] = useState<Document | null>(null);
  const [moveModalFolder, setMoveModalFolder] = useState<Folder | null>(null);
  const quickNoteOpenRef = React.useRef(quickNoteOpen);
  quickNoteOpenRef.current = quickNoteOpen;

  // Toast feedback
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Global Ctrl+K / Cmd+K and Ctrl+/ / Cmd+/ listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (tourActive || e.defaultPrevented) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsDocumentFullscreen(false);
        setIsSpotlightOpen((prev) => !prev);
      } else if ((e.ctrlKey || e.metaKey) && (e.key === '/' || e.code === 'Slash')) {
        if (!quickNoteOpenRef.current) {
          e.preventDefault();
          setQuickNoteOpen(true);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [tourActive]);

  const handleSaveQuickNoteToWorkspace = (note: QuickNote) => {
    const now = new Date().toISOString();
    const newDoc: Document = {
      id: `doc_${crypto.randomUUID()}`,
      title: getQuickNoteDisplayTitle(note),
      icon: note.icon || '📝',
      space: 'personal',
      folderId: null,
      type: 'note',
      tags: ['Ghi chú nhanh'],
      permission: 'owner',
      isPrivate: true,
      author: {
        id: CURRENT_USER.id,
        name: CURRENT_USER.name,
        avatar: CURRENT_USER.avatar,
        email: CURRENT_USER.email,
        department: CURRENT_USER.department,
      },
      isFavorite: false,
      isTrash: false,
      createdAt: now,
      updatedAt: now,
      blocks: structuredClone(note.blocks),
    };
    setDocuments(upsertDocument(newDoc));
    addToast('Đã lưu ghi chú nhanh vào Ghi chép của tôi');
  };

  // Handlers for Document CRUD
  const handleUpdateDocument = (updatedDoc: Document) => {
    const latest = getStoredDocuments().find(doc => doc.id === updatedDoc.id);
    if (!latest || latest.isTrash) return;
    const newDocs = upsertDocument({
      ...updatedDoc, space: latest.space, folderId: latest.folderId, isFavorite: latest.isFavorite,
      isPrivate: updatedDoc.space === latest.space ? updatedDoc.isPrivate : latest.isPrivate,
    });
    setDocuments(newDocs);
  };

  const handleSoftDeleteDocument = (docId: string) => {
    const newDocs = softDeleteDocument(docId);
    setDocuments(newDocs);
    addToast('Đã chuyển tài liệu vào thùng rác', 'info');

    if (viewState.type === 'document' && viewState.documentId === docId) {
      const remainingDocs = newDocs.filter((d) => !d.isTrash);
      if (remainingDocs.length > 0) {
        rawNavigate({ type: 'document', documentId: remainingDocs[0].id });
      } else {
        rawNavigate({ type: 'library' });
      }
    }
  };

  const handleRestoreDocument = (docId: string) => {
    const newDocs = restoreDocumentFromTrash(docId);
    setDocuments(newDocs);
    addToast('Đã khôi phục tài liệu thành công');
  };

  const handlePermanentDelete = (docId: string) => {
    const newDocs = permanentDeleteDocument(docId);
    setDocuments(newDocs);
    addToast('Đã xóa vĩnh viễn tài liệu', 'info');
  };

  const handleEmptyTrash = () => {
    const newDocs = emptyTrashPermanently();
    setDocuments(newDocs);
    addToast('Đã dọn sạch thùng rác', 'info');
  };

  const handleMoveDocument = (
    docId: string,
    targetFolderId: string | null,
    targetSpace: SpaceType
  ) => {
    const storedDoc = getStoredDocuments().find(doc => doc.id === docId && !doc.isTrash);
    const target = targetFolderId ? getStoredFolders().find(folder => folder.id === targetFolderId && folder.space === targetSpace) : undefined;
    if (!storedDoc || (targetFolderId && !target)) return false;
    if (storedDoc.space === targetSpace && storedDoc.folderId === targetFolderId) return false;
    const newDocs = moveDocumentToFolderOrSpace(docId, targetFolderId, targetSpace);
    if (!getStoredDocuments().some(doc => doc.id === docId && doc.folderId === targetFolderId && doc.space === targetSpace)) return false;
    setDocuments(newDocs);
    return true;
  };

  const handleMoveFolder = (
    folderId: string,
    targetParentId: string | null,
    targetSpace: SpaceType
  ) => {
    try {
      const result = moveFolderToParentOrSpace(folderId, targetParentId, targetSpace);
      if (!result.folders.some(folder => folder.id === folderId && folder.space === targetSpace &&
        (folder.parentId ?? null) === targetParentId)) return false;
      setFolders(result.folders);
      setDocuments(result.docs);
      return true;
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Không thể di chuyển thư mục', 'error');
      return false;
    }
  };

  const handleToggleFavorite = (docId: string) => {
    if (documents.find(doc => doc.id === docId)?.space !== 'personal') return;
    const newDocs = toggleDocumentFavorite(docId);
    setDocuments(newDocs);
    const target = newDocs.find((d) => d.id === docId);
    if (target?.isFavorite) {
      addToast('Đã thêm vào danh sách yêu thích');
    } else {
      addToast('Đã bỏ khỏi danh sách yêu thích', 'info');
    }
  };

  const cloneDocument = (source: Document, folderId = source.folderId, title = `Bản sao của ${source.title}`): Document => {
    const copy = structuredClone(source);
    copy.id = `doc_${crypto.randomUUID()}`;
    copy.title = title;
    copy.folderId = folderId;
    copy.createdAt = copy.updatedAt = new Date().toISOString();
    copy.isFavorite = false;
    copy.blocks.forEach(block => {
      block.id = `blk_${crypto.randomUUID()}`;
      block.properties?.listItems?.forEach(item => { item.id = `item_${crypto.randomUUID()}`; });
    });
    return copy;
  };

  const handleDuplicateDocument = (docId: string) => {
    const source = documents.find(doc => doc.id === docId && !doc.isTrash);
    if (!source) return;
    const copy = cloneDocument(source);
    setDocuments(upsertDocument(copy));
    addToast(`Đã nhân bản "${copy.title}"`);
  };

  const handleDuplicateFolder = (folderId: string) => {
    const source = folders.find(folder => folder.id === folderId);
    if (!source) return;
    const ids = new Map<string, string>([[source.id, `fld_${crypto.randomUUID()}`]]);
    const originals = [source];
    for (let i = 0; i < originals.length; i++) {
      for (const child of folders.filter(folder => folder.parentId === originals[i].id && !ids.has(folder.id))) {
        ids.set(child.id, `fld_${crypto.randomUUID()}`);
        originals.push(child);
      }
    }
    let name = `Bản sao của ${source.name}`;
    let suffix = 2;
    while (folders.some(folder => folder.space === source.space && (folder.parentId || null) === (source.parentId || null) && folder.name === name)) {
      name = `Bản sao của ${source.name} (${suffix++})`;
    }
    const now = new Date().toISOString();
    const copies = originals.map(folder => ({ ...structuredClone(folder), id: ids.get(folder.id)!,
      parentId: folder.id === source.id ? source.parentId : ids.get(folder.parentId!)!,
      name: folder.id === source.id ? name : folder.name, createdAt: now, updatedAt: now }));
    const copiedDocuments = documents.filter(doc => !doc.isTrash && doc.folderId && ids.has(doc.folderId))
      .map(doc => cloneDocument(doc, ids.get(doc.folderId!)!, doc.title));
    const nextFolders = [...folders, ...copies];
    const nextDocuments = [...documents, ...copiedDocuments];
    saveStoredFolders(nextFolders);
    saveStoredDocuments(nextDocuments);
    setFolders(nextFolders);
    setDocuments(nextDocuments);
    addToast(`Đã nhân bản "${name}"`);
  };

  const handleRenameDocument = (docId: string, newTitle: string) => {
    if (!newTitle.trim()) return;
    const target = documents.find((d) => d.id === docId);
    if (!target) return;
    const updatedDoc = { ...target, title: newTitle.trim(), updatedAt: new Date().toISOString() };
    const newDocs = upsertDocument(updatedDoc);
    setDocuments(newDocs);
    addToast(`Đã đổi tên thành "${newTitle.trim()}"`);
  };

  // Create new document from template
  const handleCreateFromTemplate = (templateId: string, spaceOverride?: SpaceType, folderId?: string) => {
    const excel = EXCEL_TEMPLATES.find(template => template.id === templateId);
    const tpl = excel ?? findNoteTemplateById(templateId) ?? MIND_MAP_TEMPLATES.find(t => t.id === templateId);
    if (!tpl) { addToast('Không tìm thấy mẫu tài liệu', 'error'); return; }
    const targetSpace: SpaceType = spaceOverride ?? tpl.space;
    const targetFolderId = spaceOverride || excel
      ? folders.find(folder => folder.id === folderId && folder.space === targetSpace)?.id ?? null
      : targetSpace === 'personal' && folders.some(folder => folder.id === 'fld_work' && folder.space === 'personal')
        ? 'fld_work'
        : null;
    const newDocId = `doc_${crypto.randomUUID()}`;
    const newDoc: Document = {
      id: newDocId,
      title: tpl.title === 'Ghi chú cá nhân' ? 'Ghi chú không có tiêu đề' : tpl.title,
      icon: excel ? '📊' : '📄',
      space: targetSpace,
      folderId: targetFolderId,
      type: tpl.type,
      tags: [...tpl.tags],
      permission: 'owner',
      isPrivate: targetSpace === 'personal',
      author: {
        id: CURRENT_USER.id,
        name: CURRENT_USER.name,
        avatar: CURRENT_USER.avatar,
        email: CURRENT_USER.email,
        department: CURRENT_USER.department,
      },
      isFavorite: false,
      isTrash: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      blocks: tpl.createBlocks().map(block => ({ ...block, id: `blk_${crypto.randomUUID()}` })),
    };

    const newDocs = upsertDocument(newDoc);
    if (!getStoredDocuments().some(doc => doc.id === newDocId)) {
      addToast('Không lưu được tài liệu. Bộ nhớ trình duyệt có thể đã đầy.', 'error'); return;
    }
    initializeDocumentHistory(newDoc);
    setDocuments(newDocs);
    if (newDoc.space === 'company') {
      const saveSettings = getSaveSettings();
      if (saveSettings.companySaveMode === 'manual') {
        setInitialEditDocId(newDocId);
      }
    }
    rawNavigate({ type: 'document', documentId: newDocId });
    setCurrentRole('owner');
    addToast(`Đã tạo "${newDoc.title}"`);
  };

  const handleImportDocument = (title: string, blocks: Block[], space: SpaceType, folderId: string | null) => {
    const now = new Date().toISOString();
    const imported: Document = {
      id: `doc_${crypto.randomUUID()}`, title, blocks, space, folderId,
      type: 'note', tags: ['Đã nhập'], permission: 'owner', isPrivate: space === 'personal',
      author: { ...CURRENT_USER }, isFavorite: false, isTrash: false, createdAt: now, updatedAt: now,
    };
    const saved = upsertDocument(imported);
    if (!getStoredDocuments().some(doc => doc.id === imported.id)) throw new Error('Không lưu được tài liệu.');
    setDocuments(saved);
    setCurrentRole('owner');
    if (imported.space === 'company') {
      const saveSettings = getSaveSettings();
      if (saveSettings.companySaveMode === 'manual') {
        setInitialEditDocId(imported.id);
      }
    }
    rawNavigate({ type: 'document', documentId: imported.id });
    setShowImportModal(false);
    addToast(`Đã nhập "${title}"`);
  };

  // Create blank document
  const handleCreateDocument = (space: SpaceType, folderId?: string | null) => {
    const newDocId = `doc_${crypto.randomUUID()}`;
    const newDoc: Document = {
      id: newDocId,
      title: 'Ghi chú mới',
      icon: '📄',
      space,
      folderId: folderId || null,
      type: 'note',
      tags: [space === 'personal' ? 'Cá nhân' : 'Công ty'],
      permission: 'owner',
      isPrivate: space === 'personal',
      author: {
        id: CURRENT_USER.id,
        name: CURRENT_USER.name,
        avatar: CURRENT_USER.avatar,
        email: CURRENT_USER.email,
        department: CURRENT_USER.department,
      },
      isFavorite: false,
      isTrash: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      blocks: [
        {
          id: `blk_${Date.now()}`,
          type: 'paragraph',
          content: '',
        },
      ],
    };

    const newDocs = upsertDocument(newDoc);
    initializeDocumentHistory(newDoc);
    setDocuments(newDocs);
    setNewDocumentId(newDocId);
    if (space === 'company') {
      const saveSettings = getSaveSettings();
      if (saveSettings.companySaveMode === 'manual') {
        setInitialEditDocId(newDocId);
      }
    }
    rawNavigate({ type: 'document', documentId: newDocId });
    addToast('Đã tạo ghi chú mới');
  };

  const createQuickSpecialDocument = (kind: 'excel' | 'mind_map', space: SpaceType, folderId?: string | null) => {
    const newDocId = `doc_${crypto.randomUUID()}`;
    const targetFolderId = folderId
      ? folders.find(folder => folder.id === folderId && folder.space === space)?.id ?? null
      : null;
    const now = new Date().toISOString();
    const blocks: Block[] = kind === 'excel'
      ? [{
          id: `blk_${crypto.randomUUID()}`,
          type: 'spreadsheet',
          content: '',
          properties: {
            spreadsheet: {
              headers: Array.from({ length: 6 }, () => ''),
              rows: Array.from({ length: 8 }, () => Array.from({ length: 6 }, () => '')),
            },
            spreadsheetName: 'Bảng 1',
            spreadsheetTabs: [],
          },
        }]
      : [{
          id: `blk_${crypto.randomUUID()}`,
          type: 'mind_map',
          content: '',
          properties: {
            mindMap: {
              id: 'root',
              label: '',
              placeholder: 'Chủ đề chính',
              children: [
                { id: 'branch-1', label: '', placeholder: 'Nhánh 1', children: [] },
                { id: 'branch-2', label: '', placeholder: 'Nhánh 2', children: [] },
                { id: 'branch-3', label: '', placeholder: 'Nhánh 3', children: [] },
              ],
            } satisfies MindMapNode,
          },
        }];

    const newDoc: Document = {
      id: newDocId,
      title: kind === 'excel' ? 'Bảng tính mới' : 'Sơ đồ tư duy mới',
      icon: kind === 'excel' ? '📊' : '📄',
      space,
      folderId: targetFolderId,
      type: kind === 'excel' ? 'plan' : 'meeting',
      tags: [kind === 'excel' ? 'Excel' : 'Sơ đồ tư duy'],
      permission: 'owner',
      isPrivate: space === 'personal',
      author: {
        id: CURRENT_USER.id,
        name: CURRENT_USER.name,
        avatar: CURRENT_USER.avatar,
        email: CURRENT_USER.email,
        department: CURRENT_USER.department,
      },
      isFavorite: false,
      isTrash: false,
      createdAt: now,
      updatedAt: now,
      blocks,
    };

    const newDocs = upsertDocument(newDoc);
    if (!getStoredDocuments().some(doc => doc.id === newDocId)) {
      addToast('Không lưu được tài liệu. Bộ nhớ trình duyệt có thể đã đầy.', 'error');
      return;
    }
    initializeDocumentHistory(newDoc);
    setDocuments(newDocs);
    if (space === 'company') {
      const saveSettings = getSaveSettings();
      if (saveSettings.companySaveMode === 'manual') {
        setInitialEditDocId(newDocId);
      }
    }
    rawNavigate({ type: 'document', documentId: newDocId });
    setCurrentRole('owner');
    addToast(`Đã tạo "${newDoc.title}"`);
  };

  // Quick Action: Tạo danh sách công việc
  const handleCreateTaskList = () => {
    const newDocId = `doc_${Date.now()}`;
    const newDoc: Document = {
      id: newDocId,
      title: 'Danh sách công việc',
      icon: '📄',
      space: 'personal',
      folderId: folders.some(folder => folder.id === 'fld_work' && folder.space === 'personal') ? 'fld_work' : null,
      type: 'plan',
      tags: ['Công việc', 'Checklist'],
      permission: 'owner',
      isPrivate: true,
      author: {
        id: CURRENT_USER.id,
        name: CURRENT_USER.name,
        avatar: CURRENT_USER.avatar,
        email: CURRENT_USER.email,
        department: CURRENT_USER.department,
      },
      isFavorite: false,
      isTrash: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      blocks: [
        {
          id: `blk_tl_01`,
          type: 'paragraph',
          content: 'Danh sách các nhiệm vụ trọng tâm cần hoàn thành trong tuần.',
        },
        {
          id: `blk_tl_02`,
          type: 'h2',
          content: 'Đầu việc ưu tiên',
        },
        {
          id: `blk_tl_03`,
          type: 'checklist',
          content: 'Nhiệm vụ 1: Hoàn tất tài liệu đặc tả',
          properties: { checked: false },
        },
        {
          id: `blk_tl_04`,
          type: 'checklist',
          content: 'Nhiệm vụ 2: Trao đổi kỹ thuật với đối tác',
          properties: { checked: false },
        },
      ],
    };

    const newDocs = upsertDocument(newDoc);
    initializeDocumentHistory(newDoc);
    setDocuments(newDocs);
    navigate({ type: 'document', documentId: newDocId });
    addToast('Đã tạo danh sách công việc');
  };

  // Folder CRUD
  const createNamedFolder = (space: SpaceType, parentId: string | null, name: string): Folder => {
    const title = name.trim();
    if (!title) throw new Error('Nhập tên thư mục.');
    const siblings = getStoredFolders().filter(folder => folder.space === space && (folder.parentId || null) === parentId);
    if (siblings.some(folder => folder.name.localeCompare(title, 'vi', { sensitivity: 'accent' }) === 0)) {
      throw new Error('Tên thư mục đã tồn tại ở vị trí này.');
    }
    const now = new Date().toISOString();
    const folder: Folder = { id: `fld_${crypto.randomUUID()}`, name: title, parentId, space, icon: '📁', createdAt: now, updatedAt: now };
    handleSaveFolder(folder);
    return folder;
  };

  const handleCreateFolder = (space: SpaceType, parentId?: string | null) => {
    const storedFolders = getStoredFolders();
    const parentFolder = parentId ? storedFolders.find(folder => folder.id === parentId) : null;
    if (parentId && (!parentFolder || parentFolder.space !== space)) { addToast('Không tìm thấy thư mục cha phù hợp.', 'error'); return; }
    const siblings = storedFolders.filter(folder => folder.space === space && (folder.parentId || null) === (parentId || null));
    let name = 'Thư mục mới';
    let suffix = 2;
    while (siblings.some(folder => folder.name.localeCompare(name, 'vi', { sensitivity: 'accent' }) === 0)) name = `Thư mục mới ${suffix++}`;
    try {
      const folder = createNamedFolder(space, parentId || null, name);
      setSidebarCollapsed(false);
      setNewFolderId(folder.id);
    } catch (error) { addToast(error instanceof Error ? error.message : 'Không tạo được thư mục.', 'error'); }
  };

  useEffect(() => {
    const createWithShortcut = (event: KeyboardEvent) => {
      if (tourActive || moveModalDoc || !event.ctrlKey || !event.altKey || event.metaKey || event.getModifierState('AltGraph') || event.isComposing || event.repeat || event.shiftKey || !['n', 'f'].includes(event.key.toLowerCase())) return;
      event.preventDefault();
      event.stopPropagation();
      const currentFolder = viewState.type === 'folder' ? folders.find(folder => folder.id === viewState.folderId) : undefined;
      const currentDocument = viewState.type === 'document' ? documents.find(doc => doc.id === viewState.documentId && !doc.isTrash) : undefined;
      const space = currentFolder?.space || currentDocument?.space ||
        (viewState.type === 'space_root' || viewState.type === 'unclassified' ? viewState.space : undefined) ||
        (viewState.type === 'company' ? 'company' : 'personal');
      const parentId = currentFolder?.id || currentDocument?.folderId || null;
      if (event.key.toLowerCase() === 'f') handleCreateFolder(space, parentId);
      else handleCreateDocument(space, parentId);
    };
    window.addEventListener('keydown', createWithShortcut, true);
    return () => window.removeEventListener('keydown', createWithShortcut, true);
  }, [viewState, folders, documents, moveModalDoc, handleCreateDocument, handleCreateFolder, tourActive]);

  const handleOpenEditFolder = (folder: Folder) => {
    setFolderModalState({ isOpen: true, defaultSpace: folder.space, folderToEdit: folder });
  };

  const handleSaveFolder = (folder: Folder) => {
    const newFolders = upsertFolder(folder);
    if (!getStoredFolders().some(saved => saved.id === folder.id && saved.name === folder.name && saved.space === folder.space && saved.icon === folder.icon && (saved.parentId || null) === (folder.parentId || null))) {
      throw new Error('Không lưu được thư mục. Bộ nhớ trình duyệt có thể đã đầy.');
    }
    setFolders(newFolders);
  };

  const handleDeleteFolder = (folderId: string) => {
    const folder = folders.find(folder => folder.id === folderId);
    if (folder) setFolderToDelete(folder);
  };

  const handleConfirmDeleteFolder = () => {
    if (!folderToDelete) return;
    const result = deleteFolderAndReassign(folderToDelete.id);
    setFolders(result.folders);
    setDocuments(result.docs);
    if (viewState.type === 'folder' && viewState.folderId === folderToDelete.id) {
      const parent = result.folders.find(folder => folder.id === folderToDelete.parentId);
      navigate(parent ? { type: 'folder', folderId: parent.id } : { type: folderToDelete.space === 'personal' ? 'private' : 'company' });
    }
    setFolderToDelete(null);
    addToast('Đã xóa thư mục và chuyển nội dung lên cấp cha.');
  };

  const OPEN_TABS_KEY = 'misa_open_document_tabs';
  const [openTabIds, setOpenTabIds] = useState<string[]>(() => {
    try {
      const saved = memoryStorage.getItem(OPEN_TABS_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });

  // Active document
  const activeDocument =
    viewState.type === 'document'
      ? documents.find((d) => d.id === viewState.documentId && !d.isTrash)
      : null;
  const activeDocId = activeDocument?.id ?? null;

  useEffect(() => {
    setOpenTabIds((prev) => {
      const validPrev = prev.filter((id) => documents.some((doc) => doc.id === id && !doc.isTrash));
      const next = activeDocId && !validPrev.includes(activeDocId) ? [...validPrev, activeDocId] : validPrev;
      const unchanged = next.length === prev.length && next.every((id, index) => id === prev[index]);
      if (unchanged) return prev;
      memoryStorage.setItem(OPEN_TABS_KEY, JSON.stringify(next));
      return next;
    });
  }, [activeDocId, documents]);

  const openTabs = React.useMemo(() => {
    const validDocs = openTabIds
      .map((id) => documents.find((doc) => doc.id === id && !doc.isTrash))
      .filter((doc): doc is Document => Boolean(doc));
    if (activeDocument && !validDocs.some((doc) => doc.id === activeDocument.id)) {
      return [...validDocs, activeDocument];
    }
    return validDocs;
  }, [openTabIds, documents, activeDocument]);

  const handleDirtyChange = React.useCallback((docId: string, dirty: boolean) => {
    setDirtyDocumentIds((prev) => {
      const exists = prev.includes(docId);
      if (dirty && !exists) return [...prev, docId];
      if (!dirty && exists) return prev.filter((id) => id !== docId);
      return prev;
    });
  }, []);

  const navigate = (nextView: ViewState) => {
    if (
      viewState.type === 'document' &&
      nextView.type === 'document' &&
      nextView.documentId === viewState.documentId
    ) {
      return;
    }
    if (activeDocId && dirtyDocumentIds.includes(activeDocId)) {
      setPendingLeaveAction({ kind: 'navigate', view: nextView });
      return;
    }
    rawNavigate(nextView);
  };

  const handleSelectTab = (documentId: string) => {
    navigate({ type: 'document', documentId });
  };

  const executeCloseTab = (documentId: string) => {
    const currentIds = openTabs.map((doc) => doc.id);
    const closedIndex = currentIds.indexOf(documentId);
    const remainingIds = currentIds.filter((id) => id !== documentId);
    memoryStorage.setItem(OPEN_TABS_KEY, JSON.stringify(remainingIds));
    setOpenTabIds(remainingIds);

    if (viewState.type === 'document' && viewState.documentId === documentId) {
      if (remainingIds.length > 0) {
        const nextId = remainingIds[Math.min(Math.max(closedIndex, 0), remainingIds.length - 1)];
        rawNavigate({ type: 'document', documentId: nextId });
        return;
      }
      const closedDoc = documents.find((doc) => doc.id === documentId);
      if (closedDoc?.folderId && folders.some((folder) => folder.id === closedDoc.folderId)) {
        rawNavigate({ type: 'folder', folderId: closedDoc.folderId });
      } else {
        rawNavigate({ type: 'space_root', space: closedDoc?.space ?? 'personal' });
      }
    }
  };

  const handleCloseTab = (documentId: string) => {
    if (documentId === activeDocId && dirtyDocumentIds.includes(documentId)) {
      setPendingLeaveAction({ kind: 'close_tab', docId: documentId });
      return;
    }
    executeCloseTab(documentId);
  };

  useEffect(() => {
    setIsDocumentFullscreen(false);
  }, [activeDocId]);

  const searchFolder = folders.find(folder => folder.id === (viewState.type === 'folder' ? viewState.folderId : activeDocument?.folderId));
  const searchScope = searchFolder ? { space: searchFolder.space, folderId: searchFolder.id }
    : viewState.type === 'space_root' ? { space: viewState.space }
    : viewState.type === 'search' ? viewState.scope
    : activeDocument ? { space: activeDocument.space } : undefined;

  const tourTarget = tour.step?.target;
  const tourNeedsSidebar = tourTarget && tourTarget !== 'search';
  const isFullscreen = Boolean(activeDocument && isDocumentFullscreen && !tourActive);

  return (
    <div data-onboarding-current-target={tourTarget}
      className="flex flex-col h-screen w-screen overflow-hidden print:h-auto print:overflow-visible bg-[var(--ui-surface)] text-[var(--ui-text)] select-none font-sans">
      {/* Full-width Top Header (Navbar) matching MISA AMIS GHI CHÉP */}
      <div hidden={isFullscreen} className={isFullscreen ? 'hidden' : 'contents'}>
        <Header
          theme={theme}
          onThemeChange={setTheme}
          sidebarVariant={useSidebar2 ? 2 : 1}
          onSidebarVariantChange={variant => {
            memoryStorage.setItem('misa_sidebar_variant', String(variant));
            setUseSidebar2(variant === 2);
            setSidebarWidth(variant === 2 ? SIDEBAR2_DEFAULT_WIDTH : SIDEBAR_DEFAULT_WIDTH);
          }}
          search={<SpotlightSearchModal
            isOpen={isSpotlightOpen}
            onOpen={() => setIsSpotlightOpen(true)}
            onClose={() => setIsSpotlightOpen(false)}
            documents={documents}
            folders={folders}
            currentScope={searchScope}
            onNavigate={navigate}
          />}
          onOpenChat={() => setChatModalOpen(true)}
          onOpenTour={tour.open}
          onOpenSettings={() => navigate({ type: 'settings' })}
          isSettingsActive={viewState.type === 'settings'}
          onNavigateHome={() => navigate({ type: 'space_root', space: 'personal' })}
        />
      </div>

      {/* Main Workspace below header */}
      <div className="flex-1 flex overflow-hidden print:overflow-visible relative">
        {/* Sidebar matching screenshot */}
        <div hidden={isFullscreen} className={isFullscreen ? 'hidden' : 'contents'}>
          <ActiveSidebar
            documents={documents}
            folders={folders}
            viewState={viewState}
            currentRole={currentRole}
            collapsed={!tourNeedsSidebar && sidebarCollapsed}
            showTourFolderTree={tourTarget === 'folder-tree'}
            onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
            sidebarWidth={sidebarWidth}
            onWidthChange={setSidebarWidth}
            onNavigate={navigate}
            onCreateDocument={handleCreateDocument}
            onCreateFolder={handleCreateFolder}
            newFolderId={newFolderId}
            onFinishNewFolder={() => setNewFolderId(null)}
            onRenameNewFolder={(folder, name) => { handleSaveFolder({ ...folder, name }); setNewFolderId(null); }}
            onEditFolder={handleOpenEditFolder}
            onDeleteFolder={handleDeleteFolder}
            onDuplicateFolder={handleDuplicateFolder}
            onRoleChange={setCurrentRole}
            onOpenSpotlight={() => setIsSpotlightOpen(true)}
            onOpenOneAI={() => addToast('Tính năng Hỏi AI (One AI) sắp ra mắt', 'info')}
            onCreateMeetingNote={() => handleCreateFromTemplate('tpl_meeting_minutes', activeSpace)}
            onOpenTemplates={() => navigate({ type: 'templates' })}
            onUseTemplate={handleCreateFromTemplate}
            onCreateExcel={(space, folderId) => createQuickSpecialDocument('excel', space, folderId)}
            onCreateMindMap={(space, folderId) => createQuickSpecialDocument('mind_map', space, folderId)}
            onSpaceChange={setActiveSpace}
            onOpenChat={() => setChatModalOpen(true)}
            onCreateTaskList={handleCreateTaskList}
            onImportDoc={() => setShowImportModal(true)}
            onToggleFavorite={handleToggleFavorite}
            onSoftDeleteDocument={handleSoftDeleteDocument}
            onDuplicateDocument={handleDuplicateDocument}
            onRenameDocument={handleRenameDocument}
            onMoveDocumentRequest={(doc) => setMoveModalDoc(doc)}
            onMoveDocument={handleMoveDocument}
            onMoveFolder={handleMoveFolder}
            onToast={addToast}
            onOpenQuickNote={() => setQuickNoteOpen(open => !open)}
          />
        </div>

      {/* Main View Port */}
      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden print:h-auto print:overflow-visible bg-[var(--ui-surface)]">
        {!isFullscreen && viewState.type !== 'template_editor' && openTabs.length > 0 && (
          <DocumentTabBar
            tabs={openTabs}
            activeDocumentId={activeDocId ?? ''}
            dirtyDocumentIds={dirtyDocumentIds}
            onSelectTab={handleSelectTab}
            onCloseTab={handleCloseTab}
          />
        )}
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden print:h-auto print:overflow-visible bg-[var(--ui-surface)]">
          <AppPages view={viewState} activeSpace={activeSpace} onSpaceChange={setActiveSpace} documents={documents} folders={folders}
          onNavigate={navigate} onUseTemplate={handleCreateFromTemplate}
          actions={{
            onOpenDocument: documentId => navigate({ type: 'document', documentId }),
            onToggleFavorite: handleToggleFavorite,
            onSoftDeleteDocument: handleSoftDeleteDocument,
            onCreateDocument: handleCreateDocument,
            onOpenTemplates: (space?: SpaceType) => { if (space) setActiveSpace(space); navigate({ type: 'templates' }); },
            onNavigatePage: type => navigate({ type }),
            onImportDoc: () => setShowImportModal(true),
            onCreateFolder: handleCreateFolder,
            onEditFolder: handleOpenEditFolder,
            onMoveFolderRequest: (folder) => setMoveModalFolder(folder),
            onDeleteFolder: handleDeleteFolder,
            onDuplicateFolder: handleDuplicateFolder,
            onRecordAudioNote: () => addToast('Tính năng ghi âm thành ghi chú OneAI đang được kết nối'),
            onDuplicateDocument: handleDuplicateDocument,
            onRenameDocument: handleRenameDocument,
            onMoveDocumentRequest: setMoveModalDoc,
            onMoveDocument: handleMoveDocument,
            onMoveFolder: handleMoveFolder,
            onToast: addToast,
          }}
          editor={{ folders, onUpdateDocument: handleUpdateDocument, onNavigate: navigate,
            onSoftDeleteDocument: handleSoftDeleteDocument, onToggleFavorite: handleToggleFavorite,
            onMoveDocumentRequest: setMoveModalDoc, onToast: addToast,
            openTabs,
            dirtyDocumentIds,
            onSelectTab: handleSelectTab,
            onCloseTab: handleCloseTab,
            startInEditMode: viewState.type === 'document' && initialEditDocId === viewState.documentId,
            onStartInEditModeHandled: () => setInitialEditDocId(null),
            onDirtyChange: handleDirtyChange,
            manualSaveRef,
            autoFocusTitle: viewState.type === 'document' && newDocumentId === viewState.documentId,
            onAutoFocusTitleHandled: () => setNewDocumentId(null),
            isFullscreen,
            onFullscreenChange: setIsDocumentFullscreen }}
          trash={{ onRestore: handleRestoreDocument, onPermanentDelete: handlePermanentDelete, onEmptyTrash: handleEmptyTrash }}
        />
        </main>
      </div>
      </div>

      {/* Global Modals */}
      {showImportModal && <ImportDocumentModal folders={folders} onClose={() => setShowImportModal(false)} onImport={handleImportDocument} />}
      <FolderModal
        parentFolder={folderModalState.parentFolder}
        isOpen={folderModalState.isOpen}
        folderToEdit={folderModalState.folderToEdit}
        defaultSpace={folderModalState.defaultSpace}
        onClose={() => setFolderModalState({ isOpen: false })}
        onSaveFolder={handleSaveFolder}
        onToast={addToast}
      />
      {folderToDelete && <DeleteFolderDialog folder={folderToDelete}
        destination={getFolderPath(folderToDelete.parentId, folders) || (folderToDelete.space === 'personal' ? 'Ghi chép của tôi / Thư mục gốc' : 'Tài liệu công ty / Thư mục gốc')}
        noteCount={documents.filter(doc => doc.folderId === folderToDelete.id).length}
        childCount={folders.filter(folder => folder.parentId === folderToDelete.id).length}
        onClose={() => setFolderToDelete(null)} onConfirm={handleConfirmDeleteFolder} />}

      <NewChatModal
        isOpen={chatModalOpen}
        onClose={() => setChatModalOpen(false)}
        documentTitle={activeDocument?.title}
        folders={folders}
        onToast={addToast}
        onSaveAsDocument={(title, folderId, space, chatLines, isFavorite = false) => {
          const newDocId = `doc_${Date.now()}`;
          const newDoc: Document = {
            id: newDocId,
            title,
            icon: '💬',
            space,
            folderId,
            type: 'note',
            tags: ['Đoạn chat', 'Thảo luận'],
            permission: 'owner',
            isPrivate: space === 'personal',
            author: {
              id: CURRENT_USER.id,
              name: CURRENT_USER.name,
              avatar: CURRENT_USER.avatar,
              email: CURRENT_USER.email,
              department: CURRENT_USER.department,
            },
            isFavorite: !!isFavorite,
            isTrash: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            blocks: [
              {
                id: `blk_c_${Date.now()}_callout`,
                type: 'callout',
                content: `Biên bản đoạn chat thảo luận được lưu trữ vào ${
                  space === 'personal' ? 'Ghi chép của tôi' : 'Tài liệu công ty'
                }.`,
                properties: { calloutType: 'info' },
              },
              ...chatLines.map((line, idx) => ({
                id: `blk_c_${Date.now()}_${idx}`,
                type: 'paragraph' as const,
                content: line,
              })),
            ],
          };
          const newDocs = upsertDocument(newDoc);
          setDocuments(newDocs);
          navigate({ type: 'document', documentId: newDocId });
          setChatModalOpen(false);
          if (isFavorite) {
            addToast('Đã lưu đoạn chat và thêm vào mục Yêu thích');
          }
        }}
      />

      {moveModalDoc && (
        <MoveModal
          key={moveModalDoc.id}
          document={moveModalDoc}
          documents={documents}
          folders={folders}
          onClose={() => setMoveModalDoc(null)}
          onCreateFolder={createNamedFolder}
          onMove={(docId, folderId, space) => {
            if (!handleMoveDocument(docId, folderId, space)) return false;
            const folderName = folders.find(folder => folder.id === folderId)?.name;
            const destination = folderName ?? (space === 'company' ? 'Tài liệu công ty' : 'Ghi chép của tôi');
            addToast(`Đã di chuyển tài liệu vào “${destination}”.`);
            return true;
          }}
        />
      )}

      {moveModalFolder && (
        <MoveFolderModal
          folder={moveModalFolder}
          folders={folders}
          isOpen={!!moveModalFolder}
          onClose={() => setMoveModalFolder(null)}
          onMove={handleMoveFolder}
          onToast={addToast}
        />
      )}

      {/* Quick Note two-level popup (Editor & Recent Notes) */}
      <QuickNoteModal
        isOpen={quickNoteOpen}
        onClose={() => setQuickNoteOpen(false)}
        onToast={addToast}
        onSaveToWorkspace={handleSaveQuickNoteToWorkspace}
      />

      {/* Unsaved Changes Confirmation Dialog for Company Workspace */}
      <UnsavedChangesDialog
        isOpen={!!pendingLeaveAction}
        documentTitle={activeDocument?.title || 'Không có tiêu đề'}
        mode="leave"
        onSaveAndContinue={() => {
          const saved = manualSaveRef.current?.save() ?? true;
          if (!saved || !pendingLeaveAction) return;
          const action = pendingLeaveAction;
          setPendingLeaveAction(null);
          if (action.kind === 'close_tab') executeCloseTab(action.docId);
          else rawNavigate(action.view);
        }}
        onDiscard={() => {
          manualSaveRef.current?.discard();
          if (!pendingLeaveAction) return;
          const action = pendingLeaveAction;
          setPendingLeaveAction(null);
          if (action.kind === 'close_tab') executeCloseTab(action.docId);
          else rawNavigate(action.view);
        }}
        onStay={() => setPendingLeaveAction(null)}
      />

      {/* Notification Toast Container */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
      {tour.phase !== null && <OnboardingTour phase={tour.phase} onStart={tour.start} onDefer={tour.defer}
        onSkip={tour.skip} onBack={tour.back} onNext={tour.next} onClose={tour.close} />}
    </div>
  );
}
