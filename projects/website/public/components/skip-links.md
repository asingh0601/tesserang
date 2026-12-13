# Skip links

> Links that appear on focus and jump past repeated page content.

- Docs page: https://tesserang.dev/skip-links
- Category: Navigation
- Selectors: `tng-skip-links`
- Classes: `TngSkipLinks`
- Import from: `tesserang`

## Overview

Links that stay out of sight until a keyboard user tabs to them, then jump straight to the main content, the navigation or the search box. This site uses them: reload the page, press `Tab` once and they slide in at the top left.

## When to use

Use skip links when you need this: links that appear on focus and jump past repeated page content.

## When not to use

If this is not quite what you need, look at: [Tabs and accordion](https://tesserang.dev/components/tabs.md) (switch between panels or fold content away).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngSkipLinks } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-skip-links [links]="[
  { label: 'Skip to main content', target: 'main-content' },
  { label: 'Skip to navigation', target: '.tng-nav' }
]" />
<tng-app-shell>...</tng-app-shell>
```

```ts
import { Component } from '@angular/core';
import { TngAppShell, TngSkipLinks } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngAppShell, TngSkipLinks],
  template: `
    <tng-skip-links [links]="[
    { label: 'Skip to main content', target: 'main-content' },
    { label: 'Skip to navigation', target: '.tng-nav' }
    ]" />
    <tng-app-shell>...</tng-app-shell>
  `,
})
export class Example {}
```

## More examples

### Try it on a small page

```html
<tng-skip-links [links]="links" (skipped)="log($event)" />

<header id="head">Acme Store</header>
<nav id="nav" aria-label="Sections">...</nav>
<main id="main">...</main>
```

```ts
import { TngSkipLink, TngSkipLinks } from 'tesserang';

links: TngSkipLink[] = [
  { label: 'Skip to main content', target: 'main' },   // an element id
  { label: 'Skip to navigation', target: '#nav' },     // or a CSS selector
  { label: 'Skip to search', target: 'tng-search input' },
];
```

### Ready-made sets for the app shell and the docs layout

```html
<!-- app shell -->
<tng-skip-links [links]="shellLinks" />
<tng-app-shell>...</tng-app-shell>

<!-- docs layout -->
<tng-skip-links [links]="docsLinks" />
<tng-docs-layout [nav]="nav">...</tng-docs-layout>
```

```ts
import { TNG_SKIP_LINKS_DOCS, TNG_SKIP_LINKS_SHELL } from 'tesserang';

shellLinks = TNG_SKIP_LINKS_SHELL; // .tng-shell__main, .tng-nav, .tng-search input
docsLinks = TNG_SKIP_LINKS_DOCS;   // .tng-docs__content, .tng-docs__nav
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngSkipLinks (`tng-skip-links`)

Import: `import { TngSkipLinks } from 'tesserang';`

Links that are hidden until a keyboard user tabs to them, then jump straight to a part of the page (main content, navigation, search). Put it first in the page so it is the first thing Tab reaches. A link whose target is not on the page is left out. Moving focus works even with a `<base href>`, because the click is handled instead of following the `#hash`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `links` | `readonly TngSkipLink[]` | `[{ label: 'Skip to main content', target: 'main' }]` | The links, in tab order. Defaults to one link to the page's `main` element. |
| `ariaLabel` | `string` | `'Skip links'` | Accessible name of the link group. |
| `hideMissing` | `boolean` | `true` | Leave out links whose target is not on the page when the links get focus. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(skipped)` | `TngSkipResult` | Emits after a link was used, with the link and whether its target was found. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `refresh` | `(): void` | Looks at the page again and hides the links whose target is gone. Runs when the links get focus. |

## Accessibility and keyboard

- Put the component first in the page, before the header, so it is the first stop of `Tab`. It is a `nav` with a name and a list of real links.
- `Enter` on a link moves focus to its target and scrolls it into view. A target that cannot take focus (a heading, a region) gets `tabindex="-1"` until it loses focus again, so the tab order is not changed.
- The click is handled instead of following the `#hash`, which is what makes it work with a `` and with the router.
- A target is an element id (`main-content`) or a CSS selector (`.tng-docs__content`, `tng-search input`); the id is tried first.
- `skipped` tells you which link was used and whether its target was found, for analytics or a fallback.
- The links are hidden by moving them off screen, never with `display:none`, so they stay reachable. Dark mode and reduced motion follow the theme.
- TngSkipLinks: Links that are hidden until a keyboard user tabs to them, then jump straight to a part of the page (main content, navigation, search).

## Related

- [Tabs and accordion](https://tesserang.dev/components/tabs.md): Switch between panels or fold content away.

---

Source of truth: https://tesserang.dev/skip-links (this file is generated by `tools/gen-llm.mjs`).
