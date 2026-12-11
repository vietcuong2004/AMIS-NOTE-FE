import type { Document } from '@/types';

export const MIND_MAP_DOCUMENTS_KEY = 'misa_mind_map_documents_v3';
const LEGACY_MIND_MAP_KEYS = ['misa_mind_map_documents_v1', 'misa_mind_map_documents_v2'];

export function documentHasMindMap(document: Document) {
  return Array.isArray(document.blocks) && document.blocks.some(block => block?.type === 'mind_map' && block.properties?.mindMap);
}

export function readSavedMindMapDocuments(): Document[] {
  try {
    if (typeof window === 'undefined') return [];
    LEGACY_MIND_MAP_KEYS.forEach(key => window.localStorage.removeItem(key));
    const saved = JSON.parse(window.localStorage.getItem(MIND_MAP_DOCUMENTS_KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter(doc => typeof doc?.id === 'string' && documentHasMindMap(doc)) : [];
  } catch {
    return [];
  }
}

export function persistMindMapChanges(before: Document[], after: Document[]) {
  const oldSnapshots = new Map(before.filter(documentHasMindMap).map(doc => [doc.id, JSON.stringify(doc)]));
  const nextMaps = new Map(after.filter(documentHasMindMap).map(doc => [doc.id, doc]));
  const removed = [...oldSnapshots.keys()].filter(id => !nextMaps.has(id));
  const changed = [...nextMaps.values()].filter(doc => oldSnapshots.get(doc.id) !== JSON.stringify(doc));
  if (!removed.length && !changed.length) return;

  try {
    if (typeof window === 'undefined') return;
    const saved = new Map(readSavedMindMapDocuments().map(doc => [doc.id, doc]));
    removed.forEach(id => saved.delete(id));
    changed.forEach(doc => saved.set(doc.id, doc));
    if (saved.size) window.localStorage.setItem(MIND_MAP_DOCUMENTS_KEY, JSON.stringify([...saved.values()]));
    else window.localStorage.removeItem(MIND_MAP_DOCUMENTS_KEY);
  } catch (error) {
    console.warn('Không lưu được sơ đồ tư duy vào bộ nhớ trình duyệt:', error);
  }
}
