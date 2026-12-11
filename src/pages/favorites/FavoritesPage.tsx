import React from 'react';
import { DocumentPageProps } from '@/features/library/types/pageTypes';
import { WorkspaceDocumentListView } from '@/features/library/components/WorkspaceDocumentListView';

export function FavoritesPage({ documents, folders, actions }: DocumentPageProps) {
  const favoriteDocs = documents
    .filter((doc) => !doc.isTrash && doc.isFavorite)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

  return (
    <WorkspaceDocumentListView
      pageId="favorites"
      title="Yêu thích"
      documents={favoriteDocs}
      folders={folders}
      actions={actions}
      emptyMessage="Chưa có tài liệu nào được gắn sao yêu thích."
    />
  );
}
