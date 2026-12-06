import React from 'react';
import { LibraryView } from '@/features/library/components/LibraryView';
import { DocumentPageProps } from '@/features/library/types/pageTypes';

export function PrivatePage({ documents, folders, actions }: DocumentPageProps) {
  return <LibraryView {...actions}
    documents={documents.filter(doc => doc.space === 'personal')} folders={folders.filter(folder => folder.space === 'personal')}
    showTabs={true} activeTab="mine" defaultSpace="personal" />;
}
