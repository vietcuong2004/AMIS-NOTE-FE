import React, { ComponentProps } from 'react';
import { SpaceType, ViewState } from '@/types';
import { BlockEditor } from '@/features/editor/components/BlockEditor';
import { DocumentPageProps } from '@/features/library/types/pageTypes';
import { PrivatePage } from '@/pages/private/PrivatePage';
import { CompanyPage } from '@/pages/company/CompanyPage';
import { TemplatesPage } from '@/pages/templates/TemplatesPage';
import { TemplateEditorPage } from '@/pages/templates/TemplateEditorPage';
import { LibraryPage } from '@/pages/library/LibraryPage';
import { FavoritesPage } from '@/pages/favorites/FavoritesPage';
import { UnclassifiedPage } from '@/pages/unclassified/UnclassifiedPage';
import { RecentPage } from '@/pages/recent/RecentPage';
import { MeetingsPage } from '@/pages/meetings/MeetingsPage';
import { SharedPage } from '@/pages/shared/SharedPage';
import { FolderPage } from '@/pages/folders/FolderPage';
import { DocumentPage } from '@/pages/documents/DocumentPage';
import { TrashPage } from '@/pages/trash/TrashPage';
import { NotFoundPage } from '@/pages/errors/NotFoundPage';
import { MindMapTemplatesPage } from '@/pages/templates/MindMapTemplatesPage';
import { ExcelTemplatesPage } from '@/pages/templates/ExcelTemplatesPage';
import { SearchPage } from '@/pages/search/SearchPage';
import { SettingsPage } from '@/pages/settings/SettingsPage';

export interface AppPagesProps extends DocumentPageProps {
  view: ViewState;
  activeSpace?: SpaceType;
  onSpaceChange?: (space: SpaceType) => void;
  onNavigate: (view: ViewState) => void;
  onUseTemplate: (id: string, space?: SpaceType, folderId?: string) => void;
  editor: Omit<ComponentProps<typeof BlockEditor>, 'document'>;
  trash: Omit<ComponentProps<typeof TrashPage>, 'documents'>;
}

export function AppPages({ view, activeSpace = 'personal', onSpaceChange, onNavigate, onUseTemplate, editor, trash, ...workspace }: AppPagesProps) {
  switch (view.type) {
    case 'space_root': return <FolderPage key={view.space} {...workspace} folderId={''} rootSpace={view.space} onNavigate={onNavigate} />;
    case 'mind_maps': return <MindMapTemplatesPage space={view.space}
      onBack={() => onNavigate({ type: 'space_root', space: view.space })} onUseTemplate={id => onUseTemplate(id, view.space)} />;
    case 'excel_templates': {
      const folder = workspace.folders.find(item => item.id === view.folderId && item.space === view.space);
      return <ExcelTemplatesPage space={view.space} folder={folder}
        onBack={() => onNavigate(folder ? { type: 'folder', folderId: folder.id } : { type: 'space_root', space: view.space })}
        onUseTemplate={id => onUseTemplate(id, view.space, folder?.id)} />;
    }
    case 'private': return <PrivatePage {...workspace} />;
    case 'company': return <CompanyPage {...workspace} />;
    case 'templates': return <TemplatesPage activeSpace={activeSpace}
      onEditTemplate={templateId => onNavigate({ type: 'template_editor', templateId })}
      onUseTemplate={(id, space) => onUseTemplate(id, space ?? activeSpace)} />;
    case 'template_editor': return <TemplateEditorPage templateId={view.templateId} folders={workspace.folders}
      editor={editor} onNavigate={onNavigate} />;
    case 'library': return <LibraryPage {...workspace} />;
    case 'favorite': return <FavoritesPage {...workspace} onNavigate={onNavigate} />;
    case 'recent': return <RecentPage {...workspace} />;
    case 'search': return <SearchPage view={view} documents={workspace.documents} folders={workspace.folders} onNavigate={onNavigate} />;
    case 'unclassified': return <UnclassifiedPage {...workspace} space={view.space} />;
    case 'meeting_notes': return <MeetingsPage {...workspace} />;
    case 'shared': return <SharedPage {...workspace} />;
    case 'folder': return <FolderPage key={view.folderId} {...workspace} folderId={view.folderId} onNavigate={onNavigate} />;
    case 'document': return <DocumentPage {...workspace} documentId={view.documentId} editor={editor} onGoHome={() => onNavigate({ type: 'space_root', space: 'personal' })} />;
    case 'trash': return <TrashPage {...trash} folders={workspace.folders} documents={workspace.documents} />;
    case 'settings': return <SettingsPage onBack={() => onNavigate({ type: 'space_root', space: activeSpace })} onToast={editor.onToast} />;
    case 'not_found': return <NotFoundPage onGoHome={() => onNavigate({ type: 'space_root', space: 'personal' })} />;
  }
}
