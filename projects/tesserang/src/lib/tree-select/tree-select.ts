import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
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
import { TngTree, TngTreeNode, TngTreeSelectionMode } from '../tree/tree';
import { TngTextPipe } from '../i18n/i18n';

export interface TngTreeSelectChange {
  originalEvent?: Event;
  /** The selected node (single), or the nodes (multiple and checkbox); `null` when cleared. */
  value: TngTreeNode | TngTreeNode[] | null;
}

/**
 * A dropdown that shows a tree (the model of `tng-tree`). The model is the selected node object, or an array
 * of nodes with `selectionMode="multiple"` or `"checkbox"`. A single selection closes the panel.
 *
 * @example
 * ```html
 * <tng-tree-select [nodes]="nodes" [(ngModel)]="node" placeholder="Pick a file" [showClear]="true" />
 * ```
 */
@Component({
  selector: 'tng-tree-select',
  imports: [TngTree, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: '../common/list.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngTreeSelect), multi: true }],
  host: {
    class: 'tng-select tng-tree-select',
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
      aria-haspopup="tree"
      [class.tng-select__label--placeholder]="!labels().length"
      [attr.id]="inputId() || null"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="open() ? panelId : null"
      [attr.aria-label]="ariaLabel() || placeholder() || null"
      [attr.aria-disabled]="isDisabled() || null"
      [attr.tabindex]="isDisabled() ? -1 : tabindex()"
      (keydown)="onKeydown($event)"
      (focus)="focused.set(true)"
      (blur)="onBlur()"
    >
      @if (labels().length) {
        @if (display() === 'chip') {
          <span class="tng-tree-select__chips">
            @for (l of labels(); track $index) {
              <span class="tng-tree-select__chip">{{ l }}</span>
            }
          </span>
        } @else {
          {{ labels().join(', ') }}
        }
      } @else {
        {{ placeholder() || ' ' }}
      }
    </span>
    @if (showClear() && labels().length && !isDisabled()) {
      <button type="button" class="tng-select__clear" tabindex="-1" [attr.aria-label]="clearLabel() | tngText: 'tng.treeSelect.clearLabel' : 'Clear'" (click)="onClear($event)">
        <svg viewBox="0 0 16 16" width="12" height="12"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" /></svg>
      </button>
    }
    <span class="tng-select__chevron" aria-hidden="true">
      <svg viewBox="0 0 16 16" width="14" height="14"><path d="M3.5 6l4.5 4.5L12.5 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" /></svg>
    </span>

    <ng-template #panelTpl>
      <div class="tng-list-panel tng-tree-select__panel" [id]="panelId" (keydown)="onPanelKey($event)">
        <div class="tng-list-panel__scroll tng-tree-select__scroll" [style.max-height]="scrollHeight()">
          <tng-tree
            [value]="nodes() ?? []"
            [selectionMode]="selectionMode()"
            [selection]="value()"
            [emptyMessage]="emptyMessage() | tngText: 'tng.treeSelect.emptyMessage' : 'No items'"
            [ariaLabel]="ariaLabel()"
            (selectionChange)="onTreeSelect($event)"
          />
        </div>
      </div>
    </ng-template>
  `,
  styles: `
    .tng-tree-select__chips {
      display: inline-flex;
      flex-wrap: nowrap;
      gap: 0.25rem;
    }
    .tng-tree-select__chip {
      padding: 0.1rem 0.5rem;
      border-radius: 999px;
      font-size: 0.8125rem;
      background: color-mix(in srgb, var(--tng-primary) 14%, transparent);
      color: var(--tng-primary);
    }
    .tng-tree-select__scroll {
      padding: 0.25rem;
    }
  `,
})
export class TngTreeSelect implements ControlValueAccessor, OnDestroy {
  /** The tree nodes offered for selection. */
  readonly nodes = input<TngTreeNode[]>([]);
  /** Selection behaviour: single (default), multiple or checkbox. */
  readonly selectionMode = input<TngTreeSelectionMode>('single');
  /** Text shown while no value is selected. */
  readonly placeholder = input<string | null | undefined>();
  /** How multiple selections are shown in the field: comma (default) or chip. */
  readonly display = input<'comma' | 'chip'>('comma');
  /** Shows a button that clears the selection. */
  readonly showClear = input(false, { transform: booleanAttribute });
  /** Expands every node when the panel opens (otherwise only the path to the selection and `expanded` nodes). */
  readonly expandAll = input(false, { transform: booleanAttribute });
  /** Text shown when there is nothing to display. */
  readonly emptyMessage = input('No items');
  /** Accessible name of the clear button. */
  readonly clearLabel = input('Clear');
  /** Disables the control and blocks user interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Stretches the control to the full width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** The id applied to the inner input so an external label can point at it. */
  readonly inputId = input<string | null | undefined>();
  /** Accessible name announced by screen readers. */
  readonly ariaLabel = input<string | undefined>();
  /** Tab order index of the control. */
  readonly tabindex = input(0, { transform: numberAttribute });
  /** Maximum CSS height of the dropdown before it scrolls. */
  readonly scrollHeight = input('18rem');
  /** Size of the control: small, medium (default) or large. */
  readonly size = input<'small' | 'large' | null | undefined>();

  /** Emits the new selection when the user changes it. */
  readonly changed = output<TngTreeSelectChange>();
  /** Emits when the dropdown opens. */
  readonly opened = output<void>();
  /** Emits when the dropdown closes. */
  readonly closed = output<void>();

  private readonly trigger = viewChild<ElementRef<HTMLElement>>('trigger');
  private readonly panelTpl = viewChild<TemplateRef<unknown>>('panelTpl');
  private readonly tree = viewChild(TngTree);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly panelId = tngUid('tng-tree-select-panel');

  protected readonly value = signal<TngTreeNode | TngTreeNode[] | null>(null);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly open = signal(false);
  protected readonly focused = signal(false);

  private onModelChange: (v: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly labels = computed(() => {
    const v = this.value();
    const list = Array.isArray(v) ? v : v ? [v] : [];
    // A checked parent stands for its children: show only nodes whose parent is not itself selected.
    const set = new Set(list);
    const covered = (parents: TngTreeNode[]) => parents.some((p) => set.has(p));
    if (this.selectionMode() !== 'checkbox') return list.map((n) => n.label);
    const out: string[] = [];
    const seen = new Set<TngTreeNode>(); // guards against cyclic input
    const walk = (nodes: TngTreeNode[], parents: TngTreeNode[]) =>
      nodes.forEach((n) => {
        if (seen.has(n)) return;
        seen.add(n);
        if (set.has(n) && !covered(parents)) out.push(n.label);
        else if (n.children) walk(n.children, [...parents, n]);
      });
    walk(this.nodes() ?? [], []);
    return out;
  });

  private readonly panel = new TngOverlayPanel(inject(ViewContainerRef), () => this.host.nativeElement, {
    template: () => this.panelTpl(),
    onOutside: () => this.hide(false),
    onAutoClose: () => this.afterHide(false),
    matchWidth: true,
  });

  writeValue(v: unknown): void {
    this.value.set((v as TngTreeNode | TngTreeNode[] | null | undefined) ?? null);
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
    this.open.set(true);
    this.panel.open();
    this.opened.emit();
    afterNextRender(
      () => {
        const tree = this.tree();
        if (tree) {
          if (this.expandAll()) tree.expandAll();
          else this.expandToSelection(tree);
        }
        this.panel.position();
      },
      { injector: this.injector },
    );
  }

  private expandToSelection(tree: TngTree): void {
    const v = this.value();
    const sel = new Set(Array.isArray(v) ? v : v ? [v] : []);
    if (!sel.size) return;
    const seen = new Set<TngTreeNode>();
    const walk = (nodes: TngTreeNode[], path: TngTreeNode[]): void =>
      nodes.forEach((n) => {
        if (seen.has(n)) return;
        seen.add(n);
        if (sel.has(n)) path.forEach((p) => tree.expand(p));
        if (n.children) walk(n.children, [...path, n]);
      });
    walk(this.nodes() ?? [], []);
  }

  hide(refocus = true): void {
    if (!this.open()) return;
    this.panel.close();
    this.afterHide(refocus);
  }

  private afterHide(refocus: boolean): void {
    if (!this.open()) return;
    this.open.set(false);
    this.closed.emit();
    if (refocus) this.focus();
    else if (!this.host.nativeElement.contains(this.host.nativeElement.ownerDocument.activeElement)) this.onBlur();
  }

  protected onBlur(): void {
    if (this.open()) return;
    this.focused.set(false);
    this.onTouched();
  }

  protected onTreeSelect(v: TngTreeNode | TngTreeNode[] | null): void {
    this.value.set(v);
    this.onModelChange(v);
    this.changed.emit({ value: v });
    if (this.selectionMode() === 'single') this.hide(true);
    else this.panel.position();
  }

  protected onClear(e: Event): void {
    e.stopPropagation();
    if (this.isDisabled()) return;
    const v = this.selectionMode() === 'single' ? null : [];
    this.value.set(v);
    this.onModelChange(v);
    this.onTouched();
    this.changed.emit({ originalEvent: e, value: v });
  }

  protected onPanelKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.preventDefault();
      this.hide(true);
    } else if (e.key === 'Tab') this.hide(true);
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (this.isDisabled()) return;
    switch (e.key) {
      case 'ArrowDown':
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (!this.open()) this.show();
        afterNextRender(
          () => this.panel.element?.querySelector<HTMLElement>('[role=treeitem][tabindex="0"]')?.focus(),
          { injector: this.injector },
        );
        break;
      case 'Escape':
        if (this.open()) {
          e.preventDefault();
          this.hide(true);
        }
        break;
      case 'Tab':
        if (this.open()) this.hide(false);
        break;
    }
  }
}
