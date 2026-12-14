import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, contentChild, input, numberAttribute, TemplateRef, ViewEncapsulation } from '@angular/core';

/** A colour band of {@link TngProgressBar}: the colour applies while the percentage is at or below `upTo`. */
export interface TngProgressThreshold {
  /** Upper bound (inclusive) of the band, as a percentage of `max`. The last band also covers anything above it. */
  upTo: number;
  /** Any CSS colour, for example `var(--tng-success)` or `#d97706`. */
  color: string;
}

/** What the `#label` template of {@link TngProgressBar} receives. */
export interface TngProgressLabelContext {
  /** The clamped value (also the default `let-` variable). */
  $implicit: number;
  /** The clamped value. */
  value: number;
  /** The full-bar value. */
  max: number;
  /** The percentage drawn, 0 to 100. */
  percent: number;
}


/**
 * A horizontal progress bar, determinate (0 to max) or indeterminate. `thresholds` colour the fill by how full it is, `size="xs"` makes a hairline meter, and a
 * `#label` template (or the `valueText` input) replaces the percentage printed inside the fill.
 *
 * @example
 * ```html
 * <tng-progress-bar [value]="35" [showValue]="true" height="1.25rem" />
 * ```
 */
@Component({
  selector: 'tng-progress-bar',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './progress-bar.scss',
  host: {
    class: 'tng-progress-bar',
    role: 'progressbar',
    '[class.tng-progress-bar--indeterminate]': 'indeterminate()',
    '[class.tng-progress-bar--success]': 'severity() === "success"',
    '[class.tng-progress-bar--warning]': 'severity() === "warning"',
    '[class.tng-progress-bar--danger]': 'severity() === "danger"',
    '[attr.aria-valuemin]': '0',
    '[attr.aria-valuemax]': 'ceiling()',
    '[class.tng-progress-bar--xs]': 'size() === "xs"',
    '[class.tng-progress-bar--sm]': 'size() === "sm"',
    '[attr.aria-valuenow]': 'indeterminate() ? null : clamped()',
    '[attr.aria-valuetext]': 'indeterminate() ? null : (valueText() || null)',
    '[style.--tng-progress-color]': 'bandColor()',
    '[attr.aria-label]': 'ariaLabel() || null',
    '[style.--tng-progress-height]': 'height() !== "0.75rem" ? height() : null',
  },
  template: `
    <div class="tng-progress-bar__fill" [style.width.%]="indeterminate() ? null : percent()">
      @if (labelTpl(); as tpl) {
        @if (!indeterminate()) {
          <span class="tng-progress-bar__label"><ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="labelContext()" /></span>
        }
      } @else if (valueText() && !indeterminate()) {
        <span class="tng-progress-bar__label">{{ valueText() }}</span>
      } @else if (showValue() && !indeterminate()) {
        <span class="tng-progress-bar__label">{{ percent() }}%</span>
      }
    </div>
  `,
})
export class TngProgressBar {
  /** Current progress, from 0 to max. */
  readonly value = input(0, { transform: numberAttribute });
  /** Value that represents a full bar (default 100). */
  readonly max = input(100, { transform: numberAttribute });
  /** Shows an animated bar without a known value when true. */
  readonly indeterminate = input(false, { transform: booleanAttribute });
  /** Print the percentage inside the bar. */
  readonly showValue = input(false, { transform: booleanAttribute });
  /** Color tone of the bar: primary (default), success, warning or danger. */
  readonly severity = input<'primary' | 'success' | 'warning' | 'danger'>('primary');
  /** Any CSS length. A `size` of `xs` or `sm` sets a thinner default. */
  readonly height = input('0.75rem');
  /** Thickness preset: `md` (default), `sm` (0.5rem) or `xs` (0.25rem, a hairline meter without inner label). An explicit `height` wins. */
  readonly size = input<'xs' | 'sm' | 'md'>('md');
  /** Colour bands by percentage: the first band whose `upTo` is at or above the percentage colours the fill (wins over `severity`). Empty uses `severity`. */
  readonly thresholds = input<readonly TngProgressThreshold[]>([]);
  /** Text printed inside the fill and read as the value by screen readers, for example `4.1 of 10 GB`; empty prints the percentage when `showValue` is on. */
  readonly valueText = input('');
  /** Accessible name of the progress bar. */
  readonly ariaLabel = input<string>();

  /** Template printed inside the fill instead of the percentage; context: `$implicit`/`value`, `max`, `percent`. */
  readonly labelTpl = contentChild<TemplateRef<TngProgressLabelContext>>('label');

  /** `max` made safe: a NaN or infinite max falls back to 100, a negative one to 0. */
  protected readonly ceiling = computed(() => (Number.isFinite(this.max()) ? Math.max(this.max(), 0) : 100));
  protected readonly clamped = computed(() => (Number.isNaN(this.value()) ? 0 : Math.min(Math.max(this.value(), 0), this.ceiling())));
  protected readonly percent = computed(() => (this.ceiling() > 0 ? Math.round((this.clamped() / this.ceiling()) * 100) : 0));

  protected readonly labelContext = computed<TngProgressLabelContext>(() => ({ $implicit: this.clamped(), value: this.clamped(), max: this.ceiling(), percent: this.percent() }));

  /** Colour of the band the percentage falls into, or null to use the severity. */
  protected readonly bandColor = computed(() => {
    const t = [...(this.thresholds() ?? [])].sort((a, b) => a.upTo - b.upTo);
    if (!t.length) return null;
    const p = this.ceiling() > 0 ? (this.clamped() / this.ceiling()) * 100 : 0;
    return (t.find((b) => p <= b.upTo) ?? t[t.length - 1]).color;
  });
}
