import { CURRENT_USER, INITIAL_DOCUMENTS, TEAM_MEMBERS } from '@/mocks/mockData';
import { memoryStorage } from '@/services/storage/memoryStorage';
import type { Block, Document } from '@/types';
import type { DocumentVersion, HistoryAuthor } from '../types/history';

const HISTORY_KEY_PREFIX = 'misa_document_history_';
const INITIAL_DOC_IDS = new Set(INITIAL_DOCUMENTS.map(doc => doc.id));

const AUTHOR_COLORS = ['#0f9d58', '#1a73e8', '#9334e6', '#e37400', '#d93025', '#00897b'];

export function getAuthorColor(authorId: string): string {
  let hash = 0;
  for (let i = 0; i < authorId.length; i += 1) {
    hash = (hash * 31 + authorId.charCodeAt(i)) >>> 0;
  }
  return AUTHOR_COLORS[hash % AUTHOR_COLORS.length];
}

export function toHistoryAuthor(author: { id: string; name: string }): HistoryAuthor {
  return {
    id: author.id,
    name: author.name,
    color: getAuthorColor(author.id),
  };
}

export function currentHistoryAuthor(): HistoryAuthor {
  return toHistoryAuthor({ id: CURRENT_USER.id, name: CURRENT_USER.name });
}

const vnDateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const vnDayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function vnParts(value: string | number | Date) {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  const parts = Object.fromEntries(vnDateTimeFormatter.formatToParts(date).map(part => [part.type, part.value]));
  return parts;
}

export function formatHistoryDateTime(value: string): string {
  const parts = vnParts(value);
  if (!parts) return '—';
  return `${parts.hour}:${parts.minute}, ${parts.day}/${parts.month}/${parts.year}`;
}

export function formatHistoryGroupLabel(value: string, now = new Date()): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Khác';
  const targetDay = vnDayFormatter.format(date);
  const todayDay = vnDayFormatter.format(now);
  if (targetDay === todayDay) return 'Hôm nay';
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  if (targetDay === vnDayFormatter.format(yesterday)) return 'Hôm qua';
  const parts = vnParts(date);
  return parts ? `${parts.day}/${parts.month}/${parts.year}` : targetDay;
}

function isSameDocumentSnapshot(
  a: { title: string; blocks: Block[] },
  b: { title: string; blocks: Block[] },
): boolean {
  return a.title === b.title && JSON.stringify(a.blocks) === JSON.stringify(b.blocks);
}

function pickCollaborators(doc: Document): HistoryAuthor[] {
  const baseAuthor = toHistoryAuthor({ id: doc.author.id, name: doc.author.name });
  const others = TEAM_MEMBERS
    .filter(member => member.name !== doc.author.name)
    .map(member => toHistoryAuthor({ id: member.id, name: member.name }));
  return [baseAuthor, ...others.slice(0, 2)];
}

function mutateBlockTextForHistory(block: Block, suffix: string): Block {
  const copy = structuredClone(block);
  if (copy.properties?.listItems?.length) {
    const first = copy.properties.listItems[0];
    copy.properties.listItems[0] = {
      ...first,
      content: first.content ? `${first.content}${suffix}` : 'Nội dung nháp ban đầu cần rà soát',
    };
    copy.content = copy.properties.listItems.map(item => item.content).join('\n');
    return copy;
  }
  if (copy.type === 'table' && copy.properties?.tableData?.rows.length) {
    const firstRow = [...copy.properties.tableData.rows[0]];
    firstRow[firstRow.length - 1] = `${firstRow[firstRow.length - 1] || 'Chờ cập nhật'}${suffix}`;
    copy.properties.tableData = {
      ...copy.properties.tableData,
      rows: [firstRow, ...copy.properties.tableData.rows.slice(1)],
    };
    return copy;
  }
  copy.content = copy.content ? `${copy.content}${suffix}` : 'Nội dung nháp ban đầu';
  return copy;
}

function findEditableBlockIndex(blocks: Block[]): number {
  return blocks.findIndex(block =>
    ['paragraph', 'h2', 'h3', 'bullet', 'numbered', 'checklist', 'callout', 'quote'].includes(block.type)
    && (block.content.trim().length > 0 || (block.properties?.listItems?.some(item => item.content.trim().length > 0) ?? false)),
  );
}

function seedVersionsForDocument(doc: Document): DocumentVersion[] {
  const createdMs = Date.parse(doc.createdAt) || Date.now() - 3 * 24 * 60 * 60 * 1000;
  const updatedMs = Math.max(createdMs + 60 * 60 * 1000, Date.parse(doc.updatedAt) || Date.now());
  const collaborators = pickCollaborators(doc);
  const firstAuthor = collaborators[0];
  const secondAuthor = collaborators[1] ?? collaborators[0];
  const thirdAuthor = collaborators[2] ?? secondAuthor;

  const isBrandNewEmpty = !INITIAL_DOC_IDS.has(doc.id) && doc.blocks.every(block =>
    !block.content.trim()
    && !(block.properties?.listItems?.some(item => item.content.trim()) ?? false)
    && !(block.properties?.tableData?.rows.some(row => row.some(cell => cell.trim())) ?? false)
    && !block.properties?.mindMap
    && !block.properties?.spreadsheet,
  );

  if (isBrandNewEmpty) {
    return [
      {
        id: `ver_${doc.id}_init`,
        documentId: doc.id,
        title: doc.title,
        blocks: structuredClone(doc.blocks),
        createdAt: new Date(createdMs).toISOString(),
        author: firstAuthor,
      },
    ];
  }

  // Construct 2 realistic historical snapshots leading up to the current live document.
  const currentBlocks = structuredClone(doc.blocks);
  const draftNoteV1: Block = {
    id: `hist_draft_${doc.id}_v1`,
    type: 'paragraph',
    content: '[Bản nháp ban đầu] Cần bổ sung số liệu chi tiết và phân công người phụ trách.',
  };
  const draftNoteV2: Block = {
    id: `hist_draft_${doc.id}_v2`,
    type: 'paragraph',
    content: '[Ghi chú rà soát] Đã đối chiếu số liệu sơ bộ, chờ xác nhận trước khi chốt bản cuối.',
  };

  const editableIdx = findEditableBlockIndex(currentBlocks);
  const v1CoreCount = currentBlocks.length > 2 ? Math.max(1, Math.ceil(currentBlocks.length * 0.6)) : currentBlocks.length;
  const v1Blocks = structuredClone(currentBlocks.slice(0, v1CoreCount));
  if (editableIdx >= 0 && editableIdx < v1Blocks.length) {
    v1Blocks[editableIdx] = mutateBlockTextForHistory(v1Blocks[editableIdx], ' (dự thảo)');
  }
  v1Blocks.push(draftNoteV1);

  const v2CoreCount = currentBlocks.length > 1 ? Math.max(v1CoreCount, currentBlocks.length - 1) : currentBlocks.length;
  const v2Blocks = structuredClone(currentBlocks.slice(0, v2CoreCount));
  const secondEditableIdx = v2Blocks.findIndex((block, idx) =>
    idx !== editableIdx
    && ['paragraph', 'bullet', 'numbered', 'checklist', 'callout'].includes(block.type)
    && (block.content.trim().length > 0 || (block.properties?.listItems?.some(item => item.content.trim().length > 0) ?? false)),
  );
  if (secondEditableIdx >= 0) {
    v2Blocks[secondEditableIdx] = mutateBlockTextForHistory(v2Blocks[secondEditableIdx], ' [đã cập nhật nháp]');
  }
  v2Blocks.push(draftNoteV2);

  const midMs = Math.min(updatedMs - 30 * 60 * 1000, Math.round(createdMs + (updatedMs - createdMs) * 0.55));
  const safeMidMs = midMs > createdMs ? midMs : createdMs + 15 * 60 * 1000;
  const safeUpdatedMs = updatedMs > safeMidMs ? updatedMs : safeMidMs + 20 * 60 * 1000;

  // Stored newest-first
  return [
    {
      id: `ver_${doc.id}_3`,
      documentId: doc.id,
      title: doc.title,
      blocks: currentBlocks,
      createdAt: new Date(safeUpdatedMs).toISOString(),
      author: thirdAuthor,
    },
    {
      id: `ver_${doc.id}_2`,
      documentId: doc.id,
      title: doc.title,
      blocks: v2Blocks,
      createdAt: new Date(safeMidMs).toISOString(),
      author: secondAuthor,
    },
    {
      id: `ver_${doc.id}_1`,
      documentId: doc.id,
      title: doc.title,
      blocks: v1Blocks,
      createdAt: new Date(createdMs).toISOString(),
      author: firstAuthor,
    },
  ];
}

function readStoredVersions(documentId: string): DocumentVersion[] | null {
  try {
    const raw = memoryStorage.getItem(`${HISTORY_KEY_PREFIX}${documentId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredVersions(documentId: string, versions: DocumentVersion[]): void {
  memoryStorage.setItem(`${HISTORY_KEY_PREFIX}${documentId}`, JSON.stringify(versions));
}

export function getDocumentVersions(doc: Document): DocumentVersion[] {
  const existing = readStoredVersions(doc.id);
  if (existing && existing.length > 0) {
    return existing;
  }
  const seeded = seedVersionsForDocument(doc);
  writeStoredVersions(doc.id, seeded);
  return seeded;
}

export function initializeDocumentHistory(doc: Document): DocumentVersion[] {
  const existing = readStoredVersions(doc.id);
  if (existing && existing.length > 0) return existing;
  const initial: DocumentVersion[] = [
    {
      id: `ver_${crypto.randomUUID()}`,
      documentId: doc.id,
      title: doc.title,
      blocks: structuredClone(doc.blocks),
      createdAt: doc.createdAt || new Date().toISOString(),
      author: toHistoryAuthor({ id: doc.author.id, name: doc.author.name }),
    },
  ];
  writeStoredVersions(doc.id, initial);
  return initial;
}

export function recordDocumentVersion(
  doc: Document,
  author: HistoryAuthor = currentHistoryAuthor(),
  options: { coalesceMs?: number; isRestored?: boolean; restoredFromAt?: string } = {},
): DocumentVersion[] {
  const currentVersions = getDocumentVersions(doc);
  const latest = currentVersions[0];
  const snapshot = { title: doc.title, blocks: structuredClone(doc.blocks) };

  if (latest && isSameDocumentSnapshot(latest, snapshot) && !options.isRestored) {
    return currentVersions;
  }

  const nowIso = new Date().toISOString();
  const canCoalesce =
    !!options.coalesceMs
    && !options.isRestored
    && currentVersions.length >= 2
    && latest
    && latest.author.id === author.id
    && Date.now() - Date.parse(latest.createdAt) < options.coalesceMs;

  if (canCoalesce && latest) {
    const updatedLatest: DocumentVersion = {
      ...latest,
      title: snapshot.title,
      blocks: snapshot.blocks,
      createdAt: nowIso,
    };
    const next = [updatedLatest, ...currentVersions.slice(1)];
    writeStoredVersions(doc.id, next);
    return next;
  }

  const nextVersion: DocumentVersion = {
    id: `ver_${crypto.randomUUID()}`,
    documentId: doc.id,
    title: snapshot.title,
    blocks: snapshot.blocks,
    createdAt: nowIso,
    author,
    ...(options.isRestored ? { isRestored: true, restoredFromAt: options.restoredFromAt } : {}),
  };
  const next = [nextVersion, ...currentVersions];
  writeStoredVersions(doc.id, next);
  return next;
}
