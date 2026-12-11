import type { Block, MindMapNode } from '@/types';

function node(id: string, label: string, children: MindMapNode[] = []): MindMapNode {
  return { id, label, children };
}

export function mindMapNodeText(node: MindMapNode): string {
  return node.note ? [node.label, node.note].filter(Boolean).join('\n') : node.label;
}

export function mindMapText(root: MindMapNode, depth = 0): string {
  return [
    ...mindMapNodeText(root).split('\n').map(line => `${'  '.repeat(depth)}${line}`),
    ...root.children.map(child => mindMapText(child, depth + 1)),
  ].join('\n');
}

const templates = [
  {
    id: 'mind-map-overview', title: 'Sơ đồ khối', category: 'Sơ đồ khối',
    description: 'Sơ đồ dạng khối: mỗi nhánh là một khung, phù hợp tổng hợp chủ đề và ý chính.',
    diagram: node('overview', 'Chủ đề', [
      node('topics', 'Nội dung chính'),
      node('decisions', 'Quyết định'),
      node('tasks', 'Việc cần làm'),
      node('owners', 'Người phụ trách'),
    ]),
  },
];

export const MIND_MAP_TEMPLATES = templates.map(template => ({
  ...template,
  space: 'personal' as const,
  type: 'meeting' as const,
  tags: ['Sơ đồ tư duy'],
  createBlocks: (): Block[] => [{
    id: template.id, type: 'mind_map', content: mindMapText(template.diagram),
    properties: { mindMap: structuredClone(template.diagram) },
  }],
}));
