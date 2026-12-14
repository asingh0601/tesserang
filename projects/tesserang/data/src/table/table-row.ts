import { booleanAttribute, Directive, ElementRef, inject, input, model } from '@angular/core';

/** Elements inside a row that keep their own click: a click on them never toggles the row. */
const INTERACTIVE = 'a[href], button, input, select, textarea, label, summary, [role="button"], [role="link"], [role="checkbox"], [tngRowToggleSkip]';

/**
 * Makes a row of a plain `tngTable` open and close a detail row. Put `tngRowToggle` on the `<tr>`: the row gets a pointer, a focus ring, `tabindex="0"`,
 * `aria-expanded` and the class `tng-row--open` while it is open, and Enter or Space (or a click anywhere on the row, except on a link, button or input in it)
 * flips the two-way `expanded` value. Draw the detail yourself as the next row, `<tr class="tng-row-detail"><td colspan="n">...</td></tr>`, with `@if (open)`;
 * pass that row's `id` as the value of `tngRowToggle` to set `aria-controls`. Add the attribute `tngRowToggleSkip` to any element in the row that must not toggle it.
 *
 * @example
 * ```html
 * <tr [tngRowToggle]="'d-' + row.id" [(expanded)]="open[row.id]"><td>{{ row.name }}</td></tr>
 * @if (open[row.id]) { <tr class="tng-row-detail" [id]="'d-' + row.id"><td colspan="3">{{ row.notes }}</td></tr> }
 * ```
 */
@Directive({
  selector: 'tr[tngRowToggle]',
  host: {
    class: 'tng-row--clickable',
    '[class.tng-row--open]': 'expanded()',
    '[attr.aria-expanded]': 'disabled() ? null : expanded()',
    '[attr.aria-controls]': 'expanded() && controls() ? controls() : null',
    '[attr.tabindex]': 'disabled() ? null : 0',
    '(click)': 'onClick($event)',
    '(keydown)': 'onKey($event)',
  },
})
export class TngRowToggle {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  /** The `id` of the detail row this row controls; sets `aria-controls` while the row is open. Optional. */
  readonly controls = input<string | null | undefined>('', { alias: 'tngRowToggle' });
  /** Whether the detail row is shown (two-way). Defaults to `false`. */
  readonly expanded = model(false);
  /** Stops the row from toggling, for a row without detail. Defaults to `false`. */
  readonly disabled = input(false, { transform: booleanAttribute });

  protected onClick(e: MouseEvent): void {
    if (this.disabled()) return;
    const t = e.target as Element | null;
    const hit = t?.closest?.(INTERACTIVE);
    if (hit && hit !== this.el.nativeElement && this.el.nativeElement.contains(hit)) return;
    this.expanded.update((v) => !v);
  }

  protected onKey(e: KeyboardEvent): void {
    if (this.disabled() || e.target !== this.el.nativeElement) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.expanded.update((v) => !v);
    }
  }
}
