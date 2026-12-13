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
import { optionDisabledOf, optionLabelOf, optionValueOf, resolveField, scrollIntoContainer, valuesEqual } from '../common/list-utils';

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
}

/** A dropdown that picks several values; the model is an array. Selected values show as chips. */
@Component({
  selector: 'tng-multi-select',
  imports: [NgTemplateOutlet],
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
      [attr.aria-label]="ariaLabel() || null"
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
              <button type="button" class="tng-multiselect__chip-x" tabindex="-1" [attr.aria-label]="'Remove ' + s.label" (click)="remove($event, s)">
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
      <button type="button" class="tng-select__clear" tabindex="-1" aria-label="Clear all" (click)="clearAll($event)">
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
              <button type="button" class="tng-list-panel__box" [class.tng-list-panel__box--on]="allSelected()" [attr.aria-label]="allSelected() ? 'Deselect all' : 'Select all'" (click)="toggleAll()">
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
                [attr.placeholder]="filterPlaceholder()"
                [attr.aria-label]="filterPlaceholder()"
                [value]="filterText()"
                (input)="onFilterInput($event)"
                (keydown)="onKeydown($event)"
                (focus)="onFocusIn()"
                (blur)="onFocusOut($event)"
              />
            }
          </div>
        }
        <div #listBox class="tng-list-panel__scroll" [style.max-height]="scrollHeight()">
          <ul class="tng-list-panel__list" role="listbox" aria-multiselectable="true" [id]="listId">
            @for (it of visible(); track it.id; let i = $index) {
              <li
                class="tng-list-panel__option"
                role="option"
                [id]="it.id"
                [class.tng-focus]="i === focusedIdx()"
                [class.tng-disabled]="it.disabled"
                [attr.aria-selected]="isSelected(it)"
                (click)="toggle(it, $event)"
                (mouseenter)="!it.disabled && focusedIdx.set(i)"
              >
                <span class="tng-list-panel__box" [class.tng-list-panel__box--on]="isSelected(it)" aria-hidden="true">
                  @if (isSelected(it)) {
                    <svg viewBox="0 0 16 16" width="12" height="12"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>
                  }
                </span>
                @if (itemTpl(); as t) {
                  <ng-container [ngTemplateOutlet]="t" [ngTemplateOutletContext]="{ $implicit: it.option, index: i }" />
                } @else {
                  <span>{{ it.label }}</span>
                }
              </li>
            } @empty {
              <li class="tng-list-panel__empty" role="option" aria-disabled="true">{{ filterText() ? emptyFilterMessage() : emptyMessage() }}</li>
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
  readonly options = input<readonly unknown[] | null | undefined>();
  readonly optionLabel = input<string | null | undefined>();
  readonly optionValue = input<string | null | undefined>();
  readonly optionDisabled = input<string | null | undefined>();
  readonly placeholder = input<string | null | undefined>();
  readonly display = input<'chip' | 'comma'>('chip');
  /** Chips shown before collapsing the rest into "+n". 0 shows all. */
  readonly maxChips = input(0, { transform: numberAttribute });
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly filter = input(false, { transform: booleanAttribute });
  readonly filterBy = input<string | null | undefined>();
  readonly filterPlaceholder = input('Search');
  readonly showToggleAll = input(true, { transform: booleanAttribute });
  readonly emptyMessage = input('No options available');
  readonly emptyFilterMessage = input('No results found');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly fluid = input(false, { transform: booleanAttribute });
  readonly dataKey = input<string | null | undefined>();
  readonly inputId = input<string | null | undefined>();
  readonly ariaLabel = input<string | null | undefined>();
  readonly tabindex = input(0, { transform: numberAttribute });
  readonly scrollHeight = input('14rem');

  readonly changed = output<TngMultiSelectChange>();
  readonly opened = output<void>();
  readonly closed = output<void>();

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

  private onModelChange: (v: unknown) => void = () => undefined;
  private onModelTouched: () => void = () => undefined;

  private readonly panel = new TngOverlayPanel(inject(ViewContainerRef), () => this.host.nativeElement, {
    template: () => this.panelTpl(),
    onOutside: () => this.hide(false),
    onAutoClose: () => this.afterHide(false),
  });

  private readonly items = computed<Item[]>(() =>
    (this.options() ?? []).map((o, i) => ({
      id: `${this.uid}-${i}`,
      option: o,
      label: optionLabelOf(o, this.optionLabel()),
      value: optionValueOf(o, this.optionValue()),
      disabled: optionDisabledOf(o, this.optionDisabled()),
    })),
  );
  protected readonly visible = computed(() => {
    const q = this.filterText().trim().toLowerCase();
    if (!q) return this.items();
    const fields = (this.filterBy() ?? '').split(',').map((f) => f.trim()).filter(Boolean);
    return this.items().filter((it) => (fields.length ? fields.map((f) => String(resolveField(it.option, f) ?? '')) : [it.label]).some((t) => t.toLowerCase().includes(q)));
  });
  protected readonly selectedItems = computed(() => this.items().filter((it) => this.value().some((v) => valuesEqual(it.value, v, this.dataKey()))));
  protected readonly shownChips = computed(() => (this.maxChips() > 0 ? this.selectedItems().slice(0, this.maxChips()) : this.selectedItems()));
  protected readonly hiddenCount = computed(() => this.selectedItems().length - this.shownChips().length);
  protected readonly summary = computed(() => this.selectedItems().map((s) => s.label).join(', '));
  protected readonly allSelected = computed(() => {
    const enabled = this.items().filter((i) => !i.disabled);
    return enabled.length > 0 && enabled.every((i) => this.isSelected(i));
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
  }

  focus(): void {
    this.trigger()?.nativeElement.focus();
  }

  protected isSelected(it: Item): boolean {
    return this.value().some((v) => valuesEqual(it.value, v, this.dataKey()));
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
    const locked = this.value().filter((v) => this.items().some((i) => i.disabled && valuesEqual(i.value, v, this.dataKey())));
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
    this.filterText.set((e.target as HTMLInputElement).value);
    this.focusedIdx.set(this.visible().findIndex((i) => !i.disabled));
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

  private move(dir: 1 | -1): void {
    const items = this.visible();
    let i = this.focusedIdx() + dir;
    while (i >= 0 && i < items.length && items[i].disabled) i += dir;
    if (i >= 0 && i < items.length) {
      this.focusedIdx.set(i);
      const id = items[i].id;
      scrollIntoContainer(this.listBox()?.nativeElement, this.host.nativeElement.ownerDocument.getElementById(id));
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
      case 'Enter':
      case ' ': {
        if (e.key === ' ' && inInput) break;
        e.preventDefault();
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
    }
  }
}
