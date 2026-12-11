import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Flag,
  GitBranch,
  Link2,
  MoreHorizontal,
  Paperclip,
  Plus,
  Tag,
  Trash2,
  UserCheck,
  UserPlus,
  X,
  Zap,
} from 'lucide-react';
import { CURRENT_USER, TEAM_MEMBERS } from '@/mocks/mockData';
import { saveAttachment } from '@/services/storage/attachments';
import type { CommentRange } from '@/features/comments/types/comments';
import {
  DocumentTask,
  DocumentTaskAssignee,
  DocumentTaskAttachment,
  DocumentTaskChecklistItem,
  DocumentTaskStatus,
  DocumentTaskSubtask,
  formatTaskDateDisplay,
} from '../utils/documentTasksStore';

const PROJECT_OPTIONS = [
  'AMIS Ghi chép',
  'AMIS Platform',
  'Phát triển sản phẩm',
  'Vận hành nội bộ',
];

const TAG_SUGGESTIONS = ['Khẩn cấp', 'Thiết kế', 'Nghiệp vụ', 'Kiểm thử', 'Tài liệu'];

const STATUS_LABELS: Record<DocumentTaskStatus, string> = {
  todo: 'Chưa thực hiện',
  in_progress: 'Đang thực hiện',
  done: 'Hoàn thành',
};

const pad2 = (n: number) => String(n).padStart(2, '0');

const toIsoDate = (date: Date): string =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

const parseIsoDate = (iso?: string): Date | null => {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
};

const addDaysIso = (baseIso: string, days: number): string => {
  const base = parseIsoDate(baseIso) ?? new Date();
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  return toIsoDate(next);
};

const diffDaysIso = (fromIso: string, toIso: string): number => {
  const a = parseIsoDate(fromIso);
  const b = parseIsoDate(toIso);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86400000);
};

interface CalendarCell {
  iso: string;
  day: number;
  inCurrentMonth: boolean;
  isSunday: boolean;
}

const buildMonthGrid = (year: number, monthIndex: number): CalendarCell[] => {
  const firstOfMonth = new Date(year, monthIndex, 1);
  // Monday-based offset: Mon=0 .. Sun=6
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const startDate = new Date(year, monthIndex, 1 - startOffset);
  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
    cells.push({
      iso: toIsoDate(d),
      day: d.getDate(),
      inCurrentMonth: d.getMonth() === monthIndex,
      isSunday: d.getDay() === 0,
    });
  }
  return cells;
};

export interface DocumentTaskDraft {
  title?: string;
  sourceBlockId?: string;
  sourceText?: string;
  sourceAnchor?: CommentRange[];
}

interface DocumentTaskModalProps {
  isOpen: boolean;
  documentId: string;
  sourcePath: string;
  initialDraft?: DocumentTaskDraft;
  editingTask?: DocumentTask | null;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    title: string;
    description: string;
    project?: string;
    assignee?: DocumentTaskAssignee;
    relatedUsers: string[];
    dueDate?: string;
    dueTime?: string;
    durationDays?: number;
    startDate?: string;
    status: DocumentTaskStatus;
    priority: 'normal' | 'high';
    sourceBlockId?: string;
    sourceText?: string;
    sourceAnchor?: CommentRange[];
    subtasks: DocumentTaskSubtask[];
    checklist: DocumentTaskChecklistItem[];
    tags: string[];
    attachments: DocumentTaskAttachment[];
  }) => void;
  onDelete?: (taskId: string) => void;
  onJumpToSource?: (blockId?: string) => void;
}

export const DocumentTaskModal: React.FC<DocumentTaskModalProps> = ({
  isOpen,
  sourcePath,
  initialDraft,
  editingTask,
  onClose,
  onSave,
  onDelete,
  onJumpToSource,
}) => {
  const isEditing = Boolean(editingTask);

  const [title, setTitle] = useState('');
  const [titleError, setTitleError] = useState('');
  const [description, setDescription] = useState('');
  const [project, setProject] = useState<string | undefined>(undefined);
  const [assignee, setAssignee] = useState<DocumentTaskAssignee | undefined>(undefined);
  const [relatedUsers, setRelatedUsers] = useState<string[]>([]);
  const [dueDate, setDueDate] = useState<string | undefined>(undefined);
  const [dueTime, setDueTime] = useState<string | undefined>(undefined);
  const [durationDays, setDurationDays] = useState<number>(0);
  const [startDate, setStartDate] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<DocumentTaskStatus>('in_progress');
  const [priority, setPriority] = useState<'normal' | 'high'>('normal');
  const [sourceBlockId, setSourceBlockId] = useState<string | undefined>(undefined);
  const [sourceText, setSourceText] = useState<string | undefined>(undefined);
  const [sourceAnchor, setSourceAnchor] = useState<CommentRange[] | undefined>(undefined);
  const [subtasks, setSubtasks] = useState<DocumentTaskSubtask[]>([]);
  const [checklist, setChecklist] = useState<DocumentTaskChecklistItem[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [attachments, setAttachments] = useState<DocumentTaskAttachment[]>([]);

  // Sub-popovers and inline builders
  const [openPopover, setOpenPopover] = useState<
    'project' | 'related' | 'assignee' | 'deadline' | 'more' | 'tags' | null
  >(null);
  const [showSubtaskInput, setShowSubtaskInput] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [showChecklistInput, setShowChecklistInput] = useState(false);
  const [newChecklistLabel, setNewChecklistLabel] = useState('');
  const [newTagInput, setNewTagInput] = useState('');
  const [assigneeQuery, setAssigneeQuery] = useState('');

  // Temporary calendar popover draft state
  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const [calYear, setCalYear] = useState(() => new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth());
  const [draftDueDate, setDraftDueDate] = useState<string>('');
  const [draftDueTime, setDraftDueTime] = useState<string>('');
  const [draftTimeEnabled, setDraftTimeEnabled] = useState(false);
  const [draftDurationDays, setDraftDurationDays] = useState<number>(0);
  const [draftStartDate, setDraftStartDate] = useState<string>('');
  const [showStartDateInput, setShowStartDateInput] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setProject(editingTask.project);
      setAssignee(editingTask.assignee);
      setRelatedUsers(editingTask.relatedUsers);
      setDueDate(editingTask.dueDate);
      setDueTime(editingTask.dueTime);
      setDurationDays(editingTask.durationDays ?? 0);
      setStartDate(editingTask.startDate);
      setStatus(editingTask.status);
      setPriority(editingTask.priority ?? 'normal');
      setSourceBlockId(editingTask.sourceBlockId);
      setSourceText(editingTask.sourceText);
      setSourceAnchor(editingTask.sourceAnchor);
      setSubtasks(editingTask.subtasks);
      setChecklist(editingTask.checklist);
      setTags(editingTask.tags);
      setAttachments(editingTask.attachments);
      setShowSubtaskInput(editingTask.subtasks.length > 0);
      setShowChecklistInput(editingTask.checklist.length > 0);
    } else {
      const seedTitle = initialDraft?.title?.trim() ?? '';
      setTitle(seedTitle);
      setDescription('');
      setProject(undefined);
      setAssignee(undefined);
      setRelatedUsers([]);
      setDueDate(undefined);
      setDueTime(undefined);
      setDurationDays(0);
      setStartDate(undefined);
      setStatus('in_progress');
      setPriority('normal');
      setSourceBlockId(initialDraft?.sourceBlockId);
      setSourceText(initialDraft?.sourceText?.trim() || seedTitle || undefined);
      setSourceAnchor(initialDraft?.sourceAnchor);
      setSubtasks([]);
      setChecklist([]);
      setTags([]);
      setAttachments([]);
      setShowSubtaskInput(false);
      setShowChecklistInput(false);
    }
    setTitleError('');
    setOpenPopover(null);
    setAssigneeQuery('');
    setNewSubtaskTitle('');
    setNewChecklistLabel('');
    setNewTagInput('');
  }, [isOpen, editingTask, initialDraft]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (openPopover) {
          setOpenPopover(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, openPopover, onClose]);

  if (!isOpen) return null;

  const peopleList: Array<{ id: string; name: string; avatar?: string; email: string; role?: string }> = [
    {
      id: CURRENT_USER.id,
      name: CURRENT_USER.name,
      avatar: CURRENT_USER.avatar,
      email: CURRENT_USER.email,
      role: CURRENT_USER.department,
    },
    ...TEAM_MEMBERS.filter((m) => m.email !== CURRENT_USER.email && m.name !== CURRENT_USER.name),
  ];

  const openDeadlinePopover = () => {
    const initialDate = dueDate || todayIso;
    const parsed = parseIsoDate(initialDate) ?? new Date();
    setCalYear(parsed.getFullYear());
    setCalMonth(parsed.getMonth());
    setDraftDueDate(dueDate || '');
    setDraftDueTime(dueTime || '');
    setDraftTimeEnabled(Boolean(dueTime));
    setDraftStartDate(startDate || '');
    setShowStartDateInput(Boolean(startDate));
    setDraftDurationDays(
      dueDate ? Math.max(0, diffDaysIso(startDate || todayIso, dueDate)) : durationDays,
    );
    setOpenPopover(openPopover === 'deadline' ? null : 'deadline');
  };

  const handleCalendarMonthMove = (delta: number) => {
    const d = new Date(calYear, calMonth + delta, 1);
    setCalYear(d.getFullYear());
    setCalMonth(d.getMonth());
  };

  const handlePickCalendarDate = (iso: string) => {
    setDraftDueDate(iso);
    const base = draftStartDate || todayIso;
    setDraftDurationDays(Math.max(0, diffDaysIso(base, iso)));
  };

  const handleDurationChange = (nextDays: number) => {
    const safeDays = Number.isFinite(nextDays) && nextDays >= 0 ? Math.floor(nextDays) : 0;
    setDraftDurationDays(safeDays);
    const base = draftStartDate || todayIso;
    const nextIso = addDaysIso(base, safeDays);
    setDraftDueDate(nextIso);
    const parsed = parseIsoDate(nextIso);
    if (parsed) {
      setCalYear(parsed.getFullYear());
      setCalMonth(parsed.getMonth());
    }
  };

  const handleSaveDeadline = () => {
    setDueDate(draftDueDate || undefined);
    setDueTime(draftTimeEnabled && draftDueTime ? draftDueTime : undefined);
    setDurationDays(draftDurationDays);
    setStartDate(showStartDateInput && draftStartDate ? draftStartDate : undefined);
    setOpenPopover(null);
  };

  const handleClearDeadline = () => {
    setDraftDueDate('');
    setDraftDueTime('');
    setDraftTimeEnabled(false);
    setDraftDurationDays(0);
    setDraftStartDate('');
    setShowStartDateInput(false);
    setDueDate(undefined);
    setDueTime(undefined);
    setDurationDays(0);
    setStartDate(undefined);
    setOpenPopover(null);
  };

  const handleFilesAdded = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (!files.length) return;
    const added: DocumentTaskAttachment[] = [];
    for (const file of files) {
      const attachmentId = await saveAttachment(file);
      const size =
        file.size >= 1048576
          ? `${(file.size / 1048576).toFixed(1)} MB`
          : `${Math.max(1, Math.ceil(file.size / 1024))} KB`;
      added.push({
        id: `tatt_${crypto.randomUUID()}`,
        name: file.name || 'tep-dinh-kem',
        size,
        attachmentId,
        isImage: file.type.startsWith('image/'),
      });
    }
    setAttachments((prev) => [...prev, ...added]);
  };

  const handleModalPaste = async (e: React.ClipboardEvent) => {
    const items = Array.from(e.clipboardData?.files ?? []);
    if (items.length > 0) {
      await handleFilesAdded(items);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setTitleError('Vui lòng nhập tên công việc.');
      titleInputRef.current?.focus();
      return;
    }
    onSave({
      ...(editingTask ? { id: editingTask.id } : {}),
      title: trimmed,
      description: description.trim(),
      project,
      assignee,
      relatedUsers,
      dueDate,
      dueTime,
      durationDays: dueDate ? durationDays : undefined,
      startDate,
      status,
      priority,
      sourceBlockId,
      sourceText: sourceText || trimmed,
      sourceAnchor,
      subtasks,
      checklist,
      tags,
      attachments,
    });
  };

  const calendarCells = buildMonthGrid(calYear, calMonth);
  const filteredAssignees = peopleList.filter((p) => {
    const q = assigneeQuery.trim().toLowerCase();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q);
  });

  const assigner = editingTask?.assigner ?? {
    id: CURRENT_USER.id,
    name: CURRENT_USER.name,
    avatar: CURRENT_USER.avatar,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-6 overflow-y-auto"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onPaste={handleModalPaste}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEditing ? 'Chi tiết công việc' : 'Tạo công việc'}
        data-task-modal
        className="relative w-full max-w-3xl rounded-xl bg-white text-gray-900 shadow-2xl border border-gray-200 flex flex-col max-h-[92vh]"
      >
        {/* Top bar: Project selector | Related users + More + Close */}
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3 border-b border-gray-100">
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenPopover(openPopover === 'project' ? null : 'project')}
              className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-gray-300 px-3 py-1 text-xs font-medium text-gray-600 hover:border-gray-400 hover:text-gray-900 cursor-pointer"
            >
              <span>{project || 'Chọn dự án'}</span>
            </button>
            {openPopover === 'project' && (
              <div className="absolute left-0 top-full mt-1.5 z-40 w-52 rounded-lg border border-gray-200 bg-white py-1 shadow-xl">
                {PROJECT_OPTIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setProject(item);
                      setOpenPopover(null);
                    }}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    <span>{item}</span>
                    {project === item && <Check className="h-3.5 w-3.5 text-[#00a859]" />}
                  </button>
                ))}
                {project && (
                  <button
                    type="button"
                    onClick={() => {
                      setProject(undefined);
                      setOpenPopover(null);
                    }}
                    className="w-full border-t border-gray-100 px-3 py-1.5 text-left text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    Bỏ chọn dự án
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {/* Related users picker */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenPopover(openPopover === 'related' ? null : 'related')}
                className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-800 cursor-pointer"
              >
                <span>Người liên quan</span>
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#00a859] text-[#00a859]">
                  <UserPlus className="h-3.5 w-3.5" />
                </span>
                {relatedUsers.length > 0 && (
                  <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-[#00a859]">
                    {relatedUsers.length}
                  </span>
                )}
              </button>
              {openPopover === 'related' && (
                <div className="absolute right-0 top-full mt-1.5 z-40 w-64 rounded-lg border border-gray-200 bg-white p-2 shadow-xl space-y-1 max-h-60 overflow-y-auto">
                  <div className="px-2 py-1 text-[11px] font-semibold text-gray-500">
                    Chọn người liên quan
                  </div>
                    {peopleList.map((member) => {
                      const checked = relatedUsers.includes(member.id);
                      return (
                        <button
                          key={member.email}
                        type="button"
                        onClick={() =>
                          setRelatedUsers((prev) =>
                            checked ? prev.filter((id) => id !== member.id) : [...prev, member.id],
                          )
                        }
                        className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs text-gray-700 hover:bg-gray-50 cursor-pointer"
                      >
                        <span className="truncate">{member.name}</span>
                        {checked && <Check className="h-3.5 w-3.5 shrink-0 text-[#00a859]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* More menu (status & delete) */}
            <div className="relative">
              <button
                type="button"
                aria-label="Tùy chọn công việc"
                onClick={() => setOpenPopover(openPopover === 'more' ? null : 'more')}
                className="rounded-md p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-800 cursor-pointer"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
              {openPopover === 'more' && (
                <div className="absolute right-0 top-full mt-1.5 z-40 w-48 rounded-lg border border-gray-200 bg-white py-1 shadow-xl">
                  <div className="px-3 py-1 text-[11px] font-semibold text-gray-400">
                    Tình trạng công việc
                  </div>
                  {(['todo', 'in_progress', 'done'] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        setStatus(item);
                        setOpenPopover(null);
                      }}
                      className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs text-gray-700 hover:bg-gray-50 cursor-pointer"
                    >
                      <span>{STATUS_LABELS[item]}</span>
                      {status === item && <Check className="h-3.5 w-3.5 text-[#00a859]" />}
                    </button>
                  ))}
                  {isEditing && editingTask && onDelete && (
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(editingTask.id);
                        setOpenPopover(null);
                      }}
                      className="mt-1 flex w-full items-center gap-2 border-t border-gray-100 px-3 py-1.5 text-left text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Xóa công việc</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              aria-label="Đóng"
              onClick={onClose}
              className="rounded-md p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable form body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Assigner & quick priority icons */}
          <div className="flex items-center justify-between gap-2 text-xs text-gray-600">
            <div className="flex items-center gap-2">
              <span className="text-gray-500">Người giao việc</span>
              <span className="inline-flex h-5 w-5 items-center justify-center overflow-hidden rounded-full bg-gray-200 text-[10px] font-semibold text-gray-700">
                {assigner.avatar ? (
                  <img src={assigner.avatar} alt={assigner.name} className="h-full w-full object-cover" />
                ) : (
                  assigner.name.charAt(0).toUpperCase()
                )}
              </span>
              <span className="font-medium text-gray-800">{assigner.name}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Độ ưu tiên"
                title={priority === 'high' ? 'Ưu tiên cao' : 'Bình thường'}
                onClick={() => setPriority(priority === 'high' ? 'normal' : 'high')}
                className={`rounded p-1 cursor-pointer transition-colors ${
                  priority === 'high' ? 'text-amber-500 bg-amber-50' : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                <Flag className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Trạng thái nhanh"
                title={`Tình trạng: ${STATUS_LABELS[status]}`}
                onClick={() =>
                  setStatus((prev) =>
                    prev === 'todo' ? 'in_progress' : prev === 'in_progress' ? 'done' : 'todo',
                  )
                }
                className={`rounded p-1 cursor-pointer transition-colors ${
                  status === 'done'
                    ? 'text-[#00a859] bg-emerald-50'
                    : status === 'in_progress'
                      ? 'text-[#1f59b6] bg-blue-50'
                      : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                <Zap className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Task title */}
          <div>
            <input
              ref={titleInputRef}
              type="text"
              aria-label="Tên công việc"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError) setTitleError('');
              }}
              placeholder="Nhập tên công việc..."
              className="w-full text-lg font-bold text-gray-900 placeholder:text-gray-400 focus:outline-none bg-transparent"
            />
            {titleError && <p className="mt-1 text-xs text-red-600">{titleError}</p>}
          </div>

          {/* 2-column Assignee & Deadline */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Assignee selector */}
            <div className="relative">
              <button
                type="button"
                aria-label="Chọn người thực hiện"
                onClick={() => setOpenPopover(openPopover === 'assignee' ? null : 'assignee')}
                className="flex w-full items-center gap-2.5 rounded-lg bg-gray-100/80 hover:bg-gray-100 px-3.5 py-2.5 text-left transition-colors cursor-pointer"
              >
                {assignee ? (
                  <>
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-200 text-xs font-semibold text-gray-700">
                      {assignee.avatar ? (
                        <img src={assignee.avatar} alt={assignee.name} className="h-full w-full object-cover" />
                      ) : (
                        assignee.name.charAt(0).toUpperCase()
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] text-gray-500">Người thực hiện</div>
                      <div className="truncate text-xs font-medium text-gray-900">{assignee.name}</div>
                    </div>
                  </>
                ) : (
                  <>
                    <UserCheck className="h-4 w-4 shrink-0 text-gray-400" />
                    <span className="text-xs text-gray-500">Chọn người thực hiện</span>
                  </>
                )}
              </button>

              {openPopover === 'assignee' && (
                <div className="absolute left-0 top-full mt-1.5 z-40 w-72 rounded-lg border border-gray-200 bg-white p-2 shadow-xl space-y-1.5">
                  <input
                    type="text"
                    value={assigneeQuery}
                    onChange={(e) => setAssigneeQuery(e.target.value)}
                    placeholder="Tìm người thực hiện..."
                    className="w-full rounded-md border border-gray-200 px-2.5 py-1.5 text-xs focus:border-[#00a859] focus:outline-none"
                  />
                  <div className="max-h-48 overflow-y-auto space-y-0.5">
                    {filteredAssignees.map((person) => (
                      <button
                        key={person.email}
                        type="button"
                        onClick={() => {
                          setAssignee({
                            id: person.id,
                            name: person.name,
                            avatar: person.avatar,
                            email: person.email,
                          });
                          setOpenPopover(null);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs text-gray-700 hover:bg-gray-50 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="font-medium truncate">{person.name}</div>
                          <div className="text-[11px] text-gray-400 truncate">{person.role || person.email}</div>
                        </div>
                        {assignee?.id === person.id && <Check className="h-3.5 w-3.5 shrink-0 text-[#00a859]" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Deadline selector + Calendar Popover */}
            <div className="relative">
              <button
                type="button"
                aria-label="Chọn hạn hoàn thành"
                onClick={openDeadlinePopover}
                className="flex w-full items-center gap-2.5 rounded-lg bg-gray-100/80 hover:bg-gray-100 px-3.5 py-2.5 text-left transition-colors cursor-pointer"
              >
                <Calendar className="h-4 w-4 shrink-0 text-gray-400" />
                {dueDate ? (
                  <div className="min-w-0">
                    <div className="text-[11px] text-gray-500">Hạn hoàn thành</div>
                    <div className="text-xs font-medium text-gray-900">
                      {formatTaskDateDisplay(dueDate)}
                      {dueTime ? ` ${dueTime}` : ''}
                    </div>
                  </div>
                ) : (
                  <span className="text-xs text-gray-500">Chọn hạn hoàn thành</span>
                )}
              </button>

              {openPopover === 'deadline' && (
                <div
                  data-task-deadline-popover
                  className="absolute right-0 top-full mt-1.5 z-40 w-[330px] rounded-xl border border-gray-200 bg-white p-3.5 shadow-2xl space-y-3"
                >
                  {/* Top fields: Số ngày | Hạn hoàn thành | Giờ kết thúc */}
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <label className="space-y-1">
                      <span className="block font-medium text-gray-700">Số ngày</span>
                      <input
                        type="number"
                        min={0}
                        aria-label="Số ngày"
                        value={draftDurationDays}
                        onChange={(e) => handleDurationChange(Number(e.target.value))}
                        className="w-full rounded-md border border-gray-200 px-2 py-1.5 text-xs focus:border-[#00a859] focus:outline-none"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="block font-medium text-gray-700">Hạn hoàn thành</span>
                      <input
                        type="text"
                        readOnly
                        aria-label="Hạn hoàn thành hiển thị"
                        value={draftDueDate ? formatTaskDateDisplay(draftDueDate) : ''}
                        placeholder="dd/mm/yyyy"
                        className="w-full rounded-md border border-gray-200 bg-gray-50 px-2 py-1.5 text-xs text-gray-700"
                      />
                    </label>
                    <div className="space-y-1">
                      <label className="flex items-center gap-1 font-medium text-gray-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draftTimeEnabled}
                          onChange={(e) => setDraftTimeEnabled(e.target.checked)}
                          className="rounded border-gray-300 text-[#00a859]"
                        />
                        <span>Giờ kết thúc</span>
                      </label>
                      <input
                        type="time"
                        disabled={!draftTimeEnabled}
                        aria-label="Giờ kết thúc"
                        value={draftDueTime}
                        onChange={(e) => setDraftDueTime(e.target.value)}
                        className="w-full rounded-md border border-gray-200 px-1.5 py-1.5 text-xs disabled:bg-gray-100 disabled:text-gray-400"
                      />
                    </div>
                  </div>

                  {/* Month navigation */}
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      aria-label="Tháng trước"
                      onClick={() => handleCalendarMonthMove(-1)}
                      className="rounded-md p-1 text-gray-500 hover:bg-gray-100 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="text-xs font-semibold text-gray-800">
                      Tháng {calMonth + 1}, {calYear}
                    </span>
                    <button
                      type="button"
                      aria-label="Tháng sau"
                      onClick={() => handleCalendarMonthMove(1)}
                      className="rounded-md p-1 text-gray-500 hover:bg-gray-100 cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Calendar day-of-week header & cells */}
                  <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
                    {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((dow) => (
                      <div
                        key={dow}
                        className={`py-1 font-medium ${dow === 'CN' ? 'text-red-500' : 'text-gray-500'}`}
                      >
                        {dow}
                      </div>
                    ))}
                    {calendarCells.map((cell) => {
                      const isSelected = draftDueDate === cell.iso;
                      const isToday = cell.iso === todayIso;
                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          data-calendar-date={cell.iso}
                          onClick={() => handlePickCalendarDate(cell.iso)}
                          className={`mx-auto flex h-7 w-7 items-center justify-center rounded-md text-xs transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#00a859] font-semibold text-white'
                              : isToday
                                ? 'border border-[#00a859] font-semibold text-[#00a859]'
                                : !cell.inCurrentMonth
                                  ? 'text-gray-300 hover:bg-gray-100'
                                  : cell.isSunday
                                    ? 'text-red-500 hover:bg-gray-100'
                                    : 'text-gray-700 hover:bg-gray-100'
                          }`}
                        >
                          {cell.day}
                        </button>
                      );
                    })}
                  </div>

                  {/* Start date toggle */}
                  <div className="pt-1">
                    {!showStartDateInput ? (
                      <button
                        type="button"
                        onClick={() => {
                          setShowStartDateInput(true);
                          if (!draftStartDate) setDraftStartDate(todayIso);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#00a859] hover:underline cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Thêm ngày bắt đầu</span>
                      </button>
                    ) : (
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-gray-600">Ngày bắt đầu</span>
                        <input
                          type="date"
                          aria-label="Ngày bắt đầu"
                          value={draftStartDate}
                          onChange={(e) => setDraftStartDate(e.target.value)}
                          className="rounded-md border border-gray-200 px-2 py-1 text-xs"
                        />
                      </div>
                    )}
                  </div>

                  {/* Popover footer */}
                  <div className="flex items-center justify-between border-t border-gray-100 pt-2.5">
                    <button
                      type="button"
                      onClick={handleClearDeadline}
                      className="inline-flex items-center gap-1 text-xs font-medium text-red-500 hover:text-red-600 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Xóa</span>
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setOpenPopover(null)}
                        className="rounded-md border border-gray-200 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveDeadline}
                        className="rounded-md bg-[#00a859] px-3 py-1 text-xs font-medium text-white hover:bg-[#00924d] cursor-pointer"
                      >
                        Lưu
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label htmlFor="task-desc-input" className="block text-xs font-semibold text-gray-800">
              Mô tả
            </label>
            <textarea
              id="task-desc-input"
              aria-label="Mô tả công việc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nhập mô tả công việc"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-800 placeholder:italic placeholder:text-gray-400 focus:border-[#00a859] focus:outline-none resize-y"
            />
          </div>

          {/* Source box (Nguồn) matching yellow card in screenshot */}
          {(sourceText || sourcePath) && (
            <div
              data-task-source-box
              className="rounded-lg border border-[#f5d887] bg-[#fff9e6] p-3 space-y-2"
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-800">
                <Link2 className="h-3.5 w-3.5 text-amber-600" />
                <span>Nguồn: {sourcePath}</span>
              </div>
              <button
                type="button"
                onClick={() => onJumpToSource?.(sourceBlockId)}
                className="w-full rounded-md border border-[#f5d887] bg-[#fffdf5] px-3 py-2 text-left text-xs font-medium text-[#00a859] hover:bg-white transition-colors cursor-pointer"
              >
                {sourceText || title || sourcePath}
              </button>
            </div>
          )}

          {/* Action links strip: Thêm công việc con | Thêm checklist | Gắn thẻ */}
          <div className="flex flex-wrap items-center gap-5 border-y border-gray-100 py-2.5 text-xs font-medium text-[#00a859]">
            <button
              type="button"
              onClick={() => setShowSubtaskInput((prev) => !prev)}
              className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span>Thêm công việc con</span>
            </button>

            <button
              type="button"
              onClick={() => setShowChecklistInput((prev) => !prev)}
              className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
            >
              <CheckSquare className="h-3.5 w-3.5" />
              <span>Thêm checklist</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenPopover(openPopover === 'tags' ? null : 'tags')}
                className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
              >
                <Tag className="h-3.5 w-3.5" />
                <span>Gắn thẻ</span>
              </button>
              {openPopover === 'tags' && (
                <div className="absolute left-0 top-full mt-1.5 z-40 w-60 rounded-lg border border-gray-200 bg-white p-2.5 shadow-xl space-y-2 text-gray-800">
                  <div className="flex flex-wrap gap-1.5">
                    {TAG_SUGGESTIONS.map((tag) => {
                      const active = tags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() =>
                            setTags((prev) =>
                              active ? prev.filter((t) => t !== tag) : [...prev, tag],
                            )
                          }
                          className={`rounded-full px-2 py-0.5 text-[11px] border cursor-pointer ${
                            active
                              ? 'border-[#00a859] bg-emerald-50 text-[#00a859]'
                              : 'border-gray-200 bg-gray-50 text-gray-600'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      placeholder="Thẻ mới..."
                      className="flex-1 rounded border border-gray-200 px-2 py-1 text-xs focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = newTagInput.trim();
                        if (clean && !tags.includes(clean)) setTags((prev) => [...prev, clean]);
                        setNewTagInput('');
                      }}
                      className="rounded bg-[#00a859] px-2 py-1 text-[11px] font-medium text-white cursor-pointer"
                    >
                      Thêm
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Tags list if any */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-medium text-[#00a859]"
                >
                  <span>{tag}</span>
                  <button
                    type="button"
                    aria-label={`Bỏ thẻ ${tag}`}
                    onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                    className="hover:text-emerald-900 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Subtasks list */}
          {(showSubtaskInput || subtasks.length > 0) && (
            <div className="rounded-lg border border-gray-200 p-3 space-y-2">
              <div className="text-xs font-semibold text-gray-700">Công việc con</div>
              {subtasks.map((sub) => (
                <div key={sub.id} className="flex items-center justify-between gap-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sub.completed}
                      onChange={() =>
                        setSubtasks((prev) =>
                          prev.map((s) =>
                            s.id === sub.id ? { ...s, completed: !s.completed } : s,
                          ),
                        )
                      }
                    />
                    <span className={sub.completed ? 'line-through text-gray-400' : 'text-gray-800'}>
                      {sub.title}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setSubtasks((prev) => prev.filter((s) => s.id !== sub.id))}
                    className="text-gray-400 hover:text-red-500 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const clean = newSubtaskTitle.trim();
                      if (clean) {
                        setSubtasks((prev) => [
                          ...prev,
                          { id: `sub_${crypto.randomUUID()}`, title: clean, completed: false },
                        ]);
                        setNewSubtaskTitle('');
                      }
                    }
                  }}
                  placeholder="Nhập tên công việc con..."
                  className="flex-1 rounded-md border border-gray-200 px-2.5 py-1 text-xs focus:border-[#00a859] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = newSubtaskTitle.trim();
                    if (clean) {
                      setSubtasks((prev) => [
                        ...prev,
                        { id: `sub_${crypto.randomUUID()}`, title: clean, completed: false },
                      ]);
                      setNewSubtaskTitle('');
                    }
                  }}
                  className="rounded-md border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Thêm
                </button>
              </div>
            </div>
          )}

          {/* Checklist */}
          {(showChecklistInput || checklist.length > 0) && (
            <div className="rounded-lg border border-gray-200 p-3 space-y-2">
              <div className="text-xs font-semibold text-gray-700">Checklist</div>
              {checklist.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={() =>
                        setChecklist((prev) =>
                          prev.map((c) => (c.id === item.id ? { ...c, checked: !c.checked } : c)),
                        )
                      }
                    />
                    <span className={item.checked ? 'line-through text-gray-400' : 'text-gray-800'}>
                      {item.label}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setChecklist((prev) => prev.filter((c) => c.id !== item.id))}
                    className="text-gray-400 hover:text-red-500 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newChecklistLabel}
                  onChange={(e) => setNewChecklistLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const clean = newChecklistLabel.trim();
                      if (clean) {
                        setChecklist((prev) => [
                          ...prev,
                          { id: `chk_${crypto.randomUUID()}`, label: clean, checked: false },
                        ]);
                        setNewChecklistLabel('');
                      }
                    }
                  }}
                  placeholder="Nhập mục checklist..."
                  className="flex-1 rounded-md border border-gray-200 px-2.5 py-1 text-xs focus:border-[#00a859] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = newChecklistLabel.trim();
                    if (clean) {
                      setChecklist((prev) => [
                        ...prev,
                        { id: `chk_${crypto.randomUUID()}`, label: clean, checked: false },
                      ]);
                      setNewChecklistLabel('');
                    }
                  }}
                  className="rounded-md border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Thêm
                </button>
              </div>
            </div>
          )}

          {/* Attachments */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-gray-800">Tệp đính kèm</div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) void handleFilesAdded(e.target.files);
                e.target.value = '';
              }}
            />
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files?.length) void handleFilesAdded(e.dataTransfer.files);
              }}
              className="rounded-lg border border-dashed border-gray-300 px-4 py-5 text-center text-xs text-gray-600 hover:border-[#00a859] hover:bg-gray-50/50 transition-colors cursor-pointer space-y-1.5"
            >
              <div>
                <span className="font-semibold text-[#00a859]">Chọn tệp</span> hoặc kéo và thả tệp vào đây
              </div>
              <div className="text-[11px] text-gray-400">
                <kbd className="rounded bg-gray-100 px-1.5 py-0.5 font-sans text-gray-600">Ctrl + V</kbd> để dán ảnh hoặc tải ảnh lên
              </div>
            </div>

            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs text-gray-700"
                  >
                    <Paperclip className="h-3 w-3 text-gray-400" />
                    <span className="max-w-[180px] truncate">{att.name}</span>
                    <span className="text-[10px] text-gray-400">{att.size}</span>
                    <button
                      type="button"
                      aria-label={`Xóa tệp ${att.name}`}
                      onClick={() => setAttachments((prev) => prev.filter((item) => item.id !== att.id))}
                      className="text-gray-400 hover:text-red-500 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>

        {/* Footer: Hủy | Lưu */}
        <div className="flex items-center justify-end gap-2 border-t border-gray-100 px-5 py-3 bg-white rounded-b-xl">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-200 bg-white px-5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={() => handleSubmit()}
            className="rounded-lg bg-[#00a859] px-6 py-1.5 text-xs font-semibold text-white hover:bg-[#00924d] cursor-pointer"
          >
            Lưu
          </button>
        </div>
      </div>
    </div>
  );
};
