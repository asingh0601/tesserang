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
import { TngOverlayPanel, tngUid } from '../overlay/overlay';
import { TngI18n, TngTextPipe, tngText } from '../i18n/i18n';
import { optionDisabledOf, optionLabelWith, optionValueOf, TngOptionLabelFn, resolveField, scrollIntoContainer, valuesEqual } from '../common/list-utils';
import { cssLengthToPx, virtualRange, virtualScrollTarget } from '../common/virtual-list';

export interface TngMultiSelectChange {
  originalEvent?: Event;
  value: unknown[];
}

interface Item {
  id: string;
  option: unknown;
  label: string;
  value: unknown;
  disabled: boolean;
  pos: number;
}

/**
 * A dropdown that picks several values; the model is an array. Selected values show as chips.
 *
 * @example
 * ```html
 * <tng-multi-select [options]="options" optionLabel="name" optionValue="id" virtualScroll [filter]="true" [(ngModel)]="ids" />
 * ```
 */
@Component({
  selector: 'tng-multi-select',
  imports: [NgTemplateOutlet, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: '../common/list.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngMultiSelect), multi: true }],
  host: {
    class: 'tng-select tng-multiselect',
    '[class.tng-focus]': 'focused()',
    '[class.tng-select--open]': 'open()',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-valid]': 'valid() && !invalid()',
    '[class.tng-fluid]': 'fluid()',
    '(click)': 'onHostClick($event)',
  },
  template: `
    <div
      #trigger
      class="tng-select__label tng-multiselect__value"
      role="combobox"
      aria-haspopup="listbox"
      [attr.id]="inputId() || null"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="open() ? listId : null"
      [attr.aria-label]="ariaLabel() || placeholder() || null"
      [attr.aria-activedescendant]="activeId()"
      [attr.tabindex]="isDisabled() ? -1 : tabindex()"
      (keydown)="onKeydown($event)"
      (focus)="onFocusIn()"
      (blur)="onFocusOut($event)"
    >
      @if (!selectedItems().length) {
        <span class="tng-select__label--placeholder">{{ placeholder() || ' ' }}</span>
      } @else if (display() === 'comma') {
        {{ summary() }}
      } @else {
        @for (s of shownChips(); track s.id) {
          <span class="tng-multiselect__chip">
            {{ s.label }}
            @if (!isDisabled()) {
              <button type="button" class="tng-multiselect__chip-x" tabindex="-1" [attr.aria-label]="undefined | tngText: 'tng.multiSelect.removeLabel' : 'Remove {label}' : { label: s.label }" (click)="remove($event, s)">
                <svg viewBox="0 0 16 16" width="10" height="10"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" /></svg>
              </button>
            }
          </span>
        }
        @if (hiddenCount() > 0) {
          <span class="tng-multiselect__chip tng-multiselect__chip--more">+{{ hiddenCount() }}</span>
        }
      }
    </div>
    @if (showClear() && selectedItems().length && !isDisabled()) {
      <button type="button" class="tng-select__clear" tabindex="-1" [attr.aria-label]="undefined | tngText: 'tng.multiSelect.clearAll' : 'Clear all'" (click)="clearAll($event)">
        <svg viewBox="0 0 16 16" width="12" height="12"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /></svg>
      </button>
    }
    <span class="tng-select__chevron" aria-hidden="true">
      <svg viewBox="0 0 16 16" width="14" height="14"><path d="M3.5 6l4.5 4.5L12.5 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" /></svg>
    </span>

    <ng-template #panelTpl>
      <div class="tng-list-panel" (mousedown)="onPanelMouseDown($event)">
        @if (filter() || showToggleAll()) {
          <div class="tng-list-panel__header tng-multiselect__head">
            @if (showToggleAll() && !filterText()) {
              <button type="button" class="tng-list-panel__box" [class.tng-list-panel__box--on]="allSelected()" [attr.aria-label]="allSelected() ? (undefined | tngText: 'tng.multiSelect.deselectAll' : 'Deselect all') : (undefined | tngText: 'tng.multiSelect.selectAll' : 'Select all')" (click)="toggleAll()">
                @if (allSelected()) {
                  <svg viewBox="0 0 16 16" width="12" height="12"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>
                }
              </button>
            }
            @if (filter()) {
              <input
                #filterInput
                type="text"
                class="tng-list-panel__filter"
                autocomplete="off"
                role="searchbox"
                [attr.placeholder]="filterPlaceholderText()"
                [attr.aria-label]="filterPlaceholderText()"
                [value]="filterText()"
                (input)="onFilterInput($event)"
                (keydown)="onKeydown($event)"
                (focus)="onFocusIn()"
                (blur)="onFocusOut($event)"
              />
            }
          </div>
        }
        <div
          #listBox
          class="tng-list-panel__scroll"
          [style.max-height]="scrollHeight()"
          [style.height.px]="virtualScroll() && visible().length ? viewportPx() : null"
          (scroll)="onListScroll()"
        >
          <ul
            class="tng-list-panel__list"
            [class.tng-list-panel__list--virtual]="virtualScroll()"
            role="listbox"
            aria-multiselectable="true"
            [id]="listId"
            [style.height.px]="virtualScroll() && visible().length ? visible().length * itemSize() : null"
          >
            @for (w of windowed(); track w.it.id) {
              <li
                class="tng-list-panel__option"
                role="option"
                [id]="w.it.id"
                [class.tng-focus]="w.i === focusedIdx()"
                [class.tng-disabled]="w.it.disabled"
                [attr.aria-selected]="isSelected(w.it)"
                [attr.aria-disabled]="w.it.disabled || null"
                [attr.aria-setsize]="virtualScroll() ? visible().length : null"
                [attr.aria-posinset]="virtualScroll() ? w.i + 1 : null"
                [style.top.px]="virtualScroll() ? w.i * itemSize() : null"
                [style.height.px]="virtualScroll() ? itemSize() : null"
                (click)="toggle(w.it, $event)"
                (mouseenter)="!w.it.disabled && focusedIdx.set(w.i)"
              >
                <span class="tng-list-panel__box" [class.tng-list-panel__box--on]="isSelected(w.it)" aria-hidden="true">
                  @if (isSelected(w.it)) {
                    <svg viewBox="0 0 16 16" width="12" height="12"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>
                  }
                </span>
                @if (itemTpl(); as t) {
                  <ng-container [ngTemplateOutlet]="t" [ngTemplateOutletContext]="{ $implicit: w.it.option, index: w.i }" />
                } @else {
                  <span class="tng-list-panel__label">{{ w.it.label }}</span>
                }
              </li>
            } @empty {
              <li class="tng-list-panel__empty" role="option" aria-disabled="true">{{ filterText() ? (emptyFilterMessage() | tngText: 'tng.multiSelect.emptyFilterMessage' : 'No results found') : (emptyMessage() | tngText: 'tng.multiSelect.emptyMessage' : 'No options available') }}</li>
            }
          </ul>
        </div>
      </div>
    </ng-template>
  `,
  styles: `
    .tng-multiselect { height: auto; padding-block: 0.25rem; }
    .tng-multiselect__value { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem; white-space: normal; }
    .tng-multiselect__chip {
      display: inline-flex; align-items: center; gap: 0.3rem; max-width: 100%;
      padding: 0.1rem 0.25rem 0.1rem 0.55rem; border-radius: 999px;
      background: color-mix(in srgb, var(--tng-primary) 14%, transparent); color: var(--tng-primary);
      font-size: 0.8125rem; font-weight: 600;
    }
    .tng-multiselect__chip--more { padding-right: 0.55rem; background: var(--tng-surface-raised); color: var(--tng-text-muted); }
    .tng-multiselect__chip-x {
      display: inline-flex; align-items: center; justify-content: center; width: 1.1rem; height: 1.1rem;
      border: 0; border-radius: 50%; background: transparent; color: inherit; cursor: pointer; padding: 0;
    }
    .tng-multiselect__chip-x:hover { background: color-mix(in srgb, var(--tng-primary) 25%, transparent); }
    .tng-multiselect__head { display: flex; align-items: center; gap: 0.5rem; }
    .tng-multiselect__head .tng-list-panel__box { cursor: pointer; background: var(--tng-surface); padding: 0; }
    .tng-multiselect__head .tng-list-panel__box--on { background: var(--tng-primary); }
  `,
})
export class TngMultiSelect implements ControlValueAccessor, OnDestroy {
  /** List of options to choose from. */
  readonly options = input<readonly unknown[] | null | undefined>();
  /** Property of an option object used as its label; plain values are shown as they are. */
  readonly optionLabel = input<string | null | undefined>();
  /** Function that returns the label of an option (list, search and chips). Wins over `optionLabel` and `optionLabelPrefix`. */
  readonly optionLabelFn = input<TngOptionLabelFn | null | undefined>();
  /** Translation prefix: the label of an option is looked up as `<prefix><label>` in `TngI18n` (the plain label when no text exists). */
  readonly optionLabelPrefix = input<string | null | undefined>();
  /** Property of an option object used as its value; the whole option is used when unset. */
  readonly optionValue = input<string | null | undefined>();
  /** Property of an option object that marks it as disabled. */
  readonly optionDisabled = input<string | null | undefined>();
  /** Text shown when nothing is selected. */
  readonly placeholder = input<string | null | undefined>();
  /** How selected values are shown in the field: chip (default) or comma. */
  readonly display = input<'chip' | 'comma'>('chip');
  /** Chips shown before collapsing the rest into "+n". 0 shows all. */
  readonly maxChips = input(0, { transform: numberAttribute });
  /** Shows a button that clears the selection when true. */
  readonly showClear = input(false, { transform: booleanAttribute });
  /** Shows a search box at the top of the list when true. */
  readonly filter = input(false, { transform: booleanAttribute });
  /** Comma separated option fields the search text is matched against; defaults to the label. */
  readonly filterBy = input<string | null | undefined>();
  /** Placeholder of the search box. */
  readonly filterPlaceholder = input('Search');
  /** Shows the select-all checkbox in the list header when true (default). */
  readonly showToggleAll = input(true, { transform: booleanAttribute });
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

  /** Emits the new selection and the originating event when the user changes the selection. */
  readonly changed = output<TngMultiSelectChange>();
  /** Emits the search text when it changes; use it to load matching options from a server (with `filterLocal` off). */
  readonly filterChange = output<string>();
  /** Emits when the option list opens. */
  readonly opened = output<void>();
  /** Emits when the option list closes. */
  readonly closed = output<void>();

  /** Template for each option. Context: `$implicit` is the option, `index` its position. */
  private readonly itemRef = contentChild('item', { read: TemplateRef });
  protected readonly itemTpl = computed(() => this.itemRef() ?? null);

  private readonly trigger = viewChild<ElementRef<HTMLElement>>('trigger');
  private readonly filterInput = viewChild<ElementRef<HTMLInputElement>>('filterInput');
  private readonly listBox = viewChild<ElementRef<HTMLElement>>('listBox');
  private readonly panelTpl = viewChild<TemplateRef<unknown>>('panelTpl');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly listId = tngUid('tng-ms-list');
  private readonly uid = tngUid('tng-ms-opt');

  protected readonly value = signal<unknown[]>([]);
  private readonly disabledState = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.disabledState());
  protected readonly open = signal(false);
  protected readonly focused = signal(false);
  protected readonly filterText = signal('');
  protected readonly focusedIdx = signal(-1);
  private readonly scrollTop = signal(0);
  private typeBuffer = '';
  private typeTimer: ReturnType<typeof setTimeout> | null = null;
  /** Options seen so far, by primitive value, so chips survive options being replaced by a server-side filter. */
  private readonly seen = new Map<unknown, Item>();

  private onModelChange: (v: unknown) => void = () => undefined;
  private onModelTouched: () => void = () => undefined;

  private readonly panel = new TngOverlayPanel(inject(ViewContainerRef), () => this.host.nativeElement, {
    template: () => this.panelTpl(),
    onOutside: () => this.hide(false),
    onAutoClose: () => this.afterHide(false),
  });

  private labelOf(o: unknown): string {
    return optionLabelWith(o, this.optionLabel(), this.optionLabelFn(), this.optionLabelPrefix(), (k, f) => this.i18n.tr(k, f));
  }

  private readonly items = computed<Item[]>(() => {
    const out = (this.options() ?? []).map((o, i) => ({
      id: `${this.uid}-${i}`,
      option: o,
      label: this.labelOf(o),
      value: optionValueOf(o, this.optionValue()),
      disabled: optionDisabledOf(o, this.optionDisabled()),
      pos: i + 1,
    }));
    if (!this.filterLocal()) for (const it of out) if (it.value === null || typeof it.value !== 'object') this.seen.set(it.value, it);
    return out;
  });
  protected readonly visible = computed(() => {
    const q = this.filterText().trim().toLowerCase();
    if (!q || !this.filterLocal()) return this.items();
    const fields = (this.filterBy() ?? '').split(',').map((f) => f.trim()).filter(Boolean);
    return this.items().filter((it) => (fields.length ? fields.map((f) => String(resolveField(it.option, f) ?? '')) : [it.label]).some((t) => t.toLowerCase().includes(q)));
  });
  /** Height of the scrolling viewport in pixels while `virtualScroll` is on. */
  protected readonly viewportPx = computed(() => Math.min(this.visible().length * this.itemSize(), cssLengthToPx(this.scrollHeight())));
  /** The items to draw, each with its index in the visible list: all of them, or just the visible window. */
  protected readonly windowed = computed(() => {
    const items = this.visible();
    if (!this.virtualScroll()) return items.map((it, i) => ({ it, i }));
    const { start, end } = virtualRange(this.scrollTop(), this.viewportPx(), this.itemSize(), items.length);
    const out: { it: Item; i: number }[] = [];
    for (let i = start; i < end; i++) out.push({ it: items[i], i });
    return out;
  });
  /** Selected primitive values, for fast lookups in large lists. */
  private readonly selectedPrimitives = computed(() => new Set(this.value().filter((v) => v === null || typeof v !== 'object')));
  private hasValue(itemValue: unknown): boolean {
    if (itemValue === null || typeof itemValue !== 'object') return this.selectedPrimitives().has(itemValue);
    return this.value().some((v) => valuesEqual(itemValue, v, this.dataKey()));
  }
  protected readonly selectedItems = computed(() => {
    const found = this.items().filter((it) => this.hasValue(it.value));
    if (this.filterLocal()) return found;
    // server-side filtering: values whose option is no longer in the list still need a chip
    const have = new Set(found.map((it) => it.value));
    const extra: Item[] = [];
    this.value().forEach((v, i) => {
      if (have.has(v) || found.some((it) => valuesEqual(it.value, v, this.dataKey()))) return;
      const known = v !== null && typeof v === 'object' ? undefined : this.seen.get(v);
      extra.push(known ?? { id: `${this.uid}-x${i}`, option: v, label: this.labelOf(v), value: v, disabled: false, pos: 0 });
    });
    return [...found, ...extra];
  });
  protected readonly shownChips = computed(() => (this.maxChips() > 0 ? this.selectedItems().slice(0, this.maxChips()) : this.selectedItems()));
  protected readonly hiddenCount = computed(() => this.selectedItems().length - this.shownChips().length);
  private readonly i18n = inject(TngI18n);
  protected readonly filterPlaceholderText = computed(() => tngText(this.i18n, 'tng.multiSelect.filterPlaceholder', this.filterPlaceholder(), 'Search'));
  protected readonly summary = computed(() => this.selectedItems().map((s) => s.label).join(', '));
  protected readonly allSelected = computed(() => {
    let any = false;
    for (const i of this.items()) {
      if (i.disabled) continue;
      any = true;
      if (!this.hasValue(i.value)) return false;
    }
    return any;
  });
  protected readonly activeId = computed(() => {
    const i = this.focusedIdx();
    return this.open() && i >= 0 ? (this.visible()[i]?.id ?? null) : null;
  });

  writeValue(v: unknown): void {
    this.value.set(Array.isArray(v) ? v : []);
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

  protected isSelected(it: Item): boolean {
    return this.hasValue(it.value);
  }

  private commit(next: unknown[], e?: Event): void {
    this.value.set(next);
    this.onModelChange(next);
    this.changed.emit({ originalEvent: e, value: next });
    // chips can wrap and change the trigger's height
    queueMicrotask(() => this.panel.position());
  }

  protected toggle(it: Item, e: Event): void {
    if (it.disabled) return;
    this.commit(this.isSelected(it) ? this.value().filter((v) => !valuesEqual(it.value, v, this.dataKey())) : [...this.value(), it.value], e);
  }
  protected toggleAll(): void {
    const enabled = this.items().filter((i) => !i.disabled);
    const disabled = this.items().filter((i) => i.disabled);
    const locked = disabled.length ? this.value().filter((v) => disabled.some((i) => valuesEqual(i.value, v, this.dataKey()))) : [];
    this.commit(this.allSelected() ? locked : [...locked, ...enabled.map((i) => i.value)]);
  }
  protected remove(e: Event, s: Item): void {
    e.stopPropagation();
    this.commit(this.value().filter((v) => !valuesEqual(s.value, v, this.dataKey())), e);
  }
  protected clearAll(e: Event): void {
    e.stopPropagation();
    this.commit([], e);
    this.onModelTouched();
  }

  protected onHostClick(e: MouseEvent): void {
    if (this.isDisabled()) return;
    if ((e.target as HTMLElement).closest('.tng-select__clear, .tng-multiselect__chip-x')) return;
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
    this.focusedIdx.set(this.visible().findIndex((i) => !i.disabled));
    this.open.set(true);
    this.panel.open();
    this.opened.emit();
    afterNextRender(() => this.filterInput()?.nativeElement.focus(), { injector: this.injector });
  }

  hide(refocus = true): void {
    if (!this.open()) return;
    this.panel.close();
    this.afterHide(refocus);
  }

  private afterHide(refocus: boolean): void {
    if (!this.open()) return;
    this.open.set(false);
    this.focusedIdx.set(-1);
    this.filterText.set('');
    this.closed.emit();
    if (refocus) this.focus();
  }

  protected onFilterInput(e: Event): void {
    const text = (e.target as HTMLInputElement).value;
    this.filterText.set(text);
    this.focusedIdx.set(this.visible().findIndex((i) => !i.disabled));
    const box = this.listBox()?.nativeElement;
    if (box) box.scrollTop = 0;
    this.scrollTop.set(0);
    this.filterChange.emit(text);
    this.panel.position();
  }

  protected onFocusIn(): void {
    this.focused.set(true);
  }
  protected onFocusOut(e: Event): void {
    const next = (e as FocusEvent).relatedTarget as Node | null;
    if (next && (this.host.nativeElement.contains(next) || this.panel.element?.contains(next))) return;
    if (this.open() && this.filter()) return;
    if (this.focused()) {
      this.focused.set(false);
      this.onModelTouched();
    }
  }
  protected onPanelMouseDown(e: MouseEvent): void {
    const t = e.target as HTMLElement;
    if (t.tagName !== 'INPUT') e.preventDefault();
  }

  protected onListScroll(): void {
    if (this.virtualScroll()) this.scrollTop.set(this.listBox()?.nativeElement.scrollTop ?? 0);
  }

  private reveal(i: number): void {
    const box = this.listBox()?.nativeElement;
    if (!box || i < 0) return;
    if (this.virtualScroll()) {
      const to = virtualScrollTarget(i, box.scrollTop, this.viewportPx(), this.itemSize());
      if (to !== null) {
        box.scrollTop = to;
        this.scrollTop.set(to);
      }
    } else scrollIntoContainer(box, this.host.nativeElement.ownerDocument.getElementById(this.visible()[i]?.id ?? ''));
  }

  private focusAt(i: number): void {
    this.focusedIdx.set(i);
    this.reveal(i);
  }

  private move(dir: 1 | -1): void {
    const items = this.visible();
    let i = this.focusedIdx() + dir;
    while (i >= 0 && i < items.length && items[i].disabled) i += dir;
    if (i >= 0 && i < items.length) this.focusAt(i);
  }

  private edge(first: boolean): void {
    const items = this.visible();
    let i = first ? 0 : items.length - 1;
    while (i >= 0 && i < items.length && items[i].disabled) i += first ? 1 : -1;
    if (i >= 0 && i < items.length) this.focusAt(i);
  }

  private typeAhead(ch: string): void {
    this.typeBuffer += ch.toLowerCase();
    if (this.typeTimer) clearTimeout(this.typeTimer);
    this.typeTimer = setTimeout(() => (this.typeBuffer = ''), 600);
    const items = this.visible();
    const start = this.focusedIdx();
    // one more character of the same letter cycles through the matches; otherwise match the whole buffer
    for (let n = this.typeBuffer.length > 1 ? 0 : 1; n <= items.length; n++) {
      const idx = (start + n + items.length) % items.length;
      const it = items[idx];
      if (it && !it.disabled && it.label.toLowerCase().startsWith(this.typeBuffer)) {
        this.focusAt(idx);
        return;
      }
    }
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (this.isDisabled()) return;
    const inInput = (e.target as HTMLElement).tagName === 'INPUT';
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        e.preventDefault();
        if (!this.open()) this.show();
        else this.move(e.key === 'ArrowDown' ? 1 : -1);
        break;
      case 'Home':
      case 'End':
        if (inInput || !this.open()) break;
        e.preventDefault();
        this.edge(e.key === 'Home');
        break;
      case 'Enter':
      case ' ': {
        if (e.key === ' ' && inInput) break;
        e.preventDefault();
        if (e.key === ' ' && this.typeBuffer && this.open()) {
          this.typeAhead(' ');
          break;
        }
        if (!this.open()) {
          this.show();
          break;
        }
        const it = this.visible()[this.focusedIdx()];
        if (it) this.toggle(it, e);
        break;
      }
      case 'Escape':
        if (this.open()) {
          e.preventDefault();
          this.hide(true);
        }
        break;
      case 'Tab':
        if (this.open()) this.hide(true);
        break;
      case 'Backspace':
        if (!inInput && this.value().length && !this.open()) this.commit(this.value().slice(0, -1), e);
        break;
      default:
        if (this.open() && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && !inInput && e.key !== ' ') {
          e.preventDefault();
          this.typeAhead(e.key);
        }
    }
  }
}
