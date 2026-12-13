import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';

/**
 * A grey placeholder block that pulses while content loads.
 *
 * @example
 * ```html
 * <tng-skeleton shape="circle" size="3rem" />
 * ```
 */
@Component({
  selector: 'tng-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './skeleton.scss',
  host: {
    class: 'tng-skeleton',
    '[class.tng-skeleton--circle]': 'shape() === "circle"',
    '[class.tng-skeleton--none]': 'animation() === "none"',
    '[style.width]': 'cssWidth()',
    '[style.height]': 'cssHeight()',
    '[style.border-radius]': 'borderRadius() || null',
    'aria-hidden': 'true',
  },
  template: '',
})
export class TngSkeleton {
  /** Shape of the placeholder: rectangle (default) or circle. */
  readonly shape = input<'rectangle' | 'circle'>('rectangle');
  /** Loading animation: pulse (default) or none. */
  readonly animation = input<'pulse' | 'none'>('pulse');
  /** Any CSS length. */
  readonly width = input('100%');
  /** Any CSS length for the height. */
  readonly height = input('1rem');
  /** For a circle: diameter, overrides width and height. */
  readonly size = input<string>();
  /** CSS border radius; overrides the shape default. */
  readonly borderRadius = input<string>();

  protected readonly cssWidth = computed(() => this.size() || this.width());
  protected readonly cssHeight = computed(() => this.size() || this.height());
}
