import { Component, computed, signal } from '@angular/core';
import { TngRatingSummary } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

interface Review {
  who: string;
  stars: number;
  text: string;
}

const REVIEWS: Review[] = [
  { who: 'Priya N.', stars: 5, text: 'Setup took ten minutes and the exports are spotless.' },
  { who: 'Tom H.', stars: 4, text: 'Great value. I would like a dark theme for the reports.' },
  { who: 'Lena K.', stars: 5, text: 'Support answered within the hour.' },
  { who: 'Marco D.', stars: 3, text: 'Does the job; the mobile layout could be tighter.' },
  { who: 'Aiko S.', stars: 5, text: 'We moved our whole team over in a week.' },
  { who: 'Sam O.', stars: 2, text: 'Syncing was slow for large projects.' },
  { who: 'Jonas B.', stars: 4, text: 'Reliable, and the API is pleasant to use.' },
  { who: 'Eve R.', stars: 1, text: 'Lost a draft once. Support fixed it, but still.' },
];

@Component({
  imports: [TngRatingSummary, DemoBlock],
  template: `
    <h1>Rating summary</h1>
    <p class="lead">
      The "4.4 out of 5" block of a review section: the average with partly filled stars, the number of ratings and a
      histogram of star bars. The bars are buttons that filter, and the whole summary reads as one sentence for screen readers.
    </p>

    <web-demo title="Full layout with filtering" [code]="fullCode" [ts]="fullTs">
      <tng-rating-summary [counts]="counts" [(filter)]="filter" />
      <p class="muted">Filter: <code>{{ filter() ?? 'all' }}</code> · {{ shown().length }} of {{ reviews.length }} reviews</p>
      <ul class="muted" style="padding-inline-start: 1.1rem">
        @for (r of shown(); track r.who) {
          <li><b>{{ r.stars }}★</b> {{ r.who }}: {{ r.text }}</li>
        }
      </ul>
    </web-demo>

    <web-demo title="Compact" [code]="compactCode">
      <tng-rating-summary [counts]="counts" layout="compact" />
    </web-demo>

    <web-demo title="From a list of ratings" [code]="listCode" [ts]="listTs">
      <tng-rating-summary [ratings]="ratings" [interactive]="false" />
      <p class="muted">Ratings outside 1 to 5, text and other bad values are ignored.</p>
    </web-demo>

    <web-demo title="Locale, zero ratings and bad counts" [code]="edgeCode" [ts]="edgeTs">
      <div style="display: flex; gap: 2rem; flex-wrap: wrap">
        <tng-rating-summary [counts]="big" locale="de" />
        <tng-rating-summary [counts]="empty" />
        <tng-rating-summary [counts]="bad" [interactive]="false" />
      </div>
    </web-demo>

    <h2>Accessibility</h2>
    <ul>
      <li>The headline is one image-like element named "4.4 out of 5 from 1,204 ratings; 58% five star". The wording is an input (<code>summaryLabel</code>), as are the bar names (<code>barLabel</code>) and the words for "rating" and "ratings".</li>
      <li>Each bar is a real <code>button</code> with <code>aria-pressed</code> and a full name ("5 stars: 704 ratings, 58%"); a bar with no ratings is disabled. Clicking the selected bar again clears the filter, which emits <code>null</code>.</li>
      <li>Numbers use <code>Intl.NumberFormat</code> with the <code>locale</code> input.</li>
    </ul>
  `,
})
export class RatingSummaryPage {
  protected readonly reviews = REVIEWS;
  protected readonly counts = { 1: 20, 2: 20, 3: 100, 4: 360, 5: 704 };
  protected readonly big = { 1: 1204, 2: 2310, 3: 8800, 4: 41250, 5: 98765 };
  protected readonly empty = {};
  protected readonly bad = { 1: -5, 2: 'many', 3: 4.8, 4: NaN, 5: 12 } as unknown as Record<number, number>;
  protected readonly ratings = [5, 5, 4, 4, 4, 3, 5, 2, 9, 0, 'x', 5, 1, 4] as unknown as number[];
  protected readonly filter = signal<number | null>(null);
  protected readonly shown = computed(() => (this.filter() === null ? REVIEWS : REVIEWS.filter((r) => r.stars === this.filter())));

  protected readonly fullCode = `<tng-rating-summary [counts]="counts" [(filter)]="filter" />`;
  protected readonly fullTs = `counts = { 1: 20, 2: 20, 3: 100, 4: 360, 5: 704 };
filter = signal<number | null>(null);          // the selected star, or null for all
shown = computed(() => this.filter() === null ? reviews : reviews.filter(r => r.stars === this.filter()));`;
  protected readonly compactCode = `<tng-rating-summary [counts]="counts" layout="compact" />`;
  protected readonly listCode = `<tng-rating-summary [ratings]="ratings" [interactive]="false" />`;
  protected readonly listTs = `ratings = [5, 5, 4, 4, 4, 3, 5, 2, 1, 4];`;
  protected readonly edgeCode = `<tng-rating-summary [counts]="big" locale="de" />
<tng-rating-summary [counts]="{}" />
<tng-rating-summary [counts]="bad" [interactive]="false" />`;
  protected readonly edgeTs = `big = { 1: 1204, 2: 2310, 3: 8800, 4: 41250, 5: 98765 };
bad = { 1: -5, 2: 'many', 3: 4.8, 4: NaN, 5: 12 };   // cleaned: negative, text and NaN count as 0, fractions are floored`;
}
