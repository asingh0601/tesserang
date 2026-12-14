import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, tngText, tngUid } from 'tesserang';
import { tngParseMarkdown, tngRenderMarkdown } from './markdown-parser';
import {
  tngMdCode,
  tngMdCodeBlock,
  tngMdCounts,
  TngMdEdit,
  tngMdEnter,
  tngMdIndent,
  tngMdInList,
  tngMdLines,
  tngMdLink,
  tngMdRule,
  tngMdTable,
  tngMdWrap,
} from './markdown-edit';

export * from './markdown-parser';
export * from './markdown-edit';

/** Which panes the editor shows. */
export type TngMarkdownView = 'split' | 'write' | 'preview';

/** Every visible or spoken text of the editor; pass a partial object to translate it. */
export interface TngMarkdownLabels {
  toolbar: string;
  bold: string;
  italic: string;
  strike: string;
  heading: string;
  quote: string;
  code: string;
  codeBlock: string;
  link: string;
  bullet: string;
  numbered: string;
  task: string;
  table: string;
  rule: string;
  undo: string;
  redo: string;
  views: string;
  write: string;
  split: string;
  preview: string;
  previewRegion: string;
  previewEmpty: string;
  words: string;
  characters: string;
}

/** The English labels used when none are given. */
export const TNG_MARKDOWN_LABELS: TngMarkdownLabels = {
  toolbar: 'Formatting',
  bold: 'Bold',
  italic: 'Italic',
  strike: 'Strikethrough',
  heading: 'Heading',
  quote: 'Quote',
  code: 'Code',
  codeBlock: 'Code block',
  link: 'Link',
  bullet: 'Bulleted list',
  numbered: 'Numbered list',
  task: 'Task list',
  table: 'Insert table',
  rule: 'Horizontal rule',
  undo: 'Undo',
  redo: 'Redo',
  views: 'View',
  write: 'Write',
  split: 'Split',
  preview: 'Preview',
  previewRegion: 'Preview',
  previewEmpty: 'Nothing to preview.',
  words: 'words',
  characters: 'characters',
};

type ToolId =
  | 'bold'
  | 'italic'
  | 'strike'
  | 'heading'
  | 'quote'
  | 'code'
  | 'codeBlock'
  | 'link'
  | 'bullet'
  | 'numbered'
  | 'task'
  | 'table'
  | 'rule'
  | 'undo'
  | 'redo';

interface Tool {
  id: ToolId;
  sep: boolean;
  path: string;
  hint?: string;
}

const TOOLS: Tool[] = [
  { id: 'bold', sep: false, path: '', hint: 'B' },
  { id: 'italic', sep: false, path: '', hint: 'I' },
  { id: 'strike', sep: false, path: '' },
  { id: 'heading', sep: true, path: 'M6 4v16M18 4v16M6 12h12' },
  { id: 'quote', sep: false, path: 'M5 6v12M9 8h10M9 12h10M9 16h6' },
  { id: 'code', sep: false, path: 'M8 7l-5 5 5 5M16 7l5 5-5 5' },
  { id: 'codeBlock', sep: false, path: 'M4 4h16v16H4zM9 9l-2 3 2 3M15 9l2 3-2 3' },
  { id: 'link', sep: true, path: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', hint: 'K' },
  { id: 'bullet', sep: true, path: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01' },
  { id: 'numbered', sep: false, path: 'M10 6h10M10 12h10M10 18h10M4 5l1-1v5M3.5 14h2.2l-2.2 3h2.5' },
  { id: 'task', sep: false, path: 'M4 4h6v6H4zM5.5 7l1.2 1.2L8.8 6M13 7h7M4 14h6v6H4zM13 17h7' },
  { id: 'table', sep: true, path: 'M3 5h18v14H3zM3 10h18M3 15h18M9 5v14M15 5v14' },
  { id: 'rule', sep: false, path: 'M3 12h18M7 7h.01M12 7h.01M17 7h.01M7 17h.01M12 17h.01M17 17h.01' },
  { id: 'undo', sep: true, path: 'M3 7v6h6M3.5 13a8 8 0 1 1 2.3 5.6' },
  { id: 'redo', sep: false, path: 'M21 7v6h-6M20.5 13a8 8 0 1 0-2.3 5.6' },
];

/**
 * A Markdown editor: a formatting toolbar, a textarea and a live, safe preview (built from a parsed tree, never
 * `innerHTML`). It is a form control (`ngModel`, reactive forms, Signal Forms) whose value is the Markdown source.
 * Ctrl/Cmd+B, I and K format; Tab indents list items and Enter continues them.
 *
 * @example
 * ```html
 * <tng-markdown-editor label="Read only" [ngModel]="note" [readonly]="true" view="preview" />
 * ```
 */
@Component({
  selector: 'tng-markdown-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './markdown-editor.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngMarkdownEditor), multi: true }],
  host: {
    class: 'tng-markdown-editor',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[style.--tng-md-min-height]': 'minHeight()',
  },
  template: `
    @if (label()) {
      <label class="tng-md__label" [for]="textId">{{ label() }}</label>
    }
    <div class="tng-md__box">
      <div class="tng-md__bar">
        @if (toolbar()) {
          <div class="tng-md__tools" role="toolbar" [attr.aria-label]="L().toolbar" [attr.aria-controls]="textId" (keydown)="onToolbarKey($event)">
            @for (t of tools; track t.id; let i = $index) {
              @if (t.sep) {
                <span class="tng-md__sep" role="separator" aria-orientation="vertical"></span>
              }
              <button
                type="button"
                class="tng-md__tool"
                [attr.aria-label]="L()[t.id]"
                [attr.title]="title(t)"
                [attr.aria-keyshortcuts]="t.hint ? 'Control+' + t.hint + ' Meta+' + t.hint : null"
                [tabindex]="i === rove() ? 0 : -1"
                [disabled]="!canFormat()"
                (mousedown)="$event.preventDefault()"
                (focus)="rove.set(i)"
                (click)="run(t.id)"
              >
                @switch (t.id) {
                  @case ('bold') {
                    <span class="tng-md__glyph" aria-hidden="true"><b>B</b></span>
                  }
                  @case ('italic') {
                    <span class="tng-md__glyph" aria-hidden="true"><i>I</i></span>
                  }
                  @case ('strike') {
                    <span class="tng-md__glyph" aria-hidden="true"><s>S</s></span>
                  }
                  @default {
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="t.path" /></svg>
                  }
                }
              </button>
            }
          </div>
        }
        <div class="tng-md__views" role="group" [attr.aria-label]="L().views">
          <button type="button" class="tng-md__view" [attr.aria-pressed]="view() === 'write'" (click)="view.set('write')">{{ L().write }}</button>
          <button type="button" class="tng-md__view" [attr.aria-pressed]="view() === 'split'" (click)="view.set('split')">{{ L().split }}</button>
          <button type="button" class="tng-md__view" [attr.aria-pressed]="view() === 'preview'" (click)="view.set('preview')">{{ L().preview }}</button>
        </div>
      </div>
      <div class="tng-md__panes" [attr.data-view]="view()">
        <textarea
          #ta
          class="tng-md__input"
          [class.tng-md__off]="view() === 'preview'"
          [id]="textId"
          [value]="value()"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [attr.placeholder]="placeholder() || null"
          [attr.maxlength]="maxLength() > 0 ? maxLength() : null"
          [attr.aria-label]="label() ? null : ariaLabel() || null"
          [attr.aria-invalid]="invalid() ? 'true' : null"
          spellcheck="true"
          (input)="onInput()"
          (keydown)="onKey($event)"
          (blur)="onBlur()"
          (scroll)="onScroll()"
        ></textarea>
        <div
          #pv
          class="tng-md__preview"
          [class.tng-md__off]="view() === 'write'"
          role="region"
          tabindex="0"
          [attr.aria-label]="L().previewRegion"
        ></div>
      </div>
      <div class="tng-md__foot" aria-live="off">
        <span class="tng-md__count" [class.tng-md__count--max]="maxLength() > 0 && counts().chars >= maxLength()">
          {{ counts().words }} {{ L().words }} · {{ counts().chars }}{{ maxLength() > 0 ? ' / ' + maxLength() : '' }} {{ L().characters }}
        </span>
      </div>
    </div>
  `,
})
export class TngMarkdownEditor implements ControlValueAccessor {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Visible label above the editor; it names the textarea. */
  readonly label = input('');
  /** Accessible name of the textarea when there is no visible label. */
  readonly ariaLabel = input('');
  /** Hint shown while the editor is empty. */
  readonly placeholder = input('');
  /** Which panes show: `split`, `write` or `preview`. Two-way bindable. */
  readonly view = model<TngMarkdownView>('split');
  /** Shows the formatting toolbar. */
  readonly toolbar = input(true, { transform: booleanAttribute });
  /** Smallest height of the writing and preview panes, as a CSS length. */
  readonly minHeight = input('16rem');
  /** Longest allowed text in characters; 0 means no limit. */
  readonly maxLength = input(0, { transform: numberAttribute });
  /** Keeps the preview scrolled to the same place as the textarea in the split view. */
  readonly scrollSync = input(true, { transform: booleanAttribute });
  /** Disables the editor. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Lets the user read and select but not change the text. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Texts of the toolbar, view switch, preview and counter; give only the ones to change. */
  readonly labels = input<Partial<TngMarkdownLabels>>({});

  /** Emits the new source after the user edits the text. */
  readonly changed = output<string>();

  protected readonly tools = TOOLS;
  protected readonly textId = tngUid('tng-md');
  protected readonly value = signal('');
  protected readonly rove = signal(0);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly canFormat = computed(() => !this.isDisabled() && !this.readonly() && this.view() !== 'preview');
  private readonly i18n = inject(TngI18n);
  protected readonly L = computed<TngMarkdownLabels>(() => {
    const user = this.labels();
    const out = { ...TNG_MARKDOWN_LABELS } as Record<string, string>;
    for (const k of Object.keys(TNG_MARKDOWN_LABELS) as (keyof TngMarkdownLabels)[]) {
      out[k] = tngText(this.i18n, `tng.markdownEditor.labels.${k}`, user[k], TNG_MARKDOWN_LABELS[k]);
    }
    return out as unknown as TngMarkdownLabels;
  });
  protected readonly counts = computed(() => tngMdCounts(this.value()));

  private readonly ta = viewChild.required<ElementRef<HTMLTextAreaElement>>('ta');
  private readonly pv = viewChild.required<ElementRef<HTMLElement>>('pv');

  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    effect(() => {
      const view = this.view();
      const src = this.value();
      const empty = this.L().previewEmpty;
      const host = this.pv().nativeElement;
      if (!this.browser || view === 'write') return;
      if (!src.trim()) {
        host.textContent = '';
        const p = this.doc.createElement('p');
        p.className = 'tng-md__empty';
        p.textContent = empty;
        host.appendChild(p);
        return;
      }
      tngRenderMarkdown(this.doc, tngParseMarkdown(src), host);
    });
  }

  /** Moves focus into the textarea. */
  focus(): void {
    this.ta().nativeElement.focus();
  }

  writeValue(v: string | null): void {
    this.value.set(v ?? '');
  }
  registerOnChange(fn: (v: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }

  protected title(t: Tool): string {
    return this.L()[t.id] + (t.hint ? ` (Ctrl+${t.hint})` : '');
  }

  protected onBlur(): void {
    this.onTouched();
  }

  protected onInput(): void {
    const el = this.ta().nativeElement;
    let v = el.value;
    const max = this.maxLength();
    if (max > 0 && v.length > max) {
      v = v.slice(0, max);
      el.value = v;
    }
    this.value.set(v);
    this.onChange(v);
    this.changed.emit(v);
  }

  protected onScroll(): void {
    if (!this.scrollSync() || this.view() !== 'split') return;
    const a = this.ta().nativeElement;
    const b = this.pv().nativeElement;
    const range = a.scrollHeight - a.clientHeight;
    if (range <= 0) return;
    b.scrollTop = (a.scrollTop / range) * (b.scrollHeight - b.clientHeight);
  }

  protected onKey(e: KeyboardEvent): void {
    if (e.isComposing || !this.canFormat()) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (mod && !e.altKey && !e.shiftKey && (k === 'b' || k === 'i' || k === 'k')) {
      e.preventDefault();
      this.run(k === 'b' ? 'bold' : k === 'i' ? 'italic' : 'link');
      return;
    }
    const el = this.ta().nativeElement;
    if (e.key === 'Tab' && !mod && !e.altKey) {
      if (!tngMdInList(el.value, el.selectionStart)) return;
      const edit = tngMdIndent(el.value, el.selectionStart, el.selectionEnd, e.shiftKey);
      if (edit) {
        e.preventDefault();
        this.apply(edit);
      }
      return;
    }
    if (e.key === 'Enter' && !mod && !e.shiftKey && !e.altKey) {
      const edit = tngMdEnter(el.value, el.selectionStart, el.selectionEnd);
      if (edit) {
        e.preventDefault();
        this.apply(edit);
      }
    }
  }

  protected onToolbarKey(e: KeyboardEvent): void {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    const buttons = Array.from(this.host.nativeElement.querySelectorAll<HTMLButtonElement>('.tng-md__tool:not(:disabled)'));
    if (!buttons.length) return;
    const cur = buttons.indexOf(this.doc.activeElement as HTMLButtonElement);
    let next: number;
    if (e.key === 'ArrowRight') next = (cur + 1) % buttons.length;
    else if (e.key === 'ArrowLeft') next = (cur - 1 + buttons.length) % buttons.length;
    else if (e.key === 'Home') next = 0;
    else next = buttons.length - 1;
    e.preventDefault();
    buttons[next].focus();
  }

  /** Runs one toolbar action on the current selection. */
  protected run(id: ToolId): void {
    if (!this.canFormat()) return;
    const el = this.ta().nativeElement;
    el.focus();
    if (id === 'undo' || id === 'redo') {
      this.exec(id);
      return;
    }
    const v = el.value;
    const s = el.selectionStart;
    const e = el.selectionEnd;
    let edit: TngMdEdit;
    switch (id) {
      case 'bold':
        edit = tngMdWrap(v, s, e, '**', '**', tngText(this.i18n, 'tng.markdownEditor.sample.bold', undefined, 'bold text'));
        break;
      case 'italic':
        edit = tngMdWrap(v, s, e, '_', '_', tngText(this.i18n, 'tng.markdownEditor.sample.italic', undefined, 'italic text'));
        break;
      case 'strike':
        edit = tngMdWrap(v, s, e, '~~', '~~', tngText(this.i18n, 'tng.markdownEditor.sample.strike', undefined, 'text'));
        break;
      case 'heading':
        edit = tngMdLines(v, s, e, 'heading');
        break;
      case 'quote':
        edit = tngMdLines(v, s, e, 'quote');
        break;
      case 'code':
        edit = tngMdCode(v, s, e);
        break;
      case 'codeBlock':
        edit = tngMdCodeBlock(v, s, e);
        break;
      case 'link':
        edit = tngMdLink(v, s, e);
        break;
      case 'bullet':
        edit = tngMdLines(v, s, e, 'bullet');
        break;
      case 'numbered':
        edit = tngMdLines(v, s, e, 'numbered');
        break;
      case 'task':
        edit = tngMdLines(v, s, e, 'task');
        break;
      case 'table':
        edit = tngMdTable(v, s, e);
        break;
      default:
        edit = tngMdRule(v, s, e);
    }
    this.apply(edit);
  }

  private exec(cmd: string, arg?: string): boolean {
    const d = this.doc as Document & { execCommand?: (c: string, ui?: boolean, v?: string) => boolean };
    try {
      return typeof d.execCommand === 'function' ? d.execCommand(cmd, false, arg) : false;
    } catch {
      return false;
    }
  }

  /** Applies an edit through the browser's editing command (so undo works), with a plain fallback. */
  private apply(edit: TngMdEdit): void {
    const el = this.ta().nativeElement;
    el.focus();
    el.setSelectionRange(edit.from, edit.to);
    let ok: boolean;
    if (edit.text === '') ok = edit.from === edit.to || this.exec('delete');
    else ok = this.exec('insertText', edit.text);
    if (!ok) {
      el.setRangeText(edit.text, edit.from, edit.to, 'end');
      this.onInput();
    }
    el.setSelectionRange(edit.selStart, edit.selEnd);
  }
}
