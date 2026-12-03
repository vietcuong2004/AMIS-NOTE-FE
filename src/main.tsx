import {createRoot} from 'react-dom/client';
import App from '@/app/App.tsx';
import '@/styles/global.css';
import { resetLocationAfterReload } from '@/app/router/browserRouter';
import { viewForLocation } from '@/app/router/routes';
import { readSavedMindMapDocuments } from '@/services/storage/mindMapStorage';

resetLocationAfterReload(window, () => {
  const view = viewForLocation(window.location.pathname + window.location.search + window.location.hash);
  return view.type === 'document' && readSavedMindMapDocuments().some(doc => doc.id === view.documentId && !doc.isTrash);
});
createRoot(document.getElementById('root')!).render(<App />);
