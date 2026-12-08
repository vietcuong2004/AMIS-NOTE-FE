import type { Block } from '@/types';
import type {
  BlockDiffEntry,
  LineDiffEntry,
  ListItemDiff,
  TableRowDiff,
  VersionComparison,
} from '../types/history';

type ListItem = NonNullable<NonNullable<Block['properties']>['listItems']>[number];

/** Compute longest-common-subsequence match pairs between two arrays by key. */
function lcsMatches<T>(a: T[], b: T[], keyOf: (item: T) => string): Array<[number, number]> {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i -= 1) {
    const ka = keyOf(a[i]);
    for (let j = n - 1; j >= 0; j -= 1) {
      dp[i][j] = ka === keyOf(b[j])
        ? 1 + dp[i + 1][j + 1]
        : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const pairs: Array<[number, number]> = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (keyOf(a[i]) === keyOf(b[j])) {
      pairs.push([i, j]);
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i += 1;
    } else {
      j += 1;
    }
  }
  return pairs;
}

export function diffLines(prevText: string, nextText: string): LineDiffEntry[] {
  const a = prevText.split('\n');
  const b = nextText.split('\n');
  const pairs = lcsMatches(a, b, line => line);
  const out: LineDiffEntry[] = [];
  let i = 0;
  let j = 0;
  for (const [mi, mj] of [...pairs, [a.length, b.length] as [number, number]]) {
    while (i < mi) {
      out.push({ kind: 'removed', text: a[i] });
      i += 1;
    }
    while (j < mj) {
      out.push({ kind: 'added', text: b[j] });
      j += 1;
    }
    if (mi < a.length && mj < b.length) {
      out.push({ kind: 'equal', text: b[mj] });
      i += 1;
      j += 1;
    }
  }
  return out;
}

function normalizeListItems(block: Block): ListItem[] {
  if (block.properties?.listItems?.length) return block.properties.listItems;
  if (!block.content && block.properties?.placeholder) return [];
  return block.content
    ? [{ id: `${block.id}-0`, content: block.content, checked: block.properties?.checked }]
    : [];
}

function diffListItems(prevBlock: Block, nextBlock: Block): ListItemDiff[] {
  const prevItems = normalizeListItems(prevBlock);
  const nextItems = normalizeListItems(nextBlock);
  const pairs = lcsMatches(prevItems, nextItems, item => item.id);
  const out: ListItemDiff[] = [];
  let i = 0;
  let j = 0;

  for (const [mi, mj] of [...pairs, [prevItems.length, nextItems.length] as [number, number]]) {
    // Pair unmatched items at matching relative indices when their text is similar or sequential
    const removedSlice = prevItems.slice(i, mi);
    const addedSlice = nextItems.slice(j, mj);
    const paired = Math.min(removedSlice.length, addedSlice.length);
    for (let k = 0; k < paired; k += 1) {
      const prevItem = removedSlice[k];
      const nextItem = addedSlice[k];
      if (prevItem.content === nextItem.content && !!prevItem.checked === !!nextItem.checked && (prevItem.level ?? 1) === (nextItem.level ?? 1)) {
        out.push({ id: nextItem.id, status: 'equal', content: nextItem.content, checked: nextItem.checked, level: nextItem.level });
      } else {
        out.push({
          id: nextItem.id,
          status: 'updated',
          content: nextItem.content,
          previousContent: prevItem.content !== nextItem.content ? prevItem.content : undefined,
          checked: nextItem.checked,
          level: nextItem.level,
        });
      }
    }
    for (let k = paired; k < removedSlice.length; k += 1) {
      out.push({ id: removedSlice[k].id, status: 'removed', content: removedSlice[k].content, checked: removedSlice[k].checked, level: removedSlice[k].level });
    }
    for (let k = paired; k < addedSlice.length; k += 1) {
      out.push({ id: addedSlice[k].id, status: 'added', content: addedSlice[k].content, checked: addedSlice[k].checked, level: addedSlice[k].level });
    }

    if (mi < prevItems.length && mj < nextItems.length) {
      const prevItem = prevItems[mi];
      const nextItem = nextItems[mj];
      const same = prevItem.content === nextItem.content && !!prevItem.checked === !!nextItem.checked && (prevItem.level ?? 1) === (nextItem.level ?? 1);
      out.push({
        id: nextItem.id,
        status: same ? 'equal' : 'updated',
        content: nextItem.content,
        previousContent: prevItem.content !== nextItem.content ? prevItem.content : undefined,
        checked: nextItem.checked,
        level: nextItem.level,
      });
    }
    i = mi + 1;
    j = mj + 1;
  }

  return out;
}

function rowKey(row: string[]): string {
  return JSON.stringify(row);
}

function diffTableRows(prevBlock: Block, nextBlock: Block): TableRowDiff[] {
  const prevRows = prevBlock.properties?.tableData?.rows ?? [];
  const nextRows = nextBlock.properties?.tableData?.rows ?? [];
  const pairs = lcsMatches(prevRows, nextRows, rowKey);
  const out: TableRowDiff[] = [];
  let i = 0;
  let j = 0;

  for (const [mi, mj] of [...pairs, [prevRows.length, nextRows.length] as [number, number]]) {
    const removedSlice = prevRows.slice(i, mi);
    const addedSlice = nextRows.slice(j, mj);
    const paired = Math.min(removedSlice.length, addedSlice.length);
    for (let k = 0; k < paired; k += 1) {
      out.push({ status: 'updated', cells: addedSlice[k], previousCells: removedSlice[k] });
    }
    for (let k = paired; k < removedSlice.length; k += 1) {
      out.push({ status: 'removed', cells: removedSlice[k] });
    }
    for (let k = paired; k < addedSlice.length; k += 1) {
      out.push({ status: 'added', cells: addedSlice[k] });
    }
    if (mi < prevRows.length && mj < nextRows.length) {
      out.push({ status: 'equal', cells: nextRows[mj] });
    }
    i = mi + 1;
    j = mj + 1;
  }
  return out;
}

function isBlockContentEqual(a: Block, b: Block): boolean {
  return a.type === b.type && a.content === b.content && JSON.stringify(a.properties ?? {}) === JSON.stringify(b.properties ?? {});
}

const LINE_DIFF_TYPES = new Set(['paragraph', 'h1', 'h2', 'h3', 'h4', 'quote', 'callout', 'code', 'toggle']);
const LIST_TYPES = new Set(['bullet', 'numbered', 'checklist']);

function buildUpdatedBlockDiff(prevBlock: Block, nextBlock: Block): BlockDiffEntry {
  if (isBlockContentEqual(prevBlock, nextBlock)) {
    return { key: nextBlock.id, status: 'equal', block: nextBlock, hasChange: false };
  }

  if (LIST_TYPES.has(nextBlock.type) && LIST_TYPES.has(prevBlock.type)) {
    const listDiffs = diffListItems(prevBlock, nextBlock);
    const hasChange = listDiffs.some(item => item.status !== 'equal');
    return {
      key: nextBlock.id,
      status: hasChange ? 'updated' : 'equal',
      block: nextBlock,
      previousBlock: prevBlock,
      listDiffs,
      hasChange,
    };
  }

  if (nextBlock.type === 'table' && prevBlock.type === 'table') {
    const headersChanged = JSON.stringify(prevBlock.properties?.tableData?.headers ?? []) !== JSON.stringify(nextBlock.properties?.tableData?.headers ?? []);
    const tableRowDiffs = diffTableRows(prevBlock, nextBlock);
    const hasChange = headersChanged || tableRowDiffs.some(row => row.status !== 'equal');
    return {
      key: nextBlock.id,
      status: hasChange ? 'updated' : 'equal',
      block: nextBlock,
      previousBlock: prevBlock,
      tableRowDiffs,
      hasChange,
    };
  }

  if (LINE_DIFF_TYPES.has(nextBlock.type) && LINE_DIFF_TYPES.has(prevBlock.type)) {
    const lineDiffs = diffLines(prevBlock.content, nextBlock.content);
    const hasLineChange = lineDiffs.some(line => line.kind !== 'equal');
    return {
      key: nextBlock.id,
      status: 'updated',
      block: nextBlock,
      previousBlock: prevBlock,
      lineDiffs: hasLineChange ? lineDiffs : undefined,
      hasChange: true,
    };
  }

  return {
    key: nextBlock.id,
    status: 'updated',
    block: nextBlock,
    previousBlock: prevBlock,
    hasChange: true,
  };
}

export function compareDocumentVersions(
  current: { title: string; blocks: Block[] },
  previous?: { title: string; blocks: Block[] },
): VersionComparison {
  if (!previous) {
    const blocks: BlockDiffEntry[] = current.blocks.map(block => ({
      key: block.id,
      status: 'added',
      block,
      hasChange: true,
    }));
    const titleStatus = current.title ? 'updated' : 'equal';
    const addedCount = blocks.length + (titleStatus === 'updated' ? 1 : 0);
    return {
      titleStatus,
      title: current.title,
      blocks,
      addedCount,
      removedCount: 0,
      updatedCount: 0,
      totalChanges: addedCount,
    };
  }

  const titleStatus = previous.title === current.title ? 'equal' : 'updated';
  const pairs = lcsMatches(previous.blocks, current.blocks, block => block.id);
  const blocks: BlockDiffEntry[] = [];
  let i = 0;
  let j = 0;

  for (const [mi, mj] of [...pairs, [previous.blocks.length, current.blocks.length] as [number, number]]) {
    while (i < mi) {
      const removed = previous.blocks[i];
      blocks.push({
        key: `removed_${removed.id}_${i}`,
        status: 'removed',
        block: removed,
        hasChange: true,
      });
      i += 1;
    }
    while (j < mj) {
      const added = current.blocks[j];
      blocks.push({
        key: added.id,
        status: 'added',
        block: added,
        hasChange: true,
      });
      j += 1;
    }
    if (mi < previous.blocks.length && mj < current.blocks.length) {
      blocks.push(buildUpdatedBlockDiff(previous.blocks[mi], current.blocks[mj]));
      i += 1;
      j += 1;
    }
  }

  let addedCount = 0;
  let removedCount = 0;
  let updatedCount = titleStatus === 'updated' ? 1 : 0;

  for (const entry of blocks) {
    if (!entry.hasChange) continue;
    if (entry.status === 'added') {
      addedCount += 1;
    } else if (entry.status === 'removed') {
      removedCount += 1;
    } else if (entry.listDiffs) {
      for (const item of entry.listDiffs) {
        if (item.status === 'added') addedCount += 1;
        else if (item.status === 'removed') removedCount += 1;
        else if (item.status === 'updated') updatedCount += 1;
      }
    } else if (entry.tableRowDiffs) {
      let countedRow = false;
      for (const row of entry.tableRowDiffs) {
        if (row.status === 'added') { addedCount += 1; countedRow = true; }
        else if (row.status === 'removed') { removedCount += 1; countedRow = true; }
        else if (row.status === 'updated') { updatedCount += 1; countedRow = true; }
      }
      if (!countedRow) updatedCount += 1;
    } else if (entry.lineDiffs) {
      for (const line of entry.lineDiffs) {
        if (line.kind === 'added') addedCount += 1;
        else if (line.kind === 'removed') removedCount += 1;
      }
    } else {
      updatedCount += 1;
    }
  }

  return {
    titleStatus,
    previousTitle: titleStatus === 'updated' ? previous.title : undefined,
    title: current.title,
    blocks,
    addedCount,
    removedCount,
    updatedCount,
    totalChanges: addedCount + removedCount + updatedCount,
  };
}
