import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { TngI18n, tngText, tngUid } from 'tesserang';
import { tngCleanPastedHtml, tngHtmlToText, tngSafeHtmlUrl, tngSanitizeHtml, tngTextToHtml, TngSanitizeOptions } from './rte-sanitize';
import {
  tngAlignAt,
  tngApplyLink,
  tngApplyStyle,
  tngBackspaceAtStart,
  tngBlockAt,
  tngClearFormatting,
  tngEnsureBlocks,
  tngEnter,
  tngIndent,
  tngInQuote,
  tngInsertHtml,
  tngInsertImage,
  tngInsertRule,
  tngInsertTable,
  tngInsertText,
  tngInTable,
  tngIsEmptyContent,
  tngLeafBlock,
  tngLinkContext,
  tngListActive,
  tngMarkActive,
  tngMarkdownBacktick,
  tngMarkdownFence,
  tngMarkdownSpace,
  tngOutdent,
  tngPlaceCaret,
  tngRemoveLink,
  tngRestoreSelection,
  tngSelectionRange,
  tngSetAlign,
  tngSetBlock,
  tngSetSelection,
  tngSnapshotSelection,
  tngStyleAt,
  tngSurfaceText,
  tngTableAddColumn,
  tngTableAddRow,
  tngTableDelete,
  tngTableDeleteColumn,
  tngTableDeleteRow,
  tngTableTab,
  tngToggleList,
  tngToggleMark,
  tngToggleQuote,
  tngToggleTask,
  TngMark,
  TngSelectionSnapshot,
} from './rte-dom';

import {
  TngRteImageAlign,
  tngImageAlign,
  tngImageWidth,
  tngMoveImage,
  tngRangeImage,
  tngRemoveImage,
  tngSetImageAlign,
  tngSetImageAlt,
  tngSetImageWidth,
  TNG_RTE_IMAGE_MIN_WIDTH,
} from './rte-image';

export * from './rte-sanitize';
export * from './rte-image';

/** Position of the image selection frame inside the editor body, in px. */
interface ImageFrame {
  top: number;
  left: number;
  width: number;
  height: number;
  /** Top of the tools bar: below the picture, or above it when there is no room underneath. */
  barTop: number;
}

/** A toolbar entry: a command id, or `'|'` for a divider between groups. */
export type TngRteItem =
  | 'undo'
  | 'redo'
  | 'format'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'subscript'
  | 'superscript'
  | 'color'
  | 'highlight'
  | 'size'
  | 'align'
  | 'bulletList'
  | 'numberedList'
  | 'taskList'
  | 'outdent'
  | 'indent'
  | 'quote'
  | 'code'
  | 'codeBlock'
  | 'link'
  | 'image'
  | 'table'
  | 'rule'
  | 'clear'
  | '|';

type TngRteCommand = Exclude<TngRteItem, '|'>;

/** The toolbar a new editor shows. */
export const TNG_RTE_DEFAULT_TOOLBAR: readonly TngRteItem[] = [
  'undo', 'redo', '|',
  'format', '|',
  'bold', 'italic', 'underline', 'strike', 'subscript', 'superscript', '|',
  'color', 'highlight', 'size', '|',
  'align', '|',
  'bulletList', 'numberedList', 'taskList', 'outdent', 'indent', '|',
  'quote', 'code', 'codeBlock', '|',
  'link', 'image', 'table', 'rule', '|',
  'clear',
];

/** A colour offered by the colour menus. */
export interface TngRteColor {
  /** Spoken and tooltip name. */
  label: string;
  /** CSS colour: hex, rgb() or hsl(). */
  value: string;
}

/** Every visible or spoken text of the editor; pass a partial object to translate it. */
export interface TngRteLabels {
  toolbar: string;
  group: string;
  editor: string;
  undo: string;
  redo: string;
  format: string;
  paragraph: string;
  heading1: string;
  heading2: string;
  heading3: string;
  heading4: string;
  bold: string;
  italic: string;
  underline: string;
  strike: string;
  subscript: string;
  superscript: string;
  color: string;
  highlight: string;
  size: string;
  defaultSize: string;
  noColor: string;
  customColor: string;
  align: string;
  alignLeft: string;
  alignCenter: string;
  alignRight: string;
  alignJustify: string;
  bulletList: string;
  numberedList: string;
  taskList: string;
  outdent: string;
  indent: string;
  quote: string;
  code: string;
  codeBlock: string;
  link: string;
  image: string;
  table: string;
  rule: string;
  clear: string;
  more: string;
  visual: string;
  source: string;
  sourceLabel: string;
  views: string;
  words: string;
  characters: string;
  limitReached: string;
  linkTitle: string;
  linkUrl: string;
  linkText: string;
  linkNewTab: string;
  linkInvalid: string;
  removeLink: string;
  imageTitle: string;
  imageUrl: string;
  imageAlt: string;
  imageUpload: string;
  imageInvalid: string;
  uploading: string;
  imageFailed: string;
  imageNotConfigured: string;
  imageTooLarge: string;
  imageTools: string;
  imageResize: string;
  imageWidth: string;
  imageAlign: string;
  imageAlignLeft: string;
  imageAlignCenter: string;
  imageAlignRight: string;
  imageMoveUp: string;
  imageMoveDown: string;
  imageRemove: string;
  imageSelected: string;
  imageRemoved: string;
  insert: string;
  apply: string;
  cancel: string;
  insertTable: string;
  rowAbove: string;
  rowBelow: string;
  columnLeft: string;
  columnRight: string;
  deleteRow: string;
  deleteColumn: string;
  deleteTable: string;
}

/** English texts of the editor. */
export const TNG_RTE_DEFAULT_LABELS: TngRteLabels = {
  toolbar: 'Formatting',
  group: 'Tools group',
  editor: 'Rich text editor',
  undo: 'Undo',
  redo: 'Redo',
  format: 'Text style',
  paragraph: 'Paragraph',
  heading1: 'Heading 1',
  heading2: 'Heading 2',
  heading3: 'Heading 3',
  heading4: 'Heading 4',
  bold: 'Bold',
  italic: 'Italic',
  underline: 'Underline',
  strike: 'Strikethrough',
  subscript: 'Subscript',
  superscript: 'Superscript',
  color: 'Text colour',
  highlight: 'Highlight colour',
  size: 'Font size',
  defaultSize: 'Default size',
  noColor: 'No colour',
  customColor: 'Custom colour',
  align: 'Alignment',
  alignLeft: 'Align left',
  alignCenter: 'Align centre',
  alignRight: 'Align right',
  alignJustify: 'Justify',
  bulletList: 'Bulleted list',
  numberedList: 'Numbered list',
  taskList: 'Task list',
  outdent: 'Decrease indent',
  indent: 'Increase indent',
  quote: 'Block quote',
  code: 'Inline code',
  codeBlock: 'Code block',
  link: 'Link',
  image: 'Image',
  table: 'Table',
  rule: 'Horizontal rule',
  clear: 'Clear formatting',
  more: 'More tools',
  visual: 'Visual',
  source: 'HTML',
  sourceLabel: 'HTML source',
  views: 'Editor view',
  words: 'words',
  characters: 'characters',
  limitReached: 'Character limit reached',
  linkTitle: 'Insert link',
  linkUrl: 'Address (URL)',
  linkText: 'Text to display',
  linkNewTab: 'Open in a new tab',
  linkInvalid: 'Enter a valid address, for example https://example.com, mailto:name@example.com or tel:+1555',
  removeLink: 'Remove link',
  imageTitle: 'Insert image',
  imageUrl: 'Image address (URL)',
  imageAlt: 'Alternative text',
  imageUpload: 'Upload from your device',
  imageInvalid: 'Enter a valid image address that starts with http:// or https://',
  uploading: 'Uploading image',
  imageFailed: 'The image could not be added',
  imageNotConfigured: 'Image upload is not set up for this editor',
  imageTooLarge: 'The image is too large',
  imageTools: 'Image tools',
  imageResize: 'Image width in pixels',
  imageWidth: 'Width (px)',
  imageAlign: 'Image alignment',
  imageAlignLeft: 'Align left',
  imageAlignCenter: 'Align centre',
  imageAlignRight: 'Align right',
  imageMoveUp: 'Move picture above the paragraph',
  imageMoveDown: 'Move picture below the paragraph',
  imageRemove: 'Remove picture',
  imageSelected: 'Image selected',
  imageRemoved: 'Image removed',
  insert: 'Insert',
  apply: 'Apply',
  cancel: 'Cancel',
  insertTable: 'Insert {rows} × {cols} table',
  rowAbove: 'Insert row above',
  rowBelow: 'Insert row below',
  columnLeft: 'Insert column left',
  columnRight: 'Insert column right',
  deleteRow: 'Delete row',
  deleteColumn: 'Delete column',
  deleteTable: 'Delete table',
};

/** Default text colours (fixed values: the saved HTML must not depend on a theme). */
export const TNG_RTE_COLORS: readonly TngRteColor[] = [
  { label: 'Black', value: '#111827' },
  { label: 'Gray', value: '#6b7280' },
  { label: 'Red', value: '#dc2626' },
  { label: 'Orange', value: '#ea580c' },
  { label: 'Amber', value: '#d97706' },
  { label: 'Green', value: '#16a34a' },
  { label: 'Teal', value: '#0d9488' },
  { label: 'Blue', value: '#2563eb' },
  { label: 'Indigo', value: '#4f46e5' },
  { label: 'Purple', value: '#9333ea' },
  { label: 'Pink', value: '#db2777' },
  { label: 'White', value: '#ffffff' },
];

/** Default highlight colours. */
export const TNG_RTE_HIGHLIGHTS: readonly TngRteColor[] = [
  { label: 'Yellow', value: '#fef08a' },
  { label: 'Green', value: '#bbf7d0' },
  { label: 'Cyan', value: '#a5f3fc' },
  { label: 'Blue', value: '#bfdbfe' },
  { label: 'Purple', value: '#e9d5ff' },
  { label: 'Pink', value: '#fbcfe8' },
  { label: 'Orange', value: '#fed7aa' },
  { label: 'Gray', value: '#e5e7eb' },
];

/** What an image handler may return instead of a bare URL: the URL plus a width and alternative text to insert with. */
export interface TngRteImageResult {
  /** Address of the stored image. */
  url: string;
  /** Width in px to insert the image with (the height follows the ratio). */
  width?: number;
  /** Alternative text; defaults to the file name. */
  alt?: string;
}

/** A function that stores an image file and returns its URL, or `{ url, width?, alt? }` (or a promise of either). */
export type TngRteImageHandler = (file: File) => string | TngRteImageResult | Promise<string | TngRteImageResult>;

interface ItemDef {
  kind: 'button' | 'menu';
  label: keyof TngRteLabels;
  /** Text glyph shown instead of an icon. */
  glyph?: string;
  glyphClass?: string;
  /** SVG path of a 24 x 24 stroke icon. */
  icon?: string;
  /** Keyboard shortcut shown in the tooltip. */
  keys?: string;
  /** Estimated width in px, used to decide what moves into the More menu. */
  width: number;
}

const ITEMS: Record<TngRteCommand, ItemDef> = {
  undo: { kind: 'button', label: 'undo', keys: 'Ctrl+Z', width: 34, icon: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3' },
  redo: { kind: 'button', label: 'redo', keys: 'Ctrl+Y', width: 34, icon: 'm15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3' },
  format: { kind: 'menu', label: 'format', width: 128 },
  bold: { kind: 'button', label: 'bold', keys: 'Ctrl+B', width: 34, glyph: 'B', glyphClass: 'is-bold' },
  italic: { kind: 'button', label: 'italic', keys: 'Ctrl+I', width: 34, glyph: 'I', glyphClass: 'is-italic' },
  underline: { kind: 'button', label: 'underline', keys: 'Ctrl+U', width: 34, glyph: 'U', glyphClass: 'is-underline' },
  strike: { kind: 'button', label: 'strike', keys: 'Ctrl+Shift+X', width: 34, glyph: 'S', glyphClass: 'is-strike' },
  subscript: { kind: 'button', label: 'subscript', width: 34, glyph: 'x₂' },
  superscript: { kind: 'button', label: 'superscript', width: 34, glyph: 'x²' },
  color: { kind: 'menu', label: 'color', width: 48, glyph: 'A', glyphClass: 'is-bold' },
  highlight: { kind: 'menu', label: 'highlight', width: 48, icon: 'm4 20 4-1 11-11-3-3L5 16zM13 7l3 3' },
  size: { kind: 'menu', label: 'size', width: 48, glyph: 'Aa' },
  align: { kind: 'menu', label: 'align', width: 48, icon: 'M4 6h16M4 10h10M4 14h16M4 18h10' },
  bulletList: { kind: 'button', label: 'bulletList', width: 34, icon: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01' },
  numberedList: { kind: 'button', label: 'numberedList', width: 34, icon: 'M10 6h10M10 12h10M10 18h10M4 5l1.5-1v4M4 14.5c.5-1 2.5-1 2.5.5S4 17 4 18h3' },
  taskList: { kind: 'button', label: 'taskList', width: 34, icon: 'M3.5 6.5 5 8l2.5-3M3.5 17.5 5 19l2.5-3M11 7h9M11 18h9' },
  outdent: { kind: 'button', label: 'outdent', keys: 'Shift+Tab', width: 34, icon: 'M20 6H10M20 12H10M20 18H10M7 8l-4 4 4 4' },
  indent: { kind: 'button', label: 'indent', keys: 'Tab', width: 34, icon: 'M20 6H10M20 12H10M20 18H10M3 8l4 4-4 4' },
  quote: { kind: 'button', label: 'quote', width: 34, icon: 'M7 8c-2 1-3 3-3 6h4v-4H5.5M17 8c-2 1-3 3-3 6h4v-4h-2.5' },
  code: { kind: 'button', label: 'code', width: 34, icon: 'm9 7-5 5 5 5M15 7l5 5-5 5' },
  codeBlock: { kind: 'button', label: 'codeBlock', width: 34, icon: 'M4 4h16v16H4zM9 10l-2 2 2 2M15 10l2 2-2 2' },
  link: { kind: 'button', label: 'link', keys: 'Ctrl+K', width: 34, icon: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1' },
  image: { kind: 'button', label: 'image', width: 34, icon: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9.5h.01' },
  table: { kind: 'menu', label: 'table', width: 48, icon: 'M4 5h16v14H4zM4 10h16M4 15h16M10 5v14M15 5v14' },
  rule: { kind: 'button', label: 'rule', width: 34, icon: 'M4 12h16M8 7l4-3 4 3M8 17l4 3 4-3' },
  clear: { kind: 'button', label: 'clear', width: 34, icon: 'M5 5h14M12 5v6M9 19h6M4 4l16 16' },
};

const HEX = /^#[0-9a-f]{3,8}$/i;

interface MenuEntry {
  key: string;
  label: string;
  checked?: boolean;
  radio?: boolean;
  disabled?: boolean;
  separator?: boolean;
  run?: () => void;
}

interface Active {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  subscript: boolean;
  superscript: boolean;
  code: boolean;
  link: boolean;
  bulletList: boolean;
  numberedList: boolean;
  taskList: boolean;
  quote: boolean;
  codeBlock: boolean;
  block: string;
  align: string;
  inList: boolean;
  inTable: boolean;
  color: string;
  highlight: string;
  size: string;
}

const NO_STATE: Active = {
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  subscript: false,
  superscript: false,
  code: false,
  link: false,
  bulletList: false,
  numberedList: false,
  taskList: false,
  quote: false,
  codeBlock: false,
  block: 'p',
  align: 'left',
  inList: false,
  inTable: false,
  color: '',
  highlight: '',
  size: '',
};

/**
 * A WYSIWYG rich text editor whose value is an HTML string, always passed through the allow-list sanitiser {@link tngSanitizeHtml}.
 *
 * How it edits: the surface is a `contenteditable` element, but formatting does not use `document.execCommand` (deprecated, inconsistent
 * between browsers, impossible to test without a browser). Every command is implemented with `Selection`, `Range` and plain DOM operations,
 * and undo/redo is the editor's own history of sanitised snapshots. The browser still handles typing, caret movement, spell-check, IME
 * composition and clipboard copy/cut; Enter, Backspace at a block start, Tab in lists and tables, paste and drop are handled by the editor.
 * Works with `ngModel`, reactive forms and Signal Forms (`[formField]`).
 *
 * @example
 * ```html
 * <tng-rich-text-editor />
 * ```
 */
@Component({
  selector: 'tng-rich-text-editor',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './rich-text-editor.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngRichTextEditor), multi: true }],
  host: {
    class: 'tng-rte',
    '[class.tng-rte--disabled]': 'isDisabled()',
    '[class.tng-rte--readonly]': 'readonly()',
    '[class.tng-rte--invalid]': 'isInvalid()',
    '[class.tng-rte--fluid]': 'fluid()',
    '[class.tng-rte--empty]': 'empty()',
    '[class.tng-rte--source]': 'view() === "source"',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `
    <ng-template #itemTpl let-it>
      <span class="tng-rte__item">
        <button
          type="button"
          class="tng-rte__btn"
          data-rte-item
          [class.tng-rte__btn--menu]="def(it).kind === 'menu'"
          [class.tng-rte__btn--text]="it === 'format'"
          [class.is-on]="pressed(it) === true"
          [class.is-open]="openMenu() === it"
          [attr.data-id]="it"
          [attr.aria-label]="label(def(it).label)"
          [attr.title]="tip(it)"
          [attr.aria-pressed]="pressed(it)"
          [attr.aria-haspopup]="def(it).kind === 'menu' ? 'menu' : null"
          [attr.aria-expanded]="def(it).kind === 'menu' ? openMenu() === it : null"
          [attr.aria-disabled]="itemDisabled(it) ? 'true' : null"
          [attr.tabindex]="rovingKey() === it ? 0 : -1"
          [disabled]="locked()"
          (focus)="focusKey.set(it)"
          (click)="activate(it, $event)"
          (keydown)="itemKey(it, $event)"
        >
          @if (def(it).glyph) {
            <span class="tng-rte__glyph" [class]="def(it).glyphClass ?? ''" aria-hidden="true">{{ def(it).glyph }}</span>
          } @else if (def(it).icon) {
            <svg class="tng-rte__icon" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="def(it).icon" /></svg>
          }
          @if (it === 'format') {
            <span class="tng-rte__btn-text">{{ blockLabel() }}</span>
          }
          @if (it === 'color' || it === 'highlight') {
            <span class="tng-rte__bar" aria-hidden="true" [style.background]="barColor(it)"></span>
          }
          @if (def(it).kind === 'menu') {
            <svg class="tng-rte__caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
          }
        </button>
        @if (openMenu() === it) {
          @if (it === 'color' || it === 'highlight') {
            <div class="tng-rte__menu tng-rte__menu--colors" [class.tng-rte__menu--end]="menuEnd()" role="menu" [attr.aria-label]="label(def(it).label)" (keydown)="menuKey($event)" (mousedown)="keepSelection($event)">
              <div class="tng-rte__swatches" role="presentation">
                @for (c of palette(it); track c.value) {
                  <button
                    type="button"
                    role="menuitem"
                    class="tng-rte__swatch"
                    tabindex="-1"
                    [class.is-on]="(it === 'color' ? st().color : st().highlight) === c.value"
                    [style.background]="c.value"
                    [attr.aria-label]="c.label"
                    [attr.title]="c.label"
                    (click)="pickColor(it, c.value)"
                  ></button>
                }
              </div>
              <button type="button" role="menuitem" class="tng-rte__menu-item" tabindex="-1" (click)="pickColor(it, null)">{{ label('noColor') }}</button>
              <label class="tng-rte__custom">
                <span>{{ label('customColor') }}</span>
                <input type="color" tabindex="-1" [attr.aria-label]="label('customColor')" (change)="pickColor(it, $any($event.target).value)" />
              </label>
            </div>
          } @else {
            <div class="tng-rte__menu" [class.tng-rte__menu--end]="menuEnd()" role="menu" [attr.aria-label]="label(def(it).label)" (keydown)="menuKey($event)" (mousedown)="keepSelection($event)">
              @for (m of menuEntries(); track m.key) {
                @if (m.separator) {
                  <div class="tng-rte__menu-sep" role="separator"></div>
                } @else {
                  <button
                    type="button"
                    class="tng-rte__menu-item"
                    tabindex="-1"
                    [attr.role]="m.radio ? 'menuitemradio' : 'menuitem'"
                    [attr.aria-checked]="m.radio ? m.checked === true : null"
                    [attr.aria-disabled]="m.disabled ? 'true' : null"
                    [class.is-on]="m.checked === true"
                    (click)="pickEntry(m)"
                  >
                    {{ m.label }}
                  </button>
                }
              }
            </div>
          }
        }
      </span>
    </ng-template>

    <div class="tng-rte__toolbar" #toolbar role="toolbar" aria-orientation="horizontal" data-rte-container [attr.aria-label]="label('toolbar')" (keydown)="toolbarKey($event)" (mousedown)="keepSelection($event)">
      @for (g of layout().groups; track $index; let gi = $index) {
        @if (gi > 0) {
          <span class="tng-rte__sep" aria-hidden="true"></span>
        }
        <div class="tng-rte__group" role="group" [attr.aria-label]="label('group') + ' ' + (gi + 1)">
          @for (it of g; track it) {
            <ng-container *ngTemplateOutlet="itemTpl; context: { $implicit: it }" />
          }
        </div>
      }
      @if (layout().overflow.length) {
        <span class="tng-rte__sep" aria-hidden="true"></span>
        <span class="tng-rte__item">
          <button
            type="button"
            class="tng-rte__btn tng-rte__btn--menu"
            data-rte-item
            data-id="more"
            [class.is-open]="moreOpen()"
            [attr.aria-label]="label('more')"
            [attr.title]="label('more')"
            aria-haspopup="true"
            [attr.aria-expanded]="moreOpen()"
            [attr.tabindex]="rovingKey() === 'more' ? 0 : -1"
            [disabled]="isDisabled()"
            (focus)="focusKey.set('more')"
            (click)="toggleMore($event)"
          >
            <svg class="tng-rte__icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" /></svg>
          </button>
          @if (moreOpen()) {
            <div class="tng-rte__more" data-rte-container role="group" [attr.aria-label]="label('more')" (keydown)="toolbarKey($event)" (mousedown)="keepSelection($event)">
              @for (it of layout().overflow; track it) {
                <ng-container *ngTemplateOutlet="itemTpl; context: { $implicit: it }" />
              }
            </div>
          }
        </span>
      }
    </div>

    @if (dialog() === 'link') {
      <div class="tng-rte__dialog" role="dialog" aria-modal="false" [attr.aria-labelledby]="uid + '-lt'" (keydown)="dialogKey($event)">
        <div class="tng-rte__dialog-title" [id]="uid + '-lt'">{{ label('linkTitle') }}</div>
        <label class="tng-rte__field">
          <span>{{ label('linkUrl') }}</span>
          <input #dlgFirst class="tng-rte__input" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://" [value]="linkUrl()" [attr.aria-invalid]="dialogError() ? 'true' : null" [attr.aria-describedby]="dialogError() ? uid + '-err' : null" (input)="linkUrl.set($any($event.target).value); dialogError.set('')" (keydown.enter)="applyLink($event)" />
        </label>
        <label class="tng-rte__field">
          <span>{{ label('linkText') }}</span>
          <input class="tng-rte__input" type="text" autocomplete="off" [value]="linkText()" (input)="linkText.set($any($event.target).value)" (keydown.enter)="applyLink($event)" />
        </label>
        <label class="tng-rte__check">
          <input type="checkbox" [checked]="linkNewTab()" (change)="linkNewTab.set($any($event.target).checked)" />
          <span>{{ label('linkNewTab') }}</span>
        </label>
        <p class="tng-rte__error" role="alert" [id]="uid + '-err'">{{ dialogError() }}</p>
        <div class="tng-rte__dialog-actions">
          <button type="button" class="tng-rte__action tng-rte__action--primary" (click)="applyLink($event)">{{ label('apply') }}</button>
          @if (linkExisting()) {
            <button type="button" class="tng-rte__action" (click)="removeLink()">{{ label('removeLink') }}</button>
          }
          <button type="button" class="tng-rte__action" (click)="closeDialog(true)">{{ label('cancel') }}</button>
        </div>
      </div>
    }
    @if (dialog() === 'image') {
      <div class="tng-rte__dialog" role="dialog" aria-modal="false" [attr.aria-labelledby]="uid + '-it'" (keydown)="dialogKey($event)">
        <div class="tng-rte__dialog-title" [id]="uid + '-it'">{{ label('imageTitle') }}</div>
        <label class="tng-rte__field">
          <span>{{ label('imageUrl') }}</span>
          <input #dlgFirst class="tng-rte__input" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://" [value]="imageUrl()" [attr.aria-invalid]="dialogError() ? 'true' : null" [attr.aria-describedby]="dialogError() ? uid + '-err' : null" (input)="imageUrl.set($any($event.target).value); dialogError.set('')" (keydown.enter)="applyImage($event)" />
        </label>
        <label class="tng-rte__field">
          <span>{{ label('imageAlt') }}</span>
          <input class="tng-rte__input" type="text" autocomplete="off" [value]="imageAlt()" (input)="imageAlt.set($any($event.target).value)" (keydown.enter)="applyImage($event)" />
        </label>
        <label class="tng-rte__field">
          <span>{{ label('imageUpload') }}</span>
          <input class="tng-rte__input" type="file" accept="image/png,image/jpeg,image/gif,image/webp,image/avif" (change)="onFilePicked($event)" />
        </label>
        <p class="tng-rte__error" role="alert" [id]="uid + '-err'">{{ dialogError() }}</p>
        <div class="tng-rte__dialog-actions">
          <button type="button" class="tng-rte__action tng-rte__action--primary" (click)="applyImage($event)">{{ label('insert') }}</button>
          <button type="button" class="tng-rte__action" (click)="closeDialog(true)">{{ label('cancel') }}</button>
        </div>
      </div>
    }

    <div class="tng-rte__body" role="tabpanel" [attr.aria-labelledby]="showSource() ? uid + '-tab-' + view() : null">
      <div class="tng-rte__placeholder" aria-hidden="true">{{ placeholder() }}</div>
      <div
        #surface
        class="tng-rte__surface"
        role="textbox"
        aria-multiline="true"
        [hidden]="view() === 'source'"
        [id]="uid"
        [attr.aria-label]="label('editor')"
        [attr.aria-readonly]="readonly() || null"
        [attr.aria-disabled]="isDisabled() || null"
        [attr.aria-invalid]="isInvalid() || null"
        [attr.aria-describedby]="showCounter() ? uid + '-count' : null"
        [attr.contenteditable]="isDisabled() || readonly() ? 'false' : 'true'"
        [style.min-height]="minHeight()"
        [style.max-height]="maxHeight() || null"
        [innerHTML]="seed()"
        (beforeinput)="onBeforeInput($event)"
        (input)="onInput()"
        (keydown)="onKeydown($event)"
        (keyup)="refreshState()"
        (mouseup)="refreshState()"
        (scroll)="positionFrame()"
        (click)="onSurfaceClick($event)"
        (paste)="onPaste($event)"
        (dragover)="onDragOver($event)"
        (drop)="onDrop($event)"
      ></div>
      @if (frame(); as fr) {
        <div class="tng-rte__imgframe" aria-hidden="true" [style.top.px]="fr.top" [style.left.px]="fr.left" [style.width.px]="fr.width" [style.height.px]="fr.height"></div>
        @if (!locked()) {
          <div
            class="tng-rte__imghandle"
            role="slider"
            tabindex="0"
            [attr.aria-label]="label('imageResize')"
            [attr.aria-valuemin]="imageMin"
            [attr.aria-valuemax]="imageMaxNow()"
            [attr.aria-valuenow]="imgWidth()"
            [style.top.px]="fr.top + fr.height - 8"
            [style.left.px]="fr.left + fr.width - 8"
            (pointerdown)="handleDown($event)"
            (pointermove)="handleMove($event)"
            (pointerup)="handleUp($event)"
            (pointercancel)="handleUp($event)"
            (keydown)="handleKey($event)"
          ></div>
          <div
            class="tng-rte__imgbar"
            role="toolbar"
            aria-orientation="horizontal"
            [attr.aria-label]="label('imageTools')"
            [style.top.px]="fr.barTop"
            [style.left.px]="fr.left < 0 ? 0 : fr.left"
            (keydown)="imgBarKey($event)"
          >
            <label class="tng-rte__imgfield">
              <span>{{ label('imageWidth') }}</span>
              <input class="tng-rte__input tng-rte__imgnum" type="number" inputmode="numeric" [min]="imageMin" [max]="imageMaxNow()" [value]="imgWidth()" (change)="setWidthFrom($any($event.target).value)" (keydown.enter)="setWidthFrom($any($event.target).value)" />
            </label>
            <span class="tng-rte__imggroup" role="group" aria-label="%">
              @for (p of imagePresets; track p) {
                <button type="button" class="tng-rte__imgbtn" (click)="setWidthPercent(p)">{{ p }}%</button>
              }
            </span>
            <span class="tng-rte__imggroup" role="group" [attr.aria-label]="label('imageAlign')">
              @for (a of imageAligns; track a.key) {
                <button type="button" class="tng-rte__imgbtn tng-rte__imgbtn--icon" [class.is-on]="imgAlign() === a.key" [attr.aria-pressed]="imgAlign() === a.key" [attr.aria-label]="label(a.label)" [attr.title]="label(a.label)" (click)="setAlign(a.key)">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="a.icon" /></svg>
                </button>
              }
            </span>
            <label class="tng-rte__imgfield tng-rte__imgfield--alt">
              <span>{{ label('imageAlt') }}</span>
              <input class="tng-rte__input" type="text" autocomplete="off" [value]="imgAlt()" (change)="setAlt($any($event.target).value)" (keydown.enter)="setAlt($any($event.target).value)" />
            </label>
            <span class="tng-rte__imggroup">
              <button type="button" class="tng-rte__imgbtn tng-rte__imgbtn--icon" [attr.aria-label]="label('imageMoveUp')" [attr.title]="label('imageMoveUp')" (click)="moveImage(-1)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
              </button>
              <button type="button" class="tng-rte__imgbtn tng-rte__imgbtn--icon" [attr.aria-label]="label('imageMoveDown')" [attr.title]="label('imageMoveDown')" (click)="moveImage(1)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
              </button>
              <button type="button" class="tng-rte__imgbtn tng-rte__imgbtn--icon tng-rte__imgbtn--danger" [attr.aria-label]="label('imageRemove')" [attr.title]="label('imageRemove')" (click)="removeImage()">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10 11v5M14 11v5" /></svg>
              </button>
            </span>
          </div>
        }
      }
      @if (view() === 'source') {
        <textarea
          class="tng-rte__source"
          spellcheck="false"
          [attr.aria-label]="label('sourceLabel')"
          [readOnly]="readonly() || isDisabled()"
          [style.min-height]="minHeight()"
          [style.max-height]="maxHeight() || null"
          [value]="sourceText()"
          (change)="applySource($any($event.target).value)"
        ></textarea>
      }
    </div>

    <div class="tng-rte__footer">
      @if (showSource()) {
        <div class="tng-rte__views" role="tablist" [attr.aria-label]="label('views')" (keydown)="viewKey($event)">
          <button type="button" role="tab" class="tng-rte__view" [id]="uid + '-tab-visual'" [class.is-on]="view() === 'visual'" [attr.aria-selected]="view() === 'visual'" [attr.tabindex]="view() === 'visual' ? 0 : -1" (click)="setView('visual')">{{ label('visual') }}</button>
          <button type="button" role="tab" class="tng-rte__view" [id]="uid + '-tab-source'" [class.is-on]="view() === 'source'" [attr.aria-selected]="view() === 'source'" [attr.tabindex]="view() === 'source' ? 0 : -1" (click)="setView('source')">{{ label('source') }}</button>
        </div>
      }
      @if (showCounter()) {
        <div class="tng-rte__count" [id]="uid + '-count'" [class.is-over]="overLimit()">
          <span>{{ wordCount() }} {{ label('words') }}</span>
          <span aria-hidden="true">·</span>
          <span>{{ charCount() }}{{ maxLength() > 0 ? ' / ' + maxLength() : '' }} {{ label('characters') }}</span>
        </div>
      }
    </div>
    <span class="tng-rte__sr" role="status" aria-live="polite">{{ status() }}</span>
  `,
})
export class TngRichTextEditor implements ControlValueAccessor {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly i18n = inject(TngI18n);
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly surface = viewChild<ElementRef<HTMLElement>>('surface');
  private readonly toolbarEl = viewChild<ElementRef<HTMLElement>>('toolbar');
  private readonly dlgFirst = viewChild<ElementRef<HTMLInputElement>>('dlgFirst');

  /** Toolbar layout: command ids in order, `'|'` starts a new group. */
  readonly toolbar = input<readonly TngRteItem[]>(TNG_RTE_DEFAULT_TOOLBAR);
  /** Texts of the toolbar, menus, dialogs and counters; pass only the ones to translate. */
  readonly labels = input<Partial<TngRteLabels>>({});
  /** Placeholder text shown while the editor is empty. */
  readonly placeholder = input('');
  /** Minimum CSS height of the editing area. */
  readonly minHeight = input('12rem');
  /** Maximum CSS height of the editing area; it scrolls beyond it. Empty means it grows without limit. */
  readonly maxHeight = input('');
  /** Maximum number of characters (0 means no limit). Typing and pasting stop at the limit. */
  readonly maxLength = input(0, { transform: numberAttribute });
  /** Makes the content read-only: it shows, selects and copies, but cannot be changed. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the editor so it cannot be focused or changed. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the editor as invalid (an over-long text is invalid on its own). */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Stretches the editor to the full width of its container. */
  readonly fluid = input(true, { transform: booleanAttribute });
  /** Keeps `data:` image sources (png, jpeg, gif, webp, avif) in the value and inserts picked or pasted images as data URLs when no `imageHandler` is set. */
  readonly allowDataImages = input(false, { transform: booleanAttribute });
  /** Largest image the data-URL fallback accepts, in bytes (default 2 MB). */
  readonly maxImageBytes = input(2 * 1024 * 1024, { transform: numberAttribute });
  /** Stores an image file and returns its URL; used for picked, pasted and dropped images. */
  readonly imageHandler = input<TngRteImageHandler | null>(null);
  /**
   * Shows the image selection frame when a picture is clicked (or selected with Shift+Arrow): a corner handle to resize it (drag, or
   * arrow keys), and a bar with width in px, 25/50/75/100 % presets, left/centre/right alignment, alternative text, move above or below
   * the paragraph, and remove. Turn off to keep pictures as plain content.
   */
  readonly imageTools = input(true, { transform: booleanAttribute });
  /** Widest an image may be made, in px, by the handle, the width box and the presets (0 means the width of the editing area only). */
  readonly maxImageWidth = input(0, { transform: numberAttribute });
  /** Fires with the selected `<img>` element, or null when the selection is cleared, for apps that draw their own image bar. */
  readonly imageSelect = output<HTMLImageElement | null>();
  /** Turns on Markdown-style shortcuts while typing: `# `, `- `, `1. `, `[] `, `> `, three backticks then Enter, and `code` between backticks. */
  readonly markdownShortcuts = input(false, { transform: booleanAttribute });
  /** Always pastes as plain text (Ctrl+Shift+V does it for one paste). */
  readonly pasteAsPlainText = input(false, { transform: booleanAttribute });
  /** Shows the Visual and HTML view tabs. */
  readonly showSource = input(true, { transform: booleanAttribute });
  /** Shows the word and character counter. */
  readonly showCounter = input(true, { transform: booleanAttribute });
  /** Colours of the text colour menu. */
  readonly colors = input<readonly TngRteColor[]>(TNG_RTE_COLORS);
  /** Colours of the highlight menu. */
  readonly highlightColors = input<readonly TngRteColor[]>(TNG_RTE_HIGHLIGHTS);
  /** Font sizes of the size menu, in px. */
  readonly fontSizes = input<readonly number[]>([12, 14, 16, 18, 24, 32, 48]);

  /** Fires with the sanitised HTML after every change. */
  readonly changed = output<string>();
  /** Fires with the image file when one is picked, pasted or dropped, so the app can upload it (see `imageHandler`). */
  readonly imageUpload = output<File>();
  /** Fires with a message when an image could not be added. */
  readonly imageError = output<string>();

  protected readonly uid = tngUid('tng-rte');
  protected readonly seed = signal<SafeHtml>(this.sanitizer.bypassSecurityTrustHtml('<p><br></p>'));
  protected readonly view = signal<'visual' | 'source'>('visual');
  protected readonly sourceText = signal('');
  protected readonly st = signal<Active>(NO_STATE);
  protected readonly canUndo = signal(false);
  protected readonly canRedo = signal(false);
  protected readonly openMenu = signal<string | null>(null);
  protected readonly menuEnd = signal(false);
  protected readonly moreOpen = signal(false);
  protected readonly focusKey = signal('');
  protected readonly toolbarWidth = signal(0);
  protected readonly dialog = signal<'link' | 'image' | null>(null);
  protected readonly dialogError = signal('');
  protected readonly linkUrl = signal('');
  protected readonly linkText = signal('');
  protected readonly linkNewTab = signal(false);
  protected readonly linkExisting = signal(false);
  protected readonly imageUrl = signal('');
  protected readonly imageAlt = signal('');
  protected readonly status = signal('');
  protected readonly frame = signal<ImageFrame | null>(null);
  protected readonly imgWidth = signal(0);
  protected readonly imgAlt = signal('');
  protected readonly imgAlign = signal<TngRteImageAlign>('left');
  protected readonly imageMin = TNG_RTE_IMAGE_MIN_WIDTH;
  protected readonly imagePresets = [25, 50, 75, 100] as const;
  protected readonly imageAligns: readonly { key: TngRteImageAlign; label: 'imageAlignLeft' | 'imageAlignCenter' | 'imageAlignRight'; icon: string }[] = [
    { key: 'left', label: 'imageAlignLeft', icon: 'M4 6h16M4 10h10M4 14h16M4 18h10' },
    { key: 'center', label: 'imageAlignCenter', icon: 'M4 6h16M7 10h10M4 14h16M7 18h10' },
    { key: 'right', label: 'imageAlignRight', icon: 'M4 6h16M10 10h10M4 14h16M10 18h10' },
  ];
  private selectedImg: HTMLImageElement | null = null;
  private drag: { x: number; width: number; id: number } | null = null;
  protected readonly charCount = signal(0);
  protected readonly wordCount = signal(0);
  protected readonly empty = signal(true);
  private readonly cvaDisabled = signal(false);
  private readonly lastColor = signal({ color: '', highlight: '' });

  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly locked = computed(() => this.isDisabled() || this.readonly() || this.view() === 'source');
  protected readonly overLimit = computed(() => this.maxLength() > 0 && this.charCount() > this.maxLength());
  protected readonly isInvalid = computed(() => this.invalid() || this.overLimit());
  protected readonly L = computed<TngRteLabels>(() => {
    const user = this.labels();
    const out = { ...TNG_RTE_DEFAULT_LABELS };
    for (const k of Object.keys(TNG_RTE_DEFAULT_LABELS) as (keyof TngRteLabels)[]) {
      out[k] = tngText(this.i18n, 'tng.richTextEditor.labels.' + k, user[k], TNG_RTE_DEFAULT_LABELS[k]);
    }
    return out;
  });
  protected readonly sanitizeOptions = computed<TngSanitizeOptions>(() => ({ allowDataImages: this.allowDataImages() }));

  protected readonly layout = computed(() => {
    const items = this.toolbar();
    const groups: TngRteCommand[][] = [[]];
    for (const it of items) {
      if (it === '|') {
        if (groups[groups.length - 1].length) groups.push([]);
      } else if (it in ITEMS) groups[groups.length - 1].push(it);
    }
    if (!groups[groups.length - 1].length) groups.pop();
    const width = this.toolbarWidth();
    const total = groups.reduce((n, g) => n + g.reduce((m, i) => m + ITEMS[i].width, 0), 0) + Math.max(0, groups.length - 1) * 10 + 8;
    if (!width || total <= width) return { groups, overflow: [] as TngRteCommand[] };
    const avail = width - 8 - 44;
    let used = 0;
    const vis: TngRteCommand[][] = [];
    const overflow: TngRteCommand[] = [];
    let full = false;
    for (const g of groups) {
      const keep: TngRteCommand[] = [];
      for (const it of g) {
        const w = ITEMS[it].width;
        if (!full && used + w <= avail) {
          keep.push(it);
          used += w;
        } else {
          full = true;
          overflow.push(it);
        }
      }
      if (keep.length) {
        vis.push(keep);
        used += 10;
      }
    }
    return { groups: vis, overflow };
  });

  protected readonly rovingKey = computed(() => {
    const l = this.layout();
    const keys: string[] = [...l.groups.flat(), ...(l.overflow.length ? ['more'] : [])];
    const f = this.focusKey();
    return keys.includes(f) ? f : (keys[0] ?? '');
  });

  protected readonly blockLabel = computed(() => {
    const L = this.L();
    switch (this.st().block) {
      case 'h1': return L.heading1;
      case 'h2': return L.heading2;
      case 'h3': return L.heading3;
      case 'h4': return L.heading4;
      case 'pre': return L.codeBlock;
      default: return L.paragraph;
    }
  });

  protected readonly menuEntries = computed<MenuEntry[]>(() => this.buildMenu(this.openMenu()));

  private onModelChange: (v: string) => void = () => {};
  protected onTouched: () => void = () => {};
  private lastValue: string | null = null;
  private lastRange: Range | null = null;
  private plainNext = false;
  private statusTimer: ReturnType<typeof setTimeout> | null = null;
  private opener: HTMLElement | null = null;
  private dialogOpener: HTMLElement | null = null;
  private hist: { html: string; sel: TngSelectionSnapshot | null }[] = [];
  private hIdx = -1;
  private lastTyping = 0;

  constructor() {
    afterNextRender(() => {
      this.onSeeded(true);
      const d = this.doc;
      const onSel = (): void => {
        const root = this.root();
        if (!root) return;
        const r = tngSelectionRange(root);
        if (r) {
          this.lastRange = r.cloneRange();
          this.refreshState();
          const im = tngRangeImage(r, root);
          if (im) this.selectImage(im);
        }
      };
      const onDown = (e: Event): void => {
        const t = e.target as Node | null;
        if (t && !this.host.nativeElement.contains(t) && (this.openMenu() !== null || this.moreOpen())) this.closePopups();
      };
      d.addEventListener('selectionchange', onSel);
      d.addEventListener('pointerdown', onDown, true);
      let ro: ResizeObserver | null = null;
      let ro2: ResizeObserver | null = null;
      const tb = this.toolbarEl()?.nativeElement;
      if (tb && typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(() => this.toolbarWidth.set(tb.clientWidth));
        ro.observe(tb);
        this.toolbarWidth.set(tb.clientWidth);
      }
      const surf = this.root();
      if (surf && typeof ResizeObserver !== 'undefined') {
        ro2 = new ResizeObserver(() => this.positionFrame());
        ro2.observe(surf);
      }
      this.destroyRef.onDestroy(() => {
        ro2?.disconnect();
        d.removeEventListener('selectionchange', onSel);
        d.removeEventListener('pointerdown', onDown, true);
        ro?.disconnect();
        if (this.statusTimer) clearTimeout(this.statusTimer);
      });
    });
  }

  writeValue(v: unknown): void {
    this.setContent(typeof v === 'string' ? v : '', false);
  }
  registerOnChange(fn: (v: string) => void): void {
    this.onModelChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
    this.cdr.markForCheck();
  }

  private root(): HTMLElement | null {
    return this.surface()?.nativeElement ?? null;
  }

  private setContent(html: string, emit: boolean): void {
    const clean = tngSanitizeHtml(html, this.sanitizeOptions());
    if (!emit && this.lastValue !== null && clean === this.lastValue) return;
    if (!emit) this.lastValue = clean;
    if (this.selectedImg) this.selectImage(null);
    const noDom = typeof DOMParser === 'undefined';
    // Without a DOM the sanitiser returns escaped text; show it as paragraphs of text rather than as escaped markup.
    const shown = noDom ? tngTextToHtml(tngHtmlToText(html)) : clean;
    this.seed.set(this.sanitizer.bypassSecurityTrustHtml(shown || '<p><br></p>'));
    this.empty.set(!clean);
    this.sourceText.set(this.pretty(clean));
    if (this.browser) afterNextRender(() => this.onSeeded(!emit), { injector: this.injector });
    else {
      const t = tngHtmlToText(clean);
      this.charCount.set(t.replace(/\n/g, '').length);
      this.wordCount.set(t ? t.split(/\s+/).length : 0);
    }
    this.cdr.markForCheck();
  }

  /** Runs once the surface shows new content: normalises it and starts a fresh history (or records the change). */
  private onSeeded(reset: boolean): void {
    const root = this.root();
    if (!root) return;
    tngEnsureBlocks(root);
    if (reset) {
      this.hist = [{ html: root.innerHTML, sel: null }];
      this.hIdx = 0;
      this.lastTyping = 0;
      this.updateHistoryFlags();
    } else {
      this.sync();
      this.snapshot(false);
    }
    this.updateCounts();
    this.refreshState();
  }

  private cleanHtml(): string {
    const root = this.root();
    if (!root) return this.lastValue ?? '';
    return tngIsEmptyContent(root) ? '' : tngSanitizeHtml(root.innerHTML, this.sanitizeOptions());
  }

  private sync(): void {
    const clean = this.cleanHtml();
    this.updateCounts();
    if (clean !== this.lastValue) {
      this.lastValue = clean;
      this.onModelChange(clean);
      this.changed.emit(clean);
    }
  }

  private updateCounts(): void {
    const root = this.root();
    if (!root) return;
    const text = tngSurfaceText(root);
    this.charCount.set(text.replace(/\n/g, '').length);
    this.wordCount.set(text ? text.split(/\s+/).length : 0);
    this.empty.set(tngIsEmptyContent(root));
  }

  /** Moves the focus into the editing area. */
  focus(): void {
    this.root()?.focus();
  }

  /** Returns the current sanitised HTML (empty string for an empty document). */
  getHtml(): string {
    return this.root() ? this.cleanHtml() : (this.lastValue ?? '');
  }

  /** Returns the current text without markup. */
  getText(): string {
    const root = this.root();
    return root ? tngSurfaceText(root) : tngHtmlToText(this.lastValue ?? '');
  }

  /** Inserts HTML at the caret; it is cleaned and sanitised first. */
  insertHtml(html: string): void {
    this.run(() => tngInsertHtml(this.root() as HTMLElement, tngCleanPastedHtml(html, this.sanitizeOptions())));
  }

  /**
   * The selection as text offsets from the start of the content (`index`) and its length in characters; `length` is 0 for a caret.
   * Line breaks between blocks do not count, so the offsets match `getText()` without its newlines. Null when the editor has no selection.
   */
  getSelection(): { index: number; length: number } | null {
    const root = this.root();
    const r = root ? tngSelectionRange(root) : null;
    if (!root || !r) return null;
    const upTo = (c: Node, o: number): number => {
      const x = root.ownerDocument.createRange();
      x.selectNodeContents(root);
      x.setEnd(c, o);
      return x.toString().length;
    };
    const index = upTo(r.startContainer, r.startOffset);
    return { index, length: upTo(r.endContainer, r.endOffset) - index };
  }

  /** Selects `length` characters from text offset `index` (0 for a caret) and focuses the editor. Offsets are clamped to the content. */
  setSelection(index: number, length = 0): void {
    const root = this.root();
    if (!root) return;
    const doc = root.ownerDocument;
    const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const at = (target: number): [Node, number] => {
      let seen = 0;
      let last: Text | null = null;
      for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
        last = n;
        if (target <= seen + n.data.length) return [n, target - seen];
        seen += n.data.length;
      }
      return last ? [last, last.data.length] : [root, root.childNodes.length];
    };
    const start = Math.max(0, Math.floor(index));
    walker.currentNode = root;
    const [sn, so] = at(start);
    walker.currentNode = root;
    const [en, eo] = at(start + Math.max(0, Math.floor(length)));
    const range = doc.createRange();
    range.setStart(sn, so);
    range.setEnd(en, eo);
    root.focus({ preventScroll: true });
    tngSetSelection(root, range);
    this.lastRange = range.cloneRange();
  }

  /** Inserts plain text at the caret, replacing the selection; use it for merge tokens. Markup in the text stays text. */
  insertText(text: string): void {
    this.run(() => tngInsertText(this.root() as HTMLElement, text));
  }

  /** Applies or removes a mark on a text range: `bold`, `italic`, `underline`, `strike`, `code`, `subscript` or `superscript`. */
  formatRange(index: number, length: number, format: 'bold' | 'italic' | 'underline' | 'strike' | 'code' | 'subscript' | 'superscript'): void {
    this.setSelection(index, length);
    this.execute(format);
  }

  /** Undoes the last change. */
  undo(): void {
    if (this.hIdx > 0) this.restoreHistory(this.hIdx - 1);
  }

  /** Redoes the last undone change. */
  redo(): void {
    if (this.hIdx < this.hist.length - 1) this.restoreHistory(this.hIdx + 1);
  }

  private snapshot(coalesce: boolean): void {
    const root = this.root();
    if (!root) return;
    const html = root.innerHTML;
    const sel = tngSnapshotSelection(root);
    const cur = this.hist[this.hIdx];
    if (cur && cur.html === html) {
      cur.sel = sel;
      return;
    }
    const now = Date.now();
    if (coalesce && this.hIdx > 0 && this.hIdx === this.hist.length - 1 && now - this.lastTyping < 900) {
      this.hist[this.hIdx] = { html, sel };
    } else {
      this.hist.length = this.hIdx + 1;
      this.hist.push({ html, sel });
      if (this.hist.length > 200) this.hist.shift();
      this.hIdx = this.hist.length - 1;
    }
    this.lastTyping = coalesce ? now : 0;
    this.updateHistoryFlags();
  }

  private updateHistoryFlags(): void {
    this.canUndo.set(this.hIdx > 0);
    this.canRedo.set(this.hIdx < this.hist.length - 1);
  }

  private restoreHistory(i: number): void {
    const root = this.root();
    if (!root || this.locked()) return;
    const e = this.hist[i];
    // The stored snapshot is the editor's own earlier DOM; it goes through the sanitiser again before it is put back.
    root.innerHTML = tngSanitizeHtml(e.html, this.sanitizeOptions());
    tngEnsureBlocks(root);
    this.hIdx = i;
    this.lastTyping = 0;
    this.updateHistoryFlags();
    tngRestoreSelection(root, e.sel);
    this.sync();
    this.refreshState();
  }

  private restoreSelection(): boolean {
    const root = this.root();
    if (!root) return false;
    if (tngSelectionRange(root)) return true;
    if (this.lastRange && root.contains(this.lastRange.commonAncestorContainer)) tngSetSelection(root, this.lastRange.cloneRange());
    else {
      tngEnsureBlocks(root);
      const last = root.lastElementChild;
      if (last) tngPlaceCaret(root, last, 0, true);
    }
    return !!tngSelectionRange(root);
  }

  /** Runs one editing operation on the selection, then records history and updates the model. */
  private run(fn: () => boolean | void): void {
    if (this.locked() || !this.root()) return;
    if (!this.restoreSelection()) return;
    const changed = fn();
    if (changed === false) return;
    this.afterChange(false);
  }

  private afterChange(coalesce: boolean): void {
    const root = this.root();
    if (!root) return;
    tngEnsureBlocks(root);
    this.sync();
    this.snapshot(coalesce);
    const r = tngSelectionRange(root);
    if (r) this.lastRange = r.cloneRange();
    this.refreshState();
    this.positionFrame();
    this.cdr.markForCheck();
  }

  private toggle(tag: TngMark): void {
    this.run(() => tngToggleMark(this.root() as HTMLElement, tag));
  }

  protected execute(id: string): void {
    const root = (): HTMLElement => this.root() as HTMLElement;
    switch (id) {
      case 'undo': this.undo(); break;
      case 'redo': this.redo(); break;
      case 'bold': this.toggle('strong'); break;
      case 'italic': this.toggle('em'); break;
      case 'underline': this.toggle('u'); break;
      case 'strike': this.toggle('s'); break;
      case 'subscript': this.toggle('sub'); break;
      case 'superscript': this.toggle('sup'); break;
      case 'code': this.toggle('code'); break;
      case 'codeBlock': this.run(() => tngSetBlock(root(), 'pre')); break;
      case 'quote': this.run(() => tngToggleQuote(root())); break;
      case 'bulletList': this.run(() => tngToggleList(root(), 'ul')); break;
      case 'numberedList': this.run(() => tngToggleList(root(), 'ol')); break;
      case 'taskList': this.run(() => tngToggleList(root(), 'task')); break;
      case 'indent': this.run(() => tngIndent(root())); break;
      case 'outdent': this.run(() => tngOutdent(root())); break;
      case 'rule': this.run(() => tngInsertRule(root())); break;
      case 'clear': this.run(() => tngClearFormatting(root())); break;
      case 'link': this.openLink(); break;
      case 'image': this.openImage(); break;
    }
  }

  protected def(id: string): ItemDef {
    return ITEMS[id as TngRteCommand];
  }

  protected label(key: keyof TngRteLabels): string {
    return this.L()[key];
  }

  protected tip(id: string): string {
    const d = this.def(id);
    return d.keys ? `${this.label(d.label)} (${d.keys})` : this.label(d.label);
  }

  protected pressed(id: string): boolean | null {
    const s = this.st();
    switch (id) {
      case 'bold': return s.bold;
      case 'italic': return s.italic;
      case 'underline': return s.underline;
      case 'strike': return s.strike;
      case 'subscript': return s.subscript;
      case 'superscript': return s.superscript;
      case 'code': return s.code;
      case 'link': return s.link;
      case 'bulletList': return s.bulletList;
      case 'numberedList': return s.numberedList;
      case 'taskList': return s.taskList;
      case 'quote': return s.quote;
      case 'codeBlock': return s.codeBlock;
      default: return null;
    }
  }

  protected itemDisabled(id: string): boolean {
    if (id === 'undo') return !this.canUndo();
    if (id === 'redo') return !this.canRedo();
    if (id === 'indent' || id === 'outdent') return !this.st().inList;
    return false;
  }

  protected barColor(id: string): string {
    const s = this.st();
    const v = id === 'color' ? s.color || this.lastColor().color : s.highlight || this.lastColor().highlight;
    return v || 'transparent';
  }

  protected palette(id: string): readonly TngRteColor[] {
    const list = id === 'color' ? this.colors() : this.highlightColors();
    if (list !== TNG_RTE_COLORS && list !== TNG_RTE_HIGHLIGHTS) return list;
    const group = id === 'color' ? 'colorNames' : 'highlightNames';
    return list.map((c) => ({ ...c, label: tngText(this.i18n, 'tng.richTextEditor.' + group + '.' + c.label.toLowerCase(), undefined, c.label) }));
  }

  /** Keeps the editing selection when a toolbar control is pressed with the mouse. */
  protected keepSelection(e: MouseEvent): void {
    const t = e.target as HTMLElement;
    if (!t.closest('input')) e.preventDefault();
  }

  protected activate(id: string, ev: Event): void {
    const d = this.def(id);
    if (this.itemDisabled(id)) return;
    if (d.kind === 'menu') {
      if (this.openMenu() === id) {
        this.closeMenu(false);
        return;
      }
      this.openMenuFor(id, ev.currentTarget as HTMLElement, (ev as MouseEvent).detail === 0);
      return;
    }
    this.closeMenu(false);
    this.execute(id);
  }

  private openMenuFor(id: string, btn: HTMLElement, byKeyboard: boolean): void {
    this.restoreSelection();
    const root = this.root();
    if (root) {
      const r = tngSelectionRange(root);
      if (r) this.lastRange = r.cloneRange();
    }
    this.refreshState();
    this.opener = btn;
    const hr = this.host.nativeElement.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    this.menuEnd.set(br.left - hr.left > hr.width / 2);
    this.openMenu.set(id);
    if (byKeyboard) afterNextRender(() => this.focusMenuItem(0), { injector: this.injector });
  }

  private menuItems(): HTMLElement[] {
    const menu = this.host.nativeElement.querySelector<HTMLElement>('.tng-rte__menu');
    return menu ? Array.from(menu.querySelectorAll<HTMLElement>('[role^="menuitem"], input[type="color"]')).filter((e) => e.getAttribute('aria-disabled') !== 'true') : [];
  }

  private focusMenuItem(i: number): void {
    const items = this.menuItems();
    if (!items.length) return;
    const checked = i === 0 ? items.findIndex((e) => e.classList.contains('is-on')) : -1;
    items[checked >= 0 ? checked : Math.max(0, Math.min(i, items.length - 1))].focus();
  }

  protected closeMenu(returnFocus: boolean): void {
    if (this.openMenu() === null) return;
    const o = this.opener;
    this.openMenu.set(null);
    this.opener = null;
    if (returnFocus && o) o.focus();
  }

  private closePopups(): void {
    this.openMenu.set(null);
    this.moreOpen.set(false);
    this.cdr.markForCheck();
  }

  protected toggleMore(ev: Event): void {
    const open = !this.moreOpen();
    this.closeMenu(false);
    this.moreOpen.set(open);
    if (open && (ev as MouseEvent).detail === 0) {
      afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>('.tng-rte__more [data-rte-item]:not([disabled])')?.focus(), { injector: this.injector });
    }
  }

  protected itemKey(id: string, e: KeyboardEvent): void {
    if (this.def(id).kind === 'menu' && (e.key === 'ArrowDown' || (e.altKey && e.key === 'ArrowUp'))) {
      e.preventDefault();
      e.stopPropagation();
      if (this.openMenu() !== id) this.openMenuFor(id, e.currentTarget as HTMLElement, true);
      else this.focusMenuItem(0);
    }
  }

  protected menuKey(e: KeyboardEvent): void {
    e.stopPropagation();
    const items = this.menuItems();
    const i = items.indexOf(this.doc.activeElement as HTMLElement);
    const go = (n: number): void => {
      e.preventDefault();
      items[(n + items.length) % items.length]?.focus();
    };
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowRight': go(i + 1); break;
      case 'ArrowUp':
      case 'ArrowLeft': go(i < 0 ? items.length - 1 : i - 1); break;
      case 'Home': go(0); break;
      case 'End': go(items.length - 1); break;
      case 'Escape':
        e.preventDefault();
        this.closeMenu(true);
        break;
      case 'Tab':
        this.closeMenu(false);
        break;
    }
  }

  protected toolbarKey(e: KeyboardEvent): void {
    const target = e.target as HTMLElement;
    if (target.closest('[role="menu"]')) return;
    const container = target.closest<HTMLElement>('[data-rte-container]');
    if (e.key === 'Escape') {
      if (this.moreOpen()) {
        this.moreOpen.set(false);
        this.host.nativeElement.querySelector<HTMLElement>('[data-id="more"]')?.focus();
        e.preventDefault();
      } else if (!this.locked()) {
        this.focus();
        e.preventDefault();
      }
      return;
    }
    if (!container || !target.hasAttribute('data-rte-item')) return;
    const items = Array.from(container.querySelectorAll<HTMLElement>('[data-rte-item]')).filter((b) => b.closest('[data-rte-container]') === container && !(b as HTMLButtonElement).disabled);
    const i = items.indexOf(target);
    let n = -1;
    if (e.key === 'ArrowRight') n = (i + 1) % items.length;
    else if (e.key === 'ArrowLeft') n = (i - 1 + items.length) % items.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = items.length - 1;
    if (n < 0) return;
    e.preventDefault();
    items[n]?.focus();
  }

  protected onFocusOut(e: FocusEvent): void {
    const to = e.relatedTarget as Node | null;
    if (to && this.host.nativeElement.contains(to)) return;
    if (to && this.selectedImg) this.selectImage(null);
    if (this.openMenu() !== null || this.moreOpen()) this.closePopups();
    if (to) this.onTouched();
    else if (this.doc.hasFocus()) this.onTouched();
  }

  private buildMenu(id: string | null): MenuEntry[] {
    const L = this.L();
    const s = this.st();
    const root = (): HTMLElement => this.root() as HTMLElement;
    switch (id) {
      case 'format': {
        const blocks: [string, string][] = [['p', L.paragraph], ['h1', L.heading1], ['h2', L.heading2], ['h3', L.heading3], ['h4', L.heading4]];
        return blocks.map(([tag, text]) => ({
          key: tag,
          label: text,
          radio: true,
          checked: s.block === tag,
          run: () => this.run(() => tngSetBlock(root(), tag as 'p')),
        }));
      }
      case 'size':
        return [
          { key: 'default', label: L.defaultSize, radio: true, checked: !s.size, run: () => this.run(() => tngApplyStyle(root(), 'font-size', null)) },
          ...this.fontSizes().map((n) => ({
            key: 's' + n,
            label: n + ' px',
            radio: true,
            checked: s.size === n + 'px',
            run: () => this.run(() => tngApplyStyle(root(), 'font-size', n + 'px')),
          })),
        ];
      case 'align': {
        const a: [string, string][] = [['left', L.alignLeft], ['center', L.alignCenter], ['right', L.alignRight], ['justify', L.alignJustify]];
        return a.map(([v, text]) => ({
          key: v,
          label: text,
          radio: true,
          checked: s.align === v,
          run: () => this.run(() => tngSetAlign(root(), v as 'left')),
        }));
      }
      case 'table': {
        const size = (r: number, c: number): MenuEntry => ({
          key: `t${r}x${c}`,
          label: L.insertTable.replace('{rows}', String(r)).replace('{cols}', String(c)),
          disabled: s.inTable,
          run: () => this.run(() => !!tngInsertTable(root(), r, c)),
        });
        return [
          size(2, 2),
          size(3, 3),
          size(4, 4),
          size(5, 3),
          { key: 'sep', label: '', separator: true },
          { key: 'ra', label: L.rowAbove, disabled: !s.inTable, run: () => this.run(() => tngTableAddRow(root(), 'above')) },
          { key: 'rb', label: L.rowBelow, disabled: !s.inTable, run: () => this.run(() => tngTableAddRow(root(), 'below')) },
          { key: 'cl', label: L.columnLeft, disabled: !s.inTable, run: () => this.run(() => tngTableAddColumn(root(), 'left')) },
          { key: 'cr', label: L.columnRight, disabled: !s.inTable, run: () => this.run(() => tngTableAddColumn(root(), 'right')) },
          { key: 'dr', label: L.deleteRow, disabled: !s.inTable, run: () => this.run(() => tngTableDeleteRow(root())) },
          { key: 'dc', label: L.deleteColumn, disabled: !s.inTable, run: () => this.run(() => tngTableDeleteColumn(root())) },
          { key: 'dt', label: L.deleteTable, disabled: !s.inTable, run: () => this.run(() => tngTableDelete(root())) },
        ];
      }
      default:
        return [];
    }
  }

  protected pickEntry(m: MenuEntry): void {
    if (m.disabled || !m.run) return;
    const hadFocus = this.menuHasFocus();
    m.run();
    this.finishMenu(hadFocus);
  }

  protected pickColor(id: string, value: string | null): void {
    const v = value && (HEX.test(value) || /^(rgb|hsl)a?\(/i.test(value)) ? value : null;
    const hadFocus = this.menuHasFocus();
    const prop = id === 'color' ? 'color' : 'background-color';
    this.run(() => tngApplyStyle(this.root() as HTMLElement, prop, v));
    if (v) this.lastColor.update((c) => (id === 'color' ? { ...c, color: v } : { ...c, highlight: v }));
    this.finishMenu(hadFocus);
  }

  private menuHasFocus(): boolean {
    const menu = this.host.nativeElement.querySelector('.tng-rte__menu');
    return !!menu && menu.contains(this.doc.activeElement);
  }

  private finishMenu(returnFocus: boolean): void {
    const o = this.opener;
    this.openMenu.set(null);
    this.opener = null;
    if (returnFocus && o) o.focus();
  }

  protected refreshState(): void {
    const root = this.root();
    if (!root || this.view() === 'source') return;
    const r = tngSelectionRange(root);
    if (!r) return;
    const block = tngBlockAt(root);
    const next: Active = {
      bold: tngMarkActive(root, 'strong'),
      italic: tngMarkActive(root, 'em'),
      underline: tngMarkActive(root, 'u'),
      strike: tngMarkActive(root, 's'),
      subscript: tngMarkActive(root, 'sub'),
      superscript: tngMarkActive(root, 'sup'),
      code: tngMarkActive(root, 'code'),
      link: tngMarkActive(root, 'a'),
      bulletList: tngListActive(root, 'ul'),
      numberedList: tngListActive(root, 'ol'),
      taskList: tngListActive(root, 'task'),
      quote: tngInQuote(root),
      codeBlock: block === 'pre',
      block: /^h[1-6]$/.test(block) || block === 'pre' ? block : 'p',
      align: tngAlignAt(root),
      inList: block === 'li',
      inTable: tngInTable(root),
      color: tngStyleAt(root, 'color'),
      highlight: tngStyleAt(root, 'background-color'),
      size: tngStyleAt(root, 'font-size'),
    };
    if (JSON.stringify(this.st()) !== JSON.stringify(next)) {
      this.st.set(next);
      this.cdr.markForCheck();
    }
  }

  protected onInput(): void {
    const root = this.root();
    if (!root) return;
    tngEnsureBlocks(root);
    this.sync();
    this.snapshot(true);
    this.refreshState();
    this.positionFrame();
  }

  private announce(text: string): void {
    this.status.set(text);
    if (this.statusTimer) clearTimeout(this.statusTimer);
    this.statusTimer = setTimeout(() => {
      this.status.set('');
      this.cdr.markForCheck();
    }, 4000);
    this.cdr.markForCheck();
  }

  private remaining(): number {
    const max = this.maxLength();
    if (!(max > 0)) return Infinity;
    const root = this.root();
    const r = root ? tngSelectionRange(root) : null;
    const selected = r && !r.collapsed ? r.toString().replace(/\n/g, '').length : 0;
    return Math.max(0, max - this.charCount() + selected);
  }

  protected onBeforeInput(e: Event): void {
    const ev = e as InputEvent;
    const root = this.root();
    if (!root || this.locked()) return;
    const type = ev.inputType;
    switch (type) {
      case 'historyUndo':
        e.preventDefault();
        this.undo();
        return;
      case 'historyRedo':
        e.preventDefault();
        this.redo();
        return;
      case 'formatBold': e.preventDefault(); this.toggle('strong'); return;
      case 'formatItalic': e.preventDefault(); this.toggle('em'); return;
      case 'formatUnderline': e.preventDefault(); this.toggle('u'); return;
      case 'formatStrikeThrough': e.preventDefault(); this.toggle('s'); return;
      case 'insertParagraph':
      case 'insertLineBreak':
        e.preventDefault();
        if (this.maxLength() > 0 && this.remaining() <= 0) {
          this.announce(this.label('limitReached'));
          return;
        }
        this.run(() => {
          if (type === 'insertParagraph' && this.markdownShortcuts() && tngMarkdownFence(root)) return true;
          return tngEnter(root, type === 'insertLineBreak');
        });
        return;
    }
    if (type === 'insertText') {
      if (this.maxLength() > 0 && this.remaining() <= 0) {
        e.preventDefault();
        this.announce(this.label('limitReached'));
        return;
      }
      if (this.markdownShortcuts()) {
        if (ev.data === ' ' && tngMarkdownSpace(root)) {
          e.preventDefault();
          this.afterChange(false);
        } else if (ev.data === '`' && tngMarkdownBacktick(root)) {
          e.preventDefault();
          this.afterChange(false);
        }
      }
    }
  }

  protected onKeydown(e: KeyboardEvent): void {
    const root = this.root();
    if (!root || this.locked()) return;
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (mod && !e.altKey) {
      if (key === 'b') return this.shortcut(e, () => this.toggle('strong'));
      if (key === 'i') return this.shortcut(e, () => this.toggle('em'));
      if (key === 'u') return this.shortcut(e, () => this.toggle('u'));
      if (key === 'x' && e.shiftKey) return this.shortcut(e, () => this.toggle('s'));
      if (key === 'k') return this.shortcut(e, () => this.openLink());
      if (key === 'z') return this.shortcut(e, () => (e.shiftKey ? this.redo() : this.undo()));
      if (key === 'y') return this.shortcut(e, () => this.redo());
      if (key === 'v' && e.shiftKey) {
        // Paste as plain text: the paste event that follows reads text/plain only.
        this.plainNext = true;
        setTimeout(() => (this.plainNext = false), 800);
        return;
      }
    }
    if (e.altKey && e.key === 'F10') {
      e.preventDefault();
      this.host.nativeElement.querySelector<HTMLElement>('.tng-rte__toolbar [data-rte-item][tabindex="0"]')?.focus();
      return;
    }
    if (e.key === 'Tab' && !mod && !e.altKey) {
      const r = tngSelectionRange(root);
      const block = r ? tngLeafBlock(r.startContainer, root) : null;
      if (block?.tagName === 'LI') {
        e.preventDefault();
        this.run(() => (e.shiftKey ? tngOutdent(root) : tngIndent(root)));
      } else if (tngInTable(root)) {
        e.preventDefault();
        this.run(() => tngTableTab(root, e.shiftKey));
      }
      return;
    }
    if (e.key === 'Backspace' && !mod && !e.shiftKey && !e.altKey) {
      const r = tngSelectionRange(root);
      if (r?.collapsed && tngBackspaceAtStart(root)) {
        e.preventDefault();
        this.afterChange(false);
      }
    }
  }

  private shortcut(e: Event, fn: () => void): void {
    e.preventDefault();
    fn();
  }

  // ---- image selection frame ------------------------------------------------------------------------------------------------------

  /** Selects an image (or clears the selection with null) and shows its frame and tools. */
  protected selectImage(img: HTMLImageElement | null): void {
    if (img && (!this.imageTools() || this.locked() || this.view() === 'source')) img = null;
    if (img === this.selectedImg) {
      this.positionFrame();
      return;
    }
    this.selectedImg = img;
    this.drag = null;
    this.syncImageState();
    this.positionFrame();
    this.imageSelect.emit(img);
    if (img) this.announce(this.label('imageSelected'));
  }

  private syncImageState(): void {
    const img = this.selectedImg;
    const root = this.root();
    if (!img || !root) return;
    this.imgWidth.set(tngImageWidth(img));
    this.imgAlt.set(img.getAttribute('alt') ?? '');
    this.imgAlign.set(tngImageAlign(img, root));
  }

  /** Content width of the editing area in px. */
  private contentWidth(): number {
    const root = this.root();
    if (!root) return 0;
    const cs = this.browser ? getComputedStyle(root) : null;
    const pad = cs ? (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) : 0;
    return Math.max(0, root.clientWidth - pad);
  }

  protected imageMaxNow(): number {
    const cap = this.maxImageWidth();
    const area = this.contentWidth();
    return Math.max(TNG_RTE_IMAGE_MIN_WIDTH, cap > 0 ? (area > 0 ? Math.min(cap, Math.max(area, TNG_RTE_IMAGE_MIN_WIDTH)) : cap) : area || 4000);
  }

  /** Places the frame, handle and tools bar over the selected image; hides them when the image is gone or scrolled out of view. */
  protected positionFrame(): void {
    const img = this.selectedImg;
    const root = this.root();
    const body = root?.parentElement ?? null;
    if (!img || !root || !body || !this.browser) {
      if (this.frame() !== null) this.frame.set(null);
      return;
    }
    if (!img.isConnected || !root.contains(img)) {
      this.selectedImg = null;
      this.frame.set(null);
      this.imageSelect.emit(null);
      return;
    }
    const ir = img.getBoundingClientRect();
    const br = body.getBoundingClientRect();
    const sr = root.getBoundingClientRect();
    if (ir.bottom <= sr.top || ir.top >= sr.bottom || sr.width === 0) {
      if (this.frame() !== null) this.frame.set(null);
      return;
    }
    const top = ir.top - br.top;
    const left = ir.left - br.left;
    const bar = this.host.nativeElement.querySelector<HTMLElement>('.tng-rte__imgbar');
    const barH = bar?.offsetHeight || 48;
    const barW = bar?.offsetWidth || 0;
    let barTop = top + ir.height + 6;
    if (barTop + barH > br.height) barTop = top - barH - 6 >= 0 ? top - barH - 6 : Math.max(0, br.height - barH);
    const next: ImageFrame = {
      top: Math.round(top * 10) / 10,
      left: Math.round(left * 10) / 10,
      width: Math.round(ir.width * 10) / 10,
      height: Math.round(ir.height * 10) / 10,
      barTop: Math.round(barTop),
    };
    if (barW && next.left + barW > br.width) next.left = Math.max(0, br.width - barW);
    const cur = this.frame();
    if (!cur || cur.top !== next.top || cur.left !== next.left || cur.width !== next.width || cur.height !== next.height || cur.barTop !== next.barTop) this.frame.set(next);
  }

  private imageOp(fn: (img: HTMLImageElement, root: HTMLElement) => boolean): void {
    const img = this.selectedImg;
    const root = this.root();
    if (!img || !root || this.locked() || !img.isConnected) return;
    if (fn(img, root) === false) return;
    this.afterChange(false);
    this.syncImageState();
    this.positionFrame();
  }

  /** Sets the width of the selected image in px (clamped to the allowed range). */
  protected setWidthFrom(raw: string | number): void {
    const w = Number(raw);
    if (!Number.isFinite(w) || w <= 0) {
      this.syncImageState();
      return;
    }
    this.imageOp((img) => tngSetImageWidth(img, w, this.imageMaxNow()));
  }

  /** Sets the width of the selected image to a percentage of the editing area. */
  protected setWidthPercent(p: number): void {
    const area = this.contentWidth() || this.imageMaxNow();
    this.imageOp((img) => tngSetImageWidth(img, (area * p) / 100, this.imageMaxNow()));
  }

  protected setAlign(a: TngRteImageAlign): void {
    this.imageOp((img, root) => tngSetImageAlign(img, root, a));
  }

  protected setAlt(v: string): void {
    this.imageOp((img) => tngSetImageAlt(img, v));
  }

  protected moveImage(dir: -1 | 1): void {
    this.imageOp((img, root) => tngMoveImage(img, root, dir));
  }

  protected removeImage(): void {
    this.imageOp((img, root) => tngRemoveImage(img, root));
    this.selectImage(null);
    this.announce(this.label('imageRemoved'));
    this.focus();
  }

  protected handleDown(e: PointerEvent): void {
    const img = this.selectedImg;
    if (!img || this.locked() || e.button > 0) return;
    e.preventDefault();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    } catch {
      /* no pointer capture: the drag still follows moves over the handle */
    }
    this.drag = { x: e.clientX, width: tngImageWidth(img), id: e.pointerId };
  }

  protected handleMove(e: PointerEvent): void {
    const img = this.selectedImg;
    if (!this.drag || !img || e.pointerId !== this.drag.id) return;
    tngSetImageWidth(img, this.drag.width + (e.clientX - this.drag.x), this.imageMaxNow());
    this.syncImageState();
    this.positionFrame();
  }

  protected handleUp(e: PointerEvent): void {
    if (!this.drag || e.pointerId !== this.drag.id) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    } catch {
      /* already released */
    }
    this.drag = null;
    this.afterChange(false);
    this.syncImageState();
  }

  protected handleKey(e: KeyboardEvent): void {
    const img = this.selectedImg;
    if (!img) return;
    const step = e.shiftKey ? 1 : 10;
    const cur = tngImageWidth(img);
    let w = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') w = cur + step;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') w = cur - step;
    else if (e.key === 'Home') w = TNG_RTE_IMAGE_MIN_WIDTH;
    else if (e.key === 'End') w = this.imageMaxNow();
    else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      this.removeImage();
      return;
    }
    if (w < 0) return;
    e.preventDefault();
    this.setWidthFrom(w);
  }

  protected imgBarKey(e: KeyboardEvent): void {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    this.selectImage(null);
    this.focus();
  }

  protected onSurfaceClick(e: MouseEvent): void {
    const target = e.target as HTMLElement;
    if (target.tagName === 'IMG') this.selectImage(target as HTMLImageElement);
    else if (this.selectedImg) this.selectImage(null);
    if (this.locked()) return;
    const li = (e.target as HTMLElement).closest('li');
    if (li && li.parentElement?.hasAttribute('data-task') && e.clientX - li.getBoundingClientRect().left < 28) {
      tngToggleTask(li);
      this.afterChange(false);
    }
  }

  protected onPaste(e: ClipboardEvent): void {
    const root = this.root();
    if (!root || this.locked()) return;
    const data = e.clipboardData;
    if (!data) return;
    const html = data.getData('text/html');
    const text = data.getData('text/plain');
    if (!html && !text) {
      const file = Array.from(data.files ?? []).find((f) => f.type.startsWith('image/'));
      if (file) {
        e.preventDefault();
        this.restoreSelection();
        void this.handleImageFile(file);
      }
      return;
    }
    e.preventDefault();
    const plain = this.plainNext || this.pasteAsPlainText() || !html;
    this.plainNext = false;
    this.restoreSelection();
    this.insertClipboard(plain ? '' : html, text);
  }

  /** Inserts pasted or dropped content: cleaned HTML, or plain text when `html` is empty. */
  private insertClipboard(html: string, text: string): void {
    const root = this.root();
    if (!root) return;
    const room = this.remaining();
    const opts = this.sanitizeOptions();
    this.run(() => {
      const inCode = tngBlockAt(root) === 'pre';
      const cleaned = html && !inCode ? tngCleanPastedHtml(html, opts) : '';
      const plainText = text.replace(/\r\n?/g, '\n');
      if (room !== Infinity && plainText.replace(/\n/g, '').length > room) {
        // Over the limit: only the plain text that still fits is inserted.
        this.announce(this.label('limitReached'));
        return room > 0 ? tngInsertText(root, plainText.slice(0, room)) : false;
      }
      if (cleaned) return tngInsertHtml(root, cleaned);
      if (!plainText.includes('\n') || inCode) return tngInsertText(root, plainText);
      return tngInsertHtml(root, tngTextToHtml(plainText));
    });
  }

  protected onDragOver(e: DragEvent): void {
    if (this.locked()) return;
    const t = e.dataTransfer;
    if (t && (t.types.includes('Files') || t.types.includes('text/html') || t.types.includes('text/plain'))) e.preventDefault();
  }

  protected onDrop(e: DragEvent): void {
    const root = this.root();
    const t = e.dataTransfer;
    if (!root || !t || this.locked()) return;
    e.preventDefault();
    this.caretFromPoint(e.clientX, e.clientY);
    const file = Array.from(t.files ?? []).find((f) => f.type.startsWith('image/'));
    if (file) {
      void this.handleImageFile(file);
      return;
    }
    const html = t.getData('text/html');
    const text = t.getData('text/plain');
    if (html || text) this.insertClipboard(this.pasteAsPlainText() ? '' : html, text);
  }

  private caretFromPoint(x: number, y: number): void {
    const root = this.root();
    if (!root) return;
    const d = this.doc as Document & {
      caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
      caretRangeFromPoint?: (x: number, y: number) => Range | null;
    };
    let range: Range | null = null;
    const pos = d.caretPositionFromPoint?.(x, y);
    if (pos) {
      range = d.createRange();
      range.setStart(pos.offsetNode, pos.offset);
      range.collapse(true);
    } else range = d.caretRangeFromPoint?.(x, y) ?? null;
    if (range && root.contains(range.startContainer)) tngSetSelection(root, range);
  }

  private openLink(): void {
    const root = this.root();
    if (!root || this.locked()) return;
    this.restoreSelection();
    const r = tngSelectionRange(root);
    if (r) this.lastRange = r.cloneRange();
    const ctx = tngLinkContext(root);
    this.linkUrl.set(ctx.href);
    this.linkText.set(ctx.text);
    this.linkNewTab.set(ctx.newTab);
    this.linkExisting.set(ctx.existing);
    this.openDialog('link');
  }

  private openImage(): void {
    if (this.locked()) return;
    this.restoreSelection();
    this.imageUrl.set('');
    this.imageAlt.set('');
    this.openDialog('image');
  }

  private openDialog(kind: 'link' | 'image'): void {
    const root = this.root();
    const sel = root ? tngSelectionRange(root) : null;
    if (sel) this.lastRange = sel.cloneRange();
    this.closePopups();
    this.dialogError.set('');
    const a = this.doc.activeElement as HTMLElement | null;
    this.dialogOpener = a && this.host.nativeElement.contains(a) && a !== this.root() ? a : null;
    this.dialog.set(kind);
    this.cdr.markForCheck();
    afterNextRender(() => this.dlgFirst()?.nativeElement.focus(), { injector: this.injector });
  }

  protected closeDialog(returnFocus: boolean): void {
    this.dialog.set(null);
    this.dialogError.set('');
    const o = this.dialogOpener;
    this.dialogOpener = null;
    if (!returnFocus) return;
    if (o?.isConnected) o.focus();
    else this.root()?.focus();
    const root = this.root();
    if (root && this.lastRange && root.contains(this.lastRange.commonAncestorContainer)) tngSetSelection(root, this.lastRange.cloneRange());
  }

  protected dialogKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.closeDialog(true);
    }
  }

  /** Turns what was typed into an address: adds https:// to a bare domain and mailto: to an e-mail address. */
  private normalizeUrl(raw: string): string {
    const v = raw.trim();
    if (!v) return '';
    if (/^[^\s@/:]+@[^\s@/:]+\.[^\s@/:]+$/.test(v)) return 'mailto:' + v;
    if (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?([/?#].*)?$/i.test(v) && !/^[a-z][a-z0-9+.-]*:/i.test(v)) return 'https://' + v;
    return v;
  }

  protected applyLink(e: Event): void {
    e.preventDefault();
    const root = this.root();
    if (!root) return;
    const href = tngSafeHtmlUrl(this.normalizeUrl(this.linkUrl()));
    if (!href || href === '#') {
      this.dialogError.set(this.label('linkInvalid'));
      return;
    }
    const text = this.linkText();
    const newTab = this.linkNewTab();
    this.dialog.set(null);
    this.dialogOpener = null;
    root.focus();
    if (this.lastRange && root.contains(this.lastRange.commonAncestorContainer)) tngSetSelection(root, this.lastRange.cloneRange());
    this.run(() => tngApplyLink(root, { href, text, newTab }));
  }

  protected removeLink(): void {
    const root = this.root();
    this.dialog.set(null);
    this.dialogOpener = null;
    root?.focus();
    if (root && this.lastRange && root.contains(this.lastRange.commonAncestorContainer)) tngSetSelection(root, this.lastRange.cloneRange());
    this.run(() => tngRemoveLink(this.root() as HTMLElement));
  }

  protected applyImage(e: Event): void {
    e.preventDefault();
    const ok = tngSafeHtmlUrl(this.imageUrl().trim(), ['http', 'https']);
    if (!ok) {
      this.dialogError.set(this.label('imageInvalid'));
      return;
    }
    this.closeDialog(true);
    this.insertImageUrl(ok, this.imageAlt());
  }

  protected onFilePicked(e: Event): void {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.closeDialog(true);
    void this.handleImageFile(file);
    input.value = '';
  }

  private insertImageUrl(src: string, alt: string, width?: number): void {
    const root = this.root();
    if (!root) return;
    const ok = /^data:/i.test(src) ? this.allowDataImages() : !!tngSafeHtmlUrl(src, ['http', 'https']);
    if (!ok) {
      this.imageError.emit(this.label('imageInvalid'));
      this.announce(this.label('imageFailed'));
      return;
    }
    this.run(() => {
      const img = tngInsertImage(root, src, alt);
      if (img && width && width > 0) tngSetImageWidth(img, width, this.maxImageWidth());
      return !!img;
    });
  }

  /** Emits `imageUpload`, then stores the file through `imageHandler` (or, if allowed, embeds it as a data URL) and inserts the image. */
  private async handleImageFile(file: File): Promise<void> {
    if (!file.type.startsWith('image/') || this.locked()) return;
    const root = this.root();
    const saved = root ? (tngSelectionRange(root)?.cloneRange() ?? this.lastRange) : null;
    this.imageUpload.emit(file);
    const restore = (): void => {
      if (root && saved && root.contains(saved.commonAncestorContainer)) tngSetSelection(root, saved.cloneRange());
    };
    const alt = file.name.replace(/\.[a-z0-9]+$/i, '');
    const handler = this.imageHandler();
    if (handler) {
      this.announce(this.label('uploading'));
      try {
        const res = await handler(file);
        this.status.set('');
        restore();
        if (res && typeof res === 'object') this.insertImageUrl(String(res.url ?? ''), res.alt ?? alt, res.width);
        else this.insertImageUrl(String(res ?? ''), alt);
      } catch {
        this.imageError.emit(this.label('imageFailed'));
        this.announce(this.label('imageFailed'));
      }
      return;
    }
    if (this.allowDataImages()) {
      if (file.size > this.maxImageBytes()) {
        this.imageError.emit(this.label('imageTooLarge'));
        this.announce(this.label('imageTooLarge'));
        return;
      }
      try {
        const url = await new Promise<string>((resolve, reject) => {
          const fr = new FileReader();
          fr.onload = () => resolve(String(fr.result));
          fr.onerror = () => reject(fr.error);
          fr.readAsDataURL(file);
        });
        restore();
        this.insertImageUrl(url, alt);
      } catch {
        this.imageError.emit(this.label('imageFailed'));
        this.announce(this.label('imageFailed'));
      }
      return;
    }
    this.imageError.emit(this.label('imageNotConfigured'));
    this.announce(this.label('imageNotConfigured'));
  }

  private pretty(html: string): string {
    return html
      .replace(/(<\/(?:p|h[1-6]|li|ul|ol|blockquote|pre|table|thead|tbody|tr)>|<hr>)/g, '$1\n')
      .replace(/(<(?:ul|ol|table|thead|tbody|tr|blockquote)(?:\s[^>]*)?>)/g, '$1\n')
      .trim();
  }

  protected setView(v: 'visual' | 'source'): void {
    if (this.view() === v) return;
    this.closePopups();
    this.closeDialog(false);
    this.selectImage(null);
    if (v === 'source') {
      this.sourceText.set(this.pretty(this.cleanHtml()));
      this.view.set('source');
    } else {
      this.view.set('visual');
      afterNextRender(() => this.refreshState(), { injector: this.injector });
    }
  }

  protected applySource(text: string): void {
    if (this.readonly() || this.isDisabled()) return;
    const clean = tngSanitizeHtml(text, this.sanitizeOptions());
    if (clean === this.cleanHtml()) return;
    this.setContent(clean, true);
  }

  protected viewKey(e: KeyboardEvent): void {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const next = this.view() === 'visual' ? 'source' : 'visual';
      this.setView(next);
      afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(`#${this.uid}-tab-${next}`)?.focus(), { injector: this.injector });
    }
  }
}
