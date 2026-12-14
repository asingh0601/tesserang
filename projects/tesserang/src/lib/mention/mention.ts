import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  numberAttribute,
  OnDestroy,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
  ViewContainerRef,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { optionLabelOf as objectLabelOf, scrollIntoContainer } from '../common/list-utils';
import { TngOverlayPanel, tngUid } from '../overlay/overlay';
import { TngI18n, TngTextPipe, tngText } from '../i18n/i18n';

/** One trigger character and the suggestions it opens. */
export interface TngMentionTrigger {
  /** The trigger text, usually one character such as `'@'` or `'#'`. */
  char: string;
  /** Suggestions for this trigger; when missing the component's `suggestions` input is used. */
  suggestions?: readonly unknown[];
  /** Label field of object suggestions for this trigger (dotted path allowed); defaults to the `field` input. */
  field?: string;
}

/** What the user is currently typing after a trigger. */
export interface TngMentionSearch {
  /** The trigger that is active, e.g. `'@'`. */
  trigger: string;
  /** The text typed after the trigger. */
  query: string;
}

/** A suggestion the user picked. */
export interface TngMentionSelection {
  /** The trigger it was picked with. */
  trigger: string;
  /** The suggestion as given (string or object). */
  item: unknown;
  /** The label that was inserted after the trigger. */
  label: string;
}

/** A mention found in the text. */
export interface TngMentionMatch extends TngMentionSelection {
  /** Index of the trigger character in the text. */
  start: number;
  /** Index after the last character of the mention. */
  end: number;
}

interface Ctx {
  trigger: TngMentionTrigger;
  /** Index of the trigger in the text. */
  start: number;
  /** Caret index. */
  caret: number;
  query: string;
}

interface Row {
  id: string;
  item: unknown;
  label: string;
}

/** The label of a suggestion: the text itself for a string, the `field` (or `label`) for an object. */
function optionLabelOf(item: unknown, field: string | null | undefined): string {
  return item !== null && typeof item === 'object' ? objectLabelOf(item, field) : item === null || item === undefined ? '' : String(item);
}

/** Past this many characters before the caret the mirror measurement is skipped and the list sits at the field's lower left. */
const MAX_MEASURE = 20000;

const MIRROR_PROPS = [
  'direction',
  'font-family',
  'font-size',
  'font-style',
  'font-variant',
  'font-weight',
  'font-stretch',
  'letter-spacing',
  'line-height',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-style',
  'border-right-style',
  'border-bottom-style',
  'border-left-style',
  'tab-size',
  'text-align',
  'text-indent',
  'text-transform',
  'word-spacing',
  'word-break',
];

const WORD_CHAR = /[\p{L}\p{N}_]/u;

/**
 * A text area that suggests values after a trigger character (`@` for people, `#` for tags, ...). The model is the
 * plain text. A trigger counts at the start of a word; the list sits at the caret and filters as you type.
 * Keys: ArrowUp and ArrowDown move, Enter or Tab insert, Escape closes. For server data listen to `searchChange`
 * and set `suggestions` (turn `filter` off when the server already filtered). `mentions()` lists the mentions in the text.
 *
 * @example
 * ```html
 * <tng-mention [(ngModel)]="text" [suggestions]="people"
 *   placeholder="Type @ to mention someone" />
 * ```
 */
@Component({
  selector: 'tng-mention',
  imports: [NgTemplateOutlet, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../common/list.scss', './mention.scss'],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngMention), multi: true }],
  host: {
    class: 'tng-mention',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-fluid]': 'fluid()',
  },
  template: `
    <div class="tng-mention__wrap">
      <textarea
        #box
        class="tng-mention__input"
        role="combobox"
        aria-autocomplete="list"
        aria-haspopup="listbox"
        aria-multiline="true"
        [attr.id]="inputId() || null"
        [attr.rows]="rows()"
        [attr.placeholder]="placeholder() || null"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="open() ? listId : null"
        [attr.aria-activedescendant]="activeId()"
        [attr.aria-label]="ariaLabel() || null"
        [attr.aria-invalid]="invalid() || null"
        [disabled]="isDisabled()"
        [value]="value()"
        (input)="onInput($event)"
        (keydown)="onKeydown($event)"
        (keyup)="onCaretMove($event)"
        (click)="onCaretMove($event)"
        (scroll)="reposition()"
        (blur)="onBlur()"
      ></textarea>
      <span #anchor class="tng-mention__anchor" aria-hidden="true"></span>
    </div>
    <span class="tng-mention__live" role="status" aria-live="polite">{{ liveText() }}</span>

    <ng-template #panelTpl>
      <div class="tng-list-panel tng-mention__panel" (mousedown)="$event.preventDefault()">
        <div #listBox class="tng-list-panel__scroll" [style.max-height]="scrollHeight()">
          <ul class="tng-list-panel__list" role="listbox" [id]="listId" [attr.aria-label]="listLabel() | tngText: 'tng.mention.listLabel' : 'Suggestions'">
            @for (r of matches(); track r.id; let i = $index) {
              <li
                class="tng-list-panel__option"
                role="option"
                [id]="r.id"
                [class.tng-focus]="i === focusedIdx()"
                [attr.aria-selected]="i === focusedIdx()"
                (click)="pick(i)"
                (mouseenter)="focusedIdx.set(i)"
              >
                @if (itemTpl(); as t) {
                  <ng-container
                    [ngTemplateOutlet]="t"
                    [ngTemplateOutletContext]="{ $implicit: r.item, trigger: ctx()?.trigger?.char, query: ctx()?.query, index: i }"
                  />
                } @else {
                  <span>{{ r.label }}</span>
                }
              </li>
            } @empty {
              <li class="tng-list-panel__empty" role="option" aria-disabled="true">{{ loadingLabel() | tngText: 'tng.mention.loadingLabel' : 'Searching...' }}</li>
            }
          </ul>
        </div>
      </div>
    </ng-template>
  `,
})
export class TngMention implements ControlValueAccessor, OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly box = viewChild.required<ElementRef<HTMLTextAreaElement>>('box');
  private readonly anchor = viewChild.required<ElementRef<HTMLElement>>('anchor');
  private readonly listBox = viewChild<ElementRef<HTMLElement>>('listBox');
  private readonly panelTpl = viewChild<TemplateRef<unknown>>('panelTpl');

  /** Default suggestions (for triggers that bring none): strings, or objects with a label field. */
  readonly suggestions = input<readonly unknown[]>([]);
  /** The triggers: strings, or objects with their own suggestions. Default `['@']`. */
  readonly triggers = input<readonly (string | TngMentionTrigger)[]>(['@']);
  /** Label field of object suggestions (dotted path allowed). Without it `label` is used when present. */
  readonly field = input<string | null | undefined>();
  /** Typed characters after the trigger before the list opens. */
  readonly minChars = input(0, { transform: numberAttribute });
  /** Most suggestions shown. */
  readonly maxItems = input(8, { transform: numberAttribute });
  /** Filters the suggestions by the typed text (starts-with matches first). Turn off when the app filters, e.g. on the server. */
  readonly filter = input(true, { transform: booleanAttribute });
  /** Shows a loading row while the list is empty and suggestions are being fetched. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Adds a space after an inserted mention. */
  readonly appendSpace = input(true, { transform: booleanAttribute });
  /** Visible rows of the text area. */
  readonly rows = input(3, { transform: numberAttribute });
  /** Hint text shown while the text area is empty. */
  readonly placeholder = input<string | null | undefined>();
  /** Accessible name for assistive technology when there is no visible label. */
  readonly ariaLabel = input<string | null | undefined>();
  /** The id set on the text area, so an external label can point at it. */
  readonly inputId = input<string | null | undefined>();
  /** Disables the control so the user cannot interact with it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Makes the control fill the width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** Maximum height of the suggestion list as a CSS length. */
  readonly scrollHeight = input('14rem');
  /** Accessible name of the suggestion list. */
  readonly listLabel = input('Suggestions');
  /** Text of the row shown while suggestions load. */
  readonly loadingLabel = input('Searching...');
  /** Screen reader text when suggestions appear; `{count}` is replaced by the number. */
  readonly countLabel = input('{count} suggestions available');

  /** Emits the trigger and the typed query whenever it changes, so an app can fetch suggestions. */
  readonly searchChange = output<TngMentionSearch>();
  /** Emits when the user picks a suggestion. */
  readonly mentionSelected = output<TngMentionSelection>();

  /** Template for each suggestion. Context: `$implicit` is the item, plus `trigger`, `query` and `index`. */
  private readonly itemRef = contentChild('item', { read: TemplateRef });
  protected readonly itemTpl = computed(() => this.itemRef() ?? null);

  protected readonly listId = tngUid('tng-mention-list');
  private readonly uid = tngUid('tng-mention-opt');
  /** The text. */
  protected readonly value = signal('');
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly ctx = signal<Ctx | null>(null);
  protected readonly open = signal(false);
  protected readonly focusedIdx = signal(0);
  private readonly pickedItems = signal<TngMentionSelection[]>([]);
  private dismissedAt: number | null = null;
  private mirror: HTMLElement | null = null;

  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  private readonly resolvedTriggers = computed(() =>
    this.triggers()
      .map((t): TngMentionTrigger => (typeof t === 'string' ? { char: t } : t))
      .filter((t) => !!t.char)
      .sort((a, b) => b.char.length - a.char.length),
  );

  /** The suggestions that match the active trigger and query. */
  protected readonly matches = computed<Row[]>(() => {
    const c = this.ctx();
    if (!c) return [];
    const field = c.trigger.field ?? this.field();
    const q = c.query.toLowerCase();
    let all = (c.trigger.suggestions ?? this.suggestions()).map((item) => ({ item, label: optionLabelOf(item, field) }));
    if (this.filter() && q) {
      const starts = all.filter((r) => r.label.toLowerCase().startsWith(q));
      const inside = all.filter((r) => !r.label.toLowerCase().startsWith(q) && r.label.toLowerCase().includes(q));
      all = [...starts, ...inside];
    }
    return all.slice(0, Math.max(1, this.maxItems())).map((r, i) => ({ id: `${this.uid}-${i}`, ...r }));
  });

  private readonly i18n = inject(TngI18n);

  protected readonly activeId = computed(() => (this.open() ? (this.matches()[this.focusedIdx()]?.id ?? null) : null));

  protected readonly liveText = computed(() =>
    this.open() && this.matches().length
      ? tngText(this.i18n, 'tng.mention.countLabel', this.countLabel(), '{count} suggestions available', { count: this.matches().length })
      : '',
  );

  /** The mentions found in the text: a trigger at a word start followed by a known suggestion's label. */
  readonly mentions = computed<TngMentionMatch[]>(() => {
    const text = this.value();
    const known: TngMentionSelection[] = [...this.pickedItems()];
    for (const t of this.resolvedTriggers()) {
      for (const item of t.suggestions ?? this.suggestions()) {
        known.push({ trigger: t.char, item, label: optionLabelOf(item, t.field ?? this.field()) });
      }
    }
    const byTrigger = new Map<string, TngMentionSelection[]>();
    for (const k of known) {
      if (!k.label) continue;
      const list = byTrigger.get(k.trigger) ?? [];
      list.push(k);
      byTrigger.set(k.trigger, list);
    }
    for (const list of byTrigger.values()) list.sort((a, b) => b.label.length - a.label.length);
    const found: TngMentionMatch[] = [];
    const chars = this.resolvedTriggers().map((t) => t.char);
    for (let i = 0; i < text.length; i++) {
      if (i > 0 && !/\s/.test(text[i - 1])) continue;
      const trig = chars.find((c) => text.startsWith(c, i));
      if (!trig) continue;
      for (const k of byTrigger.get(trig) ?? []) {
        const end = i + trig.length + k.label.length;
        if (text.startsWith(k.label, i + trig.length) && !(end < text.length && WORD_CHAR.test(text[end]))) {
          found.push({ ...k, start: i, end });
          i = end - 1;
          break;
        }
      }
    }
    return found;
  });

  private readonly panel = new TngOverlayPanel(inject(ViewContainerRef), () => this.anchor().nativeElement, {
    template: () => this.panelTpl(),
    onOutside: () => this.hide(),
    onAutoClose: () => this.open.set(false),
    placement: () => 'bottom-start',
    matchWidth: false,
    offset: 2,
    zIndex: 1400,
  });

  constructor() {
    // suggestions can arrive after the user has typed (server search): open, close and re-place the list when they do
    effect(() => {
      this.matches();
      this.loading();
      untracked(() => queueMicrotask(() => this.sync()));
    });
  }

  // ---- forms ----

  writeValue(v: unknown): void {
    this.value.set(typeof v === 'string' ? v : v === null || v === undefined ? '' : String(v));
    this.ctx.set(null);
    this.hide();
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
  ngOnDestroy(): void {
    this.panel.close();
    this.mirror?.remove();
  }

  /** Moves focus to the text area. */
  focus(): void {
    this.box().nativeElement.focus();
  }

  // ---- trigger detection ----

  /** Works out whether the caret sits in `trigger + query` at a word start, and updates the open list. */
  private detect(): void {
    const ta = this.box().nativeElement;
    const text = ta.value;
    let next: Ctx | null = null;
    if (ta.selectionStart === ta.selectionEnd && !this.isDisabled()) {
      const caret = ta.selectionStart;
      let ws = caret;
      while (ws > 0 && !/\s/.test(text[ws - 1])) ws--;
      for (const t of this.resolvedTriggers()) {
        if (!text.startsWith(t.char, ws) || ws + t.char.length > caret) continue;
        const query = text.slice(ws + t.char.length, caret);
        if (query.length >= this.minChars()) next = { trigger: t, start: ws, caret, query };
        break;
      }
    }
    if (next && next.start === this.dismissedAt) next = null;
    if (!next) this.dismissedAt = null;
    const prev = this.ctx();
    const unchanged = !!prev && !!next && prev.trigger.char === next.trigger.char && prev.start === next.start && prev.query === next.query;
    if (unchanged) {
      // same word, the caret may still have moved within it: keep the state, only re-place the list
      this.sync();
      return;
    }
    this.ctx.set(next);
    this.focusedIdx.set(0);
    if (next) this.searchChange.emit({ trigger: next.trigger.char, query: next.query });
    this.sync();
  }

  /** Opens, closes or moves the list to match the current state. */
  private sync(): void {
    const c = this.ctx();
    const want = !!c && !this.isDisabled() && (this.matches().length > 0 || this.loading());
    if (want && !this.open()) {
      this.placeAnchor();
      this.panel.open();
      this.open.set(true);
    } else if (!want && this.open()) {
      this.panel.close();
      this.open.set(false);
    } else if (want) {
      this.placeAnchor();
      this.panel.position();
    }
    if (this.focusedIdx() >= this.matches().length) this.focusedIdx.set(0);
  }

  protected hide(): void {
    if (this.open()) {
      this.panel.close();
      this.open.set(false);
    }
  }

  protected reposition(): void {
    if (this.open()) {
      this.placeAnchor();
      this.panel.position();
    }
  }

  // ---- caret position ----

  private placeAnchor(): void {
    const ta = this.box().nativeElement;
    const a = this.anchor().nativeElement;
    const pos = this.ctx()?.caret ?? ta.selectionStart;
    const { left, top, height } = this.caretCoords(ta, pos);
    a.style.left = `${Math.max(0, Math.min(left, ta.offsetWidth - 2))}px`;
    a.style.top = `${Math.max(0, Math.min(top, Math.max(0, ta.offsetHeight - height)))}px`;
    a.style.height = `${height}px`;
  }

  /** Where the caret is inside the text area, measured with a hidden copy of it (a mirror element). */
  private caretCoords(ta: HTMLTextAreaElement, pos: number): { left: number; top: number; height: number } {
    const doc = ta.ownerDocument;
    const win = doc.defaultView;
    const cs = win?.getComputedStyle(ta);
    const fontPx = cs ? parseFloat(cs.fontSize) || 16 : 16;
    const lh = cs ? parseFloat(cs.lineHeight) || fontPx * 1.3 : fontPx * 1.3;
    if (!win || !cs) return { left: 0, top: ta.offsetHeight - lh, height: lh };
    const bl = parseFloat(cs.borderLeftWidth) || 0;
    const bt = parseFloat(cs.borderTopWidth) || 0;
    if (pos > MAX_MEASURE) {
      // too much text to lay out on every key: sit at the lower left of the field
      return { left: bl + (parseFloat(cs.paddingLeft) || 0), top: Math.max(0, ta.clientHeight - lh), height: lh };
    }
    let m = this.mirror;
    if (!m) {
      m = doc.createElement('div');
      m.setAttribute('aria-hidden', 'true');
      doc.body.appendChild(m);
      this.mirror = m;
    }
    const ms = m.style;
    ms.cssText =
      'position:absolute;visibility:hidden;pointer-events:none;top:0;left:-9999px;overflow:hidden;white-space:pre-wrap;overflow-wrap:break-word;box-sizing:border-box;height:auto;';
    for (const p of MIRROR_PROPS) ms.setProperty(p, cs.getPropertyValue(p));
    const scrollbar = ta.offsetWidth - ta.clientWidth - bl - (parseFloat(cs.borderRightWidth) || 0);
    ms.width = `${ta.offsetWidth - Math.max(0, scrollbar)}px`;
    const text = ta.value;
    m.textContent = text.slice(0, pos);
    const marker = doc.createElement('span');
    marker.textContent = text.slice(pos, pos + 60).split(/\s/, 1)[0] || '.';
    m.appendChild(marker);
    return {
      left: bl + marker.offsetLeft - ta.scrollLeft,
      top: bt + marker.offsetTop - ta.scrollTop,
      height: lh,
    };
  }

  // ---- events ----

  protected onInput(e: Event): void {
    const text = (e.target as HTMLTextAreaElement).value;
    this.value.set(text);
    this.onChange(text);
    this.detect();
  }

  protected onCaretMove(e: Event): void {
    if (e instanceof KeyboardEvent && this.open() && ['ArrowUp', 'ArrowDown', 'Enter', 'Tab', 'Escape'].includes(e.key)) return;
    this.detect();
  }

  protected onBlur(): void {
    this.onTouched();
    this.hide();
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (!this.open() || e.isComposing) return;
    const n = this.matches().length;
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        if (!n) return;
        e.preventDefault();
        this.focusedIdx.set((this.focusedIdx() + (e.key === 'ArrowDown' ? 1 : -1) + n) % n);
        scrollIntoContainer(this.listBox()?.nativeElement, this.host.nativeElement.ownerDocument.getElementById(this.activeId() ?? ''));
        break;
      case 'Enter':
      case 'Tab':
        if (!n) return;
        e.preventDefault();
        this.pick(this.focusedIdx());
        break;
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        this.dismissedAt = this.ctx()?.start ?? null;
        this.hide();
        break;
    }
  }

  // ---- inserting ----

  protected pick(index: number): void {
    const row = this.matches()[index];
    const c = this.ctx();
    if (!row || !c) return;
    const ta = this.box().nativeElement;
    const text = ta.value;
    const after = text.slice(c.caret);
    const space = this.appendSpace() && !/^\s/.test(after) ? ' ' : '';
    const insert = `${c.trigger.char}${row.label}${space}`;
    const next = text.slice(0, c.start) + insert + after;
    const caret = c.start + insert.length + (this.appendSpace() && space === '' ? 1 : 0);
    ta.value = next;
    ta.setSelectionRange(caret, caret);
    this.value.set(next);
    this.onChange(next);
    const sel: TngMentionSelection = { trigger: c.trigger.char, item: row.item, label: row.label };
    this.pickedItems.update((l) => (l.some((x) => x.trigger === sel.trigger && x.label === sel.label) ? l : [...l, sel]));
    // without the trailing space the caret still touches the word, so keep the list closed for it
    this.dismissedAt = this.appendSpace() ? null : c.start;
    this.hide();
    this.ctx.set(null);
    this.mentionSelected.emit(sel);
    ta.focus();
  }
}
