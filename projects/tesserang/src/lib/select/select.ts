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
import {
  optionDisabledOf,
  optionLabelOf,
  optionValueOf,
  resolveField,
  scrollIntoContainer,
  valuesEqual,
} from '../common/list-utils';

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
}

/**
 * A dropdown that picks one value. Options are plain values or objects; `optionLabel` and `optionValue`
 * name the fields. Use `<ng-template #item let-option>` and `<ng-template #selectedItem let-option>` to
 * customise how options are drawn.
 */
@Component({
  selector: 'tng-select',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: '../common/list.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngSelect), multi: true }],
  host: {
    class: 'tng-select',
    '[class.tng-focus]': 'focused()',
    '[class.tng-select--open]': 'open()',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-fluid]': 'fluid()',
    '[class.tng-select--sm]': 'size() === "small"',
    '[class.tng-select--lg]': 'size() === "large"',
    '(click)': 'onHostClick($event)',
  },
  template: `
    <span
      #trigger
      class="tng-select__label"
      role="combobox"
      aria-haspopup="listbox"
      [class.tng-select__label--placeholder]="!selected()"
      [attr.id]="inputId() || null"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="open() ? listId : null"
      [attr.aria-label]="ariaLabel() || null"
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
          {{ s.label }}
        }
      } @else {
        {{ placeholder() || ' ' }}
      }
    </span>
    @if (showClear() && hasValue() && !isDisabled()) {
      <button type="button" class="tng-select__clear" tabindex="-1" aria-label="Clear" (click)="onClear($event)">
        <svg viewBox="0 0 16 16" width="12" height="12"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /></svg>
      </button>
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
              [attr.placeholder]="filterPlaceholder()"
              [attr.aria-label]="filterPlaceholder()"
              [value]="filterText()"
              (input)="onFilterInput($event)"
              (keydown)="onKeydown($event)"
              (focus)="onFocusIn($event)"
              (blur)="onFocusOut($event)"
            />
          </div>
        }
        <div #listBox class="tng-list-panel__scroll" [style.max-height]="scrollHeight()">
          <ul class="tng-list-panel__list" role="listbox" [id]="listId">
            @for (it of flat(); track it.id; let i = $index) {
              @if (it.type === 'group') {
                <li class="tng-list-panel__group" role="presentation">{{ it.label }}</li>
              } @else {
                <li
                  class="tng-list-panel__option"
                  role="option"
                  [id]="it.id"
                  [class.tng-list-panel__option--selected]="isSelected(it)"
                  [class.tng-focus]="i === focusedIdx()"
                  [class.tng-disabled]="it.disabled"
                  [attr.aria-selected]="isSelected(it)"
                  [attr.aria-disabled]="it.disabled || null"
                  (click)="onOptionClick($event, it)"
                  (mouseenter)="onOptionHover(i, it)"
                >
                  @if (itemTpl(); as t) {
                    <ng-container [ngTemplateOutlet]="t" [ngTemplateOutletContext]="{ $implicit: it.option, index: i }" />
                  } @else {
                    <span>{{ it.label }}</span>
                  }
                  @if (isSelected(it)) {
                    <svg class="tng-list-panel__check" viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
                  }
                </li>
              }
            } @empty {
              <li class="tng-list-panel__empty" role="option" aria-disabled="true">
                {{ filterText() ? emptyFilterMessage() : emptyMessage() }}
              </li>
            }
          </ul>
        </div>
      </div>
    </ng-template>
  `,
})
export class TngSelect implements ControlValueAccessor, OnDestroy {
  readonly options = input<readonly unknown[] | null | undefined>();
  readonly optionLabel = input<string | null | undefined>();
  readonly optionValue = input<string | null | undefined>();
  readonly optionDisabled = input<string | null | undefined>();
  readonly optionGroupLabel = input('label');
  readonly optionGroupChildren = input('items');
  /** Options are groups: `{ label, items: [...] }`. */
  readonly group = input(false, { transform: booleanAttribute });
  readonly placeholder = input<string | null | undefined>();
  readonly showClear = input(false, { transform: booleanAttribute });
  /** Shows a search box at the top of the list. */
  readonly filter = input(false, { transform: booleanAttribute });
  /** Comma separated fields to match the search text against; defaults to the label. */
  readonly filterBy = input<string | null | undefined>();
  readonly filterPlaceholder = input('Search');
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
  readonly size = input<'small' | 'large' | null | undefined>();

  readonly changed = output<TngSelectChange>();
  readonly cleared = output<Event>();
  readonly opened = output<void>();
  readonly closed = output<void>();
  readonly focused$ = output<Event>({ alias: 'focused' });
  readonly blurred = output<Event>();
  readonly filtered = output<string>();

  private readonly itemRef = contentChild('item', { read: TemplateRef });
  private readonly selectedItemRef = contentChild('selectedItem', { read: TemplateRef });
  protected readonly itemTpl = computed(() => this.itemRef() ?? null);
  protected readonly selectedTpl = computed(() => this.selectedItemRef() ?? null);

  private readonly trigger = viewChild<ElementRef<HTMLElement>>('trigger');
  private readonly filterInput = viewChild<ElementRef<HTMLInputElement>>('filterInput');
  private readonly listBox = viewChild<ElementRef<HTMLElement>>('listBox');
  private readonly panelTpl = viewChild<TemplateRef<unknown>>('panelTpl');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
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
  }

  private readonly all = computed(() => this.build('').filter((i) => i.type === 'option'));
  protected readonly flat = computed(() => this.build(this.filterText().trim().toLowerCase()));
  protected readonly selected = computed(() => {
    const v = this.value();
    if (v === null || v === undefined) return undefined;
    return this.all().find((i) => valuesEqual(i.value, v, this.dataKey()));
  });
  protected readonly hasValue = computed(() => {
    const v = this.value();
    return v !== null && v !== undefined && v !== '';
  });
  protected readonly activeId = computed(() => {
    const i = this.focusedIdx();
    return this.open() && i >= 0 ? (this.flat()[i]?.id ?? null) : null;
  });

  writeValue(v: unknown): void {
    this.value.set(v ?? null);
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
    if (this.open()) this.hide(true);
    else {
      this.focus();
      this.show();
    }
  }

  show(): void {
    if (this.open() || this.isDisabled()) return;
    this.filterText.set('');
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
    if (this.value() !== it.value) {
      this.value.set(it.value);
      this.onModelChange(it.value);
      this.changed.emit({ originalEvent: e, value: it.value, option: it.option });
    }
    this.hide(true);
  }

  protected onClear(e: Event): void {
    e.stopPropagation();
    if (this.isDisabled()) return;
    this.value.set(null);
    this.onModelChange(null);
    this.onModelTouched();
    this.changed.emit({ originalEvent: e, value: null, option: null });
    this.cleared.emit(e);
  }

  protected onFilterInput(e: Event): void {
    const text = (e.target as HTMLInputElement).value;
    this.filterText.set(text);
    this.focusedIdx.set(this.step(-1, 1));
    this.filtered.emit(text);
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

  private reveal(): void {
    const i = this.focusedIdx();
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
