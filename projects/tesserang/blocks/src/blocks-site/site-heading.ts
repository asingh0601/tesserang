import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

/** A heading level a page block may use. */
export type TngHeadingLevel = 1 | 2 | 3 | 4;

/**
 * Internal helper of the page blocks: draws `text` as an h1 to h4 chosen by `level`. Not part of the public API.
 *
 * @example
 * ```html
 * <tng-site-heading />
 * ```
 */
@Component({
  selector: 'tng-site-heading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    @switch (level()) {
      @case (1) {
        <h1 [attr.id]="headingId() || null" [class]="headingClass()">{{ text() }}</h1>
      }
      @case (2) {
        <h2 [attr.id]="headingId() || null" [class]="headingClass()">{{ text() }}</h2>
      }
      @case (3) {
        <h3 [attr.id]="headingId() || null" [class]="headingClass()">{{ text() }}</h3>
      }
      @default {
        <h4 [attr.id]="headingId() || null" [class]="headingClass()">{{ text() }}</h4>
      }
    }
  `,
})
export class TngSiteHeading {
  /** Heading level, 1 to 4. */
  readonly level = input<TngHeadingLevel>(2);
  /** The heading text. */
  readonly text = input('');
  /** The id of the heading element. */
  readonly headingId = input('');
  /** The CSS class of the heading element. */
  readonly headingClass = input('');
}

/** Shifts a heading level one step down, never below 4. */
export function tngNextHeadingLevel(level: number): TngHeadingLevel {
  return Math.min(4, Math.max(1, level + 1)) as TngHeadingLevel;
}
