import React, { useEffect, useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface UnsavedChangesDialogProps {
  isOpen: boolean;
  documentTitle: string;
  mode: 'leave' | 'cancel_edit';
  onSaveAndContinue?: () => void;
  onDiscard: () => void;
  onStay: () => void;
}

export const UnsavedChangesDialog: React.FC<UnsavedChangesDialogProps> = ({
  isOpen,
  documentTitle,
  mode,
  onSaveAndContinue,
  onDiscard,
  onStay,
}) => {
  const stayButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    stayButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onStay();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onStay]);

  if (!isOpen) return null;

  const titleText =
    mode === 'cancel_edit' ? 'Hủy các thay đổi chưa lưu?' : 'Bạn có thay đổi chưa lưu';
  const bodyText =
    mode === 'cancel_edit'
      ? `Các chỉnh sửa trên tài liệu "${documentTitle || 'Không có tiêu đề'}" sẽ bị bỏ và khôi phục về bản đã lưu gần nhất.`
      : `Tài liệu "${documentTitle || 'Không có tiêu đề'}" trong Tài liệu công ty có thay đổi chưa được lưu. Bạn có muốn lưu trước khi rời đi không?`;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/35 p-4 backdrop-blur-[1px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onStay();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="unsaved-dialog-title"
        aria-describedby="unsaved-dialog-desc"
        className="w-full max-w-md rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface)] p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600">
              <AlertTriangle aria-hidden="true" className="h-5 w-5" />
            </span>
            <div>
              <h2 id="unsaved-dialog-title" className="text-base font-semibold text-[var(--ui-text)]">
                {titleText}
              </h2>
              <p id="unsaved-dialog-desc" className="mt-1.5 text-sm leading-relaxed text-[var(--ui-muted)]">
                {bodyText}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Đóng hộp thoại"
            onClick={onStay}
            className="rounded-lg p-1 text-[var(--ui-tertiary)] hover:bg-[var(--ui-hover)] hover:text-[var(--ui-text)] cursor-pointer"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
          <button
            ref={stayButtonRef}
            type="button"
            onClick={onStay}
            className="rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3.5 py-2 text-xs font-medium text-[var(--ui-text)] hover:bg-[var(--ui-hover)] cursor-pointer"
          >
            Ở lại chỉnh sửa
          </button>
          <button
            type="button"
            onClick={onDiscard}
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-100 cursor-pointer"
          >
            Bỏ thay đổi
          </button>
          {mode === 'leave' && onSaveAndContinue && (
            <button
              type="button"
              onClick={onSaveAndContinue}
              className="rounded-xl bg-[#1f59b6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#194b9b] cursor-pointer"
            >
              Lưu và tiếp tục
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
