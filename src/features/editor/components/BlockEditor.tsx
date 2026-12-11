import { TemplateSuggestions } from '@/features/templates/components/TemplateSuggestions';
import { SaveAsTemplateModal } from '@/features/templates/components/SaveAsTemplateModal';
import { findNoteTemplateById, useNoteTemplates } from '@/features/templates/utils/templateStore';
import { useSaveSettings } from '@/features/settings/utils/saveSettingsStore';
import {
  createDocumentTask,
  deleteDocumentTask,
  DocumentTask,
  remapDocumentTaskAnchors,
  updateDocumentTask,
  useDocumentTasks,
} from '@/features/tasks/utils/documentTasksStore';
import { DocumentTaskDraft, DocumentTaskModal } from '@/features/tasks/components/DocumentTaskModal';
import { TaskHighlights, type TaskHighlight } from '@/features/tasks/components/taskHighlights';
import { DocumentTasksTab } from '@/features/tasks/components/DocumentTasksTab';
import {
  DocumentAttachmentsTab,
  extractDocumentAttachments,
} from '@/features/documents/components/DocumentAttachmentsTab';
import { formatDateTime } from '@/utils/dateTime';
import { commandForShortcut } from '../constants/slashCommands';
import { recordSlashCommand } from '../utils/slashHistory';
import { EmptyBlockRow } from './EmptyBlockRow';
import { navigateEditorArrow } from '../utils/editorArrowNavigation';
import { RenameDialog } from '@/components/common/RenameDialog';
import { employeeName } from '@/features/sharing/components/EmployeePicker';
import { GroupInvitationDialog, GroupMentionFlow, MentionDialog } from './MentionBlock';
import { inlineMentionTextTypes, insertMentionInBlocks, personMentionEntries, type MentionEntry, type MentionTarget, type MentionRange } from '../utils/inlineMentions';
import { getEmployeeGroups, getShareSettings, grantGroupAccess } from '@/features/sharing/utils/documentSharing';
import React, { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import {
  UserPlus,
  MoreHorizontal,
  FolderOpen,
  Download,
  Sparkles,
  Clock,
  Lock,
  Globe,
  Printer,
  X,
  Plus,
  Maximize2,
  ArrowLeft,
  ChevronRight,
  Pencil,
  Save,
  Check,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Block, BlockProperties, BlockType, Document, EmployeeGroup, Folder, GroupAccess, ViewState } from '@/types';
import { BlockItem } from './BlockItem';
import { MindMapBlock } from './MindMapBlock';
import { SpreadsheetWorkspace, spreadsheetTabs } from './SpreadsheetWorkspace';
import { downloadSpreadsheet } from '@/features/export/utils/exportSpreadsheet';
import { SlashMenu } from './SlashMenu';
import { EditTextDialog } from './EditTextDialog';
import { ShareModal } from '@/features/sharing/components/ShareModal';
import { DocumentActionMenu } from '@/features/documents/components/DocumentActionMenu';
import { UnsavedChangesDialog } from '@/features/documents/components/UnsavedChangesDialog';
import { documentUrl } from '@/app/router/routes';
import { getFolderAncestors } from '@/features/folders/utils/folders';
import {
  BlockFocusTarget,
  computeBlocksAfterDelete,
  computeBlocksAfterExitListItem,
  computeBlocksAfterMergeWithPrevious,
  focusBlockAtOffset,
} from '../utils/blockBackspace';
import { blocksToPlainText, copyBlocksToClipboard, extractBlocksFromClipboardData, mergePastedBlocks, replaceSelectedBlocks } from '../utils/blockClipboard';
import { clearNativeTextSelection, useMultiBlockSelection } from '../hooks/multiBlockSelection';
import { DocumentRolePill } from '@/features/permissions/components/DocumentRolePill';
import { CommentsPanel } from '@/features/comments/components/CommentsPanel';
import { CommentHighlights } from '@/features/comments/components/commentHighlights';
import type { CommentHighlight } from '@/features/comments/components/commentHighlights';
import { useDocumentComments } from '@/features/comments/hooks/useDocumentComments';
import { commentBlockFields, commentRangeText, mapCommentAnchor } from '@/features/comments/utils/commentAnchors';
import { canWriteComments } from '@/features/comments/types/comments';
import type { CommentRange, CommentThread } from '@/features/comments/types/comments';
import { VersionHistoryPanel } from '@/features/history/components/VersionHistoryPanel';
import { VersionHistoryViewer } from '@/features/history/components/VersionHistoryViewer';
import type { DocumentVersion } from '@/features/history/types/history';
import {
  currentHistoryAuthor,
  formatHistoryDateTime,
  getDocumentVersions,
  recordDocumentVersion,
} from '@/features/history/utils/historyStore';

interface BlockEditorProps {
  document: Document;
  folders: Folder[];
  onUpdateDocument: (doc: Document) => void;
  onSoftDeleteDocument: (docId: string) => void;
  onToggleFavorite: (docId: string) => void;
  onMoveDocumentRequest: (doc: Document) => void;
  onToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
  onNavigate?: (view: ViewState) => void;
  openTabs?: Document[];
  dirtyDocumentIds?: string[];
  onSelectTab?: (docId: string) => void;
  onCloseTab?: (docId: string) => void;
  startInEditMode?: boolean;
  onStartInEditModeHandled?: () => void;
  onDirtyChange?: (docId: string, isDirty: boolean) => void;
  manualSaveRef?: React.MutableRefObject<{ save: () => boolean; discard: () => void } | null>;
  autoFocusTitle?: boolean;
  onAutoFocusTitleHandled?: () => void;
  isFullscreen?: boolean;
  onFullscreenChange?: (fullscreen: boolean) => void;
  templateMode?: {
    description?: string;
    onBackToTemplates: () => void;
  };
}

type PersonMention = NonNullable<BlockProperties['mention']>;

export const BlockEditor: React.FC<BlockEditorProps> = ({
  document,
  folders,
  onUpdateDocument,
  onSoftDeleteDocument,
  onToggleFavorite,
  onMoveDocumentRequest,
  onToast,
  onNavigate,
  openTabs,
  dirtyDocumentIds = [],
  onSelectTab,
  onCloseTab,
  startInEditMode = false,
  onStartInEditModeHandled,
  onDirtyChange,
  manualSaveRef,
  autoFocusTitle = false,
  onAutoFocusTitleHandled,
  isFullscreen: isFullscreenProp,
  onFullscreenChange,
  templateMode,
}) => {
  const [renameOpen, setRenameOpen] = useState(false);
  const [dismissedTemplates, setDismissedTemplates] = useState<string[]>([]);
  const [templateApplied, setTemplateApplied] = useState(false);
  const [internalFullscreen, setInternalFullscreen] = useState(false);
  const isFullscreen = isFullscreenProp ?? internalFullscreen;
  const [doc, setDoc] = useState<Document>(document);
  const [savedSnapshot, setSavedSnapshot] = useState<Document>(document);
  const saveSettings = useSaveSettings();
  const isTemplateMode = !!templateMode;
  const isManualSaveSpace = !isTemplateMode && doc.space === 'company' && saveSettings.companySaveMode === 'manual';
  const [isEditingCompanyDoc, setIsEditingCompanyDoc] = useState<boolean>(
    () =>
      !templateMode &&
      document.space === 'company' &&
      saveSettings.companySaveMode === 'manual' &&
      !['viewer', 'commenter'].includes(document.permission ?? 'owner') &&
      startInEditMode,
  );
  const [activeSectionTab, setActiveSectionTab] = useState<'content' | 'tasks' | 'attachments'>('content');
  const [taskModalState, setTaskModalState] = useState<{
    isOpen: boolean;
    draft?: DocumentTaskDraft;
    editingTask?: DocumentTask | null;
  }>({ isOpen: false });
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const startInEditModeHandledRef = useRef(onStartInEditModeHandled);
  startInEditModeHandledRef.current = onStartInEditModeHandled;
  const onDirtyChangeRef = useRef(onDirtyChange);
  onDirtyChangeRef.current = onDirtyChange;

  useLayoutEffect(() => {
    const input = titleInputRef.current;
    if (!input) return;
    const resize = () => { input.style.height = 'auto'; input.style.height = `${input.scrollHeight}px`; };
    resize();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : undefined;
    if (input.parentElement) observer?.observe(input.parentElement);
    window.addEventListener('resize', resize);
    return () => { observer?.disconnect(); window.removeEventListener('resize', resize); };
  }, [doc.title, isFullscreen]);

  // Modals state
  const [shareOpen, setShareOpen] = useState(false);
  const [saveTemplateOpen, setSaveTemplateOpen] = useState(false);
  const [groupMentionTarget, setGroupMentionTarget] = useState<MentionTarget | null>(null);
  const [personMentionTarget, setPersonMentionTarget] = useState<MentionTarget | null>(null);
  const [groupToInvite, setGroupToInvite] = useState<EmployeeGroup | null>(null);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  // Drag and drop block reordering state
  const [draggingBlockIndex, setDraggingBlockIndex] = useState<number | null>(null);
  const [dragOverBlockIndex, setDragOverBlockIndex] = useState<number | null>(null);

  // Slash Menu state
  const [slashState, setSlashState] = useState<{
    isOpen: boolean;
    blockId: string | null;
    query: string;
    mentionRange?: MentionRange;
    position?: { top: number; left: number; lineTop?: number };
  }>({
    isOpen: false,
    blockId: null,
    query: '',
  });

  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const pendingSaveRef = useRef<Document | null>(null);
  const saveCallbackRef = useRef(onUpdateDocument);
  saveCallbackRef.current = onUpdateDocument;
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const titleInputRef = useRef<HTMLTextAreaElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const autoFocusTitleHandledRef = useRef(onAutoFocusTitleHandled);
  autoFocusTitleHandledRef.current = onAutoFocusTitleHandled;
  const [extraBottomSpace, setExtraBottomSpace] = useState(0);

  useEffect(() => {
    if (!startInEditMode) return;
    if (
      document.space === 'company' &&
      saveSettings.companySaveMode === 'manual' &&
      !['viewer', 'commenter'].includes(document.permission ?? 'owner')
    ) {
      setIsEditingCompanyDoc(true);
    }
    startInEditModeHandledRef.current?.();
  }, [startInEditMode, document.id, document.space, document.permission, saveSettings.companySaveMode]);

  useEffect(() => {
    if (!isManualSaveSpace && isEditingCompanyDoc) {
      setIsEditingCompanyDoc(false);
    }
  }, [isManualSaveSpace, isEditingCompanyDoc]);

  useEffect(() => {
    setSavedSnapshot(document);
    if (!pendingSaveRef.current && (!isManualSaveSpace || !isEditingCompanyDoc)) {
      setDoc(document);
    }
  }, [document.id, document.folderId, document.space, document.title, document.updatedAt, isManualSaveSpace, isEditingCompanyDoc]);

  useEffect(() => {
    setExtraBottomSpace(0);
    setActiveSectionTab('content');
    if (scrollContainerRef.current) scrollContainerRef.current.scrollTop = 0;
    const docVersions = getDocumentVersions(document);
    setVersions(docVersions);
    setSelectedVersionId(docVersions[0]?.id ?? '');
    setHistoryOpen(false);
  }, [document.id]);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [versions, setVersions] = useState<DocumentVersion[]>(() => getDocumentVersions(document));
  const [selectedVersionId, setSelectedVersionId] = useState<string>(() => getDocumentVersions(document)[0]?.id ?? '');
  const [highlightChanges, setHighlightChanges] = useState(true);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [activeComment, setActiveComment] = useState<string>();
  const [commentDraft, setCommentDraft] = useState<{ anchor: CommentRange[]; quote: string; blocks: Block[] }>();
  const commentOrigin = useRef<HTMLElement | null>(null);
  const currentRole = doc.permission ?? 'owner';
  const canEditDocument = currentRole === 'owner' || currentRole === 'editor';
  const isReadOnly = !canEditDocument || (isManualSaveSpace && !isEditingCompanyDoc);
  const isDirty = React.useMemo(() => {
    if (!isManualSaveSpace || !isEditingCompanyDoc) return false;
    return (
      doc.title !== savedSnapshot.title ||
      JSON.stringify(doc.blocks) !== JSON.stringify(savedSnapshot.blocks)
    );
  }, [doc.title, doc.blocks, savedSnapshot.title, savedSnapshot.blocks, isManualSaveSpace, isEditingCompanyDoc]);
  const isDirtyRef = useRef(isDirty);
  isDirtyRef.current = isDirty;

  useEffect(() => {
    onDirtyChangeRef.current?.(doc.id, isDirty);
  }, [doc.id, isDirty]);

  useEffect(() => () => {
    onDirtyChangeRef.current?.(doc.id, false);
  }, [doc.id]);

  const comments = useDocumentComments(doc.id, doc.blocks, currentRole);
  const commentThreads = comments.threads;
  const canComment = canWriteComments(currentRole);
  const commentHighlights = React.useMemo(() => {
    const byBlock = new Map<string, CommentHighlight[]>();
    for (const thread of commentThreads) for (const range of thread.anchor) {
      if (range.detached) continue;
      const highlights = byBlock.get(range.blockId) ?? [];
      highlights.push({ ...range, threadId: thread.id, title: `${thread.author.name} · ${thread.content.slice(0, 140)}`,
        active: activeComment === thread.id, resolved: thread.status === 'RESOLVED' });
      byBlock.set(range.blockId, highlights);
    }
    return byBlock;
  }, [commentThreads, activeComment]);

  useEffect(() => {
    if (!autoFocusTitle || isReadOnly) return;
    const input = titleInputRef.current;
    if (!input) return;
    input.focus();
    input.select();
    autoFocusTitleHandledRef.current?.();
  }, [autoFocusTitle, isReadOnly, document.id]);

  const persistPersonalSave = useCallback((targetDoc: Document) => {
    try {
      saveCallbackRef.current(targetDoc);
      setSaveStatus('saved');
      if (!isTemplateMode) {
        const nextVersions = recordDocumentVersion(targetDoc, currentHistoryAuthor(), { coalesceMs: 1500 });
        setVersions(nextVersions);
      }
    } catch {
      pendingSaveRef.current = targetDoc;
      setSaveStatus('error');
    }
  }, [isTemplateMode]);

  const commitSaveNow = useCallback((updatedDoc: Document) => {
    if (isManualSaveSpace) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    pendingSaveRef.current = null;
    persistPersonalSave(updatedDoc);
  }, [isManualSaveSpace, persistPersonalSave]);

  const flushPendingSave = useCallback(() => {
    if (isManualSaveSpace) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    const pending = pendingSaveRef.current;
    pendingSaveRef.current = null;
    if (pending) {
      persistPersonalSave(pending);
    }
  }, [isManualSaveSpace, persistPersonalSave]);

  const retryPendingSave = useCallback(() => {
    const pending = pendingSaveRef.current ?? docRef.current;
    pendingSaveRef.current = null;
    persistPersonalSave(pending);
  }, [persistPersonalSave]);

  const commitImmediateMetadata = useCallback((patch: Partial<Document>) => {
    const updated = { ...docRef.current, ...patch, updatedAt: new Date().toISOString() };
    docRef.current = updated;
    setDoc(updated);
    setSavedSnapshot((prev) => ({ ...prev, ...patch, updatedAt: updated.updatedAt }));
    saveCallbackRef.current(updated);
    if (patch.title !== undefined) {
      const nextVersions = recordDocumentVersion(updated, currentHistoryAuthor());
      setVersions(nextVersions);
    }
  }, []);

  const handleEnterEditMode = useCallback(() => {
    if (!isManualSaveSpace || !canEditDocument) return;
    setSavedSnapshot(docRef.current);
    setCancelConfirmOpen(false);
    setIsEditingCompanyDoc(true);
  }, [isManualSaveSpace, canEditDocument]);

  const handleManualSave = useCallback(() => {
    if (!isManualSaveSpace || !canEditDocument) return false;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    pendingSaveRef.current = null;
    const nextDoc: Document = {
      ...docRef.current,
      updatedAt: new Date().toISOString(),
    };
    try {
      saveCallbackRef.current(nextDoc);
      docRef.current = nextDoc;
      setDoc(nextDoc);
      setSavedSnapshot(nextDoc);
      setIsEditingCompanyDoc(false);
      setCancelConfirmOpen(false);
      onDirtyChangeRef.current?.(nextDoc.id, false);
      const nextVersions = recordDocumentVersion(nextDoc, currentHistoryAuthor());
      setVersions(nextVersions);
      onToast('Đã lưu thay đổi tài liệu công ty');
      return true;
    } catch {
      onToast('Không thể lưu thay đổi. Vui lòng thử lại.', 'error');
      return false;
    }
  }, [isManualSaveSpace, canEditDocument, onToast]);

  const discardCompanyDraft = useCallback(() => {
    const restored = savedSnapshot;
    docRef.current = restored;
    setDoc(restored);
    setIsEditingCompanyDoc(false);
    setCancelConfirmOpen(false);
    onDirtyChangeRef.current?.(restored.id, false);
  }, [savedSnapshot]);

  const handleRequestCancelEdit = useCallback(() => {
    if (isDirtyRef.current) {
      setCancelConfirmOpen(true);
      return;
    }
    discardCompanyDraft();
  }, [discardCompanyDraft]);

  useEffect(() => {
    if (!manualSaveRef) return;
    manualSaveRef.current = isManualSaveSpace && isEditingCompanyDoc
      ? { save: handleManualSave, discard: discardCompanyDraft }
      : null;
    return () => {
      if (manualSaveRef) manualSaveRef.current = null;
    };
  }, [manualSaveRef, isManualSaveSpace, isEditingCompanyDoc, handleManualSave, discardCompanyDraft]);

  const openMoveDialog = () => {
    flushPendingSave();
    moreButtonRef.current?.focus();
    onMoveDocumentRequest(doc);
  };

  // Commit pending edits for auto-save workspace, or warn on unload for unsaved company drafts.
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (isManualSaveSpace) {
        if (isDirtyRef.current) {
          event.preventDefault();
          event.returnValue = '';
        }
        return;
      }
      flushPendingSave();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (!isManualSaveSpace) flushPendingSave();
    };
  }, [flushPendingSave, isManualSaveSpace]);

  useEffect(() => {
    const handleSaveShortcut = (event: KeyboardEvent) => {
      if (
        !(event.ctrlKey || event.metaKey) ||
        event.altKey ||
        event.shiftKey ||
        event.isComposing ||
        event.key.toLowerCase() !== 's'
      ) {
        return;
      }
      if (isManualSaveSpace) {
        if (!isEditingCompanyDoc) return;
        event.preventDefault();
        handleManualSave();
        return;
      }
      if (!canEditDocument) return;
      event.preventDefault();
      flushPendingSave();
    };
    window.addEventListener('keydown', handleSaveShortcut);
    return () => window.removeEventListener('keydown', handleSaveShortcut);
  }, [isManualSaveSpace, isEditingCompanyDoc, canEditDocument, handleManualSave, flushPendingSave]);

  // Debounced auto-save function (personal workspace only; company workspace saves manually)
  const triggerAutoSave = useCallback(
    (updatedDoc: Document) => {
      if (isManualSaveSpace) return;
      pendingSaveRef.current = updatedDoc;
      setSaveStatus('saving');
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);

      saveTimerRef.current = setTimeout(() => {
        pendingSaveRef.current = null;
        persistPersonalSave(updatedDoc);
      }, 350);
    },
    [isManualSaveSpace, persistPersonalSave]
  );

  const updateDocField = (field: keyof Document, value: any) => {
    const updated = { ...doc, [field]: value, updatedAt: new Date().toISOString() };
    setDoc(updated);
    triggerAutoSave(updated);
  };

  const currentFolder = folders.find((f) => f.id === doc.folderId);
  const folderAncestors = currentFolder ? getFolderAncestors(currentFolder.id, folders) : [];

  // Block management
  const handleUpdateBlock = (blockId: string, content: string, properties?: any) => {
    const updatedBlocks = doc.blocks.map((b) =>
      b.id === blockId ? { ...b, content, properties: properties || b.properties } : b
    );
    const updatedDoc = { ...doc, blocks: updatedBlocks, updatedAt: new Date().toISOString() };
    setDoc(updatedDoc);
    triggerAutoSave(updatedDoc);
  };

  const handleDuplicateBlock = (blockId: string) => {
    const index = doc.blocks.findIndex((b) => b.id === blockId);
    if (index === -1) return;
    const sourceBlock = doc.blocks[index];
    const newBlock: Block = {
      ...sourceBlock,
      id: `blk_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    };
    const updatedBlocks = [...doc.blocks];
    updatedBlocks.splice(index + 1, 0, newBlock);
    const updatedDoc = { ...doc, blocks: updatedBlocks, updatedAt: new Date().toISOString() };
    setDoc(updatedDoc);
    triggerAutoSave(updatedDoc);
    onToast('Đã nhân bản khối');
  };

  const handleMoveBlockUp = (blockId: string) => {
    const index = doc.blocks.findIndex((b) => b.id === blockId);
    if (index <= 0) return;
    const updatedBlocks = [...doc.blocks];
    const temp = updatedBlocks[index];
    updatedBlocks[index] = updatedBlocks[index - 1];
    updatedBlocks[index - 1] = temp;
    const updatedDoc = { ...doc, blocks: updatedBlocks, updatedAt: new Date().toISOString() };
    setDoc(updatedDoc);
    triggerAutoSave(updatedDoc);
  };

  const handleMoveBlockDown = (blockId: string) => {
    const index = doc.blocks.findIndex((b) => b.id === blockId);
    if (index === -1 || index >= doc.blocks.length - 1) return;
    const updatedBlocks = [...doc.blocks];
    const temp = updatedBlocks[index];
    updatedBlocks[index] = updatedBlocks[index + 1];
    updatedBlocks[index + 1] = temp;
    const updatedDoc = { ...doc, blocks: updatedBlocks, updatedAt: new Date().toISOString() };
    setDoc(updatedDoc);
    triggerAutoSave(updatedDoc);
  };

  const handleReorderBlock = (sourceIndex: number, targetIndex: number) => {
    setDraggingBlockIndex(null);
    setDragOverBlockIndex(null);
    if (
      sourceIndex === targetIndex ||
      sourceIndex < 0 ||
      targetIndex < 0 ||
      sourceIndex >= doc.blocks.length ||
      targetIndex >= doc.blocks.length
    ) {
      return;
    }
    const updatedBlocks = [...doc.blocks];
    const [movedBlock] = updatedBlocks.splice(sourceIndex, 1);
    updatedBlocks.splice(targetIndex, 0, movedBlock);
    const updatedDoc = { ...doc, blocks: updatedBlocks, updatedAt: new Date().toISOString() };
    setDoc(updatedDoc);
    triggerAutoSave(updatedDoc);
    onToast('Đã di chuyển vị trí đề mục');
  };

  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);
  const [focusCursorPosition, setFocusCursorPosition] = useState<'start' | 'end'>('start');
  const [menuBlockId, setMenuBlockId] = useState<string | null>(null);
  const docRef = useRef(doc);
  docRef.current = doc;
  const blocksContainerRef = useRef<HTMLDivElement>(null);
  const pendingBlockFocusRef = useRef<BlockFocusTarget | null>(null);

  useLayoutEffect(() => {
    const target = pendingBlockFocusRef.current;
    if (!target) return;
    pendingBlockFocusRef.current = null;
    focusBlockAtOffset(blocksContainerRef.current, target.blockId, target.offset, target.itemId);
  }, [doc.blocks]);

  const applyBlockFocusResult = (result: { blocks: Block[]; focus: BlockFocusTarget } | null) => {
    if (!result) return;
    const updatedDoc = { ...docRef.current, blocks: result.blocks, updatedAt: new Date().toISOString() };
    docRef.current = updatedDoc;
    pendingBlockFocusRef.current = result.focus;
    setDoc(updatedDoc);
    setFocusedBlockId(result.focus.blockId);
    triggerAutoSave(updatedDoc);
  };

  const handleDeleteBlock = (blockId: string) => {
    applyBlockFocusResult(computeBlocksAfterDelete(docRef.current.blocks, blockId));
  };

  const handleMergeWithPrevious = (blockId: string) => {
    applyBlockFocusResult(computeBlocksAfterMergeWithPrevious(docRef.current.blocks, blockId));
  };

  const handleExitListItem = (blockId: string, itemIndex: number) => {
    applyBlockFocusResult(
      computeBlocksAfterExitListItem(
        docRef.current.blocks,
        blockId,
        () => `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        itemIndex
      )
    );
  };

  const {
    selectedBlockIds,
    selectedBlockIdSet,
    clearSelection,
    deleteSelectedBlocks,
    handleContainerMouseDown,
    handleSurfaceMouseDownCapture,
    handleSurfaceClickCapture,
    selectionRectangle,
    handleContainerKeyDownCapture,
    handleContainerCopy,
    handleContainerCut,
  } = useMultiBlockSelection({
    blocks: doc.blocks,
    containerRef: blocksContainerRef,
    resetKey: doc.id,
    canEdit: !isReadOnly,
    isDisabled: slashState.isOpen,
    onToast,
    onFocusBlock: (blockId) => {
      setFocusCursorPosition('start');
      setFocusedBlockId(blockId);
    },
    onReplaceBlocks: (nextBlocks, focusBlockId, caretAtEnd) => {
      const updatedDoc = { ...docRef.current, blocks: nextBlocks, updatedAt: new Date().toISOString() };
      setDoc(updatedDoc);
      setFocusCursorPosition(caretAtEnd ? 'end' : 'start');
      setFocusedBlockId(focusBlockId);
      triggerAutoSave(updatedDoc);
    },
  });
  const handleAddBlockBelow = (index: number, openMenu = false) => {
    const newBlock: Block = {
      id: `blk_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      type: 'paragraph',
      content: '',
    };
    const updatedBlocks = [...doc.blocks];
    updatedBlocks.splice(index + 1, 0, newBlock);
    setFocusedBlockId(newBlock.id);
    if (openMenu) setMenuBlockId(newBlock.id);
    const updatedDoc = { ...doc, blocks: updatedBlocks, updatedAt: new Date().toISOString() };
    setDoc(updatedDoc);
    triggerAutoSave(updatedDoc);
  };

  const handleExitList = (index: number, openMenu = false) => {
    const next = doc.blocks[index + 1];
    if (next?.type === 'paragraph') {
      const element = Array.from(window.document.querySelectorAll<HTMLElement>('[data-block-id]'))
        .find(node => node.dataset.blockId === next.id);
      element?.querySelector<HTMLTextAreaElement>('textarea')?.focus();
      if (openMenu) setMenuBlockId(next.id);
    } else handleAddBlockBelow(index, openMenu);
  };

  const maybeExpandBottomSpace = useCallback((container: HTMLDivElement) => {
    if (container.scrollHeight <= container.clientHeight) return;
    const distanceToBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    if (distanceToBottom > 80) return;
    const maxExtra = Math.max(400, Math.round(container.clientHeight * 0.7));
    const step = Math.max(200, Math.round(container.clientHeight * 0.35));
    setExtraBottomSpace((prev) => (prev >= maxExtra ? prev : Math.min(maxExtra, prev + step)));
  }, []);

  const handleClickBottomWhitespace = () => {
    if (isReadOnly) return;
    const lastBlock = doc.blocks[doc.blocks.length - 1];
    if (lastBlock?.type === 'paragraph' && lastBlock.content === '') {
      setFocusedBlockId(lastBlock.id);
      const textarea = window.document.querySelector<HTMLTextAreaElement>(
        `[data-block-id="${lastBlock.id}"] textarea`
      );
      textarea?.focus();
      return;
    }
    handleAddBlockBelow(doc.blocks.length - 1);
  };

  // Slash trigger
  const handleTriggerSlash = (blockId: string, query: string, rect: DOMRect | null, mentionRange?: MentionRange) => {
    if (!rect) {
      setSlashState({ isOpen: false, blockId: null, query: '' });
      return;
    }
    setSlashState({
      isOpen: true,
      blockId,
      query,
      mentionRange,
      position: {
        top: rect.bottom + 6,
        left: rect.left,
        lineTop: rect.top,
      },
    });
  };

  const openGroupMention = (blockId: string, range?: MentionRange) => {
    const block = doc.blocks.find(item => item.id === blockId);
    if (!block) return;
    const end = block.content.length;
    const trigger = slashState.blockId === blockId && slashState.isOpen && !slashState.query.startsWith('@');
    setGroupMentionTarget({ blockId, range: range ?? (trigger ? { start: 0, end } : { start: end, end }) });
    setSlashState({ isOpen: false, blockId: null, query: '' });
  };

  const closeGroupMention = () => {
    if (groupMentionTarget) focusBlockAtOffset(blocksContainerRef.current, groupMentionTarget.blockId, groupMentionTarget.range.end, groupMentionTarget.range.itemId);
    setGroupMentionTarget(null);
  };

  const saveGroupAccess = (access: GroupAccess) => {
    grantGroupAccess(doc, access);
    onToast(access.permission === 'edit' ? 'Đã cấp quyền chỉnh sửa cho nhóm' : 'Đã cấp quyền truy cập cho nhóm', 'success');
  };

  const handleGroupMentionClick = (groupId: string) => {
    if (getShareSettings(doc).groups.some(access => access.group.id === groupId)) {
      setShareOpen(true);
      return;
    }
    const group = getEmployeeGroups().find(item => item.id === groupId);
    if (group) setGroupToInvite(group);
  };

  const insertInlineMentions = (target: MentionTarget, entries: MentionEntry[]) => {
    if (isReadOnly) return false;
    const result = insertMentionInBlocks(doc.blocks, target, entries);
    if (!result) return false;
    const updated = { ...doc, blocks: result.blocks, updatedAt: new Date().toISOString() };
    pendingBlockFocusRef.current = result.focus;
    setGroupMentionTarget(null);
    setPersonMentionTarget(null);
    setSlashState({ isOpen: false, blockId: null, query: '' });
    setDoc(updated);
    commitSaveNow(updated);
    return true;
  };

  const insertGroupMention = (target: MentionTarget, group: EmployeeGroup, access?: GroupAccess) => {
    if (insertInlineMentions(target, [{ name: group.name, data: { groupId: group.id } }]) && access) saveGroupAccess(access);
  };

  const insertPersonMention = (target: MentionTarget, mention: PersonMention) => {
    insertInlineMentions(target, personMentionEntries(mention));
  };

  const handleSlashColor = (color: string, isBackground: boolean) => {
    if (!slashState.blockId) return;
    const updated = { ...doc, updatedAt: new Date().toISOString(), blocks: doc.blocks.map(block =>
      block.id === slashState.blockId ? {
        ...block,
        content: block.content.replace(/^\/[^\n]*/, ''),
        properties: { ...block.properties, [isBackground ? 'backgroundColor' : 'textColor']: color || undefined },
      } : block) };
    setDoc(updated);
    triggerAutoSave(updated);
    setSlashState({ isOpen: false, blockId: null, query: '' });
  };

  const allNoteTemplates = useNoteTemplates();
  const visibleTemplates = allNoteTemplates.filter(template => !dismissedTemplates.includes(template.id));
  const showTemplatePills = !templateApplied && visibleTemplates.length > 0 && !isReadOnly && doc.blocks.every(block => block.type === 'paragraph' && !block.content.trim());
  const handleInsertTemplate = (templateId: string) => {
    if (!showTemplatePills) return;
    const targetId = doc.blocks[0]?.id;
    const template = findNoteTemplateById(templateId);
    const index = 0;
    if (!template) return;
    const inserted = template.createBlocks().map(original => {
      const block = structuredClone(original);
      block.id = `blk_${crypto.randomUUID()}`;
      if (block.properties?.listItems) block.properties.listItems = block.properties.listItems.map(item => ({ ...item, id: `list_${crypto.randomUUID()}` }));
      if (block.properties?.agenda) block.properties.agenda = block.properties.agenda.map(item => ({ ...item, id: `agenda_${crypto.randomUUID()}` }));
      if (block.properties?.actionItems) block.properties.actionItems = block.properties.actionItems.map(item => ({ ...item, id: `action_${crypto.randomUUID()}` }));
      return block;
    });
    const blankDocument = doc.blocks.every(block => block.id === targetId || (block.type === 'paragraph' && !block.content.trim()));
    const defaultTitle = ['', 'Ghi chú mới', 'Ghi chú không có tiêu đề', 'Không có tiêu đề'].includes(doc.title.trim());
    const updated = { ...doc,
      title: blankDocument && defaultTitle ? template.title : doc.title,
      type: blankDocument ? template.type : doc.type,
      tags: blankDocument ? [...new Set([...doc.tags, ...template.tags])] : doc.tags,
      blocks: [...doc.blocks.slice(0, index), ...inserted, ...doc.blocks.slice(index + 1)],
      updatedAt: new Date().toISOString(),
    };
    setDoc(updated);
    triggerAutoSave(updated);
    setFocusedBlockId(inserted.find(block => ['paragraph', 'h1', 'h2', 'h3', 'h4', 'bullet', 'numbered', 'checklist'].includes(block.type))?.id || inserted[0]?.id || null);
    setSlashState({ isOpen: false, blockId: null, query: '' });
    setTemplateApplied(true);
    onToast(`Đã chèn mẫu ${template.title}`, 'success');
  };

  const handleSelectSlashItem = (type: BlockType, extraProps?: BlockProperties, targetId = slashState.blockId, preserveText = false) => {
    if (!targetId) return;
    if (extraProps?.utilityKind === 'Nhắc đến một nhóm' && !extraProps.mention) {
      openGroupMention(targetId, slashState.blockId === targetId ? slashState.mentionRange : undefined);
      return;
    }
    const range = slashState.blockId === targetId ? slashState.mentionRange : undefined;
    const targetBlock = doc.blocks.find(block => block.id === targetId);
    if (extraProps?.utilityKind === 'Nhắc đến một người' && range && targetBlock &&
      (range.itemId || targetBlock.type !== 'paragraph' || range.start > 0 || range.end < targetBlock.content.length)) {
      const target = { blockId: targetId, range };
      if (extraProps.mention) insertPersonMention(target, extraProps.mention);
      else {
        setPersonMentionTarget(target);
        setSlashState({ isOpen: false, blockId: null, query: '' });
      }
      return;
    }
    let focusId = targetId;

    const updatedBlocks = doc.blocks.flatMap((b) => {
      if (b.id === targetId) {
        const textType = ['paragraph', 'h1', 'h2', 'h3', 'h4', 'bullet', 'numbered', 'checklist', 'callout'].includes(type);
        const sourceText = b.properties?.listItems?.map(item => item.content).join('\n') ?? b.content;
        const content = preserveText && textType ? sourceText : '';
        let props: BlockProperties = preserveText && textType ? { textColor: b.properties?.textColor, backgroundColor: b.properties?.backgroundColor, bold: b.properties?.bold, italic: b.properties?.italic, underline: b.properties?.underline, fontFamily: b.properties?.fontFamily, fontSize: b.properties?.fontSize, textAlign: b.properties?.textAlign, inlineLinks: b.properties?.inlineLinks, inlineGroupMentions: inlineMentionTextTypes.includes(type) ? b.properties?.inlineGroupMentions : undefined } : {};
        if (['bullet', 'numbered', 'checklist'].includes(type)) props = {
          ...props, listItems: preserveText && b.properties?.listItems?.length ? b.properties.listItems : [{ id: `list_${crypto.randomUUID()}`, content, checked: false, inlineLinks: props.inlineLinks,
            ...(preserveText && b.properties?.inlineGroupMentions ? { inlineGroupMentions: b.properties.inlineGroupMentions } : {}) }],
        };
        if (type === 'toggle') props = { open: true, caption: '' };
        if (type === 'callout') props = { ...props, calloutType: 'info', calloutIcon: '💡' };
        if (type === 'meeting_info') {
          props = {
            meetingTime: '09:00 - 10:30',
            meetingDate: formatDateTime(new Date()),
            meetingLocation: 'Phòng họp & Google Meet',
            meetingLink: 'https://meet.google.com/xyz',
          };
        }
        if (type === 'meeting_attendees') {
          props = {
            attendees: [
              { name: 'Việt Cường', role: 'Chủ trì', status: 'present' },
              { name: 'Trần Thị Thu Hà', role: 'Tham dự', status: 'present' },
            ],
          };
        }
        if (type === 'meeting_agenda') {
          props = {
            agenda: [
              { id: 'ag_1', title: 'Nội dung thảo luận 1', duration: '15 phút', speaker: 'Cả nhóm' },
            ],
          };
        }
        if (type === 'meeting_action_items') {
          props = {
            actionItems: [
              {
                id: 'act_1',
                task: 'Đầu việc cần làm',
                assignee: 'Việt Cường',
                dueDate: 'Hết tuần',
                completed: false,
                priority: 'medium',
              },
            ],
          };
        }
        if (type === 'table') {
          props = {
            tableData: {
              headers: ['Hạng mục', 'Mô tả', 'Tiến độ'],
              rows: [
                ['Việc 1', 'Nội dung chi tiết', 'Đang làm'],
                ['Việc 2', 'Nghiệm thu chất lượng', 'Chờ xử lý'],
              ],
            },
          };
        }
        if (type === 'code') {
          props = { language: 'typescript' };
        }


        const converted: Block = {
          ...b,
          type,
          content: extraProps?.mention ? `@${extraProps.mention.groupName || extraProps.mention.emails.map(employeeName).join(', ')}` : content,
          properties: { ...props, ...extraProps },
        };
        if (preserveText && !textType && sourceText.trim()) {
          focusId = `blk_${crypto.randomUUID()}`;
          return [b, { ...converted, id: focusId }];
        }
        return [converted];
      }
      return b;
    });

    const updatedDoc = { ...doc, blocks: updatedBlocks, updatedAt: new Date().toISOString() };
    pendingBlockFocusRef.current = { blockId: focusId, offset: Number.MAX_SAFE_INTEGER };
    setFocusedBlockId(focusId);
    setDoc(updatedDoc);
    triggerAutoSave(updatedDoc);
    setSlashState({ isOpen: false, blockId: null, query: '' });
  };

  // Text selection format dialog state
  const [editTextDialog, setEditTextDialog] = useState<{
    isOpen: boolean;
    position: {
      top: number;
      left: number;
      selectionTop?: number;
      selectionBottom?: number;
    };
    selectedText: string;
    blockId: string | null;
    isBlockSelection?: boolean;
    commentAnchor?: CommentRange[];
    blockType?: BlockType;
    fontSize?: number;
  }>({
    isOpen: false,
    position: { top: 0, left: 0 },
    selectedText: '',
    blockId: null,
  });

  const closeTextSelectionMenu = useCallback(() => {
    setEditTextDialog(previous => previous.isOpen ? { ...previous, isOpen: false } : previous);
  }, []);

  useEffect(() => {
    if (editTextDialog.isBlockSelection && !selectedBlockIds.length) closeTextSelectionMenu();
  }, [editTextDialog.isBlockSelection, selectedBlockIds.length, closeTextSelectionMenu]);

  function showBlockSelectionMenu(
    ids: string[],
    pointerPosition?: { top: number; left: number; selectionTop: number; selectionBottom: number },
  ) {
    const selected = new Set(ids);
    const blocks = docRef.current.blocks.filter(block => selected.has(block.id) && block.type !== 'mind_map' && block.type !== 'spreadsheet');
    const text = blocksToPlainText(blocks);
    if (!text.trim() || !blocksContainerRef.current) return;
    let position = pointerPosition;
    if (!position) {
      const elements = Array.from(blocksContainerRef.current.querySelectorAll<HTMLElement>('[data-block-id]'))
        .filter(element => element.dataset.blockId && selected.has(element.dataset.blockId));
      const first = elements[0]?.getBoundingClientRect();
      const last = elements.at(-1)?.getBoundingClientRect();
      if (!first || !last) return;
      const bottom = Math.min(last.bottom, window.innerHeight - 16);
      const top = first.top < 320 && window.innerHeight - bottom < 320 ? bottom : first.top;
      position = { top: bottom + 8, left: first.left, selectionTop: top, selectionBottom: bottom };
    }
    setEditTextDialog({
      isOpen: true,
      isBlockSelection: true,
      position,
      selectedText: text,
      blockId: null,
      blockType: blocks[0].type,
      commentAnchor: blocks.flatMap(block => commentBlockFields(block).flatMap(field => field.text.trim()
        ? [{ blockId: block.id, itemId: field.itemId, start: 0, end: field.text.length }] : [])),
    });
  }

  const formatBlockIds = editTextDialog.isBlockSelection ? selectedBlockIdSet : new Set(editTextDialog.blockId ? [editTextDialog.blockId] : []);
  const updateFormatBlocks = (update: (block: Block) => Block) => {
    if (isReadOnly || !formatBlockIds.size) return;
    const current = docRef.current;
    const updatedDoc = { ...current, blocks: current.blocks.map(block =>
      formatBlockIds.has(block.id) && block.type !== 'mind_map' && block.type !== 'spreadsheet' ? update(block) : block),
      updatedAt: new Date().toISOString() };
    setDoc(updatedDoc);
    triggerAutoSave(updatedDoc);
  };

  const handleTurnIntoBlock = (newType: BlockType, extraProps?: BlockProperties) => {
    if (!formatBlockIds.size || isReadOnly) return;
    updateFormatBlocks(block => editTextDialog.isBlockSelection && !inlineMentionTextTypes.includes(block.type) ? block : {
      ...block,
      type: newType,
      properties: extraProps ? { ...block.properties, ...extraProps } : block.properties,
    });
    onToast(`Đã chuyển thành ${newType}`);
  };

  const handleApplyColor = (colorHex: string, isBg?: boolean) => {
    if (!formatBlockIds.size || isReadOnly) return;
    updateFormatBlocks(block => ({ ...block, properties: { ...block.properties, [isBg ? 'backgroundColor' : 'textColor']: colorHex } }));
    onToast(isBg ? 'Đã đổi màu nền văn bản' : 'Đã đổi màu chữ');
  };

  const handleCopyBlockLink = () => {
    const url = documentUrl(window.location.origin, doc.id) + (editTextDialog.blockId ? `#${editTextDialog.blockId}` : '');
    navigator.clipboard?.writeText(url);
    onToast('Đã sao chép liên kết đến thành phần nội dung');
  };

  const handleDuplicateBlockOrText = () => {
    if (editTextDialog.isBlockSelection) {
      void copyBlocksToClipboard(docRef.current.blocks.filter(block => selectedBlockIdSet.has(block.id))).then(result => {
        if (result.ok) onToast('Đã sao chép vùng chọn giữ nguyên định dạng');
        else onToast(result.error || 'Không thể sao chép nội dung.', 'error');
      });
    } else if (editTextDialog.blockId) {
      handleDuplicateBlock(editTextDialog.blockId);
      onToast('Đã nhân bản khối nội dung');
    } else {
      navigator.clipboard?.writeText(editTextDialog.selectedText);
      onToast('Đã sao chép văn bản');
    }
  };

  const handleDeleteSelection = () => {
    if (isReadOnly) return;
    if (editTextDialog.isBlockSelection) {
      deleteSelectedBlocks();
      return;
    }
    if (editTextDialog.blockId) {
      const block = doc.blocks.find((b) => b.id === editTextDialog.blockId);
      if (block) {
        if (block.content.trim() === editTextDialog.selectedText.trim()) {
          handleDeleteBlock(editTextDialog.blockId);
          onToast('Đã xóa khối nội dung');
        } else {
          const newContent = block.content.replace(editTextDialog.selectedText, '');
          handleUpdateBlock(editTextDialog.blockId, newContent, block.properties);
          onToast('Đã xóa đoạn văn bản');
        }
      }
    }
  };

  const handleCommentSelection = () => {
    if (!canComment || !editTextDialog.commentAnchor?.length) return;
    const anchor = editTextDialog.commentAnchor;
    const quote = anchor.map(range => commentRangeText(doc.blocks.find(block => block.id === range.blockId), range) ?? '').join('\n');
    if (!quote.trim()) return;
    const active = window.document.activeElement;
    if (active instanceof HTMLElement && blocksContainerRef.current?.contains(active)) commentOrigin.current = active;
    setCommentDraft({ anchor, quote, blocks: doc.blocks });
    setCommentsOpen(true);
  };

  const selectComment = (thread: CommentThread) => {
    setActiveComment(thread.id);
    setCommentsOpen(true);
    const bounds = thread.anchor.find(range => commentRangeText(doc.blocks.find(block => block.id === range.blockId), range) !== undefined);
    if (!bounds) return;
    const scrollToAnchor = () => {
      const block = Array.from(blocksContainerRef.current?.querySelectorAll<HTMLElement>('[data-block-id]') ?? [])
        .find(element => element.dataset.blockId === bounds.blockId);
      const field = bounds.itemId ? Array.from(block?.querySelectorAll<HTMLElement>('[data-list-item]') ?? [])
        .find(item => item.dataset.listItem === bounds.itemId) ?? block : block;
      const target = Array.from(field?.querySelectorAll<HTMLElement>('[data-comment-highlight]') ?? [])
        .find(mark => (JSON.parse(mark.dataset.commentHighlight ?? '[]') as string[]).includes(thread.id));
      (target ?? field)?.scrollIntoView?.({ block: 'center' });
    };
    const source = doc.blocks.find(block => block.id === bounds.blockId);
    if (source?.type === 'toggle' && bounds.itemId === 'toggle-caption' && !source.properties?.open) {
      handleUpdateBlock(source.id, source.content, { ...source.properties, open: true });
      window.requestAnimationFrame(scrollToAnchor);
    } else scrollToAnchor();
  };

  const activateCommentHighlight = (ids: string[]) => {
    const next = ids[(ids.indexOf(activeComment ?? '') + 1) % ids.length];
    const thread = commentThreads.find(item => item.id === next);
    if (thread) selectComment(thread);
  };

  const handleSuggestEdit = (_text: string) => {
    onToast('Chế độ đề xuất chỉnh sửa đã kích hoạt');
  };

  const handleAskAI = (text: string) => {
    onToast(`Hỏi AI về: "${text.slice(0, 30)}..."`);
  };

  const handleSkillAction = (skillId: string, _text: string) => {
    if (skillId === 'summarize') {
      onToast(`Đã tóm tắt đoạn văn bản đã chọn`);
    } else if (skillId === 'rewrite') {
      onToast(`Đã viết lại văn phong mượt mà hơn`);
    } else if (skillId === 'fixSpelling') {
      onToast(`Không tìm thấy lỗi chính tả trong đoạn này`);
    } else {
      onToast(`Đã thực hiện kỹ năng AI: ${skillId}`);
    }
  };

  const handlePrintDocument = () => {
    flushPendingSave();
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      try {
        window.print();
      } catch {
        onToast('Không thể mở hộp thoại in của trình duyệt.', 'error');
      }
    } else {
      onToast('Trình duyệt không hỗ trợ in trực tiếp.', 'error');
    }
  };

  const contentBlocks = doc.blocks.filter(block => block.type !== 'paragraph' || block.content.trim());
  const mindMap = contentBlocks.length === 1 && contentBlocks[0].type === 'mind_map' && contentBlocks[0].properties?.mindMap
    ? contentBlocks[0] : undefined;
  const spreadsheet = contentBlocks.length === 1 && contentBlocks[0].type === 'spreadsheet' && contentBlocks[0].properties?.spreadsheet
    ? contentBlocks[0] : undefined;
  const documentTitle = doc.title || 'Không có tiêu đề';
  const displayTitle = spreadsheet && !/\.xlsx$/i.test(documentTitle) ? `${documentTitle}.xlsx` : documentTitle;
  const handleDownloadWorkbook = () => {
    if (!spreadsheet) return;
    const [first, ...rest] = spreadsheetTabs(spreadsheet);
    try { downloadSpreadsheet(first.sheet, doc.title, rest, first.name); }
    catch { onToast('Không thể tải xuống bảng tính.', 'error'); }
  };
  const setFullscreen = useCallback((next: boolean) => {
    if (next) setShowMoreMenu(false);
    if (onFullscreenChange) {
      onFullscreenChange(next);
    } else {
      setInternalFullscreen(next);
    }
  }, [onFullscreenChange]);

  const resolvedTabs = (openTabs?.length ? openTabs : [doc]).map((item) => (item.id === doc.id ? doc : item));
  const resolvedDirtyTabIds = isDirty && !dirtyDocumentIds.includes(doc.id)
    ? [...dirtyDocumentIds, doc.id]
    : dirtyDocumentIds;
  const docTasks = useDocumentTasks(doc.id);
  const prevTaskBlocksRef = useRef<{ docId: string; blocks: Block[] }>({ docId: doc.id, blocks: doc.blocks });
  useLayoutEffect(() => {
    if (prevTaskBlocksRef.current.docId !== doc.id) {
      prevTaskBlocksRef.current = { docId: doc.id, blocks: doc.blocks };
      return;
    }
    if (prevTaskBlocksRef.current.blocks !== doc.blocks) {
      remapDocumentTaskAnchors(doc.id, prevTaskBlocksRef.current.blocks, doc.blocks);
      prevTaskBlocksRef.current = { docId: doc.id, blocks: doc.blocks };
    }
  }, [doc.id, doc.blocks]);

  const taskHighlights = React.useMemo(() => {
    const byBlock = new Map<string, TaskHighlight[]>();
    const statusLabel: Record<DocumentTask['status'], string> = {
      todo: 'Chưa thực hiện',
      in_progress: 'Đang thực hiện',
      done: 'Hoàn thành',
    };
    const pushRange = (task: DocumentTask, range: CommentRange) => {
      const block = doc.blocks.find((item) => item.id === range.blockId);
      if (!block || commentRangeText(block, range) === undefined) return;
      const list = byBlock.get(range.blockId) ?? [];
      list.push({
        ...range,
        taskId: task.id,
        title: task.title,
        tooltip: [task.title, statusLabel[task.status], task.assignee?.name].filter(Boolean).join(' · '),
        status: task.status,
        active: taskModalState.isOpen && taskModalState.editingTask?.id === task.id,
      });
      byBlock.set(range.blockId, list);
    };
    for (const task of docTasks) {
      if (task.sourceAnchor?.length) {
        for (const range of task.sourceAnchor) {
          if (!range.detached) pushRange(task, range);
        }
        continue;
      }
      if (task.sourceBlockId && task.sourceText) {
        const block = doc.blocks.find((item) => item.id === task.sourceBlockId);
        if (!block) continue;
        for (const field of commentBlockFields(block)) {
          const idx = field.text.indexOf(task.sourceText);
          if (idx >= 0) {
            pushRange(task, {
              blockId: block.id,
              itemId: field.itemId,
              start: idx,
              end: idx + task.sourceText.length,
            });
            break;
          }
        }
      }
    }
    return byBlock;
  }, [doc.blocks, docTasks, taskModalState.isOpen, taskModalState.editingTask?.id]);

  const activateTaskHighlight = (ids: string[]) => {
    const activeId = taskModalState.editingTask?.id ?? '';
    const nextId = ids[(ids.indexOf(activeId) + 1) % ids.length];
    const target = docTasks.find((item) => item.id === nextId) ?? docTasks.find((item) => ids.includes(item.id));
    if (target) setTaskModalState({ isOpen: true, editingTask: target });
  };
  const docAttachments = React.useMemo(
    () => extractDocumentAttachments(doc.blocks, docTasks),
    [doc.blocks, docTasks],
  );
  const taskSourcePath = `${currentFolder ? `${currentFolder.name} / ` : ''}${doc.title || 'Không có tiêu đề'}`;

  const handleEditorContextMenu = (event: React.MouseEvent<HTMLDivElement>) => {
    if (isTemplateMode || historyOpen) return;
    const target = event.target as HTMLElement | null;
    if (!target || target.closest('[data-mind-map], [data-spreadsheet]')) return;
    event.preventDefault();

    const pointerPosition = {
      top: event.clientY + 8,
      left: event.clientX,
      selectionTop: event.clientY - 24,
      selectionBottom: event.clientY,
    };

    if (selectedBlockIds.length > 0) {
      showBlockSelectionMenu(selectedBlockIds, pointerPosition);
      return;
    }

    let selectedText = '';
    let commentAnchor: CommentRange[] | undefined;
    const blockElement = target.closest<HTMLElement>('[data-block-id]');
    const blockId = blockElement?.dataset.blockId ?? null;
    const block = blockId ? doc.blocks.find((item) => item.id === blockId) : undefined;
    const activeEl = target.ownerDocument.activeElement;
    const fieldEl = (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement)
      ? target
      : ((activeEl instanceof HTMLTextAreaElement || activeEl instanceof HTMLInputElement) && blockElement?.contains(activeEl)
        ? activeEl
        : null);

    if (fieldEl) {
      const start = fieldEl.selectionStart ?? 0;
      const end = fieldEl.selectionEnd ?? 0;
      const itemId = fieldEl.getAttribute('data-comment-item') ?? fieldEl.closest('[data-list-item]')?.getAttribute('data-list-item') ?? undefined;
      if (end > start) {
        selectedText = fieldEl.value.slice(start, end);
        if (blockId && block) {
          const range = { blockId, itemId, start, end };
          if (commentRangeText(block, range) === selectedText) commentAnchor = [range];
        }
      } else if (!selectedText.trim() && itemId && block?.properties?.listItems) {
        const listItem = block.properties.listItems.find((item) => item.id === itemId);
        if (listItem?.content.trim()) {
          selectedText = listItem.content.trim();
          const range = { blockId: block.id, itemId, start: 0, end: listItem.content.length };
          if (commentRangeText(block, range) === listItem.content) commentAnchor = [range];
        }
      }
    }
    if (!selectedText.trim()) {
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed) {
        selectedText = selection.toString();
      }
    }
    if (!selectedText.trim() && block) {
      selectedText =
        block.properties?.listItems?.map((item) => item.content).join('\n').trim() ||
        block.content.trim();
      if (blockId && selectedText) {
        const range = { blockId, start: 0, end: block.content.length };
        if (commentRangeText(block, range) === block.content) commentAnchor = [range];
      }
    }

    const computedFontSize = Number.parseFloat(window.getComputedStyle(fieldEl ?? target).fontSize);
    setEditTextDialog({
      isOpen: true,
      position: pointerPosition,
      selectedText: selectedText.trim(),
      blockId,
      blockType: block?.type ?? 'paragraph',
      commentAnchor,
      fontSize: computedFontSize || block?.properties?.fontSize || 14,
    });
  };

  const renderSaveStatusBadge = () => {
    if (!isManualSaveSpace) {
      if (!canEditDocument) return null;
      return (
        <output
          role="status"
          data-save-status={saveStatus}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium shrink-0 ${
            saveStatus === 'error'
              ? 'border border-red-200 bg-red-50 text-red-700'
              : 'text-[var(--ui-muted)]'
          }`}
        >
          {saveStatus === 'saving' && <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />}
          {saveStatus === 'saved' && <Check aria-hidden="true" className="h-3.5 w-3.5 text-emerald-600" />}
          {saveStatus === 'error' && <AlertCircle aria-hidden="true" className="h-3.5 w-3.5 text-red-600" />}
          <span>{saveStatus === 'saving' ? 'Đang lưu…' : saveStatus === 'error' ? 'Lưu thất bại' : 'Đã lưu'}</span>
          {saveStatus === 'error' && (
            <button
              type="button"
              onClick={retryPendingSave}
              className="ml-1 underline hover:no-underline cursor-pointer"
            >
              Thử lại
            </button>
          )}
        </output>
      );
    }

    if (!isEditingCompanyDoc) {
      return null;
    }

    return (
      <output
        role="status"
        data-doc-mode="edit"
        data-save-status={isDirty ? 'unsaved' : 'editing'}
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium shrink-0 ${
          isDirty
            ? 'border-amber-200 bg-amber-50 text-amber-800'
            : 'border-blue-200 bg-blue-50 text-blue-700'
        }`}
      >
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${isDirty ? 'bg-amber-500' : 'bg-blue-500'}`}
        />
        <span>{isDirty ? 'Chưa lưu thay đổi' : 'Đang chỉnh sửa'}</span>
      </output>
    );
  };

  const renderCompanyModeActions = () => {
    if (!isManualSaveSpace || !canEditDocument) return null;
    if (!isEditingCompanyDoc) {
      return (
        <button
          type="button"
          aria-label="Chỉnh sửa tài liệu"
          onClick={handleEnterEditMode}
          className="flex items-center gap-1.5 rounded-xl bg-[#1f59b6] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#194b9b] ios-interactive shadow-2xs cursor-pointer"
        >
          <Pencil aria-hidden="true" className="h-3.5 w-3.5 stroke-[1.75]" />
          <span>Chỉnh sửa</span>
        </button>
      );
    }
    return (
      <>
        <button
          type="button"
          aria-label="Hủy chỉnh sửa"
          onClick={handleRequestCancelEdit}
          className="flex items-center gap-1.5 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-hover)] ios-interactive shadow-2xs cursor-pointer"
        >
          <span>Hủy</span>
        </button>
        <button
          type="button"
          aria-label="Lưu thay đổi"
          onClick={handleManualSave}
          title="Lưu thay đổi (Ctrl+S)"
          className="flex items-center gap-1.5 rounded-xl bg-[#1f59b6] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#194b9b] ios-interactive shadow-2xs cursor-pointer"
        >
          <Save aria-hidden="true" className="h-3.5 w-3.5 stroke-[1.75]" />
          <span>Lưu</span>
        </button>
      </>
    );
  };

  return (
    <div className="flex-1 min-w-0 flex flex-col h-full print:h-auto bg-[var(--ui-surface)] overflow-hidden print:overflow-visible relative">
      {isFullscreen ? (
        <div
          data-fullscreen-bar
          className="no-print h-12 border-b border-[var(--ui-border)] px-3 sm:px-8 flex items-center justify-between gap-2 bg-[var(--ui-surface)] sticky top-0 z-30 shrink-0"
        >
          <button
            type="button"
            onClick={() => setFullscreen(false)}
            aria-label="Quay lại chế độ vừa đọc"
            title="Quay lại chế độ vừa đọc"
            className="flex items-center gap-1.5 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-hover)] ios-interactive shadow-2xs cursor-pointer"
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5 stroke-[1.75]" />
            <span>Quay lại</span>
          </button>
          <div className="flex items-center gap-2 shrink-0">
            {renderSaveStatusBadge()}
            {renderCompanyModeActions()}
          </div>
        </div>
      ) : (
      /* Top Document Header: Breadcrumb + Actions Toolbar on same row */
      <div className="no-print sticky top-0 z-30 shrink-0 bg-[var(--ui-surface)]">
        {/* Breadcrumb on left + Save Status & Action Buttons Toolbar on right (same row) */}
        <div
          data-doc-breadcrumb-row
          className="flex h-12 items-center justify-between gap-2 sm:gap-4 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 sm:px-8"
        >
          <div className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-[var(--ui-text)]">
            {templateMode ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    flushPendingSave();
                    templateMode.onBackToTemplates();
                  }}
                  className="truncate text-[var(--ui-text-secondary)] hover:text-[var(--ui-text)] hover:underline cursor-pointer"
                >
                  Mẫu ghi chú
                </button>
                <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[var(--ui-tertiary)]" />
                <span className="truncate font-semibold text-[var(--ui-text)]">{displayTitle}</span>
                <span className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-[#1f59b6]">
                  Của tôi
                </span>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate?.({ type: doc.space === 'personal' ? 'private' : 'company' })}
                  className="truncate text-[var(--ui-text-secondary)] hover:text-[var(--ui-text)] hover:underline cursor-pointer"
                >
                  {doc.space === 'personal' ? 'Ghi chép của tôi' : 'Tài liệu công ty'}
                </button>
                <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[var(--ui-tertiary)]" />
                {folderAncestors.map((ancestor) => (
                  <React.Fragment key={ancestor.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate?.({ type: 'folder', folderId: ancestor.id })}
                      className="truncate text-[var(--ui-text-secondary)] hover:text-[var(--ui-text)] hover:underline cursor-pointer"
                    >
                      {ancestor.name}
                    </button>
                    <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[var(--ui-tertiary)]" />
                  </React.Fragment>
                ))}
                <span className="truncate font-semibold text-[var(--ui-text)]">{displayTitle}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {renderSaveStatusBadge()}

            {/* Action Buttons Toolbar */}
            <div data-doc-header-actions className="flex items-center gap-2 shrink-0">
              {templateMode ? (
                <button
                  type="button"
                  onClick={() => {
                    flushPendingSave();
                    templateMode.onBackToTemplates();
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-[#1f59b6] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#194b9b] ios-interactive shadow-2xs cursor-pointer"
                >
                  <Check aria-hidden="true" className="h-3.5 w-3.5 stroke-[2]" />
                  <span>Hoàn tất mẫu</span>
                </button>
              ) : (
                <>
                  {renderCompanyModeActions()}
                  <DocumentRolePill role={currentRole} />
                </>
              )}
              <button
                type="button"
                aria-label="Xem toàn màn hình"
                aria-pressed={false}
                onClick={() => setFullscreen(true)}
                title="Xem toàn màn hình"
                className="flex items-center gap-1.5 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] transition-colors hover:bg-[var(--ui-hover)] ios-interactive shadow-2xs cursor-pointer"
              >
                <Maximize2 aria-hidden="true" className="h-3.5 w-3.5 stroke-[1.75]" />
                <span>Xem toàn màn hình</span>
              </button>

              {spreadsheet && <button type="button" aria-label="Tải xuống Excel" onClick={handleDownloadWorkbook}
                className="flex items-center gap-1.5 rounded-xl border border-[var(--ui-border)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] hover:bg-[var(--ui-hover)]">
                <Download aria-hidden="true" className="h-4 w-4" /><span className="hidden sm:inline">Tải xuống Excel</span>
              </button>}

              {!templateMode && (
                <>
                  {/* Share Button */}
                  <button
                    type="button"
                    onClick={() => setShareOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--ui-surface)] border border-[var(--ui-border)] hover:bg-[var(--ui-hover)] text-[var(--ui-text)] transition-colors ios-interactive shadow-2xs cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5 stroke-[1.75]" />
                    <span>Chia sẻ</span>
                  </button>

                  {/* Print / Export PDF Button */}
                  <button
                    type="button"
                    onClick={handlePrintDocument}
                    title="In hoặc xuất PDF"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--ui-surface)] border border-[var(--ui-border)] hover:bg-[var(--ui-hover)] text-[var(--ui-text)] transition-colors ios-interactive shadow-2xs cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 stroke-[1.75]" />
                    <span>In</span>
                  </button>

                  {/* More options / utilities button (•••) */}
                  <div className="relative">
                    <button
                      ref={moreButtonRef}
                      type="button"
                      onClick={() => setShowMoreMenu((prev) => !prev)}
                      className="w-8 h-8 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] hover:bg-[var(--ui-hover)] flex items-center justify-center text-[var(--ui-text)] transition-colors ios-interactive shadow-2xs cursor-pointer"
                      title="Tùy chọn khác"
                    >
                      <MoreHorizontal className="w-4 h-4 stroke-[1.75]" />
                    </button>

                    <DocumentActionMenu
                      isOpen={showMoreMenu}
                      isFavorite={doc.isFavorite}
                      triggerRef={moreButtonRef}
                      onClose={() => setShowMoreMenu(false)}
                      onToggleFavorite={doc.space === 'personal' ? () => {
                        onToggleFavorite(doc.id);
                        setDoc((prev) => ({ ...prev, isFavorite: !prev.isFavorite }));
                      } : undefined}
                      onShare={() => setShareOpen(true)}
                      onComments={() => { setHistoryOpen(false); setCommentsOpen(value => !value); }}
                      commentsOpen={commentsOpen}
                      onHistory={() => {
                        if (!historyOpen) {
                          if (!isManualSaveSpace) flushPendingSave();
                          const latestVersions = getDocumentVersions(docRef.current);
                          setVersions(latestVersions);
                          setSelectedVersionId(latestVersions[0]?.id ?? '');
                          setHighlightChanges(true);
                          setCommentsOpen(false);
                          setHistoryOpen(true);
                        } else {
                          setHistoryOpen(false);
                        }
                      }}
                      historyOpen={historyOpen}
                      onSaveAsTemplate={!mindMap && !spreadsheet ? () => setSaveTemplateOpen(true) : undefined}
                      onRename={canEditDocument ? () => setRenameOpen(true) : undefined}
                      onMove={canEditDocument ? openMoveDialog : undefined}
                      onDelete={canEditDocument ? () => onSoftDeleteDocument(doc.id) : undefined}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 3 Document Section Tabs: Nội dung | Công việc | Tài liệu đính kèm */}
        {!templateMode && !historyOpen && (
          <div
            role="tablist"
            aria-label="Phân mục tài liệu"
            data-doc-section-tabs
            className="flex items-center gap-6 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 sm:px-8"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSectionTab === 'content'}
              data-doc-section-tab="content"
              onClick={() => setActiveSectionTab('content')}
              className={`relative py-2.5 text-xs sm:text-[13px] font-medium transition-colors cursor-pointer ${
                activeSectionTab === 'content'
                  ? 'text-[#1f59b6] font-semibold'
                  : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text)]'
              }`}
            >
              <span>Nội dung</span>
              {activeSectionTab === 'content' && (
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-[#1f59b6]" />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeSectionTab === 'tasks'}
              data-doc-section-tab="tasks"
              onClick={() => setActiveSectionTab('tasks')}
              className={`relative inline-flex items-center gap-1.5 py-2.5 text-xs sm:text-[13px] font-medium transition-colors cursor-pointer ${
                activeSectionTab === 'tasks'
                  ? 'text-[#1f59b6] font-semibold'
                  : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text)]'
              }`}
            >
              <span>Công việc</span>
              {docTasks.length > 0 && (
                <span
                  data-doc-tasks-count
                  className={`inline-flex min-w-5 h-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold ${
                    activeSectionTab === 'tasks'
                      ? 'bg-[#1f59b6] text-white'
                      : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {docTasks.length}
                </span>
              )}
              {activeSectionTab === 'tasks' && (
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-[#1f59b6]" />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeSectionTab === 'attachments'}
              data-doc-section-tab="attachments"
              onClick={() => setActiveSectionTab('attachments')}
              className={`relative inline-flex items-center gap-1.5 py-2.5 text-xs sm:text-[13px] font-medium transition-colors cursor-pointer ${
                activeSectionTab === 'attachments'
                  ? 'text-[#1f59b6] font-semibold'
                  : 'text-[var(--ui-text-secondary)] hover:text-[var(--ui-text)]'
              }`}
            >
              <span>Tài liệu đính kèm</span>
              {docAttachments.length > 0 && (
                <span
                  data-doc-attachments-count
                  className={`inline-flex min-w-5 h-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold ${
                    activeSectionTab === 'attachments'
                      ? 'bg-[#1f59b6] text-white'
                      : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {docAttachments.length}
                </span>
              )}
              {activeSectionTab === 'attachments' && (
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-[#1f59b6]" />
              )}
            </button>
          </div>
        )}
      </div>
      )}

      <div className="relative flex min-h-0 min-w-0 flex-1 print:block">
      {historyOpen && versions.length > 0 ? (() => {
        const selectedIdx = Math.max(0, versions.findIndex(v => v.id === selectedVersionId));
        const selectedVersion = versions[selectedIdx] ?? versions[0];
        const previousVersion = versions[selectedIdx + 1];
        const handleRestore = (version: DocumentVersion) => {
          if (!canEditDocument) return;
          if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
          pendingSaveRef.current = null;
          const restoredDoc: Document = {
            ...docRef.current,
            title: version.title,
            blocks: structuredClone(version.blocks),
            updatedAt: new Date().toISOString(),
          };
          saveCallbackRef.current(restoredDoc);
          docRef.current = restoredDoc;
          setDoc(restoredDoc);
          setSavedSnapshot(restoredDoc);
          if (isManualSaveSpace) {
            setIsEditingCompanyDoc(false);
            setCancelConfirmOpen(false);
            onDirtyChangeRef.current?.(restoredDoc.id, false);
          } else {
            setSaveStatus('saved');
          }
          const nextVersions = recordDocumentVersion(restoredDoc, currentHistoryAuthor(), {
            isRestored: true,
            restoredFromAt: version.createdAt,
          });
          setVersions(nextVersions);
          setSelectedVersionId(nextVersions[0]?.id ?? '');
          setHistoryOpen(false);
          onToast(`Đã khôi phục phiên bản lúc ${formatHistoryDateTime(version.createdAt)}`);
        };
        return (
          <>
            <VersionHistoryViewer
              selectedVersion={selectedVersion}
              previousVersion={previousVersion}
              isLatest={selectedIdx === 0}
              highlightChanges={highlightChanges}
              canRestore={canEditDocument}
              onExit={() => {
                setHistoryOpen(false);
                moreButtonRef.current?.focus({ preventScroll: true });
              }}
              onRestoreVersion={handleRestore}
            />
            <VersionHistoryPanel
              versions={versions}
              selectedVersionId={selectedVersion.id}
              highlightChanges={highlightChanges}
              canRestore={canEditDocument}
              onSelectVersion={setSelectedVersionId}
              onToggleHighlight={setHighlightChanges}
              onRestoreVersion={handleRestore}
              onClose={() => {
                setHistoryOpen(false);
                moreButtonRef.current?.focus({ preventScroll: true });
              }}
            />
          </>
        );
      })() : activeSectionTab === 'tasks' ? (
        <DocumentTasksTab
          tasks={docTasks}
          onCreateTask={() => setTaskModalState({ isOpen: true })}
          onOpenTask={(task) => setTaskModalState({ isOpen: true, editingTask: task })}
          onUpdateStatus={(taskId, nextStatus) => updateDocumentTask(doc.id, taskId, { status: nextStatus })}
          onRefresh={() => onToast('Đã làm mới danh sách công việc', 'info')}
        />
      ) : activeSectionTab === 'attachments' ? (
        <DocumentAttachmentsTab
          blocks={doc.blocks}
          tasks={docTasks}
          onToast={onToast}
        />
      ) : <>
      {/* Editor Canvas */}
      {mindMap ? <>
        <h1 className="hidden text-2xl font-bold print:block">{doc.title}</h1>
        <MindMapBlock block={mindMap} readOnly={isReadOnly} fullscreen
          onChange={(content, properties) => handleUpdateBlock(mindMap.id, content, properties)} />
      </> : spreadsheet ? <SpreadsheetWorkspace block={spreadsheet} title={displayTitle} readOnly={isReadOnly}
        saved={isManualSaveSpace ? !isDirty : saveStatus === 'saved'}
        statusText={isManualSaveSpace ? (!isEditingCompanyDoc ? 'Chế độ xem' : isDirty ? 'Chưa lưu' : 'Đã lưu') : undefined}
        onChange={(content, properties) => handleUpdateBlock(spreadsheet.id, content, properties)} /> : <div
        ref={scrollContainerRef}
        data-block-selection-surface
        onMouseDownCapture={handleSurfaceMouseDownCapture}
        onClickCapture={handleSurfaceClickCapture}
        onMouseDown={(event) => {
          if (!blocksContainerRef.current?.contains(event.target as Node)) handleContainerMouseDown(event);
        }}
        onScroll={(e) => maybeExpandBottomSpace(e.currentTarget)}
        onWheel={(e) => {
          if (e.deltaY > 0) maybeExpandBottomSpace(e.currentTarget);
        }}
        data-content-width={isFullscreen ? 'fullscreen' : 'reading'}
        className="relative min-w-0 flex-1 overflow-y-auto print:overflow-visible px-[5%] print:px-0 pt-10 pb-8 print:py-0"
      >
        {selectionRectangle && <div aria-hidden="true" data-block-selection-marquee
          className="pointer-events-none absolute z-30 border border-blue-500/70 bg-blue-500/10 print:hidden" style={selectionRectangle} />}
        <div className="mx-auto w-full min-w-0 space-y-4">
          {/* Document Title matching screenshot */}
          <div>
            <textarea
              ref={titleInputRef}
              rows={1}
              aria-label="Tiêu đề ghi chú"
              data-print-source=""
              disabled={isReadOnly}
              value={doc.title}
              onFocus={clearSelection}
              onChange={(e) => updateDocField('title', e.target.value)}
              onBlur={() => flushPendingSave()}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing || e.key !== 'Enter') return;
                e.preventDefault();
                const nextTitle = e.currentTarget.value.trim();
                if (doc.blocks.length === 0) {
                  const newBlock: Block = {
                    id: `blk_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
                    type: 'paragraph',
                    content: '',
                  };
                  const updated = {
                    ...doc,
                    title: nextTitle,
                    blocks: [newBlock],
                    updatedAt: new Date().toISOString(),
                  };
                  setDoc(updated);
                  setFocusedBlockId(newBlock.id);
                  commitSaveNow(updated);
                  return;
                }
                const updated = { ...doc, title: nextTitle, updatedAt: new Date().toISOString() };
                setDoc(updated);
                commitSaveNow(updated);
                const firstBlockId = doc.blocks[0]?.id;
                const firstInput = firstBlockId
                  ? window.document.querySelector<HTMLElement>(
                      `[data-block-id="${firstBlockId}"] textarea, [data-block-id="${firstBlockId}"] input`
                    )
                  : null;
                if (firstInput) {
                  firstInput.focus();
                } else {
                  titleInputRef.current?.blur();
                }
              }}
              placeholder="Tiêu đề trang..."
              className="block w-full resize-none overflow-hidden whitespace-pre-wrap break-words text-3xl md:text-4xl font-bold text-[var(--ui-text)] bg-transparent focus:outline-none placeholder:text-[#C7C7CC] tracking-tight leading-tight print:hidden"
            />
            <div
              data-print-mirror=""
              aria-hidden="true"
              className="hidden print:block w-full whitespace-pre-wrap break-words text-3xl md:text-4xl font-bold text-[var(--ui-text)] tracking-tight leading-tight"
            >
              {doc.title ? (doc.title.endsWith('\n') ? `${doc.title}\u00a0` : doc.title) : '\u00a0'}
            </div>
          </div>

          {/* Blocks container */}
          <div
            id="document-editor-container"
            ref={blocksContainerRef}
            tabIndex={-1}
            data-has-multi-selection={selectedBlockIds.length > 0 ? 'true' : undefined}
            onMouseDownCapture={event => {
              if (event.button !== 0 || event.shiftKey || event.detail >= 2 || !(event.target instanceof Node)
                || !event.currentTarget.contains(event.target)) return;
              closeTextSelectionMenu();
              const nativeSelection = window.getSelection();
              const active = window.document.activeElement;
              const linkedText = event.target instanceof HTMLElement ? event.target.closest('[data-linked-text]') : null;
              if (event.target === active || (linkedText && linkedText === active?.nextElementSibling)
                || (nativeSelection?.anchorNode && event.currentTarget.contains(nativeSelection.anchorNode))) {
                clearNativeTextSelection();
              }
            }}
            onMouseDown={handleContainerMouseDown}
            onCopy={(event) => handleContainerCopy(event)}
            onCut={handleContainerCut}
            onKeyDownCapture={(event) => {
              if (event.key === 'Escape') closeTextSelectionMenu();
              if (event.key === 'Tab' && !event.shiftKey && canComment && editTextDialog.isOpen && editTextDialog.commentAnchor?.length) {
                const action = window.document.querySelector<HTMLButtonElement>('[data-block-selection-actions] button[aria-label="Thêm nhận xét"]');
                if (action) {
                  event.preventDefault();
                  if (event.target instanceof HTMLElement) commentOrigin.current = event.target;
                  action.focus();
                  return;
                }
              }
              if (event.target instanceof HTMLElement && event.target.closest('[data-mind-map], [data-spreadsheet]')) return;
              if (handleContainerKeyDownCapture(event)) return;
              if (isReadOnly || event.nativeEvent.isComposing || event.getModifierState?.('AltGraph')) return;
              if (!(event.target instanceof HTMLTextAreaElement)) return;
              const command = commandForShortcut(event);
              const blockId = event.target.closest<HTMLElement>('[data-block-id]')?.dataset.blockId;
              if (!command || !blockId) return;
              event.preventDefault(); event.stopPropagation();
              recordSlashCommand(command.id);
              if (command.id === 'mention_group') {
                const range = slashState.blockId === blockId ? slashState.mentionRange : undefined;
                const input = event.target;
                openGroupMention(blockId, range ?? (slashState.blockId === blockId && slashState.isOpen
                  ? undefined : { start: input.selectionStart, end: input.selectionEnd, itemId: input.closest<HTMLElement>('[data-list-item]')?.dataset.listItem }));
                return;
              }
              handleSelectSlashItem(command.type, command.properties, blockId, !slashState.isOpen);
            }}
            onPaste={(event) => {
              const target = event.target;
              const isTextarea = target instanceof HTMLTextAreaElement;
              if (isReadOnly || (!isTextarea && selectedBlockIds.length === 0)) return;
              const blockId = isTextarea ? target.closest<HTMLElement>('[data-block-id]')?.dataset.blockId : undefined;
              const targetBlock = blockId ? doc.blocks.find((item) => item.id === blockId) : undefined;
              if (isTextarea && selectedBlockIds.length === 0 && targetBlock?.type === 'code') return;
              const pastedBlocks = extractBlocksFromClipboardData(event.clipboardData);
              if (!pastedBlocks?.length) return;
              event.preventDefault();
              event.stopPropagation();
              const { blocks: merged, focusBlockId } =
                selectedBlockIds.length > 0
                  ? replaceSelectedBlocks(doc.blocks, selectedBlockIds, pastedBlocks)
                  : mergePastedBlocks(doc.blocks, blockId, pastedBlocks);
              clearSelection();
              const updatedDoc = { ...doc, blocks: merged, updatedAt: new Date().toISOString() };
              setDoc(updatedDoc);
              setFocusCursorPosition('start');
              setFocusedBlockId(focusBlockId);
              triggerAutoSave(updatedDoc);
            }}
            onKeyDown={navigateEditorArrow}
            onContextMenu={handleEditorContextMenu}
            className="space-y-2 relative min-h-[300px] print:min-h-0 pt-2 focus:outline-none"
          >
            {doc.blocks.map((block, idx) => (
              <React.Fragment key={block.id}>
              <CommentHighlights.Provider value={{ ranges: commentHighlights.get(block.id) ?? [],
                allowReadOnlySelection: canComment || commentHighlights.has(block.id), onActivate: activateCommentHighlight }}>
              <TaskHighlights.Provider value={{ ranges: taskHighlights.get(block.id) ?? [],
                allowReadOnlySelection: taskHighlights.has(block.id), onActivate: activateTaskHighlight }}>
              <BlockItem
                key={block.id}
                block={block}
                index={idx}
                totalBlocks={doc.blocks.length}
                userRole={currentRole}
                readOnly={isReadOnly}
                onGroupMentionClick={handleGroupMentionClick}
                isBlockSelected={selectedBlockIdSet.has(block.id)}
                autoFocus={focusedBlockId === block.id}
                autoFocusPosition={focusedBlockId === block.id ? focusCursorPosition : 'start'}
                openMenuInitially={menuBlockId === block.id}
                afterList={idx > 0 && ['bullet', 'numbered', 'checklist'].includes(doc.blocks[idx - 1].type)}
                isDragging={draggingBlockIndex === idx}
                isDragOver={dragOverBlockIndex === idx && draggingBlockIndex !== idx}
                onUpdate={handleUpdateBlock}
                onDelete={handleDeleteBlock}
                onMergeWithPrevious={handleMergeWithPrevious}
                onExitListItem={handleExitListItem}
                onDuplicate={handleDuplicateBlock}
                onMoveUp={handleMoveBlockUp}
                onMoveDown={handleMoveBlockDown}
                onAddBelow={handleAddBlockBelow}
                onTriggerSlash={handleTriggerSlash}
                onDragStartBlock={(dragIdx) => setDraggingBlockIndex(dragIdx)}
                onDragOverBlock={(overIdx) => setDragOverBlockIndex(overIdx)}
                onDropBlock={handleReorderBlock}
                onDragEndBlock={() => {
                  setDraggingBlockIndex(null);
                  setDragOverBlockIndex(null);
                }}
              />
              </TaskHighlights.Provider>
              </CommentHighlights.Provider>
              {!isReadOnly && ['bullet', 'numbered', 'checklist'].includes(block.type) && doc.blocks[idx + 1]?.type !== 'paragraph' &&
                <EmptyBlockRow listId={block.id} compact={idx < doc.blocks.length - 1} onCreate={openMenu => handleExitList(idx, openMenu)} />}
              </React.Fragment>
            ))}

            {/* Slash Command Dropdown */}
            {slashState.isOpen && (
              <SlashMenu
                query={slashState.query}
                position={slashState.position}
                onSelect={handleSelectSlashItem}
                onSelectTemplate={handleInsertTemplate}
                onApplyColor={handleSlashColor}
                groups={getEmployeeGroups()}
                onSelectGroup={group => {
                  const { blockId, mentionRange } = slashState;
                  const source = doc.blocks.find(block => block.id === blockId);
                  if (source) insertGroupMention({ blockId: source.id, range: mentionRange ?? { start: 0, end: source.content.length } }, group);
                }}
                mentions={doc.blocks.flatMap(block => block.properties?.mention ? [block.properties.mention] : [])}
                onClose={() => setSlashState({ isOpen: false, blockId: null, query: '' })}
              />
            )}

            {!isReadOnly &&
              (doc.blocks.length === 0 ||
                (!['bullet', 'numbered', 'checklist'].includes(doc.blocks[doc.blocks.length - 1].type) &&
                  (doc.blocks[doc.blocks.length - 1].type !== 'paragraph' || doc.blocks[doc.blocks.length - 1].content !== ''))) && (
                <div
                  onClick={() => handleAddBlockBelow(doc.blocks.length - 1)}
                  className="no-print group relative flex items-center gap-1 py-1.5 -ml-14 pl-14 pr-2 rounded-xl text-sm text-[var(--ui-tertiary)] hover:text-[var(--ui-text)] cursor-text transition-colors hover:bg-[var(--ui-hover)]/30"
                >
                  <div className="absolute left-1 top-2 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="p-1 rounded-lg text-[var(--ui-tertiary)]">
                      <Plus className="w-3.5 h-3.5 stroke-[1.75]" />
                    </span>
                  </div>
                  <span className="select-none text-sm text-[var(--ui-tertiary)]">
                    Gõ nội dung hoặc gõ / để mở tiện ích...
                  </span>
                </div>
              )}
          </div>
          <div
            data-editor-bottom-spacer
            onClick={handleClickBottomWhitespace}
            style={{ minHeight: `${120 + extraBottomSpace}px` }}
            className={`w-full ${isReadOnly ? '' : 'cursor-text'}`}
          />
        </div>
      </div>}
      {commentsOpen && <CommentsPanel blocks={doc.blocks} threads={commentThreads} viewer={{ user: comments.user, role: currentRole }}
        activeId={activeComment} draft={commentDraft}
        onClose={() => { setCommentsOpen(false); moreButtonRef.current?.focus({ preventScroll: true }); }}
        onSelect={selectComment} onCancelDraft={() => {
          setCommentDraft(undefined);
          if (commentOrigin.current?.isConnected) commentOrigin.current.focus({ preventScroll: true });
          else blocksContainerRef.current?.focus({ preventScroll: true });
        }}
        onMutate={comments.mutate}
        onCreate={content => {
          if (!commentDraft) return false;
          const anchor = mapCommentAnchor(commentDraft.anchor, commentDraft.blocks, doc.blocks).filter(range => !range.detached);
          if (!anchor.length) { onToast('Nội dung gốc đã bị xóa. Chọn lại đoạn cần nhận xét.', 'error'); return false; }
          const id = comments.create(anchor, content);
          if (!id) return false;
          setCommentDraft(undefined);
          setActiveComment(id);
          return true;
        }} />}
      </>}
      </div>

      {!templateMode && !historyOpen && showTemplatePills && <TemplateSuggestions templates={visibleTemplates} onSelect={handleInsertTemplate}
        onDismiss={id => setDismissedTemplates(previous => [...previous, id])} />}

      {/* Modals */}
      {renameOpen && canEditDocument && <RenameDialog kind="document" initialName={doc.title}
        onClose={() => setRenameOpen(false)} onSave={name => commitImmediateMetadata({ title: name })} />}
      <UnsavedChangesDialog
        isOpen={cancelConfirmOpen}
        documentTitle={doc.title}
        mode="cancel_edit"
        onDiscard={discardCompanyDraft}
        onStay={() => setCancelConfirmOpen(false)}
      />
      {groupMentionTarget && !isReadOnly && <GroupMentionFlow
        onConfirm={(group, access) => insertGroupMention(groupMentionTarget, group, access)} onClose={closeGroupMention} />}
      {personMentionTarget && !isReadOnly && <MentionDialog kind="person"
        onSave={mention => {
          const target = personMentionTarget;
          setPersonMentionTarget(null);
          insertPersonMention(target, mention);
        }} onClose={() => {
          if (personMentionTarget) {
            const { blockId, range } = personMentionTarget;
            focusBlockAtOffset(blocksContainerRef.current, blockId, range.end, range.itemId);
            setPersonMentionTarget(null);
          }
        }} />}
      {groupToInvite && !isReadOnly && <GroupInvitationDialog group={groupToInvite}
        onSave={saveGroupAccess} onClose={() => setGroupToInvite(null)} />}
      <ShareModal
        document={doc}
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        onUpdatePermission={(role, isPrivate) => {
          commitImmediateMetadata({ permission: role, isPrivate });
        }}
        onToast={onToast}
      />
      <SaveAsTemplateModal
        isOpen={saveTemplateOpen}
        document={doc}
        onClose={() => setSaveTemplateOpen(false)}
        onSaved={saved => onToast(`Đã lưu mẫu "${saved.title}"`)}
      />

      {/* Create / Edit Task Dialog */}
      <DocumentTaskModal
        isOpen={taskModalState.isOpen}
        documentId={doc.id}
        sourcePath={taskSourcePath}
        initialDraft={taskModalState.draft}
        editingTask={taskModalState.editingTask}
        onClose={() => setTaskModalState({ isOpen: false })}
        onSave={(payload) => {
          if (payload.id) {
            updateDocumentTask(doc.id, payload.id, payload);
            onToast('Đã cập nhật công việc');
          } else {
            createDocumentTask({
              ...payload,
              documentId: doc.id,
            });
            onToast('Đã tạo công việc');
          }
          setTaskModalState({ isOpen: false });
        }}
        onDelete={(taskId) => {
          deleteDocumentTask(doc.id, taskId);
          setTaskModalState({ isOpen: false });
          onToast('Đã xóa công việc', 'info');
        }}
        onJumpToSource={(blockId) => {
          const targetTaskId = taskModalState.editingTask?.id;
          setTaskModalState({ isOpen: false });
          setActiveSectionTab('content');
          if (blockId) setFocusedBlockId(blockId);
          window.requestAnimationFrame(() => {
            const block = Array.from(blocksContainerRef.current?.querySelectorAll<HTMLElement>('[data-block-id]') ?? [])
              .find((el) => el.dataset.blockId === blockId);
            const mark = targetTaskId
              ? Array.from(block?.querySelectorAll<HTMLElement>('[data-task-highlight]') ?? [])
                  .find((el) => (JSON.parse(el.dataset.taskHighlight ?? '[]') as string[]).includes(targetTaskId))
              : undefined;
            (mark ?? block)?.scrollIntoView?.({ block: 'center' });
          });
        }}
      />

      {/* Floating Text Selection Format Dialog matching user screenshot */}
      <EditTextDialog
        isOpen={!historyOpen && editTextDialog.isOpen && (!isReadOnly || !templateMode || (canComment && !!editTextDialog.commentAnchor?.length))}
        position={editTextDialog.position}
        selectedText={editTextDialog.selectedText}
        blockId={editTextDialog.blockId}
        blockType={editTextDialog.blockType}
        authorName={doc.author?.name || 'Việt Cường Vương'}
        updatedTime={formatDateTime(doc.updatedAt)}
        onClose={closeTextSelectionMenu}
        onTurnInto={handleTurnIntoBlock}
        onApplyColor={handleApplyColor}
        formatting={{ fontSize: editTextDialog.fontSize, ...doc.blocks.find(block => formatBlockIds.has(block.id))?.properties }}
        onFormat={patch => updateFormatBlocks(block => ({ ...block, properties: { ...block.properties, ...patch } }))}
        onCopyLink={handleCopyBlockLink}
        onCopyText={
          editTextDialog.isBlockSelection
            ? undefined
            : (text) => {
                if (text.trim()) {
                  void navigator.clipboard?.writeText(text.trim());
                  onToast('Đã sao chép nội dung');
                }
              }
        }
        onCreateTask={
          !templateMode
            ? (text) => {
                setTaskModalState({
                  isOpen: true,
                  draft: {
                    title: text.trim(),
                    sourceText: text.trim(),
                    sourceBlockId: editTextDialog.blockId ?? undefined,
                    sourceAnchor: editTextDialog.commentAnchor,
                  },
                });
              }
            : undefined
        }
        onDuplicate={handleDuplicateBlockOrText}
        onMoveTo={!isReadOnly ? openMoveDialog : undefined}
        onDelete={handleDeleteSelection}
        onComment={canComment && editTextDialog.commentAnchor?.length ? handleCommentSelection : undefined}
        commentsOnly={isReadOnly}
        onSuggestEdit={handleSuggestEdit}
        onAskAI={handleAskAI}
        onSkillAction={handleSkillAction}
      />
    </div>
  );
};
