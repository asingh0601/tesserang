# File manager

> Folders, breadcrumbs, upload, rename, delete and preview of files.

- Docs page: https://tesserang.dev/file-manager
- Category: Data
- Selectors: `tng-file-manager`
- Classes: `TngFileManager`
- Import from: `tesserang/files`

## When to use

Use file manager when you need this: folders, breadcrumbs, upload, rename, delete and preview of files.

## When not to use

If this is not quite what you need, look at: [Import wizard](https://tesserang.dev/components/import-wizard.md) (import a CSV file in steps: upload, map columns, preview errors, confirm); [Tree](https://tesserang.dev/components/tree.md) (expandable hierarchy with single, multiple and checkbox selection); [WhatsApp template builder](https://tesserang.dev/components/whatsapp-builder.md) (design a WhatsApp message template with variables and buttons, with a live preview).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngFileManager } from 'tesserang/files';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-file-manager
  [items]="items"
  [loading]="loading()"
  [labels]="spanish" />
```

```ts
import { Component } from '@angular/core';
import { TngFileManager } from 'tesserang/files';

@Component({
  selector: 'app-example',
  imports: [TngFileManager],
  template: `
    <tng-file-manager
    [items]="items"
    [loading]="loading()"
    [labels]="spanish" />
  `,
})
export class Example {
  protected readonly items = []; // your data
  protected readonly spanish = []; // your data
}
```

## More examples

### file-manager.demos.basic.title

```html
<tng-confirm-dialog />   <!-- once, in the app: used for the delete confirmation -->

<tng-file-manager
  [(items)]="items"
  [(path)]="path"
  (fileOpen)="open($event)"
  (rename)="saveName($event)"
  (remove)="deleteOnServer($event)"
  (move)="moveOnServer($event)" />
```

```ts
import { Component, signal } from '@angular/core';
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
}
```

### file-manager.demos.grid.title

```html
<tng-file-manager
  [(items)]="gallery"
  [(viewMode)]="view"
  [showTree]="false" />
```

```ts
// Image items with a url show a thumbnail in the grid and a large preview in the drawer.
protected readonly view = signal<'list' | 'grid'>('grid');
protected readonly gallery = signal<TngFileItem[]>([
  { id: 'g1', name: 'Holiday', type: 'folder', parentId: null },
  { id: 'p1', name: 'Sunrise.jpg', type: 'file', parentId: null, mime: 'image/jpeg', size: 240000, url: '/photos/sunrise.jpg' },
  { id: 'p2', name: 'Harbour.jpg', type: 'file', parentId: 'g1', mime: 'image/jpeg', size: 310000, url: '/photos/harbour.jpg' },
]);
```

### file-manager.demos.rich.title

```html
<tng-file-manager
  [items]="items"
  [flat]="true"
  [richPreview]="true"
  previewMode="dialog"
  openUnpreviewable="download"
  [previewSource]="source"
  [previewOptions]="{ maxTextSize: 200000, wrap: true }" />
```

```ts
// richPreview draws the full preview (pictures, PDF, audio, video, text and code, JSON, CSV).
// previewSource hands over the content when the file's address cannot be opened directly (a login, another origin).
protected readonly source = async (item: TngFileItem): Promise<Blob> => {
  const res = await fetch('/api/files/' + item.id, { credentials: 'include' });
  if (!res.ok) throw new Error('Could not load the file');
  return res.blob();
};
```

### file-manager.demos.readOnly.title

```html
<tng-file-manager [items]="items()" [readonly]="true" />
```

```ts
// Read only: browse, search, sort, preview and download, but no new folder, upload, rename, delete or move.
protected readonly items = signal<TngFileItem[]>(loadFromServer());
```

### file-manager.demos.upload.title

```html
<tng-file-manager [(items)]="items" (upload)="onUpload($event)" accept="image/*,.pdf,.txt" />
```

```ts
protected readonly files = new Map<string, File>();

protected onUpload(e: TngFileUploadEvent): void {
  // e.files[i] belongs to e.items[i]; keep the File objects or send them to your server.
  e.items.forEach((item, i) => this.files.set(item.id, e.files[i]));
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngFileManager (`tng-file-manager`)

Import: `import { TngFileManager } from 'tesserang/files';`

A file explorer driven by your data: folder tree, breadcrumb, toolbar, list or grid, selection, inline rename, delete with confirmation, drag to move, cut and paste, context menu, upload and a preview drawer. The component keeps nothing: it edits the `items` array you bind and tells you what happened. Place one `<tng-confirm-dialog />` in the app for the delete confirmation. Give it a height with `--tng-fm-height`. <tng-file-manager [(items)]="items" [(path)]="folder" (upload)="store($event)" />

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `loading` | `boolean` | `false` | Shows a busy state over the content while the app loads the data. |
| `readonly` | `boolean` | `false` | Only browsing, searching, preview and download; no change to the data. |
| `allowUpload` | `boolean` | `true` | Whether the user may upload (picker, drop and paste). Turn off when the app has no upload; `readonly` already turns everything off. |
| `allowRename` | `boolean` | `true` | Whether the user may rename (button, F2, context menu). |
| `allowDelete` | `boolean` | `true` | Whether the user may delete (button, Delete key, context menu). |
| `allowDownload` | `boolean` | `true` | Whether the user may download (button, context menu, `downloadItems`). |
| `canRename` | `boolean \| ((item: TngFileItem) => boolean)` | `true` | Which items may be renamed: `true` for all, or a function of the item, for example `(f) => f.owner === me`. It applies to the button, F2 and the context menu together; the selection must be one allowed item. |
| `canDelete` | `boolean \| ((item: TngFileItem) => boolean)` | `true` | Which items may be deleted: `true` for all, or a function of the item. Every selected item must pass for Delete to work. |
| `beforeRemove` | `((items: TngFileItem[]) => boolean \| Promise<boolean>)` | `null` | Called after the user confirmed a delete and before the rows are removed. Return (or resolve) `false` to keep them, for example when the server refused. When it returns true the rows go and `remove` fires; do the server call here to avoid removing rows the server still has. |
| `pasteTarget` | `'component' \| 'window'` | `'component'` | Where pasted files are listened for with `pasteUpload`: inside the manager (default) or anywhere in the page, for a manager inside a dialog. |
| `labels` | `Partial<TngFileManagerLabels>` | `{}` | Overrides for any of the texts; missing keys keep the English default. The translation keys are `tng.fileManager.labels.<key>` (for example `tng.fileManager.labels.emptyFolder`), one level deeper than the other components because there are many. |
| `ariaLabel` | `string` |  | Accessible name of the file list. |
| `accept` | `string` | `''` | `accept` attribute of the upload picker, e.g. `image/*,.pdf`. |
| `confirmDelete` | `boolean` | `true` | Asks before deleting. Needs a `tng-confirm-dialog` in the app. |
| `autoDownload` | `boolean` | `true` | Saves items that have a `url` when downloading; turn off to handle the `download` output yourself. |
| `previewOnOpen` | `boolean` | `true` | Opens the preview drawer when a file is opened. |
| `richPreview` | `boolean` | `false` | Shows the file in the full `tng-file-preview` (pictures, PDF, audio, video, text and code, JSON, CSV and TSV) instead of the small built-in preview that knows only pictures and text. Off by default. This pulls `tesserang/editors` into your bundle only where you turn it on and use the manager. The preview's own download link is hidden: the Download button of the panel uses the manager's download route (`allowDownload`, `autoDownload` and the `download` output). |
| `previewSource` | `((item: TngFileItem) => string \| Blob \| File \| Promise<string \| Blob \| File>)` | `null` | Supplies the content of a file to preview instead of its `url`: return an address, a `Blob`/`File`, or a promise of one. Use it when files come from an authenticated download address or another origin, so the app fetches them itself. The panel shows the loading text while the promise is pending and the failed text when it rejects. Needs `richPreview`. |
| `previewMode` | `'drawer' \| 'dialog'` | `'drawer'` | Where the preview opens: the side `drawer` (default) or a `dialog`, which is full screen on a phone. A PDF reads better in the dialog. |
| `previewOptions` | `TngFileManagerPreviewOptions` | `{}` | Options of the built-in preview (see `TngFileManagerPreviewOptions`): size limits, CSV header, wrap, its own texts. Needs `richPreview`. |
| `openUnpreviewable` | `'download' \| 'note'` | `'note'` | What opening a file that cannot be previewed (Word, Excel, an archive) does: `'note'` (default) shows the panel with a "no preview" note, `'download'` downloads it at once (it honours `allowDownload`). Applies when `previewOnOpen` is on. |
| `objectUrls` | `boolean` | `true` | Gives uploaded files an object URL as `url` so they can be previewed; revoked when removed or destroyed. |
| `maxBreadcrumbs` | `number` | `4` | Longest breadcrumb trail before the middle collapses into a menu. |
| `showTree` | `boolean` | `true` | Shows the folder tree (a drawer on narrow screens). |
| `flat` | `boolean` | `false` | A plain list of all files with no folders, folder tree, breadcrumb or moving; uploads go to the top level. |
| `pasteUpload` | `boolean` | `false` | Adds files pasted from the clipboard to the open folder while the manager has focus. |
| `uploadHandler` | `((event: TngFileUploadEvent) => void \| Promise<unknown>)` | `null` | Called with each batch of added files (drop, paste, picker); rows show Uploading until it resolves, Upload failed if it rejects. |
| `locale` | `string` | `undefined` | Locale of dates, such as `en-GB`; default is the browser's. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(items)]` | `TngFileItem[]` | `[]` | Every file and folder, as a flat array. The manager writes changes back here. |
| `[(path)]` | `string` | `null` | Id of the open folder; null is the top level. |
| `[(selection)]` | `string[]` | `[]` | Ids of the selected items in the open folder. |
| `[(viewMode)]` | `'list' \| 'grid'` | `'list'` | List table or grid of tiles. |
| `[(sortKey)]` | `TngFileSortKey` | `'name'` | What the content is sorted by (folders always come first). |
| `[(sortDir)]` | `TngFileSortDir` | `'asc'` | Ascending or descending order. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(fileOpen)` | `TngFileItem` | Emits the file the user opens (double click, Enter, Open). |
| `(upload)` | `TngFileUploadEvent` | Emits the files the user chose or dropped; keep them, the manager does not store content. |
| `(rename)` | `TngFileRenameEvent` | Emits after an item was renamed. |
| `(remove)` | `TngFileItem[]` | Emits the items the user deleted (a folder takes its content with it). |
| `(move)` | `TngFileMoveEvent` | Emits after items were moved into another folder. |
| `(download)` | `TngFileItem[]` | Emits the files the user asked to download. |
| `(itemToggle)` | `{ item: TngFileItem; value: boolean }` | Emits the file and its new state when the user flips a row's switch (`toggle` on the item). |
| `(uploadFailed)` | `{ event: TngFileUploadEvent; error: unknown }` | Emits the event and the error when `uploadHandler` fails. |
| `(uploadDismissed)` | `TngFileItem` | Emits a failed upload row the user dismissed with its remove button (nothing is deleted on a server). |
| `(createFolder)` | `TngFileItem` | Emits the folder the user created with New folder (it is then renamed inline). |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#itemExtra` | `ng-template` | Optional template drawn at the end of each row's name: `<ng-template #itemExtra let-item>`. |
| `#icon` | `ng-template` | Template `#icon` replaces the type icon of every row and tile: context `$implicit`/`item` (the item) and `kind` (`'pdf'`, `'image'`, `'folder'`...). |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `navigate` | `(id: string \| null): void` | Opens a folder (null is the top level). |
| `goUp` | `(): void` | Goes to the parent folder. |
| `open` | `(it: TngFileItem): void` | Opens a folder, or a file (the `fileOpen` output and the preview). |
| `newFolder` | `(): void` | Creates a folder in the open folder and starts renaming it. |
| `startRename` | `(id?: string): void` | Starts inline rename of an item (default: the single selected item). |
| `requestDelete` | `(): Promise<void>` | Deletes the selected items after a confirmation. |
| `downloadItems` | `(files: TngFileItem[]): void` | Emits `download` for the files and, with `autoDownload`, saves those that have a `url`. |
| `retryUpload` | `(it: TngFileItem): void` | Runs `uploadHandler` again for a failed row. |
| `dismissFailed` | `(it: TngFileItem): void` | Removes a failed upload row without a confirmation and without a server call; emits `uploadDismissed`. |
| `addFiles` | `(files: File[], folderId: string \| null): void` | Adds files to a folder: new items (unique names) in `items`, then the `upload` output. |

## Related

- [Import wizard](https://tesserang.dev/components/import-wizard.md): Import a CSV file in steps: upload, map columns, preview errors, confirm.
- [Tree](https://tesserang.dev/components/tree.md): Expandable hierarchy with single, multiple and checkbox selection.
- [WhatsApp template builder](https://tesserang.dev/components/whatsapp-builder.md): Design a WhatsApp message template with variables and buttons, with a live preview.

---

Source of truth: https://tesserang.dev/file-manager (this file is generated by `tools/gen-llm.mjs`).
