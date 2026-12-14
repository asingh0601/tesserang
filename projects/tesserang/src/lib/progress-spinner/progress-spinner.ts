import { ChangeDetectionStrategy, Component, computed, inject, input, numberAttribute, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';

/**
 * A circular progress indicator: indeterminate (spinning) or determinate (`value` 0 to 100).
 *
 * @example
 * ```html
 * <tng-progress-spinner [value]="68" size="4rem" />
 * ```
 */
@Component({
  selector: 'tng-progress-spinner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-spinner',
    role: 'progressbar',
    '[class.tng-spinner--indeterminate]': 'indeterminate()',
    '[style.width]': 'size()',
    '[style.height]': 'size()',
    '[attr.aria-label]': 'labelText()',
    'aria-valuemin': '0',
    'aria-valuemax': '100',
    '[attr.aria-valuenow]': 'indeterminate() ? null : clamped()',
  },
  template: `
    <svg viewBox="0 0 100 100" focusable="false" aria-hidden="true">
      <circle class="tng-spinner__track" cx="50" cy="50" r="45" fill="none" [attr.stroke-width]="strokeWidth()" />
      <circle
        class="tng-spinner__bar"
        cx="50"
        cy="50"
        r="45"
        fill="none"
        stroke-linecap="round"
        [attr.stroke-width]="strokeWidth()"
        [attr.stroke-dasharray]="dash()"
        [attr.stroke-dashoffset]="indeterminate() ? null : offset()"
      />
    </svg>
  `,
  styles: `
    .tng-spinner { display: inline-block; width: 2.5rem; height: 2.5rem; color: var(--tng-primary); vertical-align: middle; }
    .tng-spinner svg { display: block; width: 100%; height: 100%; }
    .tng-spinner__track { stroke: var(--tng-border); }
    .tng-spinner__bar { stroke: currentColor; transform: rotate(-90deg); transform-origin: 50% 50%; transition: stroke-dashoffset 300ms ease; }
    .tng-spinner--indeterminate svg { animation: tng-spinner-rotate 1.6s linear infinite; }
    .tng-spinner--indeterminate .tng-spinner__bar { animation: tng-spinner-dash 1.4s ease-in-out infinite; transition: none; }
    @keyframes tng-spinner-rotate { to { transform: rotate(360deg); } }
    @keyframes tng-spinner-dash {
      0% { stroke-dasharray: 2 282.7; stroke-dashoffset: 0; }
      50% { stroke-dasharray: 190 282.7; stroke-dashoffset: -70; }
      100% { stroke-dasharray: 190 282.7; stroke-dashoffset: -282.7; }
    }
    @media (prefers-reduced-motion: reduce) {
      .tng-spinner--indeterminate svg { animation-duration: 4s; }
      .tng-spinner--indeterminate .tng-spinner__bar { animation: none; stroke-dasharray: 190 282.7; }
      .tng-spinner__bar { transition: none; }
    }
  `,
})
export class TngProgressSpinner {
  /** Determinate value 0 to 100. Leave `null` for an indeterminate spinner. */
  readonly value = input<number | null, unknown>(null, { transform: (v) => (v === null || v === undefined || v === '' || Number.isNaN(numberAttribute(v)) ? null : numberAttribute(v)) });
  /** Stroke width in a 100 unit box. */
  readonly strokeWidth = input(8, { transform: numberAttribute });
  /** Any CSS length. */
  readonly size = input('2.5rem');
  /** Accessible label announced to screen readers (default Loading). */
  readonly label = input('Loading');

  private readonly i18n = inject(TngI18n);
  protected readonly labelText = computed(() => tngText(this.i18n, 'tng.progressSpinner.label', this.label(), 'Loading'));

  protected readonly indeterminate = computed(() => this.value() === null);
  protected readonly clamped = computed(() => Math.min(100, Math.max(0, this.value() ?? 0)));
  private static readonly C = 2 * Math.PI * 45;
  protected readonly dash = computed(() => (this.indeterminate() ? null : `${TngProgressSpinner.C} ${TngProgressSpinner.C}`));
  protected readonly offset = computed(() => TngProgressSpinner.C * (1 - this.clamped() / 100));
}
