import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngConfirm } from 'tesserang';
import { TngFileItem } from './file-manager-logic';
import { TngFileManager, TngFileMoveEvent, TngFileRenameEvent, TngFileUploadEvent } from './file-manager';

const seed = (): TngFileItem[] => [
  { id: 'docs', name: 'Documents', type: 'folder', parentId: null },
  { id: 'work', name: 'Work', type: 'folder', parentId: 'docs' },
  { id: 'pics', name: 'Pictures', type: 'folder', parentId: null },
  { id: 'a', name: 'report.pdf', type: 'file', parentId: null, size: 2048, mime: 'application/pdf' },
  { id: 'b', name: 'notes.txt', type: 'file', parentId: null, size: 12 },
  { id: 'c', name: 'photo.png', type: 'file', parentId: null, size: 4096 },
];

@Component({
  imports: [TngFileManager],
  template: `
    <tng-file-manager
      [(items)]="items"
      [(path)]="path"
      [(selection)]="selection"
      [readonly]="readonly()"
      [confirmDelete]="false"
      (rename)="renamed.push($event)"
      (remove)="removed.push($event)"
      (move)="moved.push($event)"
      (upload)="uploads.push($event)"
    />
  `,
})
class Host {
  items = signal<TngFileItem[]>(seed());
  path = signal<string | null>(null);
  selection = signal<string[]>([]);
  readonly = signal(false);
  renamed: TngFileRenameEvent[] = [];
  removed: TngFileItem[][] = [];
  moved: TngFileMoveEvent[] = [];
  uploads: TngFileUploadEvent[] = [];
}

@Component({
  imports: [TngFileManager],
  template: `
    <tng-file-manager
      [(items)]="items"
      [flat]="true"
      [pasteUpload]="true"
      [confirmDelete]="false"
      [uploadHandler]="handler"
      (itemToggle)="toggles.push($event)"
      (upload)="uploads.push($event)"
    >
      <ng-template #itemExtra let-item><i class="slot">{{ item.name }}</i></ng-template>
    </tng-file-manager>
  `,
})
class FlatHost {
  items = signal<TngFileItem[]>([
    { id: 'f', name: 'Folder', type: 'folder', parentId: null },
    { id: 'a', name: 'a.txt', type: 'file', parentId: 'f', size: 1, badge: 'Invoice', toggle: false },
    { id: 'b', name: 'b.txt', type: 'file', parentId: null, size: 2 },
  ]);
  toggles: { item: TngFileItem; value: boolean }[] = [];
  uploads: TngFileUploadEvent[] = [];
  release!: () => void;
  handler = () => new Promise<void>((r) => (this.release = r));
}

describe('TngFileManager flat mode', () => {
  async function setup() {
    TestBed.configureTestingModule({ imports: [FlatHost] });
    const f = TestBed.createComponent(FlatHost);
    f.detectChanges();
    await f.whenStable();
    const flush = async () => {
      f.detectChanges();
      await f.whenStable();
    };
    return { f, host: f.componentInstance, el: f.nativeElement as HTMLElement, flush };
  }

  it('lists every file without folders, tree or breadcrumb', async () => {
    const { el } = await setup();
    const names = Array.from(el.querySelectorAll('.tng-fm__item .tng-fm__label')).map((n) => n.textContent!.trim());
    expect(names).toEqual(['a.txt', 'b.txt']);
    expect(el.querySelector('.tng-fm__side')).toBeNull();
    expect(el.querySelector('.tng-fm__crumbs')).toBeNull();
  });

  it('shows the badge, the slot and a switch that emits itemToggle', async () => {
    const { host, el, flush } = await setup();
    expect(el.querySelector('.tng-fm__chip')!.textContent).toContain('Invoice');
    expect(el.querySelectorAll('.slot').length).toBe(2);
    const sw = el.querySelector<HTMLButtonElement>('[role=switch]')!;
    expect(sw.getAttribute('aria-checked')).toBe('false');
    sw.click();
    await flush();
    expect(host.toggles[0].value).toBe(true);
    expect(host.items().find((i) => i.id === 'a')!.toggle).toBe(true);
  });

  it('adds pasted files to the top level and marks them uploading until the handler finishes', async () => {
    const { host, el, flush } = await setup();
    const e = new Event('paste', { bubbles: true, cancelable: true });
    Object.assign(e, { clipboardData: { files: [new File(['x'], 'p.png', { type: 'image/png' })] } });
    el.querySelector('tng-file-manager')!.dispatchEvent(e);
    await flush();
    const added = host.items().find((i) => i.name === 'p.png')!;
    expect(added.parentId).toBeNull();
    // the state is the manager's own (it never writes `items` when an upload ends), so look at the row
    const chip = () => el.querySelector(`[data-id="${added.id}"] .tng-fm__chip`)?.textContent?.trim();
    expect(chip()).toBe('Uploading');
    expect(host.uploads.length).toBe(1);
    host.release();
    await flush();
    await flush();
    expect(chip()).toBeUndefined();
  });
});

describe('TngFileManager', () => {
  async function setup() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const flush = async () => {
      f.detectChanges();
      await f.whenStable();
    };
    const names = () => Array.from(el.querySelectorAll('.tng-fm__item .tng-fm__label')).map((n) => n.textContent!.trim());
    const item = (name: string) =>
      Array.from(el.querySelectorAll<HTMLElement>('.tng-fm__item')).find((i) => i.querySelector('.tng-fm__label')?.textContent!.trim() === name)!;
    const list = () => el.querySelector<HTMLElement>('[role="listbox"]')!;
    const key = (k: string, init: KeyboardEventInit = {}) =>
      list().dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }));
    return { f, el, flush, names, item, list, key, host: f.componentInstance };
  }

  it('lists the top level with folders first and shows the count', async () => {
    const { names, el } = await setup();
    expect(names()).toEqual(['Documents', 'Pictures', 'notes.txt', 'photo.png', 'report.pdf']);
    expect(el.querySelector('.tng-fm__status')!.textContent).toContain('5 items');
  });

  it('uses a multiselectable listbox with option roles and aria-selected', async () => {
    const { el, item, flush, list } = await setup();
    expect(list().getAttribute('aria-multiselectable')).toBe('true');
    item('notes.txt').click();
    await flush();
    expect(item('notes.txt').getAttribute('aria-selected')).toBe('true');
    expect(item('photo.png').getAttribute('aria-selected')).toBe('false');
    expect(list().getAttribute('aria-activedescendant')).toBe(item('notes.txt').id);
    expect(el.querySelectorAll('[role="option"]').length).toBe(5);
  });

  it('selects with ctrl and shift clicks', async () => {
    const { item, flush, host } = await setup();
    item('Documents').click();
    item('photo.png').dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
    await flush();
    expect(host.selection()).toEqual(['docs', 'pics', 'b', 'c']);
    item('notes.txt').dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }));
    await flush();
    expect(host.selection()).toEqual(['docs', 'pics', 'c']);
  });

  it('opens a folder with Enter and goes up with Backspace', async () => {
    const { names, key, flush, host } = await setup();
    key('ArrowDown');
    await flush();
    key('Enter');
    await flush();
    expect(host.path()).toBe('docs');
    expect(names()).toEqual(['Work']);
    key('Backspace');
    await flush();
    expect(host.path()).toBeNull();
  });

  it('moves the cursor with arrow keys and extends with shift', async () => {
    const { key, flush, host } = await setup();
    key('Home');
    key('ArrowDown', { shiftKey: true });
    key('ArrowDown', { shiftKey: true });
    await flush();
    expect(host.selection()).toEqual(['docs', 'pics', 'b']);
    key('a', { ctrlKey: true });
    await flush();
    expect(host.selection().length).toBe(5);
  });

  it('renames inline with F2 and reports the change', async () => {
    const { el, item, key, flush, host } = await setup();
    item('notes.txt').click();
    await flush();
    key('F2');
    await flush();
    const input = el.querySelector<HTMLInputElement>('.tng-fm__rename')!;
    expect(input).toBeTruthy();
    input.value = 'todo.txt';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await flush();
    expect(host.items().find((i) => i.id === 'b')!.name).toBe('todo.txt');
    expect(host.renamed[0].oldName).toBe('notes.txt');
    expect(host.renamed[0].newName).toBe('todo.txt');
  });

  it('refuses a rename that clashes with a sibling and keeps the input open', async () => {
    const { el, item, key, flush, host } = await setup();
    item('notes.txt').click();
    await flush();
    key('F2');
    await flush();
    const input = el.querySelector<HTMLInputElement>('.tng-fm__rename')!;
    input.value = 'Photo.PNG';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await flush();
    expect(host.items().find((i) => i.id === 'b')!.name).toBe('notes.txt');
    expect(el.querySelector('.tng-fm__rename-error')!.textContent).toContain('already exists');
    expect(el.querySelector('.tng-fm__rename')!.getAttribute('aria-invalid')).toBe('true');
    el.querySelector('.tng-fm__rename')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await flush();
    expect(el.querySelector('.tng-fm__rename')).toBeNull();
  });

  it('creates a folder and starts renaming it', async () => {
    const { el, flush, host } = await setup();
    (Array.from(el.querySelectorAll<HTMLElement>('.tng-fm__tool')).find((b) => b.textContent!.includes('New folder')))!.click();
    await flush();
    const created = host.items().find((i) => i.name === 'New folder')!;
    expect(created.type).toBe('folder');
    expect(created.parentId).toBeNull();
    expect(el.querySelector('.tng-fm__rename')).toBeTruthy();
  });

  it('deletes the selection (a folder takes its content) and reports it', async () => {
    const { item, key, flush, host } = await setup();
    item('Documents').click();
    await flush();
    key('Delete');
    await flush();
    await flush();
    expect(host.items().some((i) => i.id === 'docs' || i.id === 'work')).toBe(false);
    expect(host.removed[0].map((i) => i.id)).toEqual(['docs']);
  });

  it('asks for confirmation when confirmDelete is on and keeps the items on refusal', async () => {
    TestBed.configureTestingModule({ imports: [Host] });
    const confirm = TestBed.inject(TngConfirm);
    const ask = vi.spyOn(confirm, 'ask').mockResolvedValue(false);
    const f = TestBed.createComponent(TngFileManager);
    f.componentRef.setInput('items', seed());
    f.detectChanges();
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const opt = Array.from(el.querySelectorAll<HTMLElement>('.tng-fm__item')).find((i) => i.textContent!.includes('notes.txt'))!;
    opt.click();
    f.detectChanges();
    el.querySelector<HTMLElement>('[role="listbox"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
    await f.whenStable();
    expect(ask).toHaveBeenCalledOnce();
    expect(ask.mock.calls[0][0].message).toContain('notes.txt');
    expect(f.componentInstance.items().length).toBe(6);
  });

  it('cuts and pastes into another folder with the keyboard', async () => {
    const { item, key, flush, host, names } = await setup();
    item('photo.png').click();
    await flush();
    key('x', { ctrlKey: true });
    await flush();
    expect(item('photo.png').classList.contains('is-cut')).toBe(true);
    host.path.set('docs');
    await flush();
    key('v', { ctrlKey: true });
    await flush();
    expect(host.items().find((i) => i.id === 'c')!.parentId).toBe('docs');
    expect(host.moved[0].targetId).toBe('docs');
    expect(names()).toEqual(['Work', 'photo.png']);
  });

  it('refuses to paste a folder into itself and tells the user', async () => {
    const { item, key, flush, host, el } = await setup();
    item('Documents').click();
    await flush();
    key('x', { ctrlKey: true });
    host.path.set('docs');
    await flush();
    key('v', { ctrlKey: true });
    await flush();
    expect(host.items().find((i) => i.id === 'docs')!.parentId).toBeNull();
    expect(host.moved.length).toBe(0);
    expect(el.querySelector('.tng-fm__notice')!.textContent).toContain('itself');
  });

  it('filters the open folder with the search box', async () => {
    const { el, names, flush } = await setup();
    const input = el.querySelector<HTMLInputElement>('input[type="search"]')!;
    input.value = 'PHOTO';
    input.dispatchEvent(new Event('input'));
    await flush();
    expect(names()).toEqual(['photo.png']);
    input.value = 'zzz';
    input.dispatchEvent(new Event('input'));
    await flush();
    expect(el.querySelector('.tng-fm__empty')!.textContent).toContain('No items match');
  });

  it('shows the empty state for an empty folder', async () => {
    const { el, flush, host } = await setup();
    host.path.set('work');
    await flush();
    expect(el.querySelector('.tng-fm__empty')!.textContent).toContain('This folder is empty');
  });

  it('sorts by size and toggles the direction', async () => {
    const { el, names, flush } = await setup();
    const heads = Array.from(el.querySelectorAll<HTMLElement>('.tng-fm__col'));
    heads.find((h) => h.textContent!.includes('Size'))!.click();
    await flush();
    expect(names().slice(2)).toEqual(['notes.txt', 'report.pdf', 'photo.png']);
    Array.from(el.querySelectorAll<HTMLElement>('.tng-fm__col')).find((h) => h.textContent!.includes('Size'))!.click();
    await flush();
    expect(names().slice(2)).toEqual(['photo.png', 'report.pdf', 'notes.txt']);
  });

  it('builds the folder tree and expands to the open folder', async () => {
    const { el, flush, host } = await setup();
    const rows = () => Array.from(el.querySelectorAll('.tng-fm__side [role="treeitem"]')).map((r) => r.querySelector('.tng-fm__label')!.textContent!.trim());
    expect(rows()).toEqual(['Files', 'Documents', 'Pictures']);
    host.path.set('work');
    await flush();
    expect(rows()).toEqual(['Files', 'Documents', 'Work', 'Pictures']);
    expect(el.querySelector('.tng-fm__side [aria-selected="true"]')!.textContent).toContain('Work');
  });

  it('collapses a long breadcrumb into a menu button', async () => {
    TestBed.configureTestingModule({ imports: [TngFileManager] });
    const f = TestBed.createComponent(TngFileManager);
    const deep: TngFileItem[] = ['a', 'b', 'c', 'd', 'e'].map((n, i, arr) => ({ id: n, name: n.toUpperCase(), type: 'folder' as const, parentId: i ? arr[i - 1] : null }));
    f.componentRef.setInput('items', deep);
    f.componentRef.setInput('path', 'e');
    f.detectChanges();
    await f.whenStable();
    const crumbs = Array.from((f.nativeElement as HTMLElement).querySelectorAll('.tng-fm__crumbs li')).map((li) => li.textContent!.trim());
    expect(crumbs).toEqual(['Files', '', 'D', 'E']);
    expect((f.nativeElement as HTMLElement).querySelector('.tng-fm__crumbs [aria-haspopup="menu"]')).toBeTruthy();
    expect((f.nativeElement as HTMLElement).querySelector('.tng-fm__crumbs [aria-current="location"]')!.textContent).toContain('E');
  });

  it('adds uploaded files with unique names and emits the File objects', async () => {
    const { f, el, flush, host } = await setup();
    const input = el.querySelector<HTMLInputElement>('input[type="file"]')!;
    const file = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    await flush();
    expect(host.uploads.length).toBe(1);
    expect(host.uploads[0].files[0]).toBe(file);
    expect(host.uploads[0].folderId).toBeNull();
    expect(host.items().some((i) => i.name === 'notes (2).txt' && i.size === 5 && i.mime === 'text/plain')).toBe(true);
    f.destroy();
  });

  it('names a file that arrives without a name, keeps markup in names as text, and survives a huge name', async () => {
    const { f, el, flush, host } = await setup();
    const input = el.querySelector<HTMLInputElement>('input[type="file"]')!;
    const files = [new File(['x'], '', { type: '' }), new File(['y'], '<img src=x onerror=alert(1)>.txt'), new File(['z'], 'a'.repeat(5000) + '.png')];
    Object.defineProperty(input, 'files', { value: files, configurable: true });
    input.dispatchEvent(new Event('change'));
    await flush();
    const names = host.items().map((i) => i.name);
    expect(names).toContain('Untitled');
    expect(names).toContain('<img src=x onerror=alert(1)>.txt');
    expect(el.querySelector('img[src="x"]')).toBeNull();
    f.destroy();
  });

  it('readonly blocks every change but keeps browsing', async () => {
    const { el, item, key, flush, host } = await setup();
    host.readonly.set(true);
    await flush();
    const toolbar = el.querySelector('.tng-fm__toolbar')!.textContent!;
    expect(toolbar).not.toContain('New folder');
    expect(toolbar).not.toContain('Upload');
    item('notes.txt').click();
    await flush();
    key('F2');
    key('Delete');
    key('x', { ctrlKey: true });
    await flush();
    expect(el.querySelector('.tng-fm__rename')).toBeNull();
    expect(host.items().length).toBe(6);
    item('Documents').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await flush();
    expect(host.path()).toBe('docs');
  });

  it('shows a busy state while loading', async () => {
    TestBed.configureTestingModule({ imports: [TngFileManager] });
    const f = TestBed.createComponent(TngFileManager);
    f.componentRef.setInput('loading', true);
    f.detectChanges();
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.tng-fm')!.getAttribute('aria-busy')).toBe('true');
    expect(el.querySelector('.tng-fm__loading')!.textContent).toContain('Loading files');
  });

  it('uses translated labels', async () => {
    TestBed.configureTestingModule({ imports: [TngFileManager] });
    const f = TestBed.createComponent(TngFileManager);
    f.componentRef.setInput('labels', { emptyFolder: 'Carpeta vacia', root: 'Archivos' });
    f.detectChanges();
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.tng-fm__empty')!.textContent).toContain('Carpeta vacia');
    expect(el.querySelector('.tng-fm__crumbs')!.textContent).toContain('Archivos');
  });

  it('announces renames, moves and deletes in a polite live region', async () => {
    const { el, item, key, flush } = await setup();
    const live = el.querySelector('.tng-fm__live')!;
    expect(live.getAttribute('aria-live')).toBe('polite');
    item('notes.txt').click();
    await flush();
    key('Delete');
    await flush();
    await flush();
    expect(live.textContent).toContain('1 item(s) deleted');
  });
});

@Component({
  imports: [TngFileManager],
  template: `
    <tng-file-manager
      [(items)]="items"
      [(selection)]="selection"
      [flat]="true"
      [confirmDelete]="false"
      [uploadHandler]="handler"
      [canDelete]="canDelete"
      [canRename]="canRename"
      [allowDownload]="allowDownload()"
      [beforeRemove]="guard"
      (remove)="removed.push($event)"
      (uploadFailed)="failed.push($event)"
    >
      <ng-template #icon let-item let-kind="kind"><b class="my-icon">{{ kind }}:{{ item.id }}</b></ng-template>
    </tng-file-manager>
  `,
})
class RulesHost {
  items = signal<TngFileItem[]>([
    { id: 'a', name: 'a.txt', type: 'file', parentId: null, size: 1, modified: new Date(2026, 0, 2) },
    { id: 'b', name: 'b.txt', type: 'file', parentId: null, size: 2, thumbnailUrl: 'https://example.test/t.png' },
  ]);
  selection = signal<string[]>([]);
  allowDownload = signal(true);
  canDelete = (i: TngFileItem) => i.id === 'a';
  canRename = (i: TngFileItem) => i.id === 'b';
  allowRemove = true;
  guard = async () => this.allowRemove;
  removed: TngFileItem[][] = [];
  failed: { event: TngFileUploadEvent; error: unknown }[] = [];
  handlerResult: unknown = undefined;
  handler = async (ev: TngFileUploadEvent) => {
    ev.progress?.(ev.items[0].id, 40);
    return this.handlerResult;
  };
}

describe('TngFileManager rules, results and slots (22.0.1)', () => {
  const tick = () => new Promise((r) => setTimeout(r, 0));
  async function setup() {
    TestBed.configureTestingModule({ imports: [RulesHost] });
    const f = TestBed.createComponent(RulesHost);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const mgr = f.debugElement.children[0].componentInstance as TngFileManager;
    return { f, el: f.nativeElement as HTMLElement, mgr, host: f.componentInstance };
  }

  it('deletes only what canDelete allows, and asks beforeRemove first', async () => {
    const { f, host, mgr } = await setup();
    host.selection.set(['b']);
    f.detectChanges();
    await mgr.requestDelete();
    expect(host.items().length).toBe(2); // b is not deletable
    host.selection.set(['a']);
    f.detectChanges();
    host.allowRemove = false;
    await mgr.requestDelete();
    expect(host.items().length).toBe(2); // the guard said no
    host.allowRemove = true;
    await mgr.requestDelete();
    f.detectChanges();
    expect(host.items().map((i) => i.id)).toEqual(['b']);
    expect(host.removed.length).toBe(1);
  });

  it('renames only what canRename allows', async () => {
    const { f, host, mgr, el } = await setup();
    host.selection.set(['a']);
    f.detectChanges();
    mgr.startRename();
    f.detectChanges();
    expect(el.querySelector('.tng-fm__rename')).toBeNull();
    host.selection.set(['b']);
    f.detectChanges();
    mgr.startRename();
    f.detectChanges();
    expect(el.querySelector('.tng-fm__rename')).toBeTruthy();
  });

  it('allowDownload=false removes the button; the icon slot and thumbnails are drawn; singular count', async () => {
    const { f, host, el } = await setup();
    expect(el.querySelector('.my-icon')?.textContent).toBe('text:a');
    expect(el.querySelectorAll('img.tng-fm__thumb').length).toBe(1);
    expect(el.querySelector('.tng-fm__row-title, [title="a.txt"]')).toBeTruthy();
    expect(el.querySelector('[aria-label="Download"]')).toBeTruthy();
    host.allowDownload.set(false);
    f.detectChanges();
    expect(el.querySelector('[aria-label="Download"]')).toBeNull();
    host.items.set([host.items()[0]]);
    f.detectChanges();
    expect(el.querySelector('.tng-fm__status')?.textContent).toContain('1 item');
    expect(el.querySelector('.tng-fm__status')?.textContent).not.toContain('1 items');
  });

  it('a per-file result fails only that row, replaces the temporary row, and keeps what the app set meanwhile', async () => {
    const { f, host, mgr, el } = await setup();
    host.handlerResult = undefined;
    mgr.addFiles([new File(['1'], 'one.txt'), new File(['2'], 'two.txt')], null);
    f.detectChanges();
    const [t1, t2] = host.items().slice(2);
    // the app reloads items itself while the upload runs: what finishes must not write the old list back
    host.items.set([...host.items().filter((i) => !i.id.startsWith('fm-')), { id: 'srv1', name: 'one.txt', type: 'file', parentId: null, badge: 'saved' }]);
    host.handlerResult = [
      { id: t1.id, ok: true },
      { id: t2.id, ok: false, error: 'nope' },
    ];
    await tick();
    await tick();
    f.detectChanges();
    expect(host.items().some((i) => i.id === 'srv1' && i.badge === 'saved')).toBe(true);
    expect(host.items().some((i) => i.id.startsWith('fm-'))).toBe(false);
    expect(el.querySelectorAll('.tng-fm__chip.is-error').length).toBe(0); // the failed temporary row was replaced away by the app
  });

  it('shows a failed row with Remove and Try again, and Remove drops it without a confirmation', async () => {
    const { f, host, mgr, el } = await setup();
    host.handlerResult = undefined;
    mgr.addFiles([new File(['1'], 'bad.txt')], null);
    f.detectChanges();
    const t = host.items()[2];
    host.handlerResult = [{ id: t.id, ok: false, error: new Error('x') }];
    await tick();
    await tick();
    f.detectChanges();
    expect(host.failed.length).toBe(1);
    expect(el.querySelector('.tng-fm__chip.is-error')).toBeTruthy();
    expect(Array.from(el.querySelectorAll('.tng-fm__mini')).length).toBe(2);
    (el.querySelectorAll('.tng-fm__mini')[1] as HTMLElement).click();
    f.detectChanges();
    expect(host.items().some((i) => i.id === t.id)).toBe(false);
  });
});

@Component({
  imports: [TngFileManager],
  template: `
    <tng-file-manager
      [(items)]="items"
      [flat]="true"
      [richPreview]="true"
      [previewMode]="mode()"
      [previewSource]="source"
      [openUnpreviewable]="unpreviewable()"
      [previewOptions]="{ maxTextSize: 100, wrap: true }"
      [autoDownload]="false"
      (download)="downloads.push($event)"
    />
  `,
})
class RichHost {
  items = signal<TngFileItem[]>([
    { id: 't', name: 'notes.txt', type: 'file', parentId: null, size: 5, mime: 'text/plain' },
    { id: 'z', name: 'bundle.zip', type: 'file', parentId: null, size: 9, mime: 'application/zip' },
    { id: 'bad', name: 'broken.txt', type: 'file', parentId: null, size: 1, mime: 'text/plain' },
  ]);
  mode = signal<'drawer' | 'dialog'>('drawer');
  unpreviewable = signal<'download' | 'note'>('note');
  downloads: TngFileItem[][] = [];
  source = (it: TngFileItem): Promise<Blob> => (it.id === 'bad' ? Promise.reject(new Error('401')) : Promise.resolve(new Blob(['hello'], { type: 'text/plain' })));
}

describe('TngFileManager rich preview', () => {
  const settle = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
    for (let i = 0; i < 4; i++) {
      await new Promise((r) => setTimeout(r, 0));
      f.detectChanges();
      await f.whenStable();
    }
  };
  async function setup() {
    TestBed.configureTestingModule({ imports: [RichHost] });
    const f = TestBed.createComponent(RichHost);
    f.detectChanges();
    await f.whenStable();
    const mgr = f.debugElement.children[0].componentInstance as TngFileManager;
    return { f, host: f.componentInstance, mgr };
  }
  const find = (sel: string) => document.body.querySelector(sel);

  it('draws tng-file-preview from the Blob that previewSource returns, in the drawer', async () => {
    const { f, host, mgr } = await setup();
    mgr.open(host.items()[0]);
    f.detectChanges();
    await settle(f);
    expect(find('.tng-drawer')).toBeTruthy();
    expect(find('tng-file-preview')).toBeTruthy();
  });

  it('shows the failed text when previewSource rejects', async () => {
    const { f, host, mgr } = await setup();
    mgr.open(host.items()[2]);
    f.detectChanges();
    await settle(f);
    expect(find('tng-file-preview')).toBeNull();
    expect(find('.tng-fm__preview-note')?.textContent).toContain('could not be loaded');
  });

  it('opens in a dialog when previewMode is dialog', async () => {
    const { f, host, mgr } = await setup();
    host.mode.set('dialog');
    f.detectChanges();
    mgr.open(host.items()[0]);
    f.detectChanges();
    await settle(f);
    expect(find('.tng-dialog')).toBeTruthy();
    expect(find('tng-file-preview')).toBeTruthy();
  });

  it('a file that cannot be previewed downloads on open when openUnpreviewable is download, else shows the note', async () => {
    const { f, host, mgr } = await setup();
    mgr.open(host.items()[1]);
    f.detectChanges();
    await settle(f);
    expect(host.downloads.length).toBe(0);
    expect(find('.tng-fm__card .tng-fm__preview-note')).toBeTruthy();
    (find('.tng-drawer .tng-button--outline') as HTMLElement | null)?.click();
    host.unpreviewable.set('download');
    f.detectChanges();
    mgr.open(host.items()[1]);
    f.detectChanges();
    await settle(f);
    expect(host.downloads.length).toBe(1);
  });
});
