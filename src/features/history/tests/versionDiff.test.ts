import assert from 'node:assert/strict';
import test from 'node:test';
import type { Block } from '@/types';
import { compareDocumentVersions, diffLines } from '../utils/versionDiff';

test('diffLines detects added, removed and unchanged lines', () => {
  const result = diffLines('Dòng 1\nDòng cũ\nDòng 3', 'Dòng 1\nDòng mới\nDòng 3\nDòng thêm');
  assert.deepEqual(result, [
    { kind: 'equal', text: 'Dòng 1' },
    { kind: 'removed', text: 'Dòng cũ' },
    { kind: 'added', text: 'Dòng mới' },
    { kind: 'equal', text: 'Dòng 3' },
    { kind: 'added', text: 'Dòng thêm' },
  ]);
});

test('compareDocumentVersions identifies added, removed and updated blocks, list items and table rows', () => {
  const prevBlocks: Block[] = [
    { id: 'b1', type: 'paragraph', content: 'Nội dung giữ nguyên' },
    { id: 'b2', type: 'paragraph', content: 'Đoạn văn sẽ bị xóa' },
    {
      id: 'b3',
      type: 'bullet',
      content: 'Mục cũ\nMục giữ',
      properties: {
        listItems: [
          { id: 'i1', content: 'Mục cũ' },
          { id: 'i2', content: 'Mục giữ' },
        ],
      },
    },
    {
      id: 'b4',
      type: 'table',
      content: '',
      properties: {
        tableData: {
          headers: ['Cột A', 'Cột B'],
          rows: [['A1', 'B1']],
        },
      },
    },
  ];

  const nextBlocks: Block[] = [
    { id: 'b1', type: 'paragraph', content: 'Nội dung giữ nguyên' },
    {
      id: 'b3',
      type: 'bullet',
      content: 'Mục mới\nMục giữ\nMục thêm',
      properties: {
        listItems: [
          { id: 'i1', content: 'Mục mới' },
          { id: 'i2', content: 'Mục giữ' },
          { id: 'i3', content: 'Mục thêm' },
        ],
      },
    },
    {
      id: 'b4',
      type: 'table',
      content: '',
      properties: {
        tableData: {
          headers: ['Cột A', 'Cột B'],
          rows: [['A1', 'B1'], ['A2', 'B2']],
        },
      },
    },
    { id: 'b5', type: 'paragraph', content: 'Đoạn mới thêm cuối tài liệu' },
  ];

  const comparison = compareDocumentVersions(
    { title: 'Tiêu đề mới', blocks: nextBlocks },
    { title: 'Tiêu đề cũ', blocks: prevBlocks },
  );

  assert.equal(comparison.titleStatus, 'updated');
  assert.equal(comparison.previousTitle, 'Tiêu đề cũ');
  assert.equal(comparison.blocks[0].status, 'equal');
  assert.equal(comparison.blocks[1].status, 'removed');
  assert.equal(comparison.blocks[2].status, 'updated');
  assert.deepEqual(comparison.blocks[2].listDiffs?.map(i => i.status), ['updated', 'equal', 'added']);
  assert.deepEqual(comparison.blocks[3].tableRowDiffs?.map(r => r.status), ['equal', 'added']);
  assert.equal(comparison.blocks[4].status, 'added');
  assert.ok(comparison.addedCount >= 3);
  assert.ok(comparison.removedCount >= 1);
  assert.ok(comparison.updatedCount >= 2);
});
