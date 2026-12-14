import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';
import { TngTextPipe, tngUid } from 'tesserang';
import { TngIcon } from 'tesserang';
import { TngHeadingLevel, tngNextHeadingLevel, TngSiteHeading } from './site-heading';

/** One entry of a {@link TngFeatureGrid}. */
export interface TngFeature {
  /** A built in icon name or an icon font class such as `bi bi-gear`. */
  icon?: string;
  /** Short title of the feature. */
  title: string;
  /** One or two sentences about the feature. */
  description: string;
  /** Optional link of the feature (an href). */
  link?: string;
  /** Text of the link. Falls back to the grid's `linkLabel`. */
  linkLabel?: string;
  /** Draws the feature emphasised. */
  highlighted?: boolean;
}

/** Look of the feature entries. */
export type TngFeatureGridVariant = 'cards' | 'plain' | 'icons-left';
/** A supported column count. */
export type TngFeatureColumns = 1 | 2 | 3 | 4;

/** The column counts at three widths. */
export interface TngFeatureColumnSet {
  /** Columns below 40rem. */
  mobile: number;
  /** Columns from 40rem to 64rem. */
  tablet: number;
  /** Columns from 64rem. */
  desktop: number;
}

/**
 * Works out the columns at each width. `columns` is the desktop count; the tablet count defaults to at most 2
 * and the mobile count to 1. Explicit values are clamped to 1 to 4 and never exceed the next wider count.
 */
export function tngFeatureGridColumns(columns: number, tablet?: number | null, mobile?: number | null): TngFeatureColumnSet {
  const clamp = (n: number) => Math.min(4, Math.max(1, Math.round(n) || 1));
  const desktop = clamp(columns);
  const t = Math.min(desktop, clamp(tablet ?? Math.min(2, desktop)));
  const m = Math.min(t, clamp(mobile ?? 1));
  return { mobile: m, tablet: t, desktop };
}

/**
 * Grid of product features. Everything comes from `features`; the optional `heading` and `description` inputs print an intro.
 *
 *     <tng-feature-grid heading="Why us" [features]="items" [columns]="3" variant="cards" />
 *
 * @example
 * ```html
 * <tng-feature-grid ariaLabel="Highlights" [features]="features" [columns]="4" variant="plain" />
 * ```
 */
@Component({
  selector: 'tng-feature-grid',
  imports: [TngIcon, TngSiteHeading, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './feature-grid.scss',
  host: { class: 'tng-feature-grid' },
  template: `
    <section class="tng-feature-grid__section" [attr.aria-labelledby]="heading() ? uid + '-h' : null" [attr.aria-label]="heading() ? null : ariaLabel() || null">
      @if (heading() || description()) {
        <header class="tng-feature-grid__intro">
          @if (heading()) {
            <tng-site-heading [level]="headingLevel()" [text]="heading()" [headingId]="uid + '-h'" headingClass="tng-feature-grid__heading" />
          }
          @if (description()) {
            <p class="tng-feature-grid__description">{{ description() }}</p>
          }
        </header>
      }
      <ul
        class="tng-feature-grid__list"
        [class]="'tng-feature-grid__list--' + variant()"
        [style.--tng-fg-cols-m]="cols().mobile"
        [style.--tng-fg-cols-t]="cols().tablet"
        [style.--tng-fg-cols-d]="cols().desktop"
      >
        @for (f of features(); track $index) {
          <li class="tng-feature-grid__item" [class.tng-feature-grid__item--highlighted]="f.highlighted">
            @if (f.icon) {
              <span class="tng-feature-grid__icon"><tng-icon [name]="f.icon" /></span>
            }
            <div class="tng-feature-grid__body">
              <tng-site-heading [level]="itemLevel()" [text]="f.title" headingClass="tng-feature-grid__title" />
              <p class="tng-feature-grid__text">{{ f.description }}</p>
              @if (f.link) {
                <a class="tng-feature-grid__link" [href]="f.link">
                  {{ f.linkLabel || (linkLabel() | tngText: 'tng.featureGrid.linkLabel' : 'Learn more') }}<span class="tng-feature-grid__arrow" aria-hidden="true">&nbsp;&rarr;</span>
                </a>
              }
            </div>
          </li>
        }
      </ul>
    </section>
  `,
})
export class TngFeatureGrid {
  protected readonly uid = tngUid('tng-fg');

  /** The features to show. */
  readonly features = input<readonly TngFeature[]>([]);
  /** Columns at desktop width (1 to 4). */
  readonly columns = input<TngFeatureColumns>(3);
  /** Columns at tablet width. Defaults to 2 (or fewer when `columns` is smaller). */
  readonly columnsTablet = input<TngFeatureColumns | null>(null);
  /** Columns at phone width. Defaults to 1. */
  readonly columnsMobile = input<TngFeatureColumns | null>(null);
  /** Look of the entries. */
  readonly variant = input<TngFeatureGridVariant>('cards');
  /** Optional heading above the grid. */
  readonly heading = input('');
  /** Optional text under the heading. */
  readonly description = input('');
  /** Heading level of `heading`; the feature titles use the next level. */
  readonly headingLevel = input<TngHeadingLevel>(2);
  /** Link text for features that have a `link` but no `linkLabel`. */
  readonly linkLabel = input('Learn more');
  /** Accessible name of the section when there is no heading. */
  readonly ariaLabel = input('');

  protected readonly cols = computed(() => tngFeatureGridColumns(this.columns(), this.columnsTablet(), this.columnsMobile()));
  protected readonly itemLevel = computed(() => tngNextHeadingLevel(this.headingLevel()));
}
