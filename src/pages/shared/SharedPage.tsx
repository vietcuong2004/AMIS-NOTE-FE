import React from 'react';
import { LibraryView } from '@/features/library/components/LibraryView';
import { DocumentPageProps } from '@/features/library/types/pageTypes';

export function SharedPage({ documents, folders, actions }: DocumentPageProps) {
  return <LibraryView {...actions}
    documents={documents.filter(doc => doc.space === 'company' || doc.tags.includes('Được chia sẻ'))}
    folders={folders} showTabs={true} activeTab="shared" />;
}
