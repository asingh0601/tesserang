import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input, numberAttribute, output, ViewEncapsulation } from '@angular/core';
import { TngI18n, TngTextPipe, tngText } from '../i18n/i18n';

/**
 * A bulk action bar for lists and grids. It slides in when `count` is above zero ("3 selected"), shows the actions
 * you project into it, a "Select all N" button (when `total` is larger than `count`) and a "Clear" button, and
 * announces the selection to screen readers. Place it after the list for `position="bottom"` and before it for
 * `position="top"` (it sticks to the edge of the scrolling area), or use `inline` to keep it in the page flow.
 * Escape clears the selection while focus is inside the bar.
 *
 * @example
 * ```html
 * <tng-selection-toolbar position="top" [count]="selected().size" [total]="total" (clear)="clear()">
 *   <button tng-button size="sm" variant="outline">Archive</button>
 * </tng-selection-toolbar>
 * ```
 */
@Component({
  selector: 'tng-selection-toolbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TngTextPipe],
  styleUrl: './selection-toolbar.scss',
  host: {
    class: 'tng-selection-toolbar',
    '[class.tng-selection-toolbar--top]': '!inline() && position() === "top"',
    '[class.tng-selection-toolbar--bottom]': '!inline() && position() === "bottom"',
    '[class.tng-selection-toolbar--inline]': 'inline()',
    '[class.tng-selection-toolbar--visible]': 'visible()',
    '(keydown)': 'onKeydown($event)',
  },
  template: `
    <div class="tng-selection-toolbar__slot">
      <div
        class="tng-selection-toolbar__bar"
        role="region"
        [attr.aria-label]="ariaLabel() | tngText: 'tng.selectionToolbar.ariaLabel' : 'Bulk actions'"
        [attr.inert]="visible() ? null : ''"
        [attr.aria-hidden]="visible() ? null : 'true'"
      >
        <span class="tng-selection-toolbar__count">{{ countText() }}</span>
        <div class="tng-selection-toolbar__actions"><ng-content /></div>
        <div class="tng-selection-toolbar__end">
          @if (showSelectAll()) {
            <button type="button" class="tng-selection-toolbar__btn" (click)="selectAll.emit()">{{ selectAllText() }}</button>
          }
          <button type="button" class="tng-selection-toolbar__btn tng-selection-toolbar__btn--clear" (click)="clear.emit()">{{ clearLabel() | tngText: 'tng.selectionToolbar.clearLabel' : 'Clear' }}</button>
        </div>
      </div>
    </div>
    <span class="tng-selection-toolbar__live" role="status" aria-live="polite" aria-atomic="true">{{ visible() ? countText() : '' }}</span>
  `,
})
export class TngSelectionToolbar {
  /** Number of selected items; the bar is shown while it is above zero. */
  readonly count = input(0, { transform: numberAttribute });
  /** Total number of items that could be selected; "Select all N" is offered while it is larger than `count`. */
  readonly total = input<number | null | undefined>(null);
  /** Edge the bar sticks to: top or bottom (default bottom). Ignored with `inline`. */
  readonly position = input<'top' | 'bottom'>('bottom');
  /** Keeps the bar in the page flow instead of sticking it to an edge. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** Text for the selection count; `{count}` is replaced by the number. */
  readonly selectedLabel = input('{count} selected');
  /** Text of the select-all button; `{total}` is replaced by the total and `{count}` by the current count. */
  readonly selectAllLabel = input('Select all {total}');
  /** Text of the clear button. */
  readonly clearLabel = input('Clear');
  /** Accessible name of the bar. */
  readonly ariaLabel = input('Bulk actions');

  /** Emits when the user presses the "Select all N" button. */
  readonly selectAll = output<void>();
  /** Emits when the user presses Clear, or Escape while focus is inside the bar. */
  readonly clear = output<void>();

  private readonly i18n = inject(TngI18n);

  protected readonly visible = computed(() => this.count() > 0);
  protected readonly countText = computed(() => tngText(this.i18n, 'tng.selectionToolbar.selectedLabel', this.selectedLabel(), '{count} selected', { count: this.count() }));
  protected readonly showSelectAll = computed(() => {
    const t = this.total();
    return t != null && t > this.count();
  });
  protected readonly selectAllText = computed(() =>
    tngText(this.i18n, 'tng.selectionToolbar.selectAllLabel', this.selectAllLabel(), 'Select all {total}', { total: String(this.total() ?? ''), count: this.count() }),
  );

  protected onKeydown(e: KeyboardEvent): void {
    if (e.key !== 'Escape' || !this.visible() || e.defaultPrevented) return;
    e.preventDefault();
    this.clear.emit();
  }
}
