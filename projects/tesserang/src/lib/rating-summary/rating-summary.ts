import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';
import { MAX_STARS, computeRatingStats } from './rating-summary-math';

const RATING_TEXTS = {
  ratingLabel: 'rating',
  ratingsLabel: 'ratings',
  emptyText: 'No ratings yet',
  histogramLabel: 'Ratings by star',
  summaryLabel: '{average} out of {max} from {count} {ratings}; {percent}% five star',
  summaryEmptyLabel: 'No ratings yet',
  barLabel: '{star} stars: {count} {ratings}, {percent}%',
} as const;

const STAR = 'M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6-4.4-4.2 6-.8z';

/**
 * A review summary: the average as a big number with partial stars, the number of ratings and a histogram of
 * star bars. Give the data as `counts` (`{1: n ... 5: n}`) or as a `ratings` list. The bars are buttons that set
 * the `filter` model (two-way: `[(filter)]`), which emits `filterChange` with the star or null.
 *
 * @example
 * ```html
 * <tng-rating-summary [counts]="counts" layout="compact" />
 * ```
 */
@Component({
  selector: 'tng-rating-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './rating-summary.scss',
  host: {
    class: 'tng-rsum',
    '[class.tng-rsum--compact]': "layout() === 'compact'",
    '[class.tng-rsum--empty]': 'stats().total === 0',
  },
  template: `
    <div class="tng-rsum__head" role="img" [attr.aria-label]="summaryText()">
      <span class="tng-rsum__avg" aria-hidden="true">{{ averageText() }}</span>
      <div class="tng-rsum__meta" aria-hidden="true">
        <span class="tng-rsum__stars" [style.--tng-rsum-fill]="fillPercent() + '%'">
          <span class="tng-rsum__row tng-rsum__row--bg">
            @for (s of starList(); track s) {
              <svg viewBox="0 0 24 24" focusable="false"><path [attr.d]="star" /></svg>
            }
          </span>
          <span class="tng-rsum__row tng-rsum__row--fg">
            @for (s of starList(); track s) {
              <svg viewBox="0 0 24 24" focusable="false"><path [attr.d]="star" /></svg>
            }
          </span>
        </span>
        <span class="tng-rsum__count">{{ stats().total ? countText() : lbl('emptyText') }}</span>
      </div>
    </div>
    @if (layout() === 'full') {
      <ul class="tng-rsum__bars" [attr.aria-label]="lbl('histogramLabel')">
        @for (b of bars(); track b.star) {
          <li>
            <button
              type="button"
              class="tng-rsum__bar"
              [disabled]="!interactive() || b.count === 0"
              [class.tng-rsum__bar--on]="filter() === b.star"
              [attr.aria-pressed]="interactive() ? filter() === b.star : null"
              [attr.aria-label]="b.label"
              (click)="toggle(b.star)"
            >
              <span class="tng-rsum__star" aria-hidden="true">{{ b.star }}<svg viewBox="0 0 24 24" focusable="false"><path [attr.d]="star" /></svg></span>
              <span class="tng-rsum__track" aria-hidden="true"><span class="tng-rsum__fill" [style.width.%]="b.percent"></span></span>
              <span class="tng-rsum__pct" aria-hidden="true">{{ b.percentText }}</span>
            </button>
          </li>
        }
      </ul>
    }
  `,
})
export class TngRatingSummary {
  protected readonly star = STAR;

  /** Number of ratings per star, `{1: 12, 2: 3 ... 5: 80}`. Takes precedence over `ratings`. */
  readonly counts = input<Record<string | number, number> | null>(null);
  /** The individual ratings (1 to `max`), counted for you when `counts` is not set. */
  readonly ratings = input<readonly number[] | null>(null);
  /** The highest rating (number of stars). */
  readonly max = input(5, { transform: numberAttribute });
  /** Full shows the histogram; compact shows only the average, stars and count. */
  readonly layout = input<'full' | 'compact'>('full');
  /** Locale for number formatting, such as `de`. */
  readonly locale = input<string | undefined>(undefined);
  /** Lets the bars be clicked to filter. */
  readonly interactive = input(true, { transform: booleanAttribute });
  /** The selected star (or null for all): two-way with `[(filter)]`; `filterChange` emits it. */
  readonly filter = model<number | null>(null);
  /** Word for one rating in the count text. */
  readonly ratingLabel = input('rating');
  /** Word for several ratings in the count text. */
  readonly ratingsLabel = input('ratings');
  /** Shown instead of the count when there are no ratings. */
  readonly emptyText = input('No ratings yet');
  /** Accessible name of the histogram list. */
  readonly histogramLabel = input('Ratings by star');
  /** Spoken summary; tokens `{average} {max} {count} {ratings} {percent}` (percent of top-star ratings). */
  readonly summaryLabel = input('{average} out of {max} from {count} {ratings}; {percent}% five star');
  /** Spoken summary when there are no ratings. */
  readonly summaryEmptyLabel = input('No ratings yet');
  /** Spoken name of one bar; tokens `{star} {count} {ratings} {percent}`. */
  readonly barLabel = input('{star} stars: {count} {ratings}, {percent}%');

  protected readonly stats = computed(() => computeRatingStats(this.counts(), this.ratings(), this.max()));
  protected readonly starList = computed(() => Array.from({ length: Math.min(MAX_STARS, Math.max(1, Math.floor(this.max()) || 5)) }, (_, i) => i));

  private readonly i18n = inject(TngI18n);

  /** The text of one of the label inputs: what the app passed, else the translation of `tng.ratingSummary.<name>`, else English. */
  protected lbl(name: keyof typeof RATING_TEXTS): string {
    return tngText(this.i18n, 'tng.ratingSummary.' + name, this[name](), RATING_TEXTS[name]);
  }

  private readonly nf = computed(() => this.numberFormat({}));
  private readonly avgNf = computed(() => this.numberFormat({ minimumFractionDigits: 1, maximumFractionDigits: 1 }));

  /** A formatter for the locale; a malformed locale tag falls back to the browser default instead of throwing. */
  private numberFormat(opts: Intl.NumberFormatOptions): Intl.NumberFormat {
    try {
      return new Intl.NumberFormat(this.locale() || undefined, opts);
    } catch {
      return new Intl.NumberFormat(undefined, opts);
    }
  }

  protected readonly averageText = computed(() => (this.stats().total ? this.avgNf().format(this.stats().average) : '–'));
  protected readonly countText = computed(() => {
    const n = this.stats().total;
    return `${this.nf().format(n)} ${n === 1 ? this.lbl('ratingLabel') : this.lbl('ratingsLabel')}`;
  });
  protected readonly fillPercent = computed(() => (this.stats().total ? Math.min(100, (this.stats().average / this.starList().length) * 100) : 0));

  private pct(star: number): string {
    return String(Math.round(this.stats().percents[star - 1] ?? 0));
  }

  protected readonly summaryText = computed(() => {
    const s = this.stats();
    if (!s.total) return this.lbl('summaryEmptyLabel');
    const top = this.starList().length;
    return this.lbl('summaryLabel')
      .replace('{average}', this.avgNf().format(s.average))
      .replace('{max}', String(top))
      .replace('{count}', this.nf().format(s.total))
      .replace('{ratings}', s.total === 1 ? this.lbl('ratingLabel') : this.lbl('ratingsLabel'))
      .replace('{percent}', this.pct(top));
  });

  protected readonly bars = computed(() => {
    const s = this.stats();
    return [...this.starList()]
      .reverse()
      .map((i) => i + 1)
      .map((star) => {
        const count = s.counts[star - 1];
        const percent = s.percents[star - 1];
        const percentText = this.pct(star) + '%';
        const label = this.lbl('barLabel')
          .replace('{star}', String(star))
          .replace('{count}', this.nf().format(count))
          .replace('{ratings}', count === 1 ? this.lbl('ratingLabel') : this.lbl('ratingsLabel'))
          .replace('{percent}', this.pct(star));
        return { star, count, percent, percentText, label };
      });
  });

  protected toggle(star: number): void {
    if (!this.interactive()) return;
    this.filter.set(this.filter() === star ? null : star);
  }
}
