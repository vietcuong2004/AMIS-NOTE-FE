import { createContext } from 'react';
import type { CommentRange } from '@/features/comments/types/comments';
import type { DocumentTaskStatus } from '../utils/documentTasksStore';

export interface TaskHighlight extends CommentRange {
  taskId: string;
  title: string;
  tooltip: string;
  status: DocumentTaskStatus;
  active: boolean;
}

export const TaskHighlights = createContext<{
  ranges: TaskHighlight[];
  allowReadOnlySelection: boolean;
  onActivate: (ids: string[]) => void;
} | null>(null);
