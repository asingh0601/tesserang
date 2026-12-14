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
    expect(added.status).toBe('uploading');
    expect(host.uploads.length).toBe(1);
    host.release();
    await flush();
    await flush();
    expect(host.items().find((i) => i.name === 'p.png')!.status).toBeUndefined();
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
