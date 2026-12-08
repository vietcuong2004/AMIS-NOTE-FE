import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, ChevronUp, FileText, Image as ImageIcon, Link as LinkIcon, RotateCcw } from 'lucide-react';
import type { Block, InlineLink } from '@/types';
import type { BlockDiffEntry, DocumentVersion } from '../types/history';
import { formatHistoryDateTime } from '../utils/historyStore';
import { compareDocumentVersions } from '../utils/versionDiff';

const ADDED_CLASS = 'bg-[#d6f5e3] text-[#064e3b]';
const REMOVED_CLASS = 'bg-[#fde2e1] text-[#991b1b] line-through';

function renderTextWithLinks(text: string, links?: InlineLink[]): React.ReactNode {
  if (!text) return '\u00a0';
  if (!links?.length) return text;
  const sorted = [...links].sort((a, b) => a.start - b.start);
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  for (const link of sorted) {
    if (link.start < cursor || link.end > text.length || link.start >= link.end) continue;
    if (link.start > cursor) nodes.push(text.slice(cursor, link.start));
    nodes.push(
      <a
        key={`${link.start}-${link.end}`}
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        className="underline decoration-current underline-offset-2 hover:opacity-80"
      >
        {text.slice(link.start, link.end)}
      </a>,
    );
    cursor = link.end;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

function headingClass(type: Block['type']): string {
  if (type === 'h1') return 'text-2xl md:text-3xl font-bold tracking-tight';
  if (type === 'h2') return 'text-xl font-bold tracking-tight mt-2';
  if (type === 'h3') return 'text-lg font-semibold mt-1';
  if (type === 'h4') return 'text-base font-semibold';
  return 'text-sm leading-6';
}

interface VersionHistoryViewerProps {
  selectedVersion: DocumentVersion;
  previousVersion?: DocumentVersion;
  isLatest: boolean;
  highlightChanges: boolean;
  canRestore: boolean;
  onExit: () => void;
  onRestoreVersion: (version: DocumentVersion) => void;
}

export function VersionHistoryViewer({
  selectedVersion,
  previousVersion,
  isLatest,
  highlightChanges,
  canRestore,
  onExit,
  onRestoreVersion,
}: VersionHistoryViewerProps) {
  const comparison = useMemo(
    () => compareDocumentVersions(selectedVersion, previousVersion),
    [selectedVersion, previousVersion],
  );
  const canvasRef = useRef<HTMLDivElement>(null);
  const [activeChangeIndex, setActiveChangeIndex] = useState(0);

  useEffect(() => {
    setActiveChangeIndex(0);
    if (canvasRef.current) canvasRef.current.scrollTop = 0;
  }, [selectedVersion.id]);

  const totalChanges = highlightChanges ? comparison.totalChanges : 0;

  useEffect(() => {
    if (!highlightChanges || totalChanges === 0 || !canvasRef.current) return;
    const target = canvasRef.current.querySelector<HTMLElement>(
      `[data-history-change-index="${activeChangeIndex}"]`,
    );
    target?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }, [activeChangeIndex, highlightChanges, totalChanges, selectedVersion.id]);

  const stepChange = (delta: number) => {
    if (totalChanges <= 0) return;
    setActiveChangeIndex(prev => (prev + delta + totalChanges) % totalChanges);
  };

  let changeSeq = 0;
  const nextChangeProps = (kind: 'added' | 'removed') => {
    if (!highlightChanges) return {};
    const index = changeSeq;
    changeSeq += 1;
    const isActive = index === activeChangeIndex;
    return {
      'data-diff-kind': kind,
      'data-history-change-index': index,
      'data-history-active-change': isActive ? 'true' : undefined,
      classNameSuffix: isActive ? 'ring-2 ring-[#1a73e8] ring-offset-1' : '',
    };
  };

  const renderStandaloneBlock = (block: Block, highlightKind?: 'added' | 'removed') => {
    const diffMeta = highlightKind ? nextChangeProps(highlightKind) : undefined;
    const toneClass = highlightKind === 'added'
      ? `${ADDED_CLASS} rounded-lg px-3 py-1.5`
      : highlightKind === 'removed'
        ? `${REMOVED_CLASS} rounded-lg px-3 py-1.5`
        : '';
    const activeRing = diffMeta?.classNameSuffix ?? '';
    const wrapperAttrs = diffMeta
      ? {
          'data-diff-kind': diffMeta['data-diff-kind'],
          'data-history-change-index': diffMeta['data-history-change-index'],
          'data-history-active-change': diffMeta['data-history-active-change'],
        }
      : {};

    if (block.type === 'divider') {
      return (
        <div {...wrapperAttrs} className={`py-2 ${toneClass} ${activeRing}`}>
          <hr className="border-[var(--ui-border)]" />
        </div>
      );
    }

    if (block.type === 'image') {
      return (
        <div {...wrapperAttrs} className={`rounded-xl border border-[var(--ui-border)] p-2 ${toneClass} ${activeRing}`}>
          {block.properties?.url ? (
            <img
              src={block.properties.url}
              alt={block.properties.caption || block.properties.fileName || 'Hình ảnh'}
              className="max-h-96 rounded-lg object-contain"
            />
          ) : (
            <div className="flex items-center gap-2 text-xs text-[var(--ui-muted)]">
              <ImageIcon className="size-4" />
              <span>Hình ảnh</span>
            </div>
          )}
        </div>
      );
    }

    if (block.type === 'table' && block.properties?.tableData) {
      const { headers, rows, cellInlineLinks } = block.properties.tableData;
      return (
        <div {...wrapperAttrs} className={`overflow-x-auto rounded-lg border border-[var(--ui-border)] ${toneClass} ${activeRing}`}>
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[var(--ui-subtle)]">
                {headers.map((header, idx) => (
                  <th key={idx} className="border border-[var(--ui-border)] px-2.5 py-1.5 text-left font-semibold">
                    {header || `Cột ${idx + 1}`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIdx) => (
                <tr key={rowIdx}>
                  {headers.map((_, colIdx) => (
                    <td key={colIdx} className="border border-[var(--ui-border)] px-2.5 py-1.5 align-top whitespace-pre-wrap">
                      {renderTextWithLinks(row[colIdx] || '', cellInlineLinks?.[`${rowIdx}:${colIdx}`])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (block.type === 'bullet' || block.type === 'numbered' || block.type === 'checklist') {
      const items = block.properties?.listItems?.length
        ? block.properties.listItems
        : block.content
          ? [{ id: `${block.id}-0`, content: block.content, checked: block.properties?.checked }]
          : [];
      return (
        <ul {...wrapperAttrs} className={`space-y-1.5 ${toneClass} ${activeRing}`}>
          {items.map((item, idx) => (
            <li
              key={item.id}
              className="flex items-start gap-2 text-sm leading-6"
              style={{ marginLeft: `${((item.level ?? 1) - 1) * 20}px` }}
            >
              <span aria-hidden="true" className="mt-0.5 shrink-0 font-medium">
                {block.type === 'checklist' ? (item.checked ? '☑' : '☐') : block.type === 'numbered' ? `${idx + 1}.` : '•'}
              </span>
              <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">
                {renderTextWithLinks(item.content || item.placeholder || '', item.inlineLinks)}
              </span>
            </li>
          ))}
        </ul>
      );
    }

    if (block.type === 'code') {
      return (
        <pre {...wrapperAttrs} className={`overflow-x-auto rounded-xl bg-[#1e1e1e] p-3 text-xs text-neutral-100 ${toneClass ? `${toneClass} !text-current` : ''} ${activeRing}`}>
          <code>{block.content || '// Mã nguồn'}</code>
        </pre>
      );
    }

    if (block.type === 'callout') {
      return (
        <div {...wrapperAttrs} className={`flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-sm ${toneClass} ${activeRing}`}>
          <span>{block.properties?.calloutIcon || '💡'}</span>
          <div className="min-w-0 flex-1 whitespace-pre-wrap">{block.content || block.properties?.placeholder || 'Ghi chú'}</div>
        </div>
      );
    }

    if (block.type === 'quote') {
      return (
        <blockquote {...wrapperAttrs} className={`border-l-3 border-[var(--ui-border-strong)] pl-3 italic text-sm ${toneClass} ${activeRing}`}>
          {block.content || block.properties?.placeholder}
        </blockquote>
      );
    }

    if (block.type === 'link') {
      return (
        <div {...wrapperAttrs} className={`flex items-center gap-2 text-sm text-[#1a73e8] underline ${toneClass} ${activeRing}`}>
          <LinkIcon className="size-3.5 shrink-0" />
          <span>{block.content || block.properties?.url || 'Liên kết'}</span>
        </div>
      );
    }

    if (block.type === 'file') {
      return (
        <div {...wrapperAttrs} className={`inline-flex items-center gap-2 rounded-lg border border-[var(--ui-border)] px-3 py-1.5 text-xs ${toneClass} ${activeRing}`}>
          <FileText className="size-3.5" />
          <span>{block.properties?.fileName || block.content || 'Tệp đính kèm'}</span>
        </div>
      );
    }

    if (block.type === 'meeting_info') {
      const p = block.properties;
      return (
        <div {...wrapperAttrs} className={`rounded-xl border border-[var(--ui-border)] p-3 text-xs space-y-1 ${toneClass} ${activeRing}`}>
          <p className="font-semibold text-sm">Thông tin cuộc họp</p>
          <p>Ngày: {p?.meetingDate || '—'} · Giờ: {p?.meetingTime || '—'}</p>
          <p>Địa điểm: {p?.meetingLocation || '—'}</p>
        </div>
      );
    }

    if (block.type === 'mind_map' && block.properties?.mindMap) {
      return (
        <div {...wrapperAttrs} className={`rounded-xl border border-[var(--ui-border)] p-3 text-sm ${toneClass} ${activeRing}`}>
          <span className="font-semibold">Sơ đồ tư duy: </span>
          <span>{block.properties.mindMap.label}</span>
        </div>
      );
    }

    if (block.type === 'spreadsheet') {
      const tabs = block.properties?.spreadsheetTabs;
      return (
        <div {...wrapperAttrs} className={`rounded-xl border border-[var(--ui-border)] p-3 text-sm ${toneClass} ${activeRing}`}>
          <span className="font-semibold">Bảng tính: </span>
          <span>{block.properties?.spreadsheetName || block.content || 'Bảng tính'} ({tabs?.length ?? 1} trang tính)</span>
        </div>
      );
    }

    const text = block.content || block.properties?.placeholder || '';
    return (
      <div {...wrapperAttrs} className={`${headingClass(block.type)} whitespace-pre-wrap break-words ${toneClass} ${activeRing}`}>
        {renderTextWithLinks(text, block.properties?.inlineLinks)}
      </div>
    );
  };

  const renderBlockDiff = (entry: BlockDiffEntry) => {
    if (entry.status === 'removed') {
      if (!highlightChanges) return null;
      return <div key={entry.key}>{renderStandaloneBlock(entry.block, 'removed')}</div>;
    }

    if (entry.status === 'added') {
      return <div key={entry.key}>{renderStandaloneBlock(entry.block, highlightChanges ? 'added' : undefined)}</div>;
    }

    if (entry.status === 'equal') {
      return <div key={entry.key}>{renderStandaloneBlock(entry.block)}</div>;
    }

    // Updated block
    if (!highlightChanges) {
      return <div key={entry.key}>{renderStandaloneBlock(entry.block)}</div>;
    }

    if (entry.listDiffs) {
      const isNumbered = entry.block.type === 'numbered';
      const isChecklist = entry.block.type === 'checklist';
      let visibleNumber = 0;

      return (
        <ul key={entry.key} className="space-y-1.5">
          {entry.listDiffs.map((item, idx) => {
            if (item.status === 'removed') {
              const meta = nextChangeProps('removed');
              return (
                <li
                  key={`rem-${item.id}-${idx}`}
                  data-diff-kind="removed"
                  data-history-change-index={meta['data-history-change-index']}
                  data-history-active-change={meta['data-history-active-change']}
                  className={`flex items-start gap-2 rounded-md px-2 py-0.5 text-sm leading-6 ${REMOVED_CLASS} ${meta.classNameSuffix ?? ''}`}
                  style={{ marginLeft: `${((item.level ?? 1) - 1) * 20}px` }}
                >
                  <span aria-hidden="true" className="shrink-0">–</span>
                  <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">{item.content}</span>
                </li>
              );
            }

            visibleNumber += 1;
            const marker = isChecklist ? (item.checked ? '☑' : '☐') : isNumbered ? `${visibleNumber}.` : '•';

            if (item.status === 'updated') {
              const remMeta = item.previousContent !== undefined ? nextChangeProps('removed') : undefined;
              const addMeta = nextChangeProps('added');
              return (
                <li key={item.id} className="space-y-1" style={{ marginLeft: `${((item.level ?? 1) - 1) * 20}px` }}>
                  {item.previousContent !== undefined && remMeta && (
                    <div
                      data-diff-kind="removed"
                      data-history-change-index={remMeta['data-history-change-index']}
                      data-history-active-change={remMeta['data-history-active-change']}
                      className={`flex items-start gap-2 rounded-md px-2 py-0.5 text-sm leading-6 ${REMOVED_CLASS} ${remMeta.classNameSuffix ?? ''}`}
                    >
                      <span aria-hidden="true" className="shrink-0">{marker}</span>
                      <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">{item.previousContent}</span>
                    </div>
                  )}
                  <div
                    data-diff-kind="added"
                    data-history-change-index={addMeta['data-history-change-index']}
                    data-history-active-change={addMeta['data-history-active-change']}
                    className={`flex items-start gap-2 rounded-md px-2 py-0.5 text-sm leading-6 ${ADDED_CLASS} ${addMeta.classNameSuffix ?? ''}`}
                  >
                    <span aria-hidden="true" className="shrink-0">{marker}</span>
                    <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">{item.content}</span>
                  </div>
                </li>
              );
            }

            if (item.status === 'added') {
              const addMeta = nextChangeProps('added');
              return (
                <li
                  key={item.id}
                  data-diff-kind="added"
                  data-history-change-index={addMeta['data-history-change-index']}
                  data-history-active-change={addMeta['data-history-active-change']}
                  className={`flex items-start gap-2 rounded-md px-2 py-0.5 text-sm leading-6 ${ADDED_CLASS} ${addMeta.classNameSuffix ?? ''}`}
                  style={{ marginLeft: `${((item.level ?? 1) - 1) * 20}px` }}
                >
                  <span aria-hidden="true" className="shrink-0">{marker}</span>
                  <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">{item.content}</span>
                </li>
              );
            }

            return (
              <li
                key={item.id}
                className="flex items-start gap-2 text-sm leading-6 text-[var(--ui-text)]"
                style={{ marginLeft: `${((item.level ?? 1) - 1) * 20}px` }}
              >
                <span aria-hidden="true" className="shrink-0">{marker}</span>
                <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">{item.content}</span>
              </li>
            );
          })}
        </ul>
      );
    }

    if (entry.tableRowDiffs && entry.block.properties?.tableData) {
      const { headers } = entry.block.properties.tableData;
      return (
        <div key={entry.key} className="overflow-x-auto rounded-lg border border-[var(--ui-border)]">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[var(--ui-subtle)]">
                {headers.map((header, idx) => (
                  <th key={idx} className="border border-[var(--ui-border)] px-2.5 py-1.5 text-left font-semibold">
                    {header || `Cột ${idx + 1}`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {entry.tableRowDiffs.map((row, rIdx) => {
                if (row.status === 'equal') {
                  return (
                    <tr key={rIdx}>
                      {headers.map((_, cIdx) => (
                        <td key={cIdx} className="border border-[var(--ui-border)] px-2.5 py-1.5 align-top whitespace-pre-wrap">
                          {row.cells[cIdx] || '\u00a0'}
                        </td>
                      ))}
                    </tr>
                  );
                }
                if (row.status === 'removed' || row.status === 'added') {
                  const kind = row.status === 'added' ? 'added' : 'removed';
                  const meta = nextChangeProps(kind);
                  return (
                    <tr
                      key={rIdx}
                      data-diff-kind={kind}
                      data-history-change-index={meta['data-history-change-index']}
                      data-history-active-change={meta['data-history-active-change']}
                      className={`${kind === 'added' ? ADDED_CLASS : REMOVED_CLASS} ${meta.classNameSuffix ?? ''}`}
                    >
                      {headers.map((_, cIdx) => (
                        <td key={cIdx} className="border border-[var(--ui-border)] px-2.5 py-1.5 align-top whitespace-pre-wrap">
                          {row.cells[cIdx] || '\u00a0'}
                        </td>
                      ))}
                    </tr>
                  );
                }
                const meta = nextChangeProps('added');
                return (
                  <tr
                    key={rIdx}
                    data-history-change-index={meta['data-history-change-index']}
                    data-history-active-change={meta['data-history-active-change']}
                    className={meta.classNameSuffix}
                  >
                    {headers.map((_, cIdx) => {
                      const nextCell = row.cells[cIdx] || '';
                      const prevCell = row.previousCells?.[cIdx] ?? '';
                      const changed = nextCell !== prevCell;
                      return (
                        <td key={cIdx} className="border border-[var(--ui-border)] px-2.5 py-1.5 align-top whitespace-pre-wrap">
                          {changed ? (
                            <div className="space-y-0.5">
                              {prevCell && (
                                <div data-diff-kind="removed" className={`rounded px-1 ${REMOVED_CLASS}`}>
                                  {prevCell}
                                </div>
                              )}
                              <div data-diff-kind="added" className={`rounded px-1 ${ADDED_CLASS}`}>
                                {nextCell || '\u00a0'}
                              </div>
                            </div>
                          ) : (
                            nextCell || '\u00a0'
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
    }

    if (entry.lineDiffs) {
      const baseStyle = headingClass(entry.block.type);
      const isCode = entry.block.type === 'code';
      return (
        <div
          key={entry.key}
          className={
            isCode
              ? 'overflow-x-auto rounded-xl bg-[#1e1e1e] p-3 font-mono text-xs text-neutral-100 space-y-1'
              : `${baseStyle} space-y-1`
          }
        >
          {entry.lineDiffs.map((line, lIdx) => {
            if (line.kind === 'equal') {
              return (
                <div key={lIdx} className="whitespace-pre-wrap break-words">
                  {line.text || '\u00a0'}
                </div>
              );
            }
            const meta = nextChangeProps(line.kind);
            return (
              <div
                key={lIdx}
                data-diff-kind={line.kind}
                data-history-change-index={meta['data-history-change-index']}
                data-history-active-change={meta['data-history-active-change']}
                className={`whitespace-pre-wrap break-words rounded-md px-2 py-0.5 ${
                  line.kind === 'added' ? ADDED_CLASS : REMOVED_CLASS
                } ${meta.classNameSuffix ?? ''}`}
              >
                {line.text || '\u00a0'}
              </div>
            );
          })}
        </div>
      );
    }

    return <div key={entry.key}>{renderStandaloneBlock(entry.block, 'added')}</div>;
  };

  const titleDiffRemovedMeta =
    highlightChanges && comparison.titleStatus === 'updated' && comparison.previousTitle
      ? nextChangeProps('removed')
      : undefined;
  const titleDiffAddedMeta =
    highlightChanges && comparison.titleStatus === 'updated'
      ? nextChangeProps('added')
      : undefined;

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--ui-subtle)]/50">
      {/* Google Docs style top bar for Version History */}
      <div
        data-history-toolbar
        className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 sm:px-6 py-2.5"
      >
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <button
            type="button"
            aria-label="Thoát lịch sử chỉnh sửa"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ui-text)] hover:bg-[var(--ui-hover)] cursor-pointer"
          >
            <ArrowLeft className="size-3.5" />
            <span>Quay lại</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm font-semibold text-[var(--ui-text)] truncate">
              {formatHistoryDateTime(selectedVersion.createdAt)}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ui-border)] bg-[var(--ui-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--ui-text-secondary)]">
              <span
                aria-hidden="true"
                className="size-2 rounded-full shrink-0"
                style={{ backgroundColor: selectedVersion.author.color }}
              />
              <span>{selectedVersion.author.name}</span>
            </span>
            {isLatest && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                <Check className="size-3" />
                <span>Phiên bản hiện tại</span>
              </span>
            )}
          </div>

          {!isLatest && canRestore && (
            <button
              type="button"
              onClick={() => onRestoreVersion(selectedVersion)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1a73e8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1557b0] cursor-pointer shadow-2xs"
            >
              <RotateCcw className="size-3.5" />
              <span>Khôi phục phiên bản này</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-xs text-[var(--ui-text-secondary)] shrink-0">
          <span data-history-change-total className="font-medium px-1.5">
            Tổng số: {totalChanges} nội dung chỉnh sửa
          </span>
          <button
            type="button"
            aria-label="Chỉnh sửa trước"
            title="Chỉnh sửa trước"
            disabled={totalChanges === 0}
            onClick={() => stepChange(-1)}
            className="rounded-lg border border-[var(--ui-border)] p-1 hover:bg-[var(--ui-hover)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronUp className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Chỉnh sửa tiếp theo"
            title="Chỉnh sửa tiếp theo"
            disabled={totalChanges === 0}
            onClick={() => stepChange(1)}
            className="rounded-lg border border-[var(--ui-border)] p-1 hover:bg-[var(--ui-hover)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronDown className="size-4" />
          </button>
        </div>
      </div>

      {/* Document Comparison Canvas */}
      <div ref={canvasRef} data-history-canvas className="min-h-0 flex-1 overflow-y-auto px-[5%] py-6">
        <div className="mx-auto w-full max-w-4xl rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-6 sm:p-10 shadow-xs space-y-4">
          {/* Title */}
          <div className="space-y-1.5">
            {highlightChanges && comparison.titleStatus === 'updated' ? (
              <>
                {comparison.previousTitle && titleDiffRemovedMeta && (
                  <h1
                    data-diff-kind="removed"
                    data-history-change-index={titleDiffRemovedMeta['data-history-change-index']}
                    data-history-active-change={titleDiffRemovedMeta['data-history-active-change']}
                    className={`rounded-lg px-3 py-1 text-2xl md:text-3xl font-bold tracking-tight ${REMOVED_CLASS} ${titleDiffRemovedMeta.classNameSuffix ?? ''}`}
                  >
                    {comparison.previousTitle}
                  </h1>
                )}
                {titleDiffAddedMeta && (
                  <h1
                    data-diff-kind="added"
                    data-history-change-index={titleDiffAddedMeta['data-history-change-index']}
                    data-history-active-change={titleDiffAddedMeta['data-history-active-change']}
                    className={`rounded-lg px-3 py-1 text-2xl md:text-3xl font-bold tracking-tight ${ADDED_CLASS} ${titleDiffAddedMeta.classNameSuffix ?? ''}`}
                  >
                    {comparison.title || 'Tài liệu không có tiêu đề'}
                  </h1>
                )}
              </>
            ) : (
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-[var(--ui-text)]">
                {comparison.title || 'Tài liệu không có tiêu đề'}
              </h1>
            )}
          </div>

          {/* Blocks Diff */}
          <div className="space-y-3 pt-2">
            {comparison.blocks.map(renderBlockDiff)}
          </div>
        </div>
      </div>
    </div>
  );
}
