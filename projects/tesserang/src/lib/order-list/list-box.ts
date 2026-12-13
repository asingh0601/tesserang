import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, model, output, signal, TemplateRef, ViewEncapsulation } from '@angular/core';

export interface TngListDrop {
  fromGroup: string;
  /** Indices in the source list of the dragged items. */
  fromIndices: number[];
  /** Insert position in the target list, before removal of anything. */
  toIndex: number;
}

/** What is being dragged right now (HTML drag data cannot be read while dragging). */
let dragging: { group: string; indices: number[] } | null = null;

/** Read a value by dotted path, for `field`. */
export function tngFieldValue(item: unknown, field: string): unknown {
  if (!field) return item;
  return field.split('.').reduce<unknown>((o, k) => (o == null ? o : (o as Record<string, unknown>)[k]), item);
}

/**
 * The selectable, draggable list that order-list and pick-list are built from. It owns focus, selection
 * (click, Ctrl or Shift click, Space, arrow keys) and the drag and drop gestures, and reports them.
 *
 * @example
 * ```html
 * <tng-list-box />
 * ```
 */
@Component({
  selector: 'tng-list-box',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-listbox' },
  template: `
    <div
      class="tng-listbox__list"
      role="listbox"
      aria-multiselectable="true"
      [attr.aria-label]="ariaLabel() || null"
      [class.is-over]="over() && !items().length"
      (dragover)="onOverList($event)"
      (dragleave)="over.set(false)"
      (drop)="onDropList($event)"
    >
      @for (it of items(); track $index; let i = $index) {
        <div
          class="tng-listbox__item"
          role="option"
          [class.is-selected]="isSelected(it)"
          [class.is-drop-before]="dropAt() === i"
          [class.is-drop-after]="dropAt() === i + 1 && i === items().length - 1"
          [attr.aria-selected]="isSelected(it)"
          [attr.data-i]="i"
          [tabindex]="i === tabbable() ? 0 : -1"
          [attr.draggable]="draggable() ? 'true' : null"
          (click)="onClick($event, i)"
          (dblclick)="activated.emit(it)"
          (focus)="active.set(i)"
          (keydown)="onKey($event, i)"
          (dragstart)="onDragStart($event, i)"
          (dragend)="onDragEnd()"
          (dragover)="onOverItem($event, i)"
          (drop)="onDropList($event)"
        >
          @if (itemTpl(); as t) {
            <ng-container *ngTemplateOutlet="t; context: { $implicit: it, index: i }" />
          } @else {
            {{ label(it) }}
          }
        </div>
      } @empty {
        <div class="tng-listbox__empty">{{ emptyMessage() }}</div>
      }
    </div>
  `,
  styles: `
    .tng-listbox { display: block; min-width: 0; }
    .tng-listbox__list { height: 100%; min-height: 8rem; overflow: auto; padding: 0.3rem; background: var(--tng-surface); }
    .tng-listbox__list.is-over { background: color-mix(in srgb, var(--tng-primary) 8%, var(--tng-surface)); }
    .tng-listbox__item {
      position: relative; padding: 0.5rem 0.7rem; border-radius: var(--tng-radius-sm); color: var(--tng-text); cursor: pointer; user-select: none;
      font-family: var(--tng-font); font-size: 0.9rem; transition: background var(--tng-transition);
    }
    .tng-listbox__item[draggable='true'] { cursor: grab; }
    .tng-listbox__item:hover { background: color-mix(in srgb, var(--tng-text) 5%, var(--tng-surface)); }
    .tng-listbox__item.is-selected { background: color-mix(in srgb, var(--tng-primary) 16%, var(--tng-surface)); }
    .tng-listbox__item:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: -2px; }
    .tng-listbox__item.is-drop-before::before, .tng-listbox__item.is-drop-after::after {
      content: ''; position: absolute; left: 0.3rem; right: 0.3rem; height: 2px; background: var(--tng-primary); border-radius: 1px;
    }
    .tng-listbox__item.is-drop-before::before { top: -1px; }
    .tng-listbox__item.is-drop-after::after { bottom: -1px; }
    .tng-listbox__empty { padding: 1rem; color: var(--tng-text-muted); font-size: 0.85rem; text-align: center; }
    @media (prefers-reduced-motion: reduce) { .tng-listbox__item { transition: none; } }
  `,
})
export class TngListBox {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Items shown in the list. */
  readonly items = input<unknown[]>([]);
  /** Two-way list of the selected items. */
  readonly selection = model<unknown[]>([]);
  /** Property of an item object shown as its label; plain values are shown as they are. */
  readonly field = input('');
  /** Accessible name of the list. */
  readonly ariaLabel = input('');
  /** Text shown when the list is empty. */
  readonly emptyMessage = input('');
  /** Custom template used to render each item. */
  readonly itemTpl = input<TemplateRef<unknown> | undefined>();
  /** Allows items to be dragged out of the list when true (default). */
  readonly draggable = input(true);
  /** An id for this list; drags are accepted from lists listed in `acceptFrom` (and from itself). */
  readonly group = input('');
  /** Ids of other lists that this list accepts dragged items from. */
  readonly acceptFrom = input<string[]>([]);

  /** Emits the dragged items and the drop position when items are dropped on the list. */
  readonly dropped = output<TngListDrop>();
  /** Emits the item when the user activates it with a double click or Enter. */
  readonly activated = output<unknown>();
  /** Alt + arrow key: ask the owner to move the selection. */
  readonly moveRequest = output<-1 | 1>();

  protected readonly active = signal(0);
  protected readonly over = signal(false);
  protected readonly dropAt = signal<number | null>(null);
  private anchor = 0;

  protected readonly tabbable = computed(() => Math.min(this.active(), Math.max(0, this.items().length - 1)));

  protected label(it: unknown): string {
    const v = tngFieldValue(it, this.field());
    return v == null ? '' : String(v);
  }

  protected isSelected(it: unknown): boolean {
    return this.selection().includes(it);
  }

  protected onClick(e: MouseEvent, i: number): void {
    const it = this.items()[i];
    if (e.shiftKey) {
      const [a, b] = [Math.min(this.anchor, i), Math.max(this.anchor, i)];
      this.selection.set(this.items().slice(a, b + 1));
    } else {
      this.anchor = i;
      this.selection.update((s) => (s.includes(it) ? s.filter((x) => x !== it) : [...s, it]));
    }
  }

  protected onKey(e: KeyboardEvent, i: number): void {
    const n = this.items().length;
    const go = (to: number) => {
      const t = Math.max(0, Math.min(n - 1, to));
      this.active.set(t);
      this.el.nativeElement.querySelector<HTMLElement>(`[data-i="${t}"]`)?.focus();
      if (e.shiftKey) {
        const [a, b] = [Math.min(this.anchor, t), Math.max(this.anchor, t)];
        this.selection.set(this.items().slice(a, b + 1));
      }
    };
    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      this.moveRequest.emit(e.key === 'ArrowUp' ? -1 : 1);
      return;
    }
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); go(i + 1); break;
      case 'ArrowUp': e.preventDefault(); go(i - 1); break;
      case 'Home': e.preventDefault(); go(0); break;
      case 'End': e.preventDefault(); go(n - 1); break;
      case ' ': e.preventDefault(); this.onClick(e as unknown as MouseEvent, i); break;
      case 'Enter': e.preventDefault(); this.activated.emit(this.items()[i]); break;
      case 'a':
      case 'A':
        if (e.ctrlKey || e.metaKey) { e.preventDefault(); this.selection.set([...this.items()]); }
        break;
    }
  }

  // Drag and drop (mouse; touch uses the owner's buttons)
  protected onDragStart(e: DragEvent, i: number): void {
    const it = this.items()[i];
    const sel = this.selection();
    const indices = sel.includes(it) ? this.items().map((x, k) => (sel.includes(x) ? k : -1)).filter((k) => k >= 0) : [i];
    if (!sel.includes(it)) this.selection.set([it]);
    dragging = { group: this.group(), indices };
    e.dataTransfer?.setData('text/plain', indices.map((k) => this.label(this.items()[k])).join('\n'));
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
  }

  protected onDragEnd(): void {
    dragging = null;
    this.dropAt.set(null);
    this.over.set(false);
  }

  private accepts(): boolean {
    return !!dragging && (dragging.group === this.group() || this.acceptFrom().includes(dragging.group));
  }

  protected onOverItem(e: DragEvent, i: number): void {
    if (!this.accepts()) return;
    e.preventDefault();
    e.stopPropagation();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this.dropAt.set(e.clientY > r.top + r.height / 2 ? i + 1 : i);
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
  }

  protected onOverList(e: DragEvent): void {
    if (!this.accepts()) return;
    e.preventDefault();
    this.over.set(true);
    if (!this.items().length) this.dropAt.set(0);
    else if ((e.target as HTMLElement).classList.contains('tng-listbox__list')) this.dropAt.set(this.items().length);
  }

  protected onDropList(e: DragEvent): void {
    if (!this.accepts() || !dragging) return;
    e.preventDefault();
    e.stopPropagation();
    const toIndex = this.dropAt() ?? this.items().length;
    const d = dragging;
    dragging = null;
    this.dropAt.set(null);
    this.over.set(false);
    this.dropped.emit({ fromGroup: d.group, fromIndices: d.indices, toIndex });
  }
}
