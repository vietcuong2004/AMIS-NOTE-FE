import type { Block } from '@/types';

export interface HistoryAuthor {
  id: string;
  name: string;
  color: string;
}

export interface DocumentVersion {
  id: string;
  documentId: string;
  title: string;
  blocks: Block[];
  createdAt: string;
  author: HistoryAuthor;
  isRestored?: boolean;
  restoredFromAt?: string;
}

export type DiffStatus = 'equal' | 'added' | 'removed' | 'updated';

export interface LineDiffEntry {
  kind: 'equal' | 'added' | 'removed';
  text: string;
}

export interface ListItemDiff {
  id: string;
  status: DiffStatus;
  content: string;
  previousContent?: string;
  checked?: boolean;
  level?: number;
}

export interface TableRowDiff {
  status: DiffStatus;
  cells: string[];
  previousCells?: string[];
}

export interface BlockDiffEntry {
  key: string;
  status: DiffStatus;
  block: Block;
  previousBlock?: Block;
  lineDiffs?: LineDiffEntry[];
  listDiffs?: ListItemDiff[];
  tableRowDiffs?: TableRowDiff[];
  hasChange: boolean;
}

export interface VersionComparison {
  titleStatus: 'equal' | 'updated';
  previousTitle?: string;
  title: string;
  blocks: BlockDiffEntry[];
  addedCount: number;
  removedCount: number;
  updatedCount: number;
  totalChanges: number;
}
