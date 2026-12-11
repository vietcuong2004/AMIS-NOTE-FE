import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  File as FileIcon,
  Paperclip,
  X,
} from 'lucide-react';
import { Block } from '@/types';
import { DocumentTask } from '@/features/tasks/utils/documentTasksStore';
import { downloadAttachment, readAttachment } from '@/services/storage/attachments';

export interface DocumentAttachmentEntry {
  id: string;
  name: string;
  kind: 'file' | 'image' | 'video' | 'audio';
  size?: string;
  attachmentId?: string;
  url?: string;
  sourceLabel: string;
  sourceType: 'block' | 'task';
  blockId?: string;
  taskId?: string;
}

const nameFromUrl = (url?: string, fallback = 'Tài liệu đính kèm') => {
  if (!url) return fallback;
  if (url.startsWith('data:')) return fallback;
  try {
    const parsed = new URL(url, 'http://app.local');
    const last = parsed.pathname.split('/').filter(Boolean).pop();
    return last ? decodeURIComponent(last) : fallback;
  } catch {
    return fallback;
  }
};

export const extractDocumentAttachments = (
  blocks: Block[],
  tasks: DocumentTask[] = [],
): DocumentAttachmentEntry[] => {
  const entries: DocumentAttachmentEntry[] = [];

  for (const block of blocks) {
    if (block.type === 'file' && (block.properties?.attachmentId || block.properties?.fileName || block.properties?.url)) {
      entries.push({
        id: `blk_${block.id}`,
        name: block.properties?.fileName || nameFromUrl(block.properties?.url, 'Tệp đính kèm'),
        kind: 'file',
        size: block.properties?.fileSize,
        attachmentId: block.properties?.attachmentId,
        url: block.properties?.url,
        sourceLabel: 'Nội dung tài liệu',
        sourceType: 'block',
        blockId: block.id,
      });
    } else if (block.type === 'image' && (block.properties?.url || block.properties?.fileName)) {
      entries.push({
        id: `blk_${block.id}`,
        name: block.properties?.fileName || block.content || nameFromUrl(block.properties?.url, 'Hình ảnh'),
        kind: 'image',
        size: block.properties?.fileSize,
        url: block.properties?.url,
        sourceLabel: 'Nội dung tài liệu',
        sourceType: 'block',
        blockId: block.id,
      });
    } else if (block.type === 'video' && (block.properties?.attachmentId || block.properties?.url || block.properties?.fileName)) {
      entries.push({
        id: `blk_${block.id}`,
        name: block.properties?.fileName || block.content || nameFromUrl(block.properties?.url, 'Video'),
        kind: 'video',
        size: block.properties?.fileSize,
        attachmentId: block.properties?.attachmentId,
        url: block.properties?.url,
        sourceLabel: 'Nội dung tài liệu',
        sourceType: 'block',
        blockId: block.id,
      });
    } else if (block.type === 'audio' && (block.properties?.attachmentId || block.properties?.url || block.properties?.fileName)) {
      entries.push({
        id: `blk_${block.id}`,
        name: block.properties?.fileName || block.content || nameFromUrl(block.properties?.url, 'Âm thanh'),
        kind: 'audio',
        size: block.properties?.fileSize,
        attachmentId: block.properties?.attachmentId,
        url: block.properties?.url,
        sourceLabel: 'Nội dung tài liệu',
        sourceType: 'block',
        blockId: block.id,
      });
    }
  }

  for (const task of tasks) {
    for (const att of task.attachments) {
      entries.push({
        id: `tsk_${task.id}_${att.id}`,
        name: att.name,
        kind: att.isImage ? 'image' : 'file',
        size: att.size,
        attachmentId: att.attachmentId,
        url: att.url,
        sourceLabel: `Công việc: ${task.title}`,
        sourceType: 'task',
        taskId: task.id,
      });
    }
  }

  return entries;
};

const formatByteSize = (bytes: number): string => {
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${bytes} B`;
};

const getFileExtension = (name: string, url?: string): string => {
  const fromName = /\.([a-z0-9]+)$/i.exec(name.trim());
  if (fromName) return fromName[1].toLowerCase();
  if (url && !url.startsWith('data:')) {
    const fromUrl = /\.([a-z0-9]+)(?:$|[?#])/i.exec(url);
    if (fromUrl) return fromUrl[1].toLowerCase();
  }
  return '';
};

interface DocumentAttachmentsTabProps {
  blocks: Block[];
  tasks: DocumentTask[];
  onToast?: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

export const DocumentAttachmentsTab: React.FC<DocumentAttachmentsTabProps> = ({
  blocks,
  tasks,
  onToast,
}) => {
  const [previewEntry, setPreviewEntry] = useState<DocumentAttachmentEntry | null>(null);
  const [resolvedPreview, setResolvedPreview] = useState<{
    url?: string;
    mimeType?: string;
    sizeLabel?: string;
    textContent?: string;
    loading: boolean;
  }>({ loading: false });

  const entries = useMemo(() => extractDocumentAttachments(blocks, tasks), [blocks, tasks]);
  const downloadableEntries = useMemo(
    () => entries.filter((entry) => Boolean(entry.attachmentId || entry.url)),
    [entries],
  );

  useEffect(() => {
    if (!previewEntry) {
      setResolvedPreview({ loading: false });
      return;
    }

    let cancelled = false;
    let createdObjectUrl: string | undefined;

    const loadPreview = async () => {
      if (previewEntry.attachmentId) {
        setResolvedPreview({ sizeLabel: previewEntry.size, loading: true });
        try {
          const blob = await readAttachment(previewEntry.attachmentId);
          if (cancelled) return;
          if (!blob) {
            setResolvedPreview({ sizeLabel: previewEntry.size, loading: false });
            return;
          }
          const sizeLabel = previewEntry.size || formatByteSize(blob.size);
          const mimeType = blob.type || undefined;
          const isText = mimeType?.startsWith('text/') || ['txt', 'md', 'json', 'csv', 'log'].includes(getFileExtension(previewEntry.name));
          if (isText) {
            const textContent = await blob.text();
            if (!cancelled) setResolvedPreview({ mimeType, sizeLabel, textContent, loading: false });
            return;
          }
          if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
            createdObjectUrl = URL.createObjectURL(blob);
          }
          if (!cancelled) {
            setResolvedPreview({ url: createdObjectUrl ?? previewEntry.url, mimeType, sizeLabel, loading: false });
          }
        } catch {
          if (!cancelled) setResolvedPreview({ sizeLabel: previewEntry.size, loading: false });
        }
        return;
      }

      setResolvedPreview({ url: previewEntry.url, sizeLabel: previewEntry.size, loading: false });
    };

    void loadPreview();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setPreviewEntry(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelled = true;
      window.removeEventListener('keydown', handleKeyDown);
      if (createdObjectUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [previewEntry]);

  const handleDownload = async (entry: DocumentAttachmentEntry) => {
    try {
      if (entry.attachmentId) {
        const blob = await readAttachment(entry.attachmentId);
        if (!blob) {
          onToast?.('Không tìm thấy tệp trong phiên làm việc hiện tại.', 'error');
          return;
        }
        downloadAttachment(blob, entry.name);
        return;
      }
      if (entry.url) {
        const anchor = document.createElement('a');
        anchor.href = entry.url;
        anchor.download = entry.name.replace(/[\\/:*?"<>|]/g, '_');
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        document.body.append(anchor);
        anchor.click();
        anchor.remove();
      }
    } catch {
      onToast?.('Không tải xuống được tệp.', 'error');
    }
  };

  const handleDownloadAll = async () => {
    for (const entry of downloadableEntries) {
      await handleDownload(entry);
    }
  };

  const renderPreviewBody = (entry: DocumentAttachmentEntry) => {
    if (resolvedPreview.loading) {
      return (
        <div className="flex flex-1 items-center justify-center text-sm text-white/75">
          Đang tải xem trước tài liệu…
        </div>
      );
    }

    const ext = getFileExtension(entry.name, resolvedPreview.url ?? entry.url);
    const mime = resolvedPreview.mimeType ?? '';
    const previewUrl = resolvedPreview.url ?? entry.url;

    if (resolvedPreview.textContent !== undefined) {
      return (
        <div className="flex-1 overflow-auto p-6">
          <pre className="mx-auto max-w-4xl whitespace-pre-wrap rounded-md bg-white p-6 text-xs text-slate-800 shadow-lg">
            {resolvedPreview.textContent}
          </pre>
        </div>
      );
    }

    if ((ext === 'pdf' || mime === 'application/pdf') && previewUrl) {
      return (
        <iframe
          src={previewUrl}
          title={entry.name}
          className="h-full w-full flex-1 border-0 bg-white"
        />
      );
    }

    if ((entry.kind === 'image' || mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp'].includes(ext)) && previewUrl) {
      return (
        <div className="flex flex-1 items-center justify-center overflow-auto p-6">
          <img
            src={previewUrl}
            alt={entry.name}
            className="max-h-full max-w-full rounded object-contain shadow-2xl"
          />
        </div>
      );
    }

    if ((entry.kind === 'video' || mime.startsWith('video/') || ['mp4', 'webm', 'ogg', 'mov'].includes(ext)) && previewUrl) {
      return (
        <div className="flex flex-1 items-center justify-center p-6">
          <video src={previewUrl} controls className="max-h-full max-w-full rounded shadow-2xl" />
        </div>
      );
    }

    if ((entry.kind === 'audio' || mime.startsWith('audio/') || ['mp3', 'wav', 'm4a', 'aac'].includes(ext)) && previewUrl) {
      return (
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="rounded-xl bg-white/10 p-6 text-center text-white">
            <p className="mb-3 text-sm font-medium">{entry.name}</p>
            <audio src={previewUrl} controls />
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="flex max-w-md flex-col items-center gap-3 rounded-xl bg-white/10 px-6 py-8 text-center text-white">
          <FileIcon aria-hidden="true" className="h-10 w-10 text-white/75" />
          <p className="text-sm font-medium">Không hỗ trợ xem trước trực tiếp định dạng tệp này</p>
          {(entry.attachmentId || entry.url) && (
            <button
              type="button"
              onClick={() => void handleDownload(entry)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1f59b6] px-4 py-2 text-xs font-medium text-white hover:bg-[#194b9b] cursor-pointer"
            >
              <Download aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Tải xuống</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      data-doc-attachments-tab
      className="flex flex-1 min-w-0 flex-col overflow-y-auto bg-[var(--ui-subtle)]/35 px-4 py-4 sm:px-6"
    >
      <div className="flex flex-1 min-h-0 w-full flex-col space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base sm:text-lg font-bold text-[var(--ui-text)]">
            Tài liệu đính kèm
          </h2>
          <button
            type="button"
            disabled={downloadableEntries.length === 0}
            onClick={() => void handleDownloadAll()}
            className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-[#1f59b6] hover:underline disabled:opacity-40 disabled:no-underline cursor-pointer"
          >
            <Download aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Tải xuống tất cả</span>
          </button>
        </div>

        {/* Full-width attachments card */}
        <div className="flex-1 overflow-y-auto rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)]">
          {entries.length === 0 ? (
            <div className="px-4 py-12 text-center text-xs text-[var(--ui-muted)]">
              Chưa có tệp, hình ảnh hoặc tài liệu đính kèm nào trong tài liệu này.
            </div>
          ) : (
            <div>
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  data-attachment-row={entry.id}
                  className="group flex items-center justify-between gap-3 border-b border-[var(--ui-border)] px-4 py-3 hover:bg-[var(--ui-hover)]/40 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewEntry(entry)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                  >
                    <Paperclip aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--ui-muted)]" />
                    <span
                      className="truncate text-xs sm:text-[13px] font-medium text-[#1f59b6] group-hover:underline"
                      title={entry.name}
                    >
                      {entry.name}
                    </span>
                  </button>

                  {(entry.attachmentId || entry.url) && (
                    <div className="flex shrink-0 items-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                      <button
                        type="button"
                        aria-label={`Tải xuống ${entry.name}`}
                        title="Tải xuống"
                        onClick={() => void handleDownload(entry)}
                        className="rounded p-1 text-[var(--ui-muted)] hover:bg-[var(--ui-hover)] hover:text-[#1f59b6] cursor-pointer"
                      >
                        <Download aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Attachment Preview Overlay Dialog */}
      {previewEntry && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Xem trước ${previewEntry.name}`}
          data-attachment-preview-dialog
          className="no-print fixed inset-0 z-[130] flex flex-col bg-[#2b2b2b]"
        >
          <header className="flex shrink-0 items-center justify-between gap-4 bg-[#0d3b66] px-4 py-2.5 text-white shadow-md sm:px-5">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-white" title={previewEntry.name}>
                {previewEntry.name}
              </h3>
              <p className="text-xs text-white/80">
                {`Dung lượng: ${resolvedPreview.sizeLabel || previewEntry.size || 'Không rõ'}`}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {(previewEntry.attachmentId || previewEntry.url) && (
                <button
                  type="button"
                  onClick={() => void handleDownload(previewEntry)}
                  className="rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium text-white hover:bg-white/15 transition-colors cursor-pointer"
                >
                  Tải xuống
                </button>
              )}
              <button
                type="button"
                aria-label="Đóng xem trước tài liệu đính kèm"
                onClick={() => setPreviewEntry(null)}
                className="rounded-md p-1.5 text-white/90 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </header>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#2b2b2b]">
            {renderPreviewBody(previewEntry)}
          </div>
        </div>
      )}
    </div>
  );
};
