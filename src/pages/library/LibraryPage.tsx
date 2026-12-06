import React from 'react';
import { LibraryView } from '@/features/library/components/LibraryView';
import { DocumentPageProps } from '@/features/library/types/pageTypes';

export function LibraryPage({ documents, folders, actions }: DocumentPageProps) {
  return <LibraryView {...actions} documents={documents} folders={folders} showTabs={true} activeTab="all" />;
}
