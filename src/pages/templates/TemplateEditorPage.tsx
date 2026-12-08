import React, { ComponentProps } from 'react';
import { BlockEditor } from '@/features/editor/components/BlockEditor';
import { getCustomTemplates, updateCustomTemplate } from '@/features/templates/utils/templateStore';
import { CURRENT_USER } from '@/mocks/mockData';
import { NotFoundPage } from '@/pages/errors/NotFoundPage';
import type { Document, Folder, ViewState } from '@/types';

export function TemplateEditorPage({
  templateId,
  folders,
  editor,
  onNavigate,
}: {
  templateId: string;
  folders: Folder[];
  editor: Omit<ComponentProps<typeof BlockEditor>, 'document'>;
  onNavigate: (view: ViewState) => void;
}) {
  const template = getCustomTemplates().find(item => item.id === templateId);
  if (!template) {
    return (
      <NotFoundPage
        title="Mẫu ghi chú không khả dụng"
        onGoHome={() => onNavigate({ type: 'templates' })}
      />
    );
  }

  const templateDoc: Document = {
    id: template.id,
    title: template.title,
    icon: template.icon,
    space: 'personal',
    folderId: null,
    type: template.type,
    tags: template.tags,
    blocks: template.blocks,
    permission: 'owner',
    isPrivate: true,
    author: {
      ...CURRENT_USER,
      id: template.author.id,
      name: template.author.name,
    },
    isFavorite: false,
    isTrash: false,
    createdAt: template.createdAt,
    updatedAt: template.updatedAt,
  };

  return (
    <BlockEditor
      key={template.id}
      {...editor}
      document={templateDoc}
      folders={folders}
      onUpdateDocument={updated => {
        updateCustomTemplate(template.id, {
          title: updated.title,
          blocks: updated.blocks,
        });
      }}
      templateMode={{
        description: template.description,
        onBackToTemplates: () => onNavigate({ type: 'templates' }),
      }}
    />
  );
}
