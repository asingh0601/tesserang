# Page blocks

> Hero, feature grid, FAQ, testimonials, footer and a docs layout.

- Docs page: https://tesserang.dev/site-blocks
- Category: Layout
- Selectors: `tng-hero`, `tng-feature-grid`, `tng-faq`, `tng-testimonials`, `tng-site-footer`, `tng-docs-layout`
- Classes: `TngHero`, `TngFeatureGrid`, `TngFaq`, `TngTestimonials`, `TngSiteFooter`, `TngDocsLayout`
- Import from: `tesserang/blocks`

## Overview

Six blocks for marketing and documentation sites: hero, feature grid, FAQ, testimonials, footer and a three pane docs layout. All text comes from inputs and projected slots, so nothing is hard coded and every label can be translated.

## When to use

Use page blocks when you need this: hero, feature grid, FAQ, testimonials, footer and a docs layout.

## When not to use

If this is not quite what you need, look at: [Print report](https://tesserang.dev/components/print-report.md) (a paged layout with headers, footers and page breaks for printing); [Dashboard grid](https://tesserang.dev/components/dashboard-grid.md) (a grid of widgets you drag and resize, with layout save and restore); [Masonry](https://tesserang.dev/components/masonry.md) (a column layout that packs items of different heights).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngHero, TngFeatureGrid, TngFaq, TngTestimonials, TngSiteFooter, TngDocsLayout } from 'tesserang/blocks';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-hero title="Northwind Publish" pattern="dots" [headingLevel]="2"> ... </tng-hero>
```

```ts
import { Component } from '@angular/core';
import { TngHero } from 'tesserang/blocks';

@Component({
  selector: 'app-example',
  imports: [TngHero],
  template: `
    <tng-hero title="Northwind Publish" pattern="dots" [headingLevel]="2"> ... </tng-hero>
  `,
})
export class Example {}
```

## More examples

### Centered with grid pattern

```html
<tng-hero eyebrow="Version 2 is out" title="Ship pages that feel finished"
  subtitle="Composable blocks that follow your theme tokens." pattern="grid">
  <a tngActions tng-button href="/start">Get started</a>
  <a tngActions tng-button variant="outline" href="/docs">Read the docs</a>
</tng-hero>
```

### Split with media, as h2

```html
<tng-hero title="See every number at a glance" subtitle="..." layout="split" pattern="gradient" [headingLevel]="2">
  <button tngActions tng-button>Start free</button>
  <img tngMedia src="/shot.png" alt="Dashboard" />
</tng-hero>
```

### Cards in three columns, one highlighted

```html
<tng-feature-grid heading="Everything you need" description="Pick the pieces, skip the rest."
  [features]="features" [columns]="3" />
```

### Plain, four columns

```html
<tng-feature-grid ariaLabel="Highlights" [features]="features" [columns]="4" variant="plain" />
```

### Icons on the left, two columns

```html
<tng-feature-grid [features]="features" [columns]="2" variant="icons-left"
  [columnsTablet]="2" [columnsMobile]="1" />
```

### Searchable accordion

```html
<tng-faq heading="Frequently asked questions" [items]="faqs" />
```

```ts
faqs: TngFaqItem[] = [
  { question: 'How do I change my plan?', answer: 'Open Billing ...', id: 'change-plan' },
  { question: 'Can I invite my team?', answer: 'Yes.\n\nSecond paragraph.' },
];

// structured data: render it with your own title/meta service
const jsonLd = JSON.stringify(tngFaqJsonLd(faqs));
```

### Several open at once, no search

```html
<tng-faq ariaLabel="Billing questions" [items]="faqs" [allowMultiple]="true" [searchable]="false" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngHero (`tng-hero`)

Import: `import { TngHero } from 'tesserang/blocks';`

Hero section of a landing page. All text comes from inputs; project buttons into `[tngActions]` and an image or demo into `[tngMedia]`. <tng-hero eyebrow="New" title="Build faster" subtitle="..." layout="split"><a tngActions href="/start">Start</a></tng-hero>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `eyebrow` | `string` | `''` | Small line above the title. |
| `title` | `string` | `''` | The main heading text. |
| `subtitle` | `string` | `''` | Supporting text under the title. |
| `headingLevel` | `TngHeadingLevel` | `1` | Heading element used for the title: 1 for h1, 2 for h2. |
| `layout` | `TngHeroLayout` | `'centered'` | Text and media arrangement. |
| `pattern` | `TngHeroPattern` | `'none'` | Decorative background pattern. |
| `size` | `TngHeroSize` | `'md'` | Vertical padding size. |

### TngFeatureGrid (`tng-feature-grid`)

Import: `import { TngFeatureGrid } from 'tesserang/blocks';`

Grid of product features. Everything comes from `features`; the optional `heading` and `description` inputs print an intro. <tng-feature-grid heading="Why us" [features]="items" [columns]="3" variant="cards" />

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `features` | `readonly TngFeature[]` | `[]` | The features to show. |
| `columns` | `TngFeatureColumns` | `3` | Columns at desktop width (1 to 4). |
| `columnsTablet` | `TngFeatureColumns` | `null` | Columns at tablet width. Defaults to 2 (or fewer when `columns` is smaller). |
| `columnsMobile` | `TngFeatureColumns` | `null` | Columns at phone width. Defaults to 1. |
| `variant` | `TngFeatureGridVariant` | `'cards'` | Look of the entries. |
| `heading` | `string` | `''` | Optional heading above the grid. |
| `description` | `string` | `''` | Optional text under the heading. |
| `headingLevel` | `TngHeadingLevel` | `2` | Heading level of `heading`; the feature titles use the next level. |
| `linkLabel` | `string` | `'Learn more'` | Link text for features that have a `link` but no `linkLabel`. |
| `ariaLabel` | `string` | `''` | Accessible name of the section when there is no heading. |

### TngFaq (`tng-faq`)

Import: `import { TngFaq } from 'tesserang/blocks';`

Searchable FAQ built on the accordion. Matches are highlighted, the open question follows the URL hash and `tngFaqJsonLd(items)` gives structured data for search engines. <tng-faq heading="Questions" [items]="faqs" />

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly TngFaqItem[]` | `[]` | The questions and answers. |
| `heading` | `string` | `''` | Optional heading above the list. |
| `headingLevel` | `TngHeadingLevel` | `2` | Heading level of `heading`. |
| `ariaLabel` | `string` | `''` | Accessible name of the section when there is no heading. |
| `searchable` | `boolean` | `true` | Show the search box. |
| `allowMultiple` | `boolean` | `false` | Allow several answers open at once. |
| `syncHash` | `boolean` | `true` | Keep the URL hash in step with the open question and open the question named by the hash. |
| `searchLabel` | `string` | `'Search questions'` | Accessible name of the search box. |
| `searchPlaceholder` | `string` | `'Search questions'` | Placeholder of the search box. |
| `noResultsText` | `string` | `'No questions match your search.'` | Message shown when no question matches. |
| `resultsText` | `string` | `'Questions found: {count}'` | Live region text for the number of matches; `{count}` is replaced. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(opened)` | `string` | Emits the id of a question when it is opened. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#answer` | `ng-template` | Template for all answers, with the item as implicit context. Used when an item's answer is not a template. |

### TngTestimonials (`tng-testimonials`)

Import: `import { TngTestimonials } from 'tesserang/blocks';`

Customer quotes as a grid, a carousel or one featured quote. <tng-testimonials heading="Loved by teams" [items]="quotes" layout="carousel" [autoplayInterval]="6000" />

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly TngTestimonial[]` | `[]` | The quotes to show. |
| `layout` | `TngTestimonialsLayout` | `'grid'` | Arrangement of the quotes. |
| `heading` | `string` | `''` | Optional heading above the quotes. |
| `headingLevel` | `TngHeadingLevel` | `2` | Heading level of `heading`. |
| `ariaLabel` | `string` | `''` | Accessible name of the section when there is no heading. |
| `autoplayInterval` | `number` | `0` | Milliseconds between automatic slides in the carousel layout; 0 switches autoplay off. |
| `carouselLabel` | `string` | `'Testimonials'` | Accessible name of the carousel region. |
| `previousLabel` | `string` | `'Previous testimonial'` | Label of the previous button. |
| `nextLabel` | `string` | `'Next testimonial'` | Label of the next button. |
| `pauseLabel` | `string` | `'Pause automatic slide show'` | Label of the pause button. |
| `playLabel` | `string` | `'Start automatic slide show'` | Label of the play button. |
| `dotLabel` | `string` | `'Go to testimonial {n}'` | Label of a slide dot; `{n}` is replaced by its number. |
| `slideLabel` | `string` | `'{n} of {count}'` | Label of a slide; `{n}` and `{count}` are replaced. |
| `ratingLabel` | `string` | `'Rated {rating} out of {max}'` | Text of the star rating; `{rating}` and `{max}` are replaced. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(index)]` | `number` | `0` | Index of the shown slide (carousel) or quote (featured). |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `go` | `(step: number): void` | Moves the shown slide by `step`, wrapping at the ends. |

### TngSiteFooter (`tng-site-footer`)

Import: `import { TngSiteFooter } from 'tesserang/blocks';`

Site footer: brand slot, link columns, social links, newsletter slot, legal row and copyright. Below `collapseBelow` pixels the columns become an accordion. <tng-site-footer [columns]="cols" [social]="links" copyright="2026 Acme Inc."><span tngBrand>Acme</span></tng-site-footer>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` | `readonly TngFooterColumn[]` | `[]` | Link columns. |
| `social` | `readonly TngSocialLink[]` | `[]` | Social network links; they are shown as icons with accessible labels. |
| `copyright` | `string` | `''` | The copyright line, for example "2026 Acme Inc. All rights reserved." |
| `ariaLabel` | `string` | `''` | Accessible name of the footer landmark. |
| `socialLabel` | `string` | `'Social media'` | Accessible name of the social links list. |
| `collapseBelow` | `number` | `640` | Width in pixels below which the columns collapse into accordions. |

### TngDocsLayout (`tng-docs-layout`)

Import: `import { TngDocsLayout } from 'tesserang/blocks';`

Three pane documentation shell: navigation on the left (the library's sidebar), the page in the middle and an "On this page" outline with scroll spy on the right. Below 80rem the outline and below 64rem the navigation move into drawers. Project the page into the default slot. Use it inside an app that has no other `main` element, or set `landmark="article"`. <tng-docs-layout [nav]="nav" [prev]="prev" [next]="next"><nav tngBreadcrumb>...</nav><h1>Title</h1>...</tng-docs-layout>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `nav` | `TngNavItem[]` | `[]` | Entries of the left navigation (the library's sidebar). Leave empty and use `[tngNav]` for your own. |
| `navLabel` | `string` | `'Documentation'` | Accessible name of the navigation. |
| `outlineSelector` | `string` | `'h2, h3'` | CSS selector of the headings that make up the outline. |
| `outlineTitle` | `string` | `'On this page'` | Title of the outline, also the label of its drawer button. |
| `scrollOffset` | `number` | `80` | Pixels kept free above a heading after scrolling to it, for a sticky header. |
| `prev` | `TngDocsLink` | `null` | The previous page. |
| `next` | `TngDocsLink` | `null` | The next page. |
| `prevLabel` | `string` | `'Previous'` | Small text above the previous page title. |
| `nextLabel` | `string` | `'Next'` | Small text above the next page title. |
| `pagerLabel` | `string` | `'Pagination'` | Accessible name of the previous and next links. |
| `skipLabel` | `string` | `'Skip to content'` | Text of the skip link. |
| `menuLabel` | `string` | `'Menu'` | Label of the navigation drawer button. |
| `closeLabel` | `string` | `'Close'` | Label of the drawer close buttons. |
| `landmark` | `'main' \| 'article'` | `'main'` | Element that wraps the page: `main` or, when the app already has a main, `article`. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `refresh` | `(): void` | Rebuilds the outline from the current page and restarts the scroll spy. |
| `closeDrawer` | `(): void` | Closes an open drawer and returns focus to the button that opened it. |

## Accessibility and keyboard

- Each block is wrapped in a `section` named by its heading (or by `ariaLabel`), the footer is a `footer` landmark and its link columns are `nav` elements with names.
- Hero titles use `headingLevel` so the page keeps one h1; feature titles sit one level below their section heading.
- FAQ: the accordion buttons use `aria-expanded` and `aria-controls`, the match count is announced through a polite live region and Escape clears the search. Answers are rendered as text or templates, never as HTML strings.
- Carousel: `aria-roledescription="carousel"` and `"slide"`, hidden slides are removed from the tab order and the accessibility tree, arrow keys move between slides, dots and arrows are real buttons. Autoplay stops on hover and focus, has a visible pause button, and never runs with reduced motion. The live region is off while the carousel advances by itself.
- Footer: social links are named by their label, the icon is decorative.
- Docs layout: a skip link is the first tab stop, the outline marks the current heading with `aria-current="location"`, drawers are dialogs with a focus trap, Escape closes them and focus returns to the button that opened them. Use `landmark="article"` when the app already has a `main`.

## Related

- [Print report](https://tesserang.dev/components/print-report.md): A paged layout with headers, footers and page breaks for printing.
- [Dashboard grid](https://tesserang.dev/components/dashboard-grid.md): A grid of widgets you drag and resize, with layout save and restore.
- [Masonry](https://tesserang.dev/components/masonry.md): A column layout that packs items of different heights.

---

Source of truth: https://tesserang.dev/site-blocks (this file is generated by `tools/gen-llm.mjs`).
