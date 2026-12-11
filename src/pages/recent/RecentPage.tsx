import React from 'react';
import { DocumentPageProps } from '@/features/library/types/pageTypes';
import { WorkspaceDocumentListView } from '@/features/library/components/WorkspaceDocumentListView';

export function RecentPage({ documents, folders, actions }: DocumentPageProps) {
  const recent = documents
    .filter((doc) => !doc.isTrash)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

  return (
    <WorkspaceDocumentListView
      pageId="recent"
      title="Gần đây"
      documents={recent}
      folders={folders}
      actions={actions}
      emptyMessage="Chưa có tài liệu gần đây."
    />
  );
}
