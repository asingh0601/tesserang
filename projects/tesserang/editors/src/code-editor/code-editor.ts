import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, tngText } from 'tesserang';
import {
  tngCodeBackspace,
  tngCodeEnter,
  tngCodeIndent,
  tngCodeLanguage,
  tngCodePosition,
  tngCodeTokenizeLine,
  tngCodeTypeChar,
  TngCodeEdit,
  TngCodeHistory,
  TngCodeLine,
} from './code-logic';
import {
  TNG_COMPLETION_TRIGGERS,
  tngCompletionApply,
  tngCompletionContext,
  tngCompletionFilter,
  TngCompletionAccepted,
  TngCompletionItem,
  TngCompletionKind,
  TngCompletionProvider,
  TngCompletionRanked,
} from './code-complete';

export * from './code-logic';
export * from './code-complete';

/** Texts of the code editor. Pass a partial object to `texts` to translate or reword. */
export interface TngCodeEditorTexts {
  label: string;
  escapeHint: string;
  tabReleased: string;
  suggestions: string;
  suggestionsOne: string;
  suggestionList: string;
}

/** English defaults of {@link TngCodeEditorTexts}. */
export const TNG_CODE_EDITOR_TEXTS: TngCodeEditorTexts = {
  label: 'Code editor',
  escapeHint: 'Tab inserts an indent. Press Escape, then Tab, to move focus out of the editor.',
  tabReleased: 'Tab now moves focus out of the editor',
  suggestions: '{count} suggestions. Use the up and down arrows to choose, Enter to accept, Escape to close.',
  suggestionsOne: '1 suggestion. Press Enter to accept, Escape to close.',
  suggestionList: 'Suggestions',
};

/** Where the caret is. */
export interface TngCodeCaret {
  /** 1-based line. */
  line: number;
  /** 1-based column. */
  column: number;
  /** Number of selected characters. */
  selected: number;
}

const PAD_Y = 8;
const PAD_X = 12;
const ROW_H = 28;
const MAX_ROWS = 8;
const DOC_H = 46;
const KIND_ICON: Record<TngCompletionKind, string> = { keyword: 'K', class: 'C', function: 'f', property: 'p', variable: 'v', snippet: 'S', tag: 'T', attribute: 'A' };

/** Column of the caret as drawn (a tab advances to the next multiple of `tab`). */
function visualColumn(before: string, tab = 4): number {
  let col = 0;
  for (let i = 0; i < before.length; i++) col += before[i] === '\t' ? tab - (col % tab) : 1;
  return col;
}
let uid = 0;

/**
 * A light code editor: a native textarea (caret, selection, IME and touch keyboards come for free) with a highlighted layer drawn behind its transparent text.
 * Only the lines in view are drawn, so 10,000 lines stay smooth. Lines do not wrap. Built-in highlighting for json, html, css, js, ts, sql, markdown and plain text.
 *
 * Keyboard: Tab and Shift+Tab indent and outdent, Escape then Tab leaves the editor (so keyboard users are never trapped),
 * Ctrl or Cmd with Z, Y or Shift+Z undo and redo, Enter keeps the indent, brackets and quotes close themselves.
 *
 * Autocomplete (opt in with `autoComplete`): a list under the caret filled from `completions` or a context-aware `completionProvider`. Arrow keys choose,
 * Enter or Tab accept, Escape closes, Ctrl+Space opens it by hand.
 *
 * @example
 * ```html
 * <tng-code-editor [(value)]="source" language="ts" height="20rem" ariaLabel="Script" />
 * ```
 */
@Component({
  selector: 'tng-code-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './code-editor.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngCodeEditor), multi: true }],
  host: {
    class: 'tng-code-editor',
    '[class.tng-code-editor--focused]': 'focused()',
    '[class.tng-code-editor--readonly]': 'isReadOnly()',
    '[class.tng-disabled]': 'isDisabled()',
    '[style.height]': 'height()',
    '[style.--tng-code-lh]': 'lineHeight() + "px"',
  },
  template: `
    @if (lineNumbers()) {
      <div class="tng-code-editor__gutter" aria-hidden="true" [style.width.ch]="gutterWidth()">
        <div class="tng-code-editor__gutter-lines" [style.transform]="gutterTransform()">
          @for (row of rows(); track row.n) {
            <div class="tng-code-editor__num" [class.tng-code-editor__num--current]="row.n === caretLine()">{{ row.n + 1 }}</div>
          }
        </div>
      </div>
    }
    <div class="tng-code-editor__main">
      @if (highlightLine() && focused() && !isReadOnly()) {
        <div class="tng-code-editor__current" aria-hidden="true" [style.transform]="currentTransform()"></div>
      }
      <div class="tng-code-editor__layer" aria-hidden="true" [style.transform]="layerTransform()">
        @for (row of rows(); track row.n) {
          <div class="tng-code-editor__line">@for (tk of row.tokens; track $index) {<span [class]="'tng-code-editor__t-' + tk.t">{{ tk.s }}</span>}</div>
        }
      </div>
      <textarea
        #ta
        class="tng-code-editor__input"
        wrap="off"
        spellcheck="false"
        autocomplete="off"
        autocapitalize="off"
        autocorrect="off"
        [attr.aria-label]="ariaLabel() || t().label"
        [attr.aria-describedby]="id + '-hint'"
        [attr.aria-readonly]="isReadOnly() ? true : null"
        [attr.placeholder]="placeholder() || null"
        [readOnly]="isReadOnly()"
        [disabled]="isDisabled()"
        [attr.role]="autoComplete() ? 'combobox' : null"
        [attr.aria-autocomplete]="autoComplete() ? 'list' : null"
        [attr.aria-haspopup]="autoComplete() ? 'listbox' : null"
        [attr.aria-expanded]="autoComplete() ? completionOpen() : null"
        [attr.aria-controls]="completionOpen() ? id + '-list' : null"
        [attr.aria-activedescendant]="completionOpen() ? id + '-opt-' + active() : null"
        (input)="onInput($event)"
        (keydown)="onKeydown($event)"
        (beforeinput)="onBeforeInput($event)"
        (compositionstart)="composing = true"
        (compositionend)="composing = false; closeCompletion()"
        (keyup)="onKeyup($event)"
        (click)="closeCompletion(); syncCaret()"
        (select)="syncCaret()"
        (scroll)="onScroll()"
        (focus)="onFocus()"
        (blur)="onBlur()"
      ></textarea>
      @if (autoComplete()) {
        <span class="tng-code-editor__measure" aria-hidden="true" #measure>0000000000</span>
      }
      @if (completionOpen()) {
        <div class="tng-code-editor__pop" [style.left.px]="pop().left" [style.top.px]="pop().top" [style.width.px]="pop().width" [style.max-height.px]="pop().maxHeight">
          <ul class="tng-code-editor__list" role="listbox" [id]="id + '-list'" [attr.aria-label]="t().suggestionList" #list>
            @for (row of rows2(); track row.key; let i = $index) {
              <li
                class="tng-code-editor__opt"
                role="option"
                [id]="id + '-opt-' + i"
                [class.tng-code-editor__opt--active]="i === active()"
                [attr.aria-selected]="i === active()"
                (mousedown)="$event.preventDefault(); accept(i)"
                (mousemove)="hover(i)"
              >
                <span class="tng-code-editor__ci tng-code-editor__ci--{{ row.kind }}" aria-hidden="true">{{ row.icon }}</span>
                <span class="tng-code-editor__cl">@for (seg of row.segs; track $index) {<span [class.tng-code-editor__hit]="seg.hit">{{ seg.s }}</span>}</span>
                @if (row.detail) {
                  <span class="tng-code-editor__cd">{{ row.detail }}</span>
                }
              </li>
            }
          </ul>
          @if (hasDocs()) {
            <div class="tng-code-editor__doc">{{ activeDoc() }}</div>
          }
        </div>
      }
    </div>
    <span class="tng-code-editor__sr" [id]="id + '-hint'">{{ t().escapeHint }}</span>
    <span class="tng-code-editor__sr" role="status" aria-live="polite">{{ announcement() }}</span>
    @if (autoComplete()) {
      <span class="tng-code-editor__sr" role="status" aria-live="polite">{{ completionStatus() }}</span>
    }
  `,
})
export class TngCodeEditor implements ControlValueAccessor {
  protected readonly id = `tng-code-${++uid}`;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ta = viewChild<ElementRef<HTMLTextAreaElement>>('ta');

  /** The text. Two-way. */
  readonly value = model('');
  /** Language of the highlighting: `json`, `html`, `css`, `js`, `ts`, `sql`, `markdown` or `plain` (aliases such as `javascript` and `md` work too). */
  readonly language = input<string>('plain');
  /** Makes the text read-only (it can still be focused, selected and copied). */
  readonly readOnly = input(false, { transform: booleanAttribute });
  /** Disables the editor. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows the line number gutter. */
  readonly lineNumbers = input(true, { transform: booleanAttribute });
  /** Highlights the line the caret is on. */
  readonly highlightLine = input(true, { transform: booleanAttribute });
  /** Closes brackets and quotes automatically. */
  readonly autoClose = input(true, { transform: booleanAttribute });
  /** Number of spaces one indent adds. */
  readonly tabSize = input(2, { transform: numberAttribute });
  /** Indents with a tab character instead of spaces. */
  readonly indentWithTabs = input(false, { transform: booleanAttribute });
  /** Height of the editor (any CSS length). */
  readonly height = input('16rem');
  /** Height of one line in pixels; every line has exactly this height. */
  readonly lineHeight = input(20, { transform: numberAttribute });
  /** Accessible name of the text area. */
  readonly ariaLabel = input<string>();
  /** Hint shown while the editor is empty. */
  readonly placeholder = input<string>();
  /** Overrides texts of the editor. */
  readonly texts = input<Partial<TngCodeEditorTexts>>({});
  /** Turns on the suggestion list (off by default, so existing editors look the same). */
  readonly autoComplete = input(false, { transform: booleanAttribute });
  /** A fixed list of suggestions, filtered and ranked by what is typed. */
  readonly completions = input<readonly TngCompletionItem[]>([]);
  /** A function that returns suggestions for the caret (it gets the text, caret, line, word and the line before the caret); when set it is used instead of `completions`. */
  readonly completionProvider = input<TngCompletionProvider | null>(null);
  /** Characters, besides letters and digits, that open the list when typed (a string or an array of characters). */
  readonly completionTriggers = input<string | readonly string[]>(TNG_COMPLETION_TRIGGERS);

  /** Emits the caret position whenever it moves. */
  readonly caretChange = output<TngCodeCaret>();
  /** Emits the suggestion that was accepted and where its replaced word started. */
  readonly completionAccepted = output<TngCompletionAccepted>();

  private readonly i18n = inject(TngI18n);
  protected readonly t = computed<TngCodeEditorTexts>(() => {
    const user = this.texts();
    const out = { ...TNG_CODE_EDITOR_TEXTS } as Record<string, string>;
    for (const k of Object.keys(TNG_CODE_EDITOR_TEXTS) as (keyof TngCodeEditorTexts)[]) {
      out[k] = tngText(this.i18n, 'tng.codeEditor.texts.' + k, user[k], TNG_CODE_EDITOR_TEXTS[k]);
    }
    return out as unknown as TngCodeEditorTexts;
  });
  protected readonly focused = signal(false);
  protected readonly announcement = signal('');
  protected readonly caretLine = signal(0);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly isReadOnly = computed(() => this.readOnly());
  private readonly scrollTop = signal(0);
  private readonly scrollLeft = signal(0);
  private readonly viewH = signal(320);
  private readonly viewW = signal(320);
  private readonly charW = signal(7.8);
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private readonly measure = viewChild<ElementRef<HTMLElement>>('measure');
  protected composing = false;
  private lastKey = '';
  private readonly frequency = new Map<string, number>();
  private readonly ranked = signal<TngCompletionRanked[]>([]);
  private readonly anchor = signal<{ line: number; col: number } | null>(null);
  /** True while the suggestion list is showing. */
  protected readonly completionOpen = computed(() => this.autoComplete() && this.ranked().length > 0 && this.anchor() !== null);
  protected readonly active = signal(0);
  protected readonly completionStatus = signal('');
  protected readonly rows2 = computed(() =>
    this.ranked().map((r, i) => {
      const segs: { s: string; hit: boolean }[] = [];
      let at = 0;
      for (const [a, b] of r.ranges) {
        if (a > at) segs.push({ s: r.item.label.slice(at, a), hit: false });
        segs.push({ s: r.item.label.slice(a, b), hit: true });
        at = b;
      }
      if (at < r.item.label.length) segs.push({ s: r.item.label.slice(at), hit: false });
      const kind = r.item.kind ?? 'variable';
      return { key: r.item.label + '\u0001' + i, kind, icon: KIND_ICON[kind] ?? 'v', segs, detail: r.item.detail ?? '' };
    }),
  );
  protected readonly hasDocs = computed(() => this.ranked().some((r) => !!r.item.documentation));
  protected readonly activeDoc = computed(() => this.ranked()[this.active()]?.item.documentation ?? this.ranked()[this.active()]?.item.detail ?? '');
  /** Where the list sits: under the word, above it near the bottom, always inside the editor. */
  protected readonly pop = computed(() => {
    const a = this.anchor();
    const n = this.ranked().length;
    if (!a || !n) return { left: 0, top: 0, width: 0, maxHeight: 0 };
    const lh = Math.max(8, this.lineHeight());
    const vw = this.viewW();
    const vh = this.viewH();
    const width = Math.max(120, Math.min(360, vw - 8));
    const h = Math.min(n, MAX_ROWS) * ROW_H + (this.hasDocs() ? DOC_H : 0) + 6;
    const left = Math.max(4, Math.min(PAD_X + a.col * this.charW() - this.scrollLeft(), vw - width - 4));
    const y = PAD_Y + a.line * lh - this.scrollTop();
    const below = y + lh + 2;
    const roomBelow = vh - below - 2;
    const roomAbove = y - 4;
    const above = h > roomBelow && roomAbove > roomBelow;
    // never cover the line being typed: use the side with more room and let the list scroll
    const maxHeight = Math.max(ROW_H + 6, Math.min(h, (above ? roomAbove - 2 : roomBelow), vh - 4));
    let top = above ? y - maxHeight - 2 : below;
    top = Math.max(2, Math.min(top, vh - maxHeight - 2));
    return { left, top, width, maxHeight };
  });

  private history: TngCodeHistory | null = null;
  private tabReleased = false;
  private lastEmitted: string | null = null;
  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};
  private readonly cache = new Map<string, TngCodeLine>();

  /** True when Ctrl+Z would change something. */
  readonly canUndo = signal(false);
  /** True when Ctrl+Y would change something. */
  readonly canRedo = signal(false);

  private readonly lang = computed(() => tngCodeLanguage(this.language()));
  /** The bound value as a string: a null, undefined or non-string binding reads as empty instead of throwing. */
  private readonly text = computed(() => (typeof this.value() === 'string' ? this.value() : ''));
  private readonly lines = computed(() => this.text().split('\n'));
  /** Number of lines in the text. */
  readonly lineCount = computed(() => this.lines().length);
  private readonly tokenLines = computed(() => {
    const lang = this.lang();
    const lines = this.lines();
    if (this.cache.size > 40000) this.cache.clear();
    const out: TngCodeLine['tokens'][] = new Array(lines.length);
    let state = '';
    for (let i = 0; i < lines.length; i++) {
      const key = lang + '\x01' + state + '\x01' + lines[i];
      let r = this.cache.get(key);
      if (!r) {
        r = tngCodeTokenizeLine(lines[i], lang, state);
        this.cache.set(key, r);
      }
      out[i] = r.tokens;
      state = r.state;
    }
    return out;
  });
  protected readonly rows = computed(() => {
    const lh = Math.max(8, this.lineHeight());
    const tl = this.tokenLines();
    const start = Math.max(0, Math.floor(this.scrollTop() / lh) - 4);
    const end = Math.min(tl.length, Math.ceil((this.scrollTop() + this.viewH()) / lh) + 4);
    const rows: { n: number; tokens: TngCodeLine['tokens'] }[] = [];
    for (let i = start; i < end; i++) rows.push({ n: i, tokens: tl[i] });
    return rows;
  });
  protected readonly gutterWidth = computed(() => String(this.lineCount()).length + 3);
  protected readonly layerTransform = computed(() => {
    const lh = Math.max(8, this.lineHeight());
    const first = this.rows()[0]?.n ?? 0;
    return `translate(${PAD_X - this.scrollLeft()}px, ${PAD_Y + first * lh - this.scrollTop()}px)`;
  });
  protected readonly gutterTransform = computed(() => {
    const lh = Math.max(8, this.lineHeight());
    const first = this.rows()[0]?.n ?? 0;
    return `translateY(${PAD_Y + first * lh - this.scrollTop()}px)`;
  });
  protected readonly currentTransform = computed(() => `translateY(${PAD_Y + this.caretLine() * Math.max(8, this.lineHeight()) - this.scrollTop()}px)`);

  constructor() {
    effect(() => {
      const el = this.ta()?.nativeElement;
      const v = this.text();
      if (!el) return;
      untracked(() => {
        if (el.value !== v) {
          const keep = el.selectionStart;
          el.value = v;
          // a shorter text makes the browser clamp the scroll position without always sending a scroll event
          this.scrollTop.set(el.scrollTop);
          this.scrollLeft.set(el.scrollLeft);
          this.closeCompletion();
          const pos = Math.min(keep, v.length);
          if (el.ownerDocument.activeElement === el) el.setSelectionRange(pos, pos);
        }
        if (v !== this.lastEmitted && this.history) {
          this.history.record({ value: v, start: el.selectionStart, end: el.selectionEnd }, 'external', Date.now());
          this.updateHistoryFlags();
        }
        this.lastEmitted = v;
        if (!this.history) this.history = new TngCodeHistory({ value: v, start: 0, end: 0 });
      });
    });
    afterRenderEffect(() => {
      const i = this.active();
      const list = this.list()?.nativeElement;
      const row = list?.children[i] as HTMLElement | undefined;
      if (!list || !row) return;
      if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
      else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
    });
    afterNextRender(() => {
      const main = this.host.nativeElement.querySelector('.tng-code-editor__main') as HTMLElement | null;
      if (main) {
        this.viewH.set(main.clientHeight || 320);
        this.viewW.set(main.clientWidth || 320);
        if (typeof ResizeObserver !== 'undefined') {
          const ro = new ResizeObserver(() => {
            this.viewH.set(main.clientHeight || 320);
            this.viewW.set(main.clientWidth || 320);
          });
          ro.observe(main);
          this.destroyRef.onDestroy(() => ro.disconnect());
        }
      }
    });
  }

  /** Moves focus into the editor. */
  focus(): void {
    this.ta()?.nativeElement.focus();
  }

  /** Undoes the last step (a burst of typing counts as one step). */
  undo(): void {
    const snap = this.history?.undo();
    if (snap) this.restore(snap);
  }

  /** Redoes the step that was undone. */
  redo(): void {
    const snap = this.history?.redo();
    if (snap) this.restore(snap);
  }

  private get unit(): string {
    return this.indentWithTabs() ? '\t' : ' '.repeat(Math.max(1, Math.min(8, this.tabSize())));
  }

  private updateHistoryFlags(): void {
    this.canUndo.set(!!this.history?.canUndo);
    this.canRedo.set(!!this.history?.canRedo);
  }

  private restore(snap: { value: string; start: number; end: number }): void {
    const el = this.ta()!.nativeElement;
    const top = el.scrollTop;
    el.value = snap.value;
    el.setSelectionRange(snap.start, snap.end);
    el.scrollTop = top;
    this.publish(false);
    this.revealCaret();
  }

  /** Reads the textarea into the model and tells forms about it. */
  private publish(record: boolean, kind = 'type'): void {
    const el = this.ta()!.nativeElement;
    const v = el.value;
    this.lastEmitted = v;
    this.value.set(v);
    this.onChange(v);
    if (record) this.history?.record({ value: v, start: el.selectionStart, end: el.selectionEnd }, kind, Date.now());
    this.updateHistoryFlags();
    this.syncCaret();
  }

  protected onInput(e: Event): void {
    this.publish(true, 'type');
    const ie = e as InputEvent;
    if (ie.isComposing || this.composing) return;
    const typed = ie.inputType === 'insertText' && ie.data && ie.data.length === 1 ? ie.data : '';
    this.updateCompletion('type', typed);
  }

  protected onBeforeInput(e: Event): void {
    const type = (e as InputEvent).inputType;
    if (type === 'historyUndo') {
      e.preventDefault();
      this.undo();
    } else if (type === 'historyRedo') {
      e.preventDefault();
      this.redo();
    }
  }

  private apply(edit: TngCodeEdit, kind: string): void {
    const el = this.ta()!.nativeElement;
    const top = el.scrollTop;
    const left = el.scrollLeft;
    if (el.value !== edit.value) el.value = edit.value;
    el.setSelectionRange(edit.start, edit.end);
    el.scrollTop = top;
    el.scrollLeft = left;
    this.publish(true, kind);
    this.revealCaret();
    if (kind === 'pair') this.updateCompletion('type', this.lastKey);
    else if (kind === 'delete') this.updateCompletion('edit', '');
    else this.closeCompletion();
  }

  /** Scrolls so the caret line is inside the view (a programmatic edit does not do it by itself). */
  private revealCaret(): void {
    const el = this.ta()!.nativeElement;
    const lh = Math.max(8, this.lineHeight());
    const y = PAD_Y + this.caretLine() * lh;
    if (y < el.scrollTop) el.scrollTop = Math.max(0, y - PAD_Y);
    else if (y + lh + PAD_Y > el.scrollTop + el.clientHeight) el.scrollTop = y + lh + PAD_Y - el.clientHeight;
    this.onScroll();
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (e.isComposing || this.isDisabled()) return;
    const el = this.ta()!.nativeElement;
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key;
    this.lastKey = key.length === 1 ? key : '';

    if (this.autoComplete()) {
      if (mod && !e.altKey && !e.shiftKey && key === ' ') {
        e.preventDefault();
        this.updateCompletion('manual', '');
        return;
      }
      if (this.completionOpen() && !mod && !e.altKey) {
        const n = this.ranked().length;
        if (key === 'ArrowDown' || key === 'ArrowUp') {
          e.preventDefault();
          this.active.set((this.active() + (key === 'ArrowDown' ? 1 : n - 1)) % n);
          return;
        }
        if (key === 'PageDown' || key === 'PageUp') {
          e.preventDefault();
          this.active.set(Math.max(0, Math.min(n - 1, this.active() + (key === 'PageDown' ? MAX_ROWS : -MAX_ROWS))));
          return;
        }
        if ((key === 'Enter' || key === 'Tab') && !e.shiftKey) {
          e.preventDefault();
          this.accept(this.active());
          return;
        }
        if (key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          this.closeCompletion();
          return; // closing the list is not the first half of Escape-then-Tab
        }
      }
    }

    if (key === 'Escape') {
      if (!this.tabReleased) {
        this.tabReleased = true;
        this.announcement.set(this.t().tabReleased);
      }
      return;
    }
    if (key === 'Tab') {
      if (this.tabReleased || this.isReadOnly() || mod || e.altKey) {
        this.tabReleased = false;
        return; // let the browser move focus
      }
      e.preventDefault();
      this.apply(tngCodeIndent(el.value, el.selectionStart, el.selectionEnd, this.unit, e.shiftKey), 'indent');
      return;
    }
    if (key !== 'Shift' && key !== 'Control' && key !== 'Alt' && key !== 'Meta') this.tabReleased = false;

    if (mod && !e.altKey && (key === 'z' || key === 'Z')) {
      e.preventDefault();
      if (this.isReadOnly()) return;
      if (e.shiftKey) this.redo();
      else this.undo();
      return;
    }
    if (mod && !e.altKey && (key === 'y' || key === 'Y')) {
      e.preventDefault();
      if (!this.isReadOnly()) this.redo();
      return;
    }
    if (this.isReadOnly() || mod || e.altKey) return;

    if (key === 'Enter') {
      e.preventDefault();
      this.apply(tngCodeEnter(el.value, el.selectionStart, el.selectionEnd, this.unit), 'enter');
      return;
    }
    if (!this.autoClose()) return;
    if (key === 'Backspace') {
      const edit = tngCodeBackspace(el.value, el.selectionStart, el.selectionEnd);
      if (edit) {
        e.preventDefault();
        this.apply(edit, 'delete');
      }
      return;
    }
    if (key.length === 1) {
      const edit = tngCodeTypeChar(el.value, el.selectionStart, el.selectionEnd, key);
      if (edit) {
        e.preventDefault();
        this.apply(edit, 'pair');
      }
    }
  }

  protected onScroll(): void {
    const el = this.ta()?.nativeElement;
    if (!el) return;
    this.scrollTop.set(el.scrollTop);
    this.scrollLeft.set(el.scrollLeft);
  }

  protected onKeyup(e: KeyboardEvent): void {
    if (this.completionOpen() && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) this.closeCompletion();
    this.syncCaret();
  }

  /** Closes the suggestion list. */
  protected closeCompletion(): void {
    if (this.anchor() === null && this.ranked().length === 0) return;
    this.anchor.set(null);
    this.ranked.set([]);
    this.active.set(0);
    this.completionStatus.set('');
  }

  protected hover(i: number): void {
    if (i !== this.active()) this.active.set(i);
  }

  /** Works out the suggestions for the caret and opens, updates or closes the list. */
  private updateCompletion(reason: 'type' | 'edit' | 'manual', typed: string): void {
    const el = this.ta()?.nativeElement;
    if (!el || !this.autoComplete() || this.isDisabled() || this.isReadOnly() || this.composing || el.selectionStart !== el.selectionEnd) {
      this.closeCompletion();
      return;
    }
    const wasOpen = this.completionOpen();
    const lang = this.lang();
    const triggers = (Array.isArray(this.completionTriggers()) ? (this.completionTriggers() as string[]).join('') : String(this.completionTriggers() ?? ''));
    if (reason !== 'manual') {
      const wordy = !!typed && (/[\w$]/.test(typed) || (lang === 'html' && /[-:]/.test(typed)));
      const trigger = !!typed && triggers.includes(typed);
      if (!wasOpen && !wordy && !trigger) return;
      if (wasOpen && typed && !wordy && !trigger) {
        this.closeCompletion();
        return;
      }
    }
    const ctx = tngCompletionContext(el.value, el.selectionStart, lang);
    const provider = this.completionProvider();
    let items: readonly TngCompletionItem[] | null;
    try {
      items = provider ? provider(ctx) : ctx.word.length > 0 || reason === 'manual' ? this.completions() : null;
    } catch {
      items = null; // a failing provider must never break typing
    }
    const ranked = items && items.length ? tngCompletionFilter(items, ctx.word, this.frequency) : [];
    if (!ranked.length) {
      this.closeCompletion();
      return;
    }
    const pos = tngCodePosition(el.value, el.selectionStart);
    const col = visualColumn(ctx.before.slice(0, ctx.before.length - ctx.word.length));
    const m = this.measure()?.nativeElement;
    const w = m ? m.getBoundingClientRect().width / 10 : 0;
    if (w > 1 && Math.abs(w - this.charW()) > 0.01) this.charW.set(w);
    const keep = wasOpen ? this.ranked()[this.active()]?.item.label : undefined;
    this.ranked.set(ranked);
    this.anchor.set({ line: pos.line - 1, col });
    const at = keep ? ranked.findIndex((r) => r.item.label === keep) : -1;
    this.active.set(at >= 0 ? at : 0);
    const count = ranked.length;
    this.completionStatus.set(count === 1 ? this.t().suggestionsOne : this.t().suggestions.replace('{count}', String(count)));
  }

  /** Puts suggestion number `i` in place of the word before the caret. */
  protected accept(i: number): void {
    const r = this.ranked()[i];
    const el = this.ta()?.nativeElement;
    if (!r || !el) return;
    const ctx = tngCompletionContext(el.value, el.selectionStart, this.lang());
    const edit = tngCompletionApply(el.value, el.selectionStart, ctx.word.length, r.item);
    this.closeCompletion();
    this.frequency.set(r.item.label, (this.frequency.get(r.item.label) ?? 0) + 1);
    this.apply({ value: edit.value, start: edit.caret, end: edit.caret }, 'complete');
    this.completionAccepted.emit({ item: r.item, from: edit.from });
  }

  protected syncCaret(): void {
    const el = this.ta()?.nativeElement;
    if (!el) return;
    const pos = tngCodePosition(el.value, el.selectionStart);
    if (pos.line - 1 !== this.caretLine()) this.caretLine.set(pos.line - 1);
    this.caretChange.emit({ line: pos.line, column: pos.column, selected: Math.abs(el.selectionEnd - el.selectionStart) });
  }

  protected onFocus(): void {
    this.focused.set(true);
    this.syncCaret();
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.closeCompletion();
    this.tabReleased = false;
    this.onTouched();
  }

  writeValue(v: unknown): void {
    this.value.set(typeof v === 'string' ? v : '');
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
}
