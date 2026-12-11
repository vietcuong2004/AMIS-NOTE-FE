import React from 'react';
import { DocumentPageProps } from '@/features/library/types/pageTypes';
import { WorkspaceDocumentListView } from '@/features/library/components/WorkspaceDocumentListView';

export function SharedDocumentsPage({ documents, folders, actions }: DocumentPageProps) {
  const sharedDocs = documents
    .filter(
      (doc) =>
        !doc.isTrash &&
        (doc.space === 'company' || doc.tags.includes('Được chia sẻ') || !doc.isPrivate),
    )
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

  return (
    <WorkspaceDocumentListView
      pageId="shared-documents"
      title="Tài liệu được chia sẻ"
      documents={sharedDocs}
      folders={folders}
      actions={actions}
      emptyMessage="Chưa có tài liệu được chia sẻ với bạn."
    />
  );
}
