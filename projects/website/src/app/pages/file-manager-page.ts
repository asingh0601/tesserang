import { afterNextRender, Component, signal } from '@angular/core';
import { TngConfirmDialog } from 'tesserang';
import { TngFileItem, TngFileManager, TngFileMoveEvent, TngFileRenameEvent, TngFileUploadEvent } from 'tesserang/files';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './file-manager-page.en.json';

registerEn('file-manager', en);

interface LogEntry {
  key: string;
  params: Record<string, string | number>;
}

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
  imports: [TngFileManager, TngConfirmDialog, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'file-manager.title' | t }}</h1>
    <p class="lead" [tHtml]="'file-manager.lead'"></p>
    <p class="lead" [tHtml]="'file-manager.confirm'"></p>
    <tng-confirm-dialog />

    <web-demo [title]="'file-manager.demos.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <tng-file-manager
        [(items)]="items"
        [(path)]="path"
        (fileOpen)="note('file-manager.log.opened', { name: $event.name })"
        (rename)="onRename($event)"
        (remove)="note('file-manager.log.deleted', { count: $event.length })"
        (move)="onMove($event)"
        (download)="note('file-manager.log.download', { count: $event.length })"
      />
      <ul class="log" [attr.aria-label]="'file-manager.demos.basic.events' | t">
        @for (l of log(); track $index) {<li>{{ l.key | t: l.params }}</li>} @empty {<li class="muted">{{ 'file-manager.demos.basic.empty' | t }}</li>}
      </ul>
    </web-demo>

    <web-demo [title]="'file-manager.demos.grid.title' | t" [code]="gridCode" [ts]="gridTs">
      <tng-file-manager [(items)]="gallery" [(viewMode)]="gridView" [(path)]="galleryPath" [showTree]="false" style="--tng-fm-height: 30rem" />
    </web-demo>

    <web-demo [title]="'file-manager.demos.rich.title' | t" [code]="richCode" [ts]="richTs">
      <tng-file-manager [items]="richItems" [flat]="true" [richPreview]="true" previewMode="dialog" openUnpreviewable="download" [previewSource]="richSource" style="--tng-fm-height: 20rem" />
    </web-demo>

    <web-demo [title]="'file-manager.demos.readOnly.title' | t" [code]="readonlyCode" [ts]="readonlyTs">
      <tng-file-manager [items]="readonlyItems()" [readonly]="true" style="--tng-fm-height: 26rem" />
    </web-demo>

    <web-demo [title]="'file-manager.demos.upload.title' | t" [code]="uploadCode" [ts]="uploadTs">
      <tng-file-manager [(items)]="uploadItems" (upload)="onUpload($event)" style="--tng-fm-height: 26rem" />
      <p class="muted">
        <span [tHtml]="'file-manager.demos.upload.stores'" [tHtmlParams]="{ count: stored().length }"></span>
        @for (f of stored(); track $index) {<code>{{ f }}</code>{{ ' ' }}}
      </p>
    </web-demo>

    <web-demo [title]="'file-manager.demos.loading.title' | t" [code]="labelsCode" [ts]="labelsTs">
      <tng-file-manager [items]="noItems" [loading]="loading()" [labels]="spanish" style="--tng-fm-height: 18rem" />
      <button type="button" class="plain" (click)="loading.set(!loading())">{{ (loading() ? 'file-manager.demos.loading.stop' : 'file-manager.demos.loading.show') | t }}</button>
    </web-demo>

    <h2>{{ 'file-manager.data.heading' | t }}</h2>
    <p [tHtml]="'file-manager.data.intro'"></p>
    <p [tHtml]="'file-manager.data.upload'"></p>

    <h2>{{ 'file-manager.moving.heading' | t }}</h2>
    <p [tHtml]="'file-manager.moving.text'"></p>

    <h2>{{ 'file-manager.keyboard.heading' | t }}</h2>
    <table class="keys">
      <thead><tr><th>{{ 'file-manager.keyboard.key' | t }}</th><th>{{ 'file-manager.keyboard.action' | t }}</th></tr></thead>
      <tbody>
        <tr><td><kbd>Arrow keys</kbd>, <kbd>Home</kbd>, <kbd>End</kbd></td><td [tHtml]="'file-manager.keyboard.arrows'"></td></tr>
        <tr><td><kbd>Space</kbd></td><td [tHtml]="'file-manager.keyboard.space'"></td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>A</kbd></td><td [tHtml]="'file-manager.keyboard.selectAll'"></td></tr>
        <tr><td><kbd>Enter</kbd></td><td [tHtml]="'file-manager.keyboard.enter'"></td></tr>
        <tr><td><kbd>Backspace</kbd>, <kbd>Alt</kbd>+<kbd>Up</kbd></td><td [tHtml]="'file-manager.keyboard.parent'"></td></tr>
        <tr><td><kbd>F2</kbd></td><td [tHtml]="'file-manager.keyboard.rename'"></td></tr>
        <tr><td><kbd>Delete</kbd></td><td [tHtml]="'file-manager.keyboard.delete'"></td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>X</kbd>, <kbd>Ctrl</kbd>+<kbd>V</kbd></td><td [tHtml]="'file-manager.keyboard.cutPaste'"></td></tr>
        <tr><td><kbd>Shift</kbd>+<kbd>F10</kbd>, <kbd>Menu</kbd></td><td [tHtml]="'file-manager.keyboard.menu'"></td></tr>
        <tr><td><kbd>Esc</kbd></td><td [tHtml]="'file-manager.keyboard.escape'"></td></tr>
      </tbody>
    </table>

    <h2>{{ 'file-manager.accessibility.heading' | t }}</h2>
    <p [tHtml]="'file-manager.accessibility.text'"></p>

    <h2>{{ 'file-manager.size.heading' | t }}</h2>
    <p [tHtml]="'file-manager.size.text'"></p>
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
    :host ::ng-deep kbd { padding: 0.05rem 0.4rem; border: 1px solid var(--tng-border-strong); border-bottom-width: 2px; border-radius: 5px; font-family: inherit; font-size: 0.8rem; }
  `,
})
export class FileManagerPage {
  protected readonly items = signal<TngFileItem[]>(baseItems());
  protected readonly path = signal<string | null>(null);
  protected readonly log = signal<LogEntry[]>([]);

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

  protected readonly richItems: TngFileItem[] = [
    { id: 'r1', name: 'notes.txt', type: 'file', parentId: null, mime: 'text/plain', size: 96, modified: day(1) },
    { id: 'r2', name: 'sales.csv', type: 'file', parentId: null, mime: 'text/csv', size: 82, modified: day(2) },
    { id: 'r3', name: 'settings.json', type: 'file', parentId: null, mime: 'application/json', size: 70, modified: day(3) },
    { id: 'r4', name: 'bundle.zip', type: 'file', parentId: null, mime: 'application/zip', size: 2048, modified: day(4) },
  ];
  // The app supplies the content itself, as it would from an authenticated download address.
  protected readonly richSource = (item: TngFileItem): Promise<Blob> => {
    const text: Record<string, string> = {
      r1: 'Meeting notes\n\n- Ship the file manager\n- Check the preview on a phone\n',
      r2: 'Region,Units,Revenue\nNorth,120,4800\nSouth,98,3920\nEast,143,5720\n',
      r3: '{"theme":"ocean","density":"comfortable","features":{"preview":true}}',
    };
    return new Promise((resolve) => setTimeout(() => resolve(new Blob([text[item.id] ?? ''], { type: item.mime })), 300));
  };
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

  protected note(key: string, params: Record<string, string | number>): void {
    this.log.update((l) => [{ key, params }, ...l].slice(0, 20));
  }
  protected onRename(e: TngFileRenameEvent): void {
    this.note('file-manager.log.renamed', { oldName: e.oldName, newName: e.newName });
  }
  protected onMove(e: TngFileMoveEvent): void {
    if (e.targetId === null || e.targetId === undefined) this.note('file-manager.log.movedTop', { count: e.items.length });
    else this.note('file-manager.log.moved', { count: e.items.length, target: e.targetId });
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

  protected readonly richCode = `<tng-file-manager
  [items]="items"
  [flat]="true"
  [richPreview]="true"
  previewMode="dialog"
  openUnpreviewable="download"
  [previewSource]="source"
  [previewOptions]="{ maxTextSize: 200000, wrap: true }" />`;

  protected readonly richTs = `// richPreview draws the full preview (pictures, PDF, audio, video, text and code, JSON, CSV).
// previewSource hands over the content when the file's address cannot be opened directly (a login, another origin).
protected readonly source = async (item: TngFileItem): Promise<Blob> => {
  const res = await fetch('/api/files/' + item.id, { credentials: 'include' });
  if (!res.ok) throw new Error('Could not load the file');
  return res.blob();
};`;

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
