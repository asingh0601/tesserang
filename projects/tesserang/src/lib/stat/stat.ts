import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';
import { TngIcon } from '../shell/icon';
import { TngSparkline, TngSparklineType } from '../sparkline/sparkline';

/**
 * A key figure with a label and an optional change, e.g. "+12%". It can also show a trend chip and a sparkline.
 *
 * @example
 * ```html
 * <tng-stat label="Revenue" value="$48,200" change="+12.4% vs last month" trend="up" />
 * ```
 */
@Component({
  selector: 'tng-stat',
  imports: [TngIcon, TngSparkline],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-stat' },
  template: `
    <p class="tng-stat__label">{{ label() }}</p>
    <p class="tng-stat__line">
      <strong class="tng-stat__value">{{ value() }}</strong>
      @if (change()) {
        <span class="tng-stat__change" [class.is-up]="trend() === 'up'" [class.is-down]="trend() === 'down'">{{ change() }}</span>
      }
      @if (deltaText(); as d) {
        <span class="tng-stat__delta" [class.is-up]="deltaTrend() === 'up'" [class.is-down]="deltaTrend() === 'down'" [attr.aria-label]="deltaWord() + ' ' + d">
          @if (deltaTrend() !== 'flat') {
            <tng-icon [name]="deltaTrend() === 'up' ? 'arrow-up' : 'arrow-down'" />
          }
          {{ d }}
        </span>
      }
    </p>
    @if (sparkline()?.length) {
      <div class="tng-stat__spark">
        <tng-sparkline [data]="sparkline()" [type]="sparklineType()" [height]="sparklineHeight()" [label]="sparklineLabel()" />
      </div>
    }
    <ng-content select="[tngStatSparkline]" />
  `,
  styles: `
    .tng-stat {
      display: block;
      padding: 1rem 1.1rem;
      border: 1px solid var(--tng-border);
      border-radius: calc(var(--tng-radius) * 1.5);
      background: var(--tng-surface);
    }
    .tng-stat__label { margin: 0; color: var(--tng-text-muted); font-size: 0.8125rem; }
    .tng-stat__line { margin: 0.15rem 0 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem 0.5rem; }
    .tng-stat__value { font-size: 1.6rem; font-weight: 750; letter-spacing: -0.02em; }
    .tng-stat__change { color: var(--tng-text-muted); font-size: 0.78rem; font-weight: 700; }
    .tng-stat__change.is-up { color: var(--tng-success); }
    .tng-stat__change.is-down { color: var(--tng-warning); }
    .tng-stat__delta {
      display: inline-flex; align-items: center; gap: 0.15rem; padding: 0.05rem 0.45rem; border-radius: 999px;
      background: var(--tng-surface-raised); color: var(--tng-text-muted); font-size: 0.75rem; font-weight: 700;
    }
    .tng-stat__delta .tng-icon { width: 0.8rem; height: 0.8rem; }
    .tng-stat__delta.is-up { color: var(--tng-success); background: color-mix(in srgb, var(--tng-success) 14%, transparent); }
    .tng-stat__delta.is-down { color: var(--tng-warning); background: color-mix(in srgb, var(--tng-warning) 16%, transparent); }
    .tng-stat__spark { margin-top: 0.6rem; }
    :root[data-tng-mode='dark'] .tng-stat__delta.is-up { color: color-mix(in srgb, var(--tng-success) 70%, white); }
    :root[data-tng-mode='dark'] .tng-stat__delta.is-down { color: color-mix(in srgb, var(--tng-warning) 70%, white); }
    @media (prefers-color-scheme: dark) {
      :root[data-tng-mode='system'] .tng-stat__delta.is-up { color: color-mix(in srgb, var(--tng-success) 70%, white); }
      :root[data-tng-mode='system'] .tng-stat__delta.is-down { color: color-mix(in srgb, var(--tng-warning) 70%, white); }
    }
  `,
})
export class TngStat {
  /** Caption describing the metric. */
  readonly label = input.required<string>();
  /** The metric value to display. */
  readonly value = input.required<string | number>();
  /** Text showing the change since the last period, for example a percentage. */
  readonly change = input('');
  /** Direction of the change: up, down or flat (default). */
  readonly trend = input<'up' | 'down' | 'flat'>('flat');
  /** Data of an optional sparkline under the value; empty (default) shows none. */
  readonly sparkline = input<readonly (number | null | undefined)[]>([]);
  /** Chart style of the sparkline. */
  readonly sparklineType = input<TngSparklineType>('area');
  /** Height of the sparkline in pixels. */
  readonly sparklineHeight = input(36);
  /** Accessible name of the sparkline; empty (default) lets it describe its own data, for example "Trend of 5 values, from 3 to 9, up 200%". */
  readonly sparklineLabel = input('');
  /** Change in percent shown as a trend chip with an arrow, for example 12.4 or -3.1; null (default) shows no chip. */
  readonly delta = input<number | null>(null);
  /** Locale for the delta number, for example en-GB; defaults to the browser locale. */
  readonly locale = input<string | undefined>(undefined);
  /** Screen reader word before an upward delta. */
  readonly upLabel = input('Up');
  /** Screen reader word before a downward delta. */
  readonly downLabel = input('Down');
  /** Screen reader word before a delta of zero. */
  readonly unchangedLabel = input('Unchanged');

  protected readonly deltaTrend = computed<'up' | 'down' | 'flat'>(() => {
    const d = this.delta();
    return d === null || d === undefined || Number.isNaN(d) || d === 0 ? 'flat' : d > 0 ? 'up' : 'down';
  });
  protected readonly deltaWord = computed(() => (this.deltaTrend() === 'up' ? this.upLabel() : this.deltaTrend() === 'down' ? this.downLabel() : this.unchangedLabel()));
  protected readonly deltaText = computed(() => {
    const d = this.delta();
    if (d === null || d === undefined || Number.isNaN(d)) return '';
    return new Intl.NumberFormat(this.locale(), { style: 'percent', maximumFractionDigits: 1 }).format(Math.abs(d) / 100);
  });
}
