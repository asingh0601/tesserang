import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';
import { tngUid } from 'tesserang';
import { TngHeadingLevel, TngSiteHeading } from './site-heading';

/** How the hero lays out its text and media. */
export type TngHeroLayout = 'centered' | 'split' | 'split-reverse';
/** Decorative background of the hero, drawn from the theme tokens. */
export type TngHeroPattern = 'none' | 'grid' | 'dots' | 'gradient';
/** Vertical size of the hero. */
export type TngHeroSize = 'sm' | 'md' | 'lg';

/**
 * Hero section of a landing page. All text comes from inputs; project buttons into `[tngActions]` and an image or
 * demo into `[tngMedia]`.
 *
 *     <tng-hero eyebrow="New" title="Build faster" subtitle="..." layout="split"><a tngActions href="/start">Start</a></tng-hero>
 *
 * @example
 * ```html
 * <tng-hero title="Northwind Publish" pattern="dots" [headingLevel]="2"> ... </tng-hero>
 * ```
 */
@Component({
  selector: 'tng-hero',
  imports: [TngSiteHeading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './hero.scss',
  host: { class: 'tng-hero' },
  template: `
    <section class="tng-hero__section" [class]="classes()" [attr.aria-labelledby]="title() ? uid + '-t' : null">
      <div class="tng-hero__inner">
        <div class="tng-hero__text">
          @if (eyebrow()) {
            <p class="tng-hero__eyebrow">{{ eyebrow() }}</p>
          }
          @if (title()) {
            <tng-site-heading [level]="headingLevel()" [text]="title()" [headingId]="uid + '-t'" headingClass="tng-hero__title" />
          }
          @if (subtitle()) {
            <p class="tng-hero__subtitle">{{ subtitle() }}</p>
          }
          <div class="tng-hero__actions"><ng-content select="[tngActions]" /></div>
        </div>
        <div class="tng-hero__media"><ng-content select="[tngMedia]" /></div>
      </div>
    </section>
  `,
})
export class TngHero {
  protected readonly uid = tngUid('tng-hero');

  /** Small line above the title. */
  readonly eyebrow = input('');
  /** The main heading text. */
  readonly title = input('');
  /** Supporting text under the title. */
  readonly subtitle = input('');
  /** Heading element used for the title: 1 for h1, 2 for h2. */
  readonly headingLevel = input<TngHeadingLevel>(1);
  /** Text and media arrangement. */
  readonly layout = input<TngHeroLayout>('centered');
  /** Decorative background pattern. */
  readonly pattern = input<TngHeroPattern>('none');
  /** Vertical padding size. */
  readonly size = input<TngHeroSize>('md');

  protected readonly classes = computed(
    () => `tng-hero__section--${this.layout()} tng-hero__section--${this.size()} tng-hero__section--pattern-${this.pattern()}`,
  );
}
