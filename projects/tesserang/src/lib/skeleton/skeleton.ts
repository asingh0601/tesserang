import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';

/** A grey placeholder block that pulses while content loads. */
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
  readonly shape = input<'rectangle' | 'circle'>('rectangle');
  readonly animation = input<'pulse' | 'none'>('pulse');
  /** Any CSS length. */
  readonly width = input('100%');
  readonly height = input('1rem');
  /** For a circle: diameter, overrides width and height. */
  readonly size = input<string>();
  readonly borderRadius = input<string>();

  protected readonly cssWidth = computed(() => this.size() || this.width());
  protected readonly cssHeight = computed(() => this.size() || this.height());
}
