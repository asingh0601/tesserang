<p align="center">
  <img src="projects/website/public/logo/mark.svg" alt="TesseraNG logo" width="96" height="96" />
</p>

<h1 align="center">TesseraNG</h1>

<p align="center">
  An Angular UI suite built from tiles: forms, a data grid, a Gantt chart, charts, overlays, navigation and a ready-made app shell,
  all driven by one set of design tokens, in light and dark.
</p>

<p align="center">
  <a href="https://tesserang.com">Website</a> ·
  <a href="https://tesserang.dev">Documentation</a> ·
  <a href="#install">Install</a> ·
  <a href="#components">Components</a> ·
  <a href="#theming">Theming</a>
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-0369a1" />
  <img alt="Angular 20, 21, 22" src="https://img.shields.io/badge/Angular-20%20%7C%2021%20%7C%2022-0369a1" />
  <img alt="Standalone components" src="https://img.shields.io/badge/components-standalone-0369a1" />
  <img alt="Signals" src="https://img.shields.io/badge/state-signals-0369a1" />
  <img alt="OnPush" src="https://img.shields.io/badge/change%20detection-OnPush-0369a1" />
</p>

> **Version 22.** The major version follows Angular's: TesseraNG 22 is built for Angular 22 and also runs on 20 and 21. The public API follows semantic versioning: breaking changes only in a new major version.

---

## Why TesseraNG

A tessera is one small tile of a mosaic. Each component here is one tile; the design tokens are the grout that makes them read as one picture.

- **Signals end to end.** Every input is `input()`, every output is `output()`, two-way bindings are `model()`. There is not a single `@Input`,
  `@Output`, `@ViewChild` or `EventEmitter` in the library, and every component is `OnPush`.
- **Standalone and tree-shakeable.** Import the one component you need into a component's `imports`. No NgModules, so unused components never reach your bundle.
- **One theme, everywhere.** Colours, radius, type and spacing are CSS variables. Change one brand colour and every component, the shell and the charts follow.
- **Light, dark and system.** Every component ships both looks and the visitor's choice is remembered.
- **Works with every Angular forms API.** `ngModel`, reactive forms and Signal Forms (`[formField]`) bind to the same controls.
- **Accessible by default.** Native elements first, roles and labels, full keyboard support and visible focus rings.
- **A real data grid and Gantt chart**, not demos: virtual scrolling, sorting, filters, selection, resizing, CSV export; a drag-to-plan Gantt with dependencies.
- **An app shell included.** Header, sidebar, search, footer, language, colour mode, brand colour, text size and notifications.
- **Built-in translation layer.** Pass your language JSON, drop in the language switcher, no extra package.
- **Clean-room.** Written from scratch; no code, markup, CSS or theme values taken from any other UI library.

## Install

The quickest way is the schematic, which installs the package, adds the stylesheet and registers `provideTesserang()`:

```bash
ng add tesserang
# or without the questions:
ng add tesserang --project my-app --brand teal --mode dark --i18n --font
```

Options: `--project`, `--brand` (hex such as `#7c3aed`, or ocean, navy, slate, teal, forest, claret), `--mode` (system, light, dark), `--i18n`, `--font` (Inter). Running it twice changes nothing.

Or by hand:

```bash
npm install tesserang
```

Add the stylesheet (design tokens, plus the styles that directive-based controls need) to the `styles` of your app in `angular.json`:

```json
"styles": ["node_modules/tesserang/styles/tesserang.css", "src/styles.css"]
```

`provideTesserang({ brand, mode, font, i18n })` in your app config is optional; it sets the default brand colour, colour mode, font and translations.

### Design tokens export

The theme designer on the docs site (`/theming`) exports the tokens, for light and dark, as W3C Design Tokens JSON, Tokens Studio / Figma Variables JSON, CSS custom properties, SCSS variables or a Tailwind theme extension. In code: `tngExportTokens('w3c', { brand: '#7c3aed' })` or `inject(TngTheme).exportTokens('css')`. From the command line (in the repository): `node tools/export-tokens.mjs --brand "#7c3aed"` writes every format to `dist/tesserang/tokens`.

Peer dependencies are `@angular/common`, `@angular/core`, `@angular/forms`, `@angular/router` (Angular 20, 21 or 22) and `rxjs`.
Charts are optional: see [Charts](#charts).

## Quick start

```ts
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton, TngCheckbox, TngSelect } from 'tesserang';

@Component({
  selector: 'app-settings',
  imports: [FormsModule, TngButton, TngCheckbox, TngSelect],
  template: `
    <tng-select [(ngModel)]="plan" [options]="plans" />
    <label><tng-checkbox [binary]="true" [(ngModel)]="alerts" /> Email alerts</label>
    <button tng-button (click)="save()">Save changes</button>
  `,
})
export class Settings {
  protected readonly plans = ['Free', 'Team', 'Business'];
  protected plan = 'Team';
  protected alerts = true;
  protected save(): void {}
}
```

## Components

More than 260 components and directives, each documented with live demos, copyable HTML and TypeScript, and a generated API reference.

| Category | What is in it |
|---|---|
| **Form** | Button, input text and textarea, input number, input mask, one-time code, password with strength meter, float label, icon field, input group, checkbox, radio, toggle switch, toggle button, select button, select, multi-select, autocomplete, cascade select, tree select, listbox, date picker, slider (including range), rating, knob, colour picker, chips, file upload, fieldset, inplace editing |
| **Data** | Data grid, paginator, tree, tree table, Gantt chart, charts, data view, timeline, organisation chart, order list, pick list, meter group, virtual scroller |
| **Overlay** | Dialog, confirm dialog, drawer, toast, tooltip, popover, confirm popup, block UI |
| **Navigation** | Menu, menubar, tiered menu, context menu, mega menu, panel menu, tabs, accordion, stepper, breadcrumb, dock, speed dial, scroll top |
| **Layout** | App shell (header, sidebar, body, footer, search), header tools, panel, splitter, scroll panel, toolbar, card |
| **Media** | Image with preview, image compare, carousel, galleria |
| **Display** | Avatar and avatar group, badge, chip, tag, stat, segmented control, divider, skeleton, progress bar, progress spinner, message, code block, terminal, rich-text editor |
| **Helpers** | Animate on scroll, auto focus, focus trap, key filter, ripple, fluid sizing |

Browse them all at **https://tesserang.dev**.

## Entry points

The core package `tesserang` holds the everyday components (forms, overlays, navigation, layout, the app shell). The larger families live in their own entry
points of the same package, so an app only pays for what it imports. There is nothing extra to install.

| Import from | What is inside |
|---|---|
| `tesserang` | Forms, overlays, navigation, layout, display, helpers, theming, translation, the app shell |
| `tesserang/editors` | Rich text, Markdown and code editors, file preview, comment editor, changelog |
| `tesserang/chat` | Chat and AI conversation components |
| `tesserang/messaging` | Email, WhatsApp and SMS message builders |
| `tesserang/data` | Data grid, spreadsheet and import wizard |
| `tesserang/planning` | Gantt, scheduler and resource timeline |
| `tesserang/viz` | Extra charts, network graph, heatmap, donut, KPI grid, progress rings, mind map |
| `tesserang/media` | Media player, lightbox and image cropper |
| `tesserang/files` | File manager |
| `tesserang/diagrams` | Flow editor and organization chart |
| `tesserang/geo` | Maps and geographic components |
| `tesserang/blocks` | Ready-made account blocks and marketing site blocks |
| `tesserang/payments` | Instant checkout, payment inputs and line items |
| `tesserang/forms` | Form builder, form wizard and filter builder |
| `tesserang/chart` | Charts built on `@angx/ngx-chart-kit` (optional peer) |
| `tesserang/captcha` | Captcha built on `@angx/ngx-easy-captcha` (optional peer) |

```ts
import { TngButton } from 'tesserang';
import { TngDataGrid } from 'tesserang/data';
import { TngGantt } from 'tesserang/planning';
```

The docs site shows the exact import line for every component, and `ai/manifest.json` lists the import path of each one.

## Icons

[`tesserang-icons`](https://www.npmjs.com/package/tesserang-icons) is an optional add-on (browse every icon at https://tesserang.dev/icons): about 160 original line icons plus the major open-source sets (Lucide, Tabler, Heroicons, Bootstrap Icons,
Material, Phosphor and more), all used as `<tng-icon name="home" />`. Add it with `ng add tesserang --icons`, or `npm install tesserang-icons` and
`provideTesseraIcons()`.

## Signals, not decorators

```html
<tng-slider [(ngModel)]="volume" [min]="0" [max]="100" />
<tng-select [formField]="form.plan" [options]="plans" />
<tng-rating formControlName="stars" />
```

```ts
// Signal Forms
protected readonly model = signal({ plan: 'Team', seats: 12 });
protected readonly form = form(this.model);
```

Inside each control the value is a signal, so views update under `OnPush` with no manual change detection, and the same control works in
template-driven forms, reactive forms and Signal Forms.

## Theming

Everything visual reads CSS variables prefixed `--tng-`. Re-brand from code, from CSS, or with the ready-made switchers.

```ts
import { inject } from '@angular/core';
import { TngTheme } from 'tesserang';

const theme = inject(TngTheme);
theme.setBrand('#0f766e');            // rebuilds every brand shade
theme.set('dark');                    // 'light' | 'dark' | 'system'
theme.tokens({ radius: '12px' });     // override any token
```

```css
:root {
  --tng-primary: #1e3a8a;
  --tng-radius: 6px;
  --tng-font: 'Inter', system-ui, sans-serif;
}
```

| Token | Purpose |
|---|---|
| `--tng-primary`, `--tng-brand-50` to `--tng-brand-700` | Brand colour and its shades |
| `--tng-bg`, `--tng-surface`, `--tng-surface-raised` | Page, card and raised surfaces |
| `--tng-text`, `--tng-text-muted`, `--tng-border` | Text and lines |
| `--tng-radius`, `--tng-radius-sm` | Corner radius |
| `--tng-font`, `--tng-font-size` | Typography |
| `--tng-focus-ring` | Keyboard focus ring |

Dark mode is the `data-tng-mode="dark"` attribute on `<html>` (or the system preference when the mode is `system`). Try it in the
[theme designer](https://tesserang.dev/theming).

## App shell

```html
<tng-app-shell>
  <tng-header>
    <a start routerLink="/">Acme</a>
    <tng-search [items]="searchItems" />
    <div end>
      <tng-text-zoom />
      <tng-language-switcher />
      <tng-theme-changer />
      <tng-color-mode-switch />
      <tng-notification-bell [items]="notes()" />
    </div>
  </tng-header>
  <tng-sidebar [items]="nav" />
  <tng-body><router-outlet /></tng-body>
  <tng-footer>© 2026 Acme</tng-footer>
</tng-app-shell>
```

The sidebar is an off-canvas drawer on phones and supports nested items, filtering and keyboard navigation. Every header tool also works on its own.

## Data grid and Gantt

```html
<tng-data-grid [data]="rows" [columns]="columns" [paginator]="false" hover />
<tng-gantt [(tasks)]="tasks" />
```

The grid handles sorting, filtering, selection, column resize and CSV export, and scrolls large data sets with virtual scrolling. The Gantt
chart supports drag to move and resize, dependencies, progress, milestones and three zoom scales.

## Charts

Seven chart types (bar, horizontal bar, line, area, pie, doughnut, radar) through the optional `tesserang/chart` entry point, built on
[`@angx/ngx-chart-kit`](https://www.npmjs.com/package/@angx/ngx-chart-kit). Colours follow your theme, and every chart ships a screen-reader data table.

```bash
npm install @angx/ngx-chart-kit chart.js
```

```html
<tng-chart type="doughnut" title="Traffic sources" [data]="sources" />
```

## Captcha

Cloudflare Turnstile or Google reCAPTCHA v3 through the optional `tesserang/captcha` entry point, built on
[`@angx/ngx-easy-captcha`](https://www.npmjs.com/package/@angx/ngx-easy-captcha). The provider script loads on demand and is cleaned up with the component.

```bash
npm install @angx/ngx-easy-captcha
```

```html
<tng-captcha provider="turnstile" siteKey="0x4AAA..." [(token)]="token" />
```

Verify the token on your server with your secret key; a token proves nothing on its own.

### Extra packages for chart and captcha

| Entry point | Install | Needs |
|---|---|---|
| `tesserang/chart` | `@angx/ngx-chart-kit` and `chart.js` | Angular 21 or newer |
| `tesserang/captcha` | `@angx/ngx-easy-captcha` | Angular 21 or newer |

These packages are **required** to use `tng-chart` and `tng-captcha`: install them or the component will not work. They are only optional for the library as a whole, so apps that never import these entry points need neither.

The chart entry point needs **Angular 21 or newer**; chart.js loads lazily on the first drawn chart. Apps that never import `tesserang/chart` never load either package.

## Translation without extra packages

```ts
// app.config.ts
provideTngI18n({
  languages: [{ key: 'en', label: 'English' }, { key: 'es', label: 'Español' }],
  defaultLanguage: 'en',
  url: (lang) => `/i18n/${lang}.json`,   // fetched the first time a language is chosen
});
```

```html
<tng-language-switcher />
<p>{{ 'greeting' | tngT: { name: 'Asha' } }}</p>
```

Nested JSON keys, `{placeholders}`, fallback to the default language, a stored choice, and `<html lang>` kept in sync. Already on ngx-translate or Angular
i18n? Skip `provideTngI18n` and bind the switcher yourself with `[languages]`, `[(value)]` and `(changed)`.

## Accessibility

- Native elements where they exist (`input`, `button`), so assistive technology gets real semantics.
- Roles, states and accessible names on every composite widget (combobox, listbox, tree, menu, tabs, grid, slider).
- Keyboard operation: arrows, Home and End, Enter, Space, Escape, and typeahead where it makes sense.
- Focus is trapped in dialogs and returned afterwards; visible focus rings throughout.
- Charts include a text equivalent table.

A full accessibility audit of every component has not been run yet; report anything you find as an issue.

## For AI coding agents

TesseraNG ships what Claude Code, Cursor, Copilot, ChatGPT and other agents need to use it correctly without reading the source:

- [`AGENTS.md`](https://tesserang.dev/AGENTS.md) (also in the package as `node_modules/tesserang/AGENTS.md`): setup, conventions, forms, theming, overlays, pitfalls and an "I need X, use Y" table.
- `node_modules/tesserang/ai/`: `manifest.json` (every component: selectors, import path, inputs, models, outputs, slots, examples), `llms.txt` and one Markdown page per component. The same files are online at https://tesserang.dev/llms.txt, `/llms-full.txt`, `/tesserang.manifest.json` and `/components/<slug>.md`.
- An MCP server with no dependencies: `{ "mcpServers": { "tesserang": { "command": "npx", "args": ["-y", "tesserang", "mcp"] } } }`.

See https://tesserang.dev/ai for copy-ready prompts. In this repository `npm run gen` regenerates the files and `npm run test:ai` checks them.

## Supported versions

| Angular | Library | `tesserang/chart` | How it was checked |
|---|---|---|---|
| 22 | Yes | Yes | Developed and tested in the browser on 22 |
| 21 | Yes | Yes | The built package compiles in a fresh Angular 21 app; not exercised at runtime |
| 20 | Yes | No (the chart kit needs 21 or newer) | The built package compiles in a fresh Angular 20 app; not exercised at runtime |

Browsers: current evergreen browsers (the styles use `color-mix()` and other modern CSS).

## Documentation and versions

| Address | Shows |
|---|---|
| https://tesserang.com | Landing page |
| https://tesserang.dev | Documentation of the newest major version |
| `https://v22.tesserang.dev` | Documentation frozen at v22 (and `v23`, and so on as they are released) |

The version picker in the site header switches between them.

## Repository layout

```
projects/tesserang/        the library (selector prefix tng-, tokens --tng-*)
projects/tesserang/chart/  the optional chart entry point
projects/website/          the documentation site (static Angular app)
tools/                     generators and build helpers
docs/                      versioning and maintenance notes
```

## Develop

```bash
npm ci
npx ng serve website --port 4300   # docs site, reads the library source
npm run build:lib                  # library -> dist/tesserang, plus dist/tesserang/styles/tesserang.css
npx ng build website               # docs site -> dist/website/browser
npm run gen                        # refresh the generated API reference and selector map
```

The API reference on the docs site is generated from the library source (`tools/gen-api.mjs`): put a one-line `/** ... */` comment above each
`input()`, `output()` or `model()` and it appears as the description.

The docs site is a static Angular app, prerendered at build time (every route gets its own HTML file); any static host works. On Cloudflare
Pages use the build command `npm ci && npm run build:site` and the output directory `dist/website/browser`. No server or Pages Function is needed.

### Versioned docs (for example `v22.tesserang.dev`)

Cloudflare Pages deploys every push to every branch, so an old version needs nothing more than a branch:

1. When v23 ships, keep the old docs on a branch: `git branch v22 <last-v22-commit>` and `git push origin v22`. Each push to `v22` auto-deploys to
   `v22.tesserang.pages.dev` (the branch alias).
2. In Cloudflare, open the Pages project, Custom domains, and add `v22.tesserang.dev`. In the `tesserang.dev` DNS add a proxied CNAME
   `v22` pointing to `v22.tesserang.pages.dev`.
3. Nothing else is needed for search: `npm run build:site` runs `tools/mark-version-build.mjs`, which on any branch other than `main`
   (Cloudflare sets `CF_PAGES_BRANCH`) writes `Disallow: /` into `robots.txt`, drops the sitemap and adds `X-Robots-Tag: noindex`. The canonical links
   still point at the latest docs on `tesserang.dev`.

Fixes to an old version go on its branch and deploy by themselves. The `*.pages.dev` address of the main site redirects to `tesserang.dev`
(a Bulk Redirect without subdomains, so branch aliases keep working).

## Author

Designed and built by [Abhishek Singh](https://coderabhi.in).

- Portfolio and other libraries: [coderabhi.in](https://coderabhi.in)
- Also by the author: [AI Translate](https://aitranslate.in), document translation, OCR and text erasure
- Follow on X: [@only_abhishek](https://x.com/only_abhishek)

TesseraNG is free and open source. If it saves you time, you can support its development on [Patreon](https://patreon.com/coderabhi) or [Buy Me a Coffee](https://buymeacoffee.com/coderabhi).

## Licence

[MIT](LICENSE) © 2026 Abhishek Singh
