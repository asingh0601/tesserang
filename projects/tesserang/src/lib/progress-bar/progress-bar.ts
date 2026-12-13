import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input, numberAttribute, ViewEncapsulation } from '@angular/core';

/** A horizontal progress bar, determinate (0 to max) or indeterminate. */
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
    '[attr.aria-valuemax]': 'max()',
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
  readonly value = input(0, { transform: numberAttribute });
  readonly max = input(100, { transform: numberAttribute });
  readonly indeterminate = input(false, { transform: booleanAttribute });
  /** Print the percentage inside the bar. */
  readonly showValue = input(false, { transform: booleanAttribute });
  readonly severity = input<'primary' | 'success' | 'warning' | 'danger'>('primary');
  /** Any CSS length. */
  readonly height = input('0.75rem');
  readonly ariaLabel = input<string>();

  protected readonly clamped = computed(() => Math.min(Math.max(this.value(), 0), this.max()));
  protected readonly percent = computed(() => (this.max() > 0 ? Math.round((this.clamped() / this.max()) * 100) : 0));
}
