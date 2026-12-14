import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  numberAttribute,
  OnDestroy,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewContainerRef,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, TngTextPipe } from '../i18n/i18n';
import { TngOverlayPanel, tngUid } from '../overlay/overlay';
import {
  optionDisabledOf,
  optionLabelWith,
  optionValueOf,
  TngOptionLabelFn,
  resolveField,
  scrollIntoContainer,
  valuesEqual,
} from '../common/list-utils';
import { cssLengthToPx, virtualRange, virtualScrollTarget } from '../common/virtual-list';

export interface TngSelectChange {
  originalEvent?: Event;
  value: unknown;
  option?: unknown;
}

interface FlatItem {
  id: string;
  type: 'group' | 'option';
  option: unknown;
  label: string;
  value: unknown;
  disabled: boolean;
  /** 1-based position among the options (groups do not count). */
  pos: number;
}

/**
 * A dropdown that picks one value. Options are plain values or objects; `optionLabel` and `optionValue`
 * name the fields. Use `<ng-template #item let-option>` and `<ng-template #selectedItem let-option>` to
 * customise how options are drawn.
 *
 * @example
 * ```html
 * <tng-select [options]="cities" optionLabel="name" optionValue="code" [filter]="true" [(ngModel)]="code" />
 * ```
 */
@Component({
  selector: 'tng-select',
  imports: [NgTemplateOutlet, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: '../common/list.scss',
  styles: [
    `
      .tng-select__spinner {
        flex: none;
        width: 0.9rem;
        height: 0.9rem;
        border: 2px solid var(--tng-border-strong);
        border-top-color: var(--tng-primary);
        border-radius: 50%;
        animation: tng-select-spin 0.7s linear infinite;
      }
      @keyframes tng-select-spin {
        to {
          transform: rotate(360deg);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .tng-select__spinner {
          animation-duration: 2s;
        }
      }
    `,
  ],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngSelect), multi: true }],
  host: {
    class: 'tng-select',
    '[class.tng-focus]': 'focused()',
    '[class.tng-select--open]': 'open()',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-valid]': 'valid() && !invalid()',
    '[class.tng-filled]': 'hasValue()',
    '[class.tng-select--loading]': 'loading()',
    '[class.tng-fluid]': 'fluid()',
    '[class.tng-select--sm]': 'size() === "small"',
    '[class.tng-select--lg]': 'size() === "large"',
    '(click)': 'onHostClick($event)',
  },
  template: `
    @if (editable()) {
      <input
        #trigger
        type="text"
        class="tng-select__label"
        role="combobox"
        aria-haspopup="listbox"
        [attr.autocomplete]="autocomplete()"
        [attr.id]="inputId() || null"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="open() ? listId : null"
        [attr.aria-label]="ariaLabel() || placeholder() || null"
        [attr.aria-labelledby]="ariaLabelledBy() || null"
        [attr.aria-busy]="loading() || null"
        [attr.aria-activedescendant]="activeId()"
        [attr.placeholder]="placeholder() || null"
        [disabled]="isDisabled()"
        [attr.tabindex]="isDisabled() ? -1 : tabindex()"
        [value]="editText()"
        (input)="onEditInput($event)"
        (keydown)="onKeydown($event)"
        (focus)="onFocusIn($event)"
        (blur)="onFocusOut($event)"
      />
    } @else {
    <span
      #trigger
      class="tng-select__label"
      role="combobox"
      aria-haspopup="listbox"
      [class.tng-select__label--placeholder]="!selected()"
      [attr.id]="inputId() || null"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="open() ? listId : null"
      [attr.aria-label]="ariaLabel() || placeholder() || null"
      [attr.aria-labelledby]="ariaLabelledBy() || null"
      [attr.aria-busy]="loading() || null"
      [attr.aria-disabled]="isDisabled() || null"
      [attr.aria-activedescendant]="activeId()"
      [attr.tabindex]="isDisabled() ? -1 : tabindex()"
      (keydown)="onKeydown($event)"
      (focus)="onFocusIn($event)"
      (blur)="onFocusOut($event)"
    >
      @if (selected(); as s) {
        @if (selectedTpl(); as t) {
          <ng-container [ngTemplateOutlet]="t" [ngTemplateOutletContext]="{ $implicit: s.option }" />
        } @else {
          {{ selectedText() }}
        }
      } @else {
        {{ placeholder() || ' ' }}
      }
    </span>
    }
    @if (showClear() && hasValue() && !isDisabled()) {
      <button type="button" class="tng-select__clear" tabindex="-1" [attr.aria-label]="undefined | tngText: 'tng.select.clearLabel' : 'Clear'" (click)="onClear($event)">
        <svg viewBox="0 0 16 16" width="12" height="12"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /></svg>
      </button>
    }
    @if (loading()) {
      <span class="tng-select__spinner" role="status" [attr.aria-label]="undefined | tngText: 'tng.select.loadingLabel' : 'Loading'"></span>
    }
    <span class="tng-select__chevron" aria-hidden="true">
      <svg viewBox="0 0 16 16" width="14" height="14"><path d="M3.5 6l4.5 4.5L12.5 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" /></svg>
    </span>

    <ng-template #panelTpl>
      <div class="tng-list-panel" [style.max-width.px]="null" (mousedown)="onPanelMouseDown($event)">
        @if (filter()) {
          <div class="tng-list-panel__header">
            <input
              #filterInput
              type="text"
              class="tng-list-panel__filter"
              autocomplete="off"
              role="searchbox"
              [attr.placeholder]="filterPlaceholder() | tngText: 'tng.select.filterPlaceholder' : 'Search'"
              [attr.aria-label]="filterPlaceholder() | tngText: 'tng.select.filterPlaceholder' : 'Search'"
              [value]="filterText()"
              (input)="onFilterInput($event)"
              (keydown)="onKeydown($event)"
              (focus)="onFocusIn($event)"
              (blur)="onFocusOut($event)"
            />
          </div>
        }
        <div
          #listBox
          class="tng-list-panel__scroll"
          [style.max-height]="scrollHeight()"
          [style.height.px]="virtualScroll() && flat().length ? viewportPx() : null"
          (scroll)="onListScroll()"
        >
          <ul
            class="tng-list-panel__list"
            [class.tng-list-panel__list--virtual]="virtualScroll()"
            role="listbox"
            [id]="listId"
            [style.height.px]="virtualScroll() && flat().length ? flat().length * itemSize() : null"
          >
            @for (w of windowed(); track w.it.id) {
              @if (w.it.type === 'group') {
                <li class="tng-list-panel__group" role="presentation" [style.top.px]="virtualScroll() ? w.i * itemSize() : null" [style.height.px]="virtualScroll() ? itemSize() : null">{{ w.it.label }}</li>
              } @else {
                <li
                  class="tng-list-panel__option"
                  role="option"
                  [id]="w.it.id"
                  [class.tng-list-panel__option--selected]="isSelected(w.it)"
                  [class.tng-focus]="w.i === focusedIdx()"
                  [class.tng-disabled]="w.it.disabled"
                  [attr.aria-selected]="isSelected(w.it)"
                  [attr.aria-disabled]="w.it.disabled || null"
                  [attr.aria-setsize]="virtualScroll() ? flatCount() : null"
                  [attr.aria-posinset]="virtualScroll() ? w.it.pos : null"
                  [style.top.px]="virtualScroll() ? w.i * itemSize() : null"
                  [style.height.px]="virtualScroll() ? itemSize() : null"
                  (click)="onOptionClick($event, w.it)"
                  (mouseenter)="onOptionHover(w.i, w.it)"
                >
                  @if (itemTpl(); as t) {
                    <ng-container [ngTemplateOutlet]="t" [ngTemplateOutletContext]="{ $implicit: w.it.option, index: w.i }" />
                  } @else {
                    <span class="tng-list-panel__label">{{ w.it.label }}</span>
                  }
                  @if (checkmark() && isSelected(w.it)) {
                    <svg class="tng-list-panel__check" viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
                  }
                </li>
              }
            } @empty {
              <li class="tng-list-panel__empty" role="option" aria-disabled="true">
                @if (loading()) {
                  {{ loadingMessage() | tngText: 'tng.select.loadingMessage' : 'Loading...' }}
                } @else {
                {{ filterText() ? (emptyFilterMessage() | tngText: 'tng.select.emptyFilterMessage' : 'No results found') : (emptyMessage() | tngText: 'tng.select.emptyMessage' : 'No options available') }}
                }
              </li>
            }
          </ul>
        </div>
      </div>
    </ng-template>
  `,
})
export class TngSelect implements ControlValueAccessor, OnDestroy {
  /** List of options to choose from. */
  readonly options = input<readonly unknown[] | null | undefined>();
  /** Property of an option object used as its label; plain values are shown as they are. */
  readonly optionLabel = input<string | null | undefined>();
  /** Function that returns the label of an option (list, search and selected value), for labels that are built from several fields. Wins over `optionLabel` and `optionLabelPrefix`. */
  readonly optionLabelFn = input<TngOptionLabelFn | null | undefined>();
  /** Translation prefix: the label of an option is looked up as `<prefix><label>` in `TngI18n` (the plain label when no text exists), so a list of codes shows translated names. */
  readonly optionLabelPrefix = input<string | null | undefined>();
  /** Function that returns the text shown in the closed field for the selected option, when it should differ from the list label (for example `+1` for `+1 (United States)`). Ignored when a `#selectedItem` template is given. */
  readonly selectedLabelFn = input<TngOptionLabelFn | null | undefined>();
  /** Property of an option object used as its value; the whole option is used when unset. */
  readonly optionValue = input<string | null | undefined>();
  /** Property of an option object that marks it as disabled. */
  readonly optionDisabled = input<string | null | undefined>();
  /** Property of a group that holds its label (default label). */
  readonly optionGroupLabel = input('label');
  /** Property of a group that holds its options (default items). */
  readonly optionGroupChildren = input('items');
  /** Options are groups: `{ label, items: [...] }`. */
  readonly group = input(false, { transform: booleanAttribute });
  /** Text shown when nothing is selected. */
  readonly placeholder = input<string | null | undefined>();
  /** Shows a button that clears the selection when true. */
  readonly showClear = input(false, { transform: booleanAttribute });
  /** The `autocomplete` attribute of the text field, for example `address-level1`. Only an `editable` select has a text field; a plain select is not an input, so the browser cannot fill it. Default `off`. */
  readonly autocomplete = input('off');
  /** What clearing writes to the form: `null` (default) or, for forms whose "nothing chosen" is empty text, `''`. */
  readonly emptyValue = input<unknown>(null);
  /** For a select used as an action ("add item"): the pick is announced and written, then the field shows nothing again. */
  readonly resetAfterSelect = input(false, { transform: booleanAttribute });
  /** Shows a search box at the top of the list. */
  readonly filter = input(false, { transform: booleanAttribute });
  /** Comma separated fields to match the search text against; defaults to the label. */
  readonly filterBy = input<string | null | undefined>();
  /** Placeholder of the search box. */
  readonly filterPlaceholder = input('Search');
  /** Text shown when there are no options. */
  readonly emptyMessage = input('No options available');
  /** Text shown when the search matches no option. */
  readonly emptyFilterMessage = input('No results found');
  /** Disables the control when true. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid when true. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Shows the success look (green border) when true. Like `invalid`, it only draws: bind it yourself. `invalid` wins when both are set. */
  readonly valid = input(false, { transform: booleanAttribute });
  /** Stretches the control to the full width of its container when true. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** Property that uniquely identifies an option object, used to compare values. */
  readonly dataKey = input<string | null | undefined>();
  /** Id for the focusable element, so an external label can point to it. */
  readonly inputId = input<string | null | undefined>();
  /** Accessible name of the control. */
  readonly ariaLabel = input<string | null | undefined>();
  /** Tab order of the control (default 0). */
  readonly tabindex = input(0, { transform: numberAttribute });
  /** Maximum height of the option list as a CSS length (default 14rem). */
  readonly scrollHeight = input('14rem');
  /** Renders only the options in view (fixed row height `itemSize`), so lists of 100,000 options stay fast. */
  readonly virtualScroll = input(false, { transform: booleanAttribute });
  /** Height of one option row in pixels while `virtualScroll` is on. */
  readonly itemSize = input(36, { transform: numberAttribute });
  /** Filters the options by the search text (default). Turn off to filter on your side from `filterChange`, for example on a server. */
  readonly filterLocal = input(true, { transform: booleanAttribute });
  /** Visual size of the control: small, large, or medium when unset. */
  readonly size = input<'small' | 'large' | null | undefined>();
  /** Shows a spinner and marks the control busy while options load (default false). */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Text shown in the empty list while `loading` is on. */
  readonly loadingMessage = input('Loading...');
  /**
   * Lets the user type a custom value that is not in the list (default false). A typed value is emitted as a string, even when the options
   * are numbers; `TngSelectChange.value` is typed `unknown`, so narrow it (`typeof v === 'string'`) before use.
   */
  readonly editable = input(false, { transform: booleanAttribute });
  /** Shows a check mark on the selected option (default true). */
  readonly checkmark = input(true, { transform: booleanAttribute });
  /** Id of the element that labels the control, for `aria-labelledby`. */
  readonly ariaLabelledBy = input<string | null | undefined>();

  /** Emits the new value and the originating event when the user selects an option. */
  readonly changed = output<TngSelectChange>();
  /** Emits the event when the user clears the selection. */
  readonly cleared = output<Event>();
  /** Emits when the option list opens. */
  readonly opened = output<void>();
  /** Emits when the option list closes. */
  readonly closed = output<void>();
  readonly focused$ = output<Event>({ alias: 'focused' });
  /** Emits the event when the control loses focus. */
  readonly blurred = output<Event>();
  /** Emits the search text when the user types in the search box. */
  readonly filtered = output<string>();
  /** Emits the search text when it changes (same as `filtered`); use it to load matching options from a server. */
  readonly filterChange = output<string>();

  /** Template for each option in the list. Context: `$implicit` is the option, `index` its position. */
  private readonly itemRef = contentChild('item', { read: TemplateRef });
  /** Template for the selected value shown in the field. Context: `$implicit` is the option. */
  private readonly selectedItemRef = contentChild('selectedItem', { read: TemplateRef });
  protected readonly itemTpl = computed(() => this.itemRef() ?? null);
  protected readonly selectedTpl = computed(() => this.selectedItemRef() ?? null);

  private readonly trigger = viewChild<ElementRef<HTMLElement>>('trigger');
  private readonly filterInput = viewChild<ElementRef<HTMLInputElement>>('filterInput');
  private readonly listBox = viewChild<ElementRef<HTMLElement>>('listBox');
  private readonly panelTpl = viewChild<TemplateRef<unknown>>('panelTpl');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly i18n = inject(TngI18n);
  private readonly injector = inject(Injector);
  protected readonly listId = tngUid('tng-select-list');
  private readonly uid = tngUid('tng-select-opt');

  protected readonly value = signal<unknown>(null);
  private readonly disabledState = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.disabledState());
  protected readonly open = signal(false);
  protected readonly focused = signal(false);
  protected readonly filterText = signal('');
  protected readonly focusedIdx = signal(-1);
  private readonly scrollTop = signal(0);
  private readonly pickedItem = signal<FlatItem | null>(null);
  /** Text typed into an editable select; null while the field shows the stored value. */
  private readonly typing = signal<string | null>(null);

  private onModelChange: (v: unknown) => void = () => undefined;
  private onModelTouched: () => void = () => undefined;
  private typeBuffer = '';
  private typeTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly panel = new TngOverlayPanel(inject(ViewContainerRef), () => this.host.nativeElement, {
    template: () => this.panelTpl(),
    onOutside: () => this.hide(false),
    onAutoClose: () => this.afterHide(false),
  });

  private build(q: string): FlatItem[] {
    const out: FlatItem[] = [];
    const opts = this.options() ?? [];
    const label = this.optionLabel();
    const fn = this.optionLabelFn();
    const prefix = this.optionLabelPrefix();
    const tr = (k: string, f: string) => this.i18n.tr(k, f);
    const labelOf = (o: unknown) => optionLabelWith(o, label, fn, prefix, tr);
    const fields = (this.filterBy() ?? '').split(',').map((f) => f.trim()).filter(Boolean);
    const matches = (o: unknown): boolean => {
      if (!q || !this.filterLocal()) return true;
      const targets = fields.length ? fields.map((f) => String(resolveField(o, f) ?? '')) : [labelOf(o)];
      return targets.some((t) => t.toLowerCase().includes(q));
    };
    let pos = 0;
    const add = (o: unknown) =>
      out.push({
        pos: ++pos,
        id: `${this.uid}-${out.length}`,
        type: 'option',
        option: o,
        label: labelOf(o),
        value: optionValueOf(o, this.optionValue()),
        disabled: optionDisabledOf(o, this.optionDisabled()),
      });
    if (this.group()) {
      for (const g of opts) {
        const kept = ((resolveField(g, this.optionGroupChildren()) as unknown[] | null | undefined) ?? []).filter(matches);
        if (q && !kept.length) continue;
        out.push({ id: `${this.uid}-${out.length}`, type: 'group', option: g, label: String(resolveField(g, this.optionGroupLabel()) ?? ''), value: null, disabled: true, pos: 0 });
        kept.forEach(add);
      }
    } else opts.filter(matches).forEach(add);
    return out;
  }

  private readonly base = computed(() => this.build(''));
  private readonly all = computed(() => this.base().filter((i) => i.type === 'option'));
  protected readonly flat = computed(() => {
    const q = this.filterText().trim().toLowerCase();
    return q && this.filterLocal() ? this.build(q) : this.base();
  });
  protected readonly flatCount = computed(() => {
    let n = 0;
    for (const it of this.flat()) if (it.type === 'option') n++;
    return n;
  });
  /** Height of the scrolling viewport in pixels while `virtualScroll` is on. */
  protected readonly viewportPx = computed(() => Math.min(this.flat().length * this.itemSize(), cssLengthToPx(this.scrollHeight())));
  /** The items to draw, each with its index in the full list: all of them, or just the visible window. */
  protected readonly windowed = computed(() => {
    const items = this.flat();
    if (!this.virtualScroll()) return items.map((it, i) => ({ it, i }));
    const { start, end } = virtualRange(this.scrollTop(), this.viewportPx(), this.itemSize(), items.length);
    const out: { it: FlatItem; i: number }[] = [];
    for (let i = start; i < end; i++) out.push({ it: items[i], i });
    return out;
  });
  protected readonly selected = computed(() => {
    const v = this.value();
    if (v === null || v === undefined) return undefined;
    const found = this.all().find((i) => valuesEqual(i.value, v, this.dataKey()));
    // with server-side filtering the chosen option may not be in the current results: keep the one that was picked
    if (!found) {
      const p = this.pickedItem();
      if (p && valuesEqual(p.value, v, this.dataKey())) return p;
    }
    return found;
  });
  /** Text of the selected option in the closed field: `selectedLabelFn` when set, else the list label. */
  protected readonly selectedText = computed(() => {
    const s = this.selected();
    if (!s) return '';
    const fn = this.selectedLabelFn();
    if (!fn) return s.label;
    const r = fn(s.option);
    return r === null || r === undefined ? '' : String(r);
  });
  protected readonly hasValue = computed(() => {
    const v = this.value();
    return v !== null && v !== undefined && v !== '';
  });
  protected readonly editText = computed(() => {
    const t = this.typing();
    if (t !== null) return t;
    const s = this.selected();
    if (s) return s.label;
    return this.hasValue() ? String(this.value()) : '';
  });
  protected readonly activeId = computed(() => {
    const i = this.focusedIdx();
    return this.open() && i >= 0 ? (this.flat()[i]?.id ?? null) : null;
  });

  writeValue(v: unknown): void {
    this.value.set(v ?? null);
    this.typing.set(null);
  }
  registerOnChange(fn: (v: unknown) => void): void {
    this.onModelChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onModelTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.disabledState.set(d);
  }

  ngOnDestroy(): void {
    this.panel.close();
    if (this.typeTimer) clearTimeout(this.typeTimer);
  }

  focus(): void {
    this.trigger()?.nativeElement.focus();
  }

  protected isSelected(it: FlatItem): boolean {
    const v = this.value();
    return v !== null && v !== undefined && valuesEqual(it.value, v, this.dataKey());
  }

  protected onHostClick(e: MouseEvent): void {
    if (this.isDisabled()) return;
    if ((e.target as HTMLElement).closest('.tng-select__clear')) return;
    if (this.editable() && (e.target as HTMLElement).tagName === 'INPUT') {
      this.show();
      return;
    }
    if (this.open()) this.hide(true);
    else {
      this.focus();
      this.show();
    }
  }

  show(): void {
    if (this.open() || this.isDisabled()) return;
    this.filterText.set('');
    this.scrollTop.set(0);
    const sel = this.flat().findIndex((i) => i.type === 'option' && this.isSelected(i));
    this.focusedIdx.set(sel >= 0 ? sel : this.step(-1, 1));
    this.open.set(true);
    this.panel.open();
    this.opened.emit();
    afterNextRender(
      () => {
        if (this.filter()) this.filterInput()?.nativeElement.focus();
        this.reveal();
      },
      { injector: this.injector },
    );
  }

  hide(refocus = true): void {
    if (!this.open()) return;
    this.panel.close();
    this.afterHide(refocus);
  }

  private afterHide(refocus: boolean): void {
    if (!this.open()) return;
    this.typing.set(null);
    this.open.set(false);
    this.focusedIdx.set(-1);
    this.filterText.set('');
    this.closed.emit();
    if (refocus) this.focus();
    else if (!this.hasFocusWithin()) this.blurredNow();
  }

  private hasFocusWithin(): boolean {
    const a = this.host.nativeElement.ownerDocument.activeElement;
    return !!a && (this.host.nativeElement.contains(a) || !!this.panel.element?.contains(a));
  }

  protected onOptionClick(e: Event, it: FlatItem): void {
    if (!it.disabled) this.pick(it, e);
  }
  protected onOptionHover(i: number, it: FlatItem): void {
    if (!it.disabled) this.focusedIdx.set(i);
  }

  private pick(it: FlatItem, e?: Event): void {
    this.typing.set(null);
    if (this.value() !== it.value) {
      this.pickedItem.set(it);
      this.value.set(it.value);
      this.onModelChange(it.value);
      this.changed.emit({ originalEvent: e, value: it.value, option: it.option });
    }
    if (this.resetAfterSelect()) {
      this.pickedItem.set(null);
      this.value.set(null);
      this.onModelChange(this.emptyValue());
    }
    this.hide(true);
  }

  protected onClear(e: Event): void {
    e.stopPropagation();
    if (this.isDisabled()) return;
    this.value.set(null);
    this.typing.set(null);
    this.onModelChange(this.emptyValue());
    this.onModelTouched();
    this.changed.emit({ originalEvent: e, value: this.emptyValue(), option: null });
    this.cleared.emit(e);
  }

  protected onEditInput(e: Event): void {
    const text = (e.target as HTMLInputElement).value;
    this.typing.set(text);
    if (!this.open()) this.show();
    this.filterText.set(text);
    this.focusedIdx.set(this.step(-1, 1));
    this.scrollTop.set(0);
    const match = this.all().find((i) => i.label.toLowerCase() === text.trim().toLowerCase());
    const v = match ? match.value : text === '' ? this.emptyValue() : text;
    if (match) this.pickedItem.set(match);
    this.value.set(v);
    this.onModelChange(v);
    this.changed.emit({ originalEvent: e, value: v, option: match?.option });
    this.filtered.emit(text);
    this.filterChange.emit(text);
    this.panel.position();
  }

  protected onFilterInput(e: Event): void {
    const text = (e.target as HTMLInputElement).value;
    this.filterText.set(text);
    this.focusedIdx.set(this.step(-1, 1));
    const box = this.listBox()?.nativeElement;
    if (box) box.scrollTop = 0;
    this.scrollTop.set(0);
    this.filtered.emit(text);
    this.filterChange.emit(text);
    this.panel.position();
  }

  protected onFocusIn(e: Event): void {
    if (!this.focused()) {
      this.focused.set(true);
      this.focused$.emit(e);
    }
  }
  protected onFocusOut(e: Event): void {
    const next = (e as FocusEvent).relatedTarget as Node | null;
    if (next && (this.host.nativeElement.contains(next) || this.panel.element?.contains(next))) return;
    if (this.open() && this.filter()) return;
    this.blurredNow(e);
  }
  private blurredNow(e?: Event): void {
    if (!this.focused()) return;
    this.focused.set(false);
    this.onModelTouched();
    this.blurred.emit(e ?? new Event('blur'));
  }

  protected onPanelMouseDown(e: MouseEvent): void {
    if ((e.target as HTMLElement).tagName !== 'INPUT') e.preventDefault();
  }

  private step(from: number, dir: 1 | -1): number {
    const items = this.flat();
    let i = from + dir;
    while (i >= 0 && i < items.length) {
      if (items[i].type === 'option' && !items[i].disabled) return i;
      i += dir;
    }
    return from >= 0 && from < items.length && items[from].type === 'option' ? from : -1;
  }

  protected onListScroll(): void {
    if (this.virtualScroll()) this.scrollTop.set(this.listBox()?.nativeElement.scrollTop ?? 0);
  }

  private reveal(): void {
    const i = this.focusedIdx();
    if (this.virtualScroll()) {
      const box = this.listBox()?.nativeElement;
      if (!box || i < 0) return;
      const to = virtualScrollTarget(i, box.scrollTop, this.viewportPx(), this.itemSize());
      if (to !== null) {
        box.scrollTop = to;
        this.scrollTop.set(to);
      }
      return;
    }
    const id = i >= 0 ? this.flat()[i]?.id : null;
    scrollIntoContainer(this.listBox()?.nativeElement, id ? this.host.nativeElement.ownerDocument.getElementById(id) : null);
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (this.isDisabled()) return;
    const inInput = (e.target as HTMLElement).tagName === 'INPUT';
    const open = this.open();
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        e.preventDefault();
        if (!open) {
          this.show();
          break;
        }
        if (e.key === 'ArrowUp' && e.altKey) {
          this.hide(true);
          break;
        }
        this.focusedIdx.set(this.step(this.focusedIdx(), e.key === 'ArrowDown' ? 1 : -1));
        this.reveal();
        break;
      case 'Home':
      case 'End':
        if (inInput || !open) break;
        e.preventDefault();
        this.focusedIdx.set(e.key === 'Home' ? this.step(-1, 1) : this.step(this.flat().length, -1));
        this.reveal();
        break;
      case 'Enter':
      case ' ': {
        if (e.key === ' ' && inInput) break;
        e.preventDefault();
        if (e.key === ' ' && this.typeBuffer) {
          // a space in the middle of a type-ahead word is a letter, not a selection
          this.typeAhead(' ', e);
          break;
        }
        if (!open) {
          this.show();
          break;
        }
        const it = this.flat()[this.focusedIdx()];
        if (it && it.type === 'option' && !it.disabled) this.pick(it, e);
        else this.hide(true);
        break;
      }
      case 'Escape':
        if (open) {
          e.preventDefault();
          this.hide(true);
        }
        break;
      case 'Tab':
        if (open) this.hide(true);
        break;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && !inInput) {
          e.preventDefault();
          this.typeAhead(e.key, e);
        }
    }
  }

  private typeAhead(ch: string, e: Event): void {
    this.typeBuffer += ch.toLowerCase();
    if (this.typeTimer) clearTimeout(this.typeTimer);
    this.typeTimer = setTimeout(() => (this.typeBuffer = ''), 600);
    const items = this.flat();
    const start = this.open() ? this.focusedIdx() : items.findIndex((i) => i.type === 'option' && this.isSelected(i));
    for (let n = 1; n <= items.length; n++) {
      const idx = (start + n + items.length) % items.length;
      const it = items[idx];
      if (it.type !== 'option' || it.disabled || !it.label.toLowerCase().startsWith(this.typeBuffer)) continue;
      if (this.open()) {
        this.focusedIdx.set(idx);
        this.reveal();
      } else this.pick(it, e);
      return;
    }
  }
}
