import type { Block, DocumentType, SpaceType } from '@/types';

export interface NoteTemplateItem {
  id: string;
  title: string;
  description: string;
  type: DocumentType;
  space: SpaceType;
  icon: string;
  tags: string[];
  createBlocks: () => Block[];
  isCustom?: boolean;
  author?: {
    id: string;
    name: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomNoteTemplate {
  id: string;
  title: string;
  description: string;
  type: DocumentType;
  space: SpaceType;
  icon: string;
  tags: string[];
  blocks: Block[];
  isCustom: true;
  author: {
    id: string;
    name: string;
  };
  createdAt: string;
  updatedAt: string;
}
