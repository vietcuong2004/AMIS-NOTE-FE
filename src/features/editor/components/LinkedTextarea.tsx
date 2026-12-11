import React, { forwardRef, useContext } from 'react';
import { InlineMention, InlineLink } from '@/types';
import { CommentHighlights } from '@/features/comments/components/commentHighlights';
import { TaskHighlights } from '@/features/tasks/components/taskHighlights';

export const mentionPillClassName = 'rounded bg-blue-500/15 text-[var(--ui-accent)] enabled:hover:bg-blue-500/25';

export function replaceInlineRanges<T extends { start: number; end: number }>(ranges: T[] | undefined, start: number, end: number, length: number): T[] {
  const delta = length - (end - start);
  return (ranges || []).flatMap(range => range.end <= start ? [range] : range.start >= end
    ? [{ ...range, start: range.start + delta, end: range.end + delta }] : []);
}

export function shiftInlineRanges<T extends { start: number; end: number }>(ranges: T[] | undefined, before: string, after: string): T[] {
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start++;
  let oldEnd = before.length, newEnd = after.length;
  while (oldEnd > start && newEnd > start && before[oldEnd - 1] === after[newEnd - 1]) { oldEnd--; newEnd--; }
  return replaceInlineRanges(ranges, start, oldEnd, newEnd - start);
}

export function getMentionTrigger(text: string, end: number, existing?: InlineMention[]) {
  const before = text.slice(0, end);
  const start = before.lastIndexOf('@');
  if (start < 0 || start < before.lastIndexOf('\n')) return;
  if (existing?.some(mention => mention.start <= start && start < mention.end)) return;
  return { query: before.slice(start), start, end };
}

function formatMirrorText(text: string): string {
  if (!text) return '\u00a0';
  return text.endsWith('\n') ? `${text}\u00a0` : text;
}

export const LinkedTextarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  links?: InlineLink[]; groupMentions?: InlineMention[]; onGroupMentionClick?: (groupId: string) => void; commentItemId?: string;
}>(function LinkedTextarea({ links, groupMentions, onGroupMentionClick, commentItemId, ...props }, ref) {
  const comments = useContext(CommentHighlights);
  const tasks = useContext(TaskHighlights);
  if ((comments?.allowReadOnlySelection || tasks?.allowReadOnlySelection) && props.disabled) {
    props = { ...props, disabled: false, readOnly: true, onKeyDown: undefined, onChange: undefined };
    onGroupMentionClick = undefined;
  }
  const isReadOnlyField = Boolean(props.disabled || props.readOnly);
  const text = String(props.value || '');
  const highlights = comments?.ranges.filter(range => range.itemId === commentItemId && range.end <= text.length) ?? [];
  const taskRanges = tasks?.ranges.filter(range => range.itemId === commentItemId && range.end <= text.length) ?? [];
  const ranges = [...(links || []).filter(link => /^https?:\/\//i.test(link.url)), ...(groupMentions || [])]
    .filter(range => range.start >= 0 && range.end > range.start && range.end <= text.length)
    .sort((a, b) => a.start - b.start);
  const displayClass = props.className || '';
  if (!ranges.length && !highlights.length && !taskRanges.length) {
    const mirrorClass = displayClass.replace(/\b(?:block|inline-block|inline|hidden)\b/g, '').trim();
    return <>
      <textarea {...props} ref={ref} data-comment-item={commentItemId} data-print-source="" className={`${displayClass} print:hidden`} />
      <div
        data-print-mirror=""
        aria-hidden="true"
        className={`hidden print:block whitespace-pre-wrap [overflow-wrap:anywhere] ${mirrorClass}`}
      >
        {formatMirrorText(text)}
      </div>
    </>;
  }
  const renderTaskBadge = (endingTasks: typeof taskRanges, keyPrefix: string) => {
    if (!endingTasks.length) return null;
    const allDone = endingTasks.every(task => task.status === 'done');
    return (
      <button
        key={`${keyPrefix}-task-badge`}
        type="button"
        data-task-badge={JSON.stringify(endingTasks.map(task => task.taskId))}
        title={endingTasks.map(task => task.tooltip).join('\n')}
        aria-label={`Mở công việc: ${endingTasks.map(task => task.title).join(', ')}`}
        onMouseDown={event => { event.preventDefault(); event.stopPropagation(); }}
        onClick={event => { event.stopPropagation(); tasks?.onActivate(endingTasks.map(task => task.taskId)); }}
        className={`pointer-events-auto inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border align-middle ml-1.5 cursor-pointer print:hidden ${
          allDone
            ? 'border-[#16a34a] bg-green-50 text-[#16a34a]'
            : 'border-[#2563eb] bg-blue-50 text-[#2563eb]'
        }`}
      >
        <svg viewBox="0 0 12 12" aria-hidden="true" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="2.5 6.5 5 9 9.5 3.5" />
        </svg>
      </button>
    );
  };
  const displayText = (start: number, end: number) => {
    if (!highlights.length && !taskRanges.length) return text.slice(start, end);
    const positions = [...new Set([
      start,
      end,
      ...highlights.flatMap(range => [range.start, range.end]).filter(position => start < position && position < end),
      ...taskRanges.flatMap(range => [range.start, range.end]).filter(position => start < position && position < end),
    ])].sort((a, b) => a - b);
    return positions.slice(0, -1).map((from, index) => {
      const to = positions[index + 1];
      const matchingComments = highlights.filter(range => range.start < to && range.end > from);
      const matchingTasks = taskRanges.filter(range => range.start < to && range.end > from);
      const endingTasks = matchingTasks.filter(range => range.end === to);
      const showInlineBadge = endingTasks.length > 0 && (to === text.length || text[to] === '\n' || isReadOnlyField);
      const content = text.slice(from, to);
      if (!matchingComments.length && !matchingTasks.length) return content;

      const commentBgClass = matchingComments.length
        ? (matchingComments.some(range => range.active)
          ? 'bg-amber-400/65'
          : matchingComments.every(range => range.resolved)
            ? 'bg-amber-400/10'
            : 'bg-amber-400/30')
        : '';
      const taskAllDone = matchingTasks.length > 0 && matchingTasks.every(range => range.status === 'done');
      const taskClass = matchingTasks.length
        ? `border-b-[1.5px] border-dashed pb-[1px] ${taskAllDone ? 'border-[#16a34a]' : 'border-[#2563eb]'} ${
            matchingComments.length
              ? ''
              : matchingTasks.some(range => range.active)
                ? 'bg-blue-500/15'
                : 'bg-blue-500/[0.06]'
          }`
        : '';

      return (
        <React.Fragment key={from}>
          <mark
            data-comment-highlight={matchingComments.length ? JSON.stringify(matchingComments.map(range => range.threadId)) : undefined}
            data-comment-tooltip={matchingComments.length ? matchingComments.map(range => range.title).join('\n') : undefined}
            data-task-highlight={matchingTasks.length ? JSON.stringify(matchingTasks.map(range => range.taskId)) : undefined}
            data-task-tooltip={matchingTasks.length ? matchingTasks.map(range => range.tooltip).join('\n') : undefined}
            className={`rounded-sm text-inherit print:bg-transparent print:border-0 ${commentBgClass} ${taskClass}`.trim()}
          >
            {content}
          </mark>
          {showInlineBadge && renderTaskBadge(endingTasks, `${from}-${to}`)}
        </React.Fragment>
      );
    });
  };
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  for (const range of ranges) {
    if (range.start < cursor) continue;
    parts.push(<React.Fragment key={`text-${cursor}`}>{displayText(cursor, range.start)}</React.Fragment>);
    const label = displayText(range.start, range.end);
    const key = `${range.start}-${range.end}`;
    parts.push('url' in range
      ? <a key={key} href={range.url} target="_blank" rel="noopener noreferrer" title={range.url}
          onMouseDown={event => event.stopPropagation()} onClick={event => event.stopPropagation()}
          className="pointer-events-auto text-[#0563c1] underline decoration-1 underline-offset-2 hover:text-blue-800">{label}</a>
      : 'email' in range
        ? <span key={key} data-person-mention={range.email} className={mentionPillClassName}>{label}</span>
      : onGroupMentionClick && !props.disabled
        ? <button key={key} type="button" data-group-mention={range.groupId} title="Mời và phân quyền nhóm"
            onMouseDown={event => { event.preventDefault(); event.stopPropagation(); }}
            onClick={event => { event.stopPropagation(); onGroupMentionClick(range.groupId); }}
            className={`pointer-events-auto inline p-0 align-baseline [font:inherit] ${mentionPillClassName}`}>{label}</button>
        : <span key={key} data-group-mention={range.groupId} className={mentionPillClassName}>{label}</span>);
    cursor = range.end;
  }
  parts.push(<React.Fragment key="tail">{displayText(cursor, text.length)}</React.Fragment>);
  const highlightAt = (field: HTMLTextAreaElement, attr: 'comment-highlight' | 'task-highlight', x: number, y: number) =>
    Array.from(field.nextElementSibling?.querySelectorAll<HTMLElement>(`[data-${attr}]`) ?? [])
      .find(mark => Array.from(mark.getClientRects()).some(rect => x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom));
  return <div className="relative min-w-0 flex-1">
    <textarea {...props} ref={ref} data-print-source="" data-comment-item={commentItemId}
      onClick={event => {
        props.onClick?.(event);
        const field = event.currentTarget;
        if (event.defaultPrevented || event.detail !== 1 || field.selectionStart !== field.selectionEnd) return;
        const commentIds = highlightAt(field, 'comment-highlight', event.clientX, event.clientY)?.dataset.commentHighlight;
        if (commentIds) {
          comments?.onActivate(JSON.parse(commentIds));
          return;
        }
        const taskIds = highlightAt(field, 'task-highlight', event.clientX, event.clientY)?.dataset.taskHighlight;
        if (taskIds) tasks?.onActivate(JSON.parse(taskIds));
      }}
      onMouseMove={event => {
        props.onMouseMove?.(event);
        const field = event.currentTarget;
        const commentTip = highlightAt(field, 'comment-highlight', event.clientX, event.clientY)?.dataset.commentTooltip;
        const taskTip = highlightAt(field, 'task-highlight', event.clientX, event.clientY)?.dataset.taskTooltip;
        field.title = [commentTip, taskTip].filter(Boolean).join('\n') || (props.title ?? '');
      }}
      onScroll={event => {
        props.onScroll?.(event);
        const field = event.currentTarget;
        const mirror = field.nextElementSibling;
        if (mirror) { mirror.scrollTop = field.scrollTop; mirror.scrollLeft = field.scrollLeft; }
      }}
      className={`${displayClass} [overflow-wrap:anywhere] print:hidden`}
      style={{ ...props.style, color: 'transparent', WebkitTextFillColor: 'transparent', caretColor: 'var(--ui-text)' }} />
    <div data-linked-text className={`pointer-events-none absolute inset-0 overflow-hidden print:static print:inset-auto print:h-auto print:overflow-visible whitespace-pre-wrap [overflow-wrap:anywhere] ${displayClass}`}>
      {parts}{text.endsWith('\n') ? '\u00a0' : null}
    </div>
  </div>;
});
