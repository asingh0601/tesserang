import {
  booleanAttribute,
  afterNextRender,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  output,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, tngText } from '../i18n/i18n';

const KEEP = new Set([
  'p', 'br', 'b', 'strong', 'i', 'em', 'u', 's', 'ul', 'ol', 'li', 'a',
  'h1', 'h2', 'h3', 'h4', 'blockquote', 'code', 'pre', 'div',
]);
/** Elements removed together with everything inside them. */
const DROP = new Set(['script', 'style', 'iframe', 'object', 'embed', 'link', 'meta', 'template', 'svg', 'math', 'noscript', 'form', 'input', 'button', 'textarea', 'select', 'head', 'title']);
// A leading "/\" is read by browsers as "//" (protocol-relative), so both slashes are excluded after the first.
const SAFE_URL = /^(https?:|mailto:|tel:|#|\/(?![/\\]))/i;

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Reduces HTML to a small allow-list of tags. Attributes are removed except `href` on links (http, https, mailto,
 * tel, fragment and site-relative URLs only; links get `rel="noopener noreferrer"` and open in a new tab).
 * Unknown tags are unwrapped (their text stays); scripts, styles, frames and form controls are dropped entirely.
 */
function sanitizeBasicHtml(html: string | null | undefined): string {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') return escapeHtml(html.replace(/<[^>]*>/g, ''));
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  const out = doc.createElement('div');
  const walk = (from: Node, into: Node): void => {
    from.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        into.appendChild(doc.createTextNode(n.textContent ?? ''));
        return;
      }
      if (n.nodeType !== 1) return;
      const el = n as Element;
      const tag = el.tagName.toLowerCase();
      if (DROP.has(tag)) return;
      if (!KEEP.has(tag)) {
        walk(el, into);
        return;
      }
      const copy = doc.createElement(tag);
      if (tag === 'a') {
        const href = (el.getAttribute('href') ?? '').trim();
        if (SAFE_URL.test(href)) {
          copy.setAttribute('href', href);
          copy.setAttribute('rel', 'noopener noreferrer');
          copy.setAttribute('target', '_blank');
        }
      }
      walk(el, copy);
      into.appendChild(copy);
    });
  };
  walk(doc.body, out);
  return out.innerHTML;
}

export type TngEditorCommand =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'ul'
  | 'ol'
  | 'h2'
  | 'paragraph'
  | 'link'
  | 'unlink'
  | 'clear';

/**
 * A small rich-text editor on `contenteditable`. The model is an HTML string restricted to a safe tag allow-list;
 * pasted and written content is sanitised with a small built-in allow-list (the richer `tngSanitizeHtml` belongs to `tng-rich-text-editor`). Standard shortcuts (Ctrl+B, Ctrl+I, Ctrl+U) work.
 *
 * @example
 * ```html
 * <tng-editor [(ngModel)]="html" placeholder="Write something" />
 * ```
 */
@Component({
  selector: 'tng-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './editor.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngEditor), multi: true }],
  host: {
    class: 'tng-editor',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-fluid]': 'fluid()',
  },
  template: `
    <div class="tng-editor__toolbar" role="toolbar" [attr.aria-label]="tx().formatting" (mousedown)="keepSelection($event)">
      @for (b of buttons(); track b.cmd) {
        <button
          type="button"
          class="tng-editor__btn"
          [class.tng-editor__btn--on]="active().has(b.cmd)"
          [attr.aria-label]="b.label"
          [attr.title]="b.label"
          [attr.aria-pressed]="b.toggle ? active().has(b.cmd) : null"
          [disabled]="isDisabled()"
          (click)="run(b.cmd)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="b.icon" /></svg>
        </button>
      }
    </div>
    @if (linkOpen()) {
      <div class="tng-editor__link">
        <input
          #linkField
          class="tng-editor__link-input"
          type="url"
          placeholder="https://"
          [attr.aria-label]="tx().linkAddress"
          (keydown.enter)="applyLink(linkField.value); $event.preventDefault()"
          (keydown.escape)="closeLink()"
        />
        <button type="button" class="tng-editor__link-btn" (click)="applyLink(linkField.value)">{{ tx().apply }}</button>
        <button type="button" class="tng-editor__link-btn" (click)="closeLink()">{{ tx().cancel }}</button>
      </div>
    }
    <div
      #surface
      class="tng-editor__surface"
      role="textbox"
      aria-multiline="true"
      [attr.aria-label]="tx().ariaLabel"
      [attr.aria-disabled]="isDisabled() || null"
      [attr.aria-invalid]="invalid() || null"
      [attr.contenteditable]="isDisabled() || readonly() ? 'false' : 'true'"
      [attr.data-placeholder]="placeholder()"
      [style.min-height]="minHeight()"
      (input)="onInput()"
      (blur)="onTouched()"
      (paste)="onPaste($event)"
      (drop)="onDrop($event)"
      (keyup)="refreshState()"
      (mouseup)="refreshState()"
    ></div>
  `,
})
export class TngEditor implements ControlValueAccessor {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly surface = viewChild.required<ElementRef<HTMLElement>>('surface');
  private readonly surfaceOpt = viewChild<ElementRef<HTMLElement>>('surface');

  constructor() {
    afterNextRender(() => this.paint());
  }

  /** Placeholder text shown while the editor is empty. */
  readonly placeholder = input('');
  /** Accessible name of the editing area. */
  readonly ariaLabel = input('Rich text editor');
  /** Minimum CSS height of the editing area. */
  readonly minHeight = input('10rem');
  /** Makes the control read-only: the value shows but cannot be changed. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the control so it cannot be focused or changed. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Stretches the control to the full width of its container. */
  readonly fluid = input(true, { transform: booleanAttribute });

  /** Fires with the sanitised HTML after every edit. */
  readonly changed = output<string>();

  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly active = signal<ReadonlySet<TngEditorCommand>>(new Set());
  protected readonly linkOpen = signal(false);

  private onModelChange: (v: string) => void = () => {};
  protected onTouched: () => void = () => {};
  private pending = '';
  private saved: Range | null = null;
  private rendered = false;

  private readonly i18n = inject(TngI18n);
  protected readonly tx = computed(() => {
    const T = (key: string, value: string | undefined, fallback: string) => tngText(this.i18n, 'tng.editor.' + key, value, fallback);
    return {
      formatting: T('formatting', undefined, 'Formatting'),
      linkAddress: T('linkAddress', undefined, 'Link address'),
      apply: T('apply', undefined, 'Apply'),
      cancel: T('cancel', undefined, 'Cancel'),
      ariaLabel: T('ariaLabel', this.ariaLabel(), 'Rich text editor'),
    };
  });

  protected readonly buttons = computed<{ cmd: TngEditorCommand; label: string; icon: string; toggle: boolean }[]>(() => {
    const L = (key: string, fallback: string) => tngText(this.i18n, 'tng.editor.' + key, undefined, fallback);
    return [
      { cmd: 'bold', label: L('bold', 'Bold'), toggle: true, icon: 'M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z' },
      { cmd: 'italic', label: L('italic', 'Italic'), toggle: true, icon: 'M10 5h8M6 19h8M14 5l-4 14' },
      { cmd: 'underline', label: L('underline', 'Underline'), toggle: true, icon: 'M7 4v7a5 5 0 0 0 10 0V4M5 20h14' },
      { cmd: 'h2', label: L('heading', 'Heading'), toggle: true, icon: 'M5 5v14M15 5v14M5 12h10M19 8v8' },
      { cmd: 'ul', label: L('bulletedList', 'Bulleted list'), toggle: true, icon: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01' },
      { cmd: 'ol', label: L('numberedList', 'Numbered list'), toggle: true, icon: 'M10 6h10M10 12h10M10 18h10M4 5l1.5-1v4M4 14.5c.5-1 2.5-1 2.5.5S4 17 4 18h3' },
      { cmd: 'link', label: L('link', 'Link'), toggle: false, icon: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1' },
      { cmd: 'unlink', label: L('removeLink', 'Remove link'), toggle: false, icon: 'M9 9l6 6M15 9l-6 6' },
      { cmd: 'clear', label: L('clearFormatting', 'Clear formatting'), toggle: false, icon: 'M5 5h14M12 5v14M8 19h8M4 4l16 16' },
    ];
  });

  writeValue(v: unknown): void {
    this.pending = sanitizeBasicHtml(typeof v === 'string' ? v : '');
    this.paint();
    this.cdr.markForCheck();
  }
  private paint(): void {
    const el = this.surfaceOpt()?.nativeElement;
    if (!el) return; // the view is not created yet; the first render paints
    if (el.innerHTML !== this.pending) el.innerHTML = this.pending;
    this.rendered = true;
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

  /** Returns the current sanitised HTML. */
  getHtml(): string {
    return this.rendered ? sanitizeBasicHtml(this.surface().nativeElement.innerHTML) : this.pending;
  }

  focus(): void {
    this.surface().nativeElement.focus();
  }

  protected keepSelection(e: MouseEvent): void {
    // Keep the caret in the editing surface when a toolbar button is pressed; the link field needs real focus.
    if (!(e.target as HTMLElement).closest('input')) e.preventDefault();
  }

  protected onInput(): void {
    const html = this.surface().nativeElement.innerHTML;
    const clean = html === '<br>' ? '' : sanitizeBasicHtml(html);
    this.onModelChange(clean);
    this.changed.emit(clean);
    this.refreshState();
  }

  protected onPaste(e: ClipboardEvent): void {
    if (this.isDisabled() || this.readonly()) return;
    const data = e.clipboardData;
    if (!data) return;
    e.preventDefault();
    const html = data.getData('text/html');
    const doc = this.surface().nativeElement.ownerDocument;
    if (html) doc.execCommand('insertHTML', false, sanitizeBasicHtml(html));
    else doc.execCommand('insertText', false, data.getData('text/plain'));
  }

  /** Dropped HTML would bypass the paste filter, so it is sanitised the same way. */
  protected onDrop(e: DragEvent): void {
    if (this.isDisabled() || this.readonly()) return;
    const data = e.dataTransfer;
    if (!data) return;
    e.preventDefault();
    const html = data.getData('text/html');
    const doc = this.surface().nativeElement.ownerDocument;
    const caret = (doc as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null; caretRangeFromPoint?: (x: number, y: number) => Range | null });
    const sel = doc.getSelection();
    if (sel) {
      const pos = caret.caretPositionFromPoint?.(e.clientX, e.clientY);
      let range: Range | null = null;
      if (pos) {
        range = doc.createRange();
        range.setStart(pos.offsetNode, pos.offset);
      } else range = caret.caretRangeFromPoint?.(e.clientX, e.clientY) ?? null;
      if (range && this.surface().nativeElement.contains(range.startContainer)) {
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
    if (html) doc.execCommand('insertHTML', false, sanitizeBasicHtml(html));
    else doc.execCommand('insertText', false, data.getData('text/plain'));
  }

  private exec(command: string, value?: string): void {
    this.surface().nativeElement.ownerDocument.execCommand(command, false, value);
    this.onInput();
  }

  protected run(cmd: TngEditorCommand): void {
    if (this.isDisabled() || this.readonly()) return;
    const el = this.surface().nativeElement;
    if (el.ownerDocument.activeElement !== el && !this.linkOpen()) el.focus();
    switch (cmd) {
      case 'bold':
      case 'italic':
      case 'underline':
        this.exec(cmd);
        break;
      case 'ul':
        this.exec('insertUnorderedList');
        break;
      case 'ol':
        this.exec('insertOrderedList');
        break;
      case 'h2':
        this.exec('formatBlock', this.active().has('h2') ? 'p' : 'h2');
        break;
      case 'paragraph':
        this.exec('formatBlock', 'p');
        break;
      case 'unlink':
        this.exec('unlink');
        break;
      case 'clear':
        this.exec('removeFormat');
        this.exec('formatBlock', 'p');
        break;
      case 'link': {
        const sel = el.ownerDocument.getSelection();
        this.saved = sel && sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
        this.linkOpen.set(true);
        queueMicrotask(() => el.parentElement?.querySelector<HTMLInputElement>('.tng-editor__link-input')?.focus());
        break;
      }
    }
  }

  protected applyLink(url: string): void {
    const el = this.surface().nativeElement;
    const href = url.trim();
    this.closeLink();
    if (!SAFE_URL.test(href)) return;
    el.focus();
    const sel = el.ownerDocument.getSelection();
    if (sel && this.saved) {
      sel.removeAllRanges();
      sel.addRange(this.saved);
    }
    if (sel && sel.isCollapsed) el.ownerDocument.execCommand('insertText', false, href);
    if (sel && sel.isCollapsed) return this.onInput();
    this.exec('createLink', href);
    // Re-run the allow-list so the new anchor gets rel/target.
    el.innerHTML = sanitizeBasicHtml(el.innerHTML);
    this.onInput();
  }

  protected closeLink(): void {
    this.linkOpen.set(false);
    this.surface().nativeElement.focus();
  }

  protected refreshState(): void {
    const doc = this.surface().nativeElement.ownerDocument;
    const el = this.surface().nativeElement;
    const sel = doc.getSelection();
    const next = new Set<TngEditorCommand>();
    if (sel && sel.anchorNode && el.contains(sel.anchorNode)) {
      const q = (c: string) => {
        try {
          return doc.queryCommandState(c);
        } catch {
          return false;
        }
      };
      if (q('bold')) next.add('bold');
      if (q('italic')) next.add('italic');
      if (q('underline')) next.add('underline');
      if (q('insertUnorderedList')) next.add('ul');
      if (q('insertOrderedList')) next.add('ol');
      const node = sel.anchorNode.nodeType === 1 ? (sel.anchorNode as Element) : sel.anchorNode.parentElement;
      if (node?.closest('h2')) next.add('h2');
    }
    this.active.set(next);
  }
}
