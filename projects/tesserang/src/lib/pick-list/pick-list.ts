import { ChangeDetectionStrategy, Component, computed, contentChild, inject, input, model, output, TemplateRef, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngListBox, TngListDrop } from '../order-list/list-box';
import { tngUid } from '../overlay/overlay';

/**
 * Two lists with items moved between them: select items and use the buttons (move selected, move all),
 * double-click or press Enter on an item, or drag it across. Two way bind `source` and `target`.
 * Supply `<ng-template #item let-item>` to draw an item.
 *
 * @example
 * ```html
 * <tng-pick-list [(source)]="available" [(target)]="chosen" field="title" sourceHeader="Available" targetHeader="Selected" />
 * ```
 */
@Component({
  selector: 'tng-pick-list',
  imports: [TngListBox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-pick' },
  template: `
    <div class="tng-pick__panel">
      @if (sourceHeader()) {
        <div class="tng-pick__header">{{ sourceHeader() }} <span class="tng-pick__count">{{ src().length }}</span></div>
      }
      <tng-list-box
        class="tng-pick__list"
        [style.height]="height()"
        [items]="src()"
        [(selection)]="sourceSelection"
        [field]="field()"
        [ariaLabel]="sourceHeader() || sourceName()"
        [emptyMessage]="emptyText()"
        [itemTpl]="itemTpl()"
        [draggable]="dragdrop()"
        [group]="uid + '-s'"
        [acceptFrom]="[uid + '-t']"
        (dropped)="onDrop('source', $event)"
        (activated)="moveOne($event, 'target')"
      />
    </div>
    <div class="tng-pick__controls" role="group" [attr.aria-label]="controlsText()">
      <button type="button" class="tng-pick__btn" [disabled]="!sourceSelection().length" [attr.aria-label]="btn().toTarget" [title]="btn().toTarget" (click)="moveSelected('target')">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
      </button>
      <button type="button" class="tng-pick__btn" [disabled]="!src().length" [attr.aria-label]="btn().allToTarget" [title]="btn().allToTarget" (click)="moveAll('target')">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 6l6 6-6 6M13 6l6 6-6 6" /></svg>
      </button>
      <button type="button" class="tng-pick__btn" [disabled]="!targetSelection().length" [attr.aria-label]="btn().toSource" [title]="btn().toSource" (click)="moveSelected('source')">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
      </button>
      <button type="button" class="tng-pick__btn" [disabled]="!tgt().length" [attr.aria-label]="btn().allToSource" [title]="btn().allToSource" (click)="moveAll('source')">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 6l-6 6 6 6M19 6l-6 6 6 6" /></svg>
      </button>
    </div>
    <div class="tng-pick__panel">
      @if (targetHeader()) {
        <div class="tng-pick__header">{{ targetHeader() }} <span class="tng-pick__count">{{ tgt().length }}</span></div>
      }
      <tng-list-box
        class="tng-pick__list"
        [style.height]="height()"
        [items]="tgt()"
        [(selection)]="targetSelection"
        [field]="field()"
        [ariaLabel]="targetHeader() || targetName()"
        [emptyMessage]="emptyText()"
        [itemTpl]="itemTpl()"
        [draggable]="dragdrop()"
        [group]="uid + '-t'"
        [acceptFrom]="[uid + '-s']"
        (dropped)="onDrop('target', $event)"
        (activated)="moveOne($event, 'source')"
      />
    </div>
  `,
  styles: `
    .tng-pick { display: flex; gap: 0.75rem; align-items: stretch; color: var(--tng-text); font-family: var(--tng-font); }
    .tng-pick__panel { flex: 1; min-width: 0; display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface); }
    .tng-pick__header { display: flex; align-items: center; gap: 0.5rem; padding: 0.65rem 0.85rem; border-bottom: 1px solid var(--tng-border); background: var(--tng-surface-raised); font-weight: 700; font-size: 0.875rem; }
    .tng-pick__count { padding: 0 0.45rem; border-radius: 999px; background: color-mix(in srgb, var(--tng-primary) 15%, transparent); color: var(--tng-primary); font-size: 0.75rem; font-weight: 700; }
    .tng-pick__list { display: flex; flex-direction: column; overflow: hidden; }
    /* the list box scrolls itself; the host only sets the height, so there is one scrollbar, not two */
    .tng-pick__list .tng-listbox__scroll { flex: 1 1 auto; min-height: 0; max-height: none !important; }
    .tng-pick__controls { display: flex; flex-direction: column; justify-content: center; gap: 0.4rem; }
    .tng-pick__btn {
      display: inline-flex; align-items: center; justify-content: center; width: 2.3rem; height: 2.3rem; padding: 0; border: 1px solid var(--tng-border);
      border-radius: var(--tng-radius-sm); background: var(--tng-surface); color: var(--tng-text); cursor: pointer; transition: background var(--tng-transition), border-color var(--tng-transition);
    }
    .tng-pick__btn:hover:not(:disabled) { background: var(--tng-surface-raised); border-color: var(--tng-border-strong); }
    .tng-pick__btn:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; box-shadow: 0 0 0 4px var(--tng-focus-ring); }
    .tng-pick__btn:disabled { opacity: 0.4; cursor: default; }
    @media (max-width: 640px) {
      .tng-pick { flex-direction: column; }
      .tng-pick__controls { flex-direction: row; justify-content: center; }
      .tng-pick__btn svg { transform: rotate(90deg); }
    }
    @media (prefers-reduced-motion: reduce) { .tng-pick__btn { transition: none; } }
  `,
})
export class TngPickList {
  protected readonly uid = tngUid('tng-pick');
  private readonly i18n = inject(TngI18n);

  /** Two-way list of items in the source list. */
  readonly source = model<unknown[]>([]);
  /** Two-way list of items in the target list. */
  readonly target = model<unknown[]>([]);
  /** Property of an item object shown as its label; plain values are shown as they are. */
  readonly field = input('');
  /** Header text above the source list. */
  readonly sourceHeader = input('');
  /** Header text above the target list. */
  readonly targetHeader = input('');
  /** Text shown when a list is empty. */
  readonly emptyMessage = input('No items');
  /** Height of each list as a CSS length (default 16rem). */
  readonly height = input('16rem');
  /** Allows items to be moved by dragging between the lists when true (default). */
  readonly dragdrop = input(true);
  /** Accessible name of the group of move buttons. */
  readonly controlsLabel = input('Move items');
  /** Accessible labels of the four move buttons. */
  readonly labels = input({ toTarget: 'Move selected to target', allToTarget: 'Move all to target', toSource: 'Move selected to source', allToSource: 'Move all to source' });

  /** Items that were moved, and where to. */
  readonly moved = output<{ items: unknown[]; to: 'source' | 'target' }>();

  /** Template for each item in both lists. Context: `$implicit` is the item, `index` its position. */
  readonly itemTpl = contentChild<TemplateRef<unknown>>('item');

  protected readonly sourceName = computed(() => tngText(this.i18n, 'tng.pickList.sourceLabel', undefined, 'Source'));
  protected readonly targetName = computed(() => tngText(this.i18n, 'tng.pickList.targetLabel', undefined, 'Target'));
  protected readonly emptyText = computed(() => tngText(this.i18n, 'tng.pickList.emptyMessage', this.emptyMessage(), 'No items'));
  protected readonly controlsText = computed(() => tngText(this.i18n, 'tng.pickList.controlsLabel', this.controlsLabel(), 'Move items'));
  protected readonly btn = computed(() => {
    const l = this.labels();
    return {
      toTarget: tngText(this.i18n, 'tng.pickList.labels.toTarget', l?.toTarget, 'Move selected to target'),
      allToTarget: tngText(this.i18n, 'tng.pickList.labels.allToTarget', l?.allToTarget, 'Move all to target'),
      toSource: tngText(this.i18n, 'tng.pickList.labels.toSource', l?.toSource, 'Move selected to source'),
      allToSource: tngText(this.i18n, 'tng.pickList.labels.allToSource', l?.allToSource, 'Move all to source'),
    };
  });

  /** Source and target as arrays, so a null model value renders as an empty list. */
  protected readonly src = computed(() => this.source() ?? []);
  protected readonly tgt = computed(() => this.target() ?? []);
  protected readonly sourceSelection = model<unknown[]>([]);
  protected readonly targetSelection = model<unknown[]>([]);

  moveSelected(to: 'source' | 'target'): void {
    const from = to === 'target' ? this.sourceSelection() ?? [] : this.targetSelection() ?? [];
    this.transfer(from, to);
  }

  moveAll(to: 'source' | 'target'): void {
    this.transfer([...(to === 'target' ? this.src() : this.tgt())], to);
  }

  protected moveOne(item: unknown, to: 'source' | 'target'): void {
    this.transfer([item], to);
  }

  private transfer(items: unknown[], to: 'source' | 'target', at?: number): void {
    if (!items.length) return;
    const set = new Set(items);
    const from = to === 'target' ? this.src() : this.tgt();
    const dest = to === 'target' ? this.tgt() : this.src();
    const next = [...dest];
    next.splice(at ?? next.length, 0, ...from.filter((x) => set.has(x)));
    const remaining = from.filter((x) => !set.has(x));
    if (to === 'target') {
      this.source.set(remaining);
      this.target.set(next);
    } else {
      this.target.set(remaining);
      this.source.set(next);
    }
    this.sourceSelection.update((s) => s.filter((x) => !set.has(x)));
    this.targetSelection.update((s) => s.filter((x) => !set.has(x)));
    this.moved.emit({ items, to });
  }

  protected onDrop(side: 'source' | 'target', d: TngListDrop): void {
    const fromSide = d.fromGroup.endsWith('-s') ? 'source' : 'target';
    const own = side === 'source' ? this.src() : this.tgt();
    if (fromSide === side) {
      // Reorder inside the same list.
      const moved = d.fromIndices.map((i) => own[i]);
      const before = d.fromIndices.filter((i) => i < d.toIndex).length;
      const rest = own.filter((_, i) => !d.fromIndices.includes(i));
      rest.splice(d.toIndex - before, 0, ...moved);
      (side === 'source' ? this.source : this.target).set(rest);
      return;
    }
    const other = fromSide === 'source' ? this.src() : this.tgt();
    this.transfer(d.fromIndices.map((i) => other[i]), side, d.toIndex);
  }
}
