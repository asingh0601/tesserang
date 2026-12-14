import { ChangeDetectionStrategy, Component, computed, input, numberAttribute, ViewEncapsulation } from '@angular/core';
import { TngTextPipe } from '../i18n/i18n';
import { TngIcon } from '../shell/icon';

export interface TngMeterItem {
  label: string;
  value: number;
  /** Any CSS colour. Defaults to a rotating set built from the theme tokens. */
  color?: string;
  /** A `tng-icon` name shown in the legend. */
  icon?: string;
}

const PALETTE = [
  'var(--tng-primary)',
  'var(--tng-success)',
  'var(--tng-warning)',
  'var(--tng-danger)',
  'color-mix(in srgb, var(--tng-primary) 55%, var(--tng-warning))',
  'color-mix(in srgb, var(--tng-text) 45%, var(--tng-surface))',
];

/**
 * A multi-value meter: one bar split into coloured segments, plus a legend.
 *
 * @example
 * ```html
 * <tng-meter-group [value]="usage" [showPercent]="true" />
 * ```
 */
@Component({
  selector: 'tng-meter-group',
  imports: [TngIcon, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-meter', '[class.tng-meter--xs]': 'size() === "xs"', '[class.tng-meter--sm]': 'size() === "sm"', '[class.tng-meter--vertical]': 'orientation() === "vertical"', '[class.tng-meter--legend-start]': 'legendPosition() === "start"' },
  template: `
    <div
      class="tng-meter__bar"
      role="meter"
      [attr.aria-label]="ariaLabel() | tngText: 'tng.meterGroup.ariaLabel' : 'Meter'"
      aria-valuemin="0"
      [attr.aria-valuemax]="max()"
      [attr.aria-valuenow]="total()"
      [attr.aria-valuetext]="summary()"
    >
      @for (s of segments(); track $index) {
        <span class="tng-meter__seg" [style.background]="s.color" [style.flex-basis.%]="s.percent" [title]="s.label + ': ' + s.value"></span>
      }
    </div>
    @if (showLegend()) {
      <ul class="tng-meter__legend">
        @for (s of segments(); track $index) {
          <li class="tng-meter__item">
            @if (s.icon) {
              <tng-icon class="tng-meter__icon" [name]="s.icon" [style.color]="s.color" />
            } @else {
              <span class="tng-meter__swatch" [style.background]="s.color"></span>
            }
            <span class="tng-meter__label">{{ s.label }}</span>
            <span class="tng-meter__value">{{ s.value }}@if (showPercent()) { ({{ s.percentLabel }}) }</span>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    .tng-meter { display: flex; flex-direction: column; gap: 0.75rem; color: var(--tng-text); font-family: var(--tng-font); font-size: 0.875rem; }
    .tng-meter--legend-start { flex-direction: column-reverse; }
    .tng-meter__bar { display: flex; height: 0.7rem; overflow: hidden; border-radius: 999px; background: var(--tng-surface-raised); border: 1px solid var(--tng-border); }
    .tng-meter__seg { flex: 0 0 0; min-width: 0; transition: flex-basis 300ms ease; }
    .tng-meter__seg + .tng-meter__seg { box-shadow: -2px 0 0 var(--tng-surface); }
    .tng-meter__legend { display: flex; flex-wrap: wrap; gap: 0.4rem 1.25rem; margin: 0; padding: 0; list-style: none; }
    .tng-meter__item { display: inline-flex; align-items: center; gap: 0.4rem; }
    .tng-meter__swatch { width: 0.7rem; height: 0.7rem; border-radius: 50%; flex: none; }
    .tng-meter__icon { width: 1rem; height: 1rem; }
    .tng-meter__value { color: var(--tng-text-muted); font-variant-numeric: tabular-nums; }
    .tng-meter--xs .tng-meter__bar { height: 0.25rem; border-width: 0; }
    .tng-meter--sm .tng-meter__bar { height: 0.45rem; }
    .tng-meter--xs.tng-meter--vertical .tng-meter__bar, .tng-meter--sm.tng-meter--vertical .tng-meter__bar { height: auto; }
    .tng-meter--xs.tng-meter--vertical .tng-meter__bar { width: 0.25rem; }
    .tng-meter--sm.tng-meter--vertical .tng-meter__bar { width: 0.45rem; }
    .tng-meter--vertical { flex-direction: row; align-items: stretch; min-height: 12rem; }
    .tng-meter--vertical.tng-meter--legend-start { flex-direction: row-reverse; }
    .tng-meter--vertical .tng-meter__bar { flex-direction: column-reverse; width: 0.7rem; height: auto; }
    .tng-meter--vertical .tng-meter__seg + .tng-meter__seg { box-shadow: 0 2px 0 var(--tng-surface); }
    .tng-meter--vertical .tng-meter__legend { flex-direction: column; align-self: center; }
    @media (prefers-reduced-motion: reduce) { .tng-meter__seg { transition: none; } }
  `,
})
export class TngMeterGroup {
  /** Meter segments, each with a label, value and optional color. */
  readonly value = input<TngMeterItem[]>([]);
  /** Value that represents a full bar; segment values are measured against it. */
  readonly max = input(100, { transform: numberAttribute });
  /** Direction of the bar: horizontal (default) or vertical. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** Shows the legend of segments when true (default). */
  readonly showLegend = input(true);
  /** Where the legend sits relative to the bar: start or end (default). */
  readonly legendPosition = input<'start' | 'end'>('end');
  /** Shows each segment's percentage in the legend when true. */
  readonly showPercent = input(false);
  /** Accessible name of the meter group. */
  readonly ariaLabel = input('Meter');
  /** Thickness of the bar: `md` (default), `sm` or `xs` for a thin hairline bar (combine with `[showLegend]="false"` for a bare share strip). */
  readonly size = input<'xs' | 'sm' | 'md'>('md');

  protected readonly total = computed(() => this.value().reduce((a, i) => a + Math.max(0, i.value), 0));
  protected readonly segments = computed(() => {
    const max = this.max() || 1;
    return this.value().map((i, n) => {
      const pct = Math.min(100, (Math.max(0, i.value) / max) * 100);
      return { ...i, color: i.color ?? PALETTE[n % PALETTE.length], percent: pct, percentLabel: `${Math.round(pct)}%` };
    });
  });
  protected readonly summary = computed(() => this.value().map((i) => `${i.label} ${i.value}`).join(', '));
}
