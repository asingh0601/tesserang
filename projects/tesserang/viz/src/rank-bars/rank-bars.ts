import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input, numberAttribute, output, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import { tngVizFormat } from '../viz/viz-utils';
import { tngRankRows, TngRankItem, TngRankRow } from './rank-bars-logic';

const TONES: Record<string, string> = {
  primary: 'var(--tng-primary)',
  success: 'var(--tng-success, #16a34a)',
  warning: 'var(--tng-warning, #d97706)',
  danger: 'var(--tng-danger, #dc2626)',
  info: 'var(--tng-info, #0284c7)',
  neutral: 'var(--tng-text-muted, #64748b)',
};

/**
 * A ranked list of horizontal bars: a name on the left, a bar sized by its share of the largest value, and the amount on the right. Use it for "top sources",
 * usage by agency or any list where the order and the amounts matter. The value is always printed, so colour and length are never the only signal. With
 * `interactive` the rows are buttons and fire `itemClick`.
 *
 * @example
 * ```html
 * <tng-rank-bars [items]="sources" sort="desc" [limit]="6" [format]="money" label="Revenue by source" />
 * ```
 */
@Component({
  selector: 'tng-rank-bars',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './rank-bars.scss',
  host: {
    class: 'tng-rank-bars',
    '[class.tng-rank-bars--sm]': 'size() === "sm"',
    '[class.tng-rank-bars--xs]': 'size() === "xs"',
    '[class.tng-rank-bars--ranked]': 'showRank()',
  },
  template: `
    @if (rows().length) {
      <ul class="tng-rank-bars__list" [attr.aria-label]="label() || null">
        @for (r of rows(); track r.index) {
          <li class="tng-rank-bars__row">
            @if (interactive()) {
              <button type="button" class="tng-rank-bars__btn" (click)="itemClick.emit(r.item)">
                <ng-container [ngTemplateOutlet]="inner" [ngTemplateOutletContext]="{ $implicit: r, pos: $index }" />
              </button>
            } @else {
              <div class="tng-rank-bars__btn">
                <ng-container [ngTemplateOutlet]="inner" [ngTemplateOutletContext]="{ $implicit: r, pos: $index }" />
              </div>
            }
          </li>
        }
      </ul>
    } @else {
      <p class="tng-rank-bars__empty">{{ txt().empty }}</p>
    }
    <ng-template #inner let-r let-pos="pos">
      @if (showRank()) {
        <span class="tng-rank-bars__rank" aria-hidden="true">{{ pos + 1 }}</span>
      }
      <span class="tng-rank-bars__name" [attr.title]="r.item.label">{{ r.item.label }}</span>
      <span class="tng-rank-bars__track" aria-hidden="true"><span class="tng-rank-bars__fill" [style.width.%]="r.percent" [style.background]="colorOf(r)"></span></span>
      <span class="tng-rank-bars__value">{{ r.item.valueText || format()(r.item.value) }}</span>
    </ng-template>
  `,
  imports: [NgTemplateOutlet],
})
export class TngRankBars {
  private readonly i18n = inject(TngI18n);

  /** The rows: `{ label, value, valueText?, color?, data? }`. */
  readonly items = input<readonly TngRankItem[]>([]);
  /** Order of the rows: `none` keeps the given order (default), `desc` puts the largest first, `asc` the smallest. */
  readonly sort = input<'none' | 'desc' | 'asc'>('none');
  /** Show only the first N rows after sorting; 0 shows all. */
  readonly limit = input(0, { transform: numberAttribute });
  /** Value of a full bar; 0 (default) uses the largest value as the full bar. */
  readonly max = input(0, { transform: numberAttribute });
  /** Formats the amount printed on the right when a row has no `valueText`. */
  readonly format = input<(value: number) => string>(tngVizFormat);
  /** Default bar colour: a tone name or any CSS colour (a row can set its own `color`). */
  readonly color = input('primary');
  /** Bar thickness: `md` (default), `sm` or `xs`. */
  readonly size = input<'xs' | 'sm' | 'md'>('md');
  /** Print the position (1, 2, 3 ...) before each name. */
  readonly showRank = input(false, { transform: booleanAttribute });
  /** Make the rows buttons that fire `itemClick`. */
  readonly interactive = input(false, { transform: booleanAttribute });
  /** Accessible name of the list. */
  readonly label = input('');
  /** Text shown when there are no rows. */
  readonly emptyText = input('No data to show.');
  /** Fires with the row's item when an interactive row is clicked. */
  readonly itemClick = output<TngRankItem>();

  protected readonly txt = computed(() => ({ empty: tngText(this.i18n, 'tng.rankBars.emptyText', this.emptyText(), 'No data to show.') }));
  protected readonly rows = computed(() => tngRankRows(this.items() ?? [], this.sort(), this.limit(), this.max()));

  protected colorOf(r: TngRankRow): string {
    const c = r.item.color ?? this.color();
    return TONES[c] ?? c;
  }
}
