import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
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
import { TngOverlayPanel, tngUid } from '../overlay/overlay';
import { TngTextPipe } from '../i18n/i18n';
import { optionDisabledOf, optionLabelOf, optionValueOf, resolveField, valuesEqual } from '../common/list-utils';

export interface TngCascadeSelectChange {
  originalEvent?: Event;
  value: unknown;
  option: unknown;
}

interface Cell {
  id: string;
  option: unknown;
  label: string;
  hasChildren: boolean;
  disabled: boolean;
}

/**
 * A dropdown of nested option columns: choosing a parent opens its children in the next column, and only
 * leaf options can be selected. `optionChildren` names the field that holds the children (default `children`).
 * Keyboard: arrows move, Right opens a branch, Left goes back, Enter selects, Escape closes.
 *
 * @example
 * ```html
 * <tng-cascade-select
 *   [options]="countries"
 *   optionLabel="name"
 *   optionValue="code"
 *   [(ngModel)]="place" />
 * ```
 */
@Component({
  selector: 'tng-cascade-select',
  imports: [TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: '../common/list.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngCascadeSelect), multi: true }],
  host: {
    class: 'tng-select tng-cascade-select',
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
      [class.tng-select__label--placeholder]="!selectedLabel()"
      [attr.id]="inputId() || null"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="open() ? panelId : null"
      [attr.aria-activedescendant]="activeId()"
      [attr.aria-label]="ariaLabel() || placeholder() || null"
      [attr.aria-disabled]="isDisabled() || null"
      [attr.tabindex]="isDisabled() ? -1 : tabindex()"
      (keydown)="onKeydown($event)"
      (focus)="focused.set(true)"
      (blur)="onBlur()"
    >
      {{ selectedLabel() || placeholder() || ' ' }}
    </span>
    @if (showClear() && selectedLabel() && !isDisabled()) {
      <button type="button" class="tng-select__clear" tabindex="-1" [attr.aria-label]="clearLabel() | tngText: 'tng.cascadeSelect.clearLabel' : 'Clear'" (click)="onClear($event)">
        <svg viewBox="0 0 16 16" width="12" height="12"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /></svg>
      </button>
    }
    <span class="tng-select__chevron" aria-hidden="true">
      <svg viewBox="0 0 16 16" width="14" height="14"><path d="M3.5 6l4.5 4.5L12.5 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" /></svg>
    </span>

    <ng-template #panelTpl>
      <div class="tng-list-panel tng-cascade-select__panel" [id]="panelId" (mousedown)="$event.preventDefault()">
        @for (col of columns(); track $index; let c = $index) {
          <ul class="tng-cascade-select__col" role="listbox" [attr.aria-label]="ariaLabel() || null">
            @for (cell of col; track cell.id; let i = $index) {
              <li
                class="tng-list-panel__option"
                role="option"
                [id]="cell.id"
                [class.tng-list-panel__option--selected]="isSelectedCell(cell)"
                [class.tng-cascade-select__open]="path()[c] === cell.option"
                [class.tng-focus]="active().col === c && active().idx === i"
                [class.tng-disabled]="cell.disabled"
                [attr.aria-selected]="isSelectedCell(cell)"
                [attr.aria-disabled]="cell.disabled || null"
                [attr.aria-haspopup]="cell.hasChildren ? 'listbox' : null"
                [attr.aria-expanded]="cell.hasChildren ? path()[c] === cell.option : null"
                (click)="onCellClick($event, c, i, cell)"
                (mouseenter)="onCellHover(c, i, cell)"
              >
                <span class="tng-cascade-select__text">{{ cell.label }}</span>
                @if (cell.hasChildren) {
                  <svg class="tng-cascade-select__arrow" viewBox="0 0 16 16" width="12" height="12"><path d="M6 3.5l4.5 4.5L6 12.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" /></svg>
                }
              </li>
            }
          </ul>
        }
      </div>
    </ng-template>
  `,
  styles: `
    .tng-cascade-select__panel {
      display: flex;
      min-width: 0;
      width: max-content;
      max-width: 90vw;
      overflow-x: auto;
    }
    .tng-cascade-select__col {
      list-style: none;
      margin: 0;
      padding: 0.25rem;
      min-width: 10rem;
      max-height: 16rem;
      overflow-y: auto;
      border-inline-end: 1px solid var(--tng-border);
    }
    .tng-cascade-select__col:last-child {
      border-inline-end: 0;
    }
    .tng-cascade-select__text {
      flex: 1 1 auto;
    }
    .tng-cascade-select__arrow {
      flex: none;
      color: var(--tng-text-muted);
    }
    .tng-cascade-select__open:not(.tng-list-panel__option--selected) {
      background: color-mix(in srgb, var(--tng-primary) 10%, transparent);
    }
  `,
})
export class TngCascadeSelect implements ControlValueAccessor, OnDestroy {
  /** The option tree to choose from. */
  readonly options = input<readonly unknown[] | null | undefined>();
  /** Field to show as the option text. */
  readonly optionLabel = input<string | null | undefined>();
  /** Field to use as the option value. */
  readonly optionValue = input<string | null | undefined>();
  /** Field that marks an option as disabled. */
  readonly optionDisabled = input<string | null | undefined>();
  /** Field holding an option's children. */
  readonly optionChildren = input('children');
  /** Hint text shown while the field is empty. */
  readonly placeholder = input<string | null | undefined>();
  /** Shows a button that clears the current value. */
  readonly showClear = input(false, { transform: booleanAttribute });
  /** Accessible text of the clear button. */
  readonly clearLabel = input('Clear');
  /** Disables the control so the user cannot interact with it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Makes the control fill the width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** Field that identifies an option, used to match the selected value. */
  readonly dataKey = input<string | null | undefined>();
  /** The id set on the inner input, so an external label can point at it. */
  readonly inputId = input<string | null | undefined>();
  /** Accessible name for assistive technology when there is no visible label. */
  readonly ariaLabel = input<string | undefined>();
  /** Tab order of the control. */
  readonly tabindex = input(0, { transform: numberAttribute });
  /** Size of the control: small, large or the default. */
  readonly size = input<'small' | 'large' | null | undefined>();

  /** Emits the new selection when the user picks an option. */
  readonly changed = output<TngCascadeSelectChange>();
  /** Emits when the overlay opens. */
  readonly opened = output<void>();
  /** Emits when the overlay closes. */
  readonly closed = output<void>();

  private readonly trigger = viewChild<ElementRef<HTMLElement>>('trigger');
  private readonly panelTpl = viewChild<TemplateRef<unknown>>('panelTpl');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly panelId = tngUid('tng-cascade-panel');
  private readonly uid = tngUid('tng-cascade-opt');

  protected readonly value = signal<unknown>(null);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly open = signal(false);
  protected readonly focused = signal(false);
  /** The branch options that are open, one per column after the first. */
  protected readonly path = signal<unknown[]>([]);
  protected readonly active = signal<{ col: number; idx: number }>({ col: 0, idx: -1 });

  private onModelChange: (v: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  private childrenOf(o: unknown): unknown[] {
    const c = resolveField(o, this.optionChildren());
    return Array.isArray(c) ? c : [];
  }

  private cell(o: unknown, c: number, i: number): Cell {
    return {
      id: `${this.uid}-${c}-${i}`,
      option: o,
      label: optionLabelOf(o, this.optionLabel()),
      hasChildren: this.childrenOf(o).length > 0,
      disabled: optionDisabledOf(o, this.optionDisabled()),
    };
  }

  protected readonly columns = computed<Cell[][]>(() => {
    const cols: Cell[][] = [(this.options() ?? []).map((o, i) => this.cell(o, 0, i))];
    this.path().forEach((p, k) => cols.push(this.childrenOf(p).map((o, i) => this.cell(o, k + 1, i))));
    return cols;
  });

  protected readonly activeId = computed(() => {
    const a = this.active();
    return this.open() && a.idx >= 0 ? (this.columns()[a.col]?.[a.idx]?.id ?? null) : null;
  });

  /** Finds the label of the selected leaf by walking the tree. */
  protected readonly selectedLabel = computed(() => {
    const v = this.value();
    if (v === null || v === undefined) return '';
    const find = (list: readonly unknown[]): string | null => {
      for (const o of list) {
        const kids = this.childrenOf(o);
        if (kids.length) {
          const r = find(kids);
          if (r !== null) return r;
        } else if (valuesEqual(optionValueOf(o, this.optionValue()), v, this.dataKey())) return optionLabelOf(o, this.optionLabel());
      }
      return null;
    };
    return find(this.options() ?? []) ?? '';
  });

  protected isSelectedCell(c: Cell): boolean {
    const v = this.value();
    return !c.hasChildren && v !== null && v !== undefined && valuesEqual(optionValueOf(c.option, this.optionValue()), v, this.dataKey());
  }

  private readonly panel = new TngOverlayPanel(inject(ViewContainerRef), () => this.host.nativeElement, {
    template: () => this.panelTpl(),
    onOutside: () => this.hide(false),
    onAutoClose: () => this.afterHide(false),
    matchWidth: false,
  });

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

  ngOnDestroy(): void {
    this.panel.close();
  }

  focus(): void {
    this.trigger()?.nativeElement.focus();
  }

  protected onHostClick(e: MouseEvent): void {
    if (this.isDisabled() || (e.target as HTMLElement).closest('.tng-select__clear')) return;
    if (this.open()) this.hide(true);
    else {
      this.focus();
      this.show();
    }
  }

  show(): void {
    if (this.open() || this.isDisabled()) return;
    this.path.set([]);
    this.active.set({ col: 0, idx: this.nextIdx(0, -1, 1) });
    this.open.set(true);
    this.panel.open();
    this.opened.emit();
  }

  hide(refocus = true): void {
    if (!this.open()) return;
    this.panel.close();
    this.afterHide(refocus);
  }

  private afterHide(refocus: boolean): void {
    if (!this.open()) return;
    this.open.set(false);
    this.path.set([]);
    this.closed.emit();
    if (refocus) this.focus();
    else this.onBlur();
  }

  protected onBlur(): void {
    if (this.open()) return;
    this.focused.set(false);
    this.onTouched();
  }

  private nextIdx(col: number, from: number, dir: 1 | -1): number {
    const items = this.columns()[col] ?? [];
    let i = from + dir;
    while (i >= 0 && i < items.length) {
      if (!items[i].disabled) return i;
      i += dir;
    }
    return from >= 0 && from < items.length ? from : -1;
  }

  /** Opens a branch's children in the next column (or closes deeper columns for a leaf). */
  private openCell(col: number, cell: Cell): void {
    this.path.set([...this.path().slice(0, col), ...(cell.hasChildren ? [cell.option] : [])]);
    this.panel.position();
  }

  protected onCellHover(col: number, idx: number, cell: Cell): void {
    if (cell.disabled) return;
    this.active.set({ col, idx });
    if (cell.hasChildren) this.openCell(col, cell);
    else if (this.path().length > col) {
      this.path.set(this.path().slice(0, col));
      this.panel.position();
    }
  }

  protected onCellClick(e: Event, col: number, idx: number, cell: Cell): void {
    if (cell.disabled) return;
    this.active.set({ col, idx });
    if (cell.hasChildren) this.openCell(col, cell);
    else this.pick(cell, e);
  }

  private pick(cell: Cell, e?: Event): void {
    const v = optionValueOf(cell.option, this.optionValue());
    this.value.set(v);
    this.onModelChange(v);
    this.changed.emit({ originalEvent: e, value: v, option: cell.option });
    this.hide(true);
  }

  protected onClear(e: Event): void {
    e.stopPropagation();
    if (this.isDisabled()) return;
    this.value.set(null);
    this.onModelChange(null);
    this.onTouched();
    this.changed.emit({ originalEvent: e, value: null, option: null });
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (this.isDisabled()) return;
    if (!this.open()) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        this.show();
      }
      return;
    }
    const a = this.active();
    const cols = this.columns();
    const cell = cols[a.col]?.[a.idx];
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        e.preventDefault();
        const idx = this.nextIdx(a.col, a.idx, e.key === 'ArrowDown' ? 1 : -1);
        this.path.set(this.path().slice(0, a.col));
        this.active.set({ col: a.col, idx });
        this.panel.position();
        this.scrollActive();
        break;
      }
      case 'ArrowRight':
        e.preventDefault();
        if (cell?.hasChildren) {
          this.openCell(a.col, cell);
          this.active.set({ col: a.col + 1, idx: this.nextIdx(a.col + 1, -1, 1) });
          // The new column exists only after the next render; keep the index and resolve it then.
          queueMicrotask(() => this.scrollActive());
        }
        break;
      case 'ArrowLeft':
        e.preventDefault();
        if (a.col > 0) {
          const parent = this.path()[a.col - 1];
          const pIdx = this.columns()[a.col - 1].findIndex((c) => c.option === parent);
          this.path.set(this.path().slice(0, a.col - 1));
          this.active.set({ col: a.col - 1, idx: pIdx });
          this.panel.position();
        }
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (!cell || cell.disabled) break;
        if (cell.hasChildren) {
          this.openCell(a.col, cell);
          this.active.set({ col: a.col + 1, idx: this.nextIdx(a.col + 1, -1, 1) });
        } else this.pick(cell, e);
        break;
      case 'Home':
      case 'End':
        e.preventDefault();
        this.path.set(this.path().slice(0, a.col));
        this.active.set({ col: a.col, idx: e.key === 'Home' ? this.nextIdx(a.col, -1, 1) : this.nextIdx(a.col, (cols[a.col]?.length ?? 0), -1) });
        this.scrollActive();
        break;
      case 'Escape':
        e.preventDefault();
        this.hide(true);
        break;
      case 'Tab':
        this.hide(false);
        break;
    }
  }

  private scrollActive(): void {
    const id = this.activeId();
    const el = id ? this.host.nativeElement.ownerDocument.getElementById(id) : null;
    el?.scrollIntoView({ block: 'nearest' });
  }
}
