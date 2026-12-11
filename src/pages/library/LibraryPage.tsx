import React from 'react';
import { BookOpen } from 'lucide-react';

/** Placeholder view for the Library page while the feature is under development. */
export function LibraryPage() {
  return (
    <div className="flex flex-1 min-h-0 items-center justify-center overflow-y-auto bg-[var(--ui-surface)] p-6">
      <div className="flex max-w-md flex-col items-center gap-3 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-subtle)] text-[var(--ui-muted)]">
          <BookOpen className="h-6 w-6 stroke-[1.75]" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-[var(--ui-text)]">Thư viện</h1>
        <p className="text-sm text-[var(--ui-muted)]">Tính năng đang phát triển</p>
      </div>
    </div>
  );
}
