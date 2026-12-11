import { memoryStorage } from '@/services/storage/memoryStorage';
import { clearAttachments } from '@/services/storage/attachments';
import { MIND_MAP_DOCUMENTS_KEY } from '@/services/storage/mindMapStorage';
import { layoutConfig } from '@/app/config/layoutConfig';
import { ONBOARDING_DEFERRED_KEY, ONBOARDING_STATUS_KEY, ONBOARDING_STEP_KEY, tourSteps } from '@/features/onboarding/tourSteps';
import React, { act } from 'react';
import { before, beforeEach, after, afterEach, test } from 'node:test';
import { seedLegacyWorkspace } from '../fixtures/legacyMockWorkspace';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import type { Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { File as NodeFile } from 'node:buffer';

let dom: JSDOM;
let root: Root | undefined;
let App: typeof import('@/app/App')['default'];
let createRoot: typeof import('react-dom/client')['createRoot'];
let getStoredDocuments: typeof import('@/services/storage/storage')['getStoredDocuments'];

before(async () => {
  // Existing scenarios continue to verify that the original sidebar is intact.
  layoutConfig.useSidebar2 = false;
  dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://localhost:3000/private', pretendToBeVisual: true });
  for (const key of ['window', 'document', 'navigator', 'localStorage', 'Node', 'HTMLElement', 'HTMLInputElement', 'HTMLTextAreaElement', 'Event', 'MouseEvent', 'KeyboardEvent']) {
    Object.defineProperty(globalThis, key, { configurable: true, value: (dom.window as unknown as Record<string, unknown>)[key] });
  }
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  dom.window.HTMLElement.prototype.scrollIntoView = () => {};
  window.localStorage.setItem(ONBOARDING_STATUS_KEY, 'completed');
  ({ createRoot } = await import('react-dom/client'));
  ({ default: App } = await import('@/app/App'));
  ({ getStoredDocuments } = await import('@/services/storage/storage'));
});

beforeEach(() => {
  seedLegacyWorkspace();
});

afterEach(async () => {
  if (root) { await act(async () => root!.unmount()); root = undefined; }
  window.localStorage.removeItem(MIND_MAP_DOCUMENTS_KEY);
  memoryStorage.clear();
  clearAttachments();
});
after(() => dom.window.close());

async function mount(path: string) {
  if (root) await act(async () => root!.unmount());
  window.history.replaceState(null, '', path);
  root = createRoot(document.getElementById('root')!);
  await act(async () => root!.render(<App />));
}

async function click(element: Element | null | undefined) {
  assert(element, 'Expected clickable element to exist');
  await act(async () => { element.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
}
const button = (text: string, scope: ParentNode = document) => Array.from(scope.querySelectorAll('button')).find(element => element.textContent?.trim() === text);
const heading = () => document.querySelector('main h1')?.textContent;

test('onboarding welcomes a first-time visitor, explains all seven targets and remembers completion', async () => {
  const previousLayout = layoutConfig.useSidebar2;
  const dialog = () => document.querySelector('[data-onboarding-phase]')!;
  layoutConfig.useSidebar2 = true;
  window.localStorage.removeItem(ONBOARDING_STATUS_KEY);
  try {
    await mount('/folders/fld_work');
    assert.equal(dialog().querySelector('h2')?.textContent, 'Chào mừng bạn đến với Ghi chép!');
    assert.match(dialog().textContent!, /7 bước khám phá · Khoảng 1 phút/);
    await click(button('Bắt đầu khám phá', dialog()));
    assert.equal(button('Quay lại', dialog())?.disabled, true);

    for (const [index, step] of tourSteps.entries()) {
      assert.equal(dialog().querySelector('h2')?.textContent, step.title);
      assert.match(dialog().textContent!, new RegExp(`Bước ${index + 1} / 7`));
      assert.equal(dialog().querySelectorAll('.onboarding-progress span').length, 7);
      assert.equal(dialog().querySelectorAll('.onboarding-progress [data-current]').length, 1);
      assert(document.querySelector(`[data-onboarding-target="${step.target}"]:not([hidden])`));
      if (index === 1) {
        await click(button('Quay lại', dialog()));
        assert.equal(dialog().querySelector('h2')?.textContent, tourSteps[0].title);
        await click(button('Tiếp theo', dialog()));
      }
      if (step.target === 'quick-note') {
        await mount('/folders/fld_work');
        assert.equal(dialog().querySelector('h2')?.textContent, step.title);
        assert.equal(window.location.pathname, '/folders/fld_work');
        assert(document.querySelector('button[aria-label="Quick Note"][data-onboarding-target="quick-note"]'));
        assert.equal(document.querySelector('[data-quick-note-modal]'), null);
      }
      await click(button(index === 6 ? 'Hoàn thành' : 'Tiếp theo', dialog()));
    }

    assert.equal(window.localStorage.getItem(ONBOARDING_STATUS_KEY), 'completed');
    assert.equal(dialog().querySelector('h2')?.textContent, 'Tuyệt vời! Bạn đã sẵn sàng.');
    assert.equal(document.querySelector('[data-quick-note-modal]'), null);
    await click(button('Bắt đầu sử dụng', dialog()));
    await click(document.querySelector('button[aria-label="Quick Note"]'));
    assert(document.querySelector('[data-quick-note-modal][data-quick-note-view="editor"]'));
    await mount('/private');
    assert.equal(dialog(), null);
  } finally {
    layoutConfig.useSidebar2 = previousLayout;
    window.sessionStorage.removeItem(ONBOARDING_STEP_KEY);
    window.localStorage.setItem(ONBOARDING_STATUS_KEY, 'completed');
  }
});

test('onboarding can be deferred, replayed from Help and skipped on either sidebar', async () => {
  const dialog = () => document.querySelector('[data-onboarding-phase]')!;
  const openHelp = async () => {
    await click(document.querySelector('button[title="Trợ giúp"]'));
    await click(button('Khám phá Ghi chép'));
  };
  window.localStorage.removeItem(ONBOARDING_STATUS_KEY);
  try {
    await mount('/private');
    await click(button('Để sau', dialog()));
    assert.equal(window.localStorage.getItem(ONBOARDING_STATUS_KEY), null);
    assert.equal(window.sessionStorage.getItem(ONBOARDING_DEFERRED_KEY), 'true');
    await mount('/templates');
    assert.equal(dialog(), null);
    await click(document.querySelector('button[title="Thu gọn thanh bên"]'));
    await openHelp();
    await click(button('Bắt đầu khám phá', dialog()));
    assert(document.querySelector('[role="tablist"][data-onboarding-target="workspace"]'));
    for (let step = 0; step < 6; step += 1) await click(button('Tiếp theo', dialog()));
    assert.equal(window.location.pathname, '/templates');
    assert(document.querySelector('button[aria-label="Quick Note"][data-onboarding-target="quick-note"]'));
    await click(button('Bỏ qua', dialog()));
    assert.equal(document.querySelector('[data-quick-note-modal]'), null);
    assert.equal(window.localStorage.getItem(ONBOARDING_STATUS_KEY), 'skipped');
    assert(document.querySelector('button[title="Mở rộng thanh bên"]'));
    await mount('/private');
    assert.equal(dialog(), null);
    const quickNoteButton = document.querySelector('button[aria-label="Quick Note"]');
    await click(quickNoteButton);
    const quickNote = document.querySelector('[data-quick-note-modal]')!;
    assert(quickNote);
    await openHelp();
    await click(button('Bắt đầu khám phá', dialog()));
    for (let step = 0; step < 6; step += 1) await click(button('Tiếp theo', dialog()));
    assert.equal(document.querySelector('[data-onboarding-target="quick-note"]'), quickNoteButton);
    await act(async () => dialog().dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    assert.equal(dialog(), null);
    assert.equal(document.querySelector('[data-quick-note-modal]'), quickNote);
    assert.equal(document.activeElement, document.querySelector('button[title="Trợ giúp"]'));
  } finally {
    window.sessionStorage.removeItem(ONBOARDING_DEFERRED_KEY);
    window.sessionStorage.removeItem(ONBOARDING_STEP_KEY);
    window.localStorage.setItem(ONBOARDING_STATUS_KEY, 'completed');
  }
});

test('inline comments survive navigation within the session and disappear when the session resets', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const doc = { ...getStoredDocuments().find(item => item.id === 'doc_week_plan')!, blocks: [
    { id: 'commentable', type: 'paragraph' as const, content: 'Đầu đoạn nhận xét cuối.' },
  ] };
  saveStoredDocuments([doc]);
  const documentPath = `/documents/${doc.id}`;
  const panel = () => document.querySelector<HTMLElement>('[aria-label="Nhận xét tài liệu"]')!;
  const field = () => document.querySelector<HTMLTextAreaElement>('[data-block-id="commentable"] textarea')!;
  const fill = (input: HTMLTextAreaElement, content: string) => act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(input, content);
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  const openPanel = async () => {
    await click(document.querySelector('[data-doc-header-actions] button[title="Tùy chọn khác"]'));
    await click(button('Nhận xét', document.querySelector('[aria-label="Thao tác tài liệu"]')!));
  };
  const switchRole = async (permission: typeof doc.permission) => {
    await mount('/private');
    saveStoredDocuments(getStoredDocuments().map(item => item.id === doc.id ? { ...item, permission } : item));
    await mount(documentPath);
  };
  await mount(documentPath);
  await openPanel();
  assert.match(panel().textContent!, /Chưa có nhận xét nào/);
  const separator = () => panel().querySelector<HTMLElement>('[role="separator"]')!;
  const commentWidth = () => panel().style.getPropertyValue('--comments-width');
  const resizeMouse = (target: EventTarget, type: string, clientX: number) => act(async () => {
    target.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX }));
  });
  assert.equal(commentWidth(), '384px');
  await resizeMouse(separator(), 'mousedown', 640);
  await resizeMouse(window, 'mousemove', 540);
  await resizeMouse(window, 'mouseup', 540);
  assert.equal(commentWidth(), '484px');
  assert.equal(document.body.style.cursor, '');
  await openPanel();
  assert.equal(panel(), null);
  await openPanel();
  assert.equal(commentWidth(), '484px');
  await act(async () => {
    separator().dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
  });
  assert.equal(commentWidth(), '468px');
  await resizeMouse(separator(), 'dblclick', 540);
  assert.equal(commentWidth(), '384px');
  await openPanel();
  assert.equal(panel(), null);
  await act(async () => {
    field().focus();
    field().setSelectionRange(4, 17);
    field().dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true }));
  });
  assert.equal(document.querySelector('button[aria-label="Thêm nhận xét"]'), null);
  await act(async () => {
    field().dispatchEvent(new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 80, clientY: 120 }));
  });
  await click(document.querySelector('button[aria-label="Thêm nhận xét"]'));
  assert.equal(field().selectionStart, 4);
  assert.equal(field().selectionEnd, 17);
  const draft = panel().querySelector<HTMLTextAreaElement>('[aria-label="Nhập nhận xét của bạn..."]')!;
  assert.equal(document.activeElement, draft);
  assert.equal(button('Gửi', panel())?.disabled, true);
  await fill(draft, 'Làm rõ nội dung');
  await act(async () => { draft.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true })); });
  const mark = () => document.querySelector<HTMLElement>('[data-comment-highlight]')!;
  assert.equal(mark().textContent, 'đoạn nhận xét');
  assert.match(panel().textContent!, /Làm rõ nội dung/);
  const quote = panel().querySelector<HTMLButtonElement>('button[title="Đến nội dung được nhận xét"]')!;
  assert.equal(document.activeElement, quote);
  let scrolled = false;
  mark().scrollIntoView = () => { scrolled = true; };
  await click(quote);
  assert(scrolled);
  await click(panel().querySelector('summary[aria-label="Thao tác nhận xét"]'));
  await click(button('Sửa', panel()));
  await fill(panel().querySelector<HTMLTextAreaElement>('[aria-label="Sửa nội dung nhận xét"]')!, 'Làm rõ nội dung cập nhật');
  await click(button('Gửi', panel()));
  assert.match(panel().textContent!, /Làm rõ nội dung cập nhật/);
  const reply = panel().querySelector<HTMLTextAreaElement>('[aria-label="Trả lời..."]')!;
  await fill(reply, 'Đã bổ sung');
  await click(button('Gửi', panel()));
  assert.match(panel().textContent!, /Đã bổ sung/);
  await fill(field(), `Mới ${field().value}`);
  assert.equal(mark().textContent, 'đoạn nhận xét');
  await click(button('Đã hoàn thành', panel().querySelector('article')!));
  assert.equal(panel().querySelector('article'), null);
  await click(button('Đã hoàn thành', panel()));
  assert.match(panel().textContent!, /Đã hoàn thành · Người dùng Demo/);
  await click(button('Mở lại', panel()));

  await switchRole('viewer');
  await openPanel();
  assert.equal(field().value, `Mới ${doc.blocks[0].content}`);
  assert.equal(mark().textContent, 'đoạn nhận xét');
  assert.match(panel().textContent!, /Làm rõ nội dung/);
  assert.equal(panel().querySelector('[aria-label="Trả lời..."]'), null);
  assert.equal(panel().querySelector('[aria-label="Thao tác nhận xét"]'), null);

  await switchRole('commenter');
  assert.equal(field().readOnly, true);
  await act(async () => {
    field().focus();
    field().setSelectionRange(8, 21);
    field().dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true }));
  });
  assert.equal(document.querySelector('button[aria-label="Thêm nhận xét"]'), null);
  await act(async () => {
    field().dispatchEvent(new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 80, clientY: 120 }));
  });
  await click(document.querySelector('button[aria-label="Thêm nhận xét"]'));
  await fill(panel().querySelector<HTMLTextAreaElement>('[aria-label="Nhập nhận xét của bạn..."]')!, 'Nhận xét trùng phạm vi');
  await click(button('Gửi', panel()));
  assert.equal(JSON.parse(mark().dataset.commentHighlight!).length, 2);
  assert.equal(panel().querySelectorAll('[data-comment-thread]').length, 2);
  const previous = panel().querySelector('[aria-current="true"]')?.closest<HTMLElement>('article')?.dataset.commentThread;
  await click(panel().querySelector('[aria-label="Đóng nhận xét"]'));
  mark().getClientRects = () => [new window.DOMRect(5, 5, 30, 15)] as unknown as DOMRectList;
  await act(async () => {
    field().setSelectionRange(8, 8);
    field().dispatchEvent(new window.MouseEvent('click', { bubbles: true, detail: 1, clientX: 10, clientY: 10 }));
  });
  const activated = panel().querySelector('[aria-current="true"]')?.closest<HTMLElement>('article')?.dataset.commentThread;
  assert(activated && activated !== previous, 'Clicking an overlapping highlight opens the other thread');

  await switchRole('owner');
  await openPanel();
  await fill(field(), field().value.replace('đoạn nhận xét', ''));
  assert.equal(mark(), null);
  assert.equal(panel().textContent!.match(/Nội dung gốc đã bị xóa/g)?.length, 2);
  const article = panel().querySelector('article')!;
  await click(article.querySelector('summary[aria-label="Thao tác nhận xét"]'));
  await click(button('Xóa', article));
  assert.equal(panel().querySelectorAll('[data-comment-thread]').length, 2);
  await click(button('Xóa', panel().querySelector('[role="alertdialog"]')!));
  assert.equal(panel().querySelectorAll('[data-comment-thread]').length, 1);
  await mount('/private');
  // The memory store is freshly initialized by a browser reload.
  memoryStorage.clear();
  saveStoredDocuments([doc]);
  await mount(documentPath);
  await openPanel();
  assert.match(panel().textContent!, /Chưa có nhận xét nào/);
  assert.equal(mark(), null);
});

test('header search opens below the input, highlights matches and preserves folder scope in all results', async () => {
  const { getStoredFolders, saveStoredFolders, saveStoredDocuments } = await import('@/services/storage/storage');
  const folders = getStoredFolders();
  const department = folders.find(folder => folder.id === 'fld_engineering')!;
  saveStoredFolders([...folders,
    { ...department, id: 'search-child', name: 'Hồ sơ', parentId: department.id },
    { ...department, id: 'search-grandchild', name: 'Bản bàn giao', parentId: 'search-child' },
  ]);
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  const matching = Array.from({ length: 5 }, (_, index) => ({
    ...base, id: `search-note-${index}`, title: `Đặc tả Phân quyền ${index}`,
    folderId: index === 4 ? 'search-grandchild' : department.id, space: 'company' as const,
    permission: index === 0 ? 'commenter' as const : 'viewer' as const,
    blocks: [{ id: 'search-body', type: 'paragraph' as const, content: 'Chi tiết cơ chế phân quyền và chia sẻ.' }],
  }));
  saveStoredDocuments([...matching,
    { ...matching[0], id: 'search-outside', title: 'Chia sẻ tài liệu', folderId: 'fld_sales' },
    { ...matching[0], id: 'search-trash', title: 'Phân quyền trong thùng rác', isTrash: true },
  ]);
  await mount('/folders/fld_engineering');
  const input = document.querySelector<HTMLInputElement>('#top-search')!;
  input.parentElement!.parentElement!.getBoundingClientRect = () => new window.DOMRect(320, 6, 450, 32);
  const panel = () => document.querySelector<HTMLElement>('[aria-label="Hộp kết quả tìm kiếm"]');
  const fill = (value: string) => act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  const key = (value: string) => act(async () => {
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }));
  });
  await fill('phan quyen');
  assert.equal(panel()?.style.top, '44px');
  assert.equal(document.activeElement, input);
  assert.equal(panel()?.querySelector('[role="status"]')?.textContent, '6 kết quả');
  const viewport = panel()?.querySelector<HTMLElement>('[aria-label="Vùng cuộn kết quả"]');
  assert(viewport?.classList.contains('overflow-y-auto'));
  assert.equal(viewport?.style.maxHeight, '25rem');
  assert.equal(viewport?.querySelectorAll('[role="option"]').length, 6);
  let lastRowScrolled = false;
  viewport!.querySelectorAll<HTMLElement>('[role="option"]')[5].scrollIntoView = () => { lastRowScrolled = true; };
  for (let index = 0; index < 6; index++) await key('ArrowDown');
  assert(lastRowScrolled);
  assert(panel()?.querySelector('[aria-selected="true"]')?.textContent?.includes('Chia sẻ tài liệu'));
  assert.deepEqual(Array.from(panel()!.querySelectorAll('[role="option"]:first-child mark'), mark => mark.textContent).slice(0, 2),
    ['Phân quyền', 'phân quyền']);
  assert(panel()?.textContent?.includes('Tài liệu công ty / Phòng Kỹ thuật'));
  const allDocuments = button('Tất cả tài liệu', panel()!)!;
  const folderScope = button('Trong Phòng Kỹ thuật', panel()!)!;
  const searchPath = () => panel()!.querySelector('nav[aria-label="Vị trí tìm kiếm"]')!;
  assert.equal(searchPath().textContent, 'Tất cả tài liệu');
  assert.equal(allDocuments.getAttribute('aria-pressed'), 'true');
  assert(allDocuments.classList.contains('border-blue-600'));
  assert(!folderScope.parentElement?.classList.contains('border-blue-600'));
  await click(folderScope);
  assert.equal(folderScope.getAttribute('aria-pressed'), 'true');
  assert(folderScope.parentElement?.classList.contains('border-blue-600'));
  assert(!folderScope.parentElement?.classList.contains('bg-blue-600'));
  assert(!allDocuments.classList.contains('border-blue-600'));
  assert.equal(panel()?.querySelector('[role="status"]')?.textContent, '5 kết quả');
  await click(panel()?.querySelector('[aria-label="Chọn phạm vi tìm kiếm"]'));
  const picker = () => panel()!.querySelector('[aria-label="Phạm vi tìm kiếm"]')!;
  assert(button('Tài liệu công ty', picker()));
  assert(button('Hồ sơ', picker()));
  assert.equal(button('Bản bàn giao', picker()), undefined);
  await click(picker().querySelector('[aria-label="Mở rộng Hồ sơ"]'));
  assert(button('Bản bàn giao', picker()));
  await click(button('Bản bàn giao', picker()));
  assert.equal(panel()?.querySelector('[role="status"]')?.textContent, '1 kết quả');
  assert(button('Trong Bản bàn giao', panel()!));
  assert.deepEqual(Array.from(searchPath().querySelectorAll('button'), item => item.textContent),
    ['Tài liệu công ty', 'Phòng Kỹ thuật', 'Hồ sơ', 'Bản bàn giao']);
  assert.equal(searchPath().querySelector('[aria-current="location"]')?.textContent, 'Bản bàn giao');
  await click(panel()?.querySelector('[aria-label="Chọn phạm vi tìm kiếm"]'));
  assert(picker().textContent?.includes('Không có thư mục con.'));
  assert(button('Hồ sơ', picker()));
  await key('Escape');
  assert(panel());
  assert.equal(panel()?.querySelector('[aria-label="Phạm vi tìm kiếm"]'), null);
  await click(button('Phòng Kỹ thuật', searchPath()));
  assert.equal(panel()?.querySelector('[role="status"]')?.textContent, '5 kết quả');
  await click(button('Tài liệu công ty', searchPath()));
  assert.equal(searchPath().textContent, 'Tài liệu công ty');
  assert.equal(panel()?.querySelector('[role="status"]')?.textContent, '6 kết quả');
  await click(button('Tất cả tài liệu', panel()!));
  await click(button('Trong Phòng Kỹ thuật', panel()!));
  await click(button('Xem tất cả kết quả', panel()!));
  assert.equal(panel(), null);
  assert.equal(window.location.pathname, '/search');
  assert.equal(new URLSearchParams(window.location.search).get('folder'), department.id);
  assert.equal(heading(), 'Kết quả tìm kiếm');
  assert.equal(document.querySelectorAll('main ul[aria-label="Kết quả tìm kiếm"] li').length, 5);
  const firstResult = document.querySelector('main ul[aria-label="Kết quả tìm kiếm"] li')!;
  assert.deepEqual(Array.from(firstResult.querySelector('button > span:nth-child(2)')!.children, item => item.textContent), [
    'Đặc tả Phân quyền 0Người nhận xét',
    'Tài liệu công ty / Phòng Kỹ thuật',
    'Chi tiết cơ chế phân quyền và chia sẻ.',
  ]);
  assert(firstResult.querySelector('[data-document-role="commenter"] svg.lucide-message-square-text'));
  assert(document.querySelector('main')?.textContent?.includes('Phòng Kỹ thuật / Hồ sơ'));
  assert(!document.querySelector('main')?.textContent?.includes('Chia sẻ tài liệu'));

  await act(async () => window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true, cancelable: true })));
  assert(panel());
  await click(document.querySelector('[aria-label="Xóa từ khóa tìm kiếm"]'));
  assert.equal(input.value, '');
  assert.equal(panel()?.querySelector('h2')?.textContent, 'Kết quả tìm kiếm');
  for (const label of ['Ghi chú mới', 'Biên bản họp', 'Hỏi One AI', 'Công việc']) {
    assert.equal(button(label, panel()!), undefined);
  }
  await key('Escape');
  assert.equal(panel(), null);
  await fill('ho so');
  await key('ArrowDown');
  assert.equal(panel()?.querySelector('[aria-selected="true"] mark')?.textContent, 'Hồ sơ');
  await key('Enter');
  assert.equal(panel(), null);
  assert.equal(window.location.pathname, '/folders/search-child');
});

test('slash previews follow hover and arrow selection without inserting content', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'preview-note', blocks: [{ id: 'preview-input', type: 'paragraph', content: '' }] }]);
  await mount('/documents/preview-note');
  const input = document.querySelector<HTMLTextAreaElement>('[data-block-id="preview-input"] textarea')!;
  await act(async () => {
    input.focus();
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(input, '/');
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert.equal(document.querySelector('[data-slash-preview]'), null);
  const hover = async (title: string) => {
    const item = document.querySelector(`[data-slash-command-title="${title}"]`)!;
    assert(item);
    await act(async () => item.dispatchEvent(new window.MouseEvent('mousemove', { bubbles: true })));
  };
  assert.equal(document.querySelector('[role="group"][aria-label="Gợi ý template"]'), null);
  await hover('Danh sách gạch đầu dòng');
  assert(document.querySelector('[data-slash-preview="bullet"]')?.textContent?.includes('Chuẩn bị nội dung công việc'));
  await act(async () => input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })));
  assert(document.querySelector('[data-slash-preview="numbered"]'));
  await act(async () => input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })));
  assert(document.querySelector('[data-slash-preview="bullet"]'));
  await hover('Bảng biểu');
  assert(document.querySelector('[data-slash-preview="table"] table'));
  const menu = document.querySelector('[aria-label="Chèn tiện ích nhanh"]')!;
  menu.getBoundingClientRect = () => new window.DOMRect(600, 100, 384, 400);
  await hover('Hình ảnh');
  const preview = document.querySelector<HTMLElement>('[data-slash-preview="image"]')!;
  assert(preview.textContent?.includes('Thêm hình ảnh'));
  assert.equal(preview.style.left, '308px', 'Preview flips to the left when there is no room on the right');
  const selectedItem = document.querySelector('[data-slash-command-title="Hình ảnh"]')!;
  selectedItem.getBoundingClientRect = () => new window.DOMRect(600, 280, 384, 60);
  preview.getBoundingClientRect = () => new window.DOMRect(308, 0, 280, 200);
  await act(async () => window.dispatchEvent(new window.Event('resize')));
  assert.equal(preview.style.top, '210px', 'Preview center aligns with the selected item center');
  await act(async () => {
    preview.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true }));
    preview.querySelector('[data-command-preview-content]')!.dispatchEvent(new window.Event('scroll', { bubbles: true }));
  });
  assert(document.querySelector('[aria-label="Chèn tiện ích nhanh"]'));
  assert.equal(input.value, '/');
  const imageItem = document.querySelector('[data-slash-command-title="Hình ảnh"]')!;
  await act(async () => {
    imageItem.dispatchEvent(new window.MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
    preview.dispatchEvent(new window.MouseEvent('mouseover', { bubbles: true, relatedTarget: document.body }));
    await new Promise(resolve => setTimeout(resolve, 220));
  });
  assert(document.querySelector('[data-slash-preview]'), 'Preview stays open when crossing the gap to scroll its content');
  await act(async () => {
    preview.querySelector('[data-command-preview-content]')!.dispatchEvent(new window.Event('scroll', { bubbles: true }));
  });
  assert(document.querySelector('[data-slash-preview]'));
  await act(async () => {
    preview.dispatchEvent(new window.MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
    await new Promise(resolve => setTimeout(resolve, 220));
  });
  assert.equal(document.querySelector('[data-slash-preview]'), null);
  assert(document.querySelector('[aria-label="Chèn tiện ích nhanh"]'));
});

test('new document template pills insert all three note templates and disappear after writing', async () => {
  const { TEMPLATES } = await import('@/mocks/mockData');
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  assert.equal(TEMPLATES.length, 3);
  for (const template of TEMPLATES) {
    saveStoredDocuments([{ ...base, id: 'pill-template', title: 'Ghi chú mới', blocks: [
      { id: 'template-input', type: 'paragraph', content: '' },
    ] }]);
    await mount('/documents/pill-template');
    const pills = document.querySelector('[aria-label="Mẫu tài liệu"]')!;
    assert(pills.textContent?.includes('Tạo nhanh bằng các mẫu'));
    assert.equal(pills.querySelectorAll('button[aria-label^="Ẩn mẫu"]').length, 3);
    const pill = button(template.title, pills)!;
    await act(async () => pill.dispatchEvent(new window.MouseEvent('mouseover', { bubbles: true })));
    const preview = document.querySelector(`[data-template-preview="${template.id}"]`)!;
    const firstBlock = template.createBlocks()[0];
    assert(preview?.textContent?.includes(firstBlock.content || firstBlock.properties!.placeholder!));
    await act(async () => {
      pill.dispatchEvent(new window.MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
      preview.dispatchEvent(new window.MouseEvent('mouseover', { bubbles: true, relatedTarget: document.body }));
      await new Promise(resolve => setTimeout(resolve, 220));
      preview.querySelector('[data-command-preview-content]')!.dispatchEvent(new window.Event('scroll', { bubbles: true }));
    });
    assert(document.querySelector(`[data-template-preview="${template.id}"]`));
    await act(async () => {
      preview.dispatchEvent(new window.MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
      await new Promise(resolve => setTimeout(resolve, 220));
    });
    assert.equal(document.querySelector('[data-template-preview]'), null);
    await act(async () => pill.dispatchEvent(new window.MouseEvent('mouseover', { bubbles: true })));
    const clickablePreview = document.querySelector(`[data-template-preview="${template.id}"]`)!;
    assert.equal(clickablePreview.getAttribute('role'), 'button');
    await click(clickablePreview.querySelector('[data-command-preview-content]'));
    assert.equal(document.querySelector('[aria-label="Mẫu tài liệu"]'), null);
    await mount('/private');
    const saved = getStoredDocuments().find(doc => doc.id === 'pill-template')!;
    assert.equal(saved.title, template.title);
    assert.equal(saved.folderId, base.folderId);
    assert.equal(saved.space, base.space);
    assert.deepEqual(saved.blocks.map(block => block.type), template.createBlocks().map(block => block.type));
    assert.equal(new Set(saved.blocks.map(block => block.id)).size, saved.blocks.length);
    assert(saved.blocks.filter(block => !/^h[1-4]$/.test(block.type)).every(block => block.content === ''));
    assert(saved.blocks.every(block => block.properties?.listItems?.every(item => !item.content && !item.checked) ?? true));
    assert(saved.blocks.every(block => block.properties?.tableData?.rows.every(row => row.every(cell => !cell)) ?? true));
  }
  await mount('/documents/pill-template');
  assert.equal(document.querySelector('[aria-label="Mẫu tài liệu"]'), null);
  saveStoredDocuments([{ ...base, id: 'typed-note', blocks: [{ id: 'typed-input', type: 'paragraph', content: '' }] }]);
  await mount('/documents/typed-note');
  assert(document.querySelector('[aria-label="Mẫu tài liệu"]'));
  await click(document.querySelector('button[aria-label="Ẩn mẫu Ghi chú cá nhân"]'));
  const remainingPills = document.querySelector('[aria-label="Mẫu tài liệu"]')!;
  assert.equal(remainingPills.querySelectorAll('button[aria-label^="Ẩn mẫu"]').length, 2);
  assert(!button('Ghi chú cá nhân', remainingPills));
  assert.equal(document.querySelectorAll('[data-block-id="typed-input"]').length, 1);
  const input = document.querySelector<HTMLTextAreaElement>('[data-block-id="typed-input"] textarea')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(input, 'Nội dung tự viết');
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert.equal(document.querySelector('[aria-label="Mẫu tài liệu"]'), null);
});

test('document template hints are placeholders and typing saves only the entered values', async () => {
  await mount('/company');
  await click(button('Mẫu ghi chú', document.querySelector('aside')!));
  await click(document.querySelector('main article button[aria-label="Sử dụng mẫu Biên bản cuộc họp"]'));
  const path = window.location.pathname;
  const findField = (hint: string) => document.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[placeholder="${hint}"]`)!;
  const fill = async (hint: string, value: string) => {
    const field = findField(hint);
    assert(field, hint);
    assert.equal(field.value, '', hint);
    await act(async () => {
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')!.set!.call(field, value);
      field.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  };
  await fill('Nhập chủ đề cuộc họp…', 'Trao đổi về bản phát hành');
  await fill('Nhập giờ bắt đầu và kết thúc…', '09:15 - 09:45');
  await fill('Nhập họ và tên…', 'Nguyễn An');
  await click(document.querySelector('button[aria-label="Lưu thay đổi"]'));
  await mount('/private');
  await mount(path);
  assert.equal(findField('Nhập chủ đề cuộc họp…').value, 'Trao đổi về bản phát hành');
  assert.equal(findField('Nhập giờ bắt đầu và kết thúc…').value, '09:15 - 09:45');
  assert.equal(findField('Nhập họ và tên…').value, 'Nguyễn An');
  assert.equal(findField('Nhập ngày họp…').value, '');
});

test('the document header shows the saved access role next to the full-screen button', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  const roles = [
    ['owner', 'Chủ sở hữu', 'shield-check'],
    ['viewer', 'Người xem', 'eye'],
    ['commenter', 'Người nhận xét', 'message-square-text'],
    ['editor', 'Người chỉnh sửa', 'pencil'],
  ] as const;
  saveStoredDocuments(roles.map(([permission]) => ({
    ...base, id: `access-role-${permission}`, permission,
    blocks: [{ id: 'permission-test-block', type: 'paragraph', content: 'Nội dung tài liệu' }],
  })));

  for (const [role, label, icon] of roles) {
    await mount(`/documents/access-role-${role}`);
    const pill = document.querySelector(`[data-doc-header-actions] [data-document-role="${role}"]`);
    assert.equal(pill?.textContent, label);
    assert(pill?.querySelector(`svg.lucide-${icon}`));
    assert.equal(pill?.nextElementSibling?.getAttribute('aria-label'), 'Xem toàn màn hình');
    const readOnly = role === 'viewer' || role === 'commenter';
    assert.equal(document.querySelector<HTMLTextAreaElement>('[aria-label="Tiêu đề ghi chú"]')?.disabled, readOnly);
    const field = document.querySelector<HTMLTextAreaElement>('[data-block-id="permission-test-block"] textarea');
    assert(field);
    assert.equal(field.disabled, role === 'viewer');
    assert.equal(field.readOnly, role === 'commenter');
  }
});

test('share dialog adds employees from search and directory, saves roles and reopens session settings', async () => {
  await mount('/documents/doc_personal_production_meeting');
  const main = document.querySelector('main')!;
  await click(button('Chia sẻ', main));
  let dialog = document.querySelector('[aria-label="Chia sẻ tài liệu"]')!;
  assert(dialog.textContent?.includes('Những người có quyền truy cập'));
  const search = dialog.querySelector<HTMLInputElement>('[aria-label="Tìm nhân viên"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(search, 'Quỳnh Anh');
    search.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  await click(document.querySelector('[aria-label="Danh sách nhân viên"] [role="option"]'));
  await click(button('Thêm', dialog));
  const setValue = async (label: string, value: string) => {
    if (label === 'Quyền qua liên kết' || label.startsWith('Quyền của ')) {
      await click(dialog.querySelector(`[aria-label="${label}"]`));
      await click(document.querySelector(`[aria-label="Vai trò"] [data-value="${value}"]`));
      return;
    }
    const select = dialog.querySelector<HTMLSelectElement>(`[aria-label="${label}"]`) !;
    assert(select);
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value')!.set!.call(select, value);
      select.dispatchEvent(new window.Event('change', { bubbles: true }));
    });
  };
  await setValue('Quyền của Phạm Quỳnh Anh', 'viewer');
  const directoryButton = button('Danh bạ', dialog)!;
  directoryButton.getBoundingClientRect = () => new window.DOMRect(650, 210, 100, 44);
  await click(directoryButton);
  const directoryPopup = document.querySelector<HTMLElement>('[data-employee-picker-popover="directory"]')!;
  assert.equal(directoryPopup.style.left, '650px');
  assert.equal(directoryPopup.style.top, '262px');
  const directorySearch = directoryPopup.querySelector<HTMLInputElement>('input[placeholder="Tìm kiếm theo tên/SĐT/email"]')!;
  assert.equal(document.activeElement, directorySearch);
  const directoryOptions = () => Array.from(directoryPopup.querySelectorAll('[role="option"]'));
  for (const term of ['dang tuan kiet', 'KIET.DANG@CONGTY.VN', '(202) 555 0104']) {
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(directorySearch, term);
      directorySearch.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
    assert.equal(directoryOptions().length, 1);
    assert(directoryOptions()[0].textContent?.includes('Đặng Tuấn Kiệt'));
  }
  assert.equal(search.value, '');
  await act(async () => directorySearch.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
  assert.equal(document.activeElement, directorySearch);
  assert.equal(directoryOptions().length, 0);
  assert.match(directoryPopup.querySelector('[role="status"]')?.textContent ?? '', /Không tìm thấy nhân viên phù hợp/);
  await act(async () => directorySearch.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  assert.equal(document.activeElement, directoryButton);
  assert.equal(document.querySelector('[data-employee-picker-popover="directory"]'), null);
  await click(button('Thêm', dialog));
  assert(dialog.querySelector('[aria-label="Quyền của Đặng Tuấn Kiệt"]'));
  await setValue('Quyền truy cập chung', 'link');
  await setValue('Quyền qua liên kết', 'commenter');
  await click(button('Xong', dialog));
  assert.equal(document.querySelector('[aria-label="Chia sẻ tài liệu"]'), null);
  await click(button('Chia sẻ', main));
  dialog = document.querySelector('[aria-label="Chia sẻ tài liệu"]')!;
  assert.equal(dialog.querySelector('[aria-label="Quyền của Phạm Quỳnh Anh"]')?.getAttribute('data-value'), 'viewer');
  assert.equal(dialog.querySelector('[aria-label="Quyền qua liên kết"]')?.getAttribute('data-value'), 'commenter');
  assert(dialog.querySelector('[aria-label="Quyền của Đặng Tuấn Kiệt"]'));
  await setValue('Quyền của Phạm Quỳnh Anh', 'remove');
  assert.equal(dialog.querySelector('[aria-label="Quyền của Phạm Quỳnh Anh"]'), null);
  await click(dialog.querySelector('[aria-label="Đóng chia sẻ"]'));
});

test('favorite production minutes opens in personal space and company notes have no favorite action', async () => {
  layoutConfig.useSidebar2 = true;
  try {
    await mount('/private');
    assert.equal(document.querySelector('[aria-label="Danh sách yêu thích"]'), null);
    await click(button('YÊU THÍCH', document.querySelector('aside')!));
    assert.equal(window.location.pathname, '/favorites');
    const favoritesPage = document.querySelector('[data-workspace-doc-list="favorites"]')!;
    assert.equal(favoritesPage.querySelector('[data-doc-list-row="doc_odt_meeting_20261026"]'), null);
    await click(button('Biên bản giao ban sản xuất', favoritesPage));
    assert.equal(window.location.pathname, '/documents/doc_personal_production_meeting');
    assert.equal(document.querySelector('[aria-label="Không gian tài liệu"]')?.getAttribute('data-space'), 'personal');
    assert(getStoredDocuments().find(doc => doc.id === 'doc_personal_production_meeting')?.isPrivate);
    await mount('/documents/doc_odt_meeting_20261026');
    const main = document.querySelector('main')!;
    assert.equal(main.querySelector('[title="Thêm vào yêu thích"]'), null);
    await click(main.querySelector('[title="Tùy chọn khác"]'));
    assert(!main.querySelector('[aria-label="Thao tác tài liệu"]')?.textContent?.includes('Yêu thích'));
  } finally { layoutConfig.useSidebar2 = false; }
});

test('slash command shortcuts preserve text and insert media after nonempty blocks', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'shortcuts-note', blocks: [{ id: 'shortcut-block', type: 'paragraph', content: 'Giữ nguyên nội dung' }] }]);
  await mount('/documents/shortcuts-note');
  const input = () => document.querySelector<HTMLTextAreaElement>('[data-block-id="shortcut-block"] textarea')!;
  const editable = input();
  Object.defineProperty(editable, 'scrollHeight', { configurable: true, get: () => editable.classList.contains('text-2xl') ? 64 : 24 });
  const press = async (code: string, key: string, shift = false) => {
    await act(async () => {
      input().focus();
      input().dispatchEvent(new window.KeyboardEvent('keydown', { key, code, ctrlKey: true, altKey: !shift, shiftKey: shift, bubbles: true, cancelable: true }));
    });
  };
  await press('Digit1', '1');
  assert.equal(input().value, 'Giữ nguyên nội dung');
  assert(input().classList.contains('text-2xl'));
  assert.equal(input().style.height, '64px', 'Changing block type must recalculate height even when text stays unchanged');
  await press('Digit7', '&', true);
  assert(document.querySelector('[data-list-kind="numbered"]'));
  assert.equal(input().value, 'Giữ nguyên nội dung');
  await press('KeyI', 'i');
  assert(document.querySelector('[aria-label="Chọn hình ảnh"]'));
  assert.equal(input().value, 'Giữ nguyên nội dung');
  await mount('/private');
  const saved = getStoredDocuments().find(doc => doc.id === 'shortcuts-note')!;
  assert.equal(saved.blocks[0].type, 'numbered');
  assert.equal(saved.blocks[1].type, 'image');
});

test('library tabs preserve the sidebar workspace in both sidebar variants', async () => {
  try {
    for (const newSidebar of [false, true]) {
      layoutConfig.useSidebar2 = newSidebar;
      await mount('/private');
      const workspace = () => newSidebar ? document.querySelector('[role="combobox"][aria-label="Không gian tài liệu"]')?.getAttribute('data-space')
        : document.querySelector('[role="tab"][aria-selected="true"]')?.id.replace('space-tab-', '');
      const openLibrary = async () => click(document.querySelector('aside button[aria-label="Thư viện"]'));
      await mount('/library/private');
      for (const label of ['Của tôi', 'Công ty', 'Được chia sẻ', 'Gần đây', 'Tất cả']) {
        await click(button(label, document.querySelector('main')!));
        assert.equal(workspace(), 'personal');
      }
      assert.equal(window.location.pathname, '/library/all');
      assert(document.querySelector('main')?.textContent?.includes('Tính năng đang phát triển'));
      if (newSidebar) {
        await click(document.querySelector('[role="combobox"][aria-label="Không gian tài liệu"]'));
        await click(document.querySelector('[role="option"][data-space="company"]'));
      } else await click(document.getElementById('space-tab-company'));
      assert.equal(workspace(), 'company');
      await openLibrary();
      assert.equal(window.location.pathname, '/library/all');
      assert.equal(workspace(), 'company');
    }
  } finally { layoutConfig.useSidebar2 = false; }
});

test('favorites uses document list layout and removes documents when unstarred', async () => {
  await mount('/favorites');
  const main = document.querySelector('main')!;
  assert.equal(heading(), 'Yêu thích');
  const favPage = main.querySelector('[data-workspace-doc-list="favorites"]')!;
  assert(favPage);
  assert(favPage.querySelector('[data-doc-list-row="doc_personal_production_meeting"]'));
  assert.equal(favPage.querySelector('[data-doc-list-row="doc_week_plan"]'), null);
  await click(favPage.querySelector('[aria-label="Dạng lưới"]'));
  assert(favPage.querySelector('[data-doc-list-card="doc_personal_production_meeting"]'));
  await click(favPage.querySelector('[aria-label="Dạng danh sách"]'));
  assert(favPage.querySelector('[data-doc-list-row="doc_personal_production_meeting"]'));
  await click(favPage.querySelector('[data-doc-list-row] button[aria-label^="Tùy chọn tài liệu"]'));
  await click(button('Xóa khỏi mục Yêu thích'));
  assert(!getStoredDocuments().find(doc => doc.id === 'doc_personal_production_meeting')?.isFavorite);
  assert(main.textContent?.includes('Chưa có tài liệu nào được gắn sao yêu thích.'));
});

test('account appearance menu switches sidebar variants without changing the current document', async () => {
  await mount('/documents/doc_odt_meeting_20261026');
  await click(document.querySelector('[aria-label="Tài khoản cá nhân"]'));
  await click(button('Giao diện', document.getElementById('account-dropdown')!));
  await click(document.querySelector('[role="radio"][aria-label="Sidebar2"]'));
  assert.equal(document.querySelectorAll('aside').length, 1);
  assert.equal(document.querySelector('aside')?.getAttribute('data-sidebar-version'), '2');
  assert.equal(window.location.pathname, '/documents/doc_odt_meeting_20261026');
  assert.equal(document.querySelector('[aria-label="Sidebar2"]')?.getAttribute('aria-checked'), 'true');
  await click(document.querySelector('[role="radio"][aria-label="Sidebar1"]'));
  assert.equal(document.querySelectorAll('aside').length, 1);
  assert.equal(document.querySelector('aside')?.getAttribute('data-sidebar-version'), null);
  assert(document.querySelector('[id="space-tab-company"]'));
  assert.equal(window.location.pathname, '/documents/doc_odt_meeting_20261026');
  assert.equal(memoryStorage.getItem('misa_sidebar_variant'), '1');
});

test('Sidebar2 switches workspaces, preserves folder actions and keeps only one sidebar mounted', async () => {
  layoutConfig.useSidebar2 = true;
  try {
    const { getStoredFolders, saveStoredFolders } = await import('@/services/storage/storage');
    const initialFolders = getStoredFolders();
    const parent = initialFolders.find(folder => folder.id === 'fld_work')!;
    saveStoredFolders([...initialFolders,
      { ...parent, id: 'nested-default', name: 'Thư mục con', parentId: parent.id },
      { ...parent, id: 'deep-default', name: 'Thư mục cháu', parentId: 'nested-default' },
    ]);
    await mount('/private');
    let sidebar = document.querySelector('aside')!;
    assert.equal(document.querySelectorAll('aside').length, 1);
    assert.equal(sidebar.dataset.sidebarVersion, '2');
    assert.equal(sidebar.querySelector('[role="tablist"]'), null);
    assert.equal(sidebar.querySelector('[id^="space-tab-"]'), null);
    let select = sidebar.querySelector<HTMLButtonElement>('[aria-label="Không gian tài liệu"]')!;
    await click(select);
    assert.deepEqual(Array.from(sidebar.querySelectorAll('[role="option"]')).map(option => option.getAttribute('data-space')), ['personal', 'company']);
    for (const option of sidebar.querySelectorAll('[role="option"]')) {
      assert(option.querySelector('svg')?.classList.contains('text-[var(--ui-muted)]'));
    }
    assert.equal(sidebar.querySelector('[role="option"][aria-selected="true"]')?.getAttribute('data-space'), 'personal');
    await act(async () => sidebar.querySelector('[role="listbox"]')!.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    assert.equal(sidebar.querySelector('[role="listbox"]'), null);
    assert.equal(select.dataset.space, 'personal');
    assert(select.classList.contains('[--ui-surface:var(--ui-sidebar)]'));
    assert(select.querySelector('svg')?.classList.contains('text-[var(--ui-muted)]'));
    const headerRow = select.parentElement!.parentElement!;
    const headerContainer = headerRow.parentElement!;
    assert.equal(sidebar.style.width, '320px');
    assert(headerContainer.className.includes('p-2'));
    assert(headerContainer.className.includes('shrink-0'));
    assert(headerRow.className.includes('gap-2'));
    assert(select.parentElement!.className.includes('flex-1'));
    assert(select.parentElement!.className.includes('min-w-0'));
    assert(!select.parentElement!.className.includes('w-48'));
    assert(!select.parentElement!.className.includes('mr-auto'));
    assert.equal(headerRow.lastElementChild?.getAttribute('title'), 'Thu gọn thanh bên');
    assert(headerRow.lastElementChild?.className.includes('shrink-0'));
    assert(headerRow.lastElementChild?.className.includes('w-9'));
    const createButton = sidebar.querySelector<HTMLButtonElement>('button[title="Tạo tài liệu"]')!;
    const folderButton = sidebar.querySelector<HTMLButtonElement>('button[title="Tạo thư mục"]')!;
    assert.equal(createButton.textContent?.trim(), 'Tạo tài liệu');
    assert.equal(folderButton.textContent?.trim(), 'Tạo thư mục');
    assert.equal(createButton.className, folderButton.className);
    for (const control of [createButton, folderButton]) {
      const label = control.querySelector('span')!;
      assert(label.classList.contains('whitespace-nowrap'));
      assert(!label.classList.contains('truncate'));
      assert(control.parentElement?.classList.contains('min-w-max'));
    }
    assert(select.classList.contains('text-[13px]'));
    assert(createButton.classList.contains('text-[13px]'));
    assert(folderButton.classList.contains('text-[13px]'));
    assert.equal(sidebar.querySelector('button[title="Hỏi AI"]'), null);
    assert.equal(headerRow.children[0], select.parentElement);
    const actionRow = createButton.parentElement!.parentElement!;
    assert.notEqual(actionRow, headerRow);
    assert(actionRow.className.includes('mt-2'));
    assert(actionRow.className.includes('gap-1.5'));
    assert(actionRow.classList.contains('flex-wrap'));
    assert(createButton.parentElement!.className.includes('flex-1'));
    assert(folderButton.parentElement!.className.includes('flex-1'));
    assert(createButton.className.includes('w-full'));
    assert(folderButton.className.includes('w-full'));
    assert(createButton.classList.contains('px-2'));
    assert(folderButton.classList.contains('px-2'));
    assert.equal(actionRow.children[0], createButton.parentElement);
    assert.equal(actionRow.children[1], folderButton.parentElement);
    assert.equal(actionRow.lastElementChild?.getAttribute('title'), 'Thao tác nhanh khác');
    assert(actionRow.lastElementChild?.className.includes('w-9'));
    await click(actionRow.lastElementChild);
    const quickMenu = sidebar.querySelector('#quick-action-dialog')!;
    assert.deepEqual(
      Array.from(quickMenu.querySelectorAll('button:not([aria-label="Đóng thao tác nhanh"])')).map((btn) => btn.textContent?.trim()),
      ['Ghi chú', 'Biên bản cuộc họp', 'Kế hoạch tuần', 'Tạo mẫu Excel', 'Sơ đồ tư duy']
    );
    await click(quickMenu.querySelector('button[aria-label="Đóng thao tác nhanh"]'));
    const resize = async (from: number, to: number) => {
      const handle = sidebar.querySelector('[title^="Kéo sang trái/phải"]')!;
      await act(async () => handle.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, clientX: from })));
      await act(async () => document.dispatchEvent(new window.MouseEvent('mousemove', { bubbles: true, clientX: to })));
      await act(async () => document.dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true })));
    };
    await resize(320, 500);
    assert.equal(createButton.querySelector('span')?.classList.contains('sr-only'), false);
    assert.equal(folderButton.querySelector('span')?.classList.contains('sr-only'), false);
    await resize(500, 200);
    assert.equal(createButton.querySelector('span')?.classList.contains('sr-only'), true);
    assert.equal(folderButton.querySelector('span')?.classList.contains('sr-only'), true);
    assert.equal(select.parentElement!.querySelector('[aria-hidden="true"] span'), null);
    assert.equal(select.title, 'Ghi chép của tôi');
    assert(!sidebar.textContent?.includes('Gần đây'));
    assert(sidebar.textContent?.includes('YÊU THÍCH'));
    assert.equal(sidebar.querySelector('[aria-label="Danh sách yêu thích"]'), null);
    assert.equal(sidebar.querySelector('[aria-label="Thu gọn hoặc mở mục yêu thích"]'), null);
    assert(button('GHI CHÉP CỦA TÔI', sidebar));
    assert(sidebar.querySelector('[data-folder-id="deep-default"]'));
    assert.equal(sidebar.querySelector('[aria-label="Thu gọn thư mục Thư mục con"]')?.getAttribute('aria-expanded'), 'true');
    assert.equal(sidebar.querySelector('[aria-label="Mở thư mục Thư mục cháu"]')?.getAttribute('aria-expanded'), 'false');
    assert.equal(sidebar.querySelector('[aria-label="Mở thư mục Cá nhân"]')?.getAttribute('aria-expanded'), 'false');
    assert(sidebar.querySelector('[data-space-panel="personal"]'));
    assert.equal(sidebar.querySelector('[data-space-panel="company"]'), null);
    assert(!select.closest('[data-sidebar2-scroll]'));
    const choose = async (space: string) => {
      await click(select);
      await click(sidebar.querySelector(`[role="option"][data-space="${space}"]`));
    };
    assert(sidebar.querySelector('[aria-label="Thu gọn thư mục Công việc"]'));
    await click(sidebar.querySelector('[aria-label="Thu gọn thư mục Công việc"]'));
    await click(sidebar.querySelector('[data-folder-id="fld_work"] span[role="button"]'));
    assert.equal(window.location.pathname, '/folders/fld_work');
    assert(sidebar.querySelector('[aria-label="Mở thư mục Công việc"]'), 'Folder title navigation must not expand children');
    await click(sidebar.querySelector('[aria-label="Mở thư mục Công việc"]'));
    assert.equal(window.location.pathname, '/folders/fld_work');
    assert(sidebar.querySelector('[aria-label="Thu gọn thư mục Công việc"]'));
    await click(sidebar.querySelector('[data-folder-id="fld_work"] span[role="button"]'));
    assert(sidebar.querySelector('[aria-label="Thu gọn thư mục Công việc"]'), 'Title navigation must not collapse an expanded folder');
    assert.equal(sidebar.querySelector('[data-folder-id="fld_work"] span[role="button"]')?.getAttribute('title'), 'Công việc');
    await choose('company');
    assert.equal(window.location.pathname, '/company');
    assert.equal(heading(), 'Tài liệu công ty');
    assert.equal(sidebar.querySelector('[data-space-panel="personal"]'), null);
    assert(!sidebar.textContent?.includes('Gần đây') && !sidebar.textContent?.includes('YÊU THÍCH'));
    assert(sidebar.querySelector('[data-folder-id="fld_projects"]'));
    assert(sidebar.querySelector('[aria-label="Mở thư mục Phòng Sản xuất"]'));
    await click(sidebar.querySelector('[aria-label="Mở thư mục Phòng Sản xuất"]'));
    assert(sidebar.querySelector(`[aria-label="Tùy chọn ${getStoredDocuments().find(doc => doc.id === 'doc_odt_meeting_20261026')!.title}"]`));
    await click(sidebar.querySelector('[title="Tạo tài liệu công ty mới"]'));
    await click(button('Tạo tài liệu', sidebar));
    const created = getStoredDocuments().find(doc => window.location.pathname === `/documents/${doc.id}`)!;
    assert.equal(created.space, 'company');
    assert.equal(created.folderId, null);
    await choose('personal');
    assert.equal(window.location.pathname, '/private');
    assert.equal(heading(), 'Ghi chép của tôi');
    await click(sidebar.querySelector('[title="Thu gọn thanh bên"]'));
    assert.equal(document.querySelectorAll('aside').length, 1);
    assert.equal(document.querySelectorAll('aside button').length, 1);
    assert(document.querySelector('aside button[title="Mở rộng thanh bên"] .lucide-chevrons-right'));
    await click(document.querySelector('aside [title="Mở rộng thanh bên"]'));
    sidebar = document.querySelector('aside')!;
    select = sidebar.querySelector<HTMLButtonElement>('[aria-label="Không gian tài liệu"]')!;
    assert.equal(select.dataset.space, 'personal');
    await mount('/documents/doc_odt_meeting_20261026');
    assert.equal(document.querySelector<HTMLButtonElement>('aside [role="combobox"]')?.dataset.space, 'company');
    assert.equal(document.querySelector('aside [data-space-panel="personal"]'), null);
  } finally { layoutConfig.useSidebar2 = false; }
});

test('collapsing Sidebar leaves only the expand chevron button', async () => {
  await mount('/private');
  await click(document.querySelector('aside [title="Thu gọn thanh bên"]'));
  assert.equal(document.querySelectorAll('aside').length, 1);
  assert.equal(document.querySelectorAll('aside button').length, 1);
  assert.equal(document.querySelector('aside')?.textContent, '');
  assert(document.querySelector('aside button[title="Mở rộng thanh bên"] .lucide-chevrons-right'));
  await click(document.querySelector('aside [title="Mở rộng thanh bên"]'));
  assert(document.querySelector('aside [title="Thu gọn thanh bên"]'));
});

test('link dialog saves display text and renders a plain underlined hyperlink', async () => {
  const { LinkBlock } = await import('@/features/editor/components/LinkBlock');
  let block: import('@/types').Block = { id: 'new-link', type: 'link', content: '' };
  root = createRoot(document.getElementById('root')!);
  const render = () => root!.render(<LinkBlock block={block} readOnly={false} onChange={(content, properties) => { block = { ...block, content, properties }; render(); }} />);
  await act(async () => render());
  for (const [label, value] of [['URL trang', 'https://example.com/guide'], ['Nội dung hiển thị', 'Xem hướng dẫn']]) {
    const input = document.querySelector(`[aria-label="${label}"]`)!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  }
  await act(async () => document.querySelector('form')!.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })));
  const link = document.querySelector('a')!;
  assert.equal(link.textContent, 'Xem hướng dẫn');
  assert.equal(link.href, 'https://example.com/guide');
  assert(link.classList.contains('underline'));
  assert.equal(document.querySelector('form'), null);
  assert.equal(document.querySelector('button'), null);
});

test('ODT sample renders links inside list text and keeps them aligned after editing', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  saveStoredDocuments(getStoredDocuments().map(doc =>
    doc.id === 'doc_odt_meeting_20261026' ? { ...doc, permission: 'editor' } : doc));
  await mount('/documents/doc_odt_meeting_20261026');
  const links = document.querySelectorAll<HTMLAnchorElement>('[data-linked-text] a');
  assert.equal(links.length, 7);
  assert.equal(links[0].textContent, 'tại đây');
  assert(links[0].href.startsWith('https://amis.misa.vn/'));
  assert(links[0].classList.contains('underline'));
  assert.equal(document.querySelectorAll('main a').length, 7);
  await click(document.querySelector('button[aria-label="Chỉnh sửa tài liệu"]'));
  const parent = document.querySelectorAll('[data-linked-text] a')[0].closest('[data-list-item]')!;
  const input = parent.querySelector('textarea')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(input, 'Mới: ' + input.value);
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert.equal(parent.querySelector('a')?.textContent, 'tại đây');
  assert(parent.querySelector('[data-linked-text]')?.textContent?.startsWith('Mới: '));
});

test('reading mode uses wide layout and fullscreen hides sidebar and header with a back button', async () => {
  const doc = getStoredDocuments().find(item => !item.isTrash && item.space === 'personal')!;
  const origPrint = window.print;
  let printCalls = 0;
  Object.defineProperty(window, 'print', {
    configurable: true,
    writable: true,
    value: () => {
      printCalls += 1;
    },
  });

  try {
    await mount(`/documents/${doc.id}`);
    const headerActions = document.querySelector<HTMLElement>('[data-doc-header-actions]')!;
    assert(headerActions);
    const orderedButtons = Array.from(headerActions.querySelectorAll<HTMLButtonElement>('button')).map(
      (btn) => btn.textContent?.trim() || btn.getAttribute('title') || ''
    );
    assert.deepEqual(orderedButtons, ['Xem toàn màn hình', 'Chia sẻ', 'In', 'Tùy chọn khác']);
    assert.equal(button('Đã yêu thích', headerActions), undefined);
    assert.equal(button('Yêu thích', headerActions), undefined);

    const appHeader = document.querySelector<HTMLElement>('.main-header')!;
    const sidebar = document.querySelector<HTMLElement>('aside')!;
    assert.equal(appHeader.closest('[hidden]'), null);
    assert.equal(sidebar.closest('[hidden]'), null);

    // Expand a sidebar folder to verify sidebar state is preserved after exiting fullscreen.
    const folderToggle = sidebar.querySelector<HTMLButtonElement>('[data-folder-id] button[aria-expanded="false"]');
    if (folderToggle) {
      await click(folderToggle);
      assert.equal(folderToggle.getAttribute('aria-expanded'), 'true');
    }

    const fullscreenButton = document.querySelector<HTMLButtonElement>('button[aria-label="Xem toàn màn hình"]')!;
    const content = document.querySelector<HTMLElement>('[data-content-width]')!;
    const initialText = document.querySelector<HTMLTextAreaElement>('#document-editor-container textarea')?.value;
    assert.equal(fullscreenButton.getAttribute('aria-pressed'), 'false');
    assert.equal(fullscreenButton.textContent, 'Xem toàn màn hình');
    assert.equal(content.getAttribute('data-content-width'), 'reading');
    assert(content.classList.contains('px-[5%]'));
    assert(!content.firstElementChild?.classList.contains('max-w-2xl'));

    // Enter fullscreen mode: header & sidebar hide, back button appears, content stays intact.
    await click(fullscreenButton);
    assert(appHeader.closest('[hidden]'));
    assert(sidebar.closest('[hidden]'));
    assert.equal(document.querySelector('[data-doc-header-actions]'), null);
    assert.equal(content.getAttribute('data-content-width'), 'fullscreen');
    assert(!content.firstElementChild?.classList.contains('max-w-2xl'));
    assert.equal(document.querySelector<HTMLTextAreaElement>('#document-editor-container textarea')?.value, initialText);

    const backButton = document.querySelector<HTMLButtonElement>('button[aria-label="Quay lại chế độ vừa đọc"]')!;
    assert(backButton);
    assert.equal(backButton.textContent?.trim(), 'Quay lại');

    // Return to reading mode via back button: header & sidebar reappear with wide reading layout and preserved sidebar state.
    await click(backButton);
    assert.equal(appHeader.closest('[hidden]'), null);
    assert.equal(sidebar.closest('[hidden]'), null);
    assert(document.querySelector('[data-doc-header-actions]'));
    assert.equal(content.getAttribute('data-content-width'), 'reading');
    assert(!content.firstElementChild?.classList.contains('max-w-2xl'));
    if (folderToggle) {
      assert.equal(folderToggle.getAttribute('aria-expanded'), 'true');
    }

    await click(button('In', document.querySelector<HTMLElement>('[data-doc-header-actions]')!));
    assert.equal(printCalls, 1, 'Clicking In must trigger browser native print/PDF export');
  } finally {
    Object.defineProperty(window, 'print', { configurable: true, writable: true, value: origPrint });
  }
});

test('library folder tree starts collapsed and expands on demand', async () => {
  await mount('/library/private');
  const main = document.querySelector('main')!;
  assert.equal(button('Mở tất cả', main), undefined);
  assert.equal(main.querySelector('[title="Đặt lại bộ lọc"]'), null);
  const rootDocActions = main.querySelectorAll('table tbody button[title="Tùy chọn khác"]').length;
  const folder = main.querySelector('table button[aria-expanded="false"]')!;
  await click(folder);
  assert.equal(folder.getAttribute('aria-expanded'), 'true');
  assert(main.querySelectorAll('table tbody button[title="Tùy chọn khác"]').length > rootDocActions);
  await click(folder);
  assert.equal(main.querySelectorAll('table tbody button[title="Tùy chọn khác"]').length, rootDocActions);
});

test('sidebar folders start collapsed and clicking a folder expands only that folder', async () => {
  await mount('/library/private');
  const sidebar = document.querySelector('aside')!;
  assert.equal(sidebar.querySelector('[data-unclassified-space]'), null);
  const toggles = Array.from(sidebar.querySelectorAll('button[aria-label^="Mở thư mục"]'));
  assert(toggles.length > 0);
  for (const toggle of toggles) assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  await click(sidebar.querySelector('[data-folder-id="fld_work"] span[role="button"]'));
  assert.equal(sidebar.querySelector('[aria-label="Thu gọn thư mục Công việc"]')?.getAttribute('aria-expanded'), 'true');
  assert.equal(sidebar.querySelector('[aria-label="Mở thư mục Cá nhân"]')?.getAttribute('aria-expanded'), 'false');
  await click(sidebar.querySelector('[aria-label="Thu gọn thư mục Công việc"]'));
  assert(sidebar.querySelector('[aria-label="Mở thư mục Công việc"]'));
  await click(sidebar.querySelector('[data-folder-id="fld_work"] span[role="button"]'));
  assert(sidebar.querySelector('[aria-label="Thu gọn thư mục Công việc"]'));
});

test('table selection inserts and removes rows and columns without losing neighboring cells', async () => {
  const { TableBlock } = await import('@/features/editor/components/TableBlock');
  let block: import('@/types').Block = { id: 'table-actions', type: 'table', content: '', properties: { tableData: { headers: ['A', 'B'], rows: [['a1', 'b1'], ['a2', 'b2']] } } };
  root = createRoot(document.getElementById('root')!);
  const render = () => root!.render(<TableBlock block={block} readOnly={false} onChange={(content, properties) => { block = { ...block, content, properties }; render(); }} />);
  await act(async () => render());
  const rowHandle = document.querySelector('[aria-label="Chọn hàng 2"]')!;
  rowHandle.getBoundingClientRect = () => new window.DOMRect(100, 200, 28, 34);
  await click(rowHandle);
  const rowMenu = document.querySelector<HTMLElement>('[role="dialog"][aria-label="Thao tác hàng"]')!;
  assert(rowMenu);
  assert.equal(rowMenu.style.left, '134px');
  assert.equal(rowMenu.style.top, '200px');
  rowHandle.getBoundingClientRect = () => new window.DOMRect(100, 150, 28, 34);
  await act(async () => window.dispatchEvent(new window.Event('scroll')));
  assert.equal(rowMenu.style.top, '150px');
  await click(button('Thêm hàng phía trên'));
  assert.deepEqual(block.properties!.tableData!.rows, [['a1', 'b1'], ['', ''], ['a2', 'b2']]);
  await click(document.querySelector('[aria-label="Chọn hàng 2"]'));
  await click(button('Xóa hàng'));
  await click(document.querySelector('[aria-label="Chọn hàng 1"]'));
  await click(button('Thêm hàng bên dưới'));
  assert.deepEqual(block.properties!.tableData!.rows[1], ['', '']);
  const columnHandle = document.querySelector('[aria-label="Chọn cột 2"]')!;
  columnHandle.getBoundingClientRect = () => new window.DOMRect(300, 100, 150, 20);
  await click(columnHandle);
  const columnMenu = document.querySelector<HTMLElement>('[aria-label="Thao tác cột"]')!;
  assert.equal(columnMenu.style.left, '300px');
  assert.equal(columnMenu.style.top, '126px');
  await click(button('Thêm cột bên trái'));
  assert.deepEqual(block.properties!.tableData!.headers, ['A', '', 'B']);
  assert.deepEqual(block.properties!.tableData!.rows[2], ['a2', '', 'b2']);
  await click(document.querySelector('[aria-label="Chọn cột 2"]'));
  await click(button('Xóa cột'));
  await click(document.querySelector('[aria-label="Chọn cột 2"]'));
  await click(button('Thêm cột bên phải'));
  assert.deepEqual(block.properties!.tableData!.headers, ['A', 'B', '']);
  assert.deepEqual(block.properties!.tableData!.rows[0], ['a1', 'b1', '']);
  assert.equal(button('Thêm hàng'), undefined);
  assert.equal(button('Thêm cột'), undefined);
  await click(document.querySelector('[aria-label="Chọn cột 3"]'));
  await click(button('Thêm cột bên phải'));
  assert.equal(block.properties!.tableData!.headers.length, 4);
  const cells = document.querySelectorAll('tbody tr:first-child td');
  await act(async () => {
    cells[1].dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true }));
    cells[4].dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true }));
  });
  assert(document.querySelector('[aria-label="Thao tác hàng"]'));
  await act(async () => document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  assert.equal(document.querySelector('[role="dialog"]'), null);

  // Hover '+' bars append rows/columns on click and support dragging to add/remove trailing rows/columns
  const addRowBtn = document.querySelector<HTMLButtonElement>('button[aria-label="Thêm hàng mới"]')!;
  const addColBtn = document.querySelector<HTMLButtonElement>('button[aria-label="Thêm cột mới"]')!;
  assert(addRowBtn.closest('.group\\/add-row')?.className.includes('group-hover/table:opacity-100'));
  assert(addColBtn.closest('.group\\/add-col')?.className.includes('group-hover/table:opacity-100'));

  const beforeRows = block.properties!.tableData!.rows.length;
  const beforeCols = block.properties!.tableData!.headers.length;
  await click(addRowBtn);
  assert.equal(block.properties!.tableData!.rows.length, beforeRows + 1);
  await click(addColBtn);
  assert.equal(block.properties!.tableData!.headers.length, beforeCols + 1);

  await act(async () => {
    addRowBtn.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, button: 0, clientY: 100 }));
    window.dispatchEvent(new window.MouseEvent('mousemove', { bubbles: true, clientY: 164 }));
    window.dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true, clientY: 164 }));
  });
  assert.equal(block.properties!.tableData!.rows.length, beforeRows + 3);

  await act(async () => {
    addColBtn.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 200 }));
    window.dispatchEvent(new window.MouseEvent('mousemove', { bubbles: true, clientX: 112 }));
    window.dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true, clientX: 112 }));
  });
  assert.equal(block.properties!.tableData!.headers.length, beforeCols);

  // Column width & row height resizing (mouse drag, keyboard arrows, double-click reset)
  const colResizer = document.querySelector<HTMLElement>('[data-resize-table-column="0"]')!;
  colResizer.closest('th')!.getBoundingClientRect = () => new window.DOMRect(0, 0, 160, 20);
  await act(async () => {
    colResizer.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 160 }));
    window.dispatchEvent(new window.MouseEvent('mousemove', { bubbles: true, clientX: 220 }));
    window.dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true, clientX: 220 }));
  });
  assert.equal(block.properties!.tableData!.columnWidths?.[0], 220);

  await act(async () => {
    document.querySelector<HTMLElement>('[data-resize-table-column="0"]')!
      .dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  });
  assert.equal(block.properties!.tableData!.columnWidths?.[0], 232);

  const rowResizer = document.querySelector<HTMLElement>('[data-resize-table-row="0"]')!;
  rowResizer.closest('tr')!.getBoundingClientRect = () => new window.DOMRect(0, 0, 400, 40);
  await act(async () => {
    rowResizer.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, button: 0, clientY: 40 }));
    window.dispatchEvent(new window.MouseEvent('mousemove', { bubbles: true, clientY: 76 }));
    window.dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true, clientY: 76 }));
  });
  assert.equal(block.properties!.tableData!.rowHeights?.[0], 76);

  await act(async () => {
    document.querySelector<HTMLElement>('[data-resize-table-row="0"]')!
      .dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  });
  assert.equal(block.properties!.tableData!.rowHeights?.[0], 84);

  await act(async () => {
    document.querySelector<HTMLElement>('[data-resize-table-column="0"]')!
      .dispatchEvent(new window.MouseEvent('dblclick', { bubbles: true }));
  });
  assert.equal(block.properties!.tableData!.columnWidths?.[0], undefined);

  await act(async () => root!.render(<TableBlock block={block} readOnly onChange={() => {}} />));
  assert.equal(document.querySelector('button[aria-label="Thêm hàng mới"]'), null);
  assert.equal(document.querySelector('button[aria-label="Thêm cột mới"]'), null);
  assert.equal(document.querySelector('[data-resize-table-column="0"]'), null);
  assert.equal(document.querySelector('[data-resize-table-row="0"]'), null);
  assert.equal(document.querySelector('tbody tr')?.getAttribute('data-table-row-height'), '84');
});

test('video supports uploads and URLs while attachments only upload and retain their bytes within the page', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const { readAttachment } = await import('@/services/storage/attachments');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'attachment-test', blocks: [
    { id: 'video-input', type: 'paragraph', content: '' }, { id: 'file-input', type: 'paragraph', content: '' },
  ] }]);
  const fill = async (input: HTMLInputElement | HTMLTextAreaElement, value: string) => {
    await act(async () => {
      const prototype = input.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  };
  const waitFor = async (predicate: () => boolean) => {
    for (let attempt = 0; attempt < 100; attempt++) {
      await act(async () => { await new Promise(resolve => setTimeout(resolve, 5)); });
      if (predicate()) return;
    }
    assert.fail('Attachment did not become ready');
  };
  const upload = async (input: Element, file: NodeFile) => {
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    await act(async () => { input.dispatchEvent(new window.Event('change', { bubbles: true })); });
  };
  try {
    await mount('/documents/attachment-test');
    await fill(document.querySelector('[data-block-id="video-input"] textarea')!, '/video');
    await click(document.querySelector('button[data-slash-command-title="Video"]'));
    let dialog = document.querySelector('[aria-label="Chọn video"]')!;
    assert.equal(dialog.querySelectorAll('[role="tab"]').length, 2);
    await click(button('Liên kết', dialog));
    await fill(dialog.querySelector('input')!, 'javascript:alert(1)');
    await click(button('Nhúng video', dialog));
    assert(dialog.querySelector('[role="alert"]'));
    await fill(dialog.querySelector('input')!, 'https://example.com/demo.mp4');
    await click(button('Nhúng video', dialog));
    assert.equal(document.querySelector('video')?.getAttribute('src'), 'https://example.com/demo.mp4');
    await click(button('Thay video', document.querySelector('[data-attachment-block="video-input"]')!));
    dialog = document.querySelector('[aria-label="Chọn video"]')!;
    await click(button('Tải lên', dialog));
    await upload(dialog.querySelector('input[type="file"]')!, new NodeFile(['video bytes'], 'demo.mp4', { type: 'video/mp4' }));
    await waitFor(() => !!document.querySelector('video')?.getAttribute('src')?.startsWith('blob:'));
    await fill(document.querySelector('[aria-label="Chú thích video"]')!, 'Video từ máy tính');
    await fill(document.querySelector('[data-block-id="file-input"] textarea')!, '/tep');
    await click(document.querySelector('button[data-slash-command-title="Tệp"]'));
    dialog = document.querySelector('[aria-label="Chọn tệp"]')!;
    assert.equal(dialog.querySelector('[role="tab"]'), null);
    assert.equal(dialog.querySelector('input[type="url"]'), null);
    const bytes = new Uint8Array(3 * 1024 * 1024).fill(42);
    await upload(dialog.querySelector('input[type="file"]')!, new NodeFile([bytes], 'bao-cao.pdf', { type: 'application/pdf' }));
    await waitFor(() => !document.querySelector('[aria-label="Chọn tệp"]') && !!document.querySelector('[aria-label="Thao tác tệp"]'));
    assert(document.querySelector('[data-attachment-block="file-input"]')?.textContent?.includes('bao-cao.pdf'));
    await mount('/library/private');
    const saved = getStoredDocuments().find(doc => doc.id === 'attachment-test')!;
    const fileId = saved.blocks[1].properties?.attachmentId;
    assert(fileId);
    const stored = await readAttachment(fileId);
    assert.equal(stored?.size, bytes.length);
    assert.equal(stored?.type, 'application/pdf');
    assert.equal(new Uint8Array(await stored!.arrayBuffer())[0], 42);
    assert.equal(saved.blocks[0].properties?.url, undefined);
    await mount('/documents/attachment-test');
    await waitFor(() => !!document.querySelector('[aria-label="Thao tác tệp"]') && !!document.querySelector('video'));
    assert.equal(document.querySelector('video')?.getAttribute('src')?.startsWith('blob:'), true);
    assert.equal((document.querySelector('[aria-label="Chú thích video"]') as HTMLInputElement).value, 'Video từ máy tính');
    let downloaded = '';
    const originalClick = dom.window.HTMLAnchorElement.prototype.click;
    dom.window.HTMLAnchorElement.prototype.click = function () { downloaded = this.download; };
    try { await click(button('Tải tệp xuống', document.querySelector('[aria-label="Thao tác tệp"]')!)); }
    finally { dom.window.HTMLAnchorElement.prototype.click = originalClick; }
    assert.equal(downloaded, 'bao-cao.pdf');
  } finally {
    if (root) { await act(async () => root!.unmount()); root = undefined; }

  }
});

test('slash image opens upload/link tabs and saves embedded URLs or local image files', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'image-test', blocks: [{ id: 'image-input', type: 'paragraph', content: '' }] }]);
  await mount('/documents/image-test');
  const fill = async (input: HTMLInputElement | HTMLTextAreaElement, value: string) => {
    await act(async () => {
      const prototype = input.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  };
  await fill(document.querySelector('[data-block-id="image-input"] textarea')!, '/hinh anh');
  await click(document.querySelector('button[data-slash-command-title="Hình ảnh"]'));
  const block = document.querySelector('[data-image-block="image-input"]')!;
  assert.equal(block.querySelector('img'), null);
  let dialog = block.querySelector('[aria-label="Chọn hình ảnh"]')!;
  assert(dialog);
  assert.equal(dialog.querySelectorAll('[role="tab"]').length, 2);
  assert(!dialog.textContent?.includes('Unsplash') && !dialog.textContent?.includes('GIPHY'));
  await click(button('Liên kết', dialog));
  const link = dialog.querySelector('input')!;
  await fill(link, 'javascript:alert(1)');
  await click(button('Nhúng hình ảnh', dialog));
  assert(dialog.querySelector('[role="alert"]'));
  assert.equal(block.querySelector('img'), null);
  await fill(link, 'https://example.com/image.png');
  await click(button('Nhúng hình ảnh', dialog));
  assert.equal(block.querySelector('img')?.getAttribute('src'), 'https://example.com/image.png');
  assert.equal(block.querySelector('[aria-label="Chọn hình ảnh"]'), null);
  const toolbar = block.querySelector('[role="toolbar"][aria-label="Thao tác hình ảnh"]')!;
  assert(button('Thay ảnh', toolbar));
  assert(button('Tải ảnh xuống', toolbar));
  assert.equal(button('Thay ảnh', block)?.closest('[role="toolbar"]'), toolbar);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('Blocked by CORS'); };
  try {
    await click(button('Tải ảnh xuống', toolbar));
    assert(block.querySelector('[role="alert"]')?.textContent?.includes('Không tải được ảnh'));
    assert(block.querySelector('a[target="_blank"]'));
  } finally { globalThis.fetch = originalFetch; }
  await act(async () => { block.querySelector('img')!.dispatchEvent(new window.Event('error')); });
  await click(Array.from(block.querySelectorAll('button')).find(item => item.textContent?.includes('Không tải được ảnh')));
  dialog = block.querySelector('[aria-label="Chọn hình ảnh"]')!;
  await click(button('Tải lên', dialog));
  const input = dialog.querySelector('input[type="file"]')!;
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'FileReader');
  let loaded!: () => void;
  const ready = new Promise<void>(resolve => { loaded = resolve; });
  Object.defineProperty(globalThis, 'FileReader', { configurable: true, value: class extends dom.window.FileReader {
    constructor() { super(); this.addEventListener('loadend', () => loaded()); }
  } });
  try {
    Object.defineProperty(input, 'files', { configurable: true, value: [new dom.window.File(['image bytes'], 'local.png', { type: 'image/png' })] });
    await act(async () => { input.dispatchEvent(new window.Event('change', { bubbles: true })); await ready; });
  } finally {
    if (previous) Object.defineProperty(globalThis, 'FileReader', previous); else Reflect.deleteProperty(globalThis, 'FileReader');
  }
  assert(block.querySelector('img')?.getAttribute('src')?.startsWith('data:image/png;base64,'));
  await fill(block.querySelector('[aria-label="Chú thích ảnh"]')!, 'Ảnh từ máy tính');
  assert(block.querySelector('[aria-label="Chú thích ảnh"]')?.classList.contains('text-center'));
  let filename = '';
  let downloadDone!: () => void;
  const downloaded = new Promise<void>(resolve => { downloadDone = resolve; });
  const originalClick = dom.window.HTMLAnchorElement.prototype.click;
  dom.window.HTMLAnchorElement.prototype.click = function () { filename = this.download; downloadDone(); };
  try {
    await act(async () => {
      button('Tải ảnh xuống', block)!.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
      await downloaded;
    });
    assert.equal(filename, 'local.png');
  } finally { dom.window.HTMLAnchorElement.prototype.click = originalClick; }
  await mount('/library/private');
  const saved = getStoredDocuments().find(doc => doc.id === 'image-test')!.blocks[0];
  assert.equal(saved.properties?.fileName, 'local.png');
  assert(saved.properties?.url?.startsWith('data:image/png;base64,'));
  await mount('/documents/image-test');
  assert.equal(document.querySelector('[data-image-block="image-input"] img')?.getAttribute('alt'), 'Ảnh từ máy tính');
});

test('numbered lists render hierarchical numbering and update it when indentation changes', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'hierarchical-numbers', blocks: [{ id: 'number-tree', type: 'numbered', content: '', properties: {
    listItems: [1, 2, 3, 4, 4, 3, 2, 1, 2].map((level, index) => ({ id: `number-${index}`, content: `Item ${index}`, level })),
  } }] }]);
  await mount('/documents/hierarchical-numbers');
  const numbers = () => Array.from(document.querySelectorAll('[data-block-id="number-tree"] li > span')).map(span => span.textContent);
  assert.deepEqual(numbers(), ['1.', '1.1', '1.1.1', '1.1.1.1', '1.1.1.2', '1.1.2', '1.2', '2.', '2.1']);
  const input = document.querySelector('[data-list-item="number-8"] textarea') as HTMLTextAreaElement;
  await act(async () => {
    input.focus();
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }));
  });
  assert.equal(numbers().at(-1), '3.');
  assert.equal(document.activeElement, input);
});

test('arrow keys move between paragraphs, headings and list items while preserving multiline navigation', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'arrow-lines', blocks: [
    { id: 'arrow-first', type: 'paragraph', content: 'First line' },
    { id: 'arrow-list', type: 'bullet', content: 'Item one\nItem two', properties: { listItems: [
      { id: 'arrow-item-one', content: 'Item one' }, { id: 'arrow-item-two', content: 'Item two' },
    ] } },
    { id: 'arrow-heading', type: 'h2', content: 'Heading' },
    { id: 'arrow-multiline', type: 'paragraph', content: 'First\nSecond' },
  ] }]);
  await mount('/documents/arrow-lines');
  const first = document.querySelector('[data-block-id="arrow-first"] textarea') as HTMLTextAreaElement;
  const list = document.querySelectorAll<HTMLTextAreaElement>('[data-block-id="arrow-list"] textarea');
  const headingInput = document.querySelector('[data-block-id="arrow-heading"] textarea') as HTMLTextAreaElement;
  const multiline = document.querySelector('[data-block-id="arrow-multiline"] textarea') as HTMLTextAreaElement;
  const arrow = async (input: HTMLTextAreaElement, key: string, offset: number) => {
    await act(async () => {
      input.focus(); input.setSelectionRange(offset, offset);
      input.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    });
  };
  await arrow(first, 'ArrowDown', 3);
  assert.equal(document.activeElement, list[0]);
  assert.equal(list[0].selectionStart, 3);
  await arrow(list[0], 'ArrowUp', 3);
  assert.equal(document.activeElement, first);
  await arrow(list[0], 'ArrowDown', 2);
  assert.equal(document.activeElement, list[1]);
  assert.equal(list[1].selectionStart, 2);
  await arrow(list[1], 'ArrowDown', 2);
  const outside = document.querySelector('[data-block-id="arrow-list"]')!.nextElementSibling!.querySelector('textarea')!;
  assert.equal(document.activeElement, outside);
  await arrow(outside, 'ArrowUp', 0);
  assert.equal(document.activeElement, list[1]);
  await arrow(outside, 'ArrowDown', 0);
  assert.equal(document.activeElement, headingInput);
  await arrow(headingInput, 'ArrowDown', 1);
  assert.equal(document.activeElement, multiline);
  await arrow(multiline, 'ArrowDown', 1);
  assert.equal(document.activeElement, multiline);
  await arrow(multiline, 'ArrowUp', 8);
  assert.equal(document.activeElement, multiline);
  await arrow(multiline, 'ArrowUp', 1);
  assert.equal(document.activeElement, headingInput);
  assert.equal(headingInput.selectionStart, 1);
});

test('Tab and Shift+Tab change list indentation within four levels and Enter keeps the level', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  const types = ['bullet', 'numbered', 'checklist'] as const;
  saveStoredDocuments([{ ...base, id: 'list-levels', blocks: types.map(type => ({ id: `level-${type}`, type, content: 'Mục đầu' })) }]);
  await mount('/documents/list-levels');
  const key = async (input: HTMLTextAreaElement, value: string, shiftKey = false) => {
    await act(async () => {
      input.focus(); input.setSelectionRange(input.value.length, input.value.length);
      input.dispatchEvent(new window.KeyboardEvent('keydown', { key: value, shiftKey, bubbles: true, cancelable: true }));
    });
  };
  for (const type of types) {
    const block = document.querySelector(`[data-block-id="level-${type}"]`)!;
    const first = block.querySelector('textarea')!;
    for (const expected of [2, 3, 4, 4]) {
      await key(first, 'Tab');
      assert.equal(block.querySelector('li')?.getAttribute('data-level'), String(expected));
      assert.equal(document.activeElement, first);
    }
    await key(first, 'Tab', true);
    assert.equal(block.querySelector('li')?.getAttribute('data-level'), '3');
    await key(first, 'Enter');
    const second = block.querySelectorAll('textarea')[1];
    assert.equal(block.querySelectorAll('li')[1].getAttribute('data-level'), '3');
    assert.equal(document.activeElement, second);
    for (const expected of [2, 1, 1]) {
      await key(second, 'Tab', true);
      assert.equal(block.querySelectorAll('li')[1].getAttribute('data-level'), String(expected));
    }
  }
  await mount('/library/private');
  const blocks = getStoredDocuments().find(doc => doc.id === 'list-levels')!.blocks;
  for (const block of blocks) assert.deepEqual(block.properties?.listItems?.map(item => item.level), [3, 1]);
  await mount('/documents/list-levels');
  assert.equal(document.querySelector<HTMLLIElement>('[data-block-id="level-bullet"] li')?.style.marginLeft, '48px');
});

test('move folder dialog searches nested destinations, excludes its own subtree and moves across spaces', async () => {
  const { getStoredFolders, saveStoredFolders, saveStoredDocuments } = await import('@/services/storage/storage');
  const folders = getStoredFolders();
  const source = folders.find(folder => folder.id === 'fld_ideas')!;
  const engineering = folders.find(folder => folder.id === 'fld_engineering')!;
  saveStoredFolders([...folders,
    { ...source, id: 'move-own-child', name: 'Nhánh đang di chuyển', parentId: source.id },
    { ...engineering, id: 'move-team', name: 'Nhóm triển khai', parentId: engineering.id },
    { ...engineering, id: 'move-team-records', name: 'Hồ sơ kỹ thuật', parentId: 'move-team' },
  ]);
  const base = getStoredDocuments().find(doc => !doc.isTrash && doc.space === 'personal')!;
  saveStoredDocuments([...getStoredDocuments(), { ...base, id: 'move-own-doc', folderId: 'move-own-child' }]);
  await mount('/folders/fld_ideas');
  await click(document.querySelector('main header [aria-label="Tùy chọn thư mục Ý tưởng"]'));
  await click(document.querySelector('[role="menuitem"][aria-label="Di chuyển thư mục Ý tưởng"]'));
  const dialog = document.querySelector('[role="dialog"][aria-labelledby]')!;
  assert.equal(dialog.querySelector('h2')?.textContent, 'Di chuyển thư mục');
  assert.equal(button('Di chuyển', dialog)?.disabled, true);
  const input = dialog.querySelector<HTMLInputElement>('[aria-label="Tìm thư mục"]')!;
  const destinations = dialog.querySelector('[aria-label="Thư mục đích"]')!;
  const fill = (value: string) => act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert.equal(document.activeElement, input);
  await fill('nhanh dang di chuyen');
  assert(destinations.textContent?.includes('Không tìm thấy thư mục phù hợp.'));
  await click(button('Tài liệu công ty', dialog));
  assert(button('Tài liệu công ty', dialog)?.classList.contains('border-blue-600'));
  assert(!button('Tài liệu công ty', dialog)?.classList.contains('bg-blue-600'));
  assert.equal(input.value, '');
  assert.equal(button('Hồ sơ kỹ thuật', destinations), undefined);
  await click(destinations.querySelector('[aria-label="Mở rộng Phòng Kỹ thuật"]'));
  await click(destinations.querySelector('[aria-label="Mở rộng Nhóm triển khai"]'));
  assert(button('Hồ sơ kỹ thuật', destinations));
  await fill('ho so ky thuat');
  await click(destinations.querySelector('button[title="Hồ sơ kỹ thuật"]'));
  assert.equal(dialog.querySelector('[aria-live="polite"]')?.textContent, 'Đến Tài liệu công ty / Phòng Kỹ thuật / Nhóm triển khai / Hồ sơ kỹ thuật');
  await click(button('Di chuyển', dialog));
  assert.equal(document.querySelector('[role="dialog"][aria-labelledby]'), null);
  assert.equal(getStoredFolders().find(folder => folder.id === source.id)?.parentId, 'move-team-records');
  assert.equal(getStoredFolders().find(folder => folder.id === 'move-own-child')?.space, 'company');
  assert.equal(getStoredDocuments().find(doc => doc.id === 'move-own-doc')?.space, 'company');
});

test('move document dialog browses, searches, creates a destination and moves across spaces', async () => {
  const { getStoredFolders, saveStoredFolders, saveStoredDocuments } = await import('@/services/storage/storage');
  const companyFolder = getStoredFolders().find(folder => folder.id === 'fld_product_docs')!;
  saveStoredFolders([...getStoredFolders(),
    { ...companyFolder, id: 'move-project', name: 'Dự án nội bộ', parentId: companyFolder.id },
    { ...companyFolder, id: 'move-records', name: 'Hồ sơ', parentId: 'move-project' },
  ]);
  const source = getStoredDocuments().find(doc => doc.id === 'doc_personal_production_meeting')!;
  saveStoredDocuments([...getStoredDocuments(),
    { ...source, id: 'move-preview-excel', title: 'Kế hoạch triển khai.xlsx', folderId: 'move-project', space: 'company' },
    { ...source, id: 'move-preview-word', title: 'Biên bản hiện trường.docx', folderId: 'move-project', space: 'company' },
    { ...source, id: 'move-preview-trash', title: 'Bản nháp đã xóa', folderId: 'move-project', space: 'company', isTrash: true },
  ]);
  await mount(`/documents/${source.id}`);
  const more = document.querySelector<HTMLButtonElement>('main [title="Tùy chọn khác"]')!;
  const moveDialog = () => document.querySelector<HTMLElement>('[role="dialog"][aria-labelledby]');
  const open = async () => {
    await click(more);
    await click(button('Di chuyển đến', document.querySelector('[aria-label="Thao tác tài liệu"]')!));
    const dialog = moveDialog()!;
    assert.equal(dialog.querySelector('h2')?.textContent, 'Di chuyển tài liệu');
    return dialog;
  };
  const fill = (input: HTMLInputElement, value: string) => act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  const escape = (element: HTMLElement) => act(async () => {
    element.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  });

  const dialog = await open();
  assert.equal(button('Di chuyển', dialog)?.disabled, true);
  const search = dialog.querySelector<HTMLInputElement>('[aria-label="Tìm thư mục"]')!;
  assert.equal(document.activeElement, search);
  const spaces = dialog.querySelector('[aria-label="Chuyển đến"]')!;
  await click(button('Tài liệu công ty', spaces));
  assert.equal(button('Tài liệu công ty', spaces)?.getAttribute('aria-pressed'), 'true');
  const tree = dialog.querySelector('[aria-label="Cây thư mục đích"]')!;
  await click(tree.querySelector('[aria-label="Mở rộng Tài liệu chung"]'));
  assert(button('Dự án nội bộ', tree));
  await click(tree.querySelector('[aria-label="Thu gọn Tài liệu chung"]'));
  assert.equal(button('Dự án nội bộ', tree), undefined);
  await fill(search, 'khong ton tai');
  assert(tree.textContent?.includes('Không tìm thấy thư mục.'));
  await fill(search, 'du an noi bo');
  const matches = tree.querySelector('[aria-label="Kết quả tìm thư mục"]')!;
  await click(Array.from(matches.querySelectorAll('button')).find(item => item.textContent?.startsWith('Dự án nội bộ')));
  const content = dialog.querySelector('[aria-label="Nội dung thư mục đích"]')!;
  const breadcrumb = content.querySelector('nav')!;
  assert.deepEqual(Array.from(breadcrumb.querySelectorAll('button'), item => item.textContent),
    ['Tài liệu công ty', 'Tài liệu chung', 'Dự án nội bộ']);
  assert(content.textContent?.includes('Kế hoạch triển khai.xlsx'));
  assert(content.querySelector('.lucide-file-spreadsheet'));
  assert(content.textContent?.includes('Biên bản hiện trường.docx'));
  assert(content.querySelector('.lucide-file-type'));
  assert(!content.textContent?.includes('Bản nháp đã xóa'));
  assert(content.textContent?.includes('0 tài liệu'));
  await click(content.querySelector('[aria-label="Dạng danh sách"]'));
  assert.equal(content.querySelector('[aria-label="Dạng danh sách"]')?.getAttribute('aria-pressed'), 'true');
  const recordCard = Array.from(content.querySelectorAll('li button')).find(item => item.textContent?.includes('Hồ sơ'));
  await click(recordCard);
  assert(content.textContent?.includes('Thư mục này chưa có nội dung.'));
  await click(button('Dự án nội bộ', breadcrumb));
  assert.equal(dialog.querySelector('[aria-live="polite"]')?.textContent, 'Tài liệu công ty / Tài liệu chung / Dự án nội bộ');
  await click(content.querySelector('[aria-label="Dạng lưới"]'));
  assert.equal(content.querySelector('[aria-label="Dạng lưới"]')?.getAttribute('aria-pressed'), 'true');
  assert.equal(button('Thay đổi', dialog), undefined);
  const destinationRow = dialog.querySelector('[aria-live="polite"]')?.parentElement?.parentElement;
  assert(destinationRow?.contains(button('Hủy', dialog) ?? null));
  assert(destinationRow?.contains(button('Di chuyển', dialog) ?? null));

  await click(button('Tạo thư mục mới', tree));
  let folderName = dialog.querySelector<HTMLInputElement>('[aria-label="Tên thư mục mới"]')!;
  assert.equal(button('Tạo thư mục', tree)?.disabled, true);
  await fill(folderName, 'hồ sơ');
  await click(button('Tạo thư mục', tree));
  assert(tree.querySelector('[role="alert"]')?.textContent?.includes('đã tồn tại'));
  await escape(folderName);
  assert(moveDialog());
  assert.equal(dialog.querySelector('[aria-label="Tên thư mục mới"]'), null);
  await click(button('Tạo thư mục mới', tree));
  folderName = dialog.querySelector<HTMLInputElement>('[aria-label="Tên thư mục mới"]')!;
  await fill(folderName, '  Báo cáo mới  ');
  await click(button('Tạo thư mục', tree));
  const destination = getStoredFolders().find(folder => folder.name === 'Báo cáo mới')!;
  assert.equal(destination.parentId, 'move-project');
  assert.equal(destination.space, 'company');
  assert.equal(dialog.querySelector('[aria-live="polite"]')?.textContent, 'Tài liệu công ty / Tài liệu chung / Dự án nội bộ / Báo cáo mới');
  await click(button('Di chuyển', dialog));
  assert.equal(moveDialog(), null);
  assert.equal(window.location.pathname, `/documents/${source.id}`);
  assert.equal(document.activeElement, more);
  const moved = getStoredDocuments().find(doc => doc.id === source.id)!;
  assert.equal(moved.folderId, destination.id);
  assert.equal(moved.space, 'company');
  assert.equal(moved.isPrivate, false);
  assert.deepEqual(moved.blocks, source.blocks);
  assert(document.querySelector('main')?.textContent?.includes('Báo cáo mới'));

  const reopened = await open();
  assert.equal(button('Di chuyển', reopened)?.disabled, true);
  await click(button('Ghi chép của tôi', reopened.querySelector('[aria-label="Chuyển đến"]')!));
  await click(button('Hủy', reopened));
  assert.equal(moveDialog(), null);
  assert.equal(getStoredDocuments().find(doc => doc.id === source.id)?.folderId, destination.id);

  const reverse = await open();
  await click(reverse.querySelector('[aria-label="Đóng"]'));
  assert.equal(moveDialog(), null);
  const returnDialog = await open();
  await click(button('Ghi chép của tôi', returnDialog.querySelector('[aria-label="Chuyển đến"]')!));
  assert.equal(returnDialog.querySelector('[aria-live="polite"]')?.textContent, 'Ghi chép của tôi');
  await click(button('Di chuyển', returnDialog));
  assert.equal(moveDialog(), null);
  const returned = getStoredDocuments().find(doc => doc.id === source.id)!;
  assert.equal(returned.space, 'personal');
  assert.equal(returned.folderId, null);
  assert.equal(returned.isPrivate, true);
});

test('move document dialog opens from folder rows and can move to the current workspace root', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const id = 'doc_personal_production_meeting';
  saveStoredDocuments(getStoredDocuments().map(doc => doc.id === id ? { ...doc, isPrivate: false } : doc));
  await mount('/folders/fld_work');
  const row = document.querySelector(`[data-folder-document="${id}"]`)!;
  await click(row.querySelector('button[aria-label^="Tùy chọn tài liệu"]'));
  await click(button('Di chuyển đến', document.querySelector('[aria-label="Thao tác tài liệu"]')!));
  const dialog = document.querySelector('[role="dialog"][aria-labelledby]')!;
  await click(button('Ghi chép của tôi', dialog.querySelector('nav[aria-label="Đường dẫn thư mục đích"]')!));
  await click(button('Di chuyển', dialog));
  assert.equal(document.querySelector('[role="dialog"][aria-labelledby]'), null);
  assert.equal(document.querySelector(`[data-folder-document="${id}"]`), null);
  const moved = getStoredDocuments().find(doc => doc.id === id)!;
  assert.equal(moved.folderId, null);
  assert.equal(moved.space, 'personal');
  assert.equal(moved.isPrivate, false);
  await mount('/private');
  assert(document.querySelector(`[data-folder-document="${id}"]`));
});

test('folder explorer shows access roles for documents in the structure and list views', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([
    { ...base, id: 'folder-role-owner', folderId: 'fld_work', space: 'personal', permission: 'owner' },
    { ...base, id: 'folder-role-viewer', folderId: 'fld_work', space: 'personal', permission: 'viewer' },
    { ...base, id: 'folder-role-commenter', folderId: null, space: 'personal', permission: 'commenter' },
    { ...base, id: 'folder-role-editor', folderId: null, space: 'personal', permission: 'editor' },
  ]);
  await mount('/private');
  const roleColumn = () => {
    const headers = Array.from(document.querySelectorAll('table[aria-label="Danh sách tài liệu"] th'));
    const index = headers.findIndex(header => header.textContent === 'Quyền truy cập');
    assert(index >= 0);
    return index;
  };
  const roleOf = (documentId: string) =>
    document.querySelector<HTMLTableRowElement>(`[data-folder-document="folder-role-${documentId}"]`)?.cells[roleColumn()].textContent;
  assert.equal(roleOf('owner'), 'Chủ sở hữu');
  assert.equal(roleOf('viewer'), 'Người xem');
  assert.equal(roleOf('commenter'), 'Người nhận xét');
  assert.equal(roleOf('editor'), 'Người chỉnh sửa');
  assert.equal(document.querySelector<HTMLTableRowElement>('main [data-folder-entry="fld_work"]')?.cells[roleColumn()].textContent, '—');

  await click(document.querySelector('main [aria-label="Dạng Danh sách"]'));
  assert.equal(document.querySelector('table[aria-label="Danh sách tài liệu"]'), null);
  assert.equal(document.querySelector('[data-folder-document="folder-role-commenter"] [data-document-role]')?.textContent, 'Người nhận xét');
  assert.equal(document.querySelector('[data-folder-document="folder-role-editor"] [data-document-role]')?.textContent, 'Người chỉnh sửa');
  await click(document.querySelector('main [aria-label="Dạng Lưới"]'));
  assert.equal(document.querySelector('table[aria-label="Danh sách tài liệu"]'), null);
  assert.equal(document.querySelector('[data-folder-document="folder-role-commenter"] [data-document-role]')?.textContent, 'Người nhận xét');
  await mount('/folders/fld_work');
  assert.equal(roleOf('owner'), 'Chủ sở hữu');
  assert.equal(roleOf('viewer'), 'Người xem');
  const ownerRow = document.querySelector('[data-folder-document="folder-role-owner"]')!;
  const ownerPill = ownerRow.querySelector('[data-document-role="owner"]')!;
  assert(ownerPill.querySelector('svg.lucide-shield-check'));
  await click(ownerRow.querySelector('td button'));
  assert.equal(document.querySelector('[data-doc-header-actions] [data-document-role="owner"]')?.outerHTML, ownerPill.outerHTML);
});

test('clicking a document three-dots button opens the menu and clicking it again closes it', async () => {
  const realClick = async (element: Element | null | undefined) => {
    assert(element, 'Expected clickable element to exist');
    await act(async () => {
      element.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true }));
      element.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    });
  };
  const menu = () => document.querySelector('[role="menu"][aria-label="Thao tác tài liệu"]');

  await mount('/folders/fld_work');
  await click(document.querySelector('main [aria-label="Dạng Lưới"]'));
  const cardMoreButton = document.querySelector('main [data-folder-document] button[aria-label^="Tùy chọn tài liệu "]');
  assert.equal(menu(), null);
  await realClick(cardMoreButton);
  assert(menu(), 'Expected folder document action menu to open on first click');
  await realClick(cardMoreButton);
  assert.equal(menu(), null, 'Expected folder document action menu to close on second click');

  const sidebarMoreButton = document.querySelector('aside [data-sidebar-document] button[aria-label^="Tùy chọn "]');
  await realClick(sidebarMoreButton);
  assert(menu(), 'Expected sidebar document action menu to open on first click');
  await realClick(sidebarMoreButton);
  assert.equal(menu(), null, 'Expected sidebar document action menu to close on second click');
});

test('folder explorer defaults to structure and supports cards, rows, sorting, navigation and moves', async () => {
  const { getStoredFolders, saveStoredFolders, saveStoredDocuments } = await import('@/services/storage/storage');
  const template = getStoredFolders()[0];
  saveStoredFolders([
    { ...template, id: 'explorer-root', name: 'Root Explorer', parentId: null },
    { ...template, id: 'explorer-beta', name: 'Beta', parentId: 'explorer-root' },
    { ...template, id: 'explorer-alpha', name: 'Alpha', parentId: 'explorer-root' },
    { ...template, id: 'explorer-nested', name: 'Nested', parentId: 'explorer-alpha' },
  ]);
  const note = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([
    { ...note, id: 'explorer-note', title: 'Explorer root note', folderId: 'explorer-root', space: template.space },
    { ...note, id: 'explorer-child-note', title: 'Explorer nested note', folderId: 'explorer-nested', space: template.space },
    { ...note, id: 'explorer-trash', title: 'Hidden trash note', folderId: 'explorer-alpha', space: template.space, isTrash: true },
  ]);
  await mount('/folders/explorer-root');
  const main = document.querySelector('main')!;
  assert.equal(heading(), 'Root Explorer');
  const spaceLabel = template.space === 'personal' ? 'Ghi chép của tôi' : 'Tài liệu công ty';
  const breadcrumb = main.querySelector('nav[aria-label="Đường dẫn thư mục"]')!;
  assert.deepEqual(Array.from(breadcrumb.querySelectorAll('button')).map(item => item.textContent?.trim()), [spaceLabel, 'Root Explorer']);
  assert.equal(breadcrumb.textContent?.replace(/\s+/g, ' ').trim(), `${spaceLabel}Root Explorer`);
  assert.equal(button('Ghi chú mới', main), undefined);
  assert(main.querySelector('header button[aria-label="Tùy chọn thư mục Root Explorer"]'));
  assert(document.querySelector('aside [data-folder-id="explorer-root"] > [data-selected="true"]'));
  assert(main.querySelector('[data-folder-mode="structure"]'));
  assert.equal(main.querySelector('[data-folder-entry]')?.getAttribute('data-folder-entry'), 'explorer-beta');
  assert.equal(main.querySelector('button[title="Đổi tên thư mục"]'), null);
  assert.equal(main.querySelector('button[title="Di chuyển thư mục"]'), null);
  assert.equal(main.querySelector('button[title="Xóa thư mục"]'), null);
  assert.equal(button('Thư mục con', main), undefined);
  assert(main.textContent?.includes('Explorer nested note'));
  assert(!main.textContent?.includes('Hidden trash note'));
  await click(main.querySelector('[aria-label="Thu gọn Alpha"]'));
  assert(!main.textContent?.includes('Explorer nested note'));
  await click(main.querySelector('[aria-label="Dạng Lưới"]'));
  assert(main.querySelector('[data-folder-mode="grid"]'));
  assert.equal(main.querySelector('table[aria-label="Danh sách tài liệu"]'), null);
  const gridNoteCard = main.querySelector('article[data-folder-document="explorer-note"]')!;
  assert(gridNoteCard && gridNoteCard.textContent?.includes('Explorer root note') && gridNoteCard.querySelector('[data-document-role="owner"]'));
  assert.deepEqual(Array.from(main.querySelectorAll('[data-folder-entry]')).map(node => node.getAttribute('data-folder-entry')), ['explorer-beta', 'explorer-alpha']);
  const alphaCard = main.querySelector('[data-folder-entry="explorer-alpha"]');
  const betaCard = main.querySelector('[data-folder-entry="explorer-beta"]');
  assert.match(alphaCard?.textContent ?? '', /^Alpha\s*1 mục · Cập nhật/);
  assert.match(betaCard?.textContent ?? '', /^Beta\s*0 mục · Cập nhật/);
  const sort = main.querySelector<HTMLSelectElement>('[aria-label="Sắp xếp thư mục"]')!;
  await act(async () => { sort.value = 'name-asc'; sort.dispatchEvent(new window.Event('change', { bubbles: true })); });
  assert.equal(main.querySelector('[data-folder-entry]')?.getAttribute('data-folder-entry'), 'explorer-alpha');
  await act(async () => { sort.value = 'name-desc'; sort.dispatchEvent(new window.Event('change', { bubbles: true })); });
  await click(main.querySelector('[aria-label="Dạng Danh sách"]'));
  assert(main.querySelector('[data-folder-mode="list"]'));
  assert.equal(main.querySelector('table[aria-label="Danh sách tài liệu"]'), null);
  const listNoteRow = main.querySelector('article[data-folder-document="explorer-note"]')!;
  assert(listNoteRow && listNoteRow.textContent?.includes('Cập nhật') && listNoteRow.querySelector('[data-document-role="owner"]'));
  assert.equal(main.querySelector('[data-folder-entry]')?.getAttribute('data-folder-entry'), 'explorer-beta');
  await click(main.querySelector('[aria-label="Tùy chọn thư mục Alpha"]'));
  await click(button('Đổi tên', document.querySelector('[role="menu"][aria-label="Thao tác thư mục Alpha"]')!));
  const rename = document.querySelector('[role="dialog"][aria-label="Đặt lại tên thư mục"]')!;
  assert(rename);
  await click(button('Huỷ', rename));
  await click(main.querySelector('[data-folder-entry="explorer-alpha"] button'));
  assert.equal(window.location.pathname, '/folders/explorer-alpha');
  assert.equal(heading(), 'Alpha');
  assert(document.querySelector('aside [data-folder-id="explorer-alpha"] > [data-selected="true"]'));
  assert(document.querySelector('aside [data-folder-id="explorer-root"] > [data-selected="false"]'));
  assert(document.querySelector('main [data-folder-mode="structure"]'));
  assert.deepEqual(Array.from(document.querySelectorAll('nav[aria-label="Đường dẫn thư mục"] button')).map(item => item.textContent?.trim()), [spaceLabel, 'Root Explorer', 'Alpha']);
  await click(button('Root Explorer', document.querySelector('nav[aria-label="Đường dẫn thư mục"]')!));
  assert.equal(heading(), 'Root Explorer');
  const { setActiveDrag } = await import('@/utils/dnd');
  const beta = document.querySelector('[data-folder-entry="explorer-beta"]')!;
  await act(async () => {
    setActiveDrag({ type: 'folder', id: 'explorer-alpha' });
    beta.dispatchEvent(new window.Event('drop', { bubbles: true, cancelable: true }));
  });
  assert.equal(getStoredFolders().find(folder => folder.id === 'explorer-alpha')?.parentId, 'explorer-beta');
  const nested = document.querySelector('[data-folder-entry="explorer-nested"]')!;
  await act(async () => {
    setActiveDrag({ type: 'folder', id: 'explorer-beta' });
    nested.dispatchEvent(new window.Event('drop', { bubbles: true, cancelable: true }));
  });
  assert.equal(getStoredFolders().find(folder => folder.id === 'explorer-beta')?.parentId, 'explorer-root');
});

test('slash suggestions show the five most recently used unique items and survive reopening', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'recent-slash', blocks: [{ id: 'recent-input', type: 'paragraph', content: '' }] }]);
  await mount('/documents/recent-slash');
  const open = async () => {
    const input = document.querySelector('[data-block-id="recent-input"] textarea') as HTMLTextAreaElement;
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(input, input.value === '/' ? '/ ' : '/');
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  };
  const suggested = () => Array.from(document.querySelectorAll<HTMLButtonElement>('[role="group"][aria-label="Được đề xuất"] [role="option"]:not(:disabled)')).map(item => item.getAttribute('data-slash-command-title'));
  await open();
  const recommended = document.querySelector('[role="group"][aria-label="Được đề xuất"]')!;
  assert.equal(recommended.querySelector('button')?.getAttribute('data-slash-command-title'), 'Ghi chép cuộc họp với AI');
  assert(recommended.querySelector('button')?.disabled);
  const groups = Array.from(document.querySelectorAll('[role="group"]')).map(group => group.getAttribute('aria-label'));
  assert(!groups.includes('Gợi ý template'));
  assert(!groups.includes('Đang phát triển'));
  assert.deepEqual(suggested(), []);
  await click(document.querySelector('button[data-slash-command-title="Ghi chép cuộc họp với AI"]'));
  assert.deepEqual(suggested(), []);
  for (const title of ['Văn bản', 'Đề mục 1', 'Đề mục 2', 'Đề mục 3', 'Đề mục 4', 'Chữ màu đỏ']) {
    if (!document.querySelector('[aria-label="Chèn tiện ích nhanh"]')) await open();
    await click(document.querySelector(`button[data-slash-command-title="${title}"]`));
  }
  await open();
  assert.deepEqual(suggested(), ['Chữ màu đỏ', 'Đề mục 4', 'Đề mục 3', 'Đề mục 2', 'Đề mục 1']);
  const options = Array.from(document.querySelectorAll('[role="option"]'));
  assert.equal(new Set(options.map(option => option.id)).size, options.length);
  await click(document.querySelector('[aria-label="Được đề xuất"] button[data-slash-command-title="Đề mục 2"]'));
  await mount('/library/private');
  await mount('/documents/recent-slash');
  await open();
  assert.deepEqual(suggested(), ['Đề mục 2', 'Chữ màu đỏ', 'Đề mục 4', 'Đề mục 3', 'Đề mục 1']);
});

test('list Enter creates nested items and clicking below exits into a normal paragraph', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'nested-lists', blocks: [
    { id: 'bullet-list', type: 'paragraph', content: '' },
    { id: 'numbered-list', type: 'numbered', content: '' },
    { id: 'check-list', type: 'checklist', content: '' },
  ] }]);
  await mount('/documents/nested-lists');
  const fill = async (input: HTMLTextAreaElement, value: string) => {
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
      input.setSelectionRange(value.length, value.length);
    });
  };
  await fill(document.querySelector('[data-block-id="bullet-list"] textarea')!, '/');
  await click(document.querySelector('button[data-slash-command-title="Danh sách gạch đầu dòng"]'));
  let rootCount = 3;
  for (const id of ['bullet-list', 'numbered-list', 'check-list']) {
    const list = document.querySelector(`[data-block-id="${id}"]`)!;
    const first = list.querySelector('textarea')!;
    await fill(first, 'Mục 1');
    if (id === 'check-list') await click(list.querySelector('[role="checkbox"]'));
    await act(async () => {
      first.focus();
      first.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    });
    assert.equal(document.querySelectorAll('[data-block-id]').length, rootCount);
    const inputs = list.querySelectorAll('textarea');
    assert.equal(inputs.length, 2);
    assert.equal(document.activeElement, inputs[1]);
    await fill(inputs[1], 'Mục 2');
    if (id === 'bullet-list') {
      await act(async () => {
        inputs[1].setSelectionRange(2, 2);
        inputs[1].dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      });
      assert.equal(list.querySelectorAll('textarea').length, 3);
      await act(async () => { document.activeElement!.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true })); });
      assert.equal(list.querySelectorAll('textarea').length, 2);
      assert.equal(list.querySelectorAll('textarea')[1].value, 'Mục 2');
    }
    if (id === 'numbered-list') {
      assert.equal(list.querySelectorAll('li > span')[0].textContent, '1.');
      assert.equal(list.querySelectorAll('li > span')[1].textContent, '2.');
    }
    if (id === 'check-list') {
      assert.equal(list.querySelectorAll('[role="checkbox"]')[0].getAttribute('aria-checked'), 'true');
      assert.equal(list.querySelectorAll('[role="checkbox"]')[1].getAttribute('aria-checked'), 'false');
    }
    const exit = document.querySelector(`[data-list-exit-for="${id}"]`)!;
    assert(exit);
    assert.equal(exit.textContent, '');
    assert.equal(document.querySelector('[data-block-id]')?.textContent?.includes('Gõ nội dung bên dưới danh sách'), false);
    await click(exit.querySelector(id === 'numbered-list' ? '[aria-label="Tùy chọn khối sau danh sách"]'
      : id === 'check-list' ? '[aria-label="Thêm khối sau danh sách"]' : '[aria-label="Gõ văn bản bên dưới danh sách"]'));
    rootCount++;
    const outside = list.nextElementSibling!.querySelector('textarea')!;
    assert.equal(document.activeElement, outside);
    assert.equal(outside.placeholder, 'Nhấn / để chèn các khối');
    if (id === 'numbered-list') {
      assert(outside.closest('[data-block-id]')?.textContent?.includes('Nhân bản khối'));
      await act(async () => { outside.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true })); });
    }
    await fill(outside, 'Văn bản ngoài danh sách');
    // Once created, the real paragraph replaces the blank insertion row.
    assert.equal(document.querySelector(`[data-list-exit-for="${id}"]`), null);
    await act(async () => outside.focus());
    assert.equal(document.querySelectorAll('[data-block-id]').length, rootCount);
    assert.equal(document.activeElement, outside);
  }
  await mount('/library/private');
  const saved = getStoredDocuments().find(doc => doc.id === 'nested-lists')!;
  const lists = saved.blocks.filter(block => ['bullet', 'numbered', 'checklist'].includes(block.type));
  assert.equal(lists.length, 3);
  for (const list of lists) assert.deepEqual(list.properties?.listItems?.map(item => item.content), ['Mục 1', 'Mục 2']);
  assert.equal(saved.blocks.filter(block => block.type === 'paragraph').length, 3);
  await mount('/documents/nested-lists');
  assert.equal(document.querySelectorAll('[data-list-item]').length, 6);
});

test('slash filters while typing and arrow keys select without moving the editor cursor', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'slash-keyboard', blocks: [{ id: 'slash-input', type: 'paragraph', content: '' }] }]);
  await mount('/documents/slash-keyboard');
  const input = document.querySelector('[data-block-id="slash-input"] textarea') as HTMLTextAreaElement;
  const type = async (value: string) => {
    await act(async () => {
      input.focus();
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  };
  const key = async (value: string) => {
    await act(async () => { input.dispatchEvent(new window.KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true })); });
  };
  const selected = () => document.querySelector<HTMLButtonElement>('[aria-label="Tiện ích nhanh"] [aria-selected="true"]');
  await type('/h');
  assert.equal(selected()?.getAttribute('data-slash-command-title'), 'Hình ảnh');
  const first = selected()!.id;
  await key('ArrowDown');
  assert.notEqual(selected()?.id, first);
  assert.equal(document.activeElement, input);
  await key('ArrowUp');
  assert.equal(selected()?.id, first);
  await type('/de muc');
  assert.equal(document.querySelectorAll('[aria-label="Tiện ích nhanh"] [role="option"]').length, 4);
  assert.equal(selected()?.getAttribute('data-slash-command-title'), 'Đề mục 1');
  await key('ArrowDown');
  assert.equal(selected()?.getAttribute('data-slash-command-title'), 'Đề mục 2');
  await key('Enter');
  assert.equal(document.querySelector('[aria-label="Chèn tiện ích nhanh"]'), null);
  assert.equal(document.querySelectorAll('[data-block-id]').length, 1);
  await type('/khongtimthayxyz');
  assert(document.querySelector('[aria-label="Tiện ích nhanh"]')?.textContent?.includes('Không tìm thấy'));
  await key('ArrowDown');
  await key('Enter');
  assert.equal(document.querySelectorAll('[data-block-id]').length, 1);
  await key('Escape');
  assert.equal(document.querySelector('[aria-label="Chèn tiện ích nhanh"]'), null);
  await mount('/library/private');
  assert.equal(getStoredDocuments().find(doc => doc.id === 'slash-keyboard')?.blocks[0].type, 'h2');
});

test('Enter after every heading level creates and focuses a paragraph below it', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  const levels = ['h1', 'h2', 'h3', 'h4'] as const;
  saveStoredDocuments([{ ...base, id: 'heading-enter', blocks: levels.map(type => ({ id: type, type, content: `Đề mục ${type}` })) }]);
  await mount('/documents/heading-enter');
  for (const level of levels) {
    const input = document.querySelector(`[data-block-id="${level}"] textarea`) as HTMLTextAreaElement;
    await act(async () => {
      input.focus();
      input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    });
    const next = input.closest('[data-block-id]')!.nextElementSibling!;
    const paragraph = next.querySelector('textarea')!;
    assert.equal(document.activeElement, paragraph);
    assert.equal(paragraph.value, '');
    assert.equal(input.value, `Đề mục ${level}`);
  }
  await mount('/library/private');
  const blocks = getStoredDocuments().find(doc => doc.id === 'heading-enter')!.blocks;
  assert.deepEqual(blocks.map(block => block.type), ['h1', 'paragraph', 'h2', 'paragraph', 'h3', 'paragraph', 'h4', 'paragraph']);
});

test('Enter moves the cursor to the new block and allows immediate continued typing', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'enter-focus', blocks: [{ id: 'first-line', type: 'paragraph', content: 'Dòng đầu tiên' }] }]);
  await mount('/documents/enter-focus');
  const first = document.querySelector('[data-block-id="first-line"] textarea') as HTMLTextAreaElement;
  const enter = async (input: HTMLTextAreaElement, options: KeyboardEventInit = {}) => {
    await act(async () => {
      input.focus();
      input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...options }));
    });
  };
  await enter(first);
  let inputs = Array.from(document.querySelectorAll<HTMLTextAreaElement>('[data-block-id] textarea'));
  assert.equal(inputs.length, 2);
  assert.equal(document.activeElement, inputs[1]);
  assert.equal(inputs[1].selectionStart, 0);
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(inputs[1], 'Gõ tiếp ngay');
    inputs[1].dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert.equal(document.activeElement, inputs[1]);
  await enter(inputs[1]);
  inputs = Array.from(document.querySelectorAll<HTMLTextAreaElement>('[data-block-id] textarea'));
  assert.equal(inputs.length, 3);
  assert.equal(document.activeElement, inputs[2]);
  await enter(inputs[2], { shiftKey: true });
  await enter(inputs[2], { isComposing: true });
  assert.equal(document.querySelectorAll('[data-block-id] textarea').length, 3);
  await mount('/library/private');
  assert.equal(getStoredDocuments().find(doc => doc.id === 'enter-focus')?.blocks[1].content, 'Gõ tiếp ngay');
});

test('slash colors apply independently, preserve block type and reset to defaults', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'colors-test', blocks: [
    { id: 'color-block', type: 'h2', content: '', properties: { headingLevel: 2 } },
  ] }]);
  await mount('/documents/colors-test');
  const type = async (value: string) => {
    const input = document.querySelector('[data-block-id="color-block"] textarea') as HTMLTextAreaElement;
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  };
  await type('/');
  const groups = Array.from(document.querySelectorAll('[aria-label="Tiện ích nhanh"] [role="group"]'));
  assert.deepEqual(groups.slice(-2).map(group => group.getAttribute('aria-label')), ['Màu chữ', 'Màu nền']);
  const yellowSwatch = document.querySelector<HTMLSpanElement>('button[data-slash-command-title="Nền vàng"] span[aria-hidden="true"]')!;
  assert.equal(yellowSwatch.style.backgroundColor, 'rgb(252, 225, 129)');
  assert.equal(yellowSwatch.style.borderColor, 'rgb(203, 145, 47)');
  const defaultSwatch = document.querySelector<HTMLSpanElement>('button[data-slash-command-title="Nền mặc định"] span[aria-hidden="true"]')!;
  assert.equal(defaultSwatch.style.backgroundColor, 'transparent');
  await click(document.querySelector('button[data-slash-command-title="Chữ màu đỏ"]'));
  await type('/nen xanh lam');
  await click(document.querySelector('button[data-slash-command-title="Nền xanh lam"]'));
  await type('Nội dung được giữ');
  const content = document.querySelector('[data-block-id="color-block"] textarea')!.parentElement!;
  assert.equal(content.style.color, 'rgb(212, 76, 71)');
  assert.equal(content.style.backgroundColor, 'rgb(231, 243, 248)');
  await mount('/library/private');
  let block = getStoredDocuments().find(doc => doc.id === 'colors-test')!.blocks[0];
  assert.equal(block.type, 'h2');
  assert.equal(block.content, 'Nội dung được giữ');
  assert.equal(block.properties?.headingLevel, 2);
  assert.equal(block.properties?.textColor, '#D44C47');
  assert.equal(block.properties?.backgroundColor, '#E7F3F8');
  await mount('/documents/colors-test');
  await type('/chu mac dinh');
  await click(document.querySelector('button[data-slash-command-title="Chữ mặc định"]'));
  await mount('/library/private');
  block = getStoredDocuments().find(doc => doc.id === 'colors-test')!.blocks[0];
  assert.equal(block.type, 'h2');
  assert.equal(block.properties?.textColor, undefined);
  assert.equal(block.properties?.backgroundColor, '#E7F3F8');
});

test('AI meeting command is visible but cannot be selected with mouse or keyboard', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'disabled-slash', blocks: [{ id: 'disabled-block', type: 'paragraph', content: '' }] }]);
  await mount('/documents/disabled-slash');
  const textarea = document.querySelector('[data-block-id="disabled-block"] textarea') as HTMLTextAreaElement;
  const type = async (value: string) => {
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(textarea, value);
      textarea.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  };
  await type('/AI');
  const ai = document.querySelector('button[data-slash-command-title="Ghi chép cuộc họp với AI"]') as HTMLButtonElement;
  assert(ai.disabled);
  assert(ai.textContent?.includes('Đang phát triển'));
  await click(ai);
  await act(async () => { textarea.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); });
  assert(document.querySelector('[aria-label="Chèn tiện ích nhanh"]'));
  await type('/');
  assert.equal(document.querySelector('[role="option"][aria-selected="true"]')?.getAttribute('data-slash-command-title'), 'Văn bản');
  await act(async () => { textarea.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })); });
  assert.equal(document.querySelector('[role="option"][aria-selected="true"]')?.getAttribute('data-slash-command-title'), 'Nền đỏ');
  await mount('/library/private');
  assert.equal(getStoredDocuments().find(doc => doc.id === 'disabled-slash')?.blocks[0].type, 'paragraph');
});

test('the at menu groups suggestions and search actions, and inserts people without replacing surrounding text', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'mention-menu-groups', blocks: [
    { id: 'mention-menu-line', type: 'paragraph', content: '' },
    { id: 'mention-menu-list', type: 'bullet', content: 'Phối hợp' },
  ] }]);
  await mount('/documents/mention-menu-groups');
  const field = (blockId: string) => document.querySelector<HTMLTextAreaElement>(`[data-block-id="${blockId}"] textarea`)!;
  const fill = (input: HTMLTextAreaElement | HTMLInputElement, value: string, offset = value.length) => act(async () => {
    const prototype = input instanceof window.HTMLTextAreaElement ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(input, value);
    input.setSelectionRange(offset, offset);
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  const section = (label: string) => document.querySelector(`[role="group"][aria-label="${label}"]`)!;
  const options = (group: Element) => Array.from(group.querySelectorAll('[role="option"]'), item => item.getAttribute('aria-label'));
  const paragraph = field('mention-menu-line');
  await fill(paragraph, 'Nhờ @ kiểm tra.', 'Nhờ @'.length);
  const people = section('Nhắc đến 1 người');
  const groups = section('Nhắc đến 1 nhóm');
  assert.deepEqual(options(people), ['Nhắc đến 1 người', 'Việt Cường', 'Minh Anh', 'Hoàng Nam', 'Tìm 1 người']);
  assert.deepEqual(options(groups), ['Nhắc đến 1 nhóm', 'Nhóm dự án', 'Nhóm triển khai', 'Tìm 1 nhóm']);
  assert(people.querySelector('[aria-label="Việt Cường"] svg.lucide-user'));
  assert(groups.querySelector('[aria-label="Nhóm dự án"] svg.lucide-users'));
  const key = (value: string) => act(async () => {
    paragraph.dispatchEvent(new window.KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }));
  });
  await key('ArrowDown');
  await key('ArrowDown');
  assert.equal(people.querySelector('[aria-selected="true"]')?.getAttribute('aria-label'), 'Minh Anh');
  await key('Enter');
  assert.equal(field('mention-menu-line').value, 'Nhờ @Nguyễn Minh Anh kiểm tra.');
  assert.equal(field('mention-menu-line').selectionStart, 'Nhờ @Nguyễn Minh Anh'.length);
  const inlinePerson = document.querySelector('[data-person-mention="minhanh.nguyen@congty.vn"]')!;
  assert.equal(inlinePerson.textContent, '@Nguyễn Minh Anh');
  assert(inlinePerson.classList.contains('bg-blue-500/15'));
  assert(inlinePerson.classList.contains('text-[var(--ui-accent)]'));

  await fill(field('mention-menu-list'), 'Phối hợp @hoang');
  assert.deepEqual(options(section('Nhắc đến 1 người')), ['Nhắc đến 1 người', 'Hoàng Nam', 'Tìm 1 người']);
  assert.equal(section('Nhắc đến 1 người').querySelector('[aria-selected="true"]')?.getAttribute('aria-label'), 'Hoàng Nam');
  await click(section('Nhắc đến 1 người').querySelector('[aria-label="Tìm 1 người"]'));
  const peopleDialog = document.querySelector('[aria-label="Mời và phân quyền"]')!;
  await fill(peopleDialog.querySelector<HTMLInputElement>('[aria-label="Tìm nhân viên"]')!, 'nam.le');
  await click(document.querySelector('[aria-label="Danh sách nhân viên"] [role="option"]'));
  assert(peopleDialog.querySelector('[data-invite-email="nam.le@congty.vn"]'));
  await click(button('Gửi lời mời (1)', peopleDialog));
  assert.equal(field('mention-menu-list').value, 'Phối hợp @Lê Hoàng Nam ');
  assert.equal(field('mention-menu-list').selectionStart, 'Phối hợp @Lê Hoàng Nam '.length);
  assert(document.querySelector('[data-person-mention="nam.le@congty.vn"]'));
  await mount('/documents/mention-menu-groups');
  assert(document.querySelector('[data-person-mention="nam.le@congty.vn"]'));
});

test('typing @ on empty line focuses continuation cursor immediately for editing without creating extra block', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'mention-cursor-test', blocks: [
    { id: 'mention-cursor-line', type: 'paragraph', content: '' },
  ] }]);
  await mount('/documents/mention-cursor-test');
  const field = document.querySelector<HTMLTextAreaElement>('[data-block-id="mention-cursor-line"] textarea')!;
  await act(async () => {
    field.focus();
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(field, '@');
    field.setSelectionRange(1, 1);
    field.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  const menu = document.querySelector('[aria-label="Chèn tiện ích nhanh"]')!;
  assert(menu);
  const vcItem = menu.querySelector('[aria-label="Việt Cường"]')!;
  assert(vcItem);
  await click(vcItem);
  const allBlocks = document.querySelectorAll('[data-block-id]');
  assert.equal(allBlocks.length, 1);
  const continuation = document.querySelector<HTMLTextAreaElement>('[aria-label="Nội dung sau thẻ nhắc đến"]')!;
  assert(continuation);
  assert.equal(document.activeElement, continuation);
  assert.equal(continuation.selectionStart, 0);
  assert.equal(continuation.selectionEnd, 0);
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(continuation, 'aa adad');
    continuation.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert.equal(continuation.value, 'aa adad');
  await act(async () => {
    continuation.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  });
  const blocksAfterEnter = document.querySelectorAll('[data-block-id]');
  assert.equal(blocksAfterEnter.length, 2);
});

test('typing @ on empty line and pressing Enter to select mention focuses continuation immediately without extra block', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'mention-enter-test', blocks: [
    { id: 'mention-enter-line', type: 'paragraph', content: '' },
  ] }]);
  await mount('/documents/mention-enter-test');
  const field = document.querySelector<HTMLTextAreaElement>('[data-block-id="mention-enter-line"] textarea')!;
  await act(async () => {
    field.focus();
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(field, '@cuong');
    field.setSelectionRange(6, 6);
    field.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  const menu = document.querySelector('[aria-label="Chèn tiện ích nhanh"]')!;
  assert(menu);
  assert.equal(menu.querySelector('[aria-selected="true"]')?.getAttribute('aria-label'), 'Việt Cường');
  await act(async () => {
    window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  });
  const allBlocks = document.querySelectorAll('[data-block-id]');
  assert.equal(allBlocks.length, 1);
  const continuation = document.querySelector<HTMLTextAreaElement>('[aria-label="Nội dung sau thẻ nhắc đến"]')!;
  assert(continuation);
  assert.equal(document.activeElement, continuation);
  assert.equal(continuation.selectionStart, 0);
});

test('typing @ opens the person-first mention menu after punctuation, after a pill, and during editor scrolling', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'mention-trigger', blocks: [
    { id: 'mention-after-punctuation', type: 'paragraph', content: '' },
    { id: 'mention-after-pill', type: 'utility', content: '@Việt Cường xem:', properties: {
      utilityKind: 'Nhắc đến một người',
      mention: { kind: 'person', emails: ['cuong.viet@congty.vn'], permission: 'view', message: '', scope: 'page' },
      mentionTrailingText: 'xem:',
    } },
    { id: 'mention-in-list', type: 'numbered', content: '' },
  ] }]);
  await mount('/documents/mention-trigger');
  const fill = (input: HTMLTextAreaElement, value: string, cursor = value.length) => act(async () => {
    input.focus();
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(input, value);
    input.setSelectionRange(cursor, cursor);
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  const field = (id: string) => document.querySelector<HTMLTextAreaElement>(`[data-block-id="${id}"] textarea`)!;
  const menu = () => document.querySelector<HTMLElement>('[role="dialog"][aria-label="Chèn tiện ích nhanh"]');
  const assertPersonFirst = () => assert.equal(menu()?.querySelector('[aria-selected="true"]')?.getAttribute('aria-label'), 'Nhắc đến 1 người');
  const paragraph = field('mention-after-punctuation');
  let top = 120;
  paragraph.getBoundingClientRect = () => new window.DOMRect(40, top, 500, 24);
  await fill(paragraph, 'Gửi:@ ngay nhé', 'Gửi:@'.length);
  assertPersonFirst();
  const previousTop = menu()!.style.top;
  top = 155;
  await act(async () => { document.querySelector('main')!.dispatchEvent(new window.Event('scroll')); });
  assertPersonFirst();
  assert.notEqual(menu()!.style.top, previousTop);
  await act(async () => paragraph.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  assert.equal(menu(), null);

  await fill(field('mention-after-pill'), 'xem:@ giúp mình', 'xem:@'.length);
  assertPersonFirst();
  await click(menu()!.querySelector('[aria-label="Hoàng Nam"]'));
  const continuation = field('mention-after-pill');
  assert.equal(continuation.value, 'xem: @Lê Hoàng Nam giúp mình');
  assert.equal(continuation.selectionStart, 'xem: @Lê Hoàng Nam'.length);
  assert(document.querySelector('[data-person-mention="nam.le@congty.vn"]'));
  assert(button('@Việt Cường', document.querySelector('[data-block-id="mention-after-pill"]')!));
  await fill(continuation, 'xem: @Lê Hoàng Nam giúp mình!');
  assert.equal(menu(), null, 'Editing after a saved pill must not reopen the previous mention');
  const listItem = field('mention-in-list');
  await fill(listItem, 'Việc:@');
  assertPersonFirst();
  await act(async () => listItem.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })));
  assert(document.querySelector('[role="dialog"][aria-label="Mời và phân quyền"]'));
});

test('Quick Note opens the group picker from the at menu', async () => {
  await mount('/private');
  await click(document.querySelector('aside button[aria-label="Quick Note"]'));
  const quickNote = document.querySelector('[data-quick-note-modal]')!;
  const input = quickNote.querySelector<HTMLTextAreaElement>('[data-block-id] textarea')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(input, '@');
    input.setSelectionRange(1, 1);
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  const menu = document.querySelector('[aria-label="Chèn tiện ích nhanh"]')!;
  assert(menu.querySelector('[aria-label="Nhóm dự án"]'));
  await click(menu.querySelector('[aria-label="Tìm 1 nhóm"]'));
  const picker = document.querySelector('[aria-label="Chọn nhóm"]')!;
  await click(button('Nhóm dự án', picker));
  assert.equal(document.querySelector('[aria-label="Chọn nhóm"]'), null);
  assert(quickNote.querySelector('[data-mention-row]')?.textContent?.includes('@Nhóm dự án'));
  const continuation = quickNote.querySelector<HTMLTextAreaElement>('[aria-label="Nội dung sau thẻ nhắc đến"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(continuation, 'Gửi:@');
    continuation.setSelectionRange(5, 5);
    continuation.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  const reopened = document.querySelector('[aria-label="Chèn tiện ích nhanh"]')!;
  assert.equal(reopened.querySelector('[aria-selected="true"]')?.getAttribute('aria-label'), 'Nhắc đến 1 người');
  await click(reopened.querySelector('[aria-label="Việt Cường"]'));
  assert.equal(quickNote.querySelector<HTMLTextAreaElement>('[aria-label="Nội dung sau thẻ nhắc đến"]')?.value, 'Gửi: @Việt Cường ');
});

test('invitations save individual permissions, create groups and reuse simple mentions', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'mentions-test', blocks: [
    { id: 'mention-person', type: 'paragraph', content: '' },
    { id: 'mention-group', type: 'paragraph', content: '' },
    { id: 'mention-reuse', type: 'paragraph', content: '' },
  ] }]);
  await mount('/documents/mentions-test');
  const fill = async (input: HTMLInputElement | HTMLTextAreaElement, value: string) => {
    await act(async () => {
      const prototype = input.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  };
  await fill(document.querySelector('[data-block-id="mention-person"] textarea')!, '@');
  await click(document.querySelector('button[data-slash-command-title="Tìm 1 người"]'));
  let dialog = document.querySelector('[aria-label="Mời và phân quyền"]')!;
  assert(dialog);
  assert(!dialog.textContent?.includes('Các mức quyền'));
  assert(!dialog.textContent?.includes('Mô phỏng'));
  assert.equal(document.querySelector('[aria-label="Danh sách nhân viên"]'), null);
  const mentionDirectory = dialog.querySelector('[aria-label="Danh bạ"]')!;
  mentionDirectory.getBoundingClientRect = () => new window.DOMRect(600, 180, 100, 44);
  await click(mentionDirectory);
  const mentionPopup = document.querySelector<HTMLElement>('[data-employee-picker-popover="directory"]')!;
  assert.equal(mentionPopup.style.left, '600px');
  assert.equal(mentionPopup.style.top, '232px');
  assert(document.querySelector('[aria-label="Danh sách nhân viên"] [role="option"]'));
  await click(document.querySelector('[aria-label="Đóng danh sách nhân viên"]'));
  await click(button('Gửi lời mời (0)', dialog));
  assert(dialog.querySelector('[role="alert"]'));
  const add = async (query: string) => {
    await fill(dialog.querySelector<HTMLInputElement>('input[aria-label="Tìm nhân viên"]')!, query);
    await click(document.querySelector('[aria-label="Danh sách nhân viên"] [role="option"]'));
  };
  await add('thu ha');
  await add('cuong.viet');
  assert.equal(dialog.querySelectorAll('[data-invite-email]').length, 2);
  const invitedRole = dialog.querySelector<HTMLSelectElement>('[aria-label="Quyền của Việt Cường"]')!;
  assert.equal(invitedRole.value, 'edit');
  assert.deepEqual(Array.from(invitedRole.options, option => option.textContent), ['Người xem', 'Người bình luận', 'Người chỉnh sửa']);
  await click(dialog.querySelector('[aria-label="Xóa Việt Cường khỏi danh sách mời"]'));
  assert.equal(dialog.querySelectorAll('[data-invite-email]').length, 1);
  await add('cuong.viet');
  const role = async (name: string, value: string) => {
    const select = dialog.querySelector<HTMLSelectElement>(`select[aria-label="Quyền của ${name}"]`)!;
    await act(async () => { select.value = value; select.dispatchEvent(new window.Event('change', { bubbles: true })); });
  };
  await role('Trần Thị Thu Hà', 'comment');
  await role('Việt Cường', 'view');
  await fill(dialog.querySelector('textarea')!, 'Bạn kiểm tra giúp mình nhé');
  await click(button('Gửi lời mời (2)', dialog));
  const person = document.querySelector('[data-block-id="mention-person"]')!;
  assert(person.textContent?.includes('@Trần Thị Thu Hà'));
  assert(!person.textContent?.includes('Có thể bình luận'));
  assert(!person.textContent?.includes('Bạn kiểm tra giúp mình nhé'));
  const mentionRow = person.querySelector('[data-mention-row]')!;
  const personPill = button('@Việt Cường', mentionRow);
  assert(personPill);
  assert(personPill.classList.contains('bg-blue-500/15'));
  assert(personPill.classList.contains('text-[var(--ui-accent)]'));
  const continuation = person.querySelector<HTMLTextAreaElement>('[aria-label="Nội dung sau thẻ nhắc đến"]')!;
  await click(mentionRow);
  assert.equal(document.activeElement, continuation);
  assert.equal(continuation.selectionStart, 0);
  await fill(continuation, 'xem giúp mình nhé');
  continuation.setSelectionRange(0, 0);
  await click(mentionRow);
  assert.equal(continuation.selectionStart, continuation.value.length);
  await fill(document.querySelector('[data-block-id="mention-group"] textarea')!, '/nhom');
  await click(document.querySelector('button[data-slash-command-title="Nhắc đến 1 nhóm"]'));
  await click(button('Tạo nhóm mới', document.querySelector('[aria-label="Chọn nhóm"]')!));
  dialog = document.querySelector('[aria-label="Mời và phân quyền nhóm"]')!;
  await fill(dialog.querySelector('[aria-label="Tên nhóm"]')!, 'Nhóm sản phẩm');
  await click(dialog.querySelector('[aria-label="Danh bạ"]'));
  const groupDirectory = document.querySelector('[data-employee-picker-popover="directory"]')!;
  await fill(groupDirectory.querySelector<HTMLInputElement>('[aria-label="Tìm kiếm theo tên/SĐT/email"]')!, 'hoang nam');
  await click(groupDirectory.querySelector('[role="option"]'));
  const newMember = dialog.querySelector('[data-invite-email="nam.le@congty.vn"]')!;
  assert(newMember);
  assert.equal(newMember.querySelector('select')?.value, 'edit');
  assert.equal(dialog.querySelector('[aria-label="Nhân viên đã chọn"]'), null);
  assert.equal(button('Thêm', dialog), undefined);
  await click(groupDirectory.querySelector('[aria-label="Đóng danh sách nhân viên"]'));
  await click(button('Gửi lời mời (1)', dialog));
  await mount('/library/private');
  const saved = getStoredDocuments().find(doc => doc.id === 'mentions-test')!;
  assert.deepEqual(saved.blocks[0].properties?.mention?.permissions, {
    'ha.tran@congty.vn': 'comment', 'cuong.viet@congty.vn': 'view',
  });
  assert.equal(saved.blocks[0].properties?.mention?.scope, 'page');
  assert.equal(saved.blocks[0].content, '@Trần Thị Thu Hà, Việt Cường xem giúp mình nhé');
  assert.equal(saved.blocks[1].content.trim(), '@Nhóm sản phẩm');
  const mentionRange = saved.blocks[1].properties?.inlineGroupMentions?.[0];
  const groupId = mentionRange && 'groupId' in mentionRange ? mentionRange.groupId : undefined;
  const { getEmployeeGroups, getShareSettings } = await import('@/features/sharing/utils/documentSharing');
  assert.equal(getEmployeeGroups().find(group => group.id === groupId)?.name, 'Nhóm sản phẩm');
  assert.equal(getShareSettings(saved).groups[0].permission, 'edit');
  await mount('/documents/mentions-test');
  assert.equal(document.querySelector<HTMLTextAreaElement>('[data-block-id="mention-person"] textarea')?.value, 'xem giúp mình nhé');
  await click(Array.from(document.querySelectorAll('[data-block-id="mention-person"] button')).find(item => item.textContent?.includes('@Việt Cường')));
  dialog = document.querySelector('[aria-label="Mời và phân quyền"]')!;
  assert.equal(dialog.querySelector<HTMLSelectElement>('[aria-label="Quyền của Việt Cường"]')?.value, 'view');
  await role('Việt Cường', 'edit');
  await click(button('Hủy', dialog));
  await fill(document.querySelector('[data-block-id="mention-reuse"] textarea')!, '@cuong.viet');
  await click(document.querySelector('button[data-slash-command-title="Việt Cường"]'));
  const reusedContinuation = document.querySelector<HTMLTextAreaElement>('[data-block-id="mention-reuse"] textarea')!;
  assert.equal(document.activeElement, reusedContinuation);
  await mount('/library/private');
  const reused = getStoredDocuments().find(doc => doc.id === 'mentions-test')!.blocks[2];
  assert.equal(reused.content, '@Việt Cường');
  assert.equal(reused.properties?.mention?.permission, 'edit');
  assert.equal(reused.properties?.mention?.permissions?.['cuong.viet@congty.vn'], 'edit');
  assert.equal(getStoredDocuments().find(doc => doc.id === 'mentions-test')?.blocks[0].properties?.mention?.permissions?.['cuong.viet@congty.vn'], 'view');
});

test('group mentions insert immediately from the at menu and the group picker', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  const docId = 'inline-group';
  saveStoredDocuments([{ ...base, id: docId, blocks: [
    { id: 'group-paragraph', type: 'paragraph', content: 'Đề nghị phối hợp.' },
    { id: 'group-list', type: 'bullet', content: 'Theo dõi' },
    { id: 'group-rollout-note', type: 'paragraph', content: '' },
  ] }]);
  await mount(`/documents/${docId}`);
  const textarea = (id: string) => document.querySelector<HTMLTextAreaElement>(`[data-block-id="${id}"] textarea`)!;
  const fill = async (input: HTMLInputElement | HTMLTextAreaElement, value: string, offset = value.length) => {
    await act(async () => {
      const prototype = input instanceof window.HTMLTextAreaElement ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(input, value);
      input.setSelectionRange(offset, offset);
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  };
  const chooseGroup = async () => {
    await click(document.querySelector('[data-slash-command-title="Tìm 1 nhóm"]'));
    const picker = document.querySelector('[aria-label="Chọn nhóm"]')!;
    const search = picker.querySelector<HTMLInputElement>('[aria-label="Tìm nhóm"]')!;
    assert.equal(document.activeElement, search);
    await fill(search, 'du an');
    assert(!button('Nhóm triển khai', picker));
    await click(button('Nhóm dự án', picker));
  };
  await fill(textarea('group-paragraph'), 'Đề nghị @ phối hợp.', 'Đề nghị @'.length);
  await click(document.querySelector('[data-slash-command-title="Nhóm dự án"]'));
  assert.equal(textarea('group-paragraph').value, 'Đề nghị @Nhóm dự án phối hợp.');
  assert.equal(textarea('group-paragraph').selectionStart, 'Đề nghị @Nhóm dự án'.length);
  assert.equal(document.querySelector('[aria-label="Mời và phân quyền nhóm"]'), null);
  assert.equal(document.querySelector('[aria-label="Quyền truy cập (1)"]'), null);
  await click(document.querySelector('[data-group-mention="group-project"]'));
  const invite = document.querySelector('[aria-label="Mời và phân quyền nhóm"]')!;
  assert(!invite.textContent?.includes('Mô phỏng'));
  assert.equal(invite.querySelector<HTMLInputElement>('[aria-label="Tên nhóm"]')?.value, 'Nhóm dự án');
  const groupRole = invite.querySelector<HTMLSelectElement>('[aria-label="Quyền truy cập của nhóm"]')!;
  assert.equal(groupRole.value, 'edit');
  assert.deepEqual(Array.from(groupRole.options, option => option.textContent), ['Người xem', 'Người bình luận', 'Người chỉnh sửa']);
  assert.equal(invite.querySelectorAll('[data-invite-email]').length, 2);
  await click(button('Gửi lời mời (2)', invite));
  assert.equal(textarea('group-paragraph').value, 'Đề nghị @Nhóm dự án phối hợp.');
  assert(document.querySelector('[data-group-mention="group-project"]'));
  assert(document.body.textContent?.includes('Đã cấp quyền chỉnh sửa cho nhóm'));
  const headerActions = document.querySelector('[data-doc-header-actions]')!;
  assert.equal(headerActions.querySelector('[aria-label^="Quyền truy cập ("]'), null);
  assert(headerActions.querySelector('[data-document-role="owner"]'));
  await click(button('Chia sẻ', headerActions));
  const share = document.querySelector('[aria-label="Chia sẻ tài liệu"]')!;
  assert.equal(share.querySelector('[aria-label="Quyền của nhóm Nhóm dự án"]')?.getAttribute('data-value'), 'editor');
  await click(button('Xong', share));
  await fill(textarea('group-list'), 'Theo dõi @');
  await chooseGroup();
  assert.equal(document.querySelector('[aria-label="Mời và phân quyền nhóm"]'), null);
  assert.equal(textarea('group-list').value, 'Theo dõi @Nhóm dự án ');
  await fill(textarea('group-rollout-note'), '/');
  const inline = document.querySelector('[role="group"][aria-label="Nội tuyến"]')!;
  const options = (label: string) => Array.from(inline.querySelectorAll(`[role="group"][aria-label="${label}"] [role="option"]`),
    item => item.getAttribute('aria-label'));
  assert.deepEqual(options('Nhắc đến 1 người'), ['Nhắc đến 1 người', 'Việt Cường', 'Minh Anh', 'Hoàng Nam', 'Tìm 1 người']);
  assert.deepEqual(options('Nhắc đến 1 nhóm'), ['Nhắc đến 1 nhóm', 'Nhóm dự án', 'Nhóm triển khai', 'Tìm 1 nhóm']);
  await click(inline.querySelector('[aria-label="Nhóm triển khai"]'));
  assert.equal(textarea('group-rollout-note').value, '@Nhóm triển khai ');
  assert.equal(document.querySelector('[aria-label="Mời và phân quyền nhóm"]'), null);
  await mount(`/documents/${docId}`);
  assert.equal(document.querySelectorAll('[data-group-mention="group-project"]').length, 2);
});

test('group picker previews members inline and scrolls through larger groups without selecting them', async () => {
  const { TEAM_MEMBERS } = await import('@/mocks/mockData');
  const { saveEmployeeGroup } = await import('@/features/sharing/utils/documentSharing');
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const employees = TEAM_MEMBERS.slice(0, 7);
  saveEmployeeGroup({ id: 'large-group', name: 'Nhóm đông', emails: employees.map(person => person.email) });
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'group-picker-test', blocks: [{ id: 'group-picker-line', type: 'paragraph', content: '' }] }]);
  await mount('/documents/group-picker-test');
  const textarea = () => document.querySelector<HTMLTextAreaElement>('[data-block-id="group-picker-line"] textarea')!;
  const input = textarea();
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(input, '@');
    input.setSelectionRange(1, 1);
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  await click(document.querySelector('[data-slash-command-title="Tìm 1 nhóm"]'));
  const picker = document.querySelector('[role="dialog"][aria-label="Chọn nhóm"]')!;
  const largeGroup = button('Nhóm đông', picker)!;
  const toggle = picker.querySelector('[aria-label="Mở rộng thành viên Nhóm đông"]')!;
  const list = () => picker.querySelector('ul[aria-label="Thành viên Nhóm đông"]');
  assert.equal(document.getElementById(largeGroup.getAttribute('aria-describedby')!)?.textContent, '7 thành viên');
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(list(), null);
  await click(toggle);
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  assert.equal(input.value, '@');
  assert.equal(document.querySelectorAll('[role="dialog"]').length, 1);
  const memberDetails = () => Array.from(list()!.querySelectorAll('li'), row => Array.from(row.querySelectorAll('p'), item => item.textContent));
  assert.deepEqual(memberDetails(), employees.slice(0, 5).map(({ name, email }) => [name, email]));
  assert.equal(list()?.querySelector('[aria-hidden="true"]')?.textContent, 'VC');
  await click(button('Xem tất cả', picker));
  assert.deepEqual(memberDetails(), employees.map(({ name, email }) => [name, email]));
  assert(list()?.classList.contains('overflow-y-auto'));
  assert.equal(document.activeElement, list());
  await click(toggle);
  assert.equal(list(), null);
  await click(toggle);
  assert.equal(memberDetails().length, 5);
  await click(button('Nhóm triển khai', picker));
  assert.equal(textarea().value, '@Nhóm triển khai ');
  assert.equal(picker.isConnected, false);
});

test('space panels highlight document drops to root and display moved notes outside folders', async () => {
  const { setActiveDrag, clearActiveDrag } = await import('@/utils/dnd');
  const drag = (type: string, target: Element, relatedTarget?: Element) => {
    const event = new window.Event(type, { bubbles: true, cancelable: true });
    Object.assign(event, { dataTransfer: { getData: () => '', dropEffect: 'none' }, relatedTarget });
    target.dispatchEvent(event);
  };
  try {
    for (const space of ['personal', 'company'] as const) {
      await mount(space === 'personal' ? '/library/private' : '/library/company');
      const doc = getStoredDocuments().find(item => !item.isTrash && item.folderId)!;
      const panel = document.querySelector(`[data-space-panel="${space}"]`)!;
      assert.equal(panel.querySelector('[data-unclassified-space]'), null);
      await act(async () => {
        setActiveDrag({ type: 'document', id: doc.id });
        drag('dragover', panel.firstElementChild!);
      });
      assert(panel.firstElementChild!.className.includes('ring-1'));
      await act(async () => drag('dragleave', panel.firstElementChild!, panel.querySelector('button')!));
      assert(panel.firstElementChild!.className.includes('ring-1'), 'Moving between children must keep the highlight');
      await act(async () => drag('dragleave', panel.firstElementChild!));
      assert(!panel.firstElementChild!.className.includes('ring-1'));
      await act(async () => drag('dragover', panel));
      await act(async () => drag('drop', panel));
      const moved = getStoredDocuments().find(item => item.id === doc.id)!;
      assert.equal(moved.folderId, null);
      assert.equal(moved.space, space);
      assert(panel.querySelector(`[data-sidebar-document="${doc.id}"]`));
    }
  } finally { await act(async () => clearActiveDrag()); }
});

test('note rename uses the folder-style dialog and only saves on confirmation', async () => {
  await mount('/library/private');
  const doc = getStoredDocuments().find(item => !item.isTrash && item.space === 'personal')!;
  if (doc.folderId) {
    const expandBtn = document.querySelector(`aside button[aria-label^="Mở thư mục "]`);
    if (expandBtn) await click(expandBtn);
  }
  const openRename = async () => {
    const trigger = Array.from(document.querySelectorAll('aside button')).find(item => item.getAttribute('aria-label') === `Tùy chọn ${doc.title}` && item.closest('[data-sidebar-document]')?.getAttribute('data-sidebar-document') === doc.id);
    await click(trigger);
    await click(Array.from(document.querySelectorAll('aside button')).find(item => Array.from(item.querySelectorAll('span')).some(span => span.textContent === 'Đổi tên')));
    return document.querySelector('[role="dialog"][aria-label="Đặt lại tên ghi chú"]')!;
  };
  let dialog = await openRename();
  assert(dialog);
  let input = dialog.querySelector('input')!;
  assert.equal(input.value, doc.title);
  assert.equal(document.activeElement, input);
  const fill = async (value: string) => {
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  };
  await fill('Tên chưa lưu');
  await click(button('Huỷ', dialog));
  assert.equal(getStoredDocuments().find(item => item.id === doc.id)?.title, doc.title);
  dialog = await openRename(); input = dialog.querySelector('input')!;
  await fill('   ');
  assert.equal(button('Lưu', dialog)?.disabled, true);
  await fill('  Ghi chú đã đổi tên  ');
  await click(button('Lưu', dialog));
  assert.equal(getStoredDocuments().find(item => item.id === doc.id)?.title, 'Ghi chú đã đổi tên');
  assert.equal(document.querySelector('[aria-label="Đặt lại tên ghi chú"]'), null);
  await mount('/library/private');
  const main = document.querySelector('main')!;
  await click(main.querySelector('table button[aria-expanded="false"]'));
  await click(main.querySelector('table button[title="Tùy chọn khác"]'));
  await click(Array.from(main.querySelectorAll('[aria-label="Thao tác tài liệu"] button')).find(item => Array.from(item.querySelectorAll('span')).some(span => span.textContent === 'Đổi tên')));
  dialog = document.querySelector('[aria-label="Đặt lại tên ghi chú"]')!;
  assert(dialog);
  await act(async () => { dialog.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
  assert.equal(document.querySelector('[aria-label="Đặt lại tên ghi chú"]'), null);
  await mount(`/documents/${doc.id}`);
  const editor = document.querySelector('main')!;
  await click(editor.querySelector('button[title="Tùy chọn khác"]'));
  await click(Array.from(editor.querySelectorAll('[aria-label="Thao tác tài liệu"] button')).find(item => Array.from(item.querySelectorAll('span')).some(span => span.textContent === 'Đổi tên')));
  dialog = document.querySelector('[aria-label="Đặt lại tên ghi chú"]')!;
  assert(dialog);
  input = dialog.querySelector('input')!;
  await fill('Đổi tên từ trình soạn thảo');
  await act(async () => { input.closest('form')!.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })); });
  await mount('/library/private'); // Unmount flushes the editor's pending save.
  assert.equal(getStoredDocuments().find(item => item.id === doc.id)?.title, 'Đổi tên từ trình soạn thảo');
});

test('share menu copies the current document URL and reports clipboard failures honestly', async () => {
  await mount('/library/private');
  const doc = getStoredDocuments().find(item => !item.isTrash && item.space === 'personal')!;
  let copied = '';
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
    writeText: async (value: string) => { copied = value; },
  } });
  const aside = document.querySelector('aside')!;
  if (doc.folderId) {
    const expandBtn = aside.querySelector('button[aria-label^="Mở thư mục "]');
    if (expandBtn) await click(expandBtn);
  }
  const trigger = Array.from(aside.querySelectorAll('button')).find(item => item.getAttribute('aria-label') === `Tùy chọn ${doc.title}` && item.closest('[data-sidebar-document]')?.getAttribute('data-sidebar-document') === doc.id)!;
  await click(trigger);
  await click(button('Chia sẻ', aside));
  let dialog = document.querySelector('[role="dialog"][aria-label="Chia sẻ tài liệu"]')!;
  assert(dialog);
  const expected = `http://localhost:3000/documents/${encodeURIComponent(doc.id)}`;
  assert(dialog.textContent?.includes('Thêm người'));
  assert(dialog.textContent?.includes('Quyền truy cập chung'));
  const copyLink = button('Sao chép liên kết', dialog);
  await click(copyLink);
  assert.equal(copied, expected);
  assert.equal(button('Sao chép liên kết', dialog), copyLink);
  assert.equal(dialog.querySelector('footer [role="status"]')?.textContent, 'Đã sao chép đường liên kết');
  await click(dialog.querySelector('button[aria-label="Đóng chia sẻ"]'));
  await mount('/library/private');
  const main = document.querySelector('main')!;
  await click(main.querySelector('table button[aria-expanded="false"]'));
  await click(main.querySelector('table button[title="Tùy chọn khác"]'));
  await click(button('Chia sẻ', main));
  dialog = document.querySelector('[aria-label="Chia sẻ tài liệu"]')!;
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
    writeText: async () => { throw new Error('Permission denied'); },
  } });
  await click(button('Sao chép liên kết', dialog));
  assert(dialog.textContent?.includes('Nhấn Ctrl+C'));
  assert.equal(dialog.querySelector('footer [role="status"]')?.textContent, '');
  const input = dialog.querySelector<HTMLInputElement>('[aria-label="Liên kết tài liệu"]')!;
  assert.equal(input.selectionEnd, input.value.length);
  await act(async () => { dialog.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
  assert.equal(document.querySelector('[aria-label="Chia sẻ tài liệu"]'), null);
  await mount(new URL(copied).pathname);
  assert.equal(document.querySelector<HTMLTextAreaElement>('main textarea[placeholder="Tiêu đề trang..."]')?.value, doc.title);
  Reflect.deleteProperty(navigator, 'clipboard');
});

test('trash uses library layout and keeps restore, delete confirmation and empty-trash actions', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments()[0];
  saveStoredDocuments([
    { ...base, id: 'trash-personal', title: 'TRASH PERSONAL', space: 'personal', folderId: 'fld_work', isTrash: true, deletedAt: '2026-11-10T01:00:00Z' },
    { ...base, id: 'trash-company', title: 'TRASH COMPANY', space: 'company', folderId: null, isTrash: true, deletedAt: '2026-11-10T02:00:00Z' },
    { ...base, id: 'live-note', title: 'LIVE NOTE', isTrash: false },
  ]);
  await mount('/trash');
  let main = document.querySelector('main')!;
  assert.equal(heading(), 'Thùng rác');
  assert(main.querySelector('input[placeholder="Tìm trong thùng rác..."]'));
  assert(main.querySelector('table'));
  await click(button('Mở tất cả', main));
  assert(main.textContent?.includes('TRASH PERSONAL') && main.textContent?.includes('TRASH COMPANY'));
  assert(!main.textContent?.includes('LIVE NOTE'));
  assert(!button('Ghi chú mới', main));
  await click(button('Công ty', main));
  assert.equal(window.location.pathname, '/trash');
  assert(!main.textContent?.includes('TRASH PERSONAL'));
  await click(button('Tất cả', main));
  await click(main.querySelector('button[aria-label="Dạng lưới"]'));
  await click(main.querySelector('button[aria-label="Xóa vĩnh viễn TRASH COMPANY"]'));
  assert(getStoredDocuments().some(doc => doc.id === 'trash-company'));
  await click(button('Hủy bỏ', main));
  assert(getStoredDocuments().some(doc => doc.id === 'trash-company'));
  await click(main.querySelector('button[aria-label="Xóa vĩnh viễn TRASH COMPANY"]'));
  await click(button('Xác nhận xóa', main));
  assert(!getStoredDocuments().some(doc => doc.id === 'trash-company'));
  await click(main.querySelector('button[aria-label="Dạng danh sách"]'));
  await click(main.querySelector('button[aria-label="Khôi phục TRASH PERSONAL"]'));
  assert.equal(getStoredDocuments().find(doc => doc.id === 'trash-personal')?.isTrash, false);
  assert(main.textContent?.includes('Thùng rác đang trống'));
  assert(!main.textContent?.includes('TRASH PERSONAL'));

  saveStoredDocuments([{ ...base, id: 'trash-again', title: 'TRASH AGAIN', isTrash: true }]);
  await mount('/trash');
  main = document.querySelector('main')!;
  await click(button('Dọn sạch thùng rác', main));
  assert(getStoredDocuments().some(doc => doc.id === 'trash-again'));
  await click(button('Xác nhận dọn sạch', main));
  assert.equal(getStoredDocuments().length, 0);
});

async function goHistory(direction: 'back' | 'forward') {
  await act(async () => {
    const changed = new Promise<void>(resolve => window.addEventListener('popstate', () => resolve(), { once: true }));
    window.history[direction]();
    await changed;
  });
}

test('real sidebar and library clicks update both URL and the rendered page', async () => {
  await mount('/library/private');
  assert.equal(heading(), 'Thư viện');
  await click(button('Mẫu ghi chú', document.querySelector('aside')!));
  assert.equal(window.location.pathname, '/templates'); assert.equal(heading(), 'Mẫu ghi chú');
  await click(document.getElementById('space-tab-company'));
  assert.equal(window.location.pathname, '/company'); assert.equal(heading(), 'Tài liệu công ty');
  assert.equal(document.getElementById('space-tab-company')?.getAttribute('aria-selected'), 'true');
  await click(button('GHI CHÉP CỦA TÔI'));
  assert.equal(window.location.pathname, '/private'); assert.equal(heading(), 'Ghi chép của tôi');
  await click(button('Thư viện', document.querySelector('aside')!));
  assert.equal(window.location.pathname, '/library/all');
  assert.equal(heading(), 'Thư viện');
  assert(document.querySelector('main')?.textContent?.includes('Tính năng đang phát triển'));
});

test('Back and Forward render the page stored in browser history', async () => {
  await mount('/library/private');
  await click(button('Mẫu ghi chú'));
  await click(document.getElementById('space-tab-company'));
  await goHistory('back'); assert.equal(window.location.pathname, '/templates'); assert.equal(heading(), 'Mẫu ghi chú');
  await goHistory('back'); assert.equal(window.location.pathname, '/library/private'); assert.equal(heading(), 'Thư viện');
  await goHistory('forward'); assert.equal(window.location.pathname, '/templates'); assert.equal(heading(), 'Mẫu ghi chú');
});

test('Ctrl Alt N and Ctrl Alt F create in the current folder or document parent', async () => {
  const { getStoredFolders } = await import('@/services/storage/storage');
  const key = async (folder = false) => {
    const event = new window.KeyboardEvent('keydown', { key: folder ? 'f' : 'n', code: folder ? 'KeyF' : 'KeyN', ctrlKey: true, altKey: true, bubbles: true, cancelable: true });
    await act(async () => window.dispatchEvent(event));
    assert(event.defaultPrevented);
  };
  for (const folderId of ['fld_work', 'fld_projects']) {
    await mount(`/folders/${folderId}`);
    const folder = getStoredFolders().find(item => item.id === folderId)!;
    const beforeFolders = new Set(getStoredFolders().map(item => item.id));
    await key(true);
    const createdFolder = getStoredFolders().find(item => !beforeFolders.has(item.id))!;
    assert.equal(createdFolder.parentId, folderId);
    assert.equal(createdFolder.space, folder.space);
    const beforeDocs = new Set(getStoredDocuments().map(item => item.id));
    await key();
    const createdDoc = getStoredDocuments().find(item => !beforeDocs.has(item.id))!;
    assert.equal(createdDoc.folderId, folderId);
    assert.equal(createdDoc.space, folder.space);
    assert.equal(window.location.pathname, `/documents/${createdDoc.id}`);
    const nextFolders = new Set(getStoredFolders().map(item => item.id));
    await key(true);
    const siblingFolder = getStoredFolders().find(item => !nextFolders.has(item.id))!;
    assert.equal(siblingFolder.parentId, folderId);
    assert.equal(siblingFolder.space, folder.space);
  }
  await mount('/company');
  const before = new Set(getStoredDocuments().map(item => item.id));
  await act(async () => window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'n', ctrlKey: true, bubbles: true, cancelable: true })));
  assert.equal(getStoredDocuments().length, before.size, 'Reserved Chrome shortcut does not create an extra document');
  await key();
  const rootDoc = getStoredDocuments().find(item => !before.has(item.id))!;
  assert.equal(rootDoc.space, 'company');
  assert.equal(rootDoc.folderId, null);
});

test('sidebar utilities duplicate documents and folder subtrees at the same level', async () => {
  const { getStoredFolders, saveStoredFolders, saveStoredDocuments } = await import('@/services/storage/storage');
  const sourceFolder = getStoredFolders().find(folder => folder.id === 'fld_work')!;
  const child = { ...sourceFolder, id: 'duplicate-child', parentId: sourceFolder.id, name: 'Thư mục con' };
  saveStoredFolders([...getStoredFolders(), child]);
  const base = getStoredDocuments().find(doc => doc.space === 'personal' && !doc.isTrash)!;
  const sourceDoc = { ...base, id: 'duplicate-doc', title: 'Ghi chú cần sao chép', folderId: sourceFolder.id };
  const childDoc = { ...base, id: 'duplicate-child-doc', title: 'Nội dung con', folderId: child.id };
  saveStoredDocuments([sourceDoc, childDoc]);
  for (const variant of ['1', '2']) {
    memoryStorage.setItem('misa_sidebar_variant', variant);
    await mount('/private');
    await click(document.querySelector('aside button[aria-label="Tùy chọn thư mục Công việc"]'));
    const menu = document.querySelector('[role="menu"]')!;
    assert(menu.textContent?.includes('Tiện ích'));
    await click(button('Nhân bản', menu));
    const copy = getStoredFolders().filter(folder => folder.name.startsWith('Bản sao của Công việc')).at(-1)!;
    assert(copy && copy.id !== sourceFolder.id);
    assert.equal(copy.parentId || null, sourceFolder.parentId || null);
    assert.equal(copy.space, sourceFolder.space);
    const copiedChild = getStoredFolders().find(folder => folder.parentId === copy.id && folder.name === child.name)!;
    assert(copiedChild && copiedChild.id !== child.id);
    const docs = getStoredDocuments();
    const copiedDoc = docs.find(doc => doc.folderId === copy.id && doc.title === sourceDoc.title)!;
    assert(copiedDoc && copiedDoc.id !== sourceDoc.id);
    assert.notEqual(copiedDoc.blocks[0].id, sourceDoc.blocks[0].id);
    assert(docs.some(doc => doc.folderId === copiedChild.id && doc.title === childDoc.title));
    await mount('/folders/fld_work');
    await click(document.querySelector('aside [data-sidebar-document="duplicate-doc"] button[title="Tùy chọn tài liệu"]'));
    const docMenu = document.querySelector('[aria-label="Thao tác tài liệu"]')!;
    assert(docMenu.textContent?.includes('Tiện ích'));
    await click(button('Nhân bản', docMenu));
    const noteCopy = getStoredDocuments().filter(doc => doc.title === 'Bản sao của Ghi chú cần sao chép' && doc.folderId === sourceDoc.folderId).at(0)!;
    assert(noteCopy && noteCopy.id !== sourceDoc.id);
    assert.equal(noteCopy.folderId, sourceDoc.folderId);
    assert.equal(noteCopy.space, sourceDoc.space);
    assert.notEqual(noteCopy.blocks[0].id, sourceDoc.blocks[0].id);
  }
});

test('library document types use workspace labels and filter by workspace', async () => {
  await mount('/library/recents');
  const main = document.querySelector('main')!;
  await click(main.querySelector('button[aria-label="Dạng danh sách"]'));
  await click(button('Loại tài liệu', main));
  assert(button('Ghi chép của tôi', main)?.querySelector('.lucide-lock-keyhole'));
  assert(button('Tài liệu công ty', main)?.querySelector('.lucide-building-2'));
  await click(button('Ghi chép của tôi', main));
  const rows = () => Array.from(main.querySelectorAll('tbody tr'));
  assert(rows().length > 0);
  assert(rows().every(row => row.querySelectorAll('td')[2]?.textContent === 'Ghi chép của tôi'));
  await click(button('Ghi chép của tôi', main));
  await click(button('Tài liệu công ty', main));
  assert(rows().length > 0);
  assert(rows().every(row => row.querySelectorAll('td')[2]?.textContent === 'Tài liệu công ty'));
  assert(rows().every(row => row.querySelectorAll('td')[2]?.querySelectorAll('svg').length === 1), 'Each document type has one icon');
});

test('shared and recents library tabs disable tree mode and allow list and grid', async () => {
  for (const path of ['/library/shared', '/library/recents']) {
    await mount(path);
    const main = document.querySelector('main')!;
    const tree = main.querySelector<HTMLButtonElement>('button[aria-label="Dạng cây thư mục"]')!;
    assert(tree.disabled);
    assert(main.querySelector('table'));
    await click(main.querySelector('button[title="Dạng lưới"]'));
    assert(!main.querySelector('table'));
    await click(main.querySelector('button[title="Dạng danh sách"]'));
    assert(main.querySelector('table'));
  }
});

test('all library navigation tabs, sidebar lists and folder names have working routes', async () => {
  await mount('/library/all');
  assert.equal(heading(), 'Thư viện');
  assert(document.querySelector('main')?.textContent?.includes('Tính năng đang phát triển'));
  for (const [label, path] of [['Của tôi', '/library/private'], ['Công ty', '/library/company'], ['Được chia sẻ', '/library/shared'], ['Gần đây', '/library/recents'], ['Mẫu', '/templates']] as const) {
    await mount('/library/private');
    await click(button(label, document.querySelector('main')!));
    assert.equal(window.location.pathname, path);
    if (path !== '/templates') {
      assert.equal(heading(), 'Thư viện');
      assert(document.querySelector('main')?.textContent?.includes('Tất cả ghi chú và tài liệu bạn có quyền truy cập.'));
    }
  }
  await mount('/library/private');
  await click(button('Công việc', document.querySelector('aside')!));
  assert.equal(window.location.pathname, '/folders/fld_work'); assert.equal(heading(), 'Công việc');
  await click(document.getElementById('space-tab-company'));
  await click(button('TÀI LIỆU CÔNG TY'));
  assert.equal(window.location.pathname, '/company');
  assert(!document.querySelector('aside')!.textContent?.includes('Gần đây'));
  await click(Array.from(document.querySelectorAll('aside span')).find(element => element.textContent === 'Yêu thích'));
  assert.equal(window.location.pathname, '/favorites'); assert.equal(heading(), 'Yêu thích');
  await click(document.querySelector('aside button[aria-label="Thùng rác"]'));
  assert.equal(window.location.pathname, '/trash');
});

test('all library template actions create, persist and open distinct document URLs', async () => {
  const { TEMPLATES } = await import('@/mocks/mockData');
  const { MIND_MAP_TEMPLATES } = await import('@/mocks/mindMapTemplates');
  const templates = [...TEMPLATES, ...MIND_MAP_TEMPLATES];
  await mount('/templates');
  const initialCount = getStoredDocuments().length;
  const documentIds = new Set<string>();
  for (const template of templates) {
    await click(button('Mẫu ghi chú', document.querySelector('aside')!));
    assert.equal(window.location.pathname, '/templates', template.title);
    const useTemplate = Array.from(document.querySelectorAll('main article button'))
      .find(item => item.getAttribute('aria-label') === `Sử dụng mẫu ${template.title}`);
    assert(useTemplate, `Thiếu nút sử dụng mẫu ${template.title}`);
    await click(useTemplate);
    assert.match(window.location.pathname, /^\/documents\//);
    const id = decodeURIComponent(window.location.pathname.split('/').pop()!);
    documentIds.add(id);
    const saved = getStoredDocuments().find(doc => doc.id === id)!;
    assert.equal(saved.space, 'personal');
    assert.equal(saved.blocks.length, template.createBlocks().length);
    if (saved.blocks[0]?.type === 'mind_map') {
      assert(document.querySelector('.mind-map-canvas--page'));
      assert(document.querySelector('main')?.textContent?.includes(saved.title));
    } else {
      assert.equal(document.querySelector<HTMLTextAreaElement>('textarea[placeholder="Tiêu đề trang..."]')?.value, saved.title);
    }
  }
  assert.equal(documentIds.size, templates.length);
  assert.equal(getStoredDocuments().length, initialCount + templates.length);
  const documentPath = window.location.pathname;
  await mount(documentPath); // Fresh application mount at a copied document URL.
  assert.equal(window.location.pathname, documentPath);
  assert(document.querySelector('.mind-map-canvas--page'));
});

test('mind map, Excel, and library templates use the same card design and legacy template routes are removed', async () => {
  for (const removedPath of ['/private/mind-maps', '/company/mind-maps', '/private/excel-templates', '/company/excel-templates']) {
    await mount(removedPath);
    assert.equal(heading(), 'Không tìm thấy trang');
  }

  await mount('/templates');
  const cards = Array.from(document.querySelectorAll('main article'));
  assert(cards.length >= 3);
  const firstPreview = cards[0].querySelector('.template-gallery-preview');
  assert(firstPreview);
  const signature = (card: Element) => [card.className, card.querySelector('.template-gallery-preview')?.className, card.querySelector('h2')?.className, card.querySelector('button[aria-label^="Sử dụng mẫu "]')?.className];
  for (const card of cards) {
    assert.deepEqual(signature(card), signature(cards[0]));
  }
  for (const title of ['Sơ đồ khối', 'Kế hoạch dự án (Excel)']) {
    const previewButton = document.querySelector(`button[aria-label="Xem trước ${title}"]`)!;
    const card = previewButton.closest('article')!;
    await click(previewButton);
    assert.equal(previewButton.getAttribute('aria-pressed'), 'true');
    const selectedCard = document.querySelectorAll('main article[data-selected]');
    assert.deepEqual(Array.from(selectedCard), [card]);
    assert(selectedCard[0].querySelector('button[aria-label^="Sử dụng mẫu "]'));
    const previewDialog = document.querySelector(`[role="dialog"][aria-label="Xem trước ${title}"]`);
    assert(previewDialog);
    await click(previewDialog.querySelector('button[aria-label="Đóng xem trước"]'));
  }
});

test('Excel quick action creates an empty workbook directly in the editor and library Excel templates remain editable', async () => {
  await mount('/folders/fld_work');
  await click(document.querySelector('aside button[title="Thao tác nhanh khác"]'));
  await click(button('Tạo mẫu Excel', document.querySelector('#quick-action-dialog')!));
  const path = window.location.pathname;
  assert.match(path, /^\/documents\//);
  const docId = path.split('/').pop()!;
  const created = getStoredDocuments().find(doc => doc.id === docId)!;
  assert.equal(created.folderId, 'fld_work');
  const blankSheet = created.blocks[0]?.properties?.spreadsheet!;
  assert(blankSheet);
  assert(blankSheet.headers.every(cell => cell === ''));
  assert(blankSheet.rows.every(row => row.every(cell => cell === '')));
  assert(document.querySelector('[aria-label="Trình chỉnh sửa bảng tính Excel"]'));
  const setInput = (input: HTMLInputElement, text: string) => act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(input, text);
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  const waitForSheetActions = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 110)); });
  const selectSheetAxis = async (label: string) => {
    const anchor = document.querySelector(`[aria-label="Chọn ${label}"]`)!;
    const axis = label.startsWith('hàng ') ? 'row' : 'column';
    const expectedCells = axis === 'row' ? anchor.closest('tr')!.children.length
      : anchor.closest('table')!.querySelectorAll('tr').length;
    await click(anchor);
    assert.equal(document.querySelectorAll(`[data-sheet-highlight="${axis}"]`).length, expectedCells);
    assert.equal(document.querySelector('[aria-label="Thao tác hàng"], [aria-label="Thao tác cột"]'), null);
    await waitForSheetActions();
    assert(document.querySelector(`[aria-label="Thao tác ${axis === 'row' ? 'hàng' : 'cột'}"]`));
  };
  await setInput(document.querySelector<HTMLInputElement>('[aria-label="Ô D2"]')!, '2100000');
  await selectSheetAxis('hàng 9');
  await click(button('Thêm hàng bên dưới'));
  assert.equal(document.querySelector('[data-sheet-highlight]'), null);
  await mount(path);
  const spreadsheet = getStoredDocuments().find(doc => doc.id === docId)!.blocks[0].properties?.spreadsheet;
  assert.equal(spreadsheet?.rows[0][3], '2100000');
  assert.equal(spreadsheet?.rows.length, 9);

  const originalClick = window.HTMLAnchorElement.prototype.click;
  const originalCreateUrl = URL.createObjectURL;
  let downloaded: { filename: string; blob?: Blob } = { filename: '' };
  try {
    URL.createObjectURL = blob => { downloaded.blob = blob as Blob; return 'blob:workbook'; };
    window.HTMLAnchorElement.prototype.click = function () { downloaded.filename = this.download; };
    await click(document.querySelector('[aria-label="Tải xuống Excel"]'));
    assert.equal(downloaded.filename, 'Bảng tính mới.xlsx');
    const bytes = await downloaded.blob!.arrayBuffer();
    assert.equal(new DataView(bytes).getUint32(0, true), 0x04034b50);
    assert.match(new TextDecoder().decode(bytes), /<c r="D2"><v>2100000<\/v><\/c>/);
  } finally {
    window.HTMLAnchorElement.prototype.click = originalClick;
    URL.createObjectURL = originalCreateUrl;
  }

  await mount('/templates');
  const topic = document.querySelector<HTMLSelectElement>('select[aria-label="Chủ đề mẫu"]')!;
  await act(async () => { topic.value = 'Excel'; topic.dispatchEvent(new window.Event('change', { bubbles: true })); });
  assert.equal(document.querySelectorAll('main article').length, 1);
  await click(document.querySelector('[aria-label="Sử dụng mẫu Kế hoạch dự án (Excel)"]'));
  assert(document.querySelector('[aria-label="Trình chỉnh sửa bảng tính Excel"]'));
  assert.equal(document.querySelector<HTMLSelectElement>('[aria-label="Ô F2"]')?.value, 'Hoàn thành');

  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const baseDoc = getStoredDocuments().find(doc => !doc.isTrash)!;
  const statuses = ['Chưa bắt đầu', 'Đang thực hiện', 'Hoàn thành'];
  saveStoredDocuments([
    ...getStoredDocuments(),
    {
      ...baseDoc,
      id: 'excel-work-plan-test',
      title: 'Kế hoạch công việc.xlsx',
      space: 'personal',
      folderId: null,
      type: 'plan',
      blocks: [{
        id: 'excel-work-plan-block',
        type: 'spreadsheet',
        content: '',
        properties: {
          spreadsheetName: 'Kế hoạch',
          spreadsheet: {
            headers: ['STT', 'Nội dung công việc', 'Người thực hiện', 'Thời hạn', 'Trạng thái', 'Ghi chú'],
            rows: [
              ['1', 'Chuẩn bị tài liệu', 'Nguyễn Văn A', '26/11/2026', 'Hoàn thành', ''],
              ['2', 'Tổ chức cuộc họp', 'Trần Thị B', '27/11/2026', 'Đang thực hiện', ''],
              ['3', 'Tổng hợp và báo cáo', 'Lê Văn C', '28/11/2026', 'Chưa bắt đầu', ''],
              ...Array.from({ length: 5 }, () => ['', '', '', '', '', '']),
            ],
            columnOptions: { 4: statuses },
            numericColumns: [0],
          },
          spreadsheetTabs: [],
        },
      }],
    },
  ]);
  await mount('/documents/excel-work-plan-test');
  assert(document.querySelector('[aria-label="Trình chỉnh sửa bảng tính Excel"]'));
  assert.equal(document.querySelector<HTMLSelectElement>('[aria-label="Ô E2"]')?.value, 'Hoàn thành');

  const workPlanPath = window.location.pathname;
  assert.equal(button('Sửa hàng'), undefined);
  assert.equal(button('Sửa cột'), undefined);
  assert.equal(button('Xóa cột'), undefined);
  assert.equal(button('Xóa hàng'), undefined);
  await click(document.querySelector('[aria-label="Chọn cột A"]'));
  await act(async () => {
    document.querySelector<HTMLInputElement>('[aria-label="Ô B2"]')!.focus();
  });
  await waitForSheetActions();
  assert.equal(document.querySelector('[data-sheet-highlight]'), null);
  assert.equal(button('Xóa cột'), undefined);
  await selectSheetAxis('cột A');
  assert.equal(button('Xóa hàng'), undefined);
  await click(button('Thêm cột bên phải'));
  assert.equal(document.activeElement?.getAttribute('aria-label'), 'Ô B1');
  assert.equal(document.querySelector<HTMLSelectElement>('[aria-label="Ô F2"]')?.value, 'Hoàn thành');
  const header = document.querySelector<HTMLInputElement>('[aria-label="Ô B1"]')!;
  assert.equal(document.activeElement, header);
  await setInput(header, 'Mức ưu tiên');
  await selectSheetAxis('cột B');
  await click(button('Thêm cột bên trái'));
  assert.equal(document.querySelector<HTMLInputElement>('[aria-label="Ô C1"]')?.value, 'Mức ưu tiên');
  await selectSheetAxis('cột B');
  await click(button('Xóa cột'));
  await selectSheetAxis('cột A');
  await click(button('Xóa cột'));
  assert.equal(document.querySelector<HTMLInputElement>('[aria-label="Ô A1"]')?.value, 'Mức ưu tiên');
  assert.equal(document.querySelector<HTMLSelectElement>('[aria-label="Ô E2"]')?.value, 'Hoàn thành');

  await selectSheetAxis('hàng 2');
  assert.equal(button('Xóa cột'), undefined);
  await click(button('Thêm hàng bên dưới'));
  assert.equal(document.activeElement?.getAttribute('aria-label'), 'Ô A3');
  const newRow = document.querySelector<HTMLInputElement>('[aria-label="Ô A3"]')!;
  assert.equal(document.activeElement, newRow);
  await setInput(newRow, 'Cao');
  await selectSheetAxis('hàng 2');
  await click(button('Thêm hàng phía trên'));
  assert.equal(document.activeElement?.getAttribute('aria-label'), 'Ô A2');
  assert.equal(document.querySelector<HTMLInputElement>('[aria-label="Ô A4"]')?.value, 'Cao');
  await selectSheetAxis('hàng 2');
  await click(button('Xóa hàng'));
  await selectSheetAxis('hàng 2');
  await click(button('Xóa hàng'));
  await mount(workPlanPath);
  const workPlan = getStoredDocuments().find(doc => workPlanPath.endsWith(doc.id))!.blocks[0].properties!.spreadsheet!;
  assert.equal(workPlan.headers[0], 'Mức ưu tiên');
  assert.equal(workPlan.rows[0][0], 'Cao');
  assert.equal(workPlan.rows[1][1], 'Tổ chức cuộc họp');
  assert.deepEqual(Object.keys(workPlan.columnOptions ?? {}), ['4']);
  assert.deepEqual(workPlan.numericColumns, []);
});

test('Excel workspace calculates formulas and saves formatting and additional sheets', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const baseDoc = getStoredDocuments().find(doc => !doc.isTrash)!;
  const statuses = ['Chưa bắt đầu', 'Đang thực hiện', 'Hoàn thành'];
  saveStoredDocuments([
    ...getStoredDocuments(),
    {
      ...baseDoc,
      id: 'excel-formula-test',
      title: 'Kế hoạch công việc.xlsx',
      space: 'personal',
      folderId: null,
      type: 'plan',
      blocks: [{
        id: 'excel-formula-block',
        type: 'spreadsheet',
        content: '',
        properties: {
          spreadsheetName: 'Kế hoạch',
          spreadsheet: {
            headers: ['STT', 'Nội dung công việc', 'Người thực hiện', 'Thời hạn', 'Trạng thái', 'Ghi chú'],
            rows: [
              ['1', 'Chuẩn bị tài liệu', 'Nguyễn Văn A', '26/11/2026', 'Hoàn thành', ''],
              ['2', 'Tổ chức cuộc họp', 'Trần Thị B', '27/11/2026', 'Đang thực hiện', ''],
              ['3', 'Tổng hợp và báo cáo', 'Lê Văn C', '28/11/2026', 'Chưa bắt đầu', ''],
              ...Array.from({ length: 5 }, () => ['', '', '', '', '', '']),
            ],
            columnOptions: { 4: statuses },
            numericColumns: [0],
          },
          spreadsheetTabs: [{
            id: 'progress',
            name: 'Theo dõi tiến độ',
            sheet: {
              headers: ['Đầu việc', 'Người phụ trách', 'Tiến độ (%)', 'Hạn hoàn thành', 'Trạng thái', 'Vướng mắc'],
              rows: [
                ['Thu thập yêu cầu', 'Minh Anh', '100', '', 'Hoàn thành', ''],
                ['Chuẩn bị bản nháp', 'Hoàng Nam', '60', '', 'Đang thực hiện', ''],
                ['Duyệt kết quả', '', '0', '', 'Chưa bắt đầu', ''],
              ],
              columnOptions: { 4: statuses },
              numericColumns: [2],
            },
          }],
        },
      }],
    },
  ]);
  await mount('/documents/excel-formula-test');
  const path = window.location.pathname;
  const workspace = () => document.querySelector('[aria-label="Trình chỉnh sửa bảng tính Excel"]')!;
  const input = (label: string) => workspace().querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!;
  const sheetTabs = () => workspace().querySelector('[aria-label="Trang tính"]')!;
  const setInput = (input: HTMLInputElement, value: string) => act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert.equal(heading(), 'Kế hoạch công việc.xlsx');
  const toolbarTabs = workspace().querySelectorAll('[aria-label="Nhóm công cụ bảng tính"] button');
  assert.deepEqual(Array.from(toolbarTabs, tab => tab.textContent?.trim()), ['Trang chủ', 'Chèn']);
  assert.equal(toolbarTabs[0]?.getAttribute('aria-pressed'), 'true');
  assert.equal(button('Chia sẻ', workspace()), undefined);
  await click(button('Chia sẻ', document.querySelector('[data-doc-header-actions]')!));
  const sharing = document.querySelector('[aria-label="Chia sẻ tài liệu"]');
  assert(sharing);
  await click(sharing.querySelector('[aria-label="Đóng chia sẻ"]'));
  const sum = input('Ô A5');
  const formula = input('Thanh công thức');
  await act(async () => sum.focus());
  assert.equal(workspace().querySelector('[aria-label="Ô đang chọn"]')?.textContent, 'A5');
  await act(async () => formula.focus());
  await setInput(formula, '=SUM(A2:A4)');
  assert.equal(sum.value, '6');
  await click(workspace().querySelector('[aria-label="In đậm"]'));
  assert.equal(sum.style.fontWeight, '700');
  await click(workspace().querySelector('[aria-label="Hoàn tác"]'));
  assert.equal(sum.style.fontWeight, '');
  await click(workspace().querySelector('[aria-label="Làm lại"]'));
  assert.equal(sum.style.fontWeight, '700');
  const font = workspace().querySelector<HTMLSelectElement>('[aria-label="Phông chữ"]')!;
  await act(async () => { font.value = 'Verdana'; font.dispatchEvent(new window.Event('change', { bubbles: true })); });
  assert.equal(sum.style.fontFamily, 'Verdana');

  await click(button('Theo dõi tiến độ', sheetTabs()));
  assert.equal(input('Ô A1').value, 'Đầu việc');
  await click(sheetTabs().querySelector('[aria-label="Thêm trang tính"]'));
  assert.equal(button('Bảng 3', sheetTabs())?.getAttribute('aria-pressed'), 'true');
  await setInput(input('Ô A2'), 'Nội dung trang mới');

  await mount(path);
  assert.equal(input('Ô A5').value, '6');
  assert.equal(input('Ô A5').style.fontWeight, '700');
  assert.equal(input('Ô A5').style.fontFamily, 'Verdana');
  await act(async () => input('Ô A5').focus());
  assert.equal(input('Thanh công thức').value, '=SUM(A2:A4)');
  await click(button('Bảng 3', sheetTabs()));
  assert.equal(input('Ô A2').value, 'Nội dung trang mới');

  // Google Sheets-style footer: + and ☰ buttons on left, all-sheets menu above ☰, and tab actions (Đổi tên / Nhân bản / Xóa)
  const addSheetBtn = sheetTabs().querySelector('[aria-label="Thêm trang tính"]')!;
  const allSheetsBtn = sheetTabs().querySelector('[aria-label="Tất cả trang tính"]')!;
  assert.equal(addSheetBtn.nextElementSibling, allSheetsBtn);
  await click(allSheetsBtn);
  const sheetMenu = workspace().querySelector('[role="menu"][aria-label="Danh sách trang tính"]')!;
  assert(sheetMenu);
  const menuItems = Array.from(sheetMenu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
  assert.deepEqual(menuItems.map(item => item.textContent?.trim()), ['Kế hoạch', 'Theo dõi tiến độ', 'Bảng 3']);
  assert(menuItems[2]?.querySelector('svg.lucide-check'));
  await click(menuItems[1]);
  assert.equal(workspace().querySelector('[role="menu"][aria-label="Danh sách trang tính"]'), null);
  assert.equal(button('Theo dõi tiến độ', sheetTabs())?.getAttribute('aria-pressed'), 'true');

  // Right-click (or click ▾) on a tab shows only Xóa and Đổi tên
  await act(async () => {
    button('Bảng 3', sheetTabs())!.dispatchEvent(new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
  });
  const tabActionMenu = workspace().querySelector('[role="menu"][aria-label="Thao tác trang tính"]')!;
  assert.deepEqual(
    Array.from(tabActionMenu.querySelectorAll('[role="menuitem"]'), item => item.textContent?.trim()),
    ['Xóa', 'Đổi tên'],
  );
  await click(button('Đổi tên', tabActionMenu));
  const renameField = sheetTabs().querySelector<HTMLInputElement>('input[aria-label="Đổi tên Bảng 3"]')!;
  await setInput(renameField, 'Ghi chú');
  await act(async () => {
    renameField.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  });
  assert(button('Ghi chú', sheetTabs()));
  await click(sheetTabs().querySelector('[aria-label="Tùy chọn Ghi chú"]'));
  await click(button('Xóa', workspace().querySelector('[role="menu"][aria-label="Thao tác trang tính"]')!));
  assert.equal(button('Ghi chú', sheetTabs()), undefined);

  // Chèn dropdown menu: Hàng (trên/dưới), Cột (trái/phải), Trang tính while keeping formatting bar visible
  await act(async () => input('Ô B2').focus());
  await click(button('Chèn', workspace().querySelector('[aria-label="Nhóm công cụ bảng tính"]')!));
  const insertMenu = workspace().querySelector('[role="menu"][aria-label="Menu chèn"]')!;
  assert(insertMenu);
  assert(workspace().querySelector('[aria-label="In đậm"]'), 'Formatting bar should stay visible when Chèn menu opens');
  assert.deepEqual(
    Array.from(insertMenu.querySelectorAll(':scope > div > button, :scope > button'), btn =>
      btn.querySelector('span span, span')?.textContent?.trim() ?? btn.textContent?.trim()),
    ['Hàng', 'Cột', 'Trang tính', 'Đường liên kết', 'Hộp kiểm', 'Trình đơn thả xuống'],
  );

  await click(button('Hàng', insertMenu));
  const rowSubmenu = insertMenu.querySelector('[role="menu"][aria-label="Chèn hàng"]')!;
  assert.deepEqual(
    Array.from(rowSubmenu.querySelectorAll('[role="menuitem"]'), item => item.textContent?.trim()),
    ['Chèn hàng bên trên', 'Chèn hàng bên dưới'],
  );
  await click(button('Chèn hàng bên trên', rowSubmenu));
  assert.equal(input('Ô B2').value, '');
  assert.equal(input('Ô B3').value, 'Minh Anh');

  await act(async () => input('Ô B3').focus());
  await click(button('Chèn', workspace().querySelector('[aria-label="Nhóm công cụ bảng tính"]')!));
  await click(button('Hàng', workspace().querySelector('[role="menu"][aria-label="Menu chèn"]')!));
  await click(button('Chèn hàng bên dưới', workspace().querySelector('[role="menu"][aria-label="Chèn hàng"]')!));
  assert.equal(input('Ô B4').value, '');

  await act(async () => input('Ô B3').focus());
  await click(button('Chèn', workspace().querySelector('[aria-label="Nhóm công cụ bảng tính"]')!));
  await click(button('Cột', workspace().querySelector('[role="menu"][aria-label="Menu chèn"]')!));
  const colSubmenu = workspace().querySelector('[role="menu"][aria-label="Chèn cột"]')!;
  assert.deepEqual(
    Array.from(colSubmenu.querySelectorAll('[role="menuitem"]'), item => item.textContent?.trim()),
    ['Chèn cột bên trái', 'Chèn cột bên phải'],
  );
  await click(button('Chèn cột bên trái', colSubmenu));
  assert.equal(input('Ô C3').value, 'Minh Anh');

  await act(async () => input('Ô C3').focus());
  await click(button('Chèn', workspace().querySelector('[aria-label="Nhóm công cụ bảng tính"]')!));
  await click(button('Cột', workspace().querySelector('[role="menu"][aria-label="Menu chèn"]')!));
  await click(button('Chèn cột bên phải', workspace().querySelector('[role="menu"][aria-label="Chèn cột"]')!));
  assert.equal(input('Ô D1').value, 'Cột D');

  // Right-click on a cell opens the Google Sheets-style cell context menu
  const rightClickCell = async (coordinate: string) => {
    await act(async () => {
      input(`Ô ${coordinate}`).dispatchEvent(new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 160 }));
    });
    return document.querySelector<HTMLElement>('[role="menu"][aria-label="Thao tác ô bảng tính"]')!;
  };
  let cellMenu = await rightClickCell('C3');
  assert(cellMenu);
  assert.deepEqual(
    Array.from(cellMenu.querySelectorAll('[role="menuitem"]'), el => el.querySelector('span span, span')?.textContent?.trim() ?? el.textContent?.trim()),
    ['Cắt', 'Sao chép', 'Dán', 'Dán đặc biệt', 'Chèn 1 hàng lên trên', 'Chèn 1 cột bên trái', 'Chèn ô', 'Xóa hàng', 'Xóa cột', 'Xóa ô', 'Đường liên kết', 'Hộp kiểm', 'Trình đơn thả xuống'],
  );

  // Copy & Paste via cell context menu
  await click(Array.from(cellMenu.querySelectorAll('button')).find(btn => btn.textContent?.includes('Sao chép')));
  assert.equal(document.querySelector('[role="menu"][aria-label="Thao tác ô bảng tính"]'), null);
  cellMenu = await rightClickCell('D3');
  await click(Array.from(cellMenu.querySelectorAll('button')).find(btn => btn.textContent?.includes('Dán') && !btn.textContent?.includes('đặc biệt')));
  assert.equal(input('Ô D3').value, 'Minh Anh');

  // Cut clears source cell
  cellMenu = await rightClickCell('D3');
  await click(Array.from(cellMenu.querySelectorAll('button')).find(btn => btn.textContent?.includes('Cắt')));
  assert.equal(input('Ô D3').value, '');

  // Insert cell shift right & delete cell shift left
  cellMenu = await rightClickCell('C3');
  await click(Array.from(cellMenu.querySelectorAll('button')).find(btn => btn.textContent?.includes('Chèn ô')));
  await click(button('Chèn ô và dịch sang phải', cellMenu));
  assert.equal(input('Ô C3').value, '');
  assert.equal(input('Ô D3').value, 'Minh Anh');

  cellMenu = await rightClickCell('C3');
  await click(Array.from(cellMenu.querySelectorAll('button')).find(btn => btn.textContent?.includes('Xóa ô')));
  await click(button('Xóa ô và dịch sang trái', cellMenu));
  assert.equal(input('Ô C3').value, 'Minh Anh');

  // Insert link via Chèn menu (and verify Ctrl+K shortcut), checkbox via cell context menu, and dropdown via Chèn menu
  await act(async () => input('Ô C3').focus());
  await click(button('Chèn', workspace().querySelector('[aria-label="Nhóm công cụ bảng tính"]')!));
  await click(Array.from(workspace().querySelectorAll('[role="menu"][aria-label="Menu chèn"] button')).find(btn => btn.textContent?.includes('Đường liên kết')));
  const linkDialog = document.querySelector<HTMLElement>('[role="dialog"][aria-label="Chèn đường liên kết"]')!;
  assert(linkDialog);
  await setInput(linkDialog.querySelector<HTMLInputElement>('input[aria-label="URL liên kết"]')!, 'https://misa.vn');
  await setInput(linkDialog.querySelector<HTMLInputElement>('input[aria-label="Nội dung hiển thị"]')!, 'Trang chủ MISA');
  await click(button('Áp dụng', linkDialog));
  assert.equal(input('Ô C3').value, 'Trang chủ MISA');
  assert.equal(workspace().querySelector<HTMLAnchorElement>('a[aria-label="Mở liên kết https://misa.vn/"]')?.getAttribute('href'), 'https://misa.vn/');

  // Ctrl+K on a cell opens the link dialog without opening Spotlight search
  await act(async () => {
    input('Ô D3').focus();
    input('Ô D3').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true, cancelable: true }));
  });
  assert(document.querySelector('[role="dialog"][aria-label="Chèn đường liên kết"]'));
  assert.equal(document.querySelector('[aria-label="Danh sách kết quả tìm kiếm"]'), null);
  await click(button('Hủy', document.querySelector('[role="dialog"][aria-label="Chèn đường liên kết"]')!));

  // Checkbox via cell right-click context menu
  cellMenu = await rightClickCell('D3');
  await click(Array.from(cellMenu.querySelectorAll('button')).find(btn => btn.textContent?.includes('Hộp kiểm')));
  const checkbox = workspace().querySelector<HTMLInputElement>('input[type="checkbox"][data-sheet-cell="D3"]')!;
  assert(checkbox);
  assert.equal(checkbox.checked, false);
  await click(checkbox);
  assert.equal(checkbox.checked, true);

  // Dropdown via Chèn menu
  await act(async () => input('Ô E3').focus());
  await click(button('Chèn', workspace().querySelector('[aria-label="Nhóm công cụ bảng tính"]')!));
  await click(Array.from(workspace().querySelectorAll('[role="menu"][aria-label="Menu chèn"] button')).find(btn => btn.textContent?.includes('Trình đơn thả xuống')));
  const dropdownDialog = document.querySelector<HTMLElement>('[role="dialog"][aria-label="Cấu hình trình đơn thả xuống"]')!;
  assert(dropdownDialog);
  const optionsArea = dropdownDialog.querySelector<HTMLTextAreaElement>('textarea[aria-label="Các lựa chọn"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(optionsArea, 'Mới, Đang làm, Xong');
    optionsArea.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  await click(button('Áp dụng', dropdownDialog));
  const dropdownSelect = workspace().querySelector<HTMLSelectElement>('select[data-sheet-cell="E3"]')!;
  assert(dropdownSelect);
  assert.deepEqual(Array.from(dropdownSelect.options, option => option.textContent), ['—', 'Mới', 'Đang làm', 'Xong']);
  await act(async () => {
    dropdownSelect.value = 'Đang làm';
    dropdownSelect.dispatchEvent(new window.Event('change', { bubbles: true }));
  });

  // Reload and verify hyperlink, checkbox, and dropdown persist
  await mount(path);
  await click(button('Theo dõi tiến độ', sheetTabs()));
  assert.equal(input('Ô C3').value, 'Trang chủ MISA');
  assert(workspace().querySelector('a[aria-label="Mở liên kết https://misa.vn/"]'));
  assert.equal(workspace().querySelector<HTMLInputElement>('input[type="checkbox"][data-sheet-cell="D3"]')?.checked, true);
  assert.equal(workspace().querySelector<HTMLSelectElement>('select[data-sheet-cell="E3"]')?.value, 'Đang làm');

  // Toolbar: Zoom dropdown, Text & Fill color pickers, Vertical align, and Text wrap (overflow / wrap / clip)
  await click(workspace().querySelector('button[aria-label="Mức thu phóng"]'));
  const zoomMenu = document.querySelector<HTMLElement>('[role="menu"][aria-label="Chọn mức thu phóng"]')!;
  assert.deepEqual(Array.from(zoomMenu.querySelectorAll('[role="menuitem"]'), b => b.textContent?.trim()), ['50%', '75%', '90%', '100%', '125%', '150%', '200%']);
  await click(button('150%', zoomMenu));
  assert.equal(workspace().querySelector('button[aria-label="Mức thu phóng"]')?.textContent?.trim(), '150%');
  assert.equal(workspace().querySelector<HTMLTableElement>('table[aria-label="Bảng tính"]')?.style.zoom, '1.5');

  await act(async () => input('Ô B2').focus());
  await click(workspace().querySelector('button[aria-label="Màu chữ"]'));
  await click(document.querySelector('[role="dialog"][aria-label="Bảng màu chữ"] button[aria-label="Màu chữ #ff0000"]'));
  await click(workspace().querySelector('button[aria-label="Màu nền"]'));
  await click(document.querySelector('[role="dialog"][aria-label="Bảng màu nền"] button[aria-label="Màu nền #fff2cc"]'));

  await click(workspace().querySelector('button[aria-label="Căn dọc"]'));
  await click(document.querySelector('[role="menu"][aria-label="Tùy chọn căn dọc"] button[aria-label="Căn lên trên"]'));

  // Default wrap is overflow (renders overflow overlay when not focused)
  assert.equal(input('Ô B2').closest('td')?.getAttribute('data-cell-wrap'), 'overflow');
  await click(workspace().querySelector('button[aria-label="Xuống dòng tự động"]'));
  await click(document.querySelector('[role="menu"][aria-label="Tùy chọn xuống dòng"] button[aria-label="Xuống dòng"]'));
  const wrappedField = workspace().querySelector<HTMLTextAreaElement>('textarea[data-sheet-cell="B2"]')!;
  assert(wrappedField);
  assert.equal(wrappedField.closest('td')?.getAttribute('data-cell-wrap'), 'wrap');

  await act(async () => input('Ô C2').focus());
  await click(workspace().querySelector('button[aria-label="Xuống dòng tự động"]'));
  await click(document.querySelector('[role="menu"][aria-label="Tùy chọn xuống dòng"] button[aria-label="Cắt"]'));
  assert.equal(input('Ô C2').closest('td')?.getAttribute('data-cell-wrap'), 'clip');

  // Reload and verify colors, vertical align, and wrap modes persist
  await mount(path);
  await click(button('Theo dõi tiến độ', sheetTabs()));
  const b2Cell = workspace().querySelector('textarea[data-sheet-cell="B2"]')?.closest('td') as HTMLTableCellElement;
  assert(b2Cell);
  assert.equal(b2Cell.style.color, 'rgb(255, 0, 0)');
  assert.equal(b2Cell.style.backgroundColor, 'rgb(255, 242, 204)');
  assert.equal(b2Cell.getAttribute('data-cell-vertical-align'), 'top');
  assert.equal(b2Cell.getAttribute('data-cell-wrap'), 'wrap');
  assert.equal(input('Ô C2').closest('td')?.getAttribute('data-cell-wrap'), 'clip');

  // Column width & row height resizing via drag handles
  const colHandle = workspace().querySelector<HTMLElement>('[data-resize-column="1"]')!;
  await act(async () => {
    colHandle.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 200 }));
    window.dispatchEvent(new window.MouseEvent('mousemove', { bubbles: true, clientX: 260 }));
    window.dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true, clientX: 260 }));
  });
  assert.equal(workspace().querySelector<HTMLElement>('th[data-column-width]')?.nextElementSibling?.getAttribute('data-column-width'), '204');
  const gridTable = workspace().querySelector<HTMLTableElement>('table[aria-label="Bảng tính"]')!;
  assert.equal(gridTable.style.minWidth, '100%');
  const cols = gridTable.querySelectorAll<HTMLTableColElement>('colgroup col');
  assert.equal(cols[1]?.style.width, '');
  assert.equal(cols[2]?.style.width, '204px');
  assert.equal(cols[3]?.style.width, '');

  const rowHandle = workspace().querySelector<HTMLElement>('[data-resize-row="1"]')!;
  await act(async () => {
    rowHandle.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, button: 0, clientY: 100 }));
    window.dispatchEvent(new window.MouseEvent('mousemove', { bubbles: true, clientY: 146 }));
    window.dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true, clientY: 146 }));
  });
  assert.equal(workspace().querySelector<HTMLElement>('tr[data-row-height]')?.getAttribute('data-row-height'), '80');

  await mount(path);
  await click(button('Theo dõi tiến độ', sheetTabs()));
  assert.equal(workspace().querySelectorAll<HTMLElement>('th[data-column-width]')[1]?.getAttribute('data-column-width'), '204');
  assert.equal(workspace().querySelector<HTMLElement>('tr[data-row-height]')?.getAttribute('data-row-height'), '80');
});

test('mind map opens on a dedicated canvas and dragging directly from node text saves its position', async () => {
  await mount('/templates');
  const topic = document.querySelector<HTMLSelectElement>('select[aria-label="Chủ đề mẫu"]')!;
  await act(async () => {
    topic.value = 'Sơ đồ tư duy';
    topic.dispatchEvent(new window.Event('change', { bubbles: true }));
  });
  assert.equal(document.querySelectorAll('main article').length, 1);
  await click(document.querySelector('button[aria-label="Sử dụng mẫu Sơ đồ khối"]'));
  const path = window.location.pathname;
  const nodeSelector = '[data-mind-map-node="topics"]';
  const node = document.querySelector<HTMLElement>(nodeSelector)!;
  assert(node.closest('.mind-map-canvas--page'));
  assert.equal(document.getElementById('document-editor-container'), null);
  assert.equal(document.querySelector('[data-editor-bottom-spacer]'), null);
  assert.equal(document.querySelector('[data-block-selection-highlight]'), null);
  const edge = document.querySelector<HTMLCanvasElement>('canvas[data-mind-map-edge="topics"]')!;
  const field = node.querySelector('textarea')!;
  const card = node.querySelector('.mind-map-card')!;
  assert.equal(node.querySelector('button[aria-label^="Di chuyển"]'), null);
  const x = parseFloat(node.style.left);
  const y = parseFloat(node.style.top);
  const originalConnector = edge.getAttribute('style');
  const dispatchPointer = (type: string, clientX: number, clientY: number, target: Element = field) => act(async () => {
    const event = new window.MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX, clientY });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    target.dispatchEvent(event);
  });

  await dispatchPointer('pointerdown', x + 2, y + 2, card);
  await dispatchPointer('pointerup', x + 2, y + 2, card);
  assert.equal(document.activeElement, field);
  assert.equal(node.style.left, `${x}px`);
  await dispatchPointer('pointerdown', x + 12, y + 12);
  await dispatchPointer('pointermove', x + 13, y + 12);
  assert.equal(node.style.left, `${x}px`);
  await dispatchPointer('pointermove', x + 67, y + 47);
  assert.equal(node.style.left, `${x + 55}px`);
  assert.equal(node.style.top, `${y + 35}px`);
  assert.notEqual(edge.getAttribute('style'), originalConnector);
  await dispatchPointer('pointerup', x + 67, y + 47);
  await mount(path);

  const reopened = document.querySelector<HTMLElement>(nodeSelector)!;
  assert.equal(reopened.style.left, `${x + 55}px`);
  assert.equal(reopened.style.top, `${y + 35}px`);
  const doc = getStoredDocuments().find(item => path.endsWith(item.id))!;
  assert.deepEqual(doc.blocks[0].properties?.mindMap?.children[0].position, { x: x + 55, y: y + 35 });
});

test('mind map connections draw a single Bézier curve tangent to both node edges', async () => {
  const originalContext = window.HTMLCanvasElement.prototype.getContext;
  const descriptor = Object.getOwnPropertyDescriptor(window, 'CanvasRenderingContext2D');
  const curves = new Map<string, { start: number[]; points: number[] }>();
  Object.defineProperty(window, 'CanvasRenderingContext2D', { configurable: true, value: class {} });
  window.HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement) {
    let start: number[] = [];
    return {
      setTransform() {}, clearRect() {}, beginPath() {}, stroke() {},
      moveTo: (...point: number[]) => { start = point; },
      bezierCurveTo: (...points: number[]) => { curves.set(this.dataset.mindMapEdge!, { start, points }); },
    };
  } as unknown as typeof originalContext;
  try {
    await mount('/templates');
    await click(document.querySelector('button[aria-label="Sử dụng mẫu Sơ đồ khối"]'));
    const curve = curves.get('topics')!;
    assert(curve);
    const [firstX, firstY, secondX, secondY, endX, endY] = curve.points;
    assert.equal(firstY, curve.start[1]);
    assert.equal(secondY, endY);
    assert.notEqual(curve.start[1], endY);
    assert(firstX > curve.start[0]);
    assert(secondX < endX);
  } finally {
    window.HTMLCanvasElement.prototype.getContext = originalContext;
    if (descriptor) Object.defineProperty(window, 'CanvasRenderingContext2D', descriptor);
    else Reflect.deleteProperty(window, 'CanvasRenderingContext2D');
  }
});

test('mind map inspector updates one selected node, previews every edit and restores saved styling after reload', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const oldContext = window.HTMLCanvasElement.prototype.getContext;
  const canvasType = Object.getOwnPropertyDescriptor(window, 'CanvasRenderingContext2D');
  const strokes = new Map<string, { color: string; line: number; curve: number }>();
  Object.defineProperty(window, 'CanvasRenderingContext2D', { configurable: true, value: class {} });
  window.HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement) {
    const canvas = this;
    let line = 0, curve = 0;
    return {
      strokeStyle: '', setTransform() {}, clearRect() {}, beginPath() {}, moveTo() {},
      lineTo() { line += 1; }, bezierCurveTo() { curve += 1; },
      stroke() { strokes.set(canvas.dataset.mindMapEdge!, { color: this.strokeStyle, line, curve }); },
    };
  } as unknown as typeof oldContext;

  const inspector = () => document.querySelector<HTMLElement>('aside[aria-label="Tùy chỉnh node"]')!;
  const canvasNode = (id: string) => document.querySelector<HTMLElement>(`[data-mind-map-node="${id}"]`)!;
  const card = (id: string) => canvasNode(id).querySelector<HTMLElement>('.mind-map-card')!;
  const preview = () => inspector().querySelector<HTMLElement>('[data-mind-map-node-preview]')!;
  const field = (label: string) => (inspector().querySelector(`[aria-label="${label}"]`) ??
    [...inspector().querySelectorAll('label')].find(item => (item.querySelector('span, strong')?.textContent ?? item.textContent?.trim()) === label)
      ?.querySelector('input, select, textarea')) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  const update = async (label: string, value: string) => {
    const input = field(label);
    assert(input, label);
    await act(async () => {
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value')!.set!.call(input, value);
      input.dispatchEvent(new window.Event(input.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    });
  };
  const press = (label: string) => click(inspector().querySelector(`button[aria-label="${label}"]`));

  try {
    await mount('/templates');
    await click(document.querySelector('button[aria-label="Sử dụng mẫu Sơ đồ khối"]'));
    const path = window.location.pathname;
    const docId = decodeURIComponent(path.split('/').pop()!);
    assert.match(inspector().textContent!, /Chọn một node trên sơ đồ/);
    assert.deepEqual([...inspector().querySelectorAll('[role="tab"]')].map(tab => tab.textContent), ['Kiểu', 'Văn bản']);
    await click(card('topics'));
    assert.match(inspector().textContent!, /Đang chọn: Nội dung chính/);

    await press('Màu đề xuất: Xanh lá');
    assert.equal(card('topics').style.backgroundColor, 'rgb(228, 245, 222)');
    assert.equal(preview().style.backgroundColor, card('topics').style.backgroundColor);
    assert.equal(card('decisions').style.backgroundColor, '');
    await update('Màu nền', '#405060');
    await update('Độ trong suốt', '35');
    assert.match(card('topics').style.backgroundColor, /color-mix|rgba/);
    assert.equal(preview().style.backgroundColor, card('topics').style.backgroundColor);
    await click(field('Tô màu nền'));
    assert.equal(card('topics').style.backgroundColor, 'transparent');
    assert.equal(field('Màu nền').disabled, true);
    await click(field('Tô màu nền'));
    await update('Màu đường viền', '#654321');
    await update('Độ dày', '3');
    await update('Kiểu đường viền', 'dashed');
    assert.equal(card('topics').style.borderStyle, 'dashed');
    assert.equal(preview().style.borderWidth, '3px');
    await click(field('Hiển thị đường viền'));
    assert.equal(card('topics').style.borderStyle, 'none');
    await click(field('Hiển thị đường viền'));
    await update('Kiểu đường viền', 'dotted');
    assert.equal(preview().style.borderStyle, 'dotted');

    await update('Màu đường nối', '#663399');
    await update('Kiểu đường nối', 'straight');
    assert.deepEqual(strokes.get('topics'), { color: '#663399', line: 1, curve: 0 });
    await update('Kiểu đường nối', 'elbow');
    assert.deepEqual(strokes.get('topics'), { color: '#663399', line: 3, curve: 0 });
    assert.equal(inspector().querySelector('canvas')?.dataset.connectionStyle, 'elbow');
    assert.equal(strokes.get('decisions')?.curve, 1);

    await click(button('Văn bản', inspector()));
    await update('Font chữ', 'Georgia');
    await update('Cỡ chữ', '22');
    await update('Màu chữ', '#223344');
    for (const label of ['In đậm', 'In nghiêng', 'Gạch chân', 'Gạch ngang', 'Căn phải']) await press(label);
    await update('Nội dung văn bản', 'Điều phối cuộc họp');
    assert.match(inspector().textContent!, /Đang chọn: Điều phối cuộc họp/);
    assert.equal(canvasNode('topics').querySelector('textarea')?.value, 'Điều phối cuộc họp');
    assert.equal(preview().textContent, 'Điều phối cuộc họp');
    for (const styled of [card('topics'), preview()]) {
      assert.equal(styled.style.fontFamily, 'Georgia');
      assert.equal(styled.style.fontSize, '22px');
      assert.equal(styled.style.color, 'rgb(34, 51, 68)');
      assert.equal(styled.style.fontWeight, '700');
      assert.equal(styled.style.fontStyle, 'italic');
      assert.equal(styled.style.textDecorationLine, 'underline line-through');
      assert.equal(styled.style.textAlign, 'right');
    }

    await click(card('decisions'));
    assert.equal(field('Nội dung văn bản').value, 'Quyết định');
    assert.equal(field('Font chữ').value, '');
    await click(document.querySelector('[aria-label="Thu gọn tùy chỉnh node"]'));
    assert.equal(inspector().hidden, true);
    assert(document.querySelector('.mind-map-inspector-shell[data-collapsed]'));
    await click(document.querySelector('[aria-label="Mở tùy chỉnh node"]'));
    assert.equal(inspector().hidden, false);
    await click(document.querySelector('.mind-map-board'));
    assert.match(inspector().textContent!, /Chọn một node trên sơ đồ/);

    await act(async () => window.dispatchEvent(new window.Event('beforeunload')));
    await act(async () => root!.unmount());
    root = undefined;
    memoryStorage.clear();
    await mount(path);
    const persisted = getStoredDocuments().find(doc => doc.id === docId)!;
    assert.equal(persisted.blocks[0].properties?.mindMap?.children[0].appearance?.fillTransparency, 35);
    assert.equal(persisted.blocks[0].properties?.mindMap?.children[1].appearance, undefined);
    assert.equal(card('topics').style.fontSize, '22px');
    assert.equal(card('topics').style.borderColor, 'rgb(101, 67, 33)');
    assert.equal(document.querySelector<HTMLCanvasElement>('canvas[data-mind-map-edge="topics"]')?.dataset.connectionStyle, 'elbow');

    saveStoredDocuments(getStoredDocuments().map(doc => doc.id === docId ? { ...doc, permission: 'viewer' } : doc));
    await mount(path);
    assert.equal(inspector(), null);
    assert.equal(canvasNode('topics').querySelector('textarea'), null);
    assert.equal(card('topics').textContent, 'Điều phối cuộc họp');
    assert.equal(card('topics').style.textAlign, 'right');
  } finally {
    window.HTMLCanvasElement.prototype.getContext = oldContext;
    if (canvasType) Object.defineProperty(window, 'CanvasRenderingContext2D', canvasType);
    else Reflect.deleteProperty(window, 'CanvasRenderingContext2D');
  }
});

test('mind map nodes can be resized and deleted while retaining child branches', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const baseDoc = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([
    ...getStoredDocuments(),
    {
      ...baseDoc,
      id: 'mind-map-departments-test',
      title: 'Theo phòng ban',
      space: 'company',
      folderId: null,
      type: 'meeting',
      blocks: [{
        id: 'mind-map-departments-block',
        type: 'mind_map',
        content: 'Chủ đề',
        properties: {
          mindMap: {
            id: 'departments',
            label: 'Chủ đề',
            children: [
              {
                id: 'sales',
                label: 'Phòng Kinh doanh',
                children: [
                  { id: 'sales-decision', label: 'Quyết định', children: [] },
                  { id: 'sales-task', label: 'Việc cần làm', children: [] },
                ],
              },
              {
                id: 'operations',
                label: 'Phòng Sản xuất',
                children: [
                  { id: 'operations-decision', label: 'Quyết định', children: [] },
                  { id: 'operations-task', label: 'Việc cần làm', children: [] },
                ],
              },
              {
                id: 'hr',
                label: 'Phòng Nhân sự',
                children: [
                  { id: 'hr-decision', label: 'Quyết định', children: [] },
                  { id: 'hr-task', label: 'Việc cần làm', children: [] },
                ],
              },
            ],
          },
        },
      }],
    },
  ]);
  await mount('/documents/mind-map-departments-test');
  await click(document.querySelector('button[aria-label="Chỉnh sửa tài liệu"]'));
  const path = window.location.pathname;
  const node = (id: string) => document.querySelector<HTMLElement>(`[data-mind-map-node="${id}"]`)!;
  const decision = node('sales-decision');
  const card = decision.querySelector<HTMLElement>('.mind-map-card')!;
  const handle = decision.querySelector('[aria-label="Đổi kích thước Quyết định"]')!;
  const position = { x: parseFloat(decision.style.left), y: parseFloat(decision.style.top) };
  const pointer = (type: string, clientX: number, clientY: number) => act(async () => {
    const event = new window.MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX, clientY });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    handle.dispatchEvent(event);
  });
  await pointer('pointerdown', 200, 100);
  await pointer('pointermove', 260, 124);
  assert.equal(decision.style.width, '210px');
  assert.equal(card.style.minHeight, '56px');
  assert.equal(decision.style.left, `${position.x}px`);
  await pointer('pointerup', 260, 124);

  await click(node('sales').querySelector('[aria-label="Xóa node Phòng Kinh doanh"]'));
  assert.equal(node('sales'), null);
  assert(node('sales-decision'));
  assert(node('sales-task'));
  await click(document.querySelector('button[aria-label="Lưu thay đổi"]'));
  await mount(path);
  const saved = getStoredDocuments().find(doc => path.endsWith(doc.id))!.blocks[0].properties!.mindMap!;
  const promoted = saved.children.find(child => child.id === 'sales-decision');
  assert.deepEqual(promoted?.size, { width: 210, height: 56 });
  assert.deepEqual(promoted?.position, position);
  assert.equal(node('sales-decision').style.width, '210px');

  await click(document.querySelector('button[aria-label="Chỉnh sửa tài liệu"]'));
  await click(node('departments').querySelector('[aria-label="Xóa node Chủ đề"]'));
  assert.equal(node('departments'), null);
  assert.equal(node('sales-decision').getAttribute('data-map-root'), 'true');
  assert(node('operations'));
  assert(node('hr'));
});

test('direct links and reloads open templates, private/company lists, folders and not-found pages', async () => {
  for (const [path, title] of [['/templates', 'Mẫu ghi chú'], ['/library/private', 'Thư viện'], ['/library/company', 'Thư viện'], ['/folders/fld_work', 'Công việc']]) {
    await mount(path); assert.equal(window.location.pathname, path); assert.equal(heading(), title);
    await mount(path); assert.equal(window.location.pathname, path); assert.equal(heading(), title);
  }
  await mount('/documents/missing'); assert.equal(heading(), 'Tài liệu không khả dụng');
  await mount('/folders/missing'); assert.equal(heading(), 'Không tìm thấy thư mục');
  await mount('/no-such-page'); assert.equal(heading(), 'Không tìm thấy trang');
  await mount('/'); assert.equal(window.location.pathname, '/private'); assert.equal(heading(), 'Ghi chép của tôi');
});

test('new notes use the space and folder of the current page', async () => {
  for (const [path, space, folderId] of [['/library/private', 'personal', null], ['/library/company', 'company', null], ['/folders/fld_work', 'personal', 'fld_work']] as const) {
    await mount(path);
    if (folderId) {
      await click(document.querySelector('main header button[aria-label="Tạo thư mục con trong Công việc"]'));
      await click(button('Tạo tài liệu', document.querySelector('main')!));
    } else await click(button('Ghi chú mới', document.querySelector('main')!));
    const id = decodeURIComponent(window.location.pathname.split('/').pop()!);
    const saved = getStoredDocuments().find(doc => doc.id === id)!;
    assert.equal(saved.space, space); assert.equal(saved.folderId, folderId);
  }
});

test('pending editor changes survive immediate navigation and a fresh document mount', async () => {
  await mount('/documents/doc_week_plan');
  const input = document.querySelector('textarea[placeholder="Tiêu đề trang..."]') as HTMLTextAreaElement;
  assert(input);
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(input, 'Edited before navigating');
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  await click(button('Mẫu ghi chú'));
  assert.equal(getStoredDocuments().find(doc => doc.id === 'doc_week_plan')?.title, 'Edited before navigating');
  await mount('/documents/doc_week_plan');
  assert.equal((document.querySelector('textarea[placeholder="Tiêu đề trang..."]') as HTMLTextAreaElement).value, 'Edited before navigating');
});

test('avatar appearance picker switches all three themes and persists the selection', async () => {
  await mount('/library/private');
  assert.equal(document.documentElement.dataset.theme, 'default');
  await click(document.querySelector('button[aria-label="Tài khoản cá nhân"]'));
  await click(button('Giao diện', document.getElementById('account-dropdown')!));
  assert.equal(document.querySelectorAll('#appearance-options [role="radio"]').length, 3);
  for (const id of ['blue-yellow', 'graphite-champagne', 'default']) {
    await click(document.getElementById(`theme-option-${id}`));
    assert.equal(document.documentElement.dataset.theme, id);
    assert.equal(memoryStorage.getItem('misa_ui_theme'), id);
    assert.equal(document.getElementById(`theme-option-${id}`)?.getAttribute('aria-checked'), 'true');
    assert.equal(document.querySelectorAll('#appearance-options [aria-checked="true"]').length, 1);
  }
  await click(document.getElementById('theme-option-graphite-champagne'));
  await click(button('Mẫu ghi chú', document.querySelector('aside')!));
  assert.equal(window.location.pathname, '/templates');
  assert.equal(document.documentElement.dataset.theme, 'graphite-champagne');
  await mount('/library/company');
  assert.equal(document.documentElement.dataset.theme, 'graphite-champagne');
  assert.equal(heading(), 'Thư viện');
});

test('appearance options support arrow keys, Escape and an invalid saved value', async () => {
  memoryStorage.setItem('misa_ui_theme', 'invalid-theme');
  await mount('/templates');
  assert.equal(document.documentElement.dataset.theme, 'default');
  await click(document.querySelector('button[aria-label="Tài khoản cá nhân"]'));
  await click(button('Giao diện', document.getElementById('account-dropdown')!));
  const option = document.getElementById('theme-option-default')!;
  await act(async () => { option.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })); });
  assert.equal(document.documentElement.dataset.theme, 'blue-yellow');
  assert.equal(document.activeElement?.id, 'theme-option-blue-yellow');
  await act(async () => { document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
  assert.equal(document.getElementById('account-dropdown'), null);
  assert.equal(window.location.pathname, '/templates');
});

test('theme palettes apply distinct header colors and scope the default gray palette to the sidebar', async () => {
  const style = document.createElement('style');
  style.textContent = readFileSync(new URL('../../src/app/providers/theme/themes.css', import.meta.url), 'utf8');
  document.head.append(style);
  try {
    await mount('/library/private');
    const token = (name: string, target: Element = document.documentElement) => window.getComputedStyle(target).getPropertyValue(name).trim();
    const palettes = [
      ['default', '#ffffff', '#1d1d1f', '#ecebea', '#1d1d1f'],
      ['blue-yellow', '#285ce6', '#ffffff', '#eff5ff', '#1460ff'],
      ['graphite-champagne', '#252a2e', '#ffffff', '#252a2e', '#e5c581'],
    ];
    await click(document.querySelector('button[aria-label="Tài khoản cá nhân"]'));
    await click(button('Giao diện', document.getElementById('account-dropdown')!));
    for (const [id, header, headerInk, sidebar, primary] of palettes) {
      await click(document.getElementById(`theme-option-${id}`));
      assert.equal(token('--ui-header'), header);
      assert.equal(token('--ui-header-ink'), headerInk);
      const sidebarElement = document.querySelector('.app-sidebar')!;
      assert.equal(token('--ui-sidebar', sidebarElement) || token('--ui-sidebar'), sidebar);
      assert.equal(token('--ui-primary'), primary);
    }
    const sidebar = document.querySelector('.app-sidebar')!;
    assert.equal(token('--ui-text', sidebar), '#f3f3ef');
    assert.equal(token('--ui-text'), '#22282d');
    await click(document.getElementById('theme-option-default'));
    assert.equal(token('--ui-header-search'), '#eff1f5');
    assert.equal(token('--ui-logo'), '#ffbb24');
    const search = document.getElementById('top-search')!;
    assert(search.classList.contains('text-[var(--ui-header-ink)]'));
    assert(search.parentElement?.classList.contains('bg-[var(--ui-header-search)]'));
    assert.equal(token('--ui-text', sidebar), '#5f5e59');
    assert.equal(token('--ui-text-secondary', sidebar), '#5f5e59');
    assert.equal(token('--ui-active-note', sidebar), '#d9d7d3');
    assert.equal(token('--ui-active-note-text', sidebar), '#494846');
    assert(sidebar.querySelector('[data-sidebar-document] span.truncate.text-sm'));
    assert(sidebar.querySelector('[data-folder-id] span[role="button"].text-sm'));
    assert.equal(token('--ui-text'), '#1d1d1f');
    assert.equal(token('--ui-surface'), '#ffffff');
  } finally { style.remove(); }
});

async function fillFolderName(name: string) {
  const input = document.getElementById('folder-name') as HTMLInputElement;
  assert(input);
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(input, name);
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  await act(async () => { input.closest('form')!.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })); });
}

async function nameNewFolder(name: string) {
  const input = document.querySelector('input[aria-label="Tên thư mục mới"]') as HTMLInputElement;
  assert(input);
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(input, name);
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  await act(async () => { input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
}

test('folder plus creates nested folders, rename keeps ancestry, and confirmed deletion preserves contents', async () => {
  const { getStoredFolders } = await import('@/services/storage/storage');
  await mount('/library/private');
  const initialNoteCount = getStoredDocuments().length;
  await click(document.querySelector('button[aria-label="Tạo thư mục con trong Công việc"]'));
  await click(button('Tạo thư mục', document.querySelector('[role="menu"]')!));
  assert.equal(document.querySelector('[role="dialog"]'), null);
  assert(getStoredFolders().some(folder => folder.name === 'Thư mục mới' && folder.parentId === 'fld_work'));
  await nameNewFolder('Sprint A');
  const child = getStoredFolders().find(folder => folder.name === 'Sprint A')!;
  assert.equal(child.parentId, 'fld_work'); assert.equal(child.space, 'personal');
  assert.equal(getStoredDocuments().length, initialNoteCount);
  assert(document.querySelector(`[data-folder-id="fld_work"] [data-folder-id="${child.id}"]`));
  await click(document.querySelector('button[aria-label="Tạo thư mục con trong Sprint A"]'));
  await click(button('Tạo thư mục', document.querySelector('[role="menu"]')!));
  await nameNewFolder('Tasks');
  const grandchild = getStoredFolders().find(folder => folder.name === 'Tasks')!;
  assert.equal(grandchild.parentId, child.id);
  assert(document.querySelector(`[data-folder-id="${child.id}"] [data-folder-id="${grandchild.id}"]`));
  await click(document.querySelector('aside button[aria-label="Tùy chọn thư mục Tasks"]'));
  await click(document.querySelector('button[aria-label="Đổi tên thư mục Tasks"]'));
  await fillFolderName('Tasks renamed');
  assert.equal(getStoredFolders().find(folder => folder.id === grandchild.id)?.parentId, child.id);
  await click(button('Sprint A', document.querySelector('aside')!));
  assert(button('Tasks renamed', document.querySelector('main')!));
  await click(document.querySelector('main header button[aria-label="Tạo thư mục con trong Sprint A"]'));
  await click(button('Tạo tài liệu', document.querySelector('main')!));
  const noteId = decodeURIComponent(window.location.pathname.split('/').pop()!);
  assert.equal(getStoredDocuments().find(doc => doc.id === noteId)?.folderId, child.id);

  await click(document.querySelector('aside button[aria-label="Tùy chọn thư mục Sprint A"]'));
  await click(document.querySelector('button[aria-label="Xóa thư mục Sprint A"]'));
  const dialog = document.querySelector('[role="alertdialog"]')!;
  assert(dialog); assert(getStoredFolders().some(folder => folder.id === child.id));
  await click(button('Hủy', dialog));
  assert(getStoredFolders().some(folder => folder.id === child.id));
  await click(document.querySelector('aside button[aria-label="Tùy chọn thư mục Sprint A"]'));
  await click(document.querySelector('button[aria-label="Xóa thư mục Sprint A"]'));
  await click(button('Xóa thư mục', document.querySelector('[role="alertdialog"]')!));
  assert(!getStoredFolders().some(folder => folder.id === child.id));
  assert.equal(getStoredFolders().find(folder => folder.id === grandchild.id)?.parentId, 'fld_work');
  assert.equal(getStoredDocuments().find(doc => doc.id === noteId)?.folderId, 'fld_work');
  assert.equal(getStoredDocuments().length, initialNoteCount + 1);
  await mount(`/folders/${grandchild.id}`);
  assert.equal(heading(), 'Tasks renamed');
  assert(document.querySelector(`[data-folder-id="fld_work"] [data-folder-id="${grandchild.id}"]`));
});

test('folder deletion can be canceled by X or Escape; deleting the active root navigates to its space', async () => {
  const { getStoredFolders } = await import('@/services/storage/storage');
  await mount('/folders/fld_work');
  await click(document.querySelector('aside button[aria-label="Tùy chọn thư mục Công việc"]'));
  await click(document.querySelector('button[aria-label="Xóa thư mục Công việc"]'));
  await click(document.querySelector('button[aria-label="Đóng xác nhận xóa thư mục"]'));
  assert(getStoredFolders().some(folder => folder.id === 'fld_work'));
  await click(document.querySelector('aside button[aria-label="Tùy chọn thư mục Công việc"]'));
  await click(document.querySelector('button[aria-label="Xóa thư mục Công việc"]'));
  await act(async () => { window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
  assert(!document.querySelector('[role="alertdialog"]'));
  assert(getStoredFolders().some(folder => folder.id === 'fld_work'));
  const originalCount = getStoredDocuments().length;
  await click(document.querySelector('aside button[aria-label="Tùy chọn thư mục Công việc"]'));
  await click(document.querySelector('button[aria-label="Xóa thư mục Công việc"]'));
  await click(button('Xóa thư mục', document.querySelector('[role="alertdialog"]')!));
  assert.equal(window.location.pathname, '/library/private');
  assert(!getStoredFolders().some(folder => folder.id === 'fld_work'));
  assert(!getStoredDocuments().some(doc => doc.folderId === 'fld_work'));
  assert.equal(getStoredDocuments().length, originalCount);
});

test('immediate folder creation keeps saved defaults on Escape and avoids duplicate sibling names', async () => {
  const { getStoredFolders } = await import('@/services/storage/storage');
  await mount('/library/private');
  await click(document.querySelector('button[aria-label="Tạo thư mục con trong Công việc"]'));
  await click(button('Tạo thư mục', document.querySelector('[role="menu"]')!));
  const firstInput = document.querySelector('input[aria-label="Tên thư mục mới"]') as HTMLInputElement;
  assert.equal(firstInput, document.activeElement);
  assert.equal(firstInput.value, 'Thư mục mới');
  await act(async () => { firstInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
  assert(getStoredFolders().some(folder => folder.parentId === 'fld_work' && folder.name === 'Thư mục mới'));
  await click(document.querySelector('button[aria-label="Tạo thư mục con trong Công việc"]'));
  await click(button('Tạo thư mục', document.querySelector('[role="menu"]')!));
  const secondInput = document.querySelector('input[aria-label="Tên thư mục mới"]') as HTMLInputElement;
  assert.equal(secondInput.value, 'Thư mục mới 2');
  await act(async () => { secondInput.blur(); });
  assert.equal(document.querySelector('input[aria-label="Tên thư mục mới"]'), null);
  assert(getStoredFolders().some(folder => folder.parentId === 'fld_work' && folder.name === 'Thư mục mới 2'));
  await mount('/library/private');
  assert.equal(button('Thư mục mới', document.querySelector('aside')!), undefined);
  await click(document.querySelector('aside [aria-label="Mở thư mục Công việc"]'));
  assert(button('Thư mục mới', document.querySelector('aside')!));
  assert(button('Thư mục mới 2', document.querySelector('aside')!));
});

test('clicking tab Của tôi highlights it and plus creates a note at the top outside folders', async () => {
  await mount('/company');
  assert.equal(document.getElementById('space-tab-company')?.getAttribute('aria-selected'), 'true');
  await click(document.getElementById('space-tab-personal'));
  assert.equal(document.getElementById('space-tab-personal')?.getAttribute('aria-selected'), 'true');
  assert.equal(window.location.pathname, '/private');

  const personalPanel = document.getElementById('space-panel-personal')!;
  assert.equal(personalPanel.querySelector('[data-unclassified-space]'), null);
  const createNoteButton = personalPanel.querySelector('button[title="Tạo ghi chú mới"]')!;
  await click(createNoteButton);
  await click(button('Tạo tài liệu', personalPanel));

  const workFolder = personalPanel.querySelector('[data-folder-id="fld_work"]')!;
  assert(workFolder, 'Expected folder fld_work to exist');
  const noteTextElement = Array.from(personalPanel.querySelectorAll('span')).find(el => el.textContent === 'Ghi chú mới');
  assert(noteTextElement, 'Expected new note to be rendered in personal panel');
  const noteItem = noteTextElement.closest('[data-sidebar-document]')!;
  assert.equal(noteItem.parentElement?.firstElementChild, noteItem);
  assert(workFolder.compareDocumentPosition(noteItem) & Node.DOCUMENT_POSITION_PRECEDING, 'Expected new note to appear above folder Công việc');
});

test('both sidebars omit unclassified folders and place new notes at the top above folders', async () => {
  for (const useNewSidebar of [false, true]) {
    layoutConfig.useSidebar2 = useNewSidebar;
    try {
      for (const space of ['personal', 'company'] as const) {
        await mount(space === 'personal' ? '/private' : '/company');
        const panel = document.querySelector(`[data-space-panel="${space}"]`)!;
        assert.equal(panel.querySelector('[data-unclassified-space]'), null);
        assert.equal(panel.textContent?.includes('Chưa phân loại'), false);

        const before = new Set(getStoredDocuments().map(doc => doc.id));
        await click(panel.querySelector(`button[title="${space === 'personal' ? 'Tạo ghi chú mới' : 'Tạo tài liệu công ty mới'}"]`));
        assert.equal(getStoredDocuments().filter(doc => !before.has(doc.id)).length, 0, 'Opening the menu must not create a document');
        assert(button('Tạo thư mục', panel));
        await click(button('Tạo tài liệu', panel));
        const created = getStoredDocuments().find(doc => !before.has(doc.id))!;
        assert(created);
        assert.equal(created.space, space);
        assert.equal(created.folderId, null);

        const listContainer = panel.querySelector('[data-folder-id]')!.parentElement!;
        assert.equal(listContainer.firstElementChild?.getAttribute('data-sidebar-document'), created.id);

        const { getStoredFolders } = await import('@/services/storage/storage');
        const previousFolders = new Set(getStoredFolders().map(folder => folder.id));
        await click(panel.querySelector(`button[title="${space === 'personal' ? 'Tạo ghi chú mới' : 'Tạo tài liệu công ty mới'}"]`));
        await click(button('Tạo thư mục', panel));
        const newFolder = getStoredFolders().find(folder => !previousFolders.has(folder.id))!;
        assert(newFolder);
        assert.equal(newFolder.space, space);
        assert.equal(newFolder.parentId ?? null, null);
        await nameNewFolder(`Thư mục đầu ${space} ${useNewSidebar ? '2' : '1'}`);
        const folderNodes = Array.from(listContainer.children).filter(el => el.hasAttribute('data-folder-id'));
        assert.equal(folderNodes[0]?.getAttribute('data-folder-id'), newFolder.id);
        assert.equal(panel.querySelector('[data-folder-id] .lucide-grip-vertical'), null);
        assert.equal(folderNodes[1]?.firstElementChild?.getAttribute('draggable'), 'true');
      }
    } finally { layoutConfig.useSidebar2 = false; }
  }
  await mount('/library/private');
  assert(!document.querySelector('aside')!.textContent?.includes('Gần đây'));
  assert.equal(document.querySelector('aside [aria-label="Danh sách gần đây"]'), null);
});

test('highlighting text does not auto-open EditTextDialog and right-clicking selection or cursor opens it', async () => {
  const initialDoc = getStoredDocuments().find(doc => doc.id === 'doc_week_plan')!;
  await mount(`/documents/${initialDoc.id}`);
  const textarea = document.querySelector('#document-editor-container textarea') as HTMLTextAreaElement;
  assert(textarea, 'Expected at least one textarea in document editor');
  assert(textarea.value.length >= 7, 'Expected textarea to contain initial document text');
  textarea.style.fontSize = '19px';
  const formatMenu = () => document.querySelector('[aria-label="Định dạng văn bản"]');

  // Highlighting with mouse or keyboard must NOT auto-open EditTextDialog
  await act(async () => {
    textarea.focus();
    textarea.setSelectionRange(0, 7);
    textarea.dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true }));
  });
  assert.equal(formatMenu(), null, 'Mouse highlighting must not auto-open EditTextDialog');
  await act(async () => {
    textarea.setSelectionRange(0, 6);
    textarea.dispatchEvent(new window.KeyboardEvent('keyup', { bubbles: true, key: 'ArrowLeft', shiftKey: true }));
  });
  assert.equal(formatMenu(), null, 'Keyboard highlighting must not auto-open EditTextDialog');

  // Right-click on highlighted text opens EditTextDialog
  await act(async () => {
    textarea.dispatchEvent(new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 160 }));
  });
  const dialog = formatMenu()!;
  assert(dialog, 'Right-clicking highlighted text must open EditTextDialog');
  assert.equal(textarea.selectionStart, 0);
  assert.equal(textarea.selectionEnd, 6);
  assert.equal(dialog.querySelector('input[placeholder="Tìm kiếm hành động…"]'), null);
  assert.equal((dialog.querySelector('[aria-label="Cỡ chữ"]') as HTMLSelectElement).value, '19');
  assert(!dialog.textContent?.includes('Tự động'));
  textarea.style.fontSize = '';
  assert(dialog.textContent?.includes('Định dạng'));
  assert(dialog.textContent?.includes('Màu'));
  for (const removed of ['Sao chép liên kết', 'Di chuyển đến', 'Bình luận', 'Đề xuất chỉnh sửa', 'Hỏi AI', 'Kỹ năng', 'Lần chỉnh sửa gần nhất', '7 ký tự']) assert(!dialog.textContent?.includes(removed));
  assert(dialog.textContent?.includes('Sao chép'));
  assert(dialog.textContent?.includes('Xóa'));
  // Submenu is closed initially; clicking 'Định dạng' opens menu cấp 2 side-by-side
  const turnIntoBtn = Array.from(dialog.querySelectorAll('button')).find((b) => b.textContent?.includes('Định dạng'));
  assert(turnIntoBtn, 'Expected Định dạng button in menu cấp 1');
  await act(async () => {
    turnIntoBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  });
  assert(dialog.textContent?.includes('Đề mục 1'));
  assert(!dialog.textContent?.includes('Danh sách có dấu đầu dòng'));
  for (const label of ['Văn bản', 'Đề mục 1', 'Đề mục 2', 'Đề mục 3', 'Đề mục 4']) assert(dialog.textContent?.includes(label));
  assert(!dialog.textContent?.includes('Trang trong'));

  for (const label of ['Đậm', 'Nghiêng', 'Gạch chân']) {
    await click(dialog.querySelector(`[aria-label="${label}"]`));
    assert.equal(dialog.querySelector(`[aria-label="${label}"]`)?.getAttribute('aria-pressed'), 'true');
  }
  for (const [label, value] of [['Font chữ', 'Georgia'], ['Cỡ chữ', '24']]) {
    const select = dialog.querySelector(`[aria-label="${label}"]`) as HTMLSelectElement;
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value')!.set!.call(select, value);
      select.dispatchEvent(new window.Event('change', { bubbles: true }));
    });
    assert.equal(select.value, value);
  }
  const formatted = textarea.parentElement!;
  assert.equal(formatted.style.fontWeight, '700');
  assert.equal(formatted.style.fontFamily, 'Georgia');
  assert.equal(formatted.style.fontSize, '24px');
  assert.equal(formatted.style.fontStyle, 'italic');
  assert.equal(formatted.style.textDecoration, 'underline');

  // Text alignment button next to Underline supports left, center, right, and justify
  for (const [label, expectedAlign] of [['Căn giữa', 'center'], ['Căn phải', 'right'], ['Căn đều 2 bên', 'justify'], ['Căn trái', 'left']] as const) {
    await click(dialog.querySelector('button[aria-label="Căn lề"]'));
    await click(button(label, dialog.querySelector('[aria-label="Chọn căn lề"]')!));
    assert.equal(formatted.style.textAlign, expectedAlign);
  }

  // Pressing Escape closes EditTextDialog; placing cursor without selection and right-clicking opens it again
  await act(async () => {
    textarea.dispatchEvent(new window.KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }));
  });
  assert.equal(formatMenu(), null, 'Pressing Escape must close EditTextDialog');
  await act(async () => {
    textarea.focus();
    textarea.setSelectionRange(2, 2);
    textarea.dispatchEvent(new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 140, clientY: 180 }));
  });
  assert(formatMenu(), 'Right-clicking at cursor position without text highlight must open EditTextDialog');
  await act(async () => {
    textarea.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, button: 0, detail: 1 }));
  });
  assert.equal(formatMenu(), null, 'Clicking outside EditTextDialog must close it');
});

test('folder and document drag and drop updates hierarchy and persists to storage', async () => {
  const { getStoredFolders, saveStoredFolders } = await import('@/services/storage/storage');
  await mount('/library/private');

  // Verify initial state: fld_personal and fld_work are roots
  let folders = getStoredFolders();
  const personalFolder = folders.find(f => f.id === 'fld_personal')!;
  const workFolder = folders.find(f => f.id === 'fld_work')!;
  assert.equal(personalFolder.parentId, undefined);
  assert.equal(workFolder.parentId, undefined);

  // 1. Simulate dragging fld_personal onto fld_work row
  const workFolderRow = document.querySelector('[data-folder-id="fld_work"] > div')!;
  assert(workFolderRow, 'Expected fld_work row to exist');

  const createDragEvent = (type: string, data: Record<string, string>) => {
    const event = new window.Event(type, { bubbles: true, cancelable: true });
    Object.assign(event, {
      dataTransfer: {
        data,
        getData: (key: string) => data[key] || '',
        setData: (key: string, val: string) => { data[key] = val; },
        dropEffect: 'move',
        effectAllowed: 'move',
      },
    });
    return event;
  };

  await act(async () => {
    workFolderRow.dispatchEvent(createDragEvent('drop', {
      'text/plain': 'folder:fld_personal',
      'text/folder-id': 'fld_personal',
      'application/x-folder-id': 'fld_personal',
    }));
  });

  // Verify fld_personal is now a child of fld_work
  folders = getStoredFolders();
  const updatedPersonal = folders.find(f => f.id === 'fld_personal')!;
  assert.equal(updatedPersonal.parentId, 'fld_work', 'Expected fld_personal to be nested under fld_work');

  // 2. Simulate dragging fld_personal onto root drop area (GHI CHÉP CỦA TÔI)
  const rootPanel = document.querySelector('[data-space-panel="personal"]')!;
  assert(rootPanel, 'Expected data-space-panel="personal" to exist');

  await act(async () => {
    rootPanel.dispatchEvent(createDragEvent('drop', {
      'text/plain': 'folder:fld_personal',
      'text/folder-id': 'fld_personal',
      'application/x-folder-id': 'fld_personal',
    }));
  });

  // Verify fld_personal is promoted back to root (parentId: null)
  folders = getStoredFolders();
  assert.equal(folders.find(f => f.id === 'fld_personal')?.parentId, null, 'Expected fld_personal to be restored to root');

  // 3. Simulate dragging a document onto fld_work folder row
  const { getStoredDocuments } = await import('@/services/storage/storage');
  let docs = getStoredDocuments();
  const testDoc = docs.find(d => !d.isTrash)!;
  assert(testDoc, 'Expected an active document to exist');

  await act(async () => {
    workFolderRow.dispatchEvent(createDragEvent('drop', {
      'text/plain': `doc:${testDoc.id}`,
      'text/document-id': testDoc.id,
      'application/x-doc-id': testDoc.id,
    }));
  });

  docs = getStoredDocuments();
  assert.equal(docs.find(d => d.id === testDoc.id)?.folderId, 'fld_work', 'Expected the document to be moved into fld_work');
});

test('scrolling to bottom of block editor automatically adds bottom whitespace and clicking it focuses a new line', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const docs = getStoredDocuments().filter(doc => !doc.isTrash);
  const firstDoc = {
    ...docs[0],
    id: 'scroll-whitespace-doc',
    blocks: [{ id: 'blk-last-text', type: 'paragraph' as const, content: 'Dòng cuối cùng' }],
  };
  const secondDoc = { ...docs[1], id: 'scroll-whitespace-doc-2' };
  saveStoredDocuments([firstDoc, secondDoc]);
  await mount('/documents/scroll-whitespace-doc');

  const spacer = document.querySelector<HTMLDivElement>('[data-editor-bottom-spacer]')!;
  const scrollContainer = spacer.parentElement!.parentElement as HTMLDivElement;
  assert.equal(spacer.style.minHeight, '120px');

  Object.defineProperty(scrollContainer, 'clientHeight', { configurable: true, value: 600 });
  Object.defineProperty(scrollContainer, 'scrollHeight', { configurable: true, value: 1200 });
  Object.defineProperty(scrollContainer, 'scrollTop', { configurable: true, writable: true, value: 580 });

  await act(async () => {
    scrollContainer.dispatchEvent(new window.Event('scroll', { bubbles: true }));
  });
  assert.equal(spacer.style.minHeight, '330px');

  Object.defineProperty(scrollContainer, 'scrollHeight', { configurable: true, value: 1410 });
  scrollContainer.scrollTop = 800;
  await act(async () => {
    scrollContainer.dispatchEvent(new window.Event('scroll', { bubbles: true }));
  });
  assert.equal(spacer.style.minHeight, '540px');

  const initialBlocks = document.querySelectorAll('[data-block-id]').length;
  await click(spacer);
  assert.equal(document.querySelectorAll('[data-block-id]').length, initialBlocks + 1);
  assert.equal(document.activeElement, document.querySelectorAll('[data-block-id] textarea')[initialBlocks]);

  await mount('/documents/scroll-whitespace-doc-2');
  assert.equal(document.querySelector<HTMLDivElement>('[data-editor-bottom-spacer]')!.style.minHeight, '120px');
});

test('creating a new document focuses its title and pressing Enter saves immediately and moves to content', async () => {
  const existing = getStoredDocuments().find(doc => !doc.isTrash)!;
  await mount(`/documents/${existing.id}`);
  assert.equal(document.querySelector<HTMLElement>('aside')!.style.width, '320px');
  assert.notEqual(document.activeElement, document.querySelector('textarea[placeholder="Tiêu đề trang..."]'));

  assert.equal(document.querySelector('aside button[title="Hỏi AI"]'), null);
  assert.equal(document.querySelector('aside button[title="Tạo thư mục"]')?.textContent?.trim(), 'Tạo thư mục');

  await click(document.querySelector('aside button[title="Thao tác nhanh khác"]'));
  const sidebarQuickMenu = document.querySelector('#quick-action-dialog')!;
  assert.deepEqual(
    Array.from(sidebarQuickMenu.querySelectorAll('button:not([aria-label="Đóng thao tác nhanh"])')).map((btn) => btn.textContent?.trim()),
    ['Ghi chú', 'Biên bản cuộc họp', 'Kế hoạch tuần', 'Tạo mẫu Excel', 'Sơ đồ tư duy']
  );
  await click(button('Kế hoạch tuần', sidebarQuickMenu));
  assert.equal(document.querySelector('#quick-action-dialog'), null);
  assert(getStoredDocuments().some((doc) => doc.title === 'Kế hoạch tuần'));

  // Creating folder directly from top header button "Tạo thư mục"
  const { getStoredFolders } = await import('@/services/storage/storage');
  const folderCountBefore = getStoredFolders().length;
  await click(document.querySelector('aside button[title="Tạo thư mục"]'));
  assert.equal(getStoredFolders().length, folderCountBefore + 1);

  await click(document.querySelector('aside button[title="Tạo tài liệu"]'));
  const titleInput = document.querySelector<HTMLTextAreaElement>('textarea[placeholder="Tiêu đề trang..."]')!;
  assert.equal(document.activeElement, titleInput);
  assert.equal(titleInput.selectionStart, 0);
  assert.equal(titleInput.selectionEnd, 'Ghi chú mới'.length);

  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(titleInput, 'Kế hoạch quý 4');
    titleInput.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  await act(async () => {
    titleInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  });

  const newDocId = decodeURIComponent(window.location.pathname.split('/').pop()!);
  assert.equal(getStoredDocuments().find(doc => doc.id === newDocId)?.title, 'Kế hoạch quý 4');
  assert(document.querySelector('aside')?.textContent?.includes('Kế hoạch quý 4'));
  assert.equal(document.activeElement, document.querySelector('#document-editor-container textarea'));
});

test('callout block renders lightbulb icon and prominent border', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'callout-test', blocks: [
    { id: 'callout-legacy', type: 'callout', content: 'Đây là khung chú thích mẫu', properties: { calloutType: 'info' } },
    { id: 'callout-input', type: 'paragraph', content: '' },
  ] }]);
  await mount('/documents/callout-test');

  const legacyCallout = document.querySelector('[data-block-id="callout-legacy"] [data-callout-box]')!;
  assert(legacyCallout);
  assert(legacyCallout.className.includes('border-[var(--ui-border-strong)]'));
  assert(legacyCallout.className.includes('border-[1.5px]'));
  assert.equal(legacyCallout.querySelector('span[aria-hidden="true"]')?.textContent, '💡');
  assert.equal(legacyCallout.querySelector('.lucide-sparkles'), null);

  const input = document.querySelector<HTMLTextAreaElement>('[data-block-id="callout-input"] textarea')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(input, '/');
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  await click(document.querySelector('button[data-slash-command-title="Khung chú thích"]'));

  const newCallout = document.querySelector('[data-block-id="callout-input"] [data-callout-box]')!;
  assert(newCallout);
  assert.equal(newCallout.querySelector('span[aria-hidden="true"]')?.textContent, '💡');
  await mount('/library/private');
  assert.equal(getStoredDocuments().find(doc => doc.id === 'callout-test')?.blocks[1].properties?.calloutIcon, '💡');
});

test('sidebar footer buttons render icons only with hover tooltips in both sidebars', async () => {
  for (const useNewSidebar of [false, true]) {
    layoutConfig.useSidebar2 = useNewSidebar;
    try {
      await mount('/private');
      const sidebar = document.querySelector('aside')!;
      for (const [label, path] of [['Mẫu ghi chú', '/templates'], ['Thư viện', '/library/all'], ['Thùng rác', '/trash']] as const) {
        const btn = sidebar.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
        assert(btn, `Expected footer button ${label}`);
        assert.equal(btn.getAttribute('title'), null, 'Footer buttons should rely on a single custom hover tooltip without native title duplication');
        const labelSpan = btn.querySelector('.sr-only');
        assert.equal(labelSpan?.textContent, label);
        const tooltip = btn.parentElement?.querySelector('[role="tooltip"]');
        assert.equal(tooltip?.textContent, label);
        assert(tooltip?.className.includes('opacity-0'));
        assert(tooltip?.className.includes('group-hover/footer-item:opacity-100'));
        assert(!tooltip?.className.includes('group-focus-within'), 'Tooltip must hide when unhovered even if clicked button keeps focus');
        await click(btn);
        assert.equal(window.location.pathname, path);
      }

      const trashWrapper = sidebar.querySelector('button[aria-label="Thùng rác"]')!.parentElement!;
      const quickNoteBtn = sidebar.querySelector<HTMLButtonElement>('button[aria-label="Quick Note"]')!;
      assert(quickNoteBtn, 'Expected Quick Note footer button');
      assert.equal(trashWrapper.nextElementSibling, quickNoteBtn.parentElement, 'Quick Note should sit right after Thùng rác');
      assert.equal(quickNoteBtn.getAttribute('title'), null);
      assert(quickNoteBtn.querySelector('.lucide-pencil'));
      assert.equal(quickNoteBtn.querySelector('.sr-only')?.textContent, 'Quick Note');
      const quickNoteTooltip = quickNoteBtn.parentElement?.querySelector('[role="tooltip"]');
      assert(quickNoteTooltip?.textContent?.includes('Quick Note'));
      assert(quickNoteTooltip?.textContent?.includes('Ctrl + /'));
      assert(quickNoteTooltip?.className.includes('opacity-0'));
      assert(quickNoteTooltip?.className.includes('group-hover/footer-item:opacity-100'));
      assert(!quickNoteTooltip?.className.includes('group-focus-within'));
    } finally { layoutConfig.useSidebar2 = false; }
  }
});

test('sidebar Quick Note button toggles the dialog open and closed in both variants', async () => {
  for (const variant of ['1', '2']) {
    memoryStorage.setItem('misa_sidebar_variant', variant);
    await mount('/private');
    const trigger = document.querySelector('aside button[aria-label="Quick Note"]')!;
    assert.equal(document.querySelector('[data-quick-note-modal]'), null);
    await click(trigger);
    assert(document.querySelector('[data-quick-note-modal]'));
    await click(trigger);
    assert.equal(document.querySelector('[data-quick-note-modal]'), null);
    await click(trigger);
    assert(document.querySelector('[data-quick-note-modal]'));
  }
});

test('Quick Note defaults to editor, avoids saving empty drafts, and switches cleanly between editor and recent notes', async () => {
  const { getStoredQuickNotes } = await import('@/features/quick-notes/utils/quickNotes');
  const typeValue = async (el: HTMLInputElement | HTMLTextAreaElement, value: string) => {
    const proto = el instanceof window.HTMLTextAreaElement
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
    await act(async () => {
      Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value);
      el.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  };

  for (const useNewSidebar of [false, true]) {
    memoryStorage.clear();
    layoutConfig.useSidebar2 = useNewSidebar;
    try {
      await mount('/private');
      await click(document.querySelector('aside button[aria-label="Quick Note"]'));
      let modal = document.querySelector<HTMLElement>('[data-quick-note-modal]')!;
      assert(modal, 'Quick Note modal should open');
      assert.equal(modal.dataset.quickNoteView, 'editor', 'Must open directly into level 2 Note Editor');
      assert.equal(getStoredQuickNotes().length, 0, 'Must not save an empty record on open');

      // Back to Recent Notes without typing -> still zero records + empty state + Level 1 layout checks.
      await click(modal.querySelector('button[aria-label="Quay lại ghi chú gần đây"]'));
      modal = document.querySelector<HTMLElement>('[data-quick-note-modal]')!;
      assert.equal(modal.dataset.quickNoteView, 'recent');
      assert.equal(getStoredQuickNotes().length, 0);
      assert(modal.textContent?.includes('Ghi chú nhanh'));
      assert(modal.textContent?.includes('Chưa có ghi chú nhanh nào'));
      assert(button('Tạo mới', modal));
      // No close X button in level 1 header; uses fixed bottom footer ("Đóng menu" / "esc").
      assert.equal(modal.querySelector('button[aria-label="Đóng ghi chú nhanh"]'), null);
      const closeFooter = button('Đóng menu', modal) || Array.from(modal.querySelectorAll('button')).find(el => el.textContent?.includes('Đóng menu'))!;
      assert(closeFooter);
      assert(closeFooter.textContent?.includes('esc'));

      // Escape in Recent Notes closes Quick Note.
      await act(async () => {
        window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      });
      assert.equal(document.querySelector('[data-quick-note-modal]'), null);

      // Ctrl + / opens directly into Editor even after previous view was Recent Notes.
      await act(async () => {
        window.dispatchEvent(new window.KeyboardEvent('keydown', { key: '/', code: 'Slash', ctrlKey: true, bubbles: true, cancelable: true }));
      });
      modal = document.querySelector<HTMLElement>('[data-quick-note-modal]')!;
      assert.equal(modal.dataset.quickNoteView, 'editor');

      // Type Note 1 and test toolbar + Escape priority inside Editor.
      const firstBlockTextarea = () => document.querySelector<HTMLTextAreaElement>('[data-quick-note-modal] [data-block-id] textarea')!;
      assert.equal(document.activeElement, firstBlockTextarea(), 'Empty editor must focus the content input ready for immediate typing');
      await typeValue(firstBlockTextarea(), 'Ghi chú đầu tiên');

      // Escape in Editor opens/closes slash menu without closing modal or wiping text.
      await typeValue(firstBlockTextarea(), '/');
      assert(document.querySelector('[role="dialog"][aria-label="Chèn tiện ích nhanh"]'));
      await act(async () => {
        window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      });
      assert.equal(document.querySelector('[role="dialog"][aria-label="Chèn tiện ích nhanh"]'), null);
      assert(document.querySelector('[data-quick-note-modal]'), 'Escape in Editor must not close modal');
      await typeValue(firstBlockTextarea(), 'Ghi chú đầu tiên');

      // Press Escape with no inner popover open -> flushes safely without discarding content.
      await act(async () => {
        window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      });
      assert(document.querySelector('[data-quick-note-modal]'));
      assert.equal(getStoredQuickNotes().length, 1);

      // Go back via < -> Note 1 appears selected in Recent Notes.
      await click(modal.querySelector('button[aria-label="Quay lại ghi chú gần đây"]'));
      assert.equal(modal.dataset.quickNoteView, 'recent');
      const note1 = getStoredQuickNotes()[0];
      assert.equal(modal.querySelector(`[data-quick-note-item="${note1.id}"]`)?.getAttribute('data-selected'), 'true');

      // Click "Tạo mới" -> empty Editor without overwriting Note 1.
      await click(button('Tạo mới', modal));
      assert.equal(modal.dataset.quickNoteView, 'editor');
      const titleInput = modal.querySelector<HTMLInputElement>('input[aria-label="Tiêu đề ghi chú nhanh"]')!;
      assert.equal(titleInput.value, '');
      assert.equal(firstBlockTextarea().value, '');
      assert.equal(getStoredQuickNotes()[0].blocks[0].content, 'Ghi chú đầu tiên');

      await typeValue(titleInput, 'Kế hoạch tuần 46');
      await typeValue(firstBlockTextarea(), 'Cập nhật lô hàng');
      // Convert active block using toolbar Checklist & Text formatting & Color.
      await click(modal.querySelector('button[aria-label="Danh sách việc cần làm"]'));
      assert(modal.querySelector('[data-list-kind="checklist"]'));
      await click(modal.querySelector('button[aria-label="Định dạng văn bản"]'));
      await click(modal.querySelector('button[aria-label="Đậm"]'));
      await click(modal.querySelector('button[aria-label="Quay lại ghi chú gần đây"]'));

      assert.equal(getStoredQuickNotes().length, 2, 'Two distinct quick notes should be saved');

      // Search filters by title and content; empty search state works; clear restores all.
      const searchInput = modal.querySelector<HTMLInputElement>('input[placeholder="Tìm ghi chú..."]')!;
      await typeValue(searchInput, 'lô hàng');
      await act(async () => { await new Promise((resolve) => setTimeout(resolve, 230)); });
      assert.equal(modal.querySelectorAll('[data-quick-note-item]').length, 1);
      assert(modal.textContent?.includes('Kế hoạch tuần 46'));

      await typeValue(searchInput, 'từ khóa không khớp');
      await act(async () => { await new Promise((resolve) => setTimeout(resolve, 230)); });
      assert(modal.textContent?.includes('Không tìm thấy ghi chú phù hợp'));
      await click(modal.querySelector('button[aria-label="Xóa tìm kiếm"]'));

      // Clicking (...) on Note 1 must NOT open Editor; Pin option must be absent; test Escape & Rename.
      const menuBtn = modal.querySelector(`button[aria-label="Tùy chọn ghi chú Ghi chú đầu tiên"]`)!;
      await click(menuBtn);
      assert.equal(modal.dataset.quickNoteView, 'recent', 'Clicking item (...) button must not open editor');
      assert.equal(button('Ghim ghi chú'), undefined, 'Pin option must be removed from item menu');
      assert.equal(button('Bỏ ghim'), undefined, 'Unpin option must be removed from item menu');
      assert(button('Sao chép nội dung'), 'Copy formatted option should appear in item menu');
      await act(async () => {
        window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      });
      assert(document.querySelector('[data-quick-note-modal]'), 'Escape from item menu must only close the menu');

      // Rename Note 1 (and check RenameDialog Escape doesn't close QuickNoteModal).
      await click(modal.querySelector(`button[aria-label="Tùy chọn ghi chú Ghi chú đầu tiên"]`));
      await click(button('Đổi tên'));
      const renameInput = document.querySelector<HTMLInputElement>('input[aria-label="Tên ghi chú"]')!;
      assert(renameInput);
      await act(async () => {
        window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      });
      assert.equal(document.querySelector('[role="dialog"][aria-label="Đặt lại tên ghi chú"]'), null);
      assert(document.querySelector('[data-quick-note-modal]'), 'Closing RenameDialog must keep QuickNoteModal open');

      await click(modal.querySelector(`button[aria-label="Tùy chọn ghi chú Ghi chú đầu tiên"]`));
      await click(button('Đổi tên'));
      await typeValue(document.querySelector<HTMLInputElement>('input[aria-label="Tên ghi chú"]')!, 'Ghi chú đã đổi tên');
      await click(button('Lưu'));
      assert.equal(getStoredQuickNotes().find(n => n.id === note1.id)?.title, 'Ghi chú đã đổi tên');

      // Open Note 2 ("Kế hoạch tuần 46") -> loads correctly without creating duplicate records.
      const note2 = getStoredQuickNotes().find(n => n.title === 'Kế hoạch tuần 46')!;
      await click(modal.querySelector(`[data-quick-note-item="${note2.id}"]`));
      assert.equal(modal.dataset.quickNoteView, 'editor');
      assert.equal(modal.querySelector<HTMLInputElement>('input[aria-label="Tiêu đề ghi chú nhanh"]')?.value, 'Kế hoạch tuần 46');
      assert(modal.querySelector('[data-list-kind="checklist"]'));
      assert.equal(getStoredQuickNotes().length, 2);

      // Maximize & restore without breaking dialog.
      await click(modal.querySelector('button[aria-label="Phóng to"]'));
      assert(modal.className.includes('max-w-[820px]'));
      await click(modal.querySelector('button[aria-label="Thu nhỏ"]'));
      assert(modal.className.includes('max-w-[460px]'));

      // Promote Quick Note into workspace ("Lưu vào Ghi chép của tôi").
      const docsBeforePromote = getStoredDocuments().length;
      await click(modal.querySelector('button[aria-label="Tùy chọn ghi chú"]'));
      await click(button('Lưu vào Ghi chép của tôi'));
      assert.equal(getStoredDocuments().length, docsBeforePromote + 1);
      assert(getStoredDocuments().some(doc => doc.space === 'personal' && doc.folderId === null && doc.title === 'Kế hoạch tuần 46'));

      // Deleting the currently open note clears activeNoteId and goes cleanly back to Recent Notes.
      await click(modal.querySelector('button[aria-label="Tùy chọn ghi chú"]'));
      await click(button('Xóa ghi chú'));
      assert.equal(modal.dataset.quickNoteView, 'recent');
      assert.equal(getStoredQuickNotes().length, 1);

      // Close via "Đóng menu", then Ctrl + / opens fresh blank Editor (not deleted Note 2).
      await click(Array.from(modal.querySelectorAll('button')).find(el => el.textContent?.includes('Đóng menu'))!);
      assert.equal(document.querySelector('[data-quick-note-modal]'), null);
      await act(async () => {
        window.dispatchEvent(new window.KeyboardEvent('keydown', { key: '/', code: 'Slash', ctrlKey: true, bubbles: true, cancelable: true }));
      });
      modal = document.querySelector<HTMLElement>('[data-quick-note-modal]')!;
      assert.equal(modal.dataset.quickNoteView, 'editor');
      assert.equal(modal.querySelector<HTMLInputElement>('input[aria-label="Tiêu đề ghi chú nhanh"]')?.value, '');
    } finally { layoutConfig.useSidebar2 = false; }
  }
});

test('Quick Note prevents autosave race conditions and preserves content on failed saves', async () => {
  const { QuickNoteModal } = await import('@/features/quick-notes/components/QuickNoteModal');
  const { createRoot: makeRoot } = await import('react-dom/client');

  let stored: import('@/types').QuickNote[] = [];
  const pendingSaves: Array<{ note: import('@/types').QuickNote; resolve: () => void; reject: (err: Error) => void }> = [];
  let shouldReject = false;

  const controlledSave = (note: import('@/types').QuickNote) =>
    new Promise<import('@/types').QuickNote>((resolve, reject) => {
      if (shouldReject) {
        reject(new Error('Lỗi kết nối máy chủ'));
        return;
      }
      pendingSaves.push({
        note,
        resolve: () => {
          const idx = stored.findIndex(item => item.id === note.id);
          if (idx >= 0) stored[idx] = note; else stored = [note, ...stored];
          resolve(note);
        },
        reject,
      });
    });

  if (root) await act(async () => root!.unmount());
  const host = document.getElementById('root')!;
  root = makeRoot(host);
  await act(async () => {
    root!.render(
      <QuickNoteModal
        isOpen={true}
        onClose={() => {}}
        loadNotes={async () => stored}
        saveNote={controlledSave}
        autosaveDelayMs={80}
      />
    );
  });
  // Allow async initial load to settle.
  await act(async () => { await new Promise(r => setTimeout(r, 10)); });

  const typeBlock = async (val: string) => {
    const textarea = document.querySelector<HTMLTextAreaElement>('[data-quick-note-modal] [data-block-id] textarea')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(textarea, val);
      textarea.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  };

  // Trigger save V1 (slow, unresolved), then rapidly edit V2 and flush.
  await typeBlock('Phiên bản V1');
  await act(async () => { await new Promise(r => setTimeout(r, 110)); });
  assert.equal(pendingSaves.length, 1);

  await typeBlock('Phiên bản V2');
  const backBtn = document.querySelector<HTMLButtonElement>('[data-quick-note-modal] button[aria-label="Quay lại ghi chú gần đây"]')!;
  await act(async () => {
    backBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  });
  assert.equal(pendingSaves.length, 2);

  // Resolve newer V2 first, then reject stale V1 late -> V2 must survive with no error banner!
  await act(async () => {
    pendingSaves[1].resolve();
    pendingSaves[0].reject(new Error('Stale V1 timeout'));
    await new Promise(r => setTimeout(r, 10));
  });

  const modal = document.querySelector<HTMLElement>('[data-quick-note-modal]')!;
  assert.equal(modal.dataset.quickNoteView, 'recent');
  assert.equal(stored.length, 1);
  assert.equal(stored[0].blocks[0].content, 'Phiên bản V2');
  assert.equal(document.querySelector('[data-quick-note-modal] [role="alert"]'), null);

  // Now simulate failing save -> must show error alert and preserve unsaved edits in Editor.
  await click(button('Tạo mới', modal));
  shouldReject = true;
  await typeBlock('Nội dung quan trọng chưa lưu');
  await click(document.querySelector('[data-quick-note-modal] button[aria-label="Quay lại ghi chú gần đây"]'));

  const alert = document.querySelector('[data-quick-note-modal] [role="alert"]');
  assert(alert?.textContent?.includes('Lỗi kết nối máy chủ'));
  assert.equal(document.querySelector<HTMLElement>('[data-quick-note-modal]')?.dataset.quickNoteView, 'editor', 'Must stay in editor so unsaved text is not silently lost');
  assert.equal(document.querySelector<HTMLTextAreaElement>('[data-quick-note-modal] [data-block-id] textarea')?.value, 'Nội dung quan trọng chưa lưu');

  // Recover on Retry -> succeeds cleanly.
  shouldReject = false;
  await click(button('Thử lại', alert!));
  await act(async () => {
    while (pendingSaves.length > 2) pendingSaves.pop()!.resolve();
  });
  assert.equal(document.querySelector('[data-quick-note-modal] [role="alert"]'), null);
  assert.equal(stored.length, 2);
});

test('Quick Note renders as a draggable non-modal dialog while underlying screens remain interactive', async () => {
  memoryStorage.clear();
  await mount('/documents/doc_amis_note_plan');
  await click(document.querySelector('aside button[aria-label="Quick Note"]'));

  const dialog = document.querySelector<HTMLElement>('[data-quick-note-modal]')!;
  assert(dialog);
  assert.equal(dialog.getAttribute('aria-modal'), 'false');
  assert.equal(dialog.parentElement?.className.includes('inset-0'), false, 'Should not render a blocking full-screen backdrop');

  const initialLeft = parseFloat(dialog.style.left);
  const initialTop = parseFloat(dialog.style.top);
  assert(Number.isFinite(initialLeft) && Number.isFinite(initialTop));

  // Drag dialog header to reposition cleanly.
  const handle = dialog.querySelector<HTMLElement>('[data-quick-note-drag-handle]')!;
  await act(async () => {
    handle.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 500, clientY: 300 }));
  });
  await act(async () => {
    window.dispatchEvent(new window.MouseEvent('mousemove', { bubbles: true, clientX: 380, clientY: 220 }));
    window.dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true }));
  });

  const movedLeft = parseFloat(dialog.style.left);
  const movedTop = parseFloat(dialog.style.top);
  assert.equal(movedLeft, Math.max(8, initialLeft - 120));
  assert.equal(movedTop, Math.max(8, initialTop - 80));

  // Dragging starting on an interactive header button (<) must NOT drag the dialog.
  const backBtn = dialog.querySelector<HTMLButtonElement>('button[aria-label="Quay lại ghi chú gần đây"]')!;
  await act(async () => {
    backBtn.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 100, clientY: 100 }));
    window.dispatchEvent(new window.MouseEvent('mousemove', { bubbles: true, clientX: 250, clientY: 250 }));
    window.dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true }));
  });
  assert.equal(parseFloat(dialog.style.left), movedLeft);

  // Switch to level 1 recent view via < and verify dragged position stays unchanged.
  await click(backBtn);
  assert.equal(dialog.dataset.quickNoteView, 'recent');
  assert.equal(parseFloat(dialog.style.left), movedLeft);
  assert.equal(parseFloat(dialog.style.top), movedTop);

  // Background screens underneath remain completely clickable and editable while Quick Note stays open!
  const docTitleInput = document.querySelector<HTMLTextAreaElement>('main textarea[aria-label="Tiêu đề ghi chú"]')!;
  await act(async () => {
    docTitleInput.focus();
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(docTitleInput, 'Đã sửa ở nền');
    docTitleInput.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert.equal(docTitleInput.value, 'Đã sửa ở nền');
  assert(document.querySelector('[data-quick-note-modal]'), 'Interacting with main document must keep Quick Note open');

  // Escape pressed while background workspace editor holds focus must NOT close floating Quick Note.
  await act(async () => {
    docTitleInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  });
  assert(document.querySelector('[data-quick-note-modal]'));

  // Clicking sidebar footer underneath navigates without closing Quick Note.
  await click(document.querySelector('aside button[aria-label="Thư viện"]'));
  assert.equal(window.location.pathname, '/library/all');
  assert(document.querySelector('[data-quick-note-modal]'));
});

test('Quick Note removes Pin controls and preserves exact formatting when copying content to another document', async () => {
  const { saveStoredDocuments, getStoredDocuments } = await import('@/services/storage/storage');
  const { saveStoredQuickNotes } = await import('@/features/quick-notes/utils/quickNotes');
  const { clearCopiedBlocksBridge } = await import('@/features/editor/utils/blockClipboard');
  clearCopiedBlocksBridge();

  const now = '2026-11-11T10:30:00.000Z';
  const base = getStoredDocuments().find((doc) => !doc.isTrash && doc.space === 'personal') || getStoredDocuments().find((doc) => !doc.isTrash)!;
  saveStoredDocuments([
    {
      ...base,
      id: 'target-doc-1',
      title: 'Tài liệu đích 1',
      space: 'personal',
      folderId: null,
      isPrivate: true,
      blocks: [{ id: 'target-empty-blk', type: 'paragraph', content: '' }],
    },
    {
      ...base,
      id: 'target-doc-2',
      title: 'Tài liệu đích 2',
      space: 'personal',
      folderId: null,
      isPrivate: true,
      blocks: [{ id: 'target-existing-blk', type: 'paragraph', content: 'Đoạn mở đầu sẵn có' }],
    },
  ]);

  saveStoredQuickNotes([
    {
      id: 'qn-formatted-1',
      title: 'Ghi chú định dạng chuẩn',
      icon: '📝',
      createdAt: now,
      updatedAt: now,
      blocks: [
        {
          id: 'qf-h1',
          type: 'h1',
          content: 'Tiêu đề lớn màu xanh',
          properties: { bold: true, textColor: '#1E3A8A' },
        },
        {
          id: 'qf-styled',
          type: 'paragraph',
          content: 'Nhấn mạnh có nền vàng',
          properties: {
            italic: true,
            underline: true,
            backgroundColor: '#FEF3C7',
            fontFamily: 'Serif',
            fontSize: 18,
          },
        },
        {
          id: 'qf-check',
          type: 'checklist',
          content: 'Hoàn tất bàn giao',
          properties: { checked: true },
        },
        {
          id: 'qf-bullet',
          type: 'bullet',
          content: 'Gửi team QA',
        },
      ],
    },
  ]);

  const origClipboardDesc = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  const origClipboardItemDesc = Object.getOwnPropertyDescriptor(globalThis, 'ClipboardItem');

  class FakeClipboardItem {
    readonly items: Record<string, Blob>;
    constructor(items: Record<string, Blob>) {
      this.items = items;
    }
  }

  let writtenHtml = '';
  let writtenPlain = '';
  let writeMode: 'rich' | 'text-only' | 'deny' = 'rich';

  const makeDataTransfer = (initial: Record<string, string> = {}) => {
    const map = new Map<string, string>(Object.entries(initial));
    return {
      getData: (type: string) => map.get(type) ?? '',
      setData: (type: string, value: string) => {
        map.set(type, value);
      },
    };
  };

  Object.defineProperty(globalThis, 'ClipboardItem', {
    configurable: true,
    writable: true,
    value: FakeClipboardItem,
  });
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      write: async (items: FakeClipboardItem[]) => {
        if (writeMode === 'deny') {
          throw new Error('NotAllowedError: Permission denied');
        }
        if (writeMode === 'text-only') {
          throw new TypeError('ClipboardItem write unavailable');
        }
        const first = items[0];
        writtenHtml = await first.items['text/html'].text();
        writtenPlain = await first.items['text/plain'].text();
      },
      writeText: async (text: string) => {
        if (writeMode === 'deny') {
          throw new Error('Permission denied');
        }
        writtenPlain = text;
      },
    },
  });

  try {
    await mount('/documents/target-doc-1');
    await click(document.querySelector('aside button[aria-label="Quick Note"]'));
    const dialog = document.querySelector<HTMLElement>('[data-quick-note-modal]')!;
    assert(dialog);

    // Zero Pin controls in Level 2 header, Level 1 items, or (...) menus.
    assert.equal(dialog.querySelector('button[aria-label*="ghim"], button[aria-label*="Ghim"]'), null);
    await click(dialog.querySelector('button[aria-label="Quay lại ghi chú gần đây"]'));
    assert.equal(dialog.querySelector('[aria-label="Đã ghim"]'), null);

    await click(dialog.querySelector('[data-quick-note-item="qn-formatted-1"]'));
    assert.equal(dialog.dataset.quickNoteView, 'editor');
    await click(dialog.querySelector('button[aria-label="Tùy chọn ghi chú"]'));
    assert.equal(button('Ghim ghi chú'), undefined);
    assert.equal(button('Bỏ ghim'), undefined);
    assert(button('Sao chép nội dung'));
    await click(dialog.querySelector('button[aria-label="Tùy chọn ghi chú"]'));

    // Path 1: Toolbar copy ("Sao chép nội dung") -> paste into empty target-doc-1 replaces blank paragraph cleanly.
    await click(dialog.querySelector('button[aria-label="Sao chép nội dung"]'));
    assert(writtenHtml.includes('data-misa-blocks='), 'Expected embedded structured block payload in clipboard HTML');
    assert(writtenPlain.includes('# Tiêu đề lớn màu xanh'));
    assert(writtenPlain.includes('- [x] Hoàn tất bàn giao'));
    assert(document.body.textContent?.includes('Đã sao chép nội dung giữ nguyên định dạng'));

    const doc1Textarea = document.querySelector<HTMLTextAreaElement>(
      '#document-editor-container [data-block-id="target-empty-blk"] textarea'
    )!;
    assert(doc1Textarea);
    const richDt = makeDataTransfer({ 'text/html': writtenHtml, 'text/plain': writtenPlain });
    const pasteEvent1 = new window.Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(pasteEvent1, 'clipboardData', { value: richDt });
    await act(async () => {
      doc1Textarea.focus();
      doc1Textarea.dispatchEvent(pasteEvent1);
    });
    assert.equal(pasteEvent1.defaultPrevented, true, 'Rich paste must intercept default textarea paste');

    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 650)); });
    const savedDoc1 = getStoredDocuments().find((d) => d.id === 'target-doc-1')!;
    assert.equal(savedDoc1.blocks.length, 4);
    assert.equal(savedDoc1.blocks[0].type, 'h1');
    assert.equal(savedDoc1.blocks[0].content, 'Tiêu đề lớn màu xanh');
    assert.equal(savedDoc1.blocks[0].properties?.bold, true);
    assert.equal(savedDoc1.blocks[0].properties?.textColor, '#1E3A8A');
    assert.equal(savedDoc1.blocks[1].type, 'paragraph');
    assert.equal(savedDoc1.blocks[1].properties?.italic, true);
    assert.equal(savedDoc1.blocks[1].properties?.underline, true);
    assert.equal(savedDoc1.blocks[1].properties?.backgroundColor, '#FEF3C7');
    assert.equal(savedDoc1.blocks[1].properties?.fontFamily, 'Serif');
    assert.equal(savedDoc1.blocks[1].properties?.fontSize, 18);
    assert.equal(savedDoc1.blocks[2].type, 'checklist');
    assert.equal(savedDoc1.blocks[2].properties?.checked, true);
    assert.equal(savedDoc1.blocks[3].type, 'bullet');

    // Path 2: writeText-only copy from Recent Notes (...) menu -> paste into target-doc-2 restores formatting via bridge.
    writeMode = 'text-only';
    writtenHtml = '';
    writtenPlain = '';
    await click(dialog.querySelector('button[aria-label="Quay lại ghi chú gần đây"]'));
    await click(dialog.querySelector('button[aria-label="Tùy chọn ghi chú Ghi chú định dạng chuẩn"]'));
    await click(button('Sao chép nội dung'));
    assert(writtenPlain.includes('Nhấn mạnh có nền vàng'));

    const sidebarDoc2 =
      document.querySelector('[data-sidebar-document="target-doc-2"]') ||
      button('Tài liệu đích 2', document.querySelector('aside')!);
    await click(sidebarDoc2);
    assert.equal(window.location.pathname, '/documents/target-doc-2');

    const doc2Textarea = document.querySelector<HTMLTextAreaElement>(
      '#document-editor-container [data-block-id="target-existing-blk"] textarea'
    )!;
    const plainBridgeDt = makeDataTransfer({ 'text/plain': writtenPlain });
    const pasteEvent2 = new window.Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(pasteEvent2, 'clipboardData', { value: plainBridgeDt });
    await act(async () => {
      doc2Textarea.focus();
      doc2Textarea.dispatchEvent(pasteEvent2);
    });
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 650)); });
    const savedDoc2 = getStoredDocuments().find((d) => d.id === 'target-doc-2')!;
    assert.equal(savedDoc2.blocks.length, 5);
    assert.equal(savedDoc2.blocks[0].content, 'Đoạn mở đầu sẵn có');
    assert.equal(savedDoc2.blocks[1].type, 'h1');
    assert.equal(savedDoc2.blocks[2].properties?.backgroundColor, '#FEF3C7');
    assert.equal(savedDoc2.blocks[3].properties?.checked, true);

    // Path 3: Ctrl+C (copy event) on formatted block in Quick Note -> paste slice keeps formatting in target-doc-2.
    await click(dialog.querySelector('[data-quick-note-item="qn-formatted-1"]'));
    const qStyledTextarea = dialog.querySelector<HTMLTextAreaElement>('[data-block-id="qf-styled"] textarea')!;
    const copyDt = makeDataTransfer();
    const copyEvt = new window.Event('copy', { bubbles: true, cancelable: true });
    Object.defineProperty(copyEvt, 'clipboardData', { value: copyDt });
    await act(async () => {
      qStyledTextarea.focus();
      qStyledTextarea.setSelectionRange(0, 9);
      qStyledTextarea.dispatchEvent(copyEvt);
    });
    assert.equal(copyEvt.defaultPrevented, true);
    assert(copyDt.getData('text/html').includes('data-misa-blocks='));

    const doc2LastTextarea = document.querySelector<HTMLTextAreaElement>(
      `#document-editor-container [data-block-id="${savedDoc2.blocks[savedDoc2.blocks.length - 1].id}"] textarea`
    )!;
    const pasteSliceDt = makeDataTransfer({
      'text/html': copyDt.getData('text/html'),
      'text/plain': copyDt.getData('text/plain'),
    });
    const pasteEvt3 = new window.Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(pasteEvt3, 'clipboardData', { value: pasteSliceDt });
    await act(async () => {
      doc2LastTextarea.focus();
      doc2LastTextarea.dispatchEvent(pasteEvt3);
    });
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 650)); });
    const savedDoc2AfterSlice = getStoredDocuments().find((d) => d.id === 'target-doc-2')!;
    const appendedSliceBlock = savedDoc2AfterSlice.blocks[savedDoc2AfterSlice.blocks.length - 1];
    assert.equal(appendedSliceBlock.content, 'Nhấn mạnh');
    assert.equal(appendedSliceBlock.properties?.italic, true);
    assert.equal(appendedSliceBlock.properties?.underline, true);
    assert.equal(appendedSliceBlock.properties?.backgroundColor, '#FEF3C7');

    // Path 4: Clipboard permission error must report an error toast without false check state.
    writeMode = 'deny';
    await click(dialog.querySelector('button[aria-label="Sao chép nội dung"]'));
    assert(document.body.textContent?.includes('từ chối quyền Clipboard'));
    assert.equal(
      dialog.querySelector('button[aria-label="Sao chép nội dung"]')?.getAttribute('title'),
      'Sao chép nội dung giữ nguyên định dạng'
    );
  } finally {
    clearCopiedBlocksBridge();
    if (origClipboardDesc) Object.defineProperty(navigator, 'clipboard', origClipboardDesc);
    else delete (navigator as unknown as { clipboard?: unknown }).clipboard;
    if (origClipboardItemDesc) Object.defineProperty(globalThis, 'ClipboardItem', origClipboardItemDesc);
    else delete (globalThis as unknown as { ClipboardItem?: unknown }).ClipboardItem;
  }
});

test('Quick Note auto-centers on open and supports full multi-block selection highlight across lines', async () => {
  const { saveStoredDocuments, getStoredDocuments } = await import('@/services/storage/storage');
  const { saveStoredQuickNotes } = await import('@/features/quick-notes/utils/quickNotes');
  const { clearCopiedBlocksBridge } = await import('@/features/editor/utils/blockClipboard');
  clearCopiedBlocksBridge();

  const now = '2026-11-11T12:15:00.000Z';
  const base = getStoredDocuments().find((doc) => !doc.isTrash && doc.space === 'personal') || getStoredDocuments().find((doc) => !doc.isTrash)!;
  saveStoredDocuments([
    {
      ...base,
      id: 'multi-sel-doc',
      title: 'Tài liệu bôi đen',
      space: 'personal',
      folderId: null,
      isPrivate: true,
      blocks: [
        { id: 'ms-doc-1', type: 'h2', content: 'Tiêu đề tài liệu', properties: { bold: true } },
        { id: 'ms-doc-2', type: 'paragraph', content: 'Dòng nội dung thứ hai' },
        { id: 'ms-doc-3', type: 'checklist', content: 'Việc cần làm', properties: { checked: true } },
      ],
    },
  ]);

  saveStoredQuickNotes([
    {
      id: 'qn-multi-sel',
      title: 'Ghi chú nhiều dòng',
      icon: '📝',
      createdAt: now,
      updatedAt: now,
      blocks: [
        { id: 'qm-1', type: 'h1', content: 'Dòng 1 tiêu đề', properties: { bold: true, textColor: '#1E3A8A' } },
        { id: 'qm-2', type: 'paragraph', content: 'Dòng 2 văn bản', properties: { italic: true } },
        { id: 'qm-3', type: 'checklist', content: 'Dòng 3 checklist', properties: { checked: true } },
        { id: 'qm-4', type: 'bullet', content: 'Dòng 4 gạch đầu dòng' },
      ],
    },
  ]);

  const makeDataTransfer = (initial: Record<string, string> = {}) => {
    const map = new Map<string, string>(Object.entries(initial));
    return {
      getData: (type: string) => map.get(type) ?? '',
      setData: (type: string, value: string) => {
        map.set(type, value);
      },
    };
  };

  await mount('/documents/multi-sel-doc');
  await click(document.querySelector('aside button[aria-label="Quick Note"]'));
  let dialog = document.querySelector<HTMLElement>('[data-quick-note-modal]')!;
  assert(dialog);

  // 1. Opening Quick Note auto-centers dialog in the middle of viewport.
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = parseFloat(dialog.style.width);
  const height = parseFloat(dialog.style.height);
  assert.equal(parseFloat(dialog.style.left), Math.max(8, Math.round((vw - width) / 2)));
  assert.equal(parseFloat(dialog.style.top), Math.max(8, Math.round((vh - height) / 2)));

  // Drag dialog away, close it, and reopen -> must auto-center again.
  const handle = dialog.querySelector<HTMLElement>('[data-quick-note-drag-handle]')!;
  await act(async () => {
    handle.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 500, clientY: 300 }));
  });
  await act(async () => {
    window.dispatchEvent(new window.MouseEvent('mousemove', { bubbles: true, clientX: 300, clientY: 200 }));
    window.dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true }));
  });
  assert.notEqual(parseFloat(dialog.style.left), Math.max(8, Math.round((vw - width) / 2)));

  await click(dialog.querySelector('button[aria-label="Đóng ghi chú nhanh"]'));
  assert.equal(document.querySelector('[data-quick-note-modal]'), null);

  await click(document.querySelector('aside button[aria-label="Quick Note"]'));
  dialog = document.querySelector<HTMLElement>('[data-quick-note-modal]')!;
  assert(dialog);
  assert.equal(parseFloat(dialog.style.left), Math.max(8, Math.round((vw - width) / 2)));
  assert.equal(parseFloat(dialog.style.top), Math.max(8, Math.round((vh - height) / 2)));

  // Load 4-block note from Recent Notes.
  await click(dialog.querySelector('button[aria-label="Quay lại ghi chú gần đây"]'));
  await click(dialog.querySelector('[data-quick-note-item="qn-multi-sel"]'));

  // 2. 1st Ctrl+A selects the current block text; 2nd Ctrl+A selects ALL 4 blocks ("hiệu ứng bôi đen toàn bộ"),
  // while editor body uses compact symmetric px-[5%] side padding without pl-14 / -ml-14 indentation.
  const qEditorBody = dialog.querySelector<HTMLElement>('[data-quick-note-editor-body]')!;
  assert(qEditorBody.className.includes('px-[5%]'));
  const qContainer = dialog.querySelector<HTMLElement>('[data-has-multi-selection]') ?? dialog.querySelector<HTMLElement>('[tabindex="-1"]')!;
  assert(!qContainer.className.includes('pl-14'));
  assert(!dialog.querySelector('[data-block-id="qm-1"]')?.className.includes('-ml-14'));
  const qFirstTextarea = dialog.querySelector<HTMLTextAreaElement>('[data-block-id="qm-1"] textarea')!;
  await act(async () => {
    qFirstTextarea.focus();
    qFirstTextarea.setSelectionRange(0, 0);
    qFirstTextarea.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'a', code: 'KeyA', ctrlKey: true, bubbles: true, cancelable: true }));
  });
  assert.equal(dialog.querySelectorAll('[data-block-id][data-block-selected="true"]').length, 0, '1st Ctrl+A must select current block text first');
  assert.equal(qFirstTextarea.selectionStart, 0);
  assert.equal(qFirstTextarea.selectionEnd, qFirstTextarea.value.length);
  await act(async () => {
    qFirstTextarea.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'a', code: 'KeyA', ctrlKey: true, bubbles: true, cancelable: true }));
  });
  const selectedBlocksAfterCtrlA = dialog.querySelectorAll('[data-block-id][data-block-selected="true"]');
  assert.equal(selectedBlocksAfterCtrlA.length, 4, '2nd Ctrl+A must select and highlight all 4 blocks');
  assert.equal(dialog.querySelectorAll('[data-block-selection-highlight="true"]').length, 4);

  // Copy highlighted blocks via native copy event -> paste replaces/inserts formatted blocks cleanly.
  const copyDt = makeDataTransfer();
  const copyEvt = new window.Event('copy', { bubbles: true, cancelable: true });
  Object.defineProperty(copyEvt, 'clipboardData', { value: copyDt });
  await act(async () => {
    (document.activeElement as HTMLElement || qContainer).dispatchEvent(copyEvt);
  });
  assert.equal(copyEvt.defaultPrevented, true);
  assert(copyDt.getData('text/plain').includes('Dòng 1 tiêu đề'));
  assert(copyDt.getData('text/plain').includes('Dòng 4 gạch đầu dòng'));

  // Escape clears multi-block highlight without closing Quick Note.
  await act(async () => {
    (document.activeElement as HTMLElement || qContainer).dispatchEvent(
      new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    );
  });
  assert.equal(dialog.querySelectorAll('[data-block-selected="true"]').length, 0);
  assert(document.querySelector('[data-quick-note-modal]'));

  // 3. Mouse drag across blocks selects contiguous range [qm-1..qm-3] with highlight effect.
  // Also simulate browser layout rects + textarea mouse-capture where move target stays on q1 while clientY drags down to q3.
  const blockEls = ['qm-1', 'qm-2', 'qm-3', 'qm-4'].map((id) => dialog.querySelector<HTMLElement>(`[data-block-id="${id}"]`)!);
  blockEls.forEach((el, idx) => {
    const top = idx * 32;
    const bottom = top + 30;
    Object.defineProperty(el, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ top, bottom, left: 0, right: 300, width: 300, height: 30, x: 0, y: top, toJSON: () => ({}) }),
    });
  });

  const q1 = dialog.querySelector<HTMLElement>('[data-block-id="qm-1"] textarea')!;
  await act(async () => {
    q1.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 20, clientY: 12 }));
  });
  await act(async () => {
    q1.dispatchEvent(new window.MouseEvent('mousemove', { bubbles: true, clientX: 25, clientY: 75 }));
  });
  await act(async () => {
    window.dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true }));
  });
  assert.deepEqual(
    Array.from(dialog.querySelectorAll<HTMLElement>('[data-block-selected="true"]')).map((el) => el.dataset.blockId),
    ['qm-1', 'qm-2', 'qm-3']
  );

  // Backspace deletes the 3 highlighted blocks, leaving only qm-4 cleanly.
  await act(async () => {
    (document.activeElement as HTMLElement || qContainer).dispatchEvent(
      new window.KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true })
    );
  });
  assert.equal(dialog.querySelectorAll('[data-block-id]').length, 1);
  assert(dialog.querySelector('[data-block-id="qm-4"]'));

  // 4. Main document editor (#document-editor-container): 1st Ctrl+A selects current block, 2nd Ctrl+A selects all blocks and replaces them on Paste.
  const docContainer = document.querySelector<HTMLElement>('#document-editor-container')!;
  const docTextarea = docContainer.querySelector<HTMLTextAreaElement>('[data-block-id="ms-doc-1"] textarea')!;
  await act(async () => {
    docTextarea.focus();
    docTextarea.setSelectionRange(0, 0);
    docTextarea.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'a', code: 'KeyA', ctrlKey: true, bubbles: true, cancelable: true }));
  });
  assert.equal(docContainer.querySelectorAll('[data-block-id][data-block-selected="true"]').length, 0);
  assert.equal(docTextarea.selectionStart, 0);
  assert.equal(docTextarea.selectionEnd, docTextarea.value.length);
  await act(async () => {
    docTextarea.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'a', code: 'KeyA', ctrlKey: true, bubbles: true, cancelable: true }));
  });
  assert.equal(docContainer.querySelectorAll('[data-block-id][data-block-selected="true"]').length, 3);

  const pasteDt = makeDataTransfer({
    'text/html': copyDt.getData('text/html'),
    'text/plain': copyDt.getData('text/plain'),
  });
  const pasteEvt = new window.Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(pasteEvt, 'clipboardData', { value: pasteDt });
  await act(async () => {
    docContainer.dispatchEvent(pasteEvt);
  });
  assert.equal(pasteEvt.defaultPrevented, true);
  assert.equal(docContainer.querySelectorAll('[data-block-selected="true"]').length, 0);

  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 650)); });
  const updatedDoc = getStoredDocuments().find((d) => d.id === 'multi-sel-doc')!;
  assert.equal(updatedDoc.blocks.length, 4, 'Pasting over selected doc blocks must replace them with the 4 formatted blocks');
  assert.equal(updatedDoc.blocks[0].type, 'h1');
  assert.equal(updatedDoc.blocks[0].properties?.textColor, '#1E3A8A');
  assert.equal(updatedDoc.blocks[2].type, 'checklist');
  assert.equal(updatedDoc.blocks[2].properties?.checked, true);
});

test('Backspace on empty line, line start, and empty list item deletes/merges onto end of previous block in both Quick Note and BlockEditor', async () => {
  const { saveStoredDocuments, getStoredDocuments } = await import('@/services/storage/storage');
  const { saveStoredQuickNotes } = await import('@/features/quick-notes/utils/quickNotes');

  const now = '2026-11-11T13:50:00.000Z';
  const base = getStoredDocuments().find((doc) => !doc.isTrash && doc.space === 'personal') || getStoredDocuments().find((doc) => !doc.isTrash)!;
  saveStoredDocuments([
    {
      ...base,
      id: 'backspace-doc',
      title: 'Tài liệu Backspace',
      space: 'personal',
      folderId: null,
      isPrivate: true,
      blocks: [
        { id: 'bs-doc-1', type: 'paragraph', content: 'Đoạn 1' },
        { id: 'bs-doc-2', type: 'paragraph', content: '' },
        { id: 'bs-doc-3', type: 'paragraph', content: 'tiếp theo' },
      ],
    },
  ]);

  saveStoredQuickNotes([
    {
      id: 'qn-backspace',
      title: 'Quick Note Backspace',
      icon: '📝',
      createdAt: now,
      updatedAt: now,
      blocks: [
        { id: 'bs-q-1', type: 'paragraph', content: 'hahah' },
        { id: 'bs-q-2', type: 'paragraph', content: '' },
        { id: 'bs-q-3', type: 'paragraph', content: 'hehe' },
        {
          id: 'bs-q-4',
          type: 'bullet',
          content: '',
          properties: { listItems: [{ id: 'bs-q-4-item', content: '' }] },
        },
      ],
    },
  ]);

  await mount('/documents/backspace-doc');

  // 1. Main document (BlockEditor): Backspace on empty block 2 deletes it and places caret at END of block 1 ("Đoạn 1|").
  const docInput2 = document.querySelector<HTMLTextAreaElement>('#document-editor-container [data-block-id="bs-doc-2"] textarea')!;
  await act(async () => {
    docInput2.focus();
    docInput2.setSelectionRange(0, 0);
    docInput2.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }));
  });
  assert.equal(document.querySelector('[data-block-id="bs-doc-2"]'), null);
  const docInput1AfterEmpty = document.querySelector<HTMLTextAreaElement>('#document-editor-container [data-block-id="bs-doc-1"] textarea')!;
  assert.equal(document.activeElement, docInput1AfterEmpty);
  assert.equal(docInput1AfterEmpty.selectionStart, 'Đoạn 1'.length);
  assert.equal(docInput1AfterEmpty.selectionEnd, 'Đoạn 1'.length);

  // Backspace at offset 0 of non-empty block 3 ("tiếp theo") merges onto block 1 with caret at exact junction ("Đoạn 1|tiếp theo").
  const docInput3 = document.querySelector<HTMLTextAreaElement>('#document-editor-container [data-block-id="bs-doc-3"] textarea')!;
  await act(async () => {
    docInput3.focus();
    docInput3.setSelectionRange(0, 0);
    docInput3.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }));
  });
  assert.equal(document.querySelector('[data-block-id="bs-doc-3"]'), null);
  const docInput1Merged = document.querySelector<HTMLTextAreaElement>('#document-editor-container [data-block-id="bs-doc-1"] textarea')!;
  assert.equal(docInput1Merged.value, 'Đoạn 1tiếp theo');
  assert.equal(document.activeElement, docInput1Merged);
  assert.equal(docInput1Merged.selectionStart, 'Đoạn 1'.length);

  // 2. Quick Note: verify empty line Backspace, start-of-line merge Backspace, and empty first bullet exit + delete up.
  await click(document.querySelector('aside button[aria-label="Quick Note"]'));
  const dialog = document.querySelector<HTMLElement>('[data-quick-note-modal]')!;
  await click(dialog.querySelector('button[aria-label="Quay lại ghi chú gần đây"]'));
  await click(dialog.querySelector('[data-quick-note-item="qn-backspace"]'));

  // 2a. Empty single bullet item -> 1st Backspace exits bullet to paragraph; 2nd Backspace moves up onto end of "hehe".
  const qBulletInput = dialog.querySelector<HTMLTextAreaElement>('[data-block-id="bs-q-4"] textarea')!;
  await act(async () => {
    qBulletInput.focus();
    qBulletInput.setSelectionRange(0, 0);
    qBulletInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }));
  });
  assert.equal(dialog.querySelector('[data-block-id="bs-q-4"] [data-list-kind]'), null, 'First Backspace on empty bullet must exit list to paragraph');
  const qExitedParaInput = dialog.querySelector<HTMLTextAreaElement>('[data-block-id="bs-q-4"] textarea')!;
  assert.equal(document.activeElement, qExitedParaInput);
  await act(async () => {
    qExitedParaInput.setSelectionRange(0, 0);
    qExitedParaInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }));
  });
  assert.equal(dialog.querySelector('[data-block-id="bs-q-4"]'), null);
  const q3AfterBulletExit = dialog.querySelector<HTMLTextAreaElement>('[data-block-id="bs-q-3"] textarea')!;
  assert.equal(document.activeElement, q3AfterBulletExit);
  assert.equal(q3AfterBulletExit.selectionStart, 'hehe'.length);

  // 2b. Empty line bs-q-2 -> Backspace deletes it and places caret at END of "hahah".
  const qEmptyInput = dialog.querySelector<HTMLTextAreaElement>('[data-block-id="bs-q-2"] textarea')!;
  await act(async () => {
    qEmptyInput.focus();
    qEmptyInput.setSelectionRange(0, 0);
    qEmptyInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }));
  });
  assert.equal(dialog.querySelector('[data-block-id="bs-q-2"]'), null);
  const q1AfterEmpty = dialog.querySelector<HTMLTextAreaElement>('[data-block-id="bs-q-1"] textarea')!;
  assert.equal(document.activeElement, q1AfterEmpty);
  assert.equal(q1AfterEmpty.selectionStart, 'hahah'.length);
  assert.equal(q1AfterEmpty.selectionEnd, 'hahah'.length);

  // 2c. Start-of-line Backspace on bs-q-3 ("hehe") merges it onto "hahah" with caret at offset 5.
  const q3Input = dialog.querySelector<HTMLTextAreaElement>('[data-block-id="bs-q-3"] textarea')!;
  await act(async () => {
    q3Input.focus();
    q3Input.setSelectionRange(0, 0);
    q3Input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }));
  });
  assert.equal(dialog.querySelector('[data-block-id="bs-q-3"]'), null);
  const q1Merged = dialog.querySelector<HTMLTextAreaElement>('[data-block-id="bs-q-1"] textarea')!;
  assert.equal(q1Merged.value, 'hahahhehe');
  assert.equal(document.activeElement, q1Merged);
  assert.equal(q1Merged.selectionStart, 'hahah'.length);
});

test('SlashMenu flips upward or clamps height near bottom edge without clipping or overlapping active line', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find((doc) => !doc.isTrash && doc.space === 'personal')!;
  saveStoredDocuments([
    {
      ...base,
      id: 'slash-bottom-doc',
      title: 'Kiểm tra SlashMenu cuối trang',
      blocks: [
        { id: 'sb-1', type: 'paragraph', content: 'Nội dung phía trên' },
        { id: 'sb-bottom', type: 'paragraph', content: '' },
      ],
    },
  ]);

  await mount('/documents/slash-bottom-doc');
  const vh = window.innerHeight;
  const bottomInput = document.querySelector<HTMLTextAreaElement>('#document-editor-container [data-block-id="sb-bottom"] textarea')!;

  const triggerSlashAtRect = async (topPx: number, bottomPx: number, value: string) => {
    Object.defineProperty(bottomInput, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ top: topPx, bottom: bottomPx, left: 280, right: 680, width: 400, height: bottomPx - topPx, x: 280, y: topPx, toJSON: () => ({}) }),
    });
    await act(async () => {
      bottomInput.focus();
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(bottomInput, value);
      bottomInput.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
    return document.querySelector<HTMLElement>('[role="dialog"][aria-label="Chèn tiện ích nhanh"]')!;
  };

  // Case 1: "/" near very bottom (e.g. y=680..704 on 768px screen) -> flips strictly ABOVE active line and never clips below viewport.
  const bottomLineTop = Math.max(400, vh - 88);
  const bottomLineBottom = bottomLineTop + 24;
  const menuBottom = await triggerSlashAtRect(bottomLineTop, bottomLineBottom, '/');
  assert(menuBottom);
  const top1 = parseFloat(menuBottom.style.top);
  const maxH1 = parseFloat(menuBottom.style.maxHeight);
  assert(top1 >= 12, `Expected menu top (${top1}) >= 12`);
  assert(top1 + maxH1 <= bottomLineTop - 6, `Expected flipped menu bottom (${top1 + maxH1}) above line top (${bottomLineTop})`);
  assert(menuBottom.querySelector('[role="listbox"]')?.className.includes('flex-1'));
  assert(menuBottom.textContent?.includes('Đóng menu'));

  // Clear slash before Case 2
  await triggerSlashAtRect(bottomLineTop, bottomLineBottom, '');

  // Case 2: "/" in lower half (e.g. vh - 320) -> never exceeds vh - 12 and never overlaps line rect.
  const midBottomTop = Math.max(220, vh - 320);
  const midBottom = midBottomTop + 24;
  const menuMid = await triggerSlashAtRect(midBottomTop, midBottom, '/');
  assert(menuMid);
  const top2 = parseFloat(menuMid.style.top);
  const maxH2 = parseFloat(menuMid.style.maxHeight);
  assert(top2 >= 12);
  assert(top2 + maxH2 <= vh - 12, `Expected menu bottom (${top2 + maxH2}) inside viewport (${vh - 12})`);
  assert(
    top2 >= midBottom + 6 || top2 + maxH2 <= midBottomTop - 6,
    `Menu (${top2}..${top2 + maxH2}) must not overlap slash line (${midBottomTop}..${midBottom})`
  );
});

test('QuickActionMenu creates templates inside the currently active workspace tab in both Sidebar variants', async () => {
  for (const useNewSidebar of [false, true]) {
    layoutConfig.useSidebar2 = useNewSidebar;
    try {
      await mount('/private');

      // 1. In personal space ("Ghi chép của tôi"), even a company-default template ("Biên bản cuộc họp") must be created inside personal space at root.
      await click(document.querySelector('aside button[title="Thao tác nhanh khác"]'));
      const personalQuickMenu = document.querySelector('#quick-action-dialog')!;
      await click(button('Biên bản cuộc họp', personalQuickMenu));
      const personalDocId = decodeURIComponent(window.location.pathname.split('/').pop()!);
      const personalDoc = getStoredDocuments().find((d) => d.id === personalDocId)!;
      assert.equal(personalDoc.space, 'personal');
      assert.equal(personalDoc.isPrivate, true);
      assert.equal(personalDoc.folderId, null);

      // 2. Switch to company space ("Tài liệu công ty") -> even a personal-default template ("Kế hoạch tuần") must be created inside company space at root.
      if (useNewSidebar) {
        await click(document.querySelector('[aria-label="Không gian tài liệu"]'));
        await click(document.querySelector('[role="option"][data-space="company"]'));
      } else {
        await click(document.getElementById('space-tab-company'));
      }

      await click(document.querySelector('aside button[title="Thao tác nhanh khác"]'));
      const companyQuickMenu = document.querySelector('#quick-action-dialog')!;
      await click(button('Kế hoạch tuần', companyQuickMenu));
      const companyDocId = decodeURIComponent(window.location.pathname.split('/').pop()!);
      const companyDoc = getStoredDocuments().find((d) => d.id === companyDocId)!;
      assert.equal(companyDoc.space, 'company');
      assert.equal(companyDoc.isPrivate, false);
      assert.equal(companyDoc.folderId, null);
    } finally {
      layoutConfig.useSidebar2 = false;
    }
  }
});

test('mind map quick action opens editor directly with one parent and three placeholder child nodes in active workspace', async () => {
  for (const useNewSidebar of [false, true]) {
    layoutConfig.useSidebar2 = useNewSidebar;
    const space = useNewSidebar ? 'company' : 'personal';
    const workspacePath = useNewSidebar ? '/company' : '/private';
    try {
      await mount(workspacePath);
      const initialCount = getStoredDocuments().length;
      await click(document.querySelector('aside button[title="Thao tác nhanh khác"]'));
      const menu = document.querySelector('#quick-action-dialog')!;
      await click(button('Sơ đồ tư duy', menu));
      assert.equal(document.querySelector('#quick-action-dialog'), null);
      const path = window.location.pathname;
      assert.match(path, /^\/documents\//);
      assert.equal(getStoredDocuments().length, initialCount + 1);
      const docId = path.split('/').pop()!;
      const doc = getStoredDocuments().find(item => item.id === docId)!;
      assert.equal(doc.space, space);
      assert.equal(doc.type, 'meeting');
      assert.equal(doc.blocks[0].type, 'mind_map');
      const rootNode = doc.blocks[0].properties?.mindMap!;
      assert.equal(rootNode.label, '');
      assert.equal(rootNode.placeholder, 'Chủ đề chính');
      assert.equal(rootNode.children.length, 3);
      assert.deepEqual(rootNode.children.map(c => ({ label: c.label, placeholder: c.placeholder })), [
        { label: '', placeholder: 'Nhánh 1' },
        { label: '', placeholder: 'Nhánh 2' },
        { label: '', placeholder: 'Nhánh 3' },
      ]);
      const diagram = document.querySelector('[data-mind-map]')!;
      assert.equal(diagram.querySelectorAll('[data-mind-map-node]').length, 4);
      assert.equal(diagram.querySelectorAll('textarea').length, 4);
      assert(Array.from(diagram.querySelectorAll('textarea')).every(field => field.value === ''));
      assert.equal(diagram.querySelector('input'), null);
      const topic = diagram.querySelector<HTMLTextAreaElement>('textarea[aria-label="Chủ đề chính"]')!;
      assert.equal(topic.placeholder, 'Chủ đề chính');
      const content = 'Họp triển khai\nChốt kế hoạch\nPhân công đầu việc';
      await act(async () => {
        Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(topic, content);
        topic.dispatchEvent(new window.Event('input', { bubbles: true }));
        topic.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'b', ctrlKey: true, altKey: true, bubbles: true }));
      });
      await click(diagram.querySelector('[aria-label="Thêm nhánh con vào Họp triển khai"]'));
      if (space === 'company') {
        await click(document.querySelector('button[aria-label="Lưu thay đổi"]'));
      }
      await mount(path);
      const saved = getStoredDocuments().find(item => item.id === docId)!.blocks[0];
      assert.equal(saved.type, 'mind_map');
      assert.equal(saved.properties?.mindMap?.label, content);
      assert.equal(saved.properties?.mindMap?.note, undefined);
      assert(saved.properties?.mindMap?.children.some(child => child.label === '' && child.placeholder === 'Nhánh mới'));
      assert(saved.content.includes('Phân công đầu việc'));
      if (space === 'company') {
        assert(document.querySelector('[data-mind-map]')?.textContent?.includes('Họp triển khai'));
        await click(document.querySelector('button[aria-label="Chỉnh sửa tài liệu"]'));
      }
      assert.equal(document.querySelector<HTMLTextAreaElement>('[aria-label="Chủ đề chính"]')?.value, content);
      const addedField = document.querySelector<HTMLTextAreaElement>('textarea[aria-label="Nội dung Nhánh mới"]')!;
      assert.equal(addedField.value, '');
      assert.equal(addedField.placeholder, 'Nhánh mới');
    } finally {
      layoutConfig.useSidebar2 = false;
    }
  }
});

test('editing a legacy mind map combines node title and note while keeping its saved position', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const docs = getStoredDocuments();
  const map = { id: 'legacy-map', label: 'Kế hoạch', note: 'Chốt lịch\nThông báo nhóm', position: { x: 180, y: 90 }, children: [] };
  saveStoredDocuments([{ ...docs[0], blocks: [{ id: 'legacy-mind-map', type: 'mind_map', content: 'Kế hoạch: Chốt lịch', properties: { mindMap: map } }] }, ...docs.slice(1)]);
  const path = `/documents/${docs[0].id}`;
  await mount(path);
  const field = document.querySelector<HTMLTextAreaElement>('[data-mind-map="legacy-map"] textarea')!;
  assert.equal(field.value, 'Kế hoạch\nChốt lịch\nThông báo nhóm');
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(field, `${field.value}\nĐặt phòng`);
    field.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  await mount(path);
  const saved = getStoredDocuments()[0].blocks[0].properties?.mindMap;
  assert.equal(saved?.label, 'Kế hoạch\nChốt lịch\nThông báo nhóm\nĐặt phòng');
  assert.equal(saved?.note, undefined);
  assert.deepEqual(saved?.position, map.position);
});

test('print layout renders normal-flow text mirrors, reflows linked text, recalculates list heights on resize, and hides screen-only controls', async () => {
  await mount('/documents/doc_personal_production_meeting');

  // 1. Document title and unlinked list/paragraph items have print:hidden textarea + hidden print:block mirror without conflicting display:block on screen
  const titleSource = document.querySelector<HTMLTextAreaElement>('textarea[aria-label="Tiêu đề ghi chú"][data-print-source]')!;
  const titleMirror = titleSource.nextElementSibling as HTMLElement;
  assert(titleSource.classList.contains('print:hidden'));
  assert.equal(titleMirror.getAttribute('data-print-mirror'), '');
  assert(titleMirror.classList.contains('hidden'));
  assert(titleMirror.classList.contains('print:block'));
  assert.equal(titleMirror.textContent, 'Biên bản giao ban sản xuất');

  const unlinkedItem = document.querySelector<HTMLElement>('[data-list-item="odt_meeting_11_item_1"]')!;
  const unlinkedSource = unlinkedItem.querySelector<HTMLTextAreaElement>('textarea[data-print-source]')!;
  const unlinkedMirror = unlinkedItem.querySelector<HTMLElement>('[data-print-mirror]')!;
  assert(unlinkedSource.classList.contains('print:hidden'));
  assert(unlinkedMirror.classList.contains('hidden'));
  assert(unlinkedMirror.classList.contains('print:block'));
  assert(!unlinkedMirror.classList.contains('block'), 'Unlinked list print mirror must not keep conflicting block class alongside hidden');
  assert(unlinkedMirror.textContent?.includes('Vấn đề này rất nghiêm trọng'));

  // 2. Linked items hide textarea in print and reset overlay div from absolute to static so multi-line print text never overlaps adjacent rows
  const linkedItem = document.querySelector<HTMLElement>('[data-list-item="odt_meeting_08_item_2"]')!;
  const linkedSource = linkedItem.querySelector<HTMLTextAreaElement>('textarea[data-print-source]')!;
  const linkedOverlay = linkedItem.querySelector<HTMLElement>('[data-linked-text]')!;
  assert(linkedSource.classList.contains('print:hidden'));
  assert(linkedOverlay.classList.contains('print:static'));
  assert(linkedOverlay.classList.contains('print:inset-auto'));
  assert(linkedOverlay.classList.contains('print:h-auto'));
  assert.equal(linkedOverlay.querySelector('a')?.textContent, 'tại đây');

  // 3. ListBlock recalculates textarea heights when viewport/window resizes (e.g., width toggle / window resize)
  let currentHeight = 24;
  Object.defineProperty(linkedSource, 'scrollHeight', { configurable: true, get: () => currentHeight });
  await act(async () => {
    window.dispatchEvent(new window.Event('resize'));
  });
  assert.equal(linkedSource.style.height, '24px');
  currentHeight = 48;
  await act(async () => {
    window.dispatchEvent(new window.Event('resize'));
  });
  assert.equal(linkedSource.style.height, '48px', 'ListBlock must recalculate item height on width/viewport resize');

  // 4. Main top navbar (.main-header), bottom empty prompt, EmptyBlockRow, and block drag gutter are excluded from print
  const mainHeader = document.querySelector<HTMLElement>('.main-header')!;
  assert(mainHeader.classList.contains('no-print'), 'Main app header must carry no-print so it is not printed');
  assert.equal(document.querySelector('main button[title="Trợ giúp"]'), null, 'Editor has no floating help button');
  const boldMirrorParent = document.querySelector<HTMLElement>('[data-block-id*="odt_meeting_01"] [data-print-mirror]')!.parentElement!;
  assert(boldMirrorParent.className.includes('[&_[data-print-mirror]]:[font-weight:inherit]'));
  const exitRow = document.querySelector<HTMLElement>('[data-list-exit-for]');
  assert(exitRow?.classList.contains('no-print'));
  const firstBlockRow = document.querySelector<HTMLElement>('[data-block-id]')!;
  assert(firstBlockRow.classList.contains('print:ml-0'));
  assert(firstBlockRow.querySelector('button[title="Thêm khối bên dưới"]')?.closest('.no-print'));
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const baseDoc = getStoredDocuments().find((d) => !d.isTrash)!;
  saveStoredDocuments([{ ...baseDoc, id: 'print-hint-doc', blocks: [{ id: 'ph-1', type: 'paragraph', content: 'Đoạn kết' }] }]);
  await mount('/documents/print-hint-doc');
  const editorCanvas = document.querySelector<HTMLElement>('[data-content-width]')!;
  assert(!editorCanvas.textContent?.includes('Đã lưu'), 'Editor canvas must not render "Đã lưu" status strip');
  assert(!editorCanvas.textContent?.includes('Cập nhật '), 'Editor canvas must not render "Cập nhật ..." timestamp strip');
  const bottomPrompt = Array.from(document.querySelectorAll('span')).find((s) => s.textContent?.includes('Gõ nội dung hoặc gõ / để mở tiện ích...'))!;
  assert(bottomPrompt.closest('.no-print'));

  // 5. Global print stylesheet enforces [data-print-mirror], [data-print-source], [data-linked-text], and .main-header print rules
  const indexCss = readFileSync(new URL('../../src/styles/global.css', import.meta.url), 'utf8');
  assert(indexCss.includes('[data-print-mirror]'));
  assert(indexCss.includes('[data-print-source]'));
  assert(indexCss.includes('.main-header'));
  assert(indexCss.includes('position: static !important'));
});

test('Quick Note header title input selects all text on focus/click for immediate inline rename', async () => {
  const { getStoredQuickNotes } = await import('@/features/quick-notes/utils/quickNotes');
  await mount('/private');
  await click(document.querySelector('aside button[aria-label="Quick Note"]'));
  const modal = document.querySelector<HTMLElement>('[data-quick-note-modal]')!;
  const bodyTextarea = modal.querySelector<HTMLTextAreaElement>('[data-block-id] textarea')!;
  const titleInput = modal.querySelector<HTMLInputElement>('input[aria-label="Tiêu đề ghi chú nhanh"]')!;
  assert(titleInput.classList.contains('select-text'));

  // 1. Untitled note with body content 'aaa': clicking/focusing title promotes 'aaa' and selects all text
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(bodyTextarea, 'aaa');
    bodyTextarea.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert.equal(titleInput.value, '');
  assert.equal(titleInput.getAttribute('placeholder'), 'aaa');

  let mouseUpEvent!: MouseEvent;
  await act(async () => {
    titleInput.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    titleInput.focus();
    mouseUpEvent = new window.MouseEvent('mouseup', { bubbles: true, cancelable: true });
    titleInput.dispatchEvent(mouseUpEvent);
  });
  assert.equal(mouseUpEvent.defaultPrevented, true, 'Initial click mouseup must not collapse select-all');
  assert.equal(titleInput.value, 'aaa');
  assert.equal(titleInput.selectionStart, 0);
  assert.equal(titleInput.selectionEnd, 'aaa'.length);

  // 2. Blurring without modifying keeps derived title dynamic (draft.title stays '')
  await act(async () => {
    titleInput.blur();
  });
  assert.equal(titleInput.value, '');

  // 3. Re-focus, rename to 'Tên ghi chú mới', blur, then click again -> selects full explicit title
  await act(async () => {
    titleInput.focus();
  });
  assert.equal(titleInput.selectionStart, 0);
  assert.equal(titleInput.selectionEnd, 'aaa'.length);

  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(titleInput, 'Tên ghi chú mới');
    titleInput.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  await act(async () => {
    titleInput.blur();
  });
  await act(async () => { await new Promise((r) => setTimeout(r, 400)); });
  assert.equal(getStoredQuickNotes()[0]?.title, 'Tên ghi chú mới');

  await act(async () => {
    titleInput.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    titleInput.focus();
    mouseUpEvent = new window.MouseEvent('mouseup', { bubbles: true, cancelable: true });
    titleInput.dispatchEvent(mouseUpEvent);
  });
  assert.equal(titleInput.selectionStart, 0);
  assert.equal(titleInput.selectionEnd, 'Tên ghi chú mới'.length);

  // 4. Subsequent click while already focused allows normal caret placement without preventing mouseup default
  await act(async () => {
    titleInput.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    mouseUpEvent = new window.MouseEvent('mouseup', { bubbles: true, cancelable: true });
    titleInput.dispatchEvent(mouseUpEvent);
  });
  assert.equal(mouseUpEvent.defaultPrevented, false);
});




test('editor selects and copies blocks inside a drag rectangle and clears selection on outside clicks', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  saveStoredDocuments([{ ...base, id: 'margin-selection', blocks: [
    { id: 'margin-first', type: 'paragraph', content: 'First selected paragraph' },
    { id: 'margin-second', type: 'paragraph', content: 'Second selected paragraph' },
  ] }]);
  await mount('/documents/margin-selection');
  const container = document.getElementById('document-editor-container')!;
  const surface = container.closest<HTMLElement>('[data-block-selection-surface]')!;
  const rectangle = () => surface.querySelector<HTMLElement>('[data-block-selection-marquee]');
  Object.defineProperties(surface, { clientWidth: { value: 600 }, clientHeight: { value: 400 } });
  const blocks = Array.from(container.querySelectorAll<HTMLElement>('[data-block-id]'));
  blocks.forEach((block, index) => {
    block.getBoundingClientRect = () => ({ top: 100 + index * 50, bottom: 150 + index * 50, height: 50, left: 100, right: 500, width: 400, x: 100, y: 100 + index * 50, toJSON() {} });
  });
  const mouse = (target: EventTarget, type: string, clientX: number, clientY: number) => act(async () => {
    target.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY, detail: 1 }));
  });
  await mouse(surface, 'mousedown', 30, 120);
  assert.equal(rectangle(), null);
  assert(blocks.every(block => !block.dataset.blockSelected));
  await mouse(window, 'mousemove', 70, 175);
  assert.equal(rectangle()?.style.width, '40px');
  assert(blocks.every(block => !block.dataset.blockSelected), 'The rectangle must also overlap a block horizontally');
  await mouse(window, 'mousemove', 250, 175);
  assert.equal(rectangle()?.style.left, '30px');
  assert.equal(rectangle()?.style.top, '120px');
  assert.equal(rectangle()?.style.width, '220px');
  assert.equal(rectangle()?.style.height, '55px');
  assert(blocks.every(block => block.dataset.blockSelected === 'true'));
  await mouse(window, 'mouseup', 250, 175);
  assert.equal(rectangle(), null);
  assert.equal(document.activeElement, container);
  assert(blocks.every(block => block.dataset.blockSelected === 'true'));
  const formatMenu = () => document.querySelector('[aria-label="Định dạng văn bản"]');
  assert.equal(formatMenu(), null, 'Completing a multi-block drag must not auto-open the formatting dialog');
  await act(async () => {
    blocks[0].dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, button: 2, clientX: 120, clientY: 140 }));
    blocks[0].dispatchEvent(new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 140 }));
  });
  assert(formatMenu(), 'Right-clicking selected blocks must open the formatting dialog');
  const bold = formatMenu()!.querySelector('[aria-label="Đậm"]')!;
  await mouse(bold, 'mousedown', 180, 220);
  await mouse(bold, 'mouseup', 180, 220);
  await click(bold);
  assert(blocks.every(block => block.querySelector('textarea')?.parentElement?.style.fontWeight === '700'));
  const copied = new Map<string, string>();
  const copy = new window.Event('copy', { bubbles: true, cancelable: true });
  Object.defineProperty(copy, 'clipboardData', { value: { setData: (type: string, value: string) => copied.set(type, value) } });
  await act(async () => container.dispatchEvent(copy));
  assert.match(copied.get('text/plain')!, /First selected paragraph/);
  assert.match(copied.get('text/plain')!, /Second selected paragraph/);
  await mouse(surface, 'mousedown', 30, 120);
  await mouse(window, 'mouseup', 30, 120);
  assert(blocks.every(block => !block.dataset.blockSelected));
  assert.equal(formatMenu(), null);

  const first = blocks[0].querySelector('textarea')!;
  const second = blocks[1].querySelector('textarea')!;
  await mouse(first, 'mousedown', 160, 120);
  await mouse(second, 'mousemove', 200, 175);
  await mouse(second, 'mouseup', 200, 175);
  assert.equal(formatMenu(), null, 'Dragging across text lines must not auto-open the formatting dialog');
  await act(async () => {
    second.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, button: 2, clientX: 200, clientY: 175 }));
    second.dispatchEvent(new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 200, clientY: 175 }));
  });
  assert(formatMenu(), 'Right-clicking dragged multi-block selection must open the formatting dialog');
  await mouse(second, 'mousedown', 200, 175);
  await mouse(second, 'mouseup', 200, 175);
  assert.equal(formatMenu(), null);

  const spacer = surface.querySelector('[data-editor-bottom-spacer]')!;
  await mouse(spacer, 'mousedown', 250, 230);
  await mouse(window, 'mousemove', 130, 170);
  await mouse(window, 'mouseup', 130, 170);
  assert.equal(blocks[0].dataset.blockSelected, undefined);
  assert.equal(blocks[1].dataset.blockSelected, 'true');
  await mouse(spacer, 'click', 130, 170);
  assert.equal(container.querySelectorAll('[data-block-id]').length, 2, 'Releasing a drag must not insert a new block');

  const outside = document.querySelector('[data-doc-header-actions]')!;
  outside.addEventListener('mousedown', event => event.stopPropagation(), { once: true });
  await mouse(outside, 'mousedown', 500, 35);
  assert(blocks.every(block => !block.dataset.blockSelected));
});

test('document tab bar displays opened documents above the breadcrumb, switches tabs, opens new tabs and closes tabs', async () => {
  await mount('/documents/doc_personal_production_meeting');
  const tabBar = () => document.querySelector('[data-doc-tab-bar]');
  assert(tabBar(), 'Expected tab bar to render in document view');
  assert.equal(tabBar()!.querySelectorAll('[role="tab"]').length, 1);
  assert.equal(tabBar()!.querySelector('[role="tab"][aria-selected="true"]')?.textContent?.trim(), 'Biên bản giao ban sản xuất');

  // Verify the tab bar never uses horizontal scrolling and tabs auto-shrink evenly
  assert(tabBar()!.className.includes('overflow-hidden') && !tabBar()!.className.includes('overflow-x-auto'));
  const firstTabItem = tabBar()!.querySelector('[data-doc-tab]')!;
  assert(firstTabItem.className.includes('flex-1') && firstTabItem.className.includes('min-w-0'));

  // Verify the tab bar renders above the breadcrumb row, and action buttons share the breadcrumb row
  const breadcrumbRow = document.querySelector('[data-doc-breadcrumb-row]');
  const breadcrumbButton = Array.from(breadcrumbRow?.querySelectorAll('button') ?? []).find(
    el => el.textContent?.trim() === 'Ghi chép của tôi',
  );
  assert(breadcrumbRow && breadcrumbButton, 'Expected breadcrumb row and breadcrumb button to render');
  assert(breadcrumbRow.querySelector('[data-doc-header-actions]'), 'Action buttons must be on the same row as breadcrumb');
  assert(
    Boolean(tabBar()!.compareDocumentPosition(breadcrumbRow) & window.Node.DOCUMENT_POSITION_FOLLOWING),
    'Tab bar must precede the breadcrumb row in DOM order',
  );

  // Open a second and third document in the same session to verify tabs accumulate in order
  await mount('/documents/doc_personal_meeting_minutes');
  await mount('/documents/doc_idea_ai_summary');

  const tabs = Array.from(tabBar()!.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  assert.deepEqual(
    tabs.map(el => el.textContent?.trim()),
    ['Biên bản giao ban sản xuất', 'Biên bản cuộc họp', 'Ý tưởng trợ lý tóm tắt ghi chú AI'],
  );
  assert.equal(tabs[2].getAttribute('aria-selected'), 'true');

  // Switch back to the first tab via tab click
  await click(tabs[0]);
  assert.equal(window.location.pathname, '/documents/doc_personal_production_meeting');
  assert.equal(
    tabBar()!.querySelector('[role="tab"][aria-selected="true"]')?.textContent?.trim(),
    'Biên bản giao ban sản xuất',
  );

  // Fullscreen hides the tab bar and exiting restores it
  await click(document.querySelector('button[aria-label="Xem toàn màn hình"]'));
  assert.equal(tabBar(), null);
  await click(document.querySelector('button[aria-label="Quay lại chế độ vừa đọc"]'));
  assert(tabBar(), 'Exiting fullscreen must restore the document tab bar');

  // Close an inactive tab without switching away from the active document
  await click(tabBar()!.querySelector('button[aria-label="Đóng tab Biên bản cuộc họp"]'));
  assert.deepEqual(
    Array.from(tabBar()!.querySelectorAll('[role="tab"]'), el => el.textContent?.trim()),
    ['Biên bản giao ban sản xuất', 'Ý tưởng trợ lý tóm tắt ghi chú AI'],
  );
  assert.equal(window.location.pathname, '/documents/doc_personal_production_meeting');

  // No '+' button next to tabs
  assert.equal(tabBar()!.querySelector('button[aria-label="Mở tab tài liệu mới"]'), null);

  // Closing the active tab switches to the remaining adjacent tab
  await click(tabBar()!.querySelector('button[aria-label="Đóng tab Biên bản giao ban sản xuất"]'));
  assert.equal(tabBar()!.querySelectorAll('[role="tab"]').length, 1);
  assert.equal(window.location.pathname, '/documents/doc_idea_ai_summary');

  // Closing the last tab returns to the closed document's folder/space view
  await click(tabBar()!.querySelector('button[aria-label="Đóng tab Ý tưởng trợ lý tóm tắt ghi chú AI"]'));
  assert.equal(tabBar(), null);
  assert.equal(window.location.pathname, '/folders/fld_ideas');
});

test('personal workspace auto-saves continuously while company workspace opens in view mode with manual edit and save', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const personalBase = getStoredDocuments().find(doc => doc.space === 'personal' && !doc.isTrash)!;
  const companyBase = getStoredDocuments().find(doc => doc.space === 'company' && !doc.isTrash)!;
  saveStoredDocuments([
    {
      ...personalBase,
      id: 'ws-personal-doc',
      title: 'Ghi chú cá nhân',
      permission: 'owner',
      blocks: [{ id: 'ws-p-1', type: 'paragraph', content: 'Nội dung cá nhân ban đầu' }],
    },
    {
      ...companyBase,
      id: 'ws-company-doc',
      title: 'Tài liệu công ty',
      permission: 'editor',
      blocks: [{ id: 'ws-c-1', type: 'paragraph', content: 'Nội dung công ty gốc' }],
    },
    {
      ...companyBase,
      id: 'ws-company-viewer',
      title: 'Tài liệu chỉ xem',
      permission: 'viewer',
      blocks: [{ id: 'ws-cv-1', type: 'paragraph', content: 'Chỉ xem' }],
    },
  ]);

  // 1. Personal workspace: editable immediately, shows auto-save status on breadcrumb row, no Edit/Save button
  await mount('/documents/ws-personal-doc');
  assert.equal(document.querySelector('button[aria-label="Chỉnh sửa tài liệu"]'), null);
  assert.equal(document.querySelector('button[aria-label="Lưu thay đổi"]'), null);
  assert.equal(document.querySelector('[data-save-status]')?.textContent?.trim(), 'Đã lưu');

  const pInput = document.querySelector<HTMLTextAreaElement>('[data-block-id="ws-p-1"] textarea')!;
  assert.equal(pInput.disabled, false);
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(pInput, 'Đã tự động sửa');
    pInput.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert.equal(document.querySelector('[data-save-status]')?.textContent?.trim(), 'Đang lưu…');
  await new Promise(resolve => setTimeout(resolve, 420));
  assert.equal(document.querySelector('[data-save-status]')?.textContent?.trim(), 'Đã lưu');
  assert.equal(getStoredDocuments().find(d => d.id === 'ws-personal-doc')?.blocks[0].content, 'Đã tự động sửa');

  // 2. Company workspace with viewer role: view mode only, no Edit button
  await mount('/documents/ws-company-viewer');
  assert.equal(document.querySelector('[data-doc-mode="view"]'), null);
  assert.equal(document.querySelector('[data-doc-mode="edit"]'), null);
  assert.equal(document.querySelector('button[aria-label="Chỉnh sửa tài liệu"]'), null);

  // 3. Company workspace with editor role: starts in View mode, requires clicking Edit, tracks unsaved dot & confirms leave
  await mount('/documents/ws-company-doc');
  assert.equal(document.querySelector('[data-doc-mode="view"]'), null);
  assert.equal(document.querySelector('[data-doc-mode="edit"]'), null);
  const companyTitle = () => document.querySelector<HTMLTextAreaElement>('textarea[aria-label="Tiêu đề ghi chú"]')!;
  const companyBlockInput = () => document.querySelector<HTMLTextAreaElement>('[data-block-id="ws-c-1"] textarea')!;
  assert.equal(companyTitle().disabled, true);
  assert.equal(companyBlockInput().readOnly, true);
  const editButton = document.querySelector<HTMLButtonElement>('button[aria-label="Chỉnh sửa tài liệu"]')!;
  assert(editButton.nextElementSibling?.hasAttribute('data-document-role'), 'Edit button must be placed on the left beside the role pill');

  await click(editButton);
  assert.equal(document.querySelector('[data-doc-mode="edit"]')?.textContent?.trim(), 'Đang chỉnh sửa');
  assert(document.querySelector('button[aria-label="Hủy chỉnh sửa"]'));
  assert(document.querySelector('button[aria-label="Lưu thay đổi"]'));
  assert.equal(companyTitle().disabled, false);
  assert.equal(companyBlockInput().disabled, false);
  assert.equal(companyBlockInput().readOnly, false);

  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(companyBlockInput(), 'Bản nháp chưa lưu');
    companyBlockInput().dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert.equal(document.querySelector('[data-save-status="unsaved"]')?.textContent?.trim(), 'Chưa lưu thay đổi');
  assert(document.querySelector('[data-doc-tab-dirty="ws-company-doc"]'), 'Dirty dot must show on company tab');
  await new Promise(resolve => setTimeout(resolve, 420));
  assert.equal(
    getStoredDocuments().find(d => d.id === 'ws-company-doc')?.blocks[0].content,
    'Nội dung công ty gốc',
    'Company edits must NOT auto-save before clicking Lưu',
  );

  // Cancel edit with unsaved changes opens confirmation and discarding restores saved content
  await click(document.querySelector('button[aria-label="Hủy chỉnh sửa"]'));
  const cancelDialog = document.querySelector('[role="alertdialog"]')!;
  assert(cancelDialog.textContent?.includes('Hủy các thay đổi chưa lưu?'));
  await click(button('Ở lại chỉnh sửa', cancelDialog));
  assert.equal(document.querySelector('[role="alertdialog"]'), null);
  assert.equal(companyBlockInput().value, 'Bản nháp chưa lưu');

  await click(document.querySelector('button[aria-label="Hủy chỉnh sửa"]'));
  await click(button('Bỏ thay đổi', document.querySelector('[role="alertdialog"]')!));
  assert.equal(document.querySelector('[data-doc-mode="edit"]'), null);
  assert.equal(companyTitle().disabled, true);
  assert.equal(companyBlockInput().value, 'Nội dung công ty gốc');
  assert.equal(document.querySelector('[data-doc-tab-dirty="ws-company-doc"]'), null);

  // Edit again and trigger leave guard when switching tabs -> Save & Continue persists changes and navigates
  await click(document.querySelector('button[aria-label="Chỉnh sửa tài liệu"]'));
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(companyBlockInput(), 'Nội dung công ty đã xuất bản');
    companyBlockInput().dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  await click(document.querySelector('[data-doc-tab="ws-personal-doc"] button[role="tab"]'));
  const leaveDialog = document.querySelector('[role="alertdialog"]')!;
  assert(leaveDialog.textContent?.includes('Bạn có thay đổi chưa lưu'));
  await click(button('Lưu và tiếp tục', leaveDialog));
  assert.equal(window.location.pathname, '/documents/ws-personal-doc');
  assert.equal(
    getStoredDocuments().find(d => d.id === 'ws-company-doc')?.blocks[0].content,
    'Nội dung công ty đã xuất bản',
  );

  // Return to company doc and verify manual Ctrl+S save returns to View mode
  await click(document.querySelector('[data-doc-tab="ws-company-doc"] button[role="tab"]'));
  assert.equal(document.querySelector('[data-doc-mode="edit"]'), null);
  assert.equal(companyTitle().disabled, true);
  await click(document.querySelector('button[aria-label="Chỉnh sửa tài liệu"]'));
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(companyBlockInput(), 'Lưu bằng Ctrl+S');
    companyBlockInput().dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  await act(async () => {
    window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true, cancelable: true }));
  });
  assert.equal(document.querySelector('[data-doc-mode="edit"]'), null);
  assert.equal(companyTitle().disabled, true);
  assert.equal(getStoredDocuments().find(d => d.id === 'ws-company-doc')?.blocks[0].content, 'Lưu bằng Ctrl+S');

  // 4. Creating a brand-new document in company workspace opens directly in Edit mode
  await mount('/company');
  await act(async () => {
    window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'n', ctrlKey: true, altKey: true, bubbles: true, cancelable: true }));
  });
  assert.equal(document.querySelector('[data-doc-mode="edit"]')?.textContent?.trim(), 'Đang chỉnh sửa');
  assert(document.querySelector('button[aria-label="Lưu thay đổi"]'));
});

test('company briefing minutes sample renders verbatim content, images, tables and links in company workspace', async () => {
  await mount('/company');
  assert(document.querySelector('main')?.textContent?.includes('Biên bản họp giao ban'));
  await mount('/documents/doc_company_briefing_minutes');
  assert.equal(document.querySelector('[data-doc-mode="view"]'), null);
  assert(document.querySelector('button[aria-label="Chỉnh sửa tài liệu"]'));
  const main = document.querySelector('main')!;
  assert(main.textContent?.includes('1. Chỉ đạo chung'));
  assert(main.textContent?.includes('III. TÌNH HÌNH HÀNH CHÍNH NHÂN SỰ'));
  assert(main.textContent?.includes('6. Thảo luận khác'));
  assert.equal(main.querySelectorAll('table').length, 9);
  assert.equal(main.querySelectorAll('img[src^="/samples/briefing/"]').length, 8);
  assert.equal(main.querySelectorAll('a[href^="http"]').length, 41);
});

test('meeting minutes template follows the briefing minutes structure and tables', async () => {
  await mount('/templates');
  await click(document.querySelector('main article button[aria-label="Sử dụng mẫu Biên bản cuộc họp"]'));
  const main = document.querySelector('main')!;
  for (const heading of [
    'Thành phần tham dự',
    '1. Chỉ đạo chung',
    '2. Kiến trúc, công nghệ',
    '3. Chỉ đạo, truyền thông chung của Ngạch thi công',
    '3. Quy trình, bài học kinh nghiệm, tình hình xử lý yêu cầu',
    '4. Chỉ đạo xử lý lỗi & An ninh phần mềm',
    'III. TÌNH HÌNH HÀNH CHÍNH NHÂN SỰ',
    '5. Quy trình, quy định ISO',
    '6. Thảo luận khác',
  ]) {
    assert(main.textContent?.includes(heading), `Missing heading: ${heading}`);
  }
  assert.equal(main.querySelectorAll('table').length, 10);
});

test('editor more menu opens revision history sidebar, highlights additions in green and deletions in red, and records manual company edits', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const { INITIAL_DOCUMENTS } = await import('@/mocks/mockData');
  saveStoredDocuments([
    {
      ...structuredClone(INITIAL_DOCUMENTS[0]),
      id: 'hist-company-doc',
      title: 'Tài liệu kiểm tra lịch sử',
      space: 'company',
      folderId: null,
      permission: 'owner',
      isPrivate: false,
      createdAt: '2026-12-05T08:00:00Z',
      updatedAt: '2026-12-06T15:30:00Z',
      blocks: [
        { id: 'hb-1', type: 'paragraph', content: 'Nội dung ban đầu giữ lại' },
        { id: 'hb-2', type: 'paragraph', content: 'Dòng này sẽ bị thay thế' },
      ],
    },
  ]);

  await mount('/documents/hist-company-doc');
  await click(document.querySelector('button[title="Tùy chọn khác"]'));
  await click(button('Lịch sử chỉnh sửa'));

  const sidebar = () => document.querySelector<HTMLElement>('[data-history-sidebar]');
  assert(sidebar(), 'Revision history sidebar should appear');
  const cards = sidebar()!.querySelectorAll('[data-history-version-card]');
  assert(cards.length >= 2, 'Expected collaborator version cards');
  assert.match(sidebar()!.textContent || '', /Phiên bản hiện tại/);
  assert.match(sidebar()!.textContent || '', /\d{2}:\d{2}, \d{2}\/\d{2}\/\d{4}/);

  // Current seeded version shows both green added/updated highlights and red deleted draft line
  const canvas = () => document.querySelector<HTMLElement>('[data-history-canvas]');
  assert(canvas()!.querySelectorAll('[data-diff-kind="added"]').length >= 1, 'Expected green highlight for added/updated lines');
  assert(canvas()!.querySelectorAll('[data-diff-kind="removed"]').length >= 1, 'Expected red highlight for removed lines');

  // Toggling highlight checkbox removes diff markers
  const highlightCheckbox = sidebar()!.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
  assert.equal(highlightCheckbox.checked, true);
  await act(async () => {
    highlightCheckbox.click();
  });
  assert.equal(canvas()!.querySelectorAll('[data-diff-kind]').length, 0);

  // Exit history, enter edit mode, edit and manually save a new version
  await click(document.querySelector('button[aria-label="Thoát lịch sử chỉnh sửa"]'));
  assert.equal(sidebar(), null);

  await click(document.querySelector('button[aria-label="Chỉnh sửa tài liệu"]'));
  const secondTextarea = document.querySelector<HTMLTextAreaElement>('[data-block-id="hb-2"] textarea')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(secondTextarea, 'Dòng đã được chỉnh sửa mới');
    secondTextarea.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  await click(document.querySelector('button[aria-label="Lưu thay đổi"]'));

  await click(document.querySelector('button[title="Tùy chọn khác"]'));
  await click(button('Lịch sử chỉnh sửa'));
  assert(sidebar()!.querySelectorAll('[data-history-version-card]').length === cards.length + 1);
  assert.match(canvas()!.textContent || '', /Dòng này sẽ bị thay thế/);
  assert.match(canvas()!.textContent || '', /Dòng đã được chỉnh sửa mới/);
  const removedTexts = Array.from(canvas()!.querySelectorAll('[data-diff-kind="removed"]')).map(el => el.textContent);
  const addedTexts = Array.from(canvas()!.querySelectorAll('[data-diff-kind="added"]')).map(el => el.textContent);
  assert(removedTexts.some(t => t?.includes('Dòng này sẽ bị thay thế')));
  assert(addedTexts.some(t => t?.includes('Dòng đã được chỉnh sửa mới')));
});

test('users can create custom note templates via dialog, edit in BlockEditor, filter by "Của tôi" / "Có sẵn", and save any note as a template', async () => {
  const setControlValue = async (el: HTMLInputElement | HTMLTextAreaElement, value: string) => {
    await act(async () => {
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, value);
      el.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
  };

  // 1. Click "Tạo mẫu" -> open dialog -> Cancel stays on /templates
  await mount('/templates');
  await click(document.querySelector('button[aria-label="Tạo mẫu"]'));
  let createDialog = document.querySelector<HTMLElement>('[role="dialog"][aria-labelledby="create-template-dialog-title"]');
  assert(createDialog, 'CreateTemplateDialog should open');
  await click(button('Hủy', createDialog));
  assert.equal(document.querySelector('[role="dialog"][aria-labelledby="create-template-dialog-title"]'), null);
  assert.equal(window.location.pathname, '/templates');

  // 2. Click "Tạo mẫu" -> fill name & short description -> click "Tạo" -> opens real BlockEditor
  await click(document.querySelector('button[aria-label="Tạo mẫu"]'));
  createDialog = document.querySelector<HTMLElement>('[role="dialog"][aria-labelledby="create-template-dialog-title"]');
  assert(createDialog);
  await setControlValue(createDialog.querySelector<HTMLInputElement>('input[aria-label="Tên mẫu"]')!, 'Mẫu báo cáo Sprint');
  await setControlValue(createDialog.querySelector<HTMLTextAreaElement>('textarea[aria-label="Mô tả ngắn"]')!, 'Tổng kết mục tiêu và vướng mắc theo Sprint');
  await click(button('Tạo', createDialog));

  assert.match(window.location.pathname, /^\/templates\/tpl_custom_/);
  assert(document.querySelector('#document-editor-container'), 'Real BlockEditor should mount for template editing');
  assert.equal(document.querySelector<HTMLTextAreaElement>('textarea[aria-label="Tiêu đề ghi chú"]')?.value, 'Mẫu báo cáo Sprint');

  const firstBlockInput = document.querySelector<HTMLTextAreaElement>('#document-editor-container [data-block-id] textarea')!;
  await setControlValue(firstBlockInput, '1. Mục tiêu Sprint');
  await click(button('Hoàn tất mẫu'));

  assert.equal(window.location.pathname, '/templates');
  const sprintCard = Array.from(document.querySelectorAll('main article')).find(card => card.textContent?.includes('Mẫu báo cáo Sprint'));
  assert(sprintCard, 'Created custom template card should appear in gallery');
  assert.equal(sprintCard.querySelector('[data-template-origin-pill="custom"]')?.textContent, 'Của tôi');

  // Filter by "Của tôi" and "Có sẵn"
  await click(button('Của tôi', document.querySelector('[aria-label="Phạm vi mẫu"]')!));
  assert.equal(document.querySelectorAll('main article').length, 1);
  await click(button('Có sẵn', document.querySelector('[aria-label="Phạm vi mẫu"]')!));
  assert(!Array.from(document.querySelectorAll('main article')).some(card => card.textContent?.includes('Mẫu báo cáo Sprint')));
  await click(button('Tất cả', document.querySelector('[aria-label="Phạm vi mẫu"]')!));

  // Use custom template while in personal workspace -> creates inside personal space
  await click(document.querySelector('button[aria-label="Sử dụng mẫu Mẫu báo cáo Sprint"]'));
  assert.match(window.location.pathname, /^\/documents\/doc_/);
  assert.match(document.querySelector('main')?.textContent || '', /1\. Mục tiêu Sprint/);
  const createdFromSprintId = decodeURIComponent(window.location.pathname.split('/').pop()!);
  assert.equal(getStoredDocuments().find(d => d.id === createdFromSprintId)?.space, 'personal');

  // 3. Save an open document as a template via More menu ("...")
  await click(document.querySelector('button[title="Tùy chọn khác"]'));
  await click(button('Lưu thành mẫu'));
  const saveDialog = document.querySelector<HTMLElement>('[role="dialog"][aria-labelledby="save-template-modal-title"]');
  assert(saveDialog, 'SaveAsTemplateModal should open');
  await setControlValue(saveDialog.querySelector<HTMLInputElement>('input[aria-label="Tên mẫu"]')!, 'Mẫu lưu từ tài liệu');
  await click(saveDialog.querySelector('button[aria-label="Mẫu của tôi"]'));
  await click(button('Lưu mẫu', saveDialog));
  assert.equal(document.querySelector('[role="dialog"][aria-labelledby="save-template-modal-title"]'), null);

  // Verify saved template shows up under "Của tôi" pill and can be deleted
  await mount('/templates');
  await click(button('Của tôi', document.querySelector('[aria-label="Phạm vi mẫu"]')!));
  assert(Array.from(document.querySelectorAll('main article')).some(card => card.textContent?.includes('Mẫu lưu từ tài liệu')));
  await click(document.querySelector('button[aria-label="Xem trước Mẫu lưu từ tài liệu"]'));
  await click(document.querySelector('button[aria-label="Xóa mẫu Mẫu lưu từ tài liệu"]'));
  await click(button('Xóa', document.querySelector('[role="dialog"][aria-label="Xem trước Mẫu lưu từ tài liệu"]')!));
  assert(!Array.from(document.querySelectorAll('main article')).some(card => card.textContent?.includes('Mẫu lưu từ tài liệu')));
});

test('template cards display "Có sẵn" gray pill and create new docs inside the active workspace', async () => {
  // 1. From personal space ("Ghi chép của tôi"), built-in templates display gray "Có sẵn" pill and using "Biên bản cuộc họp" creates in personal space
  await mount('/private');
  await click(button('Mẫu ghi chú', document.querySelector('aside')!));
  const cards = Array.from(document.querySelectorAll('main article'));
  assert(cards.length > 0);
  for (const card of cards) {
    const pill = card.querySelector('[data-template-origin-pill]');
    assert(pill, 'Every template card must display an origin pill');
    assert.equal(pill.textContent, 'Có sẵn');
    assert.equal(pill.getAttribute('data-template-origin-pill'), 'system');
  }
  const meetingCard = cards.find(card => card.textContent?.includes('Biên bản cuộc họp'))!;
  await click(meetingCard.querySelector('button[aria-label="Sử dụng mẫu Biên bản cuộc họp"]'));
  const personalDocId = decodeURIComponent(window.location.pathname.split('/').pop()!);
  const personalDoc = getStoredDocuments().find(doc => doc.id === personalDocId)!;
  assert.equal(personalDoc.space, 'personal');
  assert.equal(document.querySelector('[data-doc-breadcrumb-row]')?.textContent?.includes('Ghi chép của tôi'), true);

  // 2. From company space ("Tài liệu công ty"), using "Ghi chú cá nhân" creates in company space
  await mount('/company');
  await click(button('Mẫu ghi chú', document.querySelector('aside')!));
  const personalCard = Array.from(document.querySelectorAll('main article')).find(card => card.textContent?.includes('Ghi chú cá nhân'))!;
  assert.equal(personalCard.querySelector('[data-template-origin-pill]')?.textContent, 'Có sẵn');

  await click(personalCard.querySelector('button[aria-label="Sử dụng mẫu Ghi chú cá nhân"]'));
  const companyDocId = decodeURIComponent(window.location.pathname.split('/').pop()!);
  const companyDoc = getStoredDocuments().find(doc => doc.id === companyDocId)!;
  assert.equal(companyDoc.space, 'company');
  assert.equal(document.querySelector('[data-doc-breadcrumb-row]')?.textContent?.includes('Tài liệu công ty'), true);
});

test('templates gallery shows "Xem trước" button on cards and opens centered preview dialog on click', async () => {
  await mount('/templates');
  assert.equal(document.querySelector('[data-template-preview-dialog]'), null);
  assert.equal(document.querySelector('main aside'), null);

  const previewBtn = document.querySelector('button[aria-label="Xem trước Biên bản cuộc họp"]');
  assert(previewBtn);
  assert.equal(previewBtn.textContent?.trim(), 'Xem trước');
  await click(previewBtn);

  const dialog = () => document.querySelector<HTMLElement>('[role="dialog"][data-template-preview-dialog]');
  assert(dialog(), 'Centered preview dialog should open after clicking Xem trước');
  assert.equal(dialog()!.getAttribute('aria-label'), 'Xem trước Biên bản cuộc họp');
  assert.equal(dialog()!.querySelector('[data-template-preview-pager]'), null);
  assert.equal(dialog()!.textContent?.includes('Bao gồm các phần:'), false);
  assert.equal(button('Nhân bản thành mẫu mới', dialog()!), undefined);

  await click(dialog()!.querySelector('button[aria-label="Đóng xem trước"]'));
  assert.equal(dialog(), null);
});

test('header settings button navigates to /settings and configures company document save mode and creation display', async () => {
  await mount('/company');

  // 1. Settings icon right next to avatar navigates to /settings
  const accountEl = document.getElementById('User_Menu_Account');
  const settingsBtn = document.querySelector('button[aria-label="Thiết lập"]');
  assert(accountEl && settingsBtn);
  assert.equal(accountEl.previousElementSibling?.contains(settingsBtn), true);

  await click(settingsBtn);
  assert.equal(window.location.pathname, '/settings');
  assert.equal(heading(), 'Thiết lập tùy chọn lưu tài liệu');
  assert.equal(document.querySelector('[data-save-mode-option="manual"]')?.getAttribute('aria-checked'), 'true');
  assert.equal(document.querySelector('[data-save-mode-option="auto"]')?.getAttribute('aria-checked'), 'false');

  assert.equal(button('Mở Tài liệu công ty'), undefined);

  // 2. Default manual mode: creating a new company doc shows Save/Cancel actions (no banner or policy pill)
  await click(document.querySelector('button[aria-label="Quay lại"]'));
  assert.equal(window.location.pathname, '/company');
  await act(async () => {
    window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'n', ctrlKey: true, altKey: true, bubbles: true, cancelable: true }));
  });
  assert.equal(document.querySelector('[data-company-save-policy]'), null);
  assert.equal(document.querySelector('[data-company-save-banner]'), null);
  assert.equal(document.querySelector('[data-doc-mode="view"]'), null);
  assert.equal(document.querySelector('[data-doc-mode="edit"]')?.textContent?.trim(), 'Đang chỉnh sửa');
  assert(document.querySelector('button[aria-label="Lưu thay đổi"]'));

  // 3. Open /settings via header settings button (saving clean doc or navigating), switch company save mode to Auto-save
  await click(document.querySelector('button[aria-label="Lưu thay đổi"]'));
  await click(document.querySelector('button[aria-label="Thiết lập"]'));
  assert.equal(window.location.pathname, '/settings');
  await click(document.querySelector('[data-save-mode-option="auto"]'));
  assert.equal(document.querySelector('[data-save-mode-option="auto"]')?.getAttribute('aria-checked'), 'true');
  assert.equal(document.querySelector('[data-new-doc-mode="edit"]'), null);

  // 4. Create a new company doc in Auto-save mode -> editable immediately, shows Đã lưu status (no banner or policy pill)
  await click(document.querySelector('button[aria-label="Quay lại"]'));
  await act(async () => {
    window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'n', ctrlKey: true, altKey: true, bubbles: true, cancelable: true }));
  });
  assert.equal(document.querySelector('[data-company-save-policy]'), null);
  assert.equal(document.querySelector('[data-company-save-banner]'), null);
  assert.equal(document.querySelector('[data-save-status="saved"]')?.textContent?.trim(), 'Đã lưu');
  assert.equal(document.querySelector('button[aria-label="Chỉnh sửa tài liệu"]'), null);

  const createdId = decodeURIComponent(new URL(window.location.href).pathname.split('/').pop()!);
  const titleInput = document.querySelector<HTMLTextAreaElement>('textarea[aria-label="Tiêu đề ghi chú"]')!;
  assert.equal(titleInput.disabled, false);
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(titleInput, 'Tài liệu công ty auto save');
    titleInput.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert.equal(document.querySelector('[data-save-status="saving"]')?.textContent?.trim(), 'Đang lưu…');
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 420)); });
  assert.equal(document.querySelector('[data-save-status="saved"]')?.textContent?.trim(), 'Đã lưu');
  assert.equal(getStoredDocuments().find(d => d.id === createdId)?.title, 'Tài liệu công ty auto save');

  // 5. Switch back to Manual mode -> creating a new company doc restores manual edit/save behavior
  await click(document.querySelector('button[aria-label="Thiết lập"]'));
  assert.equal(document.querySelector('[data-new-doc-mode]'), null);
  await click(document.querySelector('[data-save-mode-option="manual"]'));
  await click(document.querySelector('button[aria-label="Quay lại"]'));
  await act(async () => {
    window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'n', ctrlKey: true, altKey: true, bubbles: true, cancelable: true }));
  });
  assert.equal(document.querySelector('[data-doc-mode="edit"]')?.textContent?.trim(), 'Đang chỉnh sửa');
  assert.equal(document.querySelector('[data-company-save-banner]'), null);
  assert(document.querySelector('button[aria-label="Lưu thay đổi"]'));
});

test('document editor renders Nội dung / Công việc / Tài liệu đính kèm tabs, right-click menu creates tasks, and attachments tab lists files', async () => {
  await mount('/documents/doc_company_briefing_minutes');

  // 1. Verify all 3 section tabs appear and "Nội dung" is active by default
  const contentTab = () => document.querySelector<HTMLButtonElement>('[data-doc-section-tab="content"]')!;
  const tasksTab = () => document.querySelector<HTMLButtonElement>('[data-doc-section-tab="tasks"]')!;
  const attachmentsTab = () => document.querySelector<HTMLButtonElement>('[data-doc-section-tab="attachments"]')!;
  assert(contentTab() && tasksTab() && attachmentsTab());
  assert.equal(contentTab().getAttribute('aria-selected'), 'true');
  assert.equal(tasksTab().getAttribute('aria-selected'), 'false');
  // Briefing sample already has 8 images so attachments tab reflects count 8
  assert.equal(document.querySelector('[data-doc-attachments-count]')?.textContent?.trim(), '8');

  // 2. Right-click or select text on "Nội dung" -> opens EditTextDialog with "Tạo công việc" & "Sao chép" inside it
  const firstBlock = document.querySelector<HTMLElement>('[data-block-id]')!;
  await act(async () => {
    firstBlock.dispatchEvent(new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 160 }));
  });
  assert.equal(document.querySelector('[data-editor-context-menu]'), null);
  const editDialog = document.querySelector('[role="dialog"][aria-label="Định dạng văn bản"]')!;
  assert(editDialog, 'Right-click must open EditTextDialog');
  assert(editDialog.textContent?.includes('Tạo công việc'));
  assert(editDialog.textContent?.includes('Sao chép'));

  // 3. Click "Tạo công việc" inside EditTextDialog -> opens task creation dialog with prefilled title & yellow Nguồn box
  await click(Array.from(editDialog.querySelectorAll('button')).find(btn => btn.textContent?.includes('Tạo công việc')));
  const modal = () => document.querySelector<HTMLElement>('[role="dialog"][data-task-modal]')!;
  assert(modal());
  const taskTitleInput = modal().querySelector<HTMLInputElement>('input[aria-label="Tên công việc"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(taskTitleInput, 'Thiết kế tính năng đính kèm tài liệu');
    taskTitleInput.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  const descInput = modal().querySelector<HTMLTextAreaElement>('textarea[aria-label="Mô tả công việc"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(descInput, 'Kiểm tra luồng tải tệp đính kèm');
    descInput.dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert(modal().querySelector('[data-task-source-box]')?.textContent?.includes('Nguồn:'));

  // Select assignee
  await click(modal().querySelector('button[aria-label="Chọn người thực hiện"]'));
  await click(Array.from(modal().querySelectorAll('button')).find(btn => btn.textContent?.includes('Việt Cường')));

  // Select deadline via calendar popover
  await click(modal().querySelector('button[aria-label="Chọn hạn hoàn thành"]'));
  const calPopover = modal().querySelector('[data-task-deadline-popover]')!;
  assert(calPopover);
  const firstDateBtn = calPopover.querySelector<HTMLButtonElement>('[data-calendar-date]')!;
  await click(firstDateBtn);
  await click(button('Lưu', calPopover));

  // Save task -> linked source text must render dashed blue underline + task checkbox icon, clickable to reopen task
  await click(button('Lưu', modal()));
  assert.equal(document.querySelector('[data-task-modal]'), null);
  assert.equal(document.querySelector('[data-doc-tasks-count]')?.textContent?.trim(), '1');
  const taskMark = firstBlock.querySelector<HTMLElement>('[data-task-highlight]')!;
  assert(taskMark, 'Linked text must render task highlight mark');
  assert(taskMark.className.includes('border-dashed'));
  assert(taskMark.className.includes('border-[#2563eb]'));
  const taskBadge = firstBlock.querySelector<HTMLButtonElement>('button[data-task-badge]')!;
  assert(taskBadge, 'Linked text must render inline task checkbox icon');
  await click(taskBadge);
  assert.equal(modal().getAttribute('aria-label'), 'Chi tiết công việc');
  assert.equal(modal().querySelector<HTMLInputElement>('input[aria-label="Tên công việc"]')?.value, 'Thiết kế tính năng đính kèm tài liệu');
  await click(modal().querySelector('button[aria-label="Đóng"]'));
  assert.equal(document.querySelector('[data-task-modal]'), null);

  // 4. Switch to "Công việc" tab -> renders full-width Công việc liên quan table with all expected columns and saved task
  await click(tasksTab());
  assert.equal(tasksTab().getAttribute('aria-selected'), 'true');
  const tasksView = document.querySelector('[data-doc-tasks-tab]')!;
  assert.equal(tasksView.querySelector('.max-w-6xl'), null, 'Công việc liên quan tab must span full width');
  assert.deepEqual(
    Array.from(tasksView.querySelectorAll('thead th'), th => th.textContent?.trim()),
    ['STT', 'Tên công việc', 'Mô tả', 'Tình trạng công việc', 'Hạn hoàn thành', 'Người thực hiện'],
  );
  assert(tasksView.textContent?.includes('Công việc liên quan'));
  assert(tasksView.textContent?.includes('Thiết kế tính năng đính kèm tài liệu'));
  assert(tasksView.textContent?.includes('Việt Cường'));
  assert(tasksView.textContent?.includes('Đang thực hiện'));

  // 5. Switch to "Tài liệu đính kèm" tab -> lists attachments cleanly with "Tải xuống tất cả" and opens preview dialog on click
  await click(attachmentsTab());
  assert.equal(attachmentsTab().getAttribute('aria-selected'), 'true');
  const attachmentsView = document.querySelector('[data-doc-attachments-tab]')!;
  assert(button('Tải xuống tất cả', attachmentsView));
  const rows = attachmentsView.querySelectorAll('[data-attachment-row]');
  assert.equal(rows.length, 8);
  assert(rows[0].querySelector('button[aria-label^="Tải xuống "]'), 'Each attachment row must expose a hover download action');
  assert.equal(rows[0].querySelector('button[aria-label^="Xóa "]'), null, 'Attachment rows must not show a delete action');
  await click(rows[0].querySelector('button')!);
  const previewDialog = document.querySelector('[data-attachment-preview-dialog]')!;
  assert(previewDialog, 'Clicking an attachment item must open the preview dialog');
  assert(previewDialog.textContent?.includes('Dung lượng:'));
  assert(button('Tải xuống', previewDialog));
  assert(previewDialog.querySelector('img'));
  await click(previewDialog.querySelector('button[aria-label="Đóng xem trước tài liệu đính kèm"]'));
  assert.equal(document.querySelector('[data-attachment-preview-dialog]'), null);
});

test('task highlight tracks selection range across edits and switches underline to green when completed', async () => {
  const { saveStoredDocuments } = await import('@/services/storage/storage');
  const base = getStoredDocuments().find(doc => !doc.isTrash)!;
  const fullText = 'Chịu trách nhiệm thực hiện: EM Dự án web';
  const targetSlice = 'EM Dự án web';
  saveStoredDocuments([{
    ...base,
    id: 'task-anchor-doc',
    space: 'personal',
    folderId: null,
    blocks: [{ id: 'task-anchor-block', type: 'paragraph', content: fullText }],
  }]);

  await mount('/documents/task-anchor-doc');
  const textarea = () => document.querySelector<HTMLTextAreaElement>('[data-block-id="task-anchor-block"] textarea')!;
  const start = fullText.indexOf(targetSlice);
  const end = start + targetSlice.length;
  await act(async () => {
    textarea().focus();
    textarea().setSelectionRange(start, end);
    textarea().dispatchEvent(new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 160, clientY: 160 }));
  });

  const editDialog = document.querySelector('[role="dialog"][aria-label="Định dạng văn bản"]')!;
  await click(Array.from(editDialog.querySelectorAll('button')).find(btn => btn.textContent?.includes('Tạo công việc')));
  const modal = () => document.querySelector<HTMLElement>('[role="dialog"][data-task-modal]')!;
  assert.equal(modal().querySelector<HTMLInputElement>('input[aria-label="Tên công việc"]')?.value, targetSlice);
  await click(button('Lưu', modal()));

  const blockEl = () => document.querySelector<HTMLElement>('[data-block-id="task-anchor-block"]')!;
  const mark = () => blockEl().querySelector<HTMLElement>('[data-task-highlight]')!;
  assert.equal(mark().textContent, targetSlice);
  assert(mark().className.includes('border-dashed'));
  assert(mark().className.includes('border-[#2563eb]'));
  assert(blockEl().querySelector('button[data-task-badge]'));

  // Insert prefix before anchored text -> highlight remains on exact target slice
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(textarea(), `Ghi chú: ${fullText}`);
    textarea().dispatchEvent(new window.Event('input', { bubbles: true }));
  });
  assert.equal(mark().textContent, targetSlice);

  // Click badge to reopen modal and toggle status to "Hoàn thành" -> switches to green dashed underline & green badge
  await click(blockEl().querySelector('button[data-task-badge]'));
  await click(modal().querySelector('button[aria-label="Trạng thái nhanh"]'));
  await click(button('Lưu', modal()));
  assert(mark().className.includes('border-[#16a34a]'));
  assert(blockEl().querySelector('button[data-task-badge]')?.className.includes('border-[#16a34a]'));
});

test('sidebar renders GẦN ĐÂY and TÀI LIỆU ĐƯỢC CHIA SẺ tabs opening filterable recent and shared pages', async () => {
  const prevSidebar2 = layoutConfig.useSidebar2;
  layoutConfig.useSidebar2 = true;
  try {
    await mount('/private');
    const sidebar = document.querySelector('aside')!;
    const recentBtn = button('GẦN ĐÂY', sidebar);
    const sharedBtn = button('TÀI LIỆU ĐƯỢC CHIA SẺ', sidebar);
    assert(recentBtn && sharedBtn, 'Sidebar2 must expose GẦN ĐÂY and TÀI LIỆU ĐƯỢC CHIA SẺ');

    // 1. Open GẦN ĐÂY -> /recent
    await click(recentBtn);
    assert.equal(window.location.pathname, '/recent');
    const recentPage = document.querySelector('[data-workspace-doc-list="recent"]')!;
    assert(recentPage, 'Recent page should render WorkspaceDocumentListView');
    assert(recentPage.textContent?.includes('Tên tài liệu'));
    assert(recentPage.textContent?.includes('Loại'));
    assert(recentPage.textContent?.includes('Vị trí'));
    assert(recentPage.textContent?.includes('Người tạo'));
    assert(recentPage.textContent?.includes('Cập nhật'));
    assert(recentPage.textContent?.includes('Chỉ hiển thị nội dung bạn có quyền truy cập.'));
    const totalRecent = recentPage.querySelectorAll('[data-doc-list-row]').length;
    assert(totalRecent > 3);
    assert(recentPage.querySelector('[data-doc-list-count]')?.textContent?.includes(`${totalRecent} tài liệu`));

    // Filter by "Ghi chép của tôi"
    await click(button('Loại tài liệu', recentPage));
    await click(button('Ghi chép của tôi', recentPage));
    const personalCount = recentPage.querySelectorAll('[data-doc-list-row]').length;
    assert(personalCount > 0 && personalCount < totalRecent);

    // Switch to Grid view
    await click(recentPage.querySelector('button[aria-label="Dạng lưới"]'));
    assert.equal(recentPage.querySelectorAll('[data-doc-list-card]').length, personalCount);

    // 2. Open TÀI LIỆU ĐƯỢC CHIA SẺ -> /shared-with-me
    await click(button('TÀI LIỆU ĐƯỢC CHIA SẺ', document.querySelector('aside')!));
    assert.equal(window.location.pathname, '/shared-with-me');
    const sharedPage = document.querySelector('[data-workspace-doc-list="shared-documents"]')!;
    assert(sharedPage);
    assert(sharedPage.textContent?.includes('Tài liệu công ty'));
    assert(sharedPage.textContent?.includes('Chỉ hiển thị nội dung bạn có quyền truy cập.'));
    assert(sharedPage.querySelectorAll('[data-doc-list-row]').length > 0);

    // 3. Multitab bar persists when navigating to a folder (or recent/shared) from sidebar
    await mount('/documents/doc_personal_production_meeting');
    await mount('/documents/doc_personal_meeting_minutes');
    const tabBar = () => document.querySelector('[data-doc-tab-bar]');
    assert.equal(tabBar()!.querySelectorAll('[role="tab"]').length, 2);

    await click(document.querySelector('aside [data-folder-id="fld_work"] span[role="button"]'));
    assert.equal(window.location.pathname, '/folders/fld_work');
    assert(tabBar(), 'Multitab bar must remain visible when opening a folder from sidebar');
    assert.equal(tabBar()!.querySelectorAll('[role="tab"]').length, 2);

    // Clicking a tab restores that document immediately
    await click(tabBar()!.querySelector('[data-doc-tab="doc_personal_production_meeting"] button[role="tab"]'));
    assert.equal(window.location.pathname, '/documents/doc_personal_production_meeting');
  } finally {
    layoutConfig.useSidebar2 = prevSidebar2;
  }
});
