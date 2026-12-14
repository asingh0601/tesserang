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
  OnDestroy,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewContainerRef,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngTextPipe } from '../i18n/i18n';
import { TngOverlayPanel, tngUid } from '../overlay/overlay';
import { optionDisabledOf, optionLabelOf, resolveField, scrollIntoContainer } from '../common/list-utils';

export interface TngAutocompleteSearch {
  originalEvent?: Event;
  query: string;
}

/**
 * A text box that suggests values as you type. The component does not filter: on each pause in typing it emits
 * `search` with the query, and you set `suggestions` (from a list or a server). The model is the picked
 * suggestion, or the typed text when `forceSelection` is off.
 *
 * @example
 * ```html
 * <tng-autocomplete
 *   [suggestions]="hits()"
 *   field="name"
 *   [(ngModel)]="picked"
 *   (search)="onSearch($event)"
 *   [dropdown]="true"
 *   [forceSelection]="true" />
 * ```
 */
@Component({
  selector: 'tng-autocomplete',
  imports: [NgTemplateOutlet, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: '../common/list.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngAutocomplete), multi: true }],
  host: {
    class: 'tng-select tng-autocomplete',
    '[class.tng-focus]': 'focused()',
    '[class.tng-select--open]': 'open()',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-fluid]': 'fluid()',
  },
  template: `
    <input
      #box
      type="text"
      class="tng-select__label"
      role="combobox"
      autocomplete="off"
      aria-autocomplete="list"
      [attr.id]="inputId() || null"
      [attr.placeholder]="placeholder() || null"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="open() ? listId : null"
      [attr.aria-activedescendant]="activeId()"
      [attr.aria-label]="ariaLabel() || null"
      [disabled]="isDisabled()"
      [value]="text()"
      (input)="onInput($event)"
      (keydown)="onKeydown($event)"
      (focus)="focused.set(true)"
      (blur)="onBlur()"
    />
    @if (loading()) {
      <span class="tng-autocomplete__spin" aria-hidden="true"></span>
    }
    @if (dropdown() && !isDisabled()) {
      <button type="button" class="tng-select__chevron tng-autocomplete__btn" tabindex="-1" [attr.aria-label]="undefined | tngText: 'tng.autocomplete.showSuggestions' : 'Show suggestions'" (mousedown)="$event.preventDefault()" (click)="toggleAll()">
        <svg viewBox="0 0 16 16" width="14" height="14"><path d="M3.5 6l4.5 4.5L12.5 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" /></svg>
      </button>
    }

    <ng-template #panelTpl>
      <div class="tng-list-panel" (mousedown)="$event.preventDefault()">
        <div #listBox class="tng-list-panel__scroll" [style.max-height]="scrollHeight()">
          <ul class="tng-list-panel__list" role="listbox" [id]="listId">
            @for (s of items(); track s.id; let i = $index) {
              @if (s.type === 'group') {
                <li class="tng-list-panel__group" role="presentation">{{ s.label }}</li>
              } @else {
                <li
                  class="tng-list-panel__option"
                  role="option"
                  [id]="s.id"
                  [class.tng-focus]="i === focusedIdx()"
                  [class.tng-disabled]="s.disabled"
                  [attr.aria-selected]="i === focusedIdx()"
                  [attr.aria-disabled]="s.disabled || null"
                  (click)="onOptionClick(s, $event)"
                  (mouseenter)="onOptionHover(i, s.disabled)"
                >
                  @if (itemTpl(); as t) {
                    <ng-container [ngTemplateOutlet]="t" [ngTemplateOutletContext]="{ $implicit: s.option, index: i }" />
                  } @else {
                    <span>{{ s.label }}</span>
                  }
                </li>
              }
            } @empty {
              <li class="tng-list-panel__empty" role="option" aria-disabled="true">{{ emptyMessage() | tngText: 'tng.autocomplete.emptyMessage' : 'No results found' }}</li>
            }
          </ul>
        </div>
      </div>
    </ng-template>
  `,
  styles: `
    .tng-autocomplete input.tng-select__label { width: 100%; min-width: 0; text-overflow: ellipsis; }
    .tng-autocomplete input.tng-select__label::placeholder { color: var(--tng-text-muted); }
    .tng-autocomplete__btn { border: 0; background: none; cursor: pointer; padding: 0; }
    .tng-autocomplete__spin {
      flex: none; width: 0.9rem; height: 0.9rem; border-radius: 50%;
      border: 2px solid var(--tng-border-strong); border-top-color: var(--tng-primary);
      animation: tng-ac-spin 0.7s linear infinite;
    }
    @keyframes tng-ac-spin { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .tng-autocomplete__spin { animation-duration: 2s; } }
  `,
})
export class TngAutocomplete<T = unknown> implements ControlValueAccessor, OnDestroy {
  /** The suggestions to list, set in response to the search output. */
  readonly suggestions = input<readonly T[] | null | undefined>();
  /** Field to show for object suggestions (dotted path allowed). */
  readonly field = input<string | null | undefined>();
  /** Hint text shown while the field is empty. */
  readonly placeholder = input<string | null | undefined>();
  /** Minimum number of typed characters before a search is emitted. */
  readonly minLength = input(1, { transform: numberAttribute });
  /** Wait this many ms after the last keystroke before searching. */
  readonly delay = input(250, { transform: numberAttribute });
  /** Show a button that lists every suggestion. */
  readonly dropdown = input(false, { transform: booleanAttribute });
  /** Clears the text on blur unless a suggestion was picked. */
  readonly forceSelection = input(false, { transform: booleanAttribute });
  /** Shows a spinner while suggestions are being fetched. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Suggestions are groups: `{ label, items: [...] }` (default false). */
  readonly group = input(false, { transform: booleanAttribute });
  /** Property of a group that holds its label (default label). */
  readonly optionGroupLabel = input('label');
  /** Property of a group that holds its suggestions (default items). */
  readonly optionGroupChildren = input('items');
  /** Property of a suggestion object that marks it as disabled (cannot be picked). */
  readonly optionDisabled = input<string | null | undefined>();
  /** Text shown when there is nothing to list. */
  readonly emptyMessage = input('No results found');
  /** Disables the control so the user cannot interact with it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Makes the control fill the width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** The id set on the inner input, so an external label can point at it. */
  readonly inputId = input<string | null | undefined>();
  /** Accessible name for assistive technology when there is no visible label. */
  readonly ariaLabel = input<string | null | undefined>();
  /** Maximum height of the suggestion list as a CSS length. */
  readonly scrollHeight = input('14rem');

  /** Asks for suggestions for a query. An empty query comes from the dropdown button. */
  readonly search = output<TngAutocompleteSearch>();
  /** Emits the suggestion when the user picks one. */
  readonly selected = output<T>();
  /** Emits when the user clears the text. */
  readonly cleared = output<void>();

  /** Template for each suggestion. Context: `$implicit` is the option, `index` its position. */
  private readonly itemRef = contentChild('item', { read: TemplateRef });
  protected readonly itemTpl = computed(() => this.itemRef() ?? null);
  private readonly box = viewChild<ElementRef<HTMLInputElement>>('box');
  private readonly listBox = viewChild<ElementRef<HTMLElement>>('listBox');
  private readonly panelTpl = viewChild<TemplateRef<unknown>>('panelTpl');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly listId = tngUid('tng-ac-list');
  private readonly uid = tngUid('tng-ac-opt');
  protected readonly text = signal('');
  private readonly modelValue = signal<unknown>(null);
  private readonly disabledState = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.disabledState());
  protected readonly open = signal(false);
  protected readonly focused = signal(false);
  protected readonly focusedIdx = signal(-1);
  private timer: ReturnType<typeof setTimeout> | null = null;
  private picked = false;

  private onModelChange: (v: unknown) => void = () => undefined;
  private onModelTouched: () => void = () => undefined;

  protected readonly items = computed(() => {
    const out: { id: string; type: 'group' | 'option'; option: unknown; label: string; disabled: boolean }[] = [];
    const add = (o: unknown) =>
      out.push({ id: `${this.uid}-${out.length}`, type: 'option', option: o, label: optionLabelOf(o, this.field()), disabled: optionDisabledOf(o, this.optionDisabled()) });
    for (const o of this.suggestions() ?? []) {
      if (this.group()) {
        out.push({ id: `${this.uid}-${out.length}`, type: 'group', option: o, label: String(resolveField(o, this.optionGroupLabel()) ?? ''), disabled: true });
        ((resolveField(o, this.optionGroupChildren()) as unknown[] | null | undefined) ?? []).forEach(add);
      } else add(o);
    }
    return out;
  });
  protected readonly activeId = computed(() => {
    const i = this.focusedIdx();
    return this.open() && i >= 0 ? (this.items()[i]?.id ?? null) : null;
  });

  private readonly panel = new TngOverlayPanel(inject(ViewContainerRef), () => this.host.nativeElement, {
    template: () => this.panelTpl(),
    onOutside: () => this.hide(),
    onAutoClose: () => this.open.set(false),
  });

  writeValue(v: unknown): void {
    this.modelValue.set(v ?? null);
    this.picked = v !== null && v !== undefined && typeof v === 'object';
    this.text.set(v === null || v === undefined ? '' : typeof v === 'object' ? optionLabelOf(v, this.field()) : String(v));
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
    if (this.timer) clearTimeout(this.timer);
  }

  focus(): void {
    this.box()?.nativeElement.focus();
  }

  protected onInput(e: Event): void {
    const q = (e.target as HTMLInputElement).value;
    this.text.set(q);
    this.picked = false;
    if (!this.forceSelection()) {
      this.modelValue.set(q || null);
      this.onModelChange(q || null);
    }
    if (this.timer) clearTimeout(this.timer);
    if (q.length < this.minLength()) {
      this.hide();
      if (!q) this.cleared.emit();
      return;
    }
    this.timer = setTimeout(() => {
      this.search.emit({ originalEvent: e, query: q });
      this.showPanel();
    }, this.delay());
  }

  protected toggleAll(): void {
    if (this.open()) {
      this.hide();
      return;
    }
    this.focus();
    this.search.emit({ query: '' });
    this.showPanel();
  }

  private showPanel(): void {
    this.focusedIdx.set(this.step(-1, 1));
    if (!this.open()) {
      this.open.set(true);
      this.panel.open();
    } else queueMicrotask(() => this.panel.position());
  }

  protected hide(): void {
    if (!this.open()) return;
    this.panel.close();
    this.open.set(false);
    this.focusedIdx.set(-1);
  }

  /** Next enabled option after `from` in direction `dir`, wrapping around; -1 when there is none. */
  private step(from: number, dir: 1 | -1): number {
    const items = this.items();
    const n = items.length;
    for (let k = 1; k <= n; k++) {
      const i = (((from + dir * k) % n) + n) % n;
      if (items[i].type === 'option' && !items[i].disabled) return i;
    }
    return -1;
  }

  protected onOptionClick(s: { option: unknown; disabled: boolean }, e: Event): void {
    if (!s.disabled) this.pick(s.option, e);
  }
  protected onOptionHover(i: number, disabled: boolean): void {
    if (!disabled) this.focusedIdx.set(i);
  }

  protected pick(option: unknown, e?: Event): void {
    this.picked = true;
    this.modelValue.set(option);
    this.text.set(optionLabelOf(option, this.field()));
    this.onModelChange(option);
    this.selected.emit(option as T);
    this.hide();
    this.focus();
    void e;
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.onModelTouched();
    if (this.forceSelection() && !this.picked && this.text()) {
      this.text.set('');
      this.modelValue.set(null);
      this.onModelChange(null);
      this.cleared.emit();
    }
    // closing is left to onOutside / Escape / Tab so a click on an option still lands
  }

  protected onKeydown(e: KeyboardEvent): void {
    const n = this.items().length;
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        e.preventDefault();
        if (!this.open()) {
          this.toggleAll();
          break;
        }
        if (n) this.focusedIdx.set(this.step(this.focusedIdx(), e.key === 'ArrowDown' ? 1 : -1));
        scrollIntoContainer(this.listBox()?.nativeElement, this.host.nativeElement.ownerDocument.getElementById(this.activeId() ?? ''));
        break;
      case 'Enter':
        if (this.open() && this.focusedIdx() >= 0 && !this.items()[this.focusedIdx()]?.disabled) {
          e.preventDefault();
          this.pick(this.items()[this.focusedIdx()].option, e);
        }
        break;
      case 'Escape':
        if (this.open()) {
          e.preventDefault();
          this.hide();
        }
        break;
      case 'Tab':
        this.hide();
        break;
    }
  }
}
