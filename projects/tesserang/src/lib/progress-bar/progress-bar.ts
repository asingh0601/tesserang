import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input, numberAttribute, ViewEncapsulation } from '@angular/core';

/**
 * A horizontal progress bar, determinate (0 to max) or indeterminate.
 *
 * @example
 * ```html
 * <tng-progress-bar [value]="35" [showValue]="true" height="1.25rem" />
 * ```
 */
@Component({
  selector: 'tng-progress-bar',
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
    '[attr.aria-valuenow]': 'indeterminate() ? null : clamped()',
    '[attr.aria-label]': 'ariaLabel() || null',
    '[style.--tng-progress-height]': 'height()',
  },
  template: `
    <div class="tng-progress-bar__fill" [style.width.%]="indeterminate() ? null : percent()">
      @if (showValue() && !indeterminate()) {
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
  /** Any CSS length. */
  readonly height = input('0.75rem');
  /** Accessible name of the progress bar. */
  readonly ariaLabel = input<string>();

  /** `max` made safe: a NaN or infinite max falls back to 100, a negative one to 0. */
  protected readonly ceiling = computed(() => (Number.isFinite(this.max()) ? Math.max(this.max(), 0) : 100));
  protected readonly clamped = computed(() => (Number.isNaN(this.value()) ? 0 : Math.min(Math.max(this.value(), 0), this.ceiling())));
  protected readonly percent = computed(() => (this.ceiling() > 0 ? Math.round((this.clamped() / this.ceiling()) * 100) : 0));
}
