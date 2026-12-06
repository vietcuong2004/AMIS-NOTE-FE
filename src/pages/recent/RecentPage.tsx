import React from 'react';
import { DocumentPageProps } from '@/features/library/types/pageTypes';
import { DocumentListPage } from '@/features/library/components/DocumentListPage';

export function RecentPage({ documents, actions }: DocumentPageProps) {
  const recent = documents.filter(doc => !doc.isTrash)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).slice(0, 3);
  return <DocumentListPage title="Gần đây" description="Tài liệu được cập nhật gần nhất."
    emptyMessage="Chưa có tài liệu gần đây." documents={recent} onOpenDocument={actions.onOpenDocument} />;
}
