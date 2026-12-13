import { afterNextRender, Component, signal } from '@angular/core';
import { TngConfirmDialog } from 'tesserang';
import { TngFileItem, TngFileManager, TngFileMoveEvent, TngFileRenameEvent, TngFileUploadEvent } from 'tesserang/files';
import { DemoBlock } from '../shared/demo-block';

const day = (n: number) => new Date(2026, 10, 30 - n, 14, 5);

function baseItems(): TngFileItem[] {
  return [
    { id: 'docs', name: 'Documents', type: 'folder', parentId: null, modified: day(2) },
    { id: 'contracts', name: 'Contracts', type: 'folder', parentId: 'docs', modified: day(5) },
    { id: 'c2026', name: '2026', type: 'folder', parentId: 'contracts', modified: day(9) },
    { id: 'reports', name: 'Reports', type: 'folder', parentId: 'docs', modified: day(3) },
    { id: 'pics', name: 'Pictures', type: 'folder', parentId: null, modified: day(1) },
    { id: 'trip', name: 'Lisbon trip', type: 'folder', parentId: 'pics', modified: day(12) },
    { id: 'arch', name: 'Archive', type: 'folder', parentId: null, modified: day(40) },
    { id: 'f1', name: 'Master services agreement.pdf', type: 'file', parentId: 'contracts', size: 482_113, mime: 'application/pdf', modified: day(5) },
    { id: 'f2', name: 'NDA - Acme.docx', type: 'file', parentId: 'contracts', size: 38_220, modified: day(7) },
    { id: 'f3', name: 'Renewal 2026.pdf', type: 'file', parentId: 'c2026', size: 211_004, mime: 'application/pdf', modified: day(9) },
    { id: 'f4', name: 'Q3 summary.xlsx', type: 'file', parentId: 'reports', size: 96_512, modified: day(3) },
    { id: 'f5', name: 'Q3 board deck.pptx', type: 'file', parentId: 'reports', size: 4_120_500, modified: day(4) },
    { id: 'f6', name: 'budget.csv', type: 'file', parentId: 'reports', size: 2_880, mime: 'text/csv', modified: day(6) },
    { id: 'f7', name: 'IMG_0412.jpg', type: 'file', parentId: 'trip', size: 2_413_090, mime: 'image/jpeg', modified: day(12) },
    { id: 'f8', name: 'backup-2025.zip', type: 'file', parentId: 'arch', size: 88_412_000, mime: 'application/zip', modified: day(80) },
    { id: 'f9', name: 'README.md', type: 'file', parentId: null, size: 1_204, modified: day(0) },
    { id: 'f10', name: 'intro.mp4', type: 'file', parentId: 'pics', size: 15_800_000, mime: 'video/mp4', modified: day(20) },
    { id: 'f11', name: 'podcast-ep4.mp3', type: 'file', parentId: null, size: 9_400_000, modified: day(15) },
  ];
}

function svgUrl(label: string, hueA: number, hueB: number): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hueA} 70% 55%)"/>` +
    `<stop offset="1" stop-color="hsl(${hueB} 70% 35%)"/></linearGradient></defs>` +
    `<rect width="480" height="320" fill="url(#g)"/><circle cx="360" cy="90" r="38" fill="rgba(255,255,255,.55)"/>` +
    `<path d="M0 320 L150 170 L250 260 L330 200 L480 320 Z" fill="rgba(0,0,0,.28)"/>` +
    `<text x="20" y="40" font-family="sans-serif" font-size="22" fill="#fff">${label}</text></svg>`;
  return URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
}

function textUrl(text: string, type = 'text/plain'): string {
  return URL.createObjectURL(new Blob([text], { type }));
}

@Component({
  imports: [TngFileManager, TngConfirmDialog, DemoBlock],
  template: `
    <h1>File manager</h1>
    <p class="lead">
      A file explorer driven entirely by your data: folder tree, breadcrumb, toolbar, list or grid, inline rename, drag to move, cut and paste,
      context menu, upload and a preview drawer. It keeps nothing itself: you bind a flat <code>items</code> array and listen to what the user did.
    </p>
    <p class="lead">
      Delete asks for confirmation through <code>TngConfirm</code>, so place one <code>&lt;tng-confirm-dialog /&gt;</code> in your app (this page has one).
    </p>
    <tng-confirm-dialog />

    <web-demo title="Basic" [code]="basicCode" [ts]="basicTs">
      <tng-file-manager
        [(items)]="items"
        [(path)]="path"
        (fileOpen)="note('Opened ' + $event.name)"
        (rename)="onRename($event)"
        (remove)="note('Deleted ' + $event.length + ' item(s)')"
        (move)="onMove($event)"
        (download)="note('Download requested: ' + $event.length + ' file(s)')"
      />
      <ul class="log" aria-label="Events">
        @for (l of log(); track $index) {<li>{{ l }}</li>} @empty {<li class="muted">Events from the manager appear here.</li>}
      </ul>
    </web-demo>

    <web-demo title="Grid view with images" [code]="gridCode" [ts]="gridTs">
      <tng-file-manager [(items)]="gallery" [(viewMode)]="gridView" [(path)]="galleryPath" [showTree]="false" style="--tng-fm-height: 30rem" />
    </web-demo>

    <web-demo title="Read only" [code]="readonlyCode" [ts]="readonlyTs">
      <tng-file-manager [items]="readonlyItems()" [readonly]="true" style="--tng-fm-height: 26rem" />
    </web-demo>

    <web-demo title="With upload" [code]="uploadCode" [ts]="uploadTs">
      <tng-file-manager [(items)]="uploadItems" (upload)="onUpload($event)" style="--tng-fm-height: 26rem" />
      <p class="muted">
        The app stores the <code>File</code> objects ({{ stored().length }} so far):
        @for (f of stored(); track $index) {<code>{{ f }}</code>{{ ' ' }}}
      </p>
    </web-demo>

    <web-demo title="Loading and other languages" [code]="labelsCode" [ts]="labelsTs">
      <tng-file-manager [items]="noItems" [loading]="loading()" [labels]="spanish" style="--tng-fm-height: 18rem" />
      <button type="button" class="plain" (click)="loading.set(!loading())">{{ loading() ? 'Stop loading' : 'Show loading' }}</button>
    </web-demo>

    <h2>The data</h2>
    <p>
      <code>items</code> is a flat array. Each entry has an <code>id</code>, a <code>name</code>, a <code>type</code> of <code>'file'</code> or
      <code>'folder'</code>, a <code>parentId</code> (<code>null</code> at the top level) and optionally <code>size</code> in bytes,
      <code>modified</code>, <code>mime</code> and <code>url</code>. The icon comes from the MIME type or, without one, the extension. The
      <code>url</code> feeds the image and text preview and the download; only http, https, relative and blob addresses are used.
      The component writes every change (new folder, rename, delete, move, upload) back to <code>items</code> as a new array and also emits an event
      so you can call your backend. Bind <code>path</code> to remember the open folder.
    </p>
    <p>
      Uploaded files become items with an object URL, so they can be previewed straight away; the <code>upload</code> event carries the
      <code>File</code> objects and the created items so you can send them to your server and replace the URL.
    </p>

    <h2>Moving items</h2>
    <p>
      Drag one or several items onto a folder in the list, the tree or the breadcrumb. Without a mouse use <kbd>Ctrl</kbd>+<kbd>X</kbd>, open the target folder
      and press <kbd>Ctrl</kbd>+<kbd>V</kbd>, or choose <em>Move to…</em> from the context menu. A folder cannot be moved into itself or one of its own
      subfolders, and a move that would create a duplicate name is refused with a message. On a touch screen press and hold an item: lifting without
      moving opens the context menu, moving drags it.
    </p>

    <h2>Keyboard</h2>
    <table class="keys">
      <thead><tr><th>Key</th><th>Action</th></tr></thead>
      <tbody>
        <tr><td><kbd>Arrow keys</kbd>, <kbd>Home</kbd>, <kbd>End</kbd></td><td>Move through the items (in the grid, left and right too); <kbd>Shift</kbd> extends the selection, <kbd>Ctrl</kbd> moves without selecting.</td></tr>
        <tr><td><kbd>Space</kbd></td><td>Toggle the focused item.</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>A</kbd></td><td>Select everything in the folder.</td></tr>
        <tr><td><kbd>Enter</kbd></td><td>Open the folder or file.</td></tr>
        <tr><td><kbd>Backspace</kbd>, <kbd>Alt</kbd>+<kbd>Up</kbd></td><td>Go to the parent folder.</td></tr>
        <tr><td><kbd>F2</kbd></td><td>Rename inline (<kbd>Enter</kbd> saves, <kbd>Esc</kbd> cancels).</td></tr>
        <tr><td><kbd>Delete</kbd></td><td>Delete after a confirmation.</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>X</kbd>, <kbd>Ctrl</kbd>+<kbd>V</kbd></td><td>Cut and paste into the open folder.</td></tr>
        <tr><td><kbd>Shift</kbd>+<kbd>F10</kbd>, <kbd>Menu</kbd></td><td>Open the context menu.</td></tr>
        <tr><td><kbd>Esc</kbd></td><td>Cancel a drag, clear the cut items, then the selection.</td></tr>
      </tbody>
    </table>

    <h2>Accessibility</h2>
    <p>
      The content is a multiselectable <code>listbox</code> whose focus stays on the list: the active item is announced through
      <code>aria-activedescendant</code>, and every option has an accessible name with its kind, size and date. The folder tree is a <code>tree</code> with
      levels, expanded state and roving focus; the toolbar, breadcrumb (<code>aria-current="location"</code>) and view toggle (<code>aria-pressed</code>)
      are labelled. Renaming, creating, moving, deleting and uploading are announced in a polite live region, and a refused move is shown in a message
      bar as well. Focus returns to the list after the preview, the move dialog and the delete confirmation close.
    </p>

    <h2>Size and small screens</h2>
    <p>
      Give the component a height with the <code>--tng-fm-height</code> custom property (default <code>34rem</code>); the content scrolls inside it.
      When the component itself is 640px wide or narrower the folder tree moves into a drawer opened from the toolbar, the toolbar shows icons only and
      the list keeps just the name and size.
    </p>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .log { margin: 0.75rem 0 0; padding: 0.5rem 0.9rem; list-style: none; max-height: 7rem; overflow: auto; border: 1px dashed var(--tng-border); border-radius: 8px; font-size: 0.85rem; }
    .log li { padding: 0.1rem 0; }
    .muted { color: var(--tng-text-muted); }
    .plain { margin-top: 0.75rem; padding: 0.4rem 0.8rem; border: 1px solid var(--tng-border-strong); border-radius: 8px; background: transparent; color: var(--tng-text); font: inherit; cursor: pointer; }
    .keys { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    .keys th, .keys td { padding: 0.5rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; vertical-align: top; }
    .keys td:first-child { white-space: nowrap; }
    .keys th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
    kbd { padding: 0.05rem 0.4rem; border: 1px solid var(--tng-border-strong); border-bottom-width: 2px; border-radius: 5px; font-family: inherit; font-size: 0.8rem; }
  `,
})
export class FileManagerPage {
  protected readonly items = signal<TngFileItem[]>(baseItems());
  protected readonly path = signal<string | null>(null);
  protected readonly log = signal<string[]>([]);

  protected readonly gallery = signal<TngFileItem[]>([]);
  protected readonly galleryPath = signal<string | null>(null);
  protected readonly gridView = signal<'list' | 'grid'>('grid');

  protected readonly readonlyItems = signal<TngFileItem[]>(baseItems());

  protected readonly uploadItems = signal<TngFileItem[]>([
    { id: 'u1', name: 'Invoices', type: 'folder', parentId: null, modified: day(3) },
    { id: 'u2', name: 'welcome.txt', type: 'file', parentId: null, size: 214, mime: 'text/plain', modified: day(1) },
  ]);
  protected readonly stored = signal<string[]>([]);

  protected readonly noItems: TngFileItem[] = [];
  protected readonly loading = signal(true);
  protected readonly spanish = {
    root: 'Archivos',
    emptyFolder: 'Esta carpeta esta vacia',
    emptyFolderHint: 'Suelta archivos aqui o usa Subir.',
    newFolder: 'Nueva carpeta',
    upload: 'Subir',
    rename: 'Renombrar',
    delete: 'Eliminar',
    download: 'Descargar',
    searchPlaceholder: 'Buscar',
    loading: 'Cargando archivos',
    itemCount: '{count} elementos',
  };

  constructor() {
    // Object URLs only exist in the browser, so the demo data that needs them is added after the first render.
    afterNextRender(() => {
      const withText = this.items().map((i) =>
        i.id === 'f9' ? { ...i, mime: 'text/markdown', url: textUrl('# Project files\n\nShared documents for the Lisbon office.\n\n- Contracts\n- Reports\n- Pictures\n') } : i,
      );
      this.items.set([
        ...withText,
        { id: 'f12', name: 'settings.json', type: 'file', parentId: null, size: 96, mime: 'application/json', modified: day(2), url: textUrl('{\n  "theme": "dark",\n  "language": "en"\n}\n', 'application/json') },
      ]);
      const pic = (id: string, name: string, a: number, b: number, parent: string | null): TngFileItem => ({
        id,
        name,
        type: 'file',
        parentId: parent,
        size: 180_000 + a * 1000,
        mime: 'image/svg+xml',
        modified: day(a % 20),
        url: svgUrl(name.replace('.svg', ''), a, b),
      });
      this.gallery.set([
        { id: 'g1', name: 'Holiday', type: 'folder', parentId: null, modified: day(4) },
        { id: 'g2', name: 'Product shots', type: 'folder', parentId: null, modified: day(6) },
        pic('p1', 'Sunrise.svg', 20, 340, null),
        pic('p2', 'Lagoon.svg', 190, 250, null),
        pic('p3', 'Dusk.svg', 280, 330, null),
        pic('p4', 'Meadow.svg', 110, 160, null),
        pic('p5', 'Embers.svg', 10, 40, null),
        pic('p6', 'Harbour.svg', 210, 230, 'g1'),
        pic('p7', 'Dunes.svg', 35, 20, 'g1'),
        { id: 'p8', name: 'brochure.pdf', type: 'file', parentId: null, size: 1_240_000, mime: 'application/pdf', modified: day(2) },
      ]);
    });
  }

  protected note(msg: string): void {
    this.log.update((l) => [msg, ...l].slice(0, 20));
  }
  protected onRename(e: TngFileRenameEvent): void {
    this.note(`Renamed "${e.oldName}" to "${e.newName}"`);
  }
  protected onMove(e: TngFileMoveEvent): void {
    this.note(`Moved ${e.items.length} item(s) to ${e.targetId ?? 'the top level'}`);
  }
  protected onUpload(e: TngFileUploadEvent): void {
    this.stored.update((s) => [...s, ...e.files.map((f) => `${f.name} (${f.size} B)`)]);
  }

  protected readonly basicCode = `<tng-confirm-dialog />   <!-- once, in the app: used for the delete confirmation -->

<tng-file-manager
  [(items)]="items"
  [(path)]="path"
  (fileOpen)="open($event)"
  (rename)="saveName($event)"
  (remove)="deleteOnServer($event)"
  (move)="moveOnServer($event)" />`;

  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { TngConfirmDialog } from 'tesserang';
import { TngFileItem, TngFileManager, TngFileMoveEvent, TngFileRenameEvent } from 'tesserang/files';

@Component({
  selector: 'app-files',
  imports: [TngFileManager, TngConfirmDialog],
  templateUrl: './files.html',
})
export class Files {
  protected readonly items = signal<TngFileItem[]>([
    { id: 'docs', name: 'Documents', type: 'folder', parentId: null },
    { id: 'f1', name: 'Agreement.pdf', type: 'file', parentId: 'docs', size: 482113, mime: 'application/pdf', modified: new Date() },
    { id: 'f2', name: 'notes.txt', type: 'file', parentId: null, size: 214 },
  ]);
  protected readonly path = signal<string | null>(null);

  protected open(file: TngFileItem): void { /* e.g. route to a viewer */ }
  protected saveName(e: TngFileRenameEvent): void { /* PATCH /files/{id} { name: e.newName } */ }
  protected deleteOnServer(items: TngFileItem[]): void { /* DELETE each id */ }
  protected moveOnServer(e: TngFileMoveEvent): void { /* PATCH each item with parentId: e.targetId */ }
}`;

  protected readonly gridCode = `<tng-file-manager
  [(items)]="gallery"
  [(viewMode)]="view"
  [showTree]="false" />`;

  protected readonly gridTs = `// Image items with a url show a thumbnail in the grid and a large preview in the drawer.
protected readonly view = signal<'list' | 'grid'>('grid');
protected readonly gallery = signal<TngFileItem[]>([
  { id: 'g1', name: 'Holiday', type: 'folder', parentId: null },
  { id: 'p1', name: 'Sunrise.jpg', type: 'file', parentId: null, mime: 'image/jpeg', size: 240000, url: '/photos/sunrise.jpg' },
  { id: 'p2', name: 'Harbour.jpg', type: 'file', parentId: 'g1', mime: 'image/jpeg', size: 310000, url: '/photos/harbour.jpg' },
]);`;

  protected readonly readonlyCode = `<tng-file-manager [items]="items()" [readonly]="true" />`;

  protected readonly readonlyTs = `// Read only: browse, search, sort, preview and download, but no new folder, upload, rename, delete or move.
protected readonly items = signal<TngFileItem[]>(loadFromServer());`;

  protected readonly uploadCode = `<tng-file-manager [(items)]="items" (upload)="onUpload($event)" accept="image/*,.pdf,.txt" />`;

  protected readonly uploadTs = `protected readonly files = new Map<string, File>();

protected onUpload(e: TngFileUploadEvent): void {
  // e.files[i] belongs to e.items[i]; keep the File objects or send them to your server.
  e.items.forEach((item, i) => this.files.set(item.id, e.files[i]));
}`;

  protected readonly labelsCode = `<tng-file-manager
  [items]="items"
  [loading]="loading()"
  [labels]="spanish" />`;

  protected readonly labelsTs = `// Any text can be replaced; the rest stays English. {count}, {name} and {folder} are filled in.
protected readonly spanish = {
  root: 'Archivos',
  emptyFolder: 'Esta carpeta esta vacia',
  newFolder: 'Nueva carpeta',
  upload: 'Subir',
  rename: 'Renombrar',
  delete: 'Eliminar',
  download: 'Descargar',
  itemCount: '{count} elementos',
};`;
}
