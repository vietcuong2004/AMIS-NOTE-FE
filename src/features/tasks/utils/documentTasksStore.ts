import { useEffect, useState } from 'react';
import { memoryStorage } from '@/services/storage/memoryStorage';
import { CURRENT_USER } from '@/mocks/mockData';
import type { Block } from '@/types';
import type { CommentRange } from '@/features/comments/types/comments';
import { mapCommentAnchor } from '@/features/comments/utils/commentAnchors';

export type DocumentTaskStatus = 'todo' | 'in_progress' | 'done';

export interface DocumentTaskSubtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface DocumentTaskChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface DocumentTaskAttachment {
  id: string;
  name: string;
  size: string;
  attachmentId?: string;
  url?: string;
  isImage?: boolean;
}

export interface DocumentTaskAssignee {
  id: string;
  name: string;
  avatar?: string;
  email?: string;
}

export interface DocumentTask {
  id: string;
  documentId: string;
  title: string;
  description: string;
  project?: string;
  assignee?: DocumentTaskAssignee;
  assigner: DocumentTaskAssignee;
  relatedUsers: string[];
  dueDate?: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  durationDays?: number;
  startDate?: string; // YYYY-MM-DD
  status: DocumentTaskStatus;
  priority?: 'normal' | 'high';
  sourceBlockId?: string;
  sourceText?: string;
  sourceAnchor?: CommentRange[];
  subtasks: DocumentTaskSubtask[];
  checklist: DocumentTaskChecklistItem[];
  tags: string[];
  attachments: DocumentTaskAttachment[];
  createdAt: string;
  updatedAt: string;
}

export const DOCUMENT_TASKS_STORAGE_KEY = 'amis_note_document_tasks';

const listeners = new Set<() => void>();

const notifyListeners = () => {
  listeners.forEach((listener) => listener());
};

const readAllTasksMap = (): Record<string, DocumentTask[]> => {
  try {
    const raw = memoryStorage.getItem(DOCUMENT_TASKS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, DocumentTask[]>) : {};
  } catch {
    return {};
  }
};

const writeAllTasksMap = (map: Record<string, DocumentTask[]>) => {
  memoryStorage.setItem(DOCUMENT_TASKS_STORAGE_KEY, JSON.stringify(map));
  notifyListeners();
};

export const getDocumentTasks = (documentId: string): DocumentTask[] => {
  const map = readAllTasksMap();
  return Array.isArray(map[documentId]) ? map[documentId] : [];
};

export type CreateDocumentTaskInput = Omit<
  DocumentTask,
  'id' | 'assigner' | 'createdAt' | 'updatedAt'
> & {
  assigner?: DocumentTaskAssignee;
};

export const createDocumentTask = (input: CreateDocumentTaskInput): DocumentTask => {
  const now = new Date().toISOString();
  const task: DocumentTask = {
    ...input,
    id: `tsk_${crypto.randomUUID()}`,
    assigner: input.assigner ?? {
      id: CURRENT_USER.id,
      name: CURRENT_USER.name,
      avatar: CURRENT_USER.avatar,
      email: CURRENT_USER.email,
    },
    createdAt: now,
    updatedAt: now,
  };
  const map = readAllTasksMap();
  const existing = Array.isArray(map[input.documentId]) ? map[input.documentId] : [];
  map[input.documentId] = [...existing, task];
  writeAllTasksMap(map);
  return task;
};

export const updateDocumentTask = (
  documentId: string,
  taskId: string,
  patch: Partial<DocumentTask>,
): DocumentTask | null => {
  const map = readAllTasksMap();
  const list = Array.isArray(map[documentId]) ? map[documentId] : [];
  let updated: DocumentTask | null = null;
  map[documentId] = list.map((item) => {
    if (item.id !== taskId) return item;
    updated = { ...item, ...patch, updatedAt: new Date().toISOString() };
    return updated;
  });
  if (!updated) return null;
  writeAllTasksMap(map);
  return updated;
};

export const deleteDocumentTask = (documentId: string, taskId: string): void => {
  const map = readAllTasksMap();
  const list = Array.isArray(map[documentId]) ? map[documentId] : [];
  map[documentId] = list.filter((item) => item.id !== taskId);
  writeAllTasksMap(map);
};

export const remapDocumentTaskAnchors = (
  documentId: string,
  before: Block[],
  after: Block[],
): void => {
  if (before === after) return;
  const map = readAllTasksMap();
  const list = Array.isArray(map[documentId]) ? map[documentId] : [];
  if (!list.some((task) => task.sourceAnchor?.length)) return;
  let changed = false;
  const nextList = list.map((task) => {
    if (!task.sourceAnchor?.length) return task;
    const mapped = mapCommentAnchor(task.sourceAnchor, before, after);
    if (mapped.some((range, index) => range !== task.sourceAnchor?.[index])) {
      changed = true;
      return { ...task, sourceAnchor: mapped };
    }
    return task;
  });
  if (changed) {
    map[documentId] = nextList;
    writeAllTasksMap(map);
  }
};

export const useDocumentTasks = (documentId: string): DocumentTask[] => {
  const [tasks, setTasks] = useState<DocumentTask[]>(() => getDocumentTasks(documentId));

  useEffect(() => {
    setTasks(getDocumentTasks(documentId));
    const listener = () => {
      setTasks(getDocumentTasks(documentId));
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, [documentId]);

  return tasks;
};

export const formatTaskDateDisplay = (isoDate?: string): string => {
  if (!isoDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
};
