import { booleanAttribute, ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

/**
 * The page content area: padded, and capped to a readable width unless `fluid`.
 *
 * @example
 * ```html
 * <tng-body><router-outlet /></tng-body>
 * ```
 */
@Component({
  selector: 'tng-body',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-body', '[class.tng-body--fluid]': 'fluid()' },
  template: `<ng-content />`,
  styles: `
    .tng-body {
      display: block;
      box-sizing: border-box;
      max-width: 72rem;
      padding: 1.5rem 1.5rem 4rem;
    }
    .tng-body--fluid {
      max-width: none;
    }
    @media (max-width: 900px) {
      .tng-body {
        padding: 1rem 1rem 3rem;
      }
    }
  `,
})
export class TngBody {
  /** Removes the maximum content width so the body fills the page when true. */
  readonly fluid = input(false, { transform: booleanAttribute });
}
