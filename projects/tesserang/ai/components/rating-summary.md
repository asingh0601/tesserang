# Rating summary

> Average, count and a histogram of star ratings.

- Docs page: https://tesserang.dev/rating-summary
- Category: Display
- Selectors: `tng-rating-summary`
- Classes: `TngRatingSummary`
- Import from: `tesserang`

## Overview

The "4.4 out of 5" block of a review section: the average with partly filled stars, the number of ratings and a histogram of star bars. The bars are buttons that filter, and the whole summary reads as one sentence for screen readers.

## When to use

Use rating summary when you need this: average, count and a histogram of star ratings.

## When not to use

If this is not quite what you need, look at: [Slider, rating, knob, toggle](https://tesserang.dev/components/slider.md) (range sliders, star ratings, a circular knob and pressable toggle buttons); [Comment thread](https://tesserang.dev/components/comment-thread.md) (nested comments with replies, edit and delete); [Countdown](https://tesserang.dev/components/countdown.md) (count down to a date, or time a task, with callbacks).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngRatingSummary } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-rating-summary [counts]="counts" layout="compact" />
```

```ts
import { Component } from '@angular/core';
import { TngRatingSummary } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngRatingSummary],
  template: `
    <tng-rating-summary [counts]="counts" layout="compact" />
  `,
})
export class Example {
  protected readonly counts = []; // your data
}
```

## More examples

### Full layout with filtering

```html
<tng-rating-summary [counts]="counts" [(filter)]="filter" />
```

```ts
counts = { 1: 20, 2: 20, 3: 100, 4: 360, 5: 704 };
filter = signal<number | null>(null);          // the selected star, or null for all
shown = computed(() => this.filter() === null ? reviews : reviews.filter(r => r.stars === this.filter()));
```

### From a list of ratings

```html
<tng-rating-summary [ratings]="ratings" [interactive]="false" />
```

```ts
ratings = [5, 5, 4, 4, 4, 3, 5, 2, 1, 4];
```

### Locale, zero ratings and bad counts

```html
<tng-rating-summary [counts]="big" locale="de" />
<tng-rating-summary [counts]="{}" />
<tng-rating-summary [counts]="bad" [interactive]="false" />
```

```ts
big = { 1: 1204, 2: 2310, 3: 8800, 4: 41250, 5: 98765 };
bad = { 1: -5, 2: 'many', 3: 4.8, 4: NaN, 5: 12 };   // cleaned: negative, text and NaN count as 0, fractions are floored
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngRatingSummary (`tng-rating-summary`)

Import: `import { TngRatingSummary } from 'tesserang';`

A review summary: the average as a big number with partial stars, the number of ratings and a histogram of star bars. Give the data as `counts` (`{1: n ... 5: n}`) or as a `ratings` list. The bars are buttons that set the `filter` model (two-way: `[(filter)]`), which emits `filterChange` with the star or null.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `counts` | `Record<string \| number, number>` | `null` | Number of ratings per star, `{1: 12, 2: 3 ... 5: 80}`. Takes precedence over `ratings`. |
| `ratings` | `readonly number[]` | `null` | The individual ratings (1 to `max`), counted for you when `counts` is not set. |
| `max` | `number` | `5` | The highest rating (number of stars). |
| `layout` | `'full' \| 'compact'` | `'full'` | Full shows the histogram; compact shows only the average, stars and count. |
| `locale` | `string` | `undefined` | Locale for number formatting, such as `de`. |
| `interactive` | `boolean` | `true` | Lets the bars be clicked to filter. |
| `ratingLabel` | `string` | `'rating'` | Word for one rating in the count text. |
| `ratingsLabel` | `string` | `'ratings'` | Word for several ratings in the count text. |
| `emptyText` | `string` | `'No ratings yet'` | Shown instead of the count when there are no ratings. |
| `histogramLabel` | `string` | `'Ratings by star'` | Accessible name of the histogram list. |
| `summaryLabel` | `string` | `'{average} out of {max} from {count} {ratings}; {percent}% five star'` | Spoken summary; tokens `{average} {max} {count} {ratings} {percent}` (percent of top-star ratings). |
| `summaryEmptyLabel` | `string` | `'No ratings yet'` | Spoken summary when there are no ratings. |
| `barLabel` | `string` | `'{star} stars: {count} {ratings}, {percent}%'` | Spoken name of one bar; tokens `{star} {count} {ratings} {percent}`. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(filter)]` | `number` | `null` | The selected star (or null for all): two-way with `[(filter)]`; `filterChange` emits it. |

## Accessibility and keyboard

- The headline is one image-like element named "4.4 out of 5 from 1,204 ratings; 58% five star". The wording is an input (`summaryLabel`), as are the bar names (`barLabel`) and the words for "rating" and "ratings".
- Each bar is a real `button` with `aria-pressed` and a full name ("5 stars: 704 ratings, 58%"); a bar with no ratings is disabled. Clicking the selected bar again clears the filter, which emits `null`.
- Numbers use `Intl.NumberFormat` with the `locale` input.

## Related

- [Slider, rating, knob, toggle](https://tesserang.dev/components/slider.md): Range sliders, star ratings, a circular knob and pressable toggle buttons.
- [Comment thread](https://tesserang.dev/components/comment-thread.md): Nested comments with replies, edit and delete.
- [Countdown](https://tesserang.dev/components/countdown.md): Count down to a date, or time a task, with callbacks.

---

Source of truth: https://tesserang.dev/rating-summary (this file is generated by `tools/gen-llm.mjs`).
