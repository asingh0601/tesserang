import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TngI18n, tngText } from 'tesserang';
import { TngEmailMergeMenu } from './email-merge-menu';
import { TngEmailInline, TngEmailMergeTag, TngEmailRichBlock, tngEmailNormalizeRich } from './email-model';
import { tngEmailSafeUrl } from './email-export';

/** Builds DOM nodes (text nodes and a small set of elements, never markup strings) for a rich text structure. */
export function tngEmailRenderRich(doc: Document, parent: HTMLElement, rich: TngEmailRichBlock[]): void {
  parent.textContent = '';
  const runs = (host: HTMLElement, items: TngEmailInline[]) => {
    for (const r of items) {
      let node: Node = doc.createTextNode(r.text);
      const wrap = (tag: string, attrs: Record<string, string> = {}) => {
        const el = doc.createElement(tag);
        for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
        el.appendChild(node);
        node = el;
      };
      if (r.bold) wrap('b');
      if (r.italic) wrap('i');
      if (r.underline) wrap('u');
      if (r.href) wrap('a', { href: r.href });
      host.appendChild(node);
    }
  };
  for (const b of rich) {
    if (b.kind === 'p') {
      const div = doc.createElement('div');
      runs(div, b.items[0] ?? []);
      if (!div.firstChild) div.appendChild(doc.createElement('br'));
      parent.appendChild(div);
    } else {
      const list = doc.createElement(b.kind);
      for (const it of b.items) {
        const li = doc.createElement('li');
        runs(li, it);
        if (!li.firstChild) li.appendChild(doc.createElement('br'));
        list.appendChild(li);
      }
      parent.appendChild(list);
    }
  }
}

interface Fmt {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  href?: string;
}

/**
 * Reads an editable region back into the structured rich text form. Only text, line breaks, bold, italic, underline,
 * links and lists survive; every other element is flattened to its text, so no markup is ever stored.
 */
export function tngEmailParseRich(root: Node): TngEmailRichBlock[] {
  const blocks: TngEmailRichBlock[] = [];
  let runs: TngEmailInline[] = [];

  const push = (out: TngEmailInline[], text: string, fmt: Fmt) => {
    if (!text) return;
    const last = out[out.length - 1];
    if (last && !!last.bold === !!fmt.bold && !!last.italic === !!fmt.italic && !!last.underline === !!fmt.underline && last.href === fmt.href) {
      last.text += text;
    } else {
      const r: TngEmailInline = { text };
      if (fmt.bold) r.bold = true;
      if (fmt.italic) r.italic = true;
      if (fmt.underline) r.underline = true;
      if (fmt.href) r.href = fmt.href;
      out.push(r);
    }
  };

  const inline = (node: Node, fmt: Fmt, out: TngEmailInline[]) => {
    if (node.nodeType === 3) {
      push(out, (node.nodeValue ?? '').replace(/ /g, ' ').replace(/[\r\n]+/g, ' '), fmt);
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    if (tag === 'br') {
      push(out, '\n', fmt);
      return;
    }
    const next: Fmt = { ...fmt };
    if (tag === 'b' || tag === 'strong') next.bold = true;
    if (tag === 'i' || tag === 'em') next.italic = true;
    if (tag === 'u') next.underline = true;
    if (tag === 'a') {
      const href = el.getAttribute('href');
      if (href) next.href = href;
    }
    const st = el.style;
    if (st) {
      const fw = st.fontWeight;
      if (fw === 'bold' || (fw && Number(fw) >= 600)) next.bold = true;
      if (st.fontStyle === 'italic') next.italic = true;
      if ((st.textDecorationLine || st.textDecoration || '').includes('underline')) next.underline = true;
    }
    el.childNodes.forEach((c) => inline(c, next, out));
  };

  const trimTrailingBreak = (r: TngEmailInline[]) => {
    const last = r[r.length - 1];
    if (last && last.text.endsWith('\n')) {
      last.text = last.text.replace(/\n+$/, '');
      if (!last.text) r.pop();
    }
    return r;
  };

  const flush = () => {
    const r = trimTrailingBreak(runs);
    if (r.length) blocks.push({ kind: 'p', items: [r] });
    runs = [];
  };

  const walk = (parent: Node) => {
    parent.childNodes.forEach((child) => {
      if (child.nodeType === 1) {
        const tag = (child as HTMLElement).tagName.toLowerCase();
        if (tag === 'ul' || tag === 'ol') {
          flush();
          const items: TngEmailInline[][] = [];
          child.childNodes.forEach((li) => {
            if (li.nodeType === 1 && (li as HTMLElement).tagName.toLowerCase() === 'li') {
              const r: TngEmailInline[] = [];
              li.childNodes.forEach((x) => inline(x, {}, r));
              items.push(trimTrailingBreak(r));
            }
          });
          if (items.length) blocks.push({ kind: tag, items });
          return;
        }
        if (tag === 'div' || tag === 'p') {
          flush();
          const hasBlock = Array.from(child.childNodes).some((n) => n.nodeType === 1 && ['ul', 'ol', 'div', 'p'].includes((n as HTMLElement).tagName.toLowerCase()));
          if (hasBlock) walk(child);
          else {
            child.childNodes.forEach((x) => inline(x, {}, runs));
            flush();
          }
          return;
        }
      }
      inline(child, {}, runs);
    });
  };
  walk(root);
  flush();
  return tngEmailNormalizeRich(blocks);
}

/**
 * The text editor of a text block: a small toolbar plus an editable region whose content is stored as structured data, not HTML.
 *
 * @example
 * ```html
 * <tng-email-rich-editor />
 * ```
 */
@Component({
  selector: 'tng-email-rich-editor',
  imports: [TngEmailMergeMenu],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-eb-rich', '(document:selectionchange)': 'onSelectionChange()' },
  template: `
    <div class="tng-eb-rich__bar" role="toolbar" [attr.aria-label]="text('textEditor')">
      <button type="button" class="tng-eb-rich__btn" [class.is-on]="state().bold" [attr.aria-pressed]="state().bold" [attr.aria-label]="text('bold')" [title]="text('bold')" (mousedown)="$event.preventDefault()" (click)="exec('bold')"><b aria-hidden="true">B</b></button>
      <button type="button" class="tng-eb-rich__btn" [class.is-on]="state().italic" [attr.aria-pressed]="state().italic" [attr.aria-label]="text('italic')" [title]="text('italic')" (mousedown)="$event.preventDefault()" (click)="exec('italic')"><i aria-hidden="true">I</i></button>
      <button type="button" class="tng-eb-rich__btn" [class.is-on]="state().underline" [attr.aria-pressed]="state().underline" [attr.aria-label]="text('underline')" [title]="text('underline')" (mousedown)="$event.preventDefault()" (click)="exec('underline')"><u aria-hidden="true">U</u></button>
      <button type="button" class="tng-eb-rich__btn" [class.is-on]="state().link" [attr.aria-pressed]="linkOpen()" [attr.aria-label]="text('link')" [title]="text('link')" (mousedown)="$event.preventDefault()" (click)="toggleLink()">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" /></svg>
      </button>
      <button type="button" class="tng-eb-rich__btn" [class.is-on]="state().ul" [attr.aria-pressed]="state().ul" [attr.aria-label]="text('bulletList')" [title]="text('bulletList')" (mousedown)="$event.preventDefault()" (click)="exec('insertUnorderedList')">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" /></svg>
      </button>
      <button type="button" class="tng-eb-rich__btn" [class.is-on]="state().ol" [attr.aria-pressed]="state().ol" [attr.aria-label]="text('numberList')" [title]="text('numberList')" (mousedown)="$event.preventDefault()" (click)="exec('insertOrderedList')">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M10 6h10M10 12h10M10 18h10M4 5l1.5-1v4M4 14h3l-3 3h3" /></svg>
      </button>
      <tng-email-merge-menu [tags]="mergeTags()" [label]="text('insertTag')" [emptyLabel]="text('noTags')" (picked)="insertText($event)" />
    </div>
    @if (linkOpen()) {
      <div class="tng-eb-rich__link">
        <input
          #linkInput
          type="text"
          class="tng-inputtext"
          inputmode="url"
          [attr.aria-label]="text('linkUrl')"
          [attr.aria-invalid]="linkError() ? 'true' : null"
          [placeholder]="text('linkUrl')"
          [value]="linkUrl()"
          (input)="linkUrl.set($any($event.target).value); linkError.set(false)"
          (keydown.enter)="$event.preventDefault(); applyLink()"
          (keydown.escape)="closeLink(true)"
        />
        <button type="button" class="tng-eb-rich__small" (click)="applyLink()">{{ text('applyLink') }}</button>
        <button type="button" class="tng-eb-rich__small" (click)="removeLink()">{{ text('removeLink') }}</button>
      </div>
    }
    <div
      #editor
      class="tng-eb-rich__ed"
      contenteditable="true"
      role="textbox"
      aria-multiline="true"
      [attr.aria-label]="text('textEditor')"
      spellcheck="true"
      (input)="onInput()"
      (blur)="onInput()"
      (paste)="onPaste($event)"
      (drop)="$event.preventDefault()"
    ></div>
  `,
})
export class TngEmailRichEditor {
  private readonly doc = inject(DOCUMENT);
  private readonly i18n = inject(TngI18n);
  private readonly editor = viewChild.required<ElementRef<HTMLElement>>('editor');
  private readonly linkInput = viewChild<ElementRef<HTMLInputElement>>('linkInput');
  private lastEmitted: TngEmailRichBlock[] | null = null;
  private saved: Range | null = null;
  private rendered = false;

  /** The rich text structure to edit. */
  readonly rich = input<TngEmailRichBlock[]>([]);
  /** Merge tags offered by the insert menu. */
  readonly mergeTags = input<readonly TngEmailMergeTag[]>([]);
  /** Texts of the editor (button names); missing keys fall back to English. */
  readonly labels = input<Record<string, string>>({});
  /** Emits the new structure after every edit. */
  readonly richChange = output<TngEmailRichBlock[]>();

  protected readonly linkOpen = signal(false);
  protected readonly linkUrl = signal('');
  protected readonly linkError = signal(false);
  protected readonly state = signal({ bold: false, italic: false, underline: false, link: false, ul: false, ol: false });

  private static readonly FALLBACK: Record<string, string> = {
    bold: 'Bold',
    italic: 'Italic',
    underline: 'Underline',
    link: 'Link',
    bulletList: 'Bulleted list',
    numberList: 'Numbered list',
    linkUrl: 'Link URL',
    applyLink: 'Apply link',
    removeLink: 'Remove link',
    textEditor: 'Text',
    insertTag: 'Insert merge tag',
    noTags: 'No merge tags available',
  };

  constructor() {
    afterNextRender(() => {
      this.render(this.rich());
      this.rendered = true;
    });
    effect(() => {
      const r = this.rich();
      untracked(() => {
        if (this.rendered && r !== this.lastEmitted) this.render(r);
      });
    });
    inject(DestroyRef).onDestroy(() => (this.saved = null));
  }

  protected text(key: string): string {
    return tngText(this.i18n, `tng.emailRichEditor.${key}`, this.labels()[key], TngEmailRichEditor.FALLBACK[key] ?? key);
  }

  private render(r: TngEmailRichBlock[]): void {
    tngEmailRenderRich(this.doc, this.editor().nativeElement, tngEmailNormalizeRich(r));
  }

  /** Puts the caret into the editable region. */
  focus(): void {
    this.editor().nativeElement.focus();
  }

  protected onInput(): void {
    const parsed = tngEmailParseRich(this.editor().nativeElement);
    this.lastEmitted = parsed;
    this.richChange.emit(parsed);
    this.updateState();
  }

  protected onPaste(e: ClipboardEvent): void {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain') ?? '';
    if (text) this.insertText(text.replace(/\r\n?/g, '\n'));
  }

  protected onSelectionChange(): void {
    const sel = this.doc.getSelection?.();
    const ed = this.editor().nativeElement;
    if (sel && sel.rangeCount && ed.contains(sel.anchorNode)) {
      this.saved = sel.getRangeAt(0).cloneRange();
      this.updateState();
    }
  }

  private updateState(): void {
    const q = (c: string) => {
      try {
        return this.doc.queryCommandState?.(c) ?? false;
      } catch {
        return false;
      }
    };
    const sel = this.doc.getSelection?.();
    let link = false;
    let node: Node | null = sel?.anchorNode ?? null;
    while (node && node !== this.editor().nativeElement) {
      if (node.nodeType === 1 && (node as HTMLElement).tagName.toLowerCase() === 'a') link = true;
      node = node.parentNode;
    }
    this.state.set({ bold: q('bold'), italic: q('italic'), underline: q('underline'), link, ul: q('insertUnorderedList'), ol: q('insertOrderedList') });
  }

  private restore(): void {
    const ed = this.editor().nativeElement;
    ed.focus();
    const sel = this.doc.getSelection?.();
    if (sel && this.saved && ed.contains(this.saved.commonAncestorContainer)) {
      sel.removeAllRanges();
      sel.addRange(this.saved);
    }
  }

  /** Runs a formatting command (bold, italic, underline, lists) on the selection. */
  exec(command: string, value?: string): void {
    this.restore();
    try {
      this.doc.execCommand?.('styleWithCSS', false, 'false');
      this.doc.execCommand?.(command, false, value);
    } catch {
      /* execCommand is not available in every environment */
    }
    this.onInput();
  }

  /** Inserts plain text (for example a merge tag) at the caret. */
  insertText(text: string): void {
    this.restore();
    let done = false;
    try {
      done = !!this.doc.execCommand?.('insertText', false, text);
    } catch {
      done = false;
    }
    if (!done) {
      const sel = this.doc.getSelection?.();
      const range = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
      const ed = this.editor().nativeElement;
      if (range && ed.contains(range.commonAncestorContainer)) {
        range.deleteContents();
        const node = this.doc.createTextNode(text);
        range.insertNode(node);
        range.setStartAfter(node);
        range.collapse(true);
        sel!.removeAllRanges();
        sel!.addRange(range);
      } else {
        ed.appendChild(this.doc.createTextNode(text));
      }
    }
    this.onInput();
  }

  protected toggleLink(): void {
    if (this.linkOpen()) {
      this.closeLink(true);
      return;
    }
    const sel = this.doc.getSelection?.();
    let href = '';
    let node: Node | null = sel?.anchorNode ?? null;
    while (node && node !== this.editor().nativeElement) {
      if (node.nodeType === 1 && (node as HTMLElement).tagName.toLowerCase() === 'a') href = (node as HTMLElement).getAttribute('href') ?? '';
      node = node.parentNode;
    }
    this.linkUrl.set(href || 'https://');
    this.linkError.set(false);
    this.linkOpen.set(true);
    queueMicrotask(() => this.linkInput()?.nativeElement.focus());
  }

  protected closeLink(refocus: boolean): void {
    this.linkOpen.set(false);
    if (refocus) this.restore();
  }

  protected applyLink(): void {
    const url = tngEmailSafeUrl(this.linkUrl(), this.mergeTags());
    if (!url) {
      this.linkError.set(true);
      return;
    }
    this.linkOpen.set(false);
    this.exec('createLink', url);
  }

  protected removeLink(): void {
    this.linkOpen.set(false);
    this.exec('unlink');
  }
}
