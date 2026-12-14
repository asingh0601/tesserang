import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  forwardRef,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { tngUid } from '../overlay/overlay';
import { TngTextPipe } from '../i18n/i18n';
import {
  optionDisabledOf,
  optionLabelOf,
  optionValueOf,
  resolveField,
  scrollIntoContainer,
  valuesEqual,
} from '../common/list-utils';

export interface TngListboxChange {
  originalEvent?: Event;
  /** The new model: one value, or an array with `multiple`. */
  value: unknown;
}

interface Item {
  id: string;
  type: 'group' | 'option';
  option: unknown;
  label: string;
  value: unknown;
  disabled: boolean;
}

/**
 * An always visible list that picks one value, or several with `multiple`. Options are plain values or
 * objects (`optionLabel`, `optionValue`). Keyboard: arrows, Home, End, Enter or Space, Ctrl+A selects all,
 * Shift+arrows extends a selection. Use `<ng-template #item let-option>` to draw options.
 *
 * @example
 * ```html
 * <tng-listbox [options]="cities" optionLabel="name" optionValue="code" [(ngModel)]="one" />
 * ```
 */
@Component({
  selector: 'tng-listbox',
  imports: [NgTemplateOutlet, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: '../common/list.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngListbox), multi: true }],
  host: {
    class: 'tng-listbox',
    '[class.tng-focus]': 'focused()',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-fluid]': 'fluid()',
  },
  template: `
    @if (filter()) {
      <div class="tng-list-panel__header">
        <input
          type="text"
          class="tng-list-panel__filter"
          autocomplete="off"
          role="searchbox"
          [attr.placeholder]="filterPlaceholder() | tngText: 'tng.listbox.filterPlaceholder' : 'Search'"
          [attr.aria-label]="filterPlaceholder() | tngText: 'tng.listbox.filterPlaceholder' : 'Search'"
          [disabled]="isDisabled()"
          [value]="filterText()"
          (input)="onFilterInput($event)"
          (keydown)="onFilterKey($event)"
        />
      </div>
    }
    <div #scroller class="tng-listbox__scroll tng-list-panel__scroll" [style.max-height]="scrollHeight()">
      <ul
        class="tng-list-panel__list"
        role="listbox"
        [attr.id]="inputId() || null"
        [attr.aria-multiselectable]="multiple() || null"
        [attr.aria-label]="ariaLabel() || null"
        [attr.aria-disabled]="isDisabled() || null"
        [attr.aria-activedescendant]="activeId()"
        [attr.tabindex]="isDisabled() ? -1 : tabindex()"
        (keydown)="onKeydown($event)"
        (focus)="focused.set(true)"
        (blur)="onBlur()"
      >
        @for (it of flat(); track it.id; let i = $index) {
          @if (it.type === 'group') {
            <li class="tng-list-panel__group" role="presentation">{{ it.label }}</li>
          } @else {
            <li
              class="tng-list-panel__option"
              role="option"
              [id]="it.id"
              [class.tng-list-panel__option--selected]="isSelected(it) && !checkbox()"
              [class.tng-focus]="i === focusedIdx() && focused()"
              [class.tng-disabled]="it.disabled"
              [attr.aria-selected]="isSelected(it)"
              [attr.aria-disabled]="it.disabled || null"
              (click)="onOptionClick($event, i, it)"
              (mouseenter)="onHover(i, it)"
            >
              @if (multiple() && checkbox()) {
                <span class="tng-list-panel__box" [class.tng-list-panel__box--on]="isSelected(it)" aria-hidden="true">
                  @if (isSelected(it)) {
                    <svg viewBox="0 0 16 16" width="12" height="12"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
                  }
                </span>
              }
              @if (itemTpl(); as t) {
                <ng-container [ngTemplateOutlet]="t" [ngTemplateOutletContext]="{ $implicit: it.option, index: i }" />
              } @else {
                <span>{{ it.label }}</span>
              }
            </li>
          }
        } @empty {
          <li class="tng-list-panel__empty" role="option" aria-disabled="true">
            {{ filterText() ? (emptyFilterMessage() | tngText: 'tng.listbox.emptyFilterMessage' : 'No results found') : (emptyMessage() | tngText: 'tng.listbox.emptyMessage' : 'No options available') }}
          </li>
        }
      </ul>
    </div>
  `,
  styles: `
    .tng-listbox {
      display: block;
      box-sizing: border-box;
      min-width: 12rem;
      background: var(--tng-surface);
      color: var(--tng-text);
      border: 1px solid var(--tng-border-strong);
      border-radius: var(--tng-radius);
      font-family: var(--tng-font);
      font-size: var(--tng-font-size);
      overflow: hidden;
      transition: border-color var(--tng-transition), box-shadow var(--tng-transition);
    }
    .tng-listbox.tng-fluid {
      width: 100%;
    }
    .tng-listbox.tng-focus {
      border-color: var(--tng-primary);
      box-shadow: 0 0 0 3px var(--tng-focus-ring);
    }
    .tng-listbox.tng-invalid {
      border-color: var(--tng-danger);
    }
    .tng-listbox.tng-disabled {
      opacity: 0.55;
      background: var(--tng-surface-raised);
    }
    .tng-listbox.tng-disabled .tng-list-panel__option {
      cursor: not-allowed;
    }
    .tng-listbox .tng-list-panel__list {
      outline: none;
    }
    .tng-listbox .tng-list-panel__list:focus-visible .tng-list-panel__option.tng-focus {
      outline: 2px solid var(--tng-primary);
      outline-offset: -2px;
    }
  `,
})
export class TngListbox implements ControlValueAccessor {

  /** Options to list: plain values or objects, or groups when group is set. */
  readonly options = input<readonly unknown[] | null | undefined>();
  /** Property name that holds the option text. */
  readonly optionLabel = input<string | null | undefined>();
  /** Property name that holds the option value; the whole option is used when empty. */
  readonly optionValue = input<string | null | undefined>();
  /** Property name whose truthy value disables an option. */
  readonly optionDisabled = input<string | null | undefined>();
  /** Property name of a group heading. */
  readonly optionGroupLabel = input('label');
  /** Property name of the options inside a group. */
  readonly optionGroupChildren = input('items');
  /** Treats the options as groups with headings. */
  readonly group = input(false, { transform: booleanAttribute });
  /** The model is an array. Clicking toggles an option. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** With `multiple`, shows a check box before each option. */
  readonly checkbox = input(false, { transform: booleanAttribute });
  /** Shows a search field above the list. */
  readonly filter = input(false, { transform: booleanAttribute });
  /** Property name searched by the filter; defaults to the option label. */
  readonly filterBy = input<string | null | undefined>();
  /** Placeholder text of the search field. */
  readonly filterPlaceholder = input('Search');
  /** Text shown when there are no options. */
  readonly emptyMessage = input('No options available');
  /** Text shown when the filter matches nothing. */
  readonly emptyFilterMessage = input('No results found');
  /** Disables the control so it cannot be focused or changed. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Stretches the control to the full width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** Property name that identifies an option, used to compare values. */
  readonly dataKey = input<string | null | undefined>();
  /** Id set on the inner input element, so an external label can point to it. */
  readonly inputId = input<string | null | undefined>();
  /** Accessible name announced by screen readers. */
  readonly ariaLabel = input<string | null | undefined>();
  /** Tab order index of the list. */
  readonly tabindex = input(0, { transform: numberAttribute });
  /** Largest CSS height of the list before it scrolls. */
  readonly scrollHeight = input('14rem');

  /** Emits the new selection when the user changes it. */
  readonly changed = output<TngListboxChange>();
  /** Emits the search text when the user types in the filter. */
  readonly filtered = output<string>();

  /** Template for each option. Context: `$implicit` is the option, `index` its position. */
  private readonly itemRef = contentChild('item', { read: TemplateRef });
  protected readonly itemTpl = computed(() => this.itemRef() ?? null);
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly uid = tngUid('tng-listbox-opt');

  protected readonly value = signal<unknown>(null);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly focused = signal(false);
  protected readonly filterText = signal('');
  protected readonly focusedIdx = signal(-1);
  private anchor = -1;

  private onModelChange: (v: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly flat = computed<Item[]>(() => {
    const q = this.filterText().trim().toLowerCase();
    const out: Item[] = [];
    const opts = this.options() ?? [];
    const label = this.optionLabel();
    const fields = (this.filterBy() ?? '').split(',').map((f) => f.trim()).filter(Boolean);
    const matches = (o: unknown): boolean => {
      if (!q) return true;
      const targets = fields.length ? fields.map((f) => String(resolveField(o, f) ?? '')) : [optionLabelOf(o, label)];
      return targets.some((t) => t.toLowerCase().includes(q));
    };
    const add = (o: unknown) =>
      out.push({
        id: `${this.uid}-${out.length}`,
        type: 'option',
        option: o,
        label: optionLabelOf(o, label),
        value: optionValueOf(o, this.optionValue()),
        disabled: optionDisabledOf(o, this.optionDisabled()),
      });
    if (this.group()) {
      for (const g of opts) {
        const kept = ((resolveField(g, this.optionGroupChildren()) as unknown[] | null | undefined) ?? []).filter(matches);
        if (q && !kept.length) continue;
        out.push({ id: `${this.uid}-${out.length}`, type: 'group', option: g, label: String(resolveField(g, this.optionGroupLabel()) ?? ''), value: null, disabled: true });
        kept.forEach(add);
      }
    } else opts.filter(matches).forEach(add);
    return out;
  });

  protected readonly activeId = computed(() => {
    const i = this.focusedIdx();
    return i >= 0 ? (this.flat()[i]?.id ?? null) : null;
  });

  private selectedValues(): unknown[] {
    const v = this.value();
    if (this.multiple()) return Array.isArray(v) ? v : [];
    return v === null || v === undefined ? [] : [v];
  }

  protected isSelected(it: Item): boolean {
    return this.selectedValues().some((s) => valuesEqual(it.value, s, this.dataKey()));
  }

  writeValue(v: unknown): void {
    this.value.set(v ?? null);
  }
  registerOnChange(fn: (v: unknown) => void): void {
    this.onModelChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }

  focus(): void {
    this.host.nativeElement.querySelector<HTMLElement>('[role=listbox]')?.focus();
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.onTouched();
  }

  private emit(v: unknown, e?: Event): void {
    this.value.set(v);
    this.onModelChange(v);
    this.changed.emit({ originalEvent: e, value: v });
  }

  private toggleAt(it: Item, e?: Event): void {
    if (it.disabled) return;
    if (this.multiple()) {
      const cur = this.selectedValues();
      const on = this.isSelected(it);
      this.emit(on ? cur.filter((s) => !valuesEqual(it.value, s, this.dataKey())) : [...cur, it.value], e);
    } else if (!this.isSelected(it)) this.emit(it.value, e);
  }

  protected onOptionClick(e: MouseEvent, i: number, it: Item): void {
    if (this.isDisabled() || it.disabled) return;
    this.focus();
    this.focusedIdx.set(i);
    if (this.multiple() && e.shiftKey && this.anchor >= 0) this.selectRange(this.anchor, i, e);
    else {
      this.anchor = i;
      this.toggleAt(it, e);
    }
  }

  protected onHover(i: number, it: Item): void {
    if (!it.disabled && !this.isDisabled()) this.focusedIdx.set(i);
  }

  private selectRange(a: number, b: number, e: Event): void {
    const [lo, hi] = a < b ? [a, b] : [b, a];
    const vals = this.flat()
      .slice(lo, hi + 1)
      .filter((x) => x.type === 'option' && !x.disabled)
      .map((x) => x.value);
    this.emit(vals, e);
  }

  protected onFilterInput(e: Event): void {
    const t = (e.target as HTMLInputElement).value;
    this.filterText.set(t);
    this.focusedIdx.set(this.step(-1, 1));
    this.filtered.emit(t);
  }

  protected onFilterKey(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.focus();
      if (this.focusedIdx() < 0) this.focusedIdx.set(this.step(-1, 1));
    }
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

  private reveal(): void {
    const id = this.activeId();
    scrollIntoContainer(this.scroller()?.nativeElement, id ? this.host.nativeElement.ownerDocument.getElementById(id) : null);
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (this.isDisabled()) return;
    const items = this.flat();
    const cur = this.focusedIdx();
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        e.preventDefault();
        const next = cur < 0 ? this.step(-1, 1) : this.step(cur, e.key === 'ArrowDown' ? 1 : -1);
        this.focusedIdx.set(next);
        if (this.multiple() && e.shiftKey && next >= 0) {
          if (this.anchor < 0) this.anchor = cur >= 0 ? cur : next;
          this.selectRange(this.anchor, next, e);
        } else if (!this.multiple() && next >= 0) {
          this.anchor = next;
        }
        this.reveal();
        break;
      }
      case 'Home':
      case 'End':
        e.preventDefault();
        this.focusedIdx.set(e.key === 'Home' ? this.step(-1, 1) : this.step(items.length, -1));
        this.reveal();
        break;
      case 'Enter':
      case ' ': {
        e.preventDefault();
        const it = items[cur];
        if (it && it.type === 'option') {
          this.anchor = cur;
          this.toggleAt(it, e);
        }
        break;
      }
      case 'a':
      case 'A':
        if ((e.ctrlKey || e.metaKey) && this.multiple()) {
          e.preventDefault();
          const all = items.filter((x) => x.type === 'option' && !x.disabled);
          const everySelected = all.every((x) => this.isSelected(x));
          this.emit(everySelected ? [] : all.map((x) => x.value), e);
        }
        break;
    }
  }
}
