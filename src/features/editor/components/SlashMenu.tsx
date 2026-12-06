import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { Type, Heading1, Heading2, Heading3, Heading4, List, ListOrdered, CheckSquare,
  Table, Lightbulb, Image, Video, Music, File,
  Link, AtSign, Sparkles, FileText, User, Users, Search, Target, Calendar, BookOpen } from 'lucide-react';
import { BlockProperties, BlockType, EmployeeGroup } from '@/types';
import { SLASH_COMMANDS, SlashCommand } from '../constants/slashCommands';
import { employeeName } from '@/features/sharing/components/EmployeePicker';
import { readSlashHistory, recordSlashCommand } from '../utils/slashHistory';
import { SlashCommandPreview } from './SlashCommandPreview';
import { DEFAULT_MENTION_PERMISSION } from '../utils/inlineMentions';

type MenuItem = SlashCommand & { sourceId?: string; group?: EmployeeGroup };

interface SlashMenuProps {
  query: string;
  onSelect: (type: BlockType, properties?: BlockProperties) => void;
  onClose: () => void;
  onSelectTemplate?: (templateId: string) => void;
  onApplyColor?: (color: string, isBackground: boolean) => void;
  mentions?: NonNullable<BlockProperties['mention']>[];
  groups?: EmployeeGroup[];
  onSelectGroup?: (group: EmployeeGroup) => void;
  position?: { top: number; left: number; lineTop?: number };
}

export const normalizeCommandQuery = (value: string) => value.toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();

function matchCommand(item: SlashCommand, query: string): number {
  if (!query) return 0;
  const title = normalizeCommandQuery(item.title);
  const type = normalizeCommandQuery(item.type);
  const words = title.split(/\s+/);
  const people = item.properties?.mention?.kind === 'person' ? item.properties.mention.emails.map(employeeName).join(' ') : '';
  const haystack = normalizeCommandQuery([item.title, item.subtitle, item.shortcut, item.type, item.category,
    item.properties?.provider, item.properties?.mention?.emails.join(' '), people].join(' '));
  if (query === 'ai' && !haystack.split(/\s+/).includes('ai')) return -1;
  if (title === query) return 0;
  if (title.startsWith(query)) return 1;
  if (words.some(word => word.startsWith(query))) return 2;
  if (title.includes(query)) return 3;
  if (type.startsWith(query)) return 4;
  return query.split(/\s+/).every(word => haystack.split(/\s+/).some(token => token.startsWith(word))) ? 5 : -1;
}

const icons: Partial<Record<BlockType, typeof Type>> = {
  paragraph: Type, h1: Heading1, h2: Heading2, h3: Heading3, h4: Heading4,
  bullet: List, numbered: ListOrdered, checklist: CheckSquare,
  table: Table, callout: Lightbulb,
  image: Image, video: Video, audio: Music, file: File, link: Link,
  meeting_info: Sparkles,
};

const suggestedPeople = [
  { title: 'Việt Cường', email: 'cuong.viet@congty.vn' },
  { title: 'Minh Anh', email: 'minhanh.nguyen@congty.vn' },
  { title: 'Hoàng Nam', email: 'nam.le@congty.vn' },
];

export const SlashMenu: React.FC<SlashMenuProps> = ({ query, onSelect, onClose, onSelectTemplate, onApplyColor, mentions = [], groups = [], onSelectGroup, position }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const [recentIds, setRecentIds] = useState(readSlashHistory);
  const [layout, setLayout] = useState({ top: 56, left: 16, maxHeight: 360 });
  const containerRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const previewHideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keepPreviewOpen = () => {
    if (previewHideTimer.current !== null) clearTimeout(previewHideTimer.current);
    previewHideTimer.current = null;
  };
  const leavePreviewArea = (event: React.MouseEvent) => {
    keepPreviewOpen();
    const target = event.relatedTarget;
    const activeItem = containerRef.current?.querySelector('[aria-selected="true"]');
    if (target instanceof Node && (previewRef.current?.contains(target) || activeItem?.contains(target))) return;
    // Allow the pointer to cross the gap between the item and its preview.
    previewHideTimer.current = setTimeout(() => {
      setHoveredItemId(null);
      previewHideTimer.current = null;
    }, 180);
  };
  useEffect(() => () => keepPreviewOpen(), []);

  const [previewLayout, setPreviewLayout] = useState<{ top: number; left: number; width: number } | null>(null);
  const mentionsOnly = query.startsWith('@');
  const cleanQuery = normalizeCommandQuery(mentionsOnly ? query.slice(1) : query);
  const mentionedCommands = new Map<string, SlashCommand>();
  for (const mention of mentions) {
    if (mention.kind === 'group' && groups.some(group => group.name === mention.groupName)) continue;
    const emailLists = mention.kind === 'group' ? [mention.emails] : mention.emails.map(email => [email]);
    const entries = emailLists.map<NonNullable<BlockProperties['mention']>>(emails => ({
      ...mention, emails, permission: DEFAULT_MENTION_PERMISSION,
      permissions: Object.fromEntries(emails.map(email => [email, DEFAULT_MENTION_PERMISSION])),
    }));
    for (const entry of entries) {
      const key = `${entry.kind}:${entry.groupName || entry.emails[0]}`;
      mentionedCommands.set(key, {
        id: `mention-${encodeURIComponent(key)}`, type: 'utility', category: 'Nội tuyến',
        title: entry.groupName || employeeName(entry.emails[0]),
        properties: { mention: { ...entry, scope: 'page' }, utilityKind: entry.kind === 'group' ? 'Nhắc đến một nhóm' : 'Nhắc đến một người' },
      });
    }
  }
  const commands = SLASH_COMMANDS.flatMap(item => item.id === 'command_57' ? [...mentionedCommands.values(), item] : [item]);
  const recentItems: MenuItem[] = recentIds.flatMap(id => {
    const item = commands.find(command => command.id === id && !command.disabled);
    return item ? [{ ...item, id: `recent-${id}`, sourceId: id, category: 'Được đề xuất' }] : [];
  });
  const showRecent = !cleanQuery && !mentionsOnly;
  const rankItems = (items: MenuItem[]) => items
    .map(item => ({ item, rank: matchCommand(item, cleanQuery) }))
    .filter(result => result.rank >= 0)
    .sort((a, b) => a.rank - b.rank)
    .map(result => result.item);
  const mentionSections = (['person', 'group'] as const).flatMap(kind => {
    const isPerson = kind === 'person';
    const command = SLASH_COMMANDS.find(item => item.id === (isPerson ? 'command_57' : 'mention_group'))!;
    const saved = Array.from(mentionedCommands.values()).filter(item => item.properties?.mention?.kind === kind);
    const suggestions: MenuItem[] = isPerson ? [
      ...suggestedPeople.map(({ title, email }): MenuItem => {
        const previous = mentionedCommands.get(`person:${email}`);
        return previous ? { ...previous, title, subtitle: undefined } : {
          id: `mention-person-${email}`, type: 'utility', category: 'Nội tuyến', title,
          properties: { utilityKind: 'Nhắc đến một người', mention: { kind, emails: [email], permission: DEFAULT_MENTION_PERMISSION, scope: 'page', message: '' } },
        };
      }),
      ...saved.filter(item => !suggestedPeople.some(person => person.email === item.properties?.mention?.emails[0])),
    ] : [
      ...groups.map((group): MenuItem => ({ id: `group-${group.id}`, type: 'utility', category: 'Nội tuyến',
        title: group.name, properties: { utilityKind: 'Nhắc đến một nhóm' }, group })),
      ...saved,
    ];
    const search = { ...command, id: `search-${kind}`, sourceId: command.id, title: isPerson ? 'Tìm 1 người' : 'Tìm 1 nhóm', subtitle: undefined, shortcut: undefined };
    const matchingSuggestions = rankItems(suggestions);
    if (!mentionsOnly && cleanQuery && !matchingSuggestions.length && !rankItems([command, search]).length) return [];
    return [{ command, suggestions: matchingSuggestions, search }];
  });
  const menuItems: MenuItem[] = showRecent ? [...commands.filter(item => item.category === 'Được đề xuất'), ...recentItems, ...commands.filter(item => item.category !== 'Được đề xuất')] : commands;
  const inlineItems = mentionSections.flatMap(({ command, suggestions, search }) => [command, ...suggestions, search]);
  const rankedItems = mentionsOnly ? [] : rankItems([
    ...menuItems.filter(item => item.category !== 'Nội tuyến'),
    ...inlineItems,
  ]);
  const firstInline = cleanQuery ? rankedItems.findIndex(item => item.category === 'Nội tuyến')
    : menuItems.findIndex(item => item.category === 'Nội tuyến');
  const regularItems = rankedItems.filter(item => item.category !== 'Nội tuyến');
  const inlineIndex = firstInline < 0 ? regularItems.length : firstInline;
  const filteredItems: MenuItem[] = mentionsOnly ? inlineItems
    : [...regularItems.slice(0, inlineIndex), ...inlineItems, ...regularItems.slice(inlineIndex)];
  const categories = [...new Set(filteredItems.map(item => item.category))];
  const selectableItems = filteredItems.filter(item => !item.disabled);
  const previewItem = selectableItems.find(item => item.id === hoveredItemId && item.category !== 'Nội tuyến');

  useLayoutEffect(() => {
    if (!previewItem) { setPreviewLayout(null); return; }
    const update = () => {
      const menu = containerRef.current;
      if (!menu) return;
      const rect = menu.getBoundingClientRect();
      const leftEdge = rect.width ? rect.left : layout.left;
      const rightEdge = rect.width ? rect.right : layout.left + Math.min(384, window.innerWidth - 24);
      const rightSpace = window.innerWidth - rightEdge - 24;
      const leftSpace = leftEdge - 24;
      const onRight = rightSpace >= 240 || rightSpace >= leftSpace;
      const width = Math.min(280, onRight ? rightSpace : leftSpace);
      if (width < 200) { setPreviewLayout(null); return; }
      const selected = menu.querySelector<HTMLElement>('[aria-selected="true"]');
      const itemRect = selected?.getBoundingClientRect();
      const anchorCenter = itemRect && itemRect.height ? itemRect.top + itemRect.height / 2 : layout.top;
      const height = previewRef.current?.getBoundingClientRect().height || 300;
      setPreviewLayout({ left: onRight ? rightEdge + 12 : leftEdge - width - 12, top: Math.max(12, Math.min(anchorCenter - height / 2, window.innerHeight - height - 12)), width });
    };
    update();
    window.addEventListener('resize', update);
    const list = containerRef.current?.querySelector('[role="listbox"]');
    list?.addEventListener('scroll', update);
    return () => { window.removeEventListener('resize', update); list?.removeEventListener('scroll', update); };
  }, [previewItem?.id, layout.top, layout.left, layout.maxHeight, previewLayout !== null]);

  const selectItem = (item: MenuItem) => {
    if (item.disabled) return;
    if (item.group) { onSelectGroup?.(item.group); return; }
    if (item.templateId && !onSelectTemplate) return;
    if (item.color && !onApplyColor) return;
    setRecentIds(recordSlashCommand(item.sourceId || item.id));
    if (item.templateId) onSelectTemplate?.(item.templateId);
    else if (item.color) onApplyColor?.(item.color.value, item.color.target === 'backgroundColor');
    else onSelect(item.type, item.properties);
  };

  useEffect(() => {
    const match = mentionsOnly && cleanQuery ? selectableItems.findIndex(item => item.group || item.properties?.mention) : -1;
    setSelectedIndex(Math.max(0, match));
  }, [query]);
  useLayoutEffect(() => {
    const anchor = mentionsOnly && document.activeElement instanceof HTMLTextAreaElement ? document.activeElement : null;
    const placeMenu = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const pad = 12;
      const preferredMaxH = Math.max(120, Math.min(mentionsOnly ? 475 : 440, Math.round(vh * (mentionsOnly ? 0.65 : 0.58)), vh - pad * 2));
      const listEl = containerRef.current?.querySelector<HTMLElement>('[role="listbox"]');
      const footerEl = containerRef.current?.lastElementChild as HTMLElement | null;
      const listScrollH = listEl?.scrollHeight || 0;
      const naturalH = listScrollH > 0 ? listScrollH + (footerEl?.offsetHeight || 34) + 6 : preferredMaxH;
      const rect = anchor?.isConnected ? anchor.getBoundingClientRect() : undefined;
      const anchorBelow = rect ? rect.bottom + 6 : position?.top ?? 160;
      const lineTop = rect?.top ?? position?.lineTop;
      const anchorAbove = lineTop != null ? lineTop - 6 : anchorBelow - 32;

      const spaceBelow = Math.max(0, vh - anchorBelow - pad);
      const spaceAbove = Math.max(0, anchorAbove - pad);
      const minComfortH = Math.min(280, naturalH);
      const openAbove = spaceBelow < minComfortH && spaceAbove > spaceBelow;

      const availableSpace = openAbove ? spaceAbove : spaceBelow;
      const maxHeight = Math.max(96, Math.min(preferredMaxH, availableSpace));
      const renderedHeight = Math.min(naturalH, maxHeight);
      const rawTop = openAbove ? anchorAbove - renderedHeight : anchorBelow;
      const top = Math.max(pad, Math.min(rawTop, vh - renderedHeight - pad));

      const menuWidth = containerRef.current?.offsetWidth || Math.min(384, vw - pad * 2);
      const left = Math.max(pad, Math.min(rect?.left ?? position?.left ?? 320, vw - menuWidth - pad));
      setLayout({ top, left, maxHeight });
    };
    placeMenu();
    window.addEventListener('resize', placeMenu);
    if (anchor) document.addEventListener('scroll', placeMenu, true);
    return () => {
      window.removeEventListener('resize', placeMenu);
      if (anchor) document.removeEventListener('scroll', placeMenu, true);
    };
  }, [position?.top, position?.left, position?.lineTop, query, filteredItems.length, mentionsOnly]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || !['ArrowDown', 'ArrowUp', 'Enter', 'Escape'].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'Escape') { onClose(); return; }
      if (!selectableItems.length) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        keepPreviewOpen();
        const direction = event.key === 'ArrowDown' ? 1 : -1;
        const nextIndex = (selectedIndex + direction + selectableItems.length) % selectableItems.length;
        setSelectedIndex(nextIndex);
        setHoveredItemId(selectableItems[nextIndex].id);
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
        const item = selectableItems[Math.min(selectedIndex, selectableItems.length - 1)];
        selectItem(item);
      }
    };
    // Capture before the textarea handles Enter and inserts an unwanted block.
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [selectableItems, selectedIndex, onSelect, onSelectTemplate, onClose, onApplyColor]);

  useEffect(() => {
    containerRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, query]);
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node) && !previewRef.current?.contains(event.target as Node)) onClose();
    };
    const handleScroll = (event: Event) => {
      if (mentionsOnly && document.activeElement instanceof HTMLTextAreaElement) return;
      if (event.target instanceof Node && !containerRef.current?.contains(event.target) && !previewRef.current?.contains(event.target)) onClose();
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('scroll', handleScroll, true);
    };
  }, [onClose, mentionsOnly]);

  const renderItem = (item: MenuItem, variant?: 'suggestion' | 'search') => {
    const index = selectableItems.indexOf(item);
    const isInline = item.category === 'Nội tuyến';
    const templateIcons: Record<string, typeof Type> = { tpl_personal_note: FileText, tpl_meeting_minutes: Users, tpl_work_plan: Target, tpl_weekly_plan: Calendar, tpl_internal_doc: BookOpen };
    const Icon = variant === 'search' ? Search : item.properties?.utilityKind === 'Nhắc đến một nhóm' ? Users
      : variant === 'suggestion' ? User : item.templateId ? templateIcons[item.templateId] || FileText : item.category === 'Nội tuyến' || item.properties?.mention || item.properties?.utilityKind?.startsWith('Nhắc đến') ? AtSign : icons[item.type] || Type;
    return <button key={item.id} type="button" role="option" aria-selected={index === selectedIndex}
      id={`slash-${item.id}`} tabIndex={-1} aria-label={item.title} data-slash-command-title={item.title} aria-keyshortcuts={item.shortcut} disabled={item.disabled} aria-disabled={!!item.disabled}
      onMouseDown={event => event.preventDefault()} onClick={() => selectItem(item)}
      onMouseMove={() => { if (!item.disabled) { keepPreviewOpen(); setHoveredItemId(item.id); if (index !== selectedIndex) setSelectedIndex(index); } }}
      onMouseLeave={leavePreviewArea}
      className={`flex w-full items-center gap-3 rounded-lg px-3 text-left text-sm ${variant ? 'min-h-8 py-1' : 'min-h-14 py-2.5'} ${item.disabled
        ? 'opacity-50 cursor-not-allowed'
        : `cursor-pointer ${index === selectedIndex ? `${isInline ? 'bg-blue-500/10' : 'bg-[var(--ui-hover)]'} ring-1 ring-inset ring-[var(--ui-accent)]` : 'hover:bg-[var(--ui-hover)]'}`}`}>
      {item.color ? <span aria-hidden="true" className="w-5 h-5 shrink-0 rounded-md border flex items-center justify-center text-xs"
        style={{
          color: item.color.target === 'textColor' ? item.color.value || 'var(--ui-text)' : undefined,
          backgroundColor: item.color.target === 'backgroundColor' ? item.color.swatch || item.color.value || 'transparent' : undefined,
          borderColor: item.color.border || item.color.value || 'var(--ui-border)',
        }}>{item.color.target === 'textColor' ? 'A' : ''}</span>
        : <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-md bg-[var(--ui-hover)] ${variant ? 'h-7 w-7' : 'h-9 w-9'}`}><Icon className={`text-[var(--ui-muted)] ${variant ? 'h-4 w-4' : 'h-5 w-5'}`} strokeWidth={1.6} /></span>}
      <span className="flex-1 min-w-0 leading-5"><span className={`block text-sm ${isInline && !variant ? 'font-semibold' : 'font-medium'} ${variant === 'search' ? 'text-[var(--ui-accent)]' : ''}`}>{item.title}</span>
        {item.subtitle && <span className="mt-0.5 block text-[11px] leading-4 text-[var(--ui-muted)]">{item.subtitle}</span>}</span>
      {item.badge && <span className="text-[11px] px-1.5 rounded-full bg-[#EBF5FF] text-[var(--ui-accent)] shrink-0">{item.badge}</span>}
      {item.shortcut && <kbd className="shrink-0 whitespace-nowrap rounded-full bg-[var(--ui-hover)] px-1.5 py-0.5 font-sans text-[9px] font-semibold uppercase tracking-wide text-[var(--ui-muted)]">{item.shortcut}</kbd>}
    </button>;
  };

  const renderInlineSection = () => <div key="Nội tuyến" role="group" aria-label="Nội tuyến">
    <p className="px-3 pt-2 pb-1 text-xs text-[var(--ui-tertiary)]">Nội tuyến</p>
    {mentionSections.map(({ command, suggestions, search }) => <div key={command.id} role="group" aria-label={command.title}
      className="mb-1.5 border-b border-[var(--ui-border)] pb-1.5 last:mb-0 last:border-b-0">
      {renderItem(command)}
      <div className="ml-6">
        {suggestions.length > 0 && <div>
          {suggestions.map(item => <div key={item.id} className="relative pl-3 before:absolute before:inset-y-0 before:left-0 before:border-l before:border-[var(--ui-border-strong)] last:before:bottom-1/2 after:absolute after:top-1/2 after:left-0 after:w-3 after:border-t after:border-[var(--ui-border-strong)]">
            {renderItem(item, 'suggestion')}
          </div>)}
        </div>}
        <div className="mt-0.5 pl-3">{renderItem(search, 'search')}</div>
      </div>
    </div>)}
  </div>;

  return createPortal(<><div ref={containerRef} role="dialog" aria-label="Chèn tiện ích nhanh"
    className="fixed z-50 w-[384px] max-w-[calc(100vw-24px)] flex flex-col bg-[var(--ui-surface)] rounded-xl border border-[var(--ui-border)] shadow-2xl overflow-hidden"
    style={{ top: layout.top, left: layout.left, maxHeight: layout.maxHeight }}>
    <div role="listbox" aria-label="Tiện ích nhanh" aria-activedescendant={selectableItems[selectedIndex] ? `slash-${selectableItems[selectedIndex].id}` : undefined}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
      {mentionsOnly ? renderInlineSection() : !filteredItems.length ? <p className="px-3 py-4 text-sm text-[var(--ui-tertiary)]">Không tìm thấy thành phần nào</p> :
        cleanQuery ? <><p className="px-2 py-2 text-xs text-[var(--ui-tertiary)]">Kết quả đã lọc ({filteredItems.length})</p>
          {filteredItems.map((item, index) => item.category !== 'Nội tuyến' ? renderItem(item) : index === inlineIndex ? renderInlineSection() : null)}</> :
          categories.map(category => category === 'Nội tuyến' ? renderInlineSection() : <div key={category} role="group" aria-label={category}
            className={`mb-2 ${category === 'Màu chữ' || category === 'Màu nền' ? 'border-t border-[var(--ui-border)] pt-1' : ''}`}>
            <p className="px-2 pt-2 pb-1 text-xs text-[var(--ui-tertiary)]">{category}</p>
            {filteredItems.filter(item => item.category === category).map(item => renderItem(item))}</div>)}
    </div>
    <button type="button" onClick={onClose} className="shrink-0 flex items-center justify-between border-t border-[var(--ui-border)] px-3 py-2 text-xs bg-[var(--ui-surface)] cursor-pointer">
      <span>Đóng menu</span><span className="text-[var(--ui-tertiary)]">esc</span></button>
  </div>
  {previewItem && previewLayout && <div ref={previewRef} role="region" aria-label={`Xem trước ${previewItem.title}`}
    data-slash-preview={previewItem.templateId || previewItem.type} style={previewLayout}
    onMouseEnter={keepPreviewOpen} onMouseLeave={leavePreviewArea}
    className="fixed z-50 flex max-h-[calc(100dvh-24px)] flex-col rounded-lg bg-[#262626] p-2 shadow-xl [&>[data-command-preview-content]]:max-h-64">
    <SlashCommandPreview command={previewItem} />
  </div>}</>, document.body);
};
