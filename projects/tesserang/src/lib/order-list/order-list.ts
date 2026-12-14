import { ChangeDetectionStrategy, Component, computed, contentChild, inject, input, model, output, TemplateRef, ViewEncapsulation } from '@angular/core';
import { TngListBox, TngListDrop } from './list-box';
import { tngUid } from '../overlay/overlay';
import { TngI18n, tngText } from '../i18n/i18n';

export { TngListBox, tngFieldValue } from './list-box';
export type { TngListDrop } from './list-box';

const ARROW = {
  up: 'M12 19V5M5 12l7-7 7 7',
  down: 'M12 5v14M19 12l-7 7-7-7',
  top: 'M5 5h14M12 19V9M6 14l6-6 6 6',
  bottom: 'M5 19h14M12 5v10M6 10l6 6 6-6',
};

/**
 * A list whose order you edit: select one or more items, then move them up, down, to the top or the
 * bottom with the buttons, drag them with the mouse, or press Alt + Up / Alt + Down. Two way
 * binding on `value` keeps your array in the new order. Supply `<ng-template #item let-item>` to
 * draw an item.
 *
 * @example
 * ```html
 * <tng-order-list [(value)]="queue" [(selection)]="selected" field="title" header="Priorities" height="15rem" />
 * ```
 */
@Component({
  selector: 'tng-order-list',
  imports: [TngListBox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-order', '[class.tng-order--controls-end]': 'controlsPosition() === "end"' },
  template: `
    <div class="tng-order__controls" role="group" [attr.aria-label]="controlsText()">
      @for (b of buttons; track b.id) {
        <button type="button" class="tng-order__btn" [disabled]="!selection().length || !canMove(b.id)" [attr.aria-label]="labelText()[b.id]" [title]="labelText()[b.id]" (click)="move(b.id)">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="b.path" /></svg>
        </button>
      }
    </div>
    <div class="tng-order__panel">
      @if (header()) {
        <div class="tng-order__header" [id]="uid + '-h'">{{ header() }}</div>
      }
      <tng-list-box
        class="tng-order__list"
        [style.max-height]="height()"
        [items]="value()"
        [(selection)]="selection"
        [field]="field()"
        [ariaLabel]="header() || ariaLabel()"
        [emptyMessage]="emptyText()"
        [itemTpl]="itemTpl()"
        [draggable]="dragdrop()"
        [group]="uid"
        (dropped)="onDrop($event)"
        (moveRequest)="move($event < 0 ? 'up' : 'down')"
      />
    </div>
  `,
  styles: `
    .tng-order { display: flex; gap: 0.75rem; align-items: stretch; color: var(--tng-text); font-family: var(--tng-font); }
    .tng-order--controls-end { flex-direction: row-reverse; }
    .tng-order__controls { display: flex; flex-direction: column; justify-content: center; gap: 0.4rem; }
    .tng-order__btn {
      display: inline-flex; align-items: center; justify-content: center; width: 2.3rem; height: 2.3rem; padding: 0; border: 1px solid var(--tng-border);
      border-radius: var(--tng-radius-sm); background: var(--tng-surface); color: var(--tng-text); cursor: pointer; transition: background var(--tng-transition), border-color var(--tng-transition);
    }
    .tng-order__btn:hover:not(:disabled) { background: var(--tng-surface-raised); border-color: var(--tng-border-strong); }
    .tng-order__btn:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; box-shadow: 0 0 0 4px var(--tng-focus-ring); }
    .tng-order__btn:disabled { opacity: 0.4; cursor: default; }
    .tng-order__panel { flex: 1; min-width: 0; display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface); }
    .tng-order__header { padding: 0.65rem 0.85rem; border-bottom: 1px solid var(--tng-border); background: var(--tng-surface-raised); font-weight: 700; font-size: 0.875rem; }
    .tng-order__list { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: hidden; }
    /* the list box scrolls itself; the host only sets the height, so there is one scrollbar, not two */
    .tng-order__list .tng-listbox__scroll { flex: 1 1 auto; min-height: 0; max-height: none !important; }
    @media (max-width: 560px) {
      .tng-order, .tng-order--controls-end { flex-direction: column; }
      .tng-order--controls-end { flex-direction: column-reverse; }
      .tng-order__controls { flex-direction: row; justify-content: center; }
    }
    @media (prefers-reduced-motion: reduce) { .tng-order__btn { transition: none; } }
  `,
})
export class TngOrderList {
  protected readonly uid = tngUid('tng-order');
  private readonly i18n = inject(TngI18n);
  protected readonly buttons = (['top', 'up', 'down', 'bottom'] as const).map((id) => ({ id, path: ARROW[id] }));

  /** The items, in order. Two way bindable. */
  readonly value = model<unknown[]>([]);
  /** Two-way list of the selected items. */
  readonly selection = model<unknown[]>([]);
  /** Dotted path of the text to show for each item (default: the item itself). */
  readonly field = input('');
  /** Header text above the list. */
  readonly header = input('');
  /** Accessible name of the list. */
  readonly ariaLabel = input('');
  /** Text shown when the list is empty. */
  readonly emptyMessage = input('No items');
  /** Height of the list as a CSS length, or null for automatic height (default 18rem). */
  readonly height = input<string | null>('18rem');
  /** Side of the list where the reorder buttons sit: start (default) or end. */
  readonly controlsPosition = input<'start' | 'end'>('start');
  /** Allows items to be reordered by dragging when true (default). */
  readonly dragdrop = input(true);
  /** Accessible name of the group of reorder buttons. */
  readonly controlsLabel = input('Reorder');
  /** Labels of the move to top, up, down and bottom buttons. */
  readonly labels = input<Record<'top' | 'up' | 'down' | 'bottom', string>>({ top: 'Move to top', up: 'Move up', down: 'Move down', bottom: 'Move to bottom' });

  /** Emits the new item order after the user moves items. */
  readonly reordered = output<unknown[]>();

  /** Template for each item. Context: `$implicit` is the item, `index` its position. */
  readonly itemTpl = contentChild<TemplateRef<unknown>>('item');

  protected readonly controlsText = computed(() => tngText(this.i18n, 'tng.orderList.controlsLabel', this.controlsLabel(), 'Reorder'));
  protected readonly emptyText = computed(() => tngText(this.i18n, 'tng.orderList.emptyMessage', this.emptyMessage(), 'No items'));
  protected readonly labelText = computed(() => {
    const l = this.labels();
    return {
      top: tngText(this.i18n, 'tng.orderList.labels.top', l.top, 'Move to top'),
      up: tngText(this.i18n, 'tng.orderList.labels.up', l.up, 'Move up'),
      down: tngText(this.i18n, 'tng.orderList.labels.down', l.down, 'Move down'),
      bottom: tngText(this.i18n, 'tng.orderList.labels.bottom', l.bottom, 'Move to bottom'),
    };
  });

  protected canMove(dir: 'top' | 'up' | 'down' | 'bottom'): boolean {
    const arr = this.value();
    const sel = new Set(this.selection());
    const idx = arr.map((x, i) => (sel.has(x) ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) return false;
    const n = arr.length;
    const contiguousTop = idx.every((v, k) => v === k);
    const contiguousBottom = idx.every((v, k) => v === n - idx.length + k);
    return dir === 'up' || dir === 'top' ? !contiguousTop : !contiguousBottom;
  }

  move(dir: 'top' | 'up' | 'down' | 'bottom'): void {
    const arr = [...this.value()];
    const sel = new Set(this.selection());
    if (!sel.size) return;
    if (dir === 'top' || dir === 'bottom') {
      const picked = arr.filter((x) => sel.has(x));
      const rest = arr.filter((x) => !sel.has(x));
      this.commit(dir === 'top' ? [...picked, ...rest] : [...rest, ...picked]);
      return;
    }
    if (dir === 'up') {
      for (let i = 1; i < arr.length; i++) if (sel.has(arr[i]) && !sel.has(arr[i - 1])) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
    } else {
      for (let i = arr.length - 2; i >= 0; i--) if (sel.has(arr[i]) && !sel.has(arr[i + 1])) [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
    }
    this.commit(arr);
  }

  protected onDrop(d: TngListDrop): void {
    const arr = this.value();
    const moved = d.fromIndices.map((i) => arr[i]);
    const before = d.fromIndices.filter((i) => i < d.toIndex).length;
    const rest = arr.filter((_, i) => !d.fromIndices.includes(i));
    rest.splice(d.toIndex - before, 0, ...moved);
    this.commit(rest);
  }

  private commit(next: unknown[]): void {
    this.value.set(next);
    this.reordered.emit(next);
  }
}
