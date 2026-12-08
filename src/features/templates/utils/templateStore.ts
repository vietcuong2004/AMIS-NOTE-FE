import { useEffect, useState } from 'react';
import { CURRENT_USER, TEMPLATES } from '@/mocks/mockData';
import { memoryStorage } from '@/services/storage/memoryStorage';
import type { Block, DocumentType, SpaceType } from '@/types';
import type { CustomNoteTemplate, NoteTemplateItem } from '../types/templates';

const CUSTOM_TEMPLATES_KEY = 'misa_custom_note_templates_v1';
const listeners = new Set<() => void>();

function notifyListeners(): void {
  listeners.forEach(listener => listener());
}

export function subscribeTemplates(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function cloneTemplateBlocks(blocks: Block[]): Block[] {
  return blocks.map(original => {
    const block = structuredClone(original);
    block.id = `blk_${crypto.randomUUID()}`;
    if (block.properties?.listItems) {
      block.properties.listItems = block.properties.listItems.map(item => ({
        ...item,
        id: `list_${crypto.randomUUID()}`,
      }));
    }
    if (block.properties?.agenda) {
      block.properties.agenda = block.properties.agenda.map(item => ({
        ...item,
        id: `agenda_${crypto.randomUUID()}`,
      }));
    }
    if (block.properties?.actionItems) {
      block.properties.actionItems = block.properties.actionItems.map(item => ({
        ...item,
        id: `action_${crypto.randomUUID()}`,
      }));
    }
    return block;
  });
}

export function getCustomTemplates(): CustomNoteTemplate[] {
  try {
    const raw = memoryStorage.getItem(CUSTOM_TEMPLATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCustomTemplates(templates: CustomNoteTemplate[]): void {
  if (templates.length) {
    memoryStorage.setItem(CUSTOM_TEMPLATES_KEY, JSON.stringify(templates));
  } else {
    memoryStorage.removeItem(CUSTOM_TEMPLATES_KEY);
  }
  notifyListeners();
}

export function toNoteTemplateItem(custom: CustomNoteTemplate): NoteTemplateItem {
  return {
    id: custom.id,
    title: custom.title,
    description: custom.description,
    type: custom.type,
    space: custom.space,
    icon: custom.icon,
    tags: custom.tags,
    isCustom: true,
    author: custom.author,
    createdAt: custom.createdAt,
    updatedAt: custom.updatedAt,
    createBlocks: () => cloneTemplateBlocks(custom.blocks),
  };
}

export function getAllNoteTemplates(): NoteTemplateItem[] {
  const customItems = getCustomTemplates().map(toNoteTemplateItem);
  return [...customItems, ...TEMPLATES];
}

export function findNoteTemplateById(id: string): NoteTemplateItem | undefined {
  return getAllNoteTemplates().find(template => template.id === id);
}

export function createCustomTemplate(input: {
  title: string;
  description?: string;
  icon?: string;
  type?: DocumentType;
  space: SpaceType;
  tags?: string[];
  blocks: Block[];
}): CustomNoteTemplate {
  const now = new Date().toISOString();
  const cleanTitle = input.title.trim() || 'Mẫu ghi chú mới';
  const cleanDescription = input.description?.trim() || 'Mẫu ghi chú tự thiết kế để dùng lại nhanh chóng.';
  const cleanTags = (input.tags?.length ? input.tags : [input.space === 'personal' ? 'Mẫu cá nhân' : 'Mẫu công ty'])
    .map(tag => tag.trim())
    .filter(Boolean);
  const safeBlocks = input.blocks.length
    ? cloneTemplateBlocks(input.blocks)
    : [{ id: `blk_${crypto.randomUUID()}`, type: 'paragraph' as const, content: '' }];

  const created: CustomNoteTemplate = {
    id: `tpl_custom_${crypto.randomUUID()}`,
    title: cleanTitle,
    description: cleanDescription,
    icon: input.icon || '📄',
    type: input.type || 'note',
    space: input.space,
    tags: Array.from(new Set(cleanTags)),
    blocks: safeBlocks,
    isCustom: true,
    author: { id: CURRENT_USER.id, name: CURRENT_USER.name },
    createdAt: now,
    updatedAt: now,
  };

  saveCustomTemplates([created, ...getCustomTemplates()]);
  return created;
}

export function updateCustomTemplate(
  id: string,
  patch: Partial<Pick<CustomNoteTemplate, 'title' | 'description' | 'icon' | 'type' | 'space' | 'tags' | 'blocks'>>,
): CustomNoteTemplate | null {
  const current = getCustomTemplates();
  const existing = current.find(item => item.id === id);
  if (!existing) return null;

  const updated: CustomNoteTemplate = {
    ...existing,
    ...patch,
    title: (patch.title ?? existing.title).trim() || existing.title,
    description: (patch.description ?? existing.description).trim() || existing.description,
    tags: patch.tags ? Array.from(new Set(patch.tags.map(t => t.trim()).filter(Boolean))) : existing.tags,
    blocks: patch.blocks ? cloneTemplateBlocks(patch.blocks) : existing.blocks,
    updatedAt: new Date().toISOString(),
  };

  saveCustomTemplates(current.map(item => (item.id === id ? updated : item)));
  return updated;
}

export function duplicateTemplateAsCustom(id: string): CustomNoteTemplate | null {
  const source = findNoteTemplateById(id);
  if (!source) return null;
  return createCustomTemplate({
    title: `Bản sao của ${source.title}`,
    description: source.description,
    icon: source.icon,
    type: source.type,
    space: source.space,
    tags: [...source.tags],
    blocks: source.createBlocks(),
  });
}

export function deleteCustomTemplate(id: string): boolean {
  const current = getCustomTemplates();
  const next = current.filter(item => item.id !== id);
  if (next.length === current.length) return false;
  saveCustomTemplates(next);
  return true;
}

export function useNoteTemplates(): NoteTemplateItem[] {
  const [templates, setTemplates] = useState<NoteTemplateItem[]>(() => getAllNoteTemplates());
  useEffect(() => {
    setTemplates(getAllNoteTemplates());
    return subscribeTemplates(() => setTemplates(getAllNoteTemplates()));
  }, []);
  return templates;
}
