import { booleanAttribute, ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { TngTextPipe } from '../i18n/i18n';

/**
 * Blocks a region while something loads: the content becomes inert (no pointer, no keyboard, hidden from
 * assistive tech) under a translucent cover with a spinner and an optional message. With `fullScreen` the
 * cover is fixed over the whole viewport instead (the page itself is not made inert).
 *
 *     <tng-block-ui [blocked]="loading" message="Saving..."> ...form... </tng-block-ui>
 *
 * @example
 * ```html
 * <tng-block-ui [blocked]="saving()" message="Saving...">
 *   ...form...
 * </tng-block-ui>
 * ```
 */
@Component({
  selector: 'tng-block-ui',
  imports: [TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './block-ui.scss',
  host: {
    class: 'tng-block-ui',
    '[class.tng-block-ui--blocked]': 'blocked()',
    '[attr.aria-busy]': 'blocked() || null',
  },
  template: `
    <div class="tng-block-ui__content" [attr.inert]="blocked() && !fullScreen() ? '' : null"><ng-content /></div>
    @if (blocked()) {
      <div class="tng-block-ui__cover" [class.tng-block-ui__cover--full]="fullScreen()" role="status">
        @if (spinner()) {
          <span class="tng-block-ui__spinner" aria-hidden="true"></span>
        }
        @if (message()) {
          <span class="tng-block-ui__message">{{ message() }}</span>
        } @else {
          <span class="tng-block-ui__sr">{{ label() | tngText: 'tng.blockUi.label' : 'Loading' }}</span>
        }
      </div>
    }
  `,
})
export class TngBlockUi {
  /** Covers the content with a blocking overlay while true. */
  readonly blocked = input(false, { transform: booleanAttribute });
  /** Text under the spinner. */
  readonly message = input('');
  /** Announced to screen readers when there is no visible message. */
  readonly label = input('Loading');
  /** Shows a spinner on the overlay. */
  readonly spinner = input(true, { transform: booleanAttribute });
  /** Blocks the whole page instead of the host element. */
  readonly fullScreen = input(false, { transform: booleanAttribute });
}
