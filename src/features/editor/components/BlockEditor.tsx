import { TemplateSuggestions } from '@/features/templates/components/TemplateSuggestions';
import { TEMPLATES } from '@/mocks/mockData';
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

interface BlockEditorProps {
  document: Document;
  folders: Folder[];
  onUpdateDocument: (doc: Document) => void;
  onSoftDeleteDocument: (docId: string) => void;
  onToggleFavorite: (docId: string) => void;
  onMoveDocumentRequest: (doc: Document) => void;
  onToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
  onNavigate?: (view: ViewState) => void;
  autoFocusTitle?: boolean;
  onAutoFocusTitleHandled?: () => void;
  isFullscreen?: boolean;
  onFullscreenChange?: (fullscreen: boolean) => void;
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
  autoFocusTitle = false,
  onAutoFocusTitleHandled,
  isFullscreen: isFullscreenProp,
  onFullscreenChange,
}) => {
  const [renameOpen, setRenameOpen] = useState(false);
  const [dismissedTemplates, setDismissedTemplates] = useState<string[]>([]);
  const [templateApplied, setTemplateApplied] = useState(false);
  const [internalFullscreen, setInternalFullscreen] = useState(false);
  const isFullscreen = isFullscreenProp ?? internalFullscreen;
  const [doc, setDoc] = useState<Document>(document);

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
    if (!pendingSaveRef.current || pendingSaveRef.current.id !== document.id) {
      setDoc(document);
    }
  }, [document.id, document.folderId, document.space, document.title, document.updatedAt]);

  useEffect(() => {
    setExtraBottomSpace(0);
    if (scrollContainerRef.current) scrollContainerRef.current.scrollTop = 0;
  }, [document.id]);

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [activeComment, setActiveComment] = useState<string>();
  const [commentDraft, setCommentDraft] = useState<{ anchor: CommentRange[]; quote: string; blocks: Block[] }>();
  const commentOrigin = useRef<HTMLElement | null>(null);
  const currentRole = doc.permission ?? 'owner';
  const isReadOnly = currentRole === 'viewer' || currentRole === 'commenter';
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

  const commitSaveNow = useCallback((updatedDoc: Document) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    pendingSaveRef.current = null;
    saveCallbackRef.current(updatedDoc);
  }, []);

  const flushPendingSave = useCallback(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    const pending = pendingSaveRef.current;
    pendingSaveRef.current = null;
    if (pending) {
      saveCallbackRef.current(pending);
    }
  }, []);

  const openMoveDialog = () => {
    flushPendingSave();
    moreButtonRef.current?.focus();
    onMoveDocumentRequest(doc);
  };

  // Commit pending edits before navigating away or refreshing a document URL.
  useEffect(() => {
    window.addEventListener('beforeunload', flushPendingSave);
    return () => {
      window.removeEventListener('beforeunload', flushPendingSave);
      flushPendingSave();
    };
  }, [flushPendingSave]);

  // Debounced auto-save function
  const triggerAutoSave = useCallback(
    (updatedDoc: Document) => {
      pendingSaveRef.current = updatedDoc;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);

      saveTimerRef.current = setTimeout(() => {
        pendingSaveRef.current = null;
        saveCallbackRef.current(updatedDoc);
      }, 350);
    },
    []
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
    onSelectionComplete: showBlockSelectionMenu,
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

  const visibleTemplates = TEMPLATES.filter(template => !dismissedTemplates.includes(template.id));
  const showTemplatePills = !templateApplied && visibleTemplates.length > 0 && !isReadOnly && doc.blocks.every(block => block.type === 'paragraph' && !block.content.trim());
  const handleInsertTemplate = (templateId: string) => {
    if (!showTemplatePills) return;
    const targetId = doc.blocks[0]?.id;
    const template = TEMPLATES.find(item => item.id === templateId);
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
        let props: BlockProperties = preserveText && textType ? { textColor: b.properties?.textColor, backgroundColor: b.properties?.backgroundColor, bold: b.properties?.bold, italic: b.properties?.italic, underline: b.properties?.underline, fontFamily: b.properties?.fontFamily, fontSize: b.properties?.fontSize, inlineLinks: b.properties?.inlineLinks, inlineGroupMentions: inlineMentionTextTypes.includes(type) ? b.properties?.inlineGroupMentions : undefined } : {};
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

function getTextareaSelectionCoords(
  el: HTMLTextAreaElement | HTMLInputElement,
  start: number,
  end: number
): { top: number; bottom: number; left: number } {
  const rect = el.getBoundingClientRect();
  if (typeof window === 'undefined' || !window.document) {
    return { top: rect.top, bottom: rect.bottom, left: rect.left };
  }

  if (el instanceof HTMLInputElement) {
    return { top: rect.top, bottom: rect.bottom, left: rect.left };
  }

  try {
    const doc = window.document;
    const style = window.getComputedStyle(el);
    const mirror = doc.createElement('div');
    const properties = [
      'boxSizing',
      'width',
      'paddingTop',
      'paddingBottom',
      'paddingLeft',
      'paddingRight',
      'borderTopWidth',
      'borderBottomWidth',
      'borderLeftWidth',
      'borderRightWidth',
      'fontFamily',
      'fontSize',
      'fontWeight',
      'fontStyle',
      'letterSpacing',
      'lineHeight',
      'whiteSpace',
      'wordWrap',
      'wordBreak',
    ];

    properties.forEach((prop) => {
      (mirror.style as any)[prop] = (style as any)[prop];
    });

    mirror.style.position = 'fixed';
    mirror.style.top = '-9999px';
    mirror.style.left = '-9999px';
    mirror.style.visibility = 'hidden';
    mirror.style.whiteSpace = 'pre-wrap';
    mirror.style.wordWrap = 'break-word';

    const textBefore = el.value.substring(0, start);
    const selectedText = el.value.substring(start, end);

    mirror.textContent = textBefore;

    const span = doc.createElement('span');
    span.textContent = selectedText || ' ';
    mirror.appendChild(span);

    doc.body.appendChild(mirror);

    const spanRect = span.getBoundingClientRect();
    const mirrorRect = mirror.getBoundingClientRect();

    const topOffset = spanRect.top - mirrorRect.top;
    const leftOffset = spanRect.left - mirrorRect.left;
    const height = spanRect.height || 22;

    doc.body.removeChild(mirror);

    const scrollTop = el.scrollTop || 0;
    const lineTop = rect.top + topOffset - scrollTop;
    const lineBottom = lineTop + height;
    const selLeft = rect.left + leftOffset;

    if (lineBottom >= rect.top && lineBottom <= rect.bottom + 40) {
      return { top: lineTop, bottom: lineBottom, left: selLeft };
    }
  } catch (_e) {
    // fallback
  }

  return { top: rect.top, bottom: rect.bottom, left: rect.left };
}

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

  function showBlockSelectionMenu(ids: string[]) {
    const selected = new Set(ids);
    const blocks = docRef.current.blocks.filter(block => selected.has(block.id) && block.type !== 'mind_map' && block.type !== 'spreadsheet');
    const text = blocksToPlainText(blocks);
    if (!text.trim() || !blocksContainerRef.current) return;
    const elements = Array.from(blocksContainerRef.current.querySelectorAll<HTMLElement>('[data-block-id]'))
      .filter(element => element.dataset.blockId && selected.has(element.dataset.blockId));
    const first = elements[0]?.getBoundingClientRect();
    const last = elements.at(-1)?.getBoundingClientRect();
    if (!first || !last) return;
    const bottom = Math.min(last.bottom, window.innerHeight - 16);
    const top = first.top < 320 && window.innerHeight - bottom < 320 ? bottom : first.top;
    setEditTextDialog({
      isOpen: true,
      isBlockSelection: true,
      position: { top: bottom + 8, left: first.left, selectionTop: top, selectionBottom: bottom },
      selectedText: text,
      blockId: null,
      blockType: blocks[0].type,
      commentAnchor: blocks.flatMap(block => commentBlockFields(block).flatMap(field => field.text.trim()
        ? [{ blockId: block.id, itemId: field.itemId, start: 0, end: field.text.length }] : [])),
    });
  }

  const showTextSelectionMenu = (container: HTMLDivElement) => {
    const active = container.ownerDocument.activeElement;
    let text: string;
    let coords: { top: number; bottom: number; left: number };
    let formatElement: Element;
    let blockElement: Element | null;
    let commentAnchor: CommentRange[] | undefined;

    if ((active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement) && container.contains(active)) {
      const { selectionStart: start, selectionEnd: end } = active;
      if (start === null || end === null || end <= start || active.closest('[data-mind-map], [data-spreadsheet]')) {
        closeTextSelectionMenu();
        return;
      }
      text = active.value.slice(start, end);
      coords = getTextareaSelectionCoords(active, start, end);
      formatElement = active;
      blockElement = active.closest('[data-block-id]');
      const id = blockElement?.getAttribute('data-block-id');
      const itemId = active.getAttribute('data-comment-item') ?? active.closest('[data-list-item]')?.getAttribute('data-list-item') ?? undefined;
      if (id) {
        const range = { blockId: id, itemId, start, end };
        if (commentRangeText(doc.blocks.find(block => block.id === id), range) === text) commentAnchor = [range];
      }
    } else {
      const selection = window.getSelection();
      const range = selection && !selection.isCollapsed && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
      if (!range || !container.contains(range.commonAncestorContainer)) {
        closeTextSelectionMenu();
        return;
      }
      const ancestor = range.commonAncestorContainer;
      const element = ancestor.nodeType === Node.ELEMENT_NODE ? ancestor as Element : ancestor.parentElement ?? container;
      if (element.closest('[data-mind-map], [data-spreadsheet]')) {
        closeTextSelectionMenu();
        return;
      }
      text = range.toString();
      coords = range.getBoundingClientRect?.() ?? element.getBoundingClientRect();
      formatElement = range.startContainer.parentElement ?? element;
      blockElement = element.closest('[data-block-id]');
    }

    if (!text.trim()) {
      closeTextSelectionMenu();
      return;
    }
    const blockId = blockElement?.getAttribute('data-block-id') ?? null;
    const block = doc.blocks.find(item => item.id === blockId);
    setEditTextDialog({
      isOpen: true,
      position: { top: coords.bottom + 8, left: coords.left, selectionTop: coords.top, selectionBottom: coords.bottom },
      selectedText: text,
      blockId,
      blockType: block?.type ?? 'paragraph',
      commentAnchor,
      fontSize: Number.parseFloat(window.getComputedStyle(formatElement).fontSize) || block?.properties?.fontSize || 14,
    });
  };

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

  return (
    <div className="flex-1 flex flex-col h-full print:h-auto bg-[var(--ui-surface)] overflow-hidden print:overflow-visible relative">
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
        </div>
      ) : (
      /* Top Header Bar: Breadcrumbs on left, [Xem toàn màn hình] [Chia sẻ] [In] [•••] on right */
      <div className="no-print h-14 border-b border-[var(--ui-border)] px-3 sm:px-8 flex items-center justify-between gap-2 sm:gap-4 bg-[var(--ui-surface)] sticky top-0 z-30 shrink-0">
        {/* Breadcrumb matching screenshot: "Ghi chép của tôi / Công việc / Kế hoạch tuần" */}
        <div className="flex items-center gap-2 text-xs text-[var(--ui-text)] min-w-0 font-medium">
          <button type="button" onClick={() => onNavigate?.({ type: doc.space === 'personal' ? 'private' : 'company' })} className="truncate hover:underline">
            {doc.space === 'personal' ? 'Ghi chép của tôi' : 'Tài liệu công ty'}
          </button>
          <span className="text-[#C7C7CC]">/</span>
          {folderAncestors.map((ancestor) => (
            <React.Fragment key={ancestor.id}>
              <button type="button" onClick={() => onNavigate?.({ type: 'folder', folderId: ancestor.id })} className="truncate hover:underline">
                {ancestor.name}
              </button>
              <span className="text-[#C7C7CC]">/</span>
            </React.Fragment>
          ))}
          <span className="truncate font-semibold">{displayTitle}</span>
        </div>

        {/* Action Buttons Toolbar: [Xem toàn màn hình] [Chia sẻ] [In] [•••] */}
        <div data-doc-header-actions className="flex items-center gap-2 shrink-0">
          <DocumentRolePill role={currentRole} />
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
              onComments={() => setCommentsOpen(value => !value)}
              commentsOpen={commentsOpen}
              onRename={!isReadOnly ? () => setRenameOpen(true) : undefined}
              onMove={!isReadOnly ? openMoveDialog : undefined}
              onDelete={!isReadOnly ? () => onSoftDeleteDocument(doc.id) : undefined}
            />
          </div>
        </div>
      </div>
      )}

      <div className="relative flex min-h-0 min-w-0 flex-1 print:block">
      {/* Editor Canvas */}
      {mindMap ? <>
        <h1 className="hidden text-2xl font-bold print:block">{doc.title}</h1>
        <MindMapBlock block={mindMap} readOnly={isReadOnly} fullscreen
          onChange={(content, properties) => handleUpdateBlock(mindMap.id, content, properties)} />
      </> : spreadsheet ? <SpreadsheetWorkspace block={spreadsheet} title={displayTitle} readOnly={isReadOnly} saved={!pendingSaveRef.current}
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
            onMouseUp={event => {
              if (selectedBlockIds.length === 0 && event.button === 0 && event.target instanceof Node && event.currentTarget.contains(event.target)) {
                showTextSelectionMenu(event.currentTarget);
              }
            }}
            onKeyUp={event => {
              if (selectedBlockIds.length === 0 && event.key !== 'Escape' && event.target instanceof Node && event.currentTarget.contains(event.target)) {
                showTextSelectionMenu(event.currentTarget);
              }
            }}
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
            className="space-y-2 relative min-h-[300px] print:min-h-0 pt-2 focus:outline-none"
          >
            {doc.blocks.map((block, idx) => (
              <React.Fragment key={block.id}>
              <CommentHighlights.Provider value={{ ranges: commentHighlights.get(block.id) ?? [],
                allowReadOnlySelection: canComment || commentHighlights.has(block.id), onActivate: activateCommentHighlight }}>
              <BlockItem
                key={block.id}
                block={block}
                index={idx}
                totalBlocks={doc.blocks.length}
                userRole={currentRole}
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
      </div>

      {showTemplatePills && <TemplateSuggestions templates={visibleTemplates} onSelect={handleInsertTemplate}
        onDismiss={id => setDismissedTemplates(previous => [...previous, id])} />}

      {/* Modals */}
      {renameOpen && !isReadOnly && <RenameDialog kind="document" initialName={doc.title}
        onClose={() => setRenameOpen(false)} onSave={name => updateDocField('title', name)} />}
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
          updateDocField('permission', role);
          updateDocField('isPrivate', isPrivate);
        }}
        onToast={onToast}
      />

      {/* Floating Text Selection Format Dialog matching user screenshot */}
      <EditTextDialog
        isOpen={editTextDialog.isOpen && (!isReadOnly || (canComment && !!editTextDialog.commentAnchor?.length))}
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
