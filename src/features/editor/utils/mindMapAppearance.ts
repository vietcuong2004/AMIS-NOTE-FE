import type { CSSProperties } from 'react';
import type { MindMapNode, MindMapNodeAppearance } from '@/types';

export type MindMapConnection = Pick<MindMapNodeAppearance, 'connectionStyle' | 'connectionColor'>;

export const mindMapNodeDefaults = (isRoot: boolean): Required<MindMapNodeAppearance> => ({
  fillEnabled: true,
  fillColor: isRoot ? '#bfdbfe' : '#eaf3ff',
  fillTransparency: 0,
  borderEnabled: true,
  borderColor: '#377bd1',
  borderWidth: 1,
  borderStyle: 'solid',
  connectionStyle: 'curved',
  connectionColor: '#377bd1',
  fontFamily: '',
  fontSize: 14,
  textColor: '#15375f',
  bold: isRoot,
  italic: false,
  underline: false,
  strikethrough: false,
  align: isRoot ? 'center' : 'left',
});

export const mindMapPalettes = [
  { name: 'Trắng', fillColor: '#ffffff', borderColor: '#667085', textColor: '#273246' },
  { name: 'Vàng', fillColor: '#fff4d6', borderColor: '#b7791f', textColor: '#6b390e' },
  { name: 'Xanh dương', fillColor: '#eaf3ff', borderColor: '#377bd1', textColor: '#15375f' },
  { name: 'Xanh lá', fillColor: '#e4f5de', borderColor: '#4b9252', textColor: '#204b2a' },
  { name: 'Đỏ', fillColor: '#ffe6e7', borderColor: '#c65a64', textColor: '#7a2630' },
  { name: 'Tím', fillColor: '#f1e7fc', borderColor: '#9562b5', textColor: '#582e78' },
] as const;

export function mindMapConnection(node: MindMapNode, rootParent?: MindMapNode): MindMapConnection {
  return {
    connectionStyle: node.appearance?.connectionStyle ?? rootParent?.appearance?.connectionStyle,
    connectionColor: node.appearance?.connectionColor ?? rootParent?.appearance?.connectionColor,
  };
}

export function mindMapCardStyle(node: MindMapNode, isRoot: boolean): CSSProperties {
  const style = node.appearance;
  if (!style) return {};
  const defaults = mindMapNodeDefaults(isRoot);
  const fill = style.fillColor ?? defaults.fillColor;
  const transparency = style.fillTransparency ?? 0;
  const decorations = [style.underline && 'underline', style.strikethrough && 'line-through'].filter(Boolean);
  return {
    backgroundColor: style.fillEnabled === false ? 'transparent'
      : transparency ? `color-mix(in srgb, ${fill} ${100 - transparency}%, transparent)` : style.fillColor,
    borderStyle: style.borderEnabled === false ? 'none' : style.borderStyle,
    borderColor: style.borderColor,
    borderWidth: style.borderWidth,
    color: style.textColor,
    fontFamily: style.fontFamily || undefined,
    fontSize: style.fontSize,
    fontWeight: style.bold === undefined ? undefined : style.bold ? 700 : 400,
    fontStyle: style.italic ? 'italic' : undefined,
    textDecorationLine: decorations.length ? decorations.join(' ') : undefined,
    textAlign: style.align,
  };
}
