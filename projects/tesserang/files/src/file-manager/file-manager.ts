import { DOCUMENT, isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  TemplateRef,
  contentChild,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { TngButton } from 'tesserang';
import { TngFilePreview, TngFilePreviewLabels, tngPreviewDetect } from 'tesserang/editors';
import { TngConfirm } from 'tesserang';
import { TngContextMenu } from 'tesserang';
import { TngDialog } from 'tesserang';
import { TngDrawer } from 'tesserang';
import { TngI18n, tngText } from 'tesserang';
import { TngMenu, TngMenuItem } from 'tesserang';
import { tngUid } from 'tesserang';
import {
  ancestors,
  buildFolderTree,
  canMove,
  childrenOf,
  extensionOf,
  fileKind,
  filterItems,
  formatSize,
  isTextual,
  moveItems,
  nextSelection,
  removeItems,
  safeFileUrl,
  sortItems,
  TngFileItem,
  TngFileKind,
  TngFileSortDir,
  TngFileSortKey,
  TngFolderNode,
  TngMoveFailure,
  uniqueName,
  validateName,
} from './file-manager-logic';

/** Texts of the file manager. Every key has an English default; `{count}`, `{name}`, `{folder}` and `{old}` are replaced. */
export interface TngFileManagerLabels {
  root: string;
  toolbar: string;
  newFolder: string;
  newFolderName: string;
  upload: string;
  rename: string;
  delete: string;
  download: string;
  open: string;
  cut: string;
  paste: string;
  select: string;
  moveTo: string;
  moveToTitle: string;
  moveHere: string;
  cancel: string;
  close: string;
  search: string;
  searchPlaceholder: string;
  listView: string;
  gridView: string;
  sortBy: string;
  sortAscending: string;
  sortDescending: string;
  name: string;
  size: string;
  modified: string;
  folders: string;
  folderTree: string;
  files: string;
  breadcrumb: string;
  moreFolders: string;
  goUp: string;
  emptyFolder: string;
  emptyFolderHint: string;
  noResults: string;
  loading: string;
  dropFiles: string;
  folderKind: string;
  fileKind: string;
  itemCount: string;
  itemCountOne: string;
  emptyFlat: string;
  dismissFailed: string;
  retryUpload: string;
  uploadingPercent: string;
  selectedCount: string;
  deleteTitle: string;
  deleteOne: string;
  deleteFolder: string;
  deleteMany: string;
  deleteConfirm: string;
  noPreview: string;
  previewLoading: string;
  previewFailed: string;
  type: string;
  nameEmpty: string;
  nameInvalid: string;
  nameConflict: string;
  moveIntoSelf: string;
  moveIntoDescendant: string;
  moveConflict: string;
  moveAlready: string;
  moveInvalid: string;
  announceRenamed: string;
  announceMoved: string;
  announceDeleted: string;
  announceUploaded: string;
  announceCut: string;
  announceCreated: string;
  announceOpened: string;
  dragCount: string;
  readonly: string;
  uploading: string;
  uploadFailed: string;
  toggle: string;
}

const DEFAULT_LABELS: TngFileManagerLabels = {
  root: 'Files',
  toolbar: 'File actions',
  newFolder: 'New folder',
  newFolderName: 'New folder',
  upload: 'Upload',
  rename: 'Rename',
  delete: 'Delete',
  download: 'Download',
  open: 'Open',
  cut: 'Cut',
  paste: 'Paste',
  select: 'Select',
  moveTo: 'Move to…',
  moveToTitle: 'Move to',
  moveHere: 'Move here',
  cancel: 'Cancel',
  close: 'Close',
  search: 'Search in this folder',
  searchPlaceholder: 'Search',
  listView: 'List view',
  gridView: 'Grid view',
  sortBy: 'Sort by',
  sortAscending: 'Ascending',
  sortDescending: 'Descending',
  name: 'Name',
  size: 'Size',
  modified: 'Modified',
  folders: 'Folders',
  folderTree: 'Folder tree',
  files: 'Files and folders',
  breadcrumb: 'Folder path',
  moreFolders: 'Show hidden folders in the path',
  goUp: 'Up one level',
  emptyFolder: 'This folder is empty',
  emptyFolderHint: 'Drop files here or use Upload.',
  noResults: 'No items match your search',
  loading: 'Loading files',
  dropFiles: 'Drop files to upload',
  folderKind: 'Folder',
  fileKind: 'File',
  itemCount: '{count} items',
  itemCountOne: '{count} item',
  emptyFlat: 'No files yet',
  dismissFailed: 'Remove failed upload',
  retryUpload: 'Try again',
  uploadingPercent: 'Uploading {percent}%',
  selectedCount: '{count} selected',
  deleteTitle: 'Delete',
  deleteOne: 'Delete "{name}"? This cannot be undone.',
  deleteFolder: 'Delete the folder "{name}" and everything inside it? This cannot be undone.',
  deleteMany: 'Delete {count} items? This cannot be undone.',
  deleteConfirm: 'Delete',
  noPreview: 'No preview available for this type of file.',
  previewLoading: 'Loading preview',
  previewFailed: 'The preview could not be loaded.',
  type: 'Type',
  nameEmpty: 'Enter a name.',
  nameInvalid: 'A name cannot contain \\ / : * ? " < > |',
  nameConflict: 'An item with this name already exists here.',
  moveIntoSelf: 'A folder cannot be moved into itself.',
  moveIntoDescendant: 'A folder cannot be moved into one of its own subfolders.',
  moveConflict: 'An item with the same name already exists in that folder.',
  moveAlready: 'The items are already in that folder.',
  moveInvalid: 'These items cannot be moved there.',
  announceRenamed: '"{old}" renamed to "{name}".',
  announceMoved: '{count} item(s) moved to "{folder}".',
  announceDeleted: '{count} item(s) deleted.',
  announceUploaded: '{count} file(s) uploaded.',
  announceCut: '{count} item(s) cut. Open a folder and paste.',
  announceCreated: 'Folder "{name}" created. Type a name.',
  announceOpened: 'Opened folder "{name}".',
  dragCount: '{count} items',
  readonly: 'Read only',
  uploading: 'Uploading',
  uploadFailed: 'Upload failed',
  toggle: 'Toggle',
};

/** Drop zone key of the top level. */
const ROOT_KEY = '__root__';

const ICON_PATHS: Record<string, string> = {
  folder: 'M3 6h6l2 2h10v11H3z',
  file: 'M6 3h8l5 5v13H6zM14 3v5h5',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01',
  video: 'M3 6h13v12H3zM16 10l5-3v10l-5-3',
  audio: 'M9 18V5l11-2v13M3 18a3 3 0 106 0 3 3 0 10-6 0M14 16a3 3 0 106 0 3 3 0 10-6 0',
  pdf: 'M6 3h8l5 5v13H6zM14 3v5h5M9 14h6M9 17.5h4',
  text: 'M6 3h8l5 5v13H6zM14 3v5h5M9 12h6M9 15h6M9 18h4',
  doc: 'M6 3h8l5 5v13H6zM14 3v5h5M9 12h6M9 15h6M9 18h4',
  code: 'M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14',
  archive: 'M5 3h14v18H5zM12 3v9M12 6h2M10 9h2M12 12h2M10 12h4v4h-4z',
  sheet: 'M4 4h16v16H4zM4 10h16M4 15h16M10 4v16',
  slides: 'M3 4h18v12H3zM12 16v4M8 20h8',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  download: 'M12 3v12M7 10l5 5 5-5M4 21h16',
  newfolder: 'M3 6h6l2 2h10v11H3zM12 11v6M9 14h6',
  rename: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  search: 'M4 11a7 7 0 1014 0 7 7 0 10-14 0M20 20l-4-4',
  chevron: 'M9 6l6 6-6 6',
  up: 'M12 19V5M5 12l7-7 7 7',
  down: 'M12 5v14M19 12l-7 7-7-7',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  tree: 'M3 5h18v14H3zM9 5v14',
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
};

/** A small line icon used inside the file manager. */
@Component({
  selector: 'tng-fm-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-fm__svg', 'aria-hidden': 'true' },
  template: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="path()" /></svg>`,
})
export class TngFmIcon {
  /** Name of the icon. */
  readonly name = input.required<string>();
  protected readonly path = computed(() => ICON_PATHS[this.name()] ?? ICON_PATHS['file']);
}

interface TreeRow {
  id: string | null;
  name: string;
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
  pos: number;
  size: number;
}

interface DragState {
  ids: string[];
  x: number;
  y: number;
  over: string | undefined;
  valid: boolean;
}

/** Details of an `upload` event. */
/**
 * What `uploadHandler` may resolve with, one entry per uploaded item (matched by `id`). An item without an entry counts as uploaded.
 * `ok: false` marks only that row as failed; `item` replaces the temporary row (for example with the id, name and url the server gave it).
 */
export interface TngFileUploadResult {
  /** The id of the temporary item the manager created (`event.items[n].id`). */
  id: string;
  ok: boolean;
  /** The saved file as the server knows it; replaces the temporary row, keeping it selected. */
  item?: TngFileItem;
  /** Why it failed; passed on in `uploadFailed`. */
  error?: unknown;
}

/** Options passed to the built-in `tng-file-preview` (see `richPreview`); every one is optional. */
export interface TngFileManagerPreviewOptions {
  /** Largest file shown, in bytes (default 50 MB); a bigger one gets a message. */
  maxSize?: number;
  /** Largest text file read, in bytes (default 1 MB); the rest is cut. */
  maxTextSize?: number;
  /** Most rows of a CSV or TSV file drawn (default 500). */
  maxRows?: number;
  /** Treats the first CSV row as column headings (default true). */
  csvHeader?: boolean;
  /** Wraps long lines of text and code (default false). */
  wrap?: boolean;
  /** Colours code (default true). */
  highlight?: boolean;
  /** Shows the JSON format switch (default true). */
  formatTools?: boolean;
  /** Height of the preview area, a CSS length; the default fits the drawer or dialog. */
  height?: string;
  /** Overrides for the preview's own texts (the file manager's `labels` do not reach it). */
  labels?: Partial<TngFilePreviewLabels>;
}

export interface TngFileUploadEvent {
  /** The files the user chose or dropped; keep them, the manager does not store the content. */
  files: File[];
  /** Folder they were added to, null for the top level. */
  folderId: string | null;
  /** The items added to `items` for these files (names made unique), in the same order as `files`. */
  items: TngFileItem[];
  /** Reports the progress (0 to 100) of one of `items`, shown on its row. */
  progress?: (id: string, percent: number) => void;
}

/** Details of a `rename` event. */
export interface TngFileRenameEvent {
  /** The item with its new name. */
  item: TngFileItem;
  oldName: string;
  newName: string;
}

/** Details of a `move` event. */
export interface TngFileMoveEvent {
  /** The moved items with their new `parentId`. */
  items: TngFileItem[];
  /** Destination folder, null for the top level. */
  targetId: string | null;
}

let counter = 0;
function newId(): string {
  return `fm-${Date.now().toString(36)}-${(counter++).toString(36)}`;
}

/**
 * A file explorer driven by your data: folder tree, breadcrumb, toolbar, list or grid, selection, inline rename,
 * delete with confirmation, drag to move, cut and paste, context menu, upload and a preview drawer.
 * The component keeps nothing: it edits the `items` array you bind and tells you what happened. Place one
 * `<tng-confirm-dialog />` in the app for the delete confirmation. Give it a height with `--tng-fm-height`.
 *
 *     <tng-file-manager [(items)]="items" [(path)]="folder" (upload)="store($event)" />
 *
 * @example
 * ```html
 * <tng-file-manager
 *   [items]="items"
 *   [loading]="loading()"
 *   [labels]="spanish" />
 * ```
 */
@Component({
  selector: 'tng-file-manager',
  imports: [NgTemplateOutlet, TngButton, TngContextMenu, TngMenu, TngDrawer, TngDialog, TngFmIcon, TngFilePreview],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './file-manager.scss',
  host: { class: 'tng-file-manager', '[class.tng-fm--readonly]': 'readonly()', '[class.tng-fm--narrow]': 'narrow()', '[class.tng-fm--flat]': 'flat()', '(paste)': 'onPaste($event)' },
  template: `
    <div
      class="tng-fm"
      [class.tng-fm--grid]="viewMode() === 'grid'"
      [class.tng-fm--nosize]="!hasSize()"
      [attr.aria-busy]="loading() || null"
      (dragenter)="onFileDrag($event)"
      (dragover)="onFileDrag($event)"
      (dragleave)="onFileDragLeave($event)"
      (drop)="onFileDrop($event)"
    >
      <div class="tng-fm__toolbar" role="toolbar" [attr.aria-label]="L().toolbar">
        @if (hasTree()) {
          <button type="button" class="tng-fm__tool tng-fm__tool--tree" [attr.aria-label]="L().folders" [title]="L().folders" (click)="treeDrawer.set(true)">
            <tng-fm-icon name="tree" /><span class="tng-fm__tool-text">{{ L().folders }}</span>
          </button>
        }
        @if (!readonly()) {
          @if (!flat()) {
          <button type="button" class="tng-fm__tool" [attr.aria-label]="L().newFolder" [title]="L().newFolder" (click)="newFolder()">
            <tng-fm-icon name="newfolder" /><span class="tng-fm__tool-text">{{ L().newFolder }}</span>
          </button>
          }
          @if (allowUpload()) {
          <button type="button" class="tng-fm__tool" [attr.aria-label]="L().upload" [title]="L().upload" (click)="fileInput.click()">
            <tng-fm-icon name="upload" /><span class="tng-fm__tool-text">{{ L().upload }}</span>
          </button>
          }
          @if (allowRename()) {
          <button type="button" class="tng-fm__tool" [attr.aria-label]="L().rename" [title]="L().rename + ' (F2)'" [disabled]="!renameOk()" (click)="startRename()">
            <tng-fm-icon name="rename" /><span class="tng-fm__tool-text">{{ L().rename }}</span>
          </button>
          }
          @if (allowDelete()) {
          <button type="button" class="tng-fm__tool tng-fm__tool--danger" [attr.aria-label]="L().delete" [title]="L().delete + ' (Delete)'" [disabled]="!deleteOk()" (click)="requestDelete()">
            <tng-fm-icon name="trash" /><span class="tng-fm__tool-text">{{ L().delete }}</span>
          </button>
          }
        }
        @if (allowDownload()) {
        <button type="button" class="tng-fm__tool" [attr.aria-label]="L().download" [title]="L().download" [disabled]="!selectedFiles().length" (click)="downloadSelected()">
          <tng-fm-icon name="download" /><span class="tng-fm__tool-text">{{ L().download }}</span>
        </button>
        }
        <span class="tng-fm__spacer"></span>
        <label class="tng-fm__search">
          <tng-fm-icon name="search" />
          <input type="search" [attr.aria-label]="L().search" [placeholder]="L().searchPlaceholder" [value]="query()" (input)="query.set($any($event.target).value)" (keydown.escape)="query.set('')" />
        </label>
        <div class="tng-fm__sort">
          <select [attr.aria-label]="L().sortBy" [value]="sortKey()" (change)="sortKey.set($any($event.target).value)">
            <option value="name" [selected]="sortKey() === 'name'">{{ L().name }}</option>
            @if (hasSize()) {
            <option value="size" [selected]="sortKey() === 'size'">{{ L().size }}</option>
            }
            <option value="modified" [selected]="sortKey() === 'modified'">{{ L().modified }}</option>
          </select>
          <button type="button" class="tng-fm__tool tng-fm__tool--icon" [attr.aria-label]="sortDir() === 'asc' ? L().sortAscending : L().sortDescending" [title]="sortDir() === 'asc' ? L().sortAscending : L().sortDescending" (click)="sortDir.set(sortDir() === 'asc' ? 'desc' : 'asc')">
            <tng-fm-icon [name]="sortDir() === 'asc' ? 'up' : 'down'" />
          </button>
        </div>
        <div class="tng-fm__views" role="group">
          <button type="button" class="tng-fm__tool tng-fm__tool--icon" [class.is-on]="viewMode() === 'list'" [attr.aria-pressed]="viewMode() === 'list'" [attr.aria-label]="L().listView" [title]="L().listView" (click)="viewMode.set('list')"><tng-fm-icon name="list" /></button>
          <button type="button" class="tng-fm__tool tng-fm__tool--icon" [class.is-on]="viewMode() === 'grid'" [attr.aria-pressed]="viewMode() === 'grid'" [attr.aria-label]="L().gridView" [title]="L().gridView" (click)="viewMode.set('grid')"><tng-fm-icon name="grid" /></button>
        </div>
      </div>

      @if (!flat()) {
      <nav class="tng-fm__crumbs" [attr.aria-label]="L().breadcrumb">
        <button type="button" class="tng-fm__tool tng-fm__tool--icon" [attr.aria-label]="L().goUp" [title]="L().goUp" [disabled]="cwd() === null" (click)="goUp()"><tng-fm-icon name="up" /></button>
        <ol>
          @for (c of crumbView(); track $index; let last = $last) {
            <li>
              @if (c.hidden) {
                <button type="button" class="tng-fm__crumb" [attr.aria-label]="L().moreFolders" aria-haspopup="menu" (click)="crumbMenu.toggle($event)"><tng-fm-icon name="more" /></button>
              } @else {
                <button type="button" class="tng-fm__crumb" [attr.data-fm-drop]="c.id ?? ROOT" [class.is-drop]="dropKey() === (c.id ?? ROOT)" [attr.aria-current]="last ? 'location' : null" (click)="navigate(c.id)">
                  @if (c.id === null) {<tng-fm-icon name="home" />}
                  <span>{{ c.name }}</span>
                </button>
              }
              @if (!last) {<tng-fm-icon class="tng-fm__sep" name="chevron" />}
            </li>
          }
        </ol>
      </nav>
      <tng-menu #crumbMenu [popup]="true" [items]="hiddenCrumbItems()" [ariaLabel]="L().moreFolders" />
      }

      <div class="tng-fm__body">
        @if (hasTree()) {
          <aside class="tng-fm__side">
            <ng-container *ngTemplateOutlet="treeTpl" />
          </aside>
        }
        <section class="tng-fm__main">
          @if (viewMode() === 'list' && visible().length) {
            <div class="tng-fm__head">
              <button type="button" class="tng-fm__col tng-fm__col--name" [attr.aria-label]="L().sortBy + ' ' + L().name" (click)="sortBy('name')">{{ L().name }}<tng-fm-icon [class.is-hidden]="sortKey() !== 'name'" [name]="sortDir() === 'asc' ? 'up' : 'down'" /></button>
              @if (hasSize()) {
              <button type="button" class="tng-fm__col tng-fm__col--size" [attr.aria-label]="L().sortBy + ' ' + L().size" (click)="sortBy('size')">{{ L().size }}<tng-fm-icon [class.is-hidden]="sortKey() !== 'size'" [name]="sortDir() === 'asc' ? 'up' : 'down'" /></button>
              }
              <button type="button" class="tng-fm__col tng-fm__col--mod" [attr.aria-label]="L().sortBy + ' ' + L().modified" (click)="sortBy('modified')">{{ L().modified }}<tng-fm-icon [class.is-hidden]="sortKey() !== 'modified'" [name]="sortDir() === 'asc' ? 'up' : 'down'" /></button>
            </div>
          }
          @if (notice()) {
            <div class="tng-fm__notice">{{ notice() }}</div>
          }
          <div
            #list
            class="tng-fm__list"
            role="listbox"
            aria-multiselectable="true"
            tabindex="0"
            data-fm-list
            [attr.data-fm-drop]="cwd() ?? ROOT"
            [class.is-drop]="!!dragging() && dropKey() === (cwd() ?? ROOT)"
            [attr.aria-label]="ariaLabel() || L().files"
            [attr.aria-activedescendant]="activeOptionId()"
            [attr.aria-readonly]="readonly() || null"
            (keydown)="onListKey($event)"
            (click)="onBlankClick($event)"
            (contextmenu)="onContext($event, null)"
            (pointerdown)="onListPointerDown($event)"
          >
            @for (it of visible(); track it.id; let i = $index) {
              <div
                class="tng-fm__item"
                role="option"
                [id]="uid + '-o' + i"
                [attr.data-id]="it.id"
                [attr.title]="it.name"
                [attr.data-fm-drop]="it.type === 'folder' ? it.id : null"
                [attr.aria-selected]="isSelected(it.id)"
                [attr.aria-label]="renamingId() === it.id ? null : describe(it)"
                [class.is-selected]="isSelected(it.id)"
                [class.is-active]="activeId() === it.id"
                [class.is-cut]="clipboard().includes(it.id)"
                [class.is-drop]="it.type === 'folder' && dropKey() === it.id"
                [class.is-dragging]="!!dragging() && dragging()!.ids.includes(it.id)"
                (pointerdown)="onItemPointerDown($event, it)"
                (click)="onItemClick($event, it)"
                (dblclick)="onItemDblClick($event, it)"
                (contextmenu)="onContext($event, it)"
              >
                @if (thumb(it); as src) {
                  <img class="tng-fm__thumb" [src]="src" alt="" loading="lazy" draggable="false" />
                } @else if (iconRef(); as ic) {
                  <span class="tng-fm__ico tng-fm__ico--{{ kind(it) }} tng-fm__ico--custom"><ng-container *ngTemplateOutlet="ic; context: { $implicit: it, item: it, kind: kind(it) }" /></span>
                } @else {
                  <span class="tng-fm__ico tng-fm__ico--{{ kind(it) }}"><tng-fm-icon [name]="kind(it)" /></span>
                }
                <span class="tng-fm__name">
                  @if (renamingId() === it.id) {
                    <input
                      class="tng-fm__rename"
                      type="text"
                      autocomplete="off"
                      [attr.aria-label]="L().rename"
                      [attr.aria-invalid]="renameError() ? 'true' : null"
                      [value]="renameText()"
                      (input)="renameText.set($any($event.target).value); renameError.set('')"
                      (keydown)="onRenameKey($event)"
                      (blur)="onRenameBlur()"
                      (click)="$event.stopPropagation()"
                      (dblclick)="$event.stopPropagation()"
                      (pointerdown)="$event.stopPropagation()"
                    />
                    @if (renameError()) {
                      <span class="tng-fm__rename-error" role="alert">{{ renameError() }}</span>
                    }
                  } @else {
                    <span class="tng-fm__label">{{ it.name }}</span>
                  }
                  @if (it.badge || statusOf(it) || (it.toggle !== undefined && it.type === 'file') || extraRef()) {
                    <span class="tng-fm__extras" (click)="$event.stopPropagation()" (dblclick)="$event.stopPropagation()" (pointerdown)="$event.stopPropagation()">
                      @if (statusOf(it); as st) {
                        <span class="tng-fm__chip" [class.is-error]="st === 'error'">{{ st === 'error' ? L().uploadFailed : (progressOf(it) !== null ? fmt(L().uploadingPercent, { percent: progressOf(it)! }) : L().uploading) }}</span>
                        @if (st === 'error') {
                          @if (canRetry(it)) {
                            <button type="button" class="tng-fm__mini" (click)="retryUpload(it)">{{ L().retryUpload }}</button>
                          }
                          <button type="button" class="tng-fm__mini" [attr.aria-label]="L().dismissFailed + ' ' + it.name" [title]="L().dismissFailed" (click)="dismissFailed(it)">
                            <svg viewBox="0 0 16 16" width="10" height="10" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /></svg>
                          </button>
                        }
                      }
                      @if (it.badge) {
                        <span class="tng-fm__chip">{{ it.badge }}</span>
                      }
                      @if (it.toggle !== undefined && it.type === 'file') {
                        <button type="button" role="switch" class="tng-fm__switch" [attr.aria-checked]="it.toggle" [attr.aria-label]="it.toggleLabel || (L().toggle + ' ' + it.name)" [disabled]="readonly()" (click)="toggleItem(it)"></button>
                      }
                      @if (extraRef(); as tpl) {
                        <ng-container *ngTemplateOutlet="tpl; context: { $implicit: it, item: it }" />
                      }
                    </span>
                  }
                </span>
                @if (hasSize()) {
                <span class="tng-fm__size">{{ it.type === 'file' ? fmtSize(it.size) : '' }}</span>
                }
                <span class="tng-fm__mod">{{ fmtDate(it.modified) }}</span>
              </div>
            }
            @if (!visible().length && !loading()) {
              <div class="tng-fm__empty" role="presentation">
                <tng-fm-icon name="folder" />
                <strong>{{ query() ? L().noResults : flat() ? L().emptyFlat : L().emptyFolder }}</strong>
                @if (!query() && !uploadBlocked()) {<span>{{ L().emptyFolderHint }}</span>}
              </div>
            }
          </div>
          @if (loading()) {
            <div class="tng-fm__loading" role="status"><span class="tng-fm__spinner"></span>{{ L().loading }}</div>
          }
          @if (fileDrop() && !uploadBlocked()) {
            <div class="tng-fm__dropzone" aria-hidden="true"><tng-fm-icon name="upload" />{{ L().dropFiles }}</div>
          }
        </section>
      </div>

      <div class="tng-fm__status">
        <span>{{ fmt(visible().length === 1 ? L().itemCountOne : L().itemCount, { count: visible().length }) }}</span>
        @if (selectedIds().length) {<span>{{ fmt(L().selectedCount, { count: selectedIds().length }) }}</span>}
        @if (readonly()) {<span class="tng-fm__badge">{{ L().readonly }}</span>}
      </div>

      <input #fileInput type="file" multiple class="tng-fm__file-input" tabindex="-1" aria-hidden="true" [attr.accept]="accept() || null" (change)="onFileInput($event)" />
      <div class="tng-fm__live" aria-live="polite" role="status">{{ live() }}</div>
    </div>

    @if (dragging(); as d) {
      <div class="tng-fm__ghost" [class.is-valid]="d.valid" [style.left.px]="d.x + 14" [style.top.px]="d.y + 14">
        <tng-fm-icon [name]="d.ids.length === 1 ? ghostKind(d.ids[0]) : 'file'" />
        <span>{{ d.ids.length === 1 ? ghostName(d.ids[0]) : fmt(L().dragCount, { count: d.ids.length }) }}</span>
      </div>
    }

    <tng-context-menu #ctx [items]="ctxItems()" [disabled]="true" [longPress]="0" [ariaLabel]="L().files" />

    <ng-template #treeTpl>
      <div class="tng-fm__tree" role="tree" [attr.aria-label]="L().folderTree" (keydown)="onTreeKey($event)">
        @for (r of treeRows(); track r.id ?? ROOT) {
          <div
            class="tng-fm__trow"
            role="treeitem"
            [attr.data-tree]="r.id ?? ROOT"
            [attr.data-fm-drop]="r.id ?? ROOT"
            [attr.aria-level]="r.depth + 1"
            [attr.aria-setsize]="r.size"
            [attr.aria-posinset]="r.pos"
            [attr.aria-expanded]="r.hasChildren ? r.expanded : null"
            [attr.aria-selected]="cwd() === r.id"
            [class.is-current]="cwd() === r.id"
            [class.is-drop]="dropKey() === (r.id ?? ROOT)"
            [tabindex]="treeTabbable() === r.id ? 0 : -1"
            [style.padding-left.rem]="0.3 + r.depth * 1.15"
            (click)="navigate(r.id)"
            (focus)="treeFocus.set(r.id)"
          >
            @if (r.hasChildren && r.id !== null) {
              <span class="tng-fm__toggle" aria-hidden="true" (click)="toggleFolder(r.id); $event.stopPropagation()">
                <tng-fm-icon name="chevron" [class.is-open]="r.expanded" />
              </span>
            } @else {
              <span class="tng-fm__toggle" aria-hidden="true"></span>
            }
            <span class="tng-fm__ico tng-fm__ico--folder"><tng-fm-icon [name]="r.id === null ? 'home' : 'folder'" /></span>
            <span class="tng-fm__label">{{ r.name }}</span>
          </div>
        }
      </div>
    </ng-template>

    @if (treeDrawer()) {
      <tng-drawer [visible]="true" position="left" width="min(20rem, 88vw)" [header]="L().folders" [closeLabel]="L().close" (visibleChange)="!$event && treeDrawer.set(false)">
        <div class="tng-fm-pop">
          <ng-container *ngTemplateOutlet="treeTpl" />
        </div>
      </tng-drawer>
    }

    <ng-template #previewBody>
      @if (preview(); as p) {
        <div class="tng-fm-pop tng-fm__preview">
          @if (richPreview() && !richUnsupported()) {
            @switch (richState()) {
              @case ('loading') {
                <p class="tng-fm__preview-note" role="status">{{ L().previewLoading }}</p>
              }
              @case ('ready') {
                <tng-file-preview
                  class="tng-fm__rich"
                  [source]="richSource()"
                  [name]="p.name"
                  [type]="p.mime || ''"
                  [showHeader]="false"
                  [showDownload]="false"
                  [height]="richHeight()"
                  [maxSize]="previewOptions().maxSize ?? 52428800"
                  [maxTextSize]="previewOptions().maxTextSize ?? 1048576"
                  [maxRows]="previewOptions().maxRows ?? 500"
                  [csvHeader]="previewOptions().csvHeader ?? true"
                  [wrap]="previewOptions().wrap ?? false"
                  [highlight]="previewOptions().highlight ?? true"
                  [formatTools]="previewOptions().formatTools ?? true"
                  [labels]="previewOptions().labels ?? {}"
                />
              }
              @default {
                <p class="tng-fm__preview-note" role="alert">{{ L().previewFailed }}</p>
              }
            }
          } @else if (previewKind() === 'image' && !richPreview()) {
            <img class="tng-fm__preview-img" [src]="previewUrl()" [alt]="p.name" />
          } @else if (previewKind() === 'text' && !richPreview()) {
            @if (previewText() !== null) {
              <pre class="tng-fm__preview-text" tabindex="0">{{ previewText() }}</pre>
            } @else if (previewFailed()) {
              <p class="tng-fm__preview-note">{{ L().previewFailed }}</p>
            } @else {
              <p class="tng-fm__preview-note">{{ L().previewLoading }}</p>
            }
          } @else {
            <div class="tng-fm__card">
              <span class="tng-fm__ico tng-fm__ico--{{ kind(p) }} tng-fm__ico--xl"><tng-fm-icon [name]="kind(p)" /></span>
              <p class="tng-fm__preview-note">{{ L().noPreview }}</p>
            </div>
          }
          <dl class="tng-fm__meta">
            <dt>{{ L().name }}</dt><dd>{{ p.name }}</dd>
            <dt>{{ L().type }}</dt><dd>{{ p.mime || extOf(p.name) || L().fileKind }}</dd>
            @if (p.size !== undefined) {<dt>{{ L().size }}</dt><dd>{{ fmtSize(p.size) }}</dd>}
            @if (p.modified) {<dt>{{ L().modified }}</dt><dd>{{ fmtDate(p.modified) }}</dd>}
          </dl>
        </div>
      }
    </ng-template>
    <ng-template #previewFooter>
      <button type="button" tng-button variant="outline" (click)="closePreview()">{{ L().close }}</button>
      @if (allowDownload()) {
        <button type="button" tng-button (click)="downloadPreview()">{{ L().download }}</button>
      }
    </ng-template>

    @if (previewMode() === 'dialog') {
      <tng-dialog [visible]="!!preview()" (visibleChange)="!$event && closePreview()" [header]="preview()?.name ?? ''" width="min(60rem, 96vw)" [breakpoints]="{ '640': '100vw' }" [closeLabel]="L().close">
        <ng-container *ngTemplateOutlet="previewBody" />
        <div tngFooter><ng-container *ngTemplateOutlet="previewFooter" /></div>
      </tng-dialog>
    } @else {
      <tng-drawer [visible]="!!preview()" (visibleChange)="!$event && closePreview()" [header]="preview()?.name ?? ''" [width]="richPreview() ? 'min(44rem, 100vw)' : 'min(30rem, 100vw)'" [closeLabel]="L().close">
        <ng-container *ngTemplateOutlet="previewBody" />
        <div tngFooter><ng-container *ngTemplateOutlet="previewFooter" /></div>
      </tng-drawer>
    }

    <tng-dialog [visible]="moveDialog()" (visibleChange)="!$event && closeMoveDialog()" [header]="L().moveToTitle" width="min(26rem, 94vw)" [closeLabel]="L().close">
      <div class="tng-fm-pop tng-fm__move" role="radiogroup" [attr.aria-label]="L().moveToTitle">
        @for (r of moveRows(); track r.id ?? ROOT) {
          <button
            type="button"
            role="radio"
            class="tng-fm__mrow"
            [attr.aria-checked]="moveTarget() === r.id"
            [class.is-on]="moveTarget() === r.id"
            [disabled]="!r.valid"
            [attr.title]="r.valid ? null : r.reason"
            [style.padding-left.rem]="0.5 + r.depth * 1.15"
            (click)="moveTarget.set(r.id)"
            (dblclick)="r.valid && confirmMove()"
          >
            <span class="tng-fm__ico tng-fm__ico--folder"><tng-fm-icon [name]="r.id === null ? 'home' : 'folder'" /></span>
            <span class="tng-fm__label">{{ r.name }}</span>
            @if (!r.valid) {<span class="tng-fm__why">{{ r.reason }}</span>}
          </button>
        }
      </div>
      <div tngFooter>
        <button type="button" tng-button variant="outline" (click)="closeMoveDialog()">{{ L().cancel }}</button>
        <button type="button" tng-button [disabled]="moveTarget() === undefined" (click)="confirmMove()">{{ L().moveHere }}</button>
      </div>
    </tng-dialog>
  `,
})
export class TngFileManager {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly confirmService = inject(TngConfirm);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Every file and folder, as a flat array. The manager writes changes back here. */
  readonly items = model<TngFileItem[]>([]);
  /** `items` as an array: a null value (data not loaded yet) reads as no items. */
  private readonly list = computed<TngFileItem[]>(() => this.items() ?? []);
  /** Id of the open folder; null is the top level. */
  readonly path = model<string | null>(null);
  /** Ids of the selected items in the open folder. */
  readonly selection = model<string[]>([]);
  /** List table or grid of tiles. */
  readonly viewMode = model<'list' | 'grid'>('list');
  /** What the content is sorted by (folders always come first). */
  readonly sortKey = model<TngFileSortKey>('name');
  /** Ascending or descending order. */
  readonly sortDir = model<TngFileSortDir>('asc');
  /** Shows a busy state over the content while the app loads the data. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Only browsing, searching, preview and download; no change to the data. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Whether the user may upload (picker, drop and paste). Turn off when the app has no upload; `readonly` already turns everything off. */
  readonly allowUpload = input(true, { transform: booleanAttribute });
  /** Whether the user may rename (button, F2, context menu). */
  readonly allowRename = input(true, { transform: booleanAttribute });
  /** Whether the user may delete (button, Delete key, context menu). */
  readonly allowDelete = input(true, { transform: booleanAttribute });
  /** Whether the user may download (button, context menu, `downloadItems`). */
  readonly allowDownload = input(true, { transform: booleanAttribute });
  /**
   * Which items may be renamed: `true` for all, or a function of the item, for example `(f) => f.owner === me`. It applies to the button, F2 and the
   * context menu together; the selection must be one allowed item.
   */
  readonly canRename = input<boolean | ((item: TngFileItem) => boolean)>(true);
  /** Which items may be deleted: `true` for all, or a function of the item. Every selected item must pass for Delete to work. */
  readonly canDelete = input<boolean | ((item: TngFileItem) => boolean)>(true);
  /**
   * Called after the user confirmed a delete and before the rows are removed. Return (or resolve) `false` to keep them, for example when the server
   * refused. When it returns true the rows go and `remove` fires; do the server call here to avoid removing rows the server still has.
   */
  readonly beforeRemove = input<((items: TngFileItem[]) => boolean | Promise<boolean>) | null>(null);
  /** Where pasted files are listened for with `pasteUpload`: inside the manager (default) or anywhere in the page, for a manager inside a dialog. */
  readonly pasteTarget = input<'component' | 'window'>('component');
  /**
   * Overrides for any of the texts; missing keys keep the English default. The translation keys are `tng.fileManager.labels.<key>`
   * (for example `tng.fileManager.labels.emptyFolder`), one level deeper than the other components because there are many.
   */
  readonly labels = input<Partial<TngFileManagerLabels>>({});
  /** Accessible name of the file list. */
  readonly ariaLabel = input<string>();
  /** `accept` attribute of the upload picker, e.g. `image/*,.pdf`. */
  readonly accept = input('');
  /** Asks before deleting. Needs a `tng-confirm-dialog` in the app. */
  readonly confirmDelete = input(true, { transform: booleanAttribute });
  /** Saves items that have a `url` when downloading; turn off to handle the `download` output yourself. */
  readonly autoDownload = input(true, { transform: booleanAttribute });
  /** Opens the preview drawer when a file is opened. */
  readonly previewOnOpen = input(true, { transform: booleanAttribute });
  /**
   * Shows the file in the full `tng-file-preview` (pictures, PDF, audio, video, text and code, JSON, CSV and TSV) instead of the small built-in
   * preview that knows only pictures and text. Off by default. This pulls `tesserang/editors` into your bundle only where you turn it on and use
   * the manager. The preview's own download link is hidden: the Download button of the panel uses the manager's download route (`allowDownload`,
   * `autoDownload` and the `download` output).
   */
  readonly richPreview = input(false, { transform: booleanAttribute });
  /**
   * Supplies the content of a file to preview instead of its `url`: return an address, a `Blob`/`File`, or a promise of one. Use it when files come
   * from an authenticated download address or another origin, so the app fetches them itself. The panel shows the loading text while the
   * promise is pending and the failed text when it rejects. Needs `richPreview`.
   */
  readonly previewSource = input<((item: TngFileItem) => string | Blob | File | Promise<string | Blob | File>) | null>(null);
  /** Where the preview opens: the side `drawer` (default) or a `dialog`, which is full screen on a phone. A PDF reads better in the dialog. */
  readonly previewMode = input<'drawer' | 'dialog'>('drawer');
  /** Options of the built-in preview (see `TngFileManagerPreviewOptions`): size limits, CSV header, wrap, its own texts. Needs `richPreview`. */
  readonly previewOptions = input<TngFileManagerPreviewOptions>({});
  /**
   * What opening a file that cannot be previewed (Word, Excel, an archive) does: `'note'` (default) shows the panel with a "no preview" note,
   * `'download'` downloads it at once (it honours `allowDownload`). Applies when `previewOnOpen` is on.
   */
  readonly openUnpreviewable = input<'download' | 'note'>('note');
  /** Gives uploaded files an object URL as `url` so they can be previewed; revoked when removed or destroyed. */
  readonly objectUrls = input(true, { transform: booleanAttribute });
  /** Longest breadcrumb trail before the middle collapses into a menu. */
  readonly maxBreadcrumbs = input(4);
  /** Shows the folder tree (a drawer on narrow screens). */
  readonly showTree = input(true, { transform: booleanAttribute });
  /** A plain list of all files with no folders, folder tree, breadcrumb or moving; uploads go to the top level. */
  readonly flat = input(false, { transform: booleanAttribute });
  /** Adds files pasted from the clipboard to the open folder while the manager has focus. */
  readonly pasteUpload = input(false, { transform: booleanAttribute });
  /** Called with each batch of added files (drop, paste, picker); rows show Uploading until it resolves, Upload failed if it rejects. */
  readonly uploadHandler = input<((event: TngFileUploadEvent) => void | Promise<unknown>) | null>(null);
  /** Locale of dates, such as `en-GB`; default is the browser's. */
  readonly locale = input<string | undefined>(undefined);

  /** Emits the file the user opens (double click, Enter, Open). */
  readonly fileOpen = output<TngFileItem>();
  /** Emits the files the user chose or dropped; keep them, the manager does not store content. */
  readonly upload = output<TngFileUploadEvent>();
  /** Emits after an item was renamed. */
  readonly rename = output<TngFileRenameEvent>();
  /** Emits the items the user deleted (a folder takes its content with it). */
  readonly remove = output<TngFileItem[]>();
  /** Emits after items were moved into another folder. */
  readonly move = output<TngFileMoveEvent>();
  /** Emits the files the user asked to download. */
  readonly download = output<TngFileItem[]>();
  /** Emits the file and its new state when the user flips a row's switch (`toggle` on the item). */
  readonly itemToggle = output<{ item: TngFileItem; value: boolean }>();
  /** Emits the event and the error when `uploadHandler` fails. */
  readonly uploadFailed = output<{ event: TngFileUploadEvent; error: unknown }>();
  /** Emits a failed upload row the user dismissed with its remove button (nothing is deleted on a server). */
  readonly uploadDismissed = output<TngFileItem>();
  /** Emits the folder the user created with New folder (it is then renamed inline). */
  readonly createFolder = output<TngFileItem>();

  protected readonly ROOT = ROOT_KEY;
  protected readonly uid = tngUid('tng-fm');
  protected readonly extOf = extensionOf;

  private readonly fileInputRef = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');
  private readonly listRef = viewChild<ElementRef<HTMLElement>>('list');
  /** Optional template drawn at the end of each row's name: `<ng-template #itemExtra let-item>`. */
  protected readonly extraRef = contentChild('itemExtra', { read: TemplateRef });
  /** Template `#icon` replaces the type icon of every row and tile: context `$implicit`/`item` (the item) and `kind` (`'pdf'`, `'image'`, `'folder'`...). */
  protected readonly iconRef = contentChild('icon', { read: TemplateRef });
  private readonly ctxRef = viewChild.required<TngContextMenu>('ctx');

  private readonly i18n = inject(TngI18n);
  protected readonly L = computed<TngFileManagerLabels>(() => {
    const own = this.labels();
    const out = { ...DEFAULT_LABELS };
    for (const k of Object.keys(DEFAULT_LABELS) as (keyof TngFileManagerLabels)[]) out[k] = tngText(this.i18n, `tng.fileManager.labels.${k}`, own[k], DEFAULT_LABELS[k]);
    return out;
  });

  // ---- state ----
  protected readonly narrow = signal(false);
  private stopObserve: (() => void) | null = null;
  protected readonly query = signal('');
  protected readonly activeId = signal<string | null>(null);
  private anchor: string | null = null;
  protected readonly renamingId = signal<string | null>(null);
  protected readonly renameText = signal('');
  protected readonly renameError = signal('');
  protected readonly clipboard = signal<string[]>([]);
  protected readonly dragging = signal<DragState | null>(null);
  protected readonly fileDrop = signal(false);
  private readonly fileDropOver = signal<string | undefined>(undefined);
  protected readonly live = signal('');
  protected readonly notice = signal('');
  protected readonly treeDrawer = signal(false);
  protected readonly preview = signal<TngFileItem | null>(null);
  protected readonly previewText = signal<string | null>(null);
  protected readonly previewFailed = signal(false);
  /** What the rich preview shows: the address or Blob, and whether it is still being fetched or failed. */
  protected readonly richSource = signal<string | Blob | File | null>(null);
  protected readonly richState = signal<'idle' | 'loading' | 'ready' | 'failed'>('idle');
  private richToken = 0;
  protected readonly moveDialog = signal(false);
  private moveIds: string[] = [];
  protected readonly moveTarget = signal<string | null | undefined>(undefined);
  protected readonly treeFocus = signal<string | null>(null);
  private readonly expanded = signal<ReadonlySet<string>>(new Set());
  private readonly ctxKind = signal<'item' | 'blank'>('blank');
  private readonly objectUrlMap = new Map<string, string>();
  private lastPointer = 'mouse';
  private suppressClick = false;
  private liveToggle = false;
  private noticeTimer: ReturnType<typeof setTimeout> | null = null;
  private stopDrag: (() => void) | null = null;
  private previewAbort: AbortController | null = null;
  private lastCwd: string | null | undefined = undefined;

  // ---- derived ----
  protected readonly hasTree = computed(() => this.showTree() && !this.flat());
  /** Upload state kept here, not in `items`, so finishing an upload never writes an older copy of `items` over the app's own update. */
  private readonly marks = signal<ReadonlyMap<string, 'uploading' | 'error'>>(new Map());
  private readonly progressMap = signal<ReadonlyMap<string, number>>(new Map());
  /** Files of failed rows, kept so the row can try again. */
  private readonly failedFiles = new Map<string, File>();
  protected statusOf(it: TngFileItem): 'uploading' | 'error' | undefined {
    return this.marks().get(it.id) ?? it.status;
  }
  protected progressOf(it: TngFileItem): number | null {
    const p = this.progressMap().get(it.id) ?? it.progress;
    return typeof p === 'number' && Number.isFinite(p) ? Math.max(0, Math.min(100, Math.round(p))) : null;
  }
  protected readonly uploadBlocked = computed(() => this.readonly() || !this.allowUpload());
  protected readonly hasSize = computed(() => this.list().some((i) => i.type === 'file' && typeof i.size === 'number'));
  private mayDo(rule: boolean | ((item: TngFileItem) => boolean), it: TngFileItem): boolean {
    try {
      return typeof rule === 'function' ? !!rule(it) : rule !== false;
    } catch {
      return false;
    }
  }
  protected readonly renameOk = computed(() => {
    const sel = this.selectedItems();
    return !this.readonly() && this.allowRename() && sel.length === 1 && this.mayDo(this.canRename(), sel[0]);
  });
  protected readonly deleteOk = computed(() => {
    const sel = this.selectedItems();
    return !this.readonly() && this.allowDelete() && sel.length > 0 && sel.every((i) => this.mayDo(this.canDelete(), i));
  });
  private readonly byId = computed(() => new Map(this.list().map((i) => [i.id, i])));
  /** The open folder (null = top level), corrected when the id does not exist. */
  protected readonly cwd = computed(() => {
    if (this.flat()) return null;
    const p = this.path();
    const f = p !== null ? this.byId().get(p) : undefined;
    return f && f.type === 'folder' ? f.id : null;
  });
  protected readonly visible = computed(() =>
    sortItems(filterItems(this.flat() ? this.list().filter((i) => i.type === 'file') : childrenOf(this.list(), this.cwd()), this.query()), this.sortKey(), this.sortDir()),
  );
  private readonly order = computed(() => this.visible().map((i) => i.id));
  private readonly optionIndex = computed(() => new Map(this.order().map((id, i) => [id, i])));
  protected readonly selectedIds = computed(() => {
    const idx = this.optionIndex();
    return this.selection().filter((id) => idx.has(id));
  });
  private readonly selectedSet = computed(() => new Set(this.selectedIds()));
  protected readonly selectedItems = computed(() => this.selectedIds().map((id) => this.byId().get(id)).filter((i): i is TngFileItem => !!i));
  protected readonly selectedFiles = computed(() => this.selectedItems().filter((i) => i.type === 'file'));
  protected readonly activeOptionId = computed(() => {
    const a = this.activeId();
    const i = a !== null ? this.optionIndex().get(a) : undefined;
    return i !== undefined ? `${this.uid}-o${i}` : null;
  });
  private readonly folderTree = computed(() => buildFolderTree(this.list(), this.L().root));

  protected readonly treeRows = computed<TreeRow[]>(() => {
    const out: TreeRow[] = [];
    const exp = this.expanded();
    const walk = (n: TngFolderNode, depth: number, pos: number, size: number) => {
      const root = n.id === null;
      const has = n.children.length > 0;
      const open = root || (has && exp.has(n.id!));
      out.push({ id: n.id, name: n.name, depth, hasChildren: has && !root, expanded: open, pos, size });
      if (open) n.children.forEach((c, i) => walk(c, depth + 1, i + 1, n.children.length));
    };
    walk(this.folderTree(), 0, 1, 1);
    return out;
  });
  protected readonly treeTabbable = computed(() => {
    const f = this.treeFocus();
    const rows = this.treeRows();
    return rows.some((r) => r.id === f) ? f : rows.some((r) => r.id === this.cwd()) ? this.cwd() : null;
  });

  private readonly crumbs = computed(() => {
    const trail = ancestors(this.list(), this.cwd()).map((f) => ({ id: f.id as string | null, name: f.name }));
    return [{ id: null as string | null, name: this.L().root }, ...trail];
  });
  protected readonly crumbView = computed(() => {
    const all = this.crumbs();
    const max = Math.max(3, this.maxBreadcrumbs());
    if (all.length <= max) return all.map((c) => ({ ...c, hidden: false }));
    const tail = all.slice(all.length - (max - 2));
    return [{ ...all[0], hidden: false }, { id: null as string | null, name: '…', hidden: true }, ...tail.map((c) => ({ ...c, hidden: false }))];
  });
  protected readonly hiddenCrumbItems = computed<TngMenuItem[]>(() => {
    const all = this.crumbs();
    const max = Math.max(3, this.maxBreadcrumbs());
    if (all.length <= max) return [];
    return all.slice(1, all.length - (max - 2)).map((c) => ({ label: c.name, icon: 'folder', command: () => this.navigate(c.id) }));
  });

  protected readonly dropKey = computed(() => {
    const d = this.dragging();
    return d ? d.over : this.fileDropOver();
  });

  protected readonly moveRows = computed(() => {
    const ids = this.moveDialog() ? this.moveIds : [];
    const rows: { id: string | null; name: string; depth: number; valid: boolean; reason: string }[] = [];
    if (!ids.length) return rows;
    const walk = (n: TngFolderNode, depth: number) => {
      const chk = canMove(this.list(), ids, n.id);
      rows.push({ id: n.id, name: n.name, depth, valid: chk.ok, reason: chk.ok ? '' : this.moveText(chk.reason) });
      n.children.forEach((c) => walk(c, depth + 1));
    };
    walk(this.folderTree(), 0);
    return rows;
  });

  protected readonly previewUrl = computed(() => safeFileUrl(this.preview()?.url));
  /** The rich preview can draw this item (it is not "unsupported"), whatever its source turns out to be. */
  private richCanShow(it: TngFileItem): boolean {
    return tngPreviewDetect(it.mime, it.name) !== 'unsupported';
  }
  protected readonly richUnsupported = computed(() => {
    const p = this.preview();
    return !!p && !this.richCanShow(p);
  });
  protected readonly richHeight = computed(() => this.previewOptions().height ?? (this.previewMode() === 'dialog' ? 'min(70vh, 48rem)' : 'calc(100dvh - 15rem)'));
  protected readonly previewKind = computed<'image' | 'text' | 'other'>(() => {
    const p = this.preview();
    if (!p || !this.previewUrl()) return 'other';
    if (fileKind(p) === 'image') return 'image';
    return isTextual(p) ? 'text' : 'other';
  });

  protected readonly ctxItems = computed<TngMenuItem[]>(() => {
    const L = this.L();
    const ro = this.readonly();
    const flat = this.flat();
    const sel = this.selectedItems();
    const hasClip = this.clipboard().length > 0;
    if (this.ctxKind() === 'item' && sel.length) {
      const single = sel.length === 1;
      return [
        { label: L.open, icon: 'folder', visible: single, command: () => this.open(sel[0]) },
        { label: L.select, visible: single, command: () => this.toggleSelect(sel[0].id) },
        { label: L.download, icon: 'download', visible: this.allowDownload(), disabled: !this.selectedFiles().length, command: () => this.downloadSelected() },
        { separator: true, visible: !ro },
        { label: L.rename, visible: !ro && this.allowRename() && single && this.renameOk(), command: () => this.startRename() },
        { label: L.cut, visible: !ro && !flat, command: () => this.cut() },
        { label: L.paste, visible: !ro && !flat && single && sel[0].type === 'folder', disabled: !hasClip, command: () => this.paste(sel[0].id) },
        { label: L.moveTo, visible: !ro && !flat, command: () => this.openMoveDialog() },
        { separator: true, visible: !ro },
        { label: L.delete, icon: 'x', danger: true, visible: !ro && this.allowDelete() && this.deleteOk(), command: () => this.requestDelete() },
      ];
    }
    return [
      { label: L.newFolder, visible: !ro && !flat, command: () => this.newFolder() },
      { label: L.upload, visible: !ro && this.allowUpload(), command: () => this.fileInputRef().nativeElement.click() },
      { label: L.paste, visible: !ro && !flat, disabled: !hasClip, command: () => this.paste(this.cwd()) },
    ];
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.stopDrag?.();
      this.stopObserve?.();
      this.previewAbort?.abort();
      if (this.noticeTimer) clearTimeout(this.noticeTimer);
      this.objectUrlMap.forEach((u) => URL.revokeObjectURL?.(u));
      this.objectUrlMap.clear();
    });

    // Pasted files anywhere in the page (a manager inside a dialog has no focus inside it until the user clicks).
    effect((onCleanup) => {
      if (!this.browser || !this.pasteUpload() || this.pasteTarget() !== 'window') return;
      const handler = (e: Event) => {
        if (this.host.nativeElement.contains(e.target as Node | null)) return; // the host listener already handled it
        this.onPaste(e as ClipboardEvent);
      };
      this.doc.addEventListener('paste', handler);
      onCleanup(() => this.doc.removeEventListener('paste', handler));
    });

    // When the open folder changes (by the user or by the app): clear the selection and show the folder in the tree.
    effect(() => {
      const c = this.cwd();
      const items = this.list();
      untracked(() => {
        if (this.lastCwd !== undefined && this.lastCwd !== c) {
          this.selection.set([]);
          this.activeId.set(null);
          this.anchor = null;
          this.renamingId.set(null);
        }
        this.lastCwd = c;
        const add = ancestors(items, c).slice(0, -1).map((f) => f.id);
        if (add.some((id) => !this.expanded().has(id))) this.expanded.update((s) => new Set([...s, ...add]));
      });
    });

    // Narrow layout follows the component's own width, not the screen's.
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const el = this.host.nativeElement;
      this.narrow.set(el.clientWidth <= 640);
      const ro = new ResizeObserver(() => this.narrow.set(el.clientWidth <= 640));
      ro.observe(el);
      this.stopObserve = () => ro.disconnect();
    });

    // Get the content for the rich preview: the item's address, or whatever `previewSource` hands over.
    effect(() => {
      const p = this.preview();
      const rich = this.richPreview();
      const fn = this.previewSource();
      untracked(() => {
        const token = ++this.richToken;
        if (!p || !rich) {
          this.richSource.set(null);
          this.richState.set('idle');
          return;
        }
        if (!fn) {
          const url = safeFileUrl(p.url);
          this.richSource.set(url);
          this.richState.set(url ? 'ready' : 'failed');
          return;
        }
        this.richSource.set(null);
        this.richState.set('loading');
        const done = (v: string | Blob | File) => {
          if (token !== this.richToken) return;
          const src = typeof v === 'string' ? safeFileUrl(v) : v;
          this.richSource.set(src);
          this.richState.set(src ? 'ready' : 'failed');
        };
        const fail = () => {
          if (token === this.richToken) this.richState.set('failed');
        };
        try {
          const v = fn(p);
          if (v && typeof (v as Promise<unknown>).then === 'function') (v as Promise<string | Blob | File>).then(done, fail);
          else done(v as string | Blob | File);
        } catch {
          fail();
        }
      });
    });

    // Load the text of a previewed file (the small built-in preview only).
    effect(() => {
      const p = this.preview();
      const kind = this.previewKind();
      const url = this.previewUrl();
      const rich = this.richPreview();
      untracked(() => {
        this.previewAbort?.abort();
        this.previewText.set(null);
        this.previewFailed.set(false);
        if (!p || rich || kind !== 'text' || !url || !this.browser || typeof fetch === 'undefined') return;
        const ac = (this.previewAbort = new AbortController());
        fetch(url, { signal: ac.signal })
          .then((r) => (r.ok ? r.text() : Promise.reject(new Error('http'))))
          .then((t) => this.previewText.set(t.length > 100000 ? t.slice(0, 100000) + '\n…' : t))
          .catch((e) => {
            if (e?.name !== 'AbortError') this.previewFailed.set(true);
          });
      });
    });

    // Keep the active item in view.
    effect(() => {
      const a = this.activeId();
      if (a === null || !this.browser) return;
      afterNextRender(() => this.itemEl(a)?.scrollIntoView?.({ block: 'nearest' }), { injector: this.injector });
    });
  }

  // ---- helpers ----
  protected fmt(t: string, vars: Record<string, string | number>): string {
    return t.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
  }
  protected kind(it: TngFileItem): TngFileKind {
    return fileKind(it);
  }
  protected thumb(it: TngFileItem): string | null {
    const own = safeFileUrl(it.thumbnailUrl);
    if (own) return own;
    // an image shows itself in the grid; the list keeps the small type icon unless the app gave a thumbnail
    return this.viewMode() === 'grid' && it.type === 'file' && fileKind(it) === 'image' ? safeFileUrl(it.url) : null;
  }
  protected ghostKind(id: string): string {
    const i = this.byId().get(id);
    return i ? fileKind(i) : 'file';
  }
  protected ghostName(id: string): string {
    return this.byId().get(id)?.name ?? '';
  }
  protected fmtSize(n: number | undefined): string {
    return formatSize(n);
  }
  protected fmtDate(d: Date | undefined): string {
    if (!d) return '';
    const date = d instanceof Date ? d : new Date(d);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleDateString(this.locale(), { year: 'numeric', month: 'short', day: 'numeric' });
  }
  protected describe(it: TngFileItem): string {
    const L = this.L();
    const parts = [it.name, it.type === 'folder' ? L.folderKind : L.fileKind];
    if (it.type === 'file' && it.size !== undefined) parts.push(formatSize(it.size));
    if (it.modified) parts.push(this.fmtDate(it.modified));
    if (this.clipboard().includes(it.id)) parts.push(L.cut);
    return parts.join(', ');
  }
  protected isSelected(id: string): boolean {
    return this.selectedSet().has(id);
  }
  protected sortBy(k: TngFileSortKey): void {
    if (this.sortKey() === k) this.sortDir.set(this.sortDir() === 'asc' ? 'desc' : 'asc');
    else {
      this.sortKey.set(k);
      this.sortDir.set('asc');
    }
  }
  private parentOf(it: TngFileItem): string | null {
    const p = it.parentId;
    return p !== null && this.byId().get(p)?.type === 'folder' ? p : null;
  }
  private itemEl(id: string): HTMLElement | null {
    const list = this.listRef()?.nativeElement;
    if (!list) return null;
    return Array.from(list.querySelectorAll<HTMLElement>('[data-id]')).find((e) => e.dataset['id'] === id) ?? null;
  }
  private focusList(): void {
    this.listRef()?.nativeElement.focus({ preventScroll: true });
  }
  private announce(msg: string): void {
    this.liveToggle = !this.liveToggle;
    this.live.set(msg + (this.liveToggle ? '' : ' '));
  }
  private notify(msg: string): void {
    this.announce(msg);
    this.notice.set(msg);
    if (this.noticeTimer) clearTimeout(this.noticeTimer);
    this.noticeTimer = setTimeout(() => {
      this.notice.set('');
      this.cdr.markForCheck();
    }, 5000);
  }
  private moveText(reason: TngMoveFailure | undefined): string {
    const L = this.L();
    switch (reason) {
      case 'into-self':
        return L.moveIntoSelf;
      case 'into-descendant':
        return L.moveIntoDescendant;
      case 'name-conflict':
        return L.moveConflict;
      case 'already-there':
        return L.moveAlready;
      default:
        return L.moveInvalid;
    }
  }
  private folderName(id: string | null): string {
    return id === null ? this.L().root : (this.byId().get(id)?.name ?? '');
  }

  // ---- navigation ----
  /** Opens a folder (null is the top level). */
  navigate(id: string | null): void {
    this.query.set('');
    this.treeDrawer.set(false);
    if (id === this.cwd()) {
      this.focusList();
      return;
    }
    this.path.set(id);
    this.announce(this.fmt(this.L().announceOpened, { name: this.folderName(id) }));
  }
  /** Goes to the parent folder. */
  goUp(): void {
    const c = this.cwd();
    if (c === null) return;
    const f = this.byId().get(c);
    this.navigate(f ? this.parentOf(f) : null);
  }
  protected toggleFolder(id: string): void {
    this.expanded.update((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }
  protected onTreeKey(e: KeyboardEvent): void {
    const rows = this.treeRows();
    const treeEl = e.currentTarget as HTMLElement;
    const cur = (e.target as HTMLElement).closest<HTMLElement>('[data-tree]');
    if (!cur) return;
    const key = cur.dataset['tree'] === ROOT_KEY ? null : cur.dataset['tree']!;
    const i = rows.findIndex((r) => r.id === key);
    const row = rows[i];
    if (!row) return;
    const focus = (r: TreeRow | undefined) => {
      if (!r) return;
      this.treeFocus.set(r.id);
      this.cdr.detectChanges();
      treeEl.querySelectorAll<HTMLElement>('[data-tree]').forEach((el) => {
        if (el.dataset['tree'] === (r.id ?? ROOT_KEY)) el.focus();
      });
    };
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        return focus(rows[i + 1]);
      case 'ArrowUp':
        e.preventDefault();
        return focus(rows[i - 1]);
      case 'Home':
        e.preventDefault();
        return focus(rows[0]);
      case 'End':
        e.preventDefault();
        return focus(rows[rows.length - 1]);
      case 'ArrowRight':
        e.preventDefault();
        if (row.hasChildren && !row.expanded) this.toggleFolder(row.id!);
        else if (row.hasChildren) focus(rows[i + 1]);
        return;
      case 'ArrowLeft':
        e.preventDefault();
        if (row.hasChildren && row.expanded) this.toggleFolder(row.id!);
        else {
          for (let j = i - 1; j >= 0; j--) {
            if (rows[j].depth < row.depth) return focus(rows[j]);
          }
        }
        return;
      case 'Enter':
      case ' ':
        e.preventDefault();
        this.navigate(row.id);
        return;
    }
  }

  // ---- selection and keyboard ----
  protected onBlankClick(e: MouseEvent): void {
    if (e.target === e.currentTarget && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      this.selection.set([]);
      this.anchor = null;
    }
  }
  protected onListPointerDown(e: PointerEvent): void {
    this.lastPointer = e.pointerType || 'mouse';
  }
  protected onItemClick(e: MouseEvent, it: TngFileItem): void {
    if (this.suppressClick) {
      e.stopPropagation();
      return;
    }
    this.focusList();
    this.activeId.set(it.id);
    const mods = { ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey };
    if (this.lastPointer === 'touch' && !mods.ctrl && !mods.shift) {
      if (!this.selectedIds().length) this.open(it);
      else this.toggleSelect(it.id);
      return;
    }
    const r = nextSelection(this.order(), this.selectedIds(), this.anchor, it.id, mods);
    this.selection.set(r.selection);
    this.anchor = r.anchor;
  }
  private toggleSelect(id: string): void {
    const r = nextSelection(this.order(), this.selectedIds(), this.anchor, id, { ctrl: true });
    this.selection.set(r.selection);
    this.anchor = r.anchor;
    this.activeId.set(id);
  }
  protected onItemDblClick(e: MouseEvent, it: TngFileItem): void {
    if (this.renamingId() || this.suppressClick || this.lastPointer === 'touch') return;
    e.preventDefault();
    this.open(it);
  }
  /** Opens a folder, or a file (the `fileOpen` output and the preview). */
  open(it: TngFileItem): void {
    if (it.type === 'folder') {
      this.navigate(it.id);
      return;
    }
    this.fileOpen.emit(it);
    if (!this.previewOnOpen()) return;
    if (this.openUnpreviewable() === 'download' && !this.canPreview(it)) {
      this.downloadItems([it]);
      return;
    }
    this.preview.set(it);
  }
  /** Whether a preview panel has something to draw for the item. */
  private canPreview(it: TngFileItem): boolean {
    if (this.richPreview()) return this.richCanShow(it) && (!!this.previewSource() || !!safeFileUrl(it.url));
    return !!safeFileUrl(it.url) && (fileKind(it) === 'image' || isTextual(it));
  }
  protected closePreview(): void {
    this.preview.set(null);
    afterNextRender(() => this.focusList(), { injector: this.injector });
  }
  protected downloadPreview(): void {
    const p = this.preview();
    if (p) this.downloadItems([p]);
  }
  private gridColumns(): number {
    const list = this.listRef()?.nativeElement;
    if (!list || this.viewMode() !== 'grid') return 1;
    const els = Array.from(list.querySelectorAll<HTMLElement>('[data-id]'));
    if (!els.length) return 1;
    const top = els[0].offsetTop;
    const n = els.findIndex((el) => el.offsetTop !== top);
    return n === -1 ? els.length : Math.max(1, n);
  }
  protected onListKey(e: KeyboardEvent): void {
    if (e.target !== e.currentTarget) return;
    const order = this.order();
    const ctrl = e.ctrlKey || e.metaKey;
    const cur = this.activeId();
    const idx = cur !== null ? order.indexOf(cur) : -1;
    if (e.altKey && e.key === 'ArrowUp') {
      e.preventDefault();
      this.goUp();
      return;
    }
    const go = (to: number) => {
      if (!order.length) return;
      const id = order[Math.max(0, Math.min(order.length - 1, to))];
      e.preventDefault();
      this.activeId.set(id);
      if (e.shiftKey) {
        const from = this.anchor ?? cur ?? id;
        const r = nextSelection(order, this.selectedIds(), from, id, { shift: true, ctrl });
        this.selection.set(r.selection);
        this.anchor = from;
      } else if (!ctrl) {
        this.selection.set([id]);
        this.anchor = id;
      }
    };
    const grid = this.viewMode() === 'grid';
    switch (e.key) {
      case 'ArrowDown':
        return go(idx < 0 ? 0 : idx + (grid ? this.gridColumns() : 1));
      case 'ArrowUp':
        return go(idx < 0 ? 0 : idx - (grid ? this.gridColumns() : 1));
      case 'ArrowRight':
        if (grid) go(idx < 0 ? 0 : idx + 1);
        return;
      case 'ArrowLeft':
        if (grid) go(idx < 0 ? 0 : idx - 1);
        return;
      case 'Home':
        return go(0);
      case 'End':
        return go(order.length - 1);
      case ' ':
        e.preventDefault();
        if (cur !== null) this.toggleSelect(cur);
        return;
      case 'Enter': {
        e.preventDefault();
        const it = cur !== null ? this.byId().get(cur) : undefined;
        if (it) this.open(it);
        return;
      }
      case 'F2':
        e.preventDefault();
        this.startRename();
        return;
      case 'Delete':
        e.preventDefault();
        void this.requestDelete();
        return;
      case 'Backspace':
        e.preventDefault();
        this.goUp();
        return;
      case 'Escape':
        if (this.clipboard().length) this.clipboard.set([]);
        else this.selection.set([]);
        return;
      case 'ContextMenu':
        e.preventDefault();
        return this.contextFromKeyboard();
      case 'F10':
        if (e.shiftKey) {
          e.preventDefault();
          this.contextFromKeyboard();
        }
        return;
      case 'a':
      case 'A':
        if (ctrl) {
          e.preventDefault();
          this.selection.set([...order]);
          this.anchor = order[0] ?? null;
        }
        return;
      case 'x':
      case 'X':
        if (ctrl) {
          e.preventDefault();
          this.cut();
        }
        return;
      case 'v':
      case 'V':
        if (ctrl) {
          e.preventDefault();
          this.paste(this.cwd());
        }
        return;
    }
  }

  // ---- context menu ----
  protected onContext(e: MouseEvent, it: TngFileItem | null): void {
    e.preventDefault();
    e.stopPropagation();
    // Touch uses its own long press (see onItemPointerDown); ignore the browser's duplicate.
    if ((e as PointerEvent).pointerType === 'touch' || this.lastPointer === 'touch') return;
    this.showContext(it, e.clientX, e.clientY);
  }
  private showContext(it: TngFileItem | null, x: number, y: number): void {
    if (it) {
      if (!this.isSelected(it.id)) {
        this.selection.set([it.id]);
        this.anchor = it.id;
      }
      this.activeId.set(it.id);
      this.ctxKind.set('item');
    } else {
      this.ctxKind.set('blank');
    }
    this.cdr.detectChanges();
    this.ctxRef().showAt(x, y);
  }
  private contextFromKeyboard(): void {
    const a = this.activeId();
    const el = a !== null ? this.itemEl(a) : null;
    const r = (el ?? this.listRef()?.nativeElement)?.getBoundingClientRect();
    if (!r) return;
    const it = a !== null ? this.byId().get(a) : undefined;
    this.showContext(it ?? null, r.left + 24, r.top + Math.min(r.height, 40));
  }

  // ---- create, rename ----
  /** Creates a folder in the open folder and starts renaming it. */
  newFolder(): void {
    if (this.readonly() || this.flat()) return;
    const parentId = this.cwd();
    const name = uniqueName(this.list(), parentId, this.L().newFolderName);
    const folder: TngFileItem = { id: newId(), name, type: 'folder', parentId, modified: new Date() };
    this.query.set('');
    this.items.set([...this.list(), folder]);
    this.createFolder.emit(folder);
    this.selection.set([folder.id]);
    this.anchor = folder.id;
    this.activeId.set(folder.id);
    this.announce(this.fmt(this.L().announceCreated, { name }));
    this.startRename(folder.id);
  }
  /** Starts inline rename of an item (default: the single selected item). */
  startRename(id?: string): void {
    if (this.readonly() || !this.allowRename()) return;
    const target = id ?? (this.selectedIds().length === 1 ? this.selectedIds()[0] : this.activeId());
    const it = target ? this.byId().get(target) : undefined;
    if (!it || !this.mayDo(this.canRename(), it)) return;
    this.renamingId.set(it.id);
    this.renameText.set(it.name);
    this.renameError.set('');
    this.cdr.detectChanges();
    afterNextRender(
      () => {
        const input = this.host.nativeElement.querySelector<HTMLInputElement>('.tng-fm__rename');
        if (!input) return;
        input.focus();
        const dot = it.type === 'file' ? it.name.lastIndexOf('.') : -1;
        input.setSelectionRange(0, dot > 0 ? dot : it.name.length);
      },
      { injector: this.injector },
    );
  }
  protected onRenameKey(e: KeyboardEvent): void {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      if (this.commitRename()) this.focusList();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      this.cancelRename();
      this.focusList();
    }
  }
  protected onRenameBlur(): void {
    if (this.renamingId() === null) return;
    if (!this.commitRename()) this.cancelRename();
  }
  private cancelRename(): void {
    this.renamingId.set(null);
    this.renameError.set('');
  }
  private commitRename(): boolean {
    const id = this.renamingId();
    const it = id ? this.byId().get(id) : undefined;
    if (!it) {
      this.cancelRename();
      return true;
    }
    const name = this.renameText().trim();
    if (name === it.name) {
      this.cancelRename();
      return true;
    }
    const L = this.L();
    const problem = validateName(this.list(), it.id, this.parentOf(it), name);
    if (problem) {
      this.renameError.set(problem === 'empty' ? L.nameEmpty : problem === 'invalid' ? L.nameInvalid : L.nameConflict);
      return false;
    }
    const updated: TngFileItem = { ...it, name };
    this.cancelRename();
    this.items.set(this.list().map((x) => (x.id === it.id ? updated : x)));
    this.rename.emit({ item: updated, oldName: it.name, newName: name });
    this.announce(this.fmt(L.announceRenamed, { old: it.name, name }));
    return true;
  }

  // ---- delete ----
  /** Deletes the selected items after a confirmation. */
  async requestDelete(): Promise<void> {
    if (this.readonly() || !this.allowDelete()) return;
    const sel = this.selectedItems();
    if (!sel.length || !sel.every((i) => this.mayDo(this.canDelete(), i))) return;
    const L = this.L();
    if (this.confirmDelete()) {
      const hasContent = (i: TngFileItem) => i.type === 'folder' && this.list().some((c) => c.parentId === i.id);
      const message =
        sel.length > 1
          ? this.fmt(L.deleteMany, { count: sel.length })
          : this.fmt(hasContent(sel[0]) ? L.deleteFolder : L.deleteOne, { name: sel[0].name });
      const ok = await this.confirmService.ask({
        header: L.deleteTitle,
        message,
        acceptLabel: L.deleteConfirm,
        rejectLabel: L.cancel,
        acceptVariant: 'danger',
      });
      if (!ok) {
        this.focusList();
        return;
      }
    }
    const guard = this.beforeRemove();
    if (guard) {
      let allowed = false;
      try {
        allowed = !!(await guard(sel));
      } catch {
        allowed = false;
      }
      if (!allowed) {
        this.focusList();
        return;
      }
    }
    this.removeNow(sel);
  }
  private removeNow(sel: TngFileItem[]): void {
    const before = this.list();
    const next = removeItems(before, sel.map((s) => s.id));
    const keep = new Set(next.map((n) => n.id));
    before
      .filter((b) => !keep.has(b.id))
      .forEach((g) => {
        const u = this.objectUrlMap.get(g.id);
        if (u) {
          URL.revokeObjectURL?.(u);
          this.objectUrlMap.delete(g.id);
        }
      });
    const order = this.order();
    const firstGone = Math.min(...sel.map((s) => order.indexOf(s.id)).filter((i) => i >= 0));
    this.items.set(next);
    this.selection.set([]);
    this.anchor = null;
    this.clipboard.update((c) => c.filter((id) => keep.has(id)));
    if (this.preview() && !keep.has(this.preview()!.id)) this.preview.set(null);
    const left = this.order();
    this.activeId.set(left.length ? left[Math.min(isFinite(firstGone) ? firstGone : 0, left.length - 1)] : null);
    this.remove.emit(sel);
    this.announce(this.fmt(this.L().announceDeleted, { count: sel.length }));
    this.focusList();
  }

  // ---- download ----
  protected downloadSelected(): void {
    this.downloadItems(this.selectedFiles());
  }
  /** Emits `download` for the files and, with `autoDownload`, saves those that have a `url`. */
  downloadItems(files: TngFileItem[]): void {
    const list = files.filter((f) => f.type === 'file');
    if (!list.length || !this.allowDownload()) return;
    this.download.emit(list);
    if (!this.autoDownload() || !this.browser) return;
    for (const f of list) {
      const url = safeFileUrl(f.url);
      if (!url) continue;
      const a = this.doc.createElement('a');
      a.href = url;
      a.download = f.name;
      a.rel = 'noopener';
      a.style.display = 'none';
      this.doc.body.appendChild(a);
      a.click();
      a.remove();
    }
  }

  // ---- move: cut and paste, dialog, drag ----
  protected cut(): void {
    if (this.readonly() || this.flat() || !this.selectedIds().length) return;
    this.clipboard.set([...this.selectedIds()]);
    this.announce(this.fmt(this.L().announceCut, { count: this.selectedIds().length }));
  }
  protected paste(targetId: string | null): void {
    if (this.readonly() || this.flat() || !this.clipboard().length) return;
    if (this.doMove(this.clipboard(), targetId)) this.clipboard.set([]);
  }
  protected openMoveDialog(): void {
    if (this.readonly() || this.flat() || !this.selectedIds().length) return;
    this.moveIds = [...this.selectedIds()];
    this.moveTarget.set(undefined);
    this.moveDialog.set(true);
  }
  protected closeMoveDialog(): void {
    this.moveDialog.set(false);
    afterNextRender(() => this.focusList(), { injector: this.injector });
  }
  protected confirmMove(): void {
    const t = this.moveTarget();
    if (t === undefined) return;
    if (this.doMove(this.moveIds, t)) this.closeMoveDialog();
  }
  /** Moves items into a folder after validating it. Returns false and tells the user when it is not allowed. */
  private doMove(ids: readonly string[], targetId: string | null): boolean {
    if (this.readonly()) return false;
    const chk = canMove(this.list(), ids, targetId);
    if (!chk.ok) {
      this.notify(this.moveText(chk.reason));
      return false;
    }
    const next = moveItems(this.list(), chk.movable, targetId);
    const moved = next.filter((i) => chk.movable.includes(i.id));
    this.items.set(next);
    this.selection.set([]);
    this.move.emit({ items: moved, targetId });
    this.announce(this.fmt(this.L().announceMoved, { count: moved.length, folder: this.folderName(targetId) }));
    return true;
  }

  protected onItemPointerDown(e: PointerEvent, it: TngFileItem): void {
    this.lastPointer = e.pointerType || 'mouse';
    if (!this.browser || this.flat() || this.renamingId() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if ((e.target as HTMLElement).closest('input')) return;
    this.stopDrag?.();
    const touch = e.pointerType === 'touch';
    const st = { id: it.id, x: e.clientX, y: e.clientY, pid: e.pointerId, started: false, ready: !touch, held: false };
    let timer: ReturnType<typeof setTimeout> | null = null;
    const prevent = (ev: Event) => {
      if (ev.cancelable) ev.preventDefault();
    };
    if (touch) {
      timer = setTimeout(() => {
        st.ready = true;
        st.held = true;
        this.doc.addEventListener('touchmove', prevent, { passive: false });
        (navigator as Navigator & { vibrate?: (n: number) => boolean }).vibrate?.(12);
      }, 450);
    }
    const cleanup = () => {
      if (timer) clearTimeout(timer);
      this.doc.removeEventListener('pointermove', onMove);
      this.doc.removeEventListener('pointerup', onUp);
      this.doc.removeEventListener('pointercancel', onCancel);
      this.doc.removeEventListener('keydown', onKey);
      this.doc.removeEventListener('touchmove', prevent);
      this.stopDrag = null;
    };
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== st.pid) return;
      if (!st.started) {
        if (Math.hypot(ev.clientX - st.x, ev.clientY - st.y) < 6) return;
        if (!st.ready || this.readonly()) {
          cleanup();
          return;
        }
        st.started = true;
        this.beginDrag(st.id, ev);
      }
      this.updateDrag(ev);
    };
    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId !== st.pid) return;
      const d = this.dragging();
      cleanup();
      if (st.started) {
        this.suppressClickOnce();
        this.dragging.set(null);
        if (d && d.over !== undefined) this.doMove(d.ids, d.over === ROOT_KEY ? null : d.over);
      } else if (st.held) {
        this.suppressClickOnce();
        this.showContext(this.byId().get(st.id) ?? null, ev.clientX, ev.clientY);
      }
    };
    const onCancel = () => {
      cleanup();
      this.dragging.set(null);
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        cleanup();
        this.dragging.set(null);
        this.suppressClickOnce();
      }
    };
    this.doc.addEventListener('pointermove', onMove);
    this.doc.addEventListener('pointerup', onUp);
    this.doc.addEventListener('pointercancel', onCancel);
    this.doc.addEventListener('keydown', onKey);
    this.stopDrag = cleanup;
  }
  private suppressClickOnce(): void {
    this.suppressClick = true;
    setTimeout(() => (this.suppressClick = false), 0);
  }
  private beginDrag(id: string, ev: PointerEvent): void {
    let ids = this.selectedIds();
    if (!ids.includes(id)) {
      ids = [id];
      this.selection.set(ids);
      this.anchor = id;
    }
    this.activeId.set(id);
    this.dragging.set({ ids: [...ids], x: ev.clientX, y: ev.clientY, over: undefined, valid: false });
  }
  private updateDrag(ev: PointerEvent): void {
    const d = this.dragging();
    if (!d) return;
    const hit = this.doc.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('[data-fm-drop]') ?? null;
    const key = hit?.dataset['fmDrop'];
    const valid = key !== undefined && canMove(this.list(), d.ids, key === ROOT_KEY ? null : key).ok;
    this.dragging.set({ ...d, x: ev.clientX, y: ev.clientY, over: key, valid });
    const list = this.listRef()?.nativeElement;
    if (list) {
      const r = list.getBoundingClientRect();
      if (ev.clientY < r.top + 28) list.scrollTop -= 14;
      else if (ev.clientY > r.bottom - 28) list.scrollTop += 14;
    }
  }

  // ---- upload and file drop ----
  private setMarks(ids: readonly string[], status: 'uploading' | 'error' | null): void {
    this.marks.update((m) => {
      const n = new Map(m);
      for (const id of ids) status ? n.set(id, status) : n.delete(id);
      return n;
    });
    if (status !== 'uploading') {
      this.progressMap.update((m) => {
        const n = new Map(m);
        for (const id of ids) n.delete(id);
        return n;
      });
    }
  }
  private runHandler(event: TngFileUploadEvent): void {
    const handler = this.uploadHandler();
    if (!handler) return;
    const ids = event.items.map((i) => i.id);
    event.progress = (id, percent) => {
      if (!ids.includes(id) || !Number.isFinite(percent)) return;
      this.progressMap.update((m) => new Map(m).set(id, Math.max(0, Math.min(100, percent))));
    };
    this.setMarks(ids, 'uploading');
    Promise.resolve()
      .then(() => handler(event))
      .then((result) => this.finishUpload(event, result))
      .catch((error) => {
        this.setMarks(ids, 'error');
        this.uploadFailed.emit({ event, error });
      });
  }
  private finishUpload(event: TngFileUploadEvent, result: unknown): void {
    const ids = event.items.map((i) => i.id);
    const results = new Map<string, TngFileUploadResult>();
    if (Array.isArray(result)) {
      for (const r of result as TngFileUploadResult[]) if (r && typeof r === 'object' && typeof r.id === 'string') results.set(r.id, r);
    }
    const failed = ids.filter((id) => results.get(id)?.ok === false);
    const okIds = ids.filter((id) => !failed.includes(id));
    this.setMarks(okIds, null);
    this.setMarks(failed, 'error');
    okIds.forEach((id) => this.failedFiles.delete(id));
    // A row the server answered for replaces the temporary one. Only this write touches `items`, and only when the handler asked for it.
    const replace = new Map<string, TngFileItem>();
    for (const id of okIds) {
      const item = results.get(id)?.item;
      if (item && typeof item.id === 'string') replace.set(id, item);
    }
    if (replace.size) {
      this.items.set(this.list().map((x) => replace.get(x.id) ?? x));
      const moved = (id: string) => replace.get(id)?.id ?? id;
      this.selection.update((sel) => sel.map(moved));
      const active = this.activeId();
      if (active) this.activeId.set(moved(active));
      replace.forEach((item, oldId) => {
        const u = this.objectUrlMap.get(oldId);
        if (u && item.url !== u) {
          URL.revokeObjectURL?.(u);
          this.objectUrlMap.delete(oldId);
        }
      });
    }
    if (failed.length) {
      const failedItems = event.items.filter((i) => failed.includes(i.id));
      const errors = failed.map((id) => results.get(id)?.error);
      const files = failedItems.map((i) => event.files[event.items.indexOf(i)]).filter((f): f is File => !!f);
      this.uploadFailed.emit({ event: { ...event, files, items: failedItems }, error: errors.length === 1 ? errors[0] : errors });
    }
  }
  protected canRetry(it: TngFileItem): boolean {
    return !!this.uploadHandler() && this.failedFiles.has(it.id) && !this.uploadBlocked();
  }
  /** Runs `uploadHandler` again for a failed row. */
  retryUpload(it: TngFileItem): void {
    const file = this.failedFiles.get(it.id);
    const row = this.byId().get(it.id);
    if (!file || !row || this.statusOf(row) !== 'error') return;
    this.runHandler({ files: [file], folderId: row.parentId, items: [row] });
  }
  /** Removes a failed upload row without a confirmation and without a server call; emits `uploadDismissed`. */
  dismissFailed(it: TngFileItem): void {
    const row = this.byId().get(it.id);
    if (!row || this.statusOf(row) !== 'error') return;
    this.items.set(this.list().filter((x) => x.id !== row.id));
    this.setMarks([row.id], null);
    this.failedFiles.delete(row.id);
    this.selection.update((s) => s.filter((id) => id !== row.id));
    const u = this.objectUrlMap.get(row.id);
    if (u) {
      URL.revokeObjectURL?.(u);
      this.objectUrlMap.delete(row.id);
    }
    this.uploadDismissed.emit(row);
  }
  protected onFileInput(e: Event): void {
    const input = e.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (files.length) this.addFiles(files, this.cwd());
  }
  private hasFiles(e: DragEvent): boolean {
    return Array.from(e.dataTransfer?.types ?? []).includes('Files');
  }
  /** The folder a dropped file goes to: a folder tile, tree row or crumb under the pointer, else the open folder. */
  private dropFolder(e: DragEvent): { folderId: string | null; specific: boolean } {
    const el = (e.target as HTMLElement | null)?.closest?.<HTMLElement>('[data-fm-drop]');
    const key = el?.dataset['fmDrop'];
    if (!el || key === undefined || el.hasAttribute('data-fm-list')) return { folderId: this.cwd(), specific: false };
    return { folderId: key === ROOT_KEY ? null : key, specific: true };
  }
  protected onFileDrag(e: DragEvent): void {
    if (!this.hasFiles(e)) return;
    e.preventDefault();
    if (this.uploadBlocked()) {
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'none';
      return;
    }
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    this.fileDrop.set(true);
    const t = this.dropFolder(e);
    this.fileDropOver.set(t.specific ? ((e.target as HTMLElement).closest<HTMLElement>('[data-fm-drop]')?.dataset['fmDrop']) : undefined);
  }
  protected onFileDragLeave(e: DragEvent): void {
    const next = e.relatedTarget as Node | null;
    if (!next || !(e.currentTarget as HTMLElement).contains(next)) {
      this.fileDrop.set(false);
      this.fileDropOver.set(undefined);
    }
  }
  protected onFileDrop(e: DragEvent): void {
    if (!this.hasFiles(e)) return;
    e.preventDefault();
    const t = this.flat() ? { folderId: null, specific: false } : this.dropFolder(e);
    this.fileDrop.set(false);
    this.fileDropOver.set(undefined);
    if (this.uploadBlocked()) return;
    const files = Array.from(e.dataTransfer?.files ?? []);
    if (files.length) this.addFiles(files, t.folderId);
  }
  protected toggleItem(it: TngFileItem): void {
    if (this.readonly() || it.toggle === undefined) return;
    const value = !it.toggle;
    this.items.set(this.list().map((x) => (x.id === it.id ? { ...x, toggle: value } : x)));
    this.itemToggle.emit({ item: { ...it, toggle: value }, value });
  }
  protected onPaste(e: ClipboardEvent): void {
    if (!this.pasteUpload() || this.uploadBlocked()) return;
    if ((e.target as HTMLElement | null)?.closest?.('input,textarea')) return;
    const files = Array.from(e.clipboardData?.files ?? []);
    if (!files.length) return;
    e.preventDefault();
    this.addFiles(files, this.cwd());
  }
  /** Adds files to a folder: new items (unique names) in `items`, then the `upload` output. */
  addFiles(files: File[], folderId: string | null): void {
    if (this.uploadBlocked() || !files.length) return;
    let working = this.list();
    const created: TngFileItem[] = [];
    for (const f of files) {
      const name = uniqueName(working, folderId, f.name?.trim() || 'Untitled');
      const url = this.objectUrls() && this.browser && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(f) : undefined;
      const item: TngFileItem = {
        id: newId(),
        name,
        type: 'file',
        parentId: folderId,
        size: f.size,
        modified: f.lastModified ? new Date(f.lastModified) : new Date(),
        mime: f.type || undefined,
        url,
      };
      if (url) this.objectUrlMap.set(item.id, url);
      this.failedFiles.set(item.id, f);
      working = [...working, item];
      created.push(item);
    }
    this.items.set(working);
    const event: TngFileUploadEvent = { files, folderId, items: created };
    this.upload.emit(event);
    this.runHandler(event);
    if (folderId === this.cwd()) {
      this.selection.set(created.map((c) => c.id));
      this.anchor = created[0].id;
    }
    this.announce(this.fmt(this.L().announceUploaded, { count: files.length }));
  }
}
