import React from 'react';
import { ArrowLeft, Info, RotateCcw } from 'lucide-react';
import {
  CompanySaveMode,
  DEFAULT_SAVE_SETTINGS,
  resetSaveSettings,
  updateSaveSettings,
  useSaveSettings,
} from '@/features/settings/utils/saveSettingsStore';

interface SettingsPageProps {
  onBack: () => void;
  onToast?: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  onBack,
  onToast,
}) => {
  const settings = useSaveSettings();
  const isDefault = settings.companySaveMode === DEFAULT_SAVE_SETTINGS.companySaveMode;

  const handleSaveModeChange = (mode: CompanySaveMode) => {
    updateSaveSettings({ companySaveMode: mode });
    onToast?.(
      mode === 'manual'
        ? 'Đã chuyển Tài liệu công ty sang Lưu thủ công'
        : 'Đã chuyển Tài liệu công ty sang Tự động lưu',
      'success',
    );
  };

  const handleReset = () => {
    resetSaveSettings();
    onToast?.('Đã khôi phục thiết lập mặc định', 'info');
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[var(--ui-subtle)]/40 px-4 py-5 sm:px-6 sm:py-6">
      <div className="mx-auto max-w-5xl space-y-4">
        {/* Clean flat header bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Quay lại"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-secondary)] hover:bg-[var(--ui-hover)] hover:text-[var(--ui-text)] cursor-pointer transition-colors"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            </button>
            <h1 className="text-lg font-semibold text-[var(--ui-text)]">
              Thiết lập tùy chọn lưu tài liệu
            </h1>
          </div>

          {!isDefault && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ui-text)] hover:bg-[var(--ui-hover)] cursor-pointer transition-colors"
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5 text-[var(--ui-muted)]" />
                <span>Khôi phục mặc định</span>
              </button>
            </div>
          )}
        </div>

        {/* Clean single white panel with info line + settings table */}
        <div className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs text-[var(--ui-muted)]">
            <Info aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>
              Tùy chọn cách lưu áp dụng cho không gian Tài liệu công ty khi tạo mới và chỉnh sửa tài liệu (thiết lập cá nhân áp dụng cho phiên làm việc của bạn).
            </span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[var(--ui-border)]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--ui-border)] bg-[var(--ui-subtle)]/60 text-[var(--ui-text)]">
                  <th className="w-[24%] px-4 py-2.5 font-semibold">Tùy chọn</th>
                  <th className="w-[46%] border-l border-[var(--ui-border)] px-4 py-2.5 font-semibold">
                    Mô tả
                  </th>
                  <th className="w-[30%] border-l border-[var(--ui-border)] px-4 py-2.5 font-semibold">
                    Giá trị
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ui-border)] text-[var(--ui-text)]">
                {/* Row 1: Save Mode for Company Space */}
                <tr>
                  <td className="px-4 py-3 font-medium align-top">
                    Cơ chế lưu — Tài liệu công ty
                  </td>
                  <td className="border-l border-[var(--ui-border)] px-4 py-3 text-[var(--ui-text-secondary)] leading-relaxed align-top">
                    <strong>Lưu thủ công:</strong> Tài liệu mở ở Chế độ xem, bấm Chỉnh sửa và bấm Lưu (Ctrl+S) để cập nhật.
                    {' '}
                    <strong>Tự động lưu:</strong> Soạn thảo ngay và hệ thống tự động lưu liên tục.
                  </td>
                  <td className="border-l border-[var(--ui-border)] px-4 py-3 align-top">
                    <div
                      role="radiogroup"
                      aria-label="Cơ chế lưu tài liệu công ty"
                      className="flex flex-col gap-2"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={settings.companySaveMode === 'manual'}
                        data-save-mode-option="manual"
                        onClick={() => handleSaveModeChange('manual')}
                        className="inline-flex items-center gap-2 text-left text-xs text-[var(--ui-text)] cursor-pointer"
                      >
                        <span
                          className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            settings.companySaveMode === 'manual'
                              ? 'border-[#1f59b6]'
                              : 'border-gray-300'
                          }`}
                        >
                          {settings.companySaveMode === 'manual' && (
                            <span className="h-2 w-2 rounded-full bg-[#1f59b6]" />
                          )}
                        </span>
                        <span className={settings.companySaveMode === 'manual' ? 'font-medium' : ''}>
                          Lưu thủ công (Mặc định)
                        </span>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={settings.companySaveMode === 'auto'}
                        data-save-mode-option="auto"
                        onClick={() => handleSaveModeChange('auto')}
                        className="inline-flex items-center gap-2 text-left text-xs text-[var(--ui-text)] cursor-pointer"
                      >
                        <span
                          className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            settings.companySaveMode === 'auto'
                              ? 'border-[#1f59b6]'
                              : 'border-gray-300'
                          }`}
                        >
                          {settings.companySaveMode === 'auto' && (
                            <span className="h-2 w-2 rounded-full bg-[#1f59b6]" />
                          )}
                        </span>
                        <span className={settings.companySaveMode === 'auto' ? 'font-medium' : ''}>
                          Tự động lưu
                        </span>
                      </button>
                    </div>
                  </td>
                </tr>

                {/* Row 2: Personal space default note */}
                <tr className="bg-[var(--ui-subtle)]/25">
                  <td className="px-4 py-3 font-medium text-[var(--ui-muted)] align-top">
                    Cơ chế lưu — Ghi chép của tôi
                  </td>
                  <td className="border-l border-[var(--ui-border)] px-4 py-3 text-[var(--ui-muted)] leading-relaxed align-top">
                    Không gian cá nhân luôn tự động lưu liên tục theo thời gian thực.
                  </td>
                  <td className="border-l border-[var(--ui-border)] px-4 py-3 text-[var(--ui-muted)] align-top">
                    Tự động lưu (Mặc định)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
