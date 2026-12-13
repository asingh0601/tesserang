import { booleanAttribute, ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

/**
 * Three bouncing dots that show somebody is writing. The animation stops when the visitor prefers reduced motion;
 * a screen reader hears `label` instead of the dots.
 *
 * @example
 * ```html
 * <tng-typing-indicator label="Assistant is typing" />
 * ```
 */
@Component({
  selector: 'tng-typing-indicator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './typing-indicator.scss',
  host: { class: 'tng-typing', role: 'status', '[class.tng-typing--label]': 'showLabel()' },
  template: `
    <span class="tng-typing__dots" aria-hidden="true"><i></i><i></i><i></i></span>
    <span class="tng-typing__label">{{ label() }}</span>
  `,
})
export class TngTypingIndicator {
  /** Text read by screen readers (and shown when `showLabel` is on). */
  readonly label = input('Assistant is typing');
  /** Shows the label next to the dots instead of keeping it screen-reader only. */
  readonly showLabel = input(false, { transform: booleanAttribute });
}
