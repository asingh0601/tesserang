# TesseraNG: instructions for AI coding agents

TesseraNG (npm package `tesserang`) is an Angular UI suite: forms, data grid, Gantt, charts, overlays, navigation and an app shell. This file is the
short version of everything an agent needs to use it correctly in **any** Angular app. It is shipped inside the package (`node_modules/tesserang/AGENTS.md`)
and published at https://tesserang.dev/AGENTS.md.

Do not read the library source to find a component. Use these, in this order:

1. `node_modules/tesserang/ai/manifest.json` or https://tesserang.dev/tesserang.manifest.json: every component with selector, import path, inputs, models,
   outputs, slots, methods, examples. Search it by name, selector or synonym.
2. `node_modules/tesserang/ai/components/<slug>.md` or https://tesserang.dev/components/<slug>.md: one page per docs page with a copy-paste example,
   the full API, forms notes, accessibility notes and gotchas. The index with a one-line description each is `ai/llms.txt` / https://tesserang.dev/llms.txt.
3. https://tesserang.dev/llms-full.txt: this file plus every component page in one document.
4. Optional MCP server (no dependencies): `npx -y tesserang mcp`, see section 13.

## 1. Install and set up

```bash
npm install tesserang          # or: ng add tesserang  (installs, adds the stylesheet and provideTesserang)
```

Peer dependencies: `@angular/common`, `@angular/core`, `@angular/forms`, `@angular/router` (Angular 20, 21 or 22) and `rxjs` ^7.8. `tesserang/chart` and
`tesserang/captcha` have extra packages, see section 9.

1. Add the stylesheet to the `styles` of the app in `angular.json`. It holds the design tokens **and** the styles that directive based controls
   (`tngInputText`, `tng-button`, ...) need, so without it those look unstyled:

   ```json
   "styles": ["node_modules/tesserang/styles/tesserang.css", "src/styles.css"]
   ```

2. Optionally call `provideTesserang` in `app.config.ts`. Everything works without it (stylesheet defaults); with it you set the default colour mode,
   brand colour, font and translations in one place:

   ```ts
   import { ApplicationConfig } from '@angular/core';
   import { provideTesserang } from 'tesserang';

   export const appConfig: ApplicationConfig = {
     providers: [provideTesserang({ brand: '#0369a1', mode: 'system' })],
   };
   ```

   Options (`TesserangOptions`): `mode` (`'light' | 'dark' | 'system'`, default `system`), `brand` (plain hex such as `#7c3aed`), `font` (value for
   `--tng-font`) and `i18n` (a `TngI18nConfig`, see section 6). A mode or brand the visitor saved always wins over these defaults.

3. Import the standalone class where you use it. Nothing needs registering globally:

   ```ts
   import { Component } from '@angular/core';
   import { FormsModule } from '@angular/forms';
   import { TngButton, TngSelect } from 'tesserang';

   @Component({
     selector: 'app-settings',
     imports: [FormsModule, TngButton, TngSelect],
     template: `
       <tng-select [(ngModel)]="plan" [options]="plans" />
       <button tng-button (click)="save()">Save</button>
     `,
   })
   export class Settings {
     protected readonly plans = ['Free', 'Team', 'Business'];
     protected plan = 'Team';
     protected save(): void {}
   }
   ```

## 2. Conventions to follow

- **Standalone only. Never NgModules.** The library has no NgModule; import each class into `imports`.
- **Import paths:** `'tesserang'` for everything except charts (`'tesserang/chart'`) and captcha (`'tesserang/captcha'`). These are the only entry points in
  the package `exports`; never import from deep paths such as `tesserang/src/lib/...`.
- **Naming:** element selectors `tng-xxx` (`tng-select`), directive attributes `tngXxx` (`tngInputText`, `tngTooltip`, `tngHotkey`), button and link
  styling `button[tng-button]` / `a[tng-button]`, classes `TngXxx`, CSS classes `tng-xxx`, tokens `--tng-*`. Check the selector in the manifest: some
  components are attributes on native elements, not tags (`<button tng-button>`, `<input tngInputText>`).
- **Signals everywhere.** Inputs are signal inputs: `[name]="value"`, or `name="text"` for a string. Two-way members are `model()`: bind `[(name)]="x"` where `x` is a
  writable signal or a property. Outputs are `output()`: `(name)="handler($event)"`. There are no `@Input`, `@Output` or `EventEmitter`s.
- **OnPush and `ViewEncapsulation.None`.** Components render with global `tng-*` class names, so the library's look can be overridden with tokens or with
  a normal CSS rule of equal or higher specificity in your own stylesheet.
- **Template slots** are `<ng-template #name let-item>` content children, for example `<ng-template #item let-option>` inside `tng-select`. The manifest lists them
  under `slots`.
- **Methods** are called through a template reference variable (`<tng-select #sel />`, `sel.show()`) or `viewChild`.
- **Text is an input.** Every label, placeholder and aria label a component shows has an English default and is an input, so any translation system can bind it
  (`moreLabel`, `closeLabel`, `placeholder`, `ariaLabel`, ...). Look through the component's inputs for `Label`, `Message` and `placeholder` before hard-coding English.
- **No `innerHTML` from untrusted text.** Components build DOM from data. Do not bypass sanitising to pass user HTML into them.

## 3. Forms (ngModel, reactive forms, Signal Forms)

Value controls (`tng-select`, `tng-multi-select`, `tng-autocomplete`, `tng-datepicker`, `tng-checkbox`, `tng-radio-button`, `tng-toggle-switch`, `tng-slider`,
`tng-rating`, `tng-input-number`, `tng-phone-input`, `tng-currency-input`, ... any component whose manifest entry has `formControl: true`) implement
`ControlValueAccessor`, so all three Angular forms APIs work with the same element:

```html
<tng-select [(ngModel)]="plan" [options]="plans" />                 <!-- FormsModule -->
<tng-rating formControlName="stars" />                              <!-- ReactiveFormsModule -->
<tng-select [formField]="form.plan" [options]="plans" />            <!-- Signal Forms -->
```

```ts
import { form, FormField } from '@angular/forms/signals';   // add FormField to the component's imports
protected readonly model = signal({ plan: 'Team', seats: 12 });
protected readonly form = form(this.model);
```

- Do not put `ngModel` and `formControl`/`formField` on the same element.
- `disabled` follows the form control. Most controls also have a `disabled` input for use without forms.
- The `invalid` input only draws the error styling. Forms do not set it: bind it, for example `[invalid]="control.invalid && control.touched"`.
- **`tng-checkbox` has two modes.** `[binary]="true"` binds a boolean (or `trueValue`/`falseValue`). Without `binary` it is a group checkbox: the model must be an
  **array** and the box adds or removes its `[value]`. A non-binary checkbox bound to a boolean never shows as checked.
- `tng-select` with an array of objects: set `optionLabel`; set `optionValue` to store one field, otherwise the whole object is the model.
- `tng-datepicker`: the model is a `Date`, or a `[Date | null, Date | null]` tuple with `selectionMode="range"`.

## 4. Theming and dark mode

- Every colour, radius, font and size is a CSS custom property with the `--tng-` prefix on `:root` (`--tng-primary`, `--tng-brand-50` to `--tng-brand-700`,
  `--tng-bg`, `--tng-surface`, `--tng-surface-raised`, `--tng-text`, `--tng-text-muted`, `--tng-border`, `--tng-radius`, `--tng-font`, `--tng-font-size`,
  `--tng-focus-ring`, ...). Re-brand by overriding tokens, not by styling component internals:

  ```css
  :root { --tng-primary: #1e3a8a; --tng-radius: 6px; }
  ```

- **Dark mode is the `data-tng-mode` attribute on `<html>`:** `light`, `dark` or `system` (`system` follows `prefers-color-scheme`). Set it with
  `inject(TngTheme).set('dark')` (the choice is stored under `tng-mode`), by default through `provideTesserang({ mode })`, or with the ready-made
  `<tng-color-mode-switch />`. Your own dark CSS should target `:root[data-tng-mode='dark']`; tokens flip automatically, so use them instead of fixed colours.
- Runtime theming with `TngTheme`: `setBrand('#0f766e')` (plain hex only), `tokens({ radius: '12px' })` (names without the `--tng-` prefix), `resetTokens()`,
  `exportTokens('css' | 'scss' | 'tailwind' | 'w3c' | 'tokens-studio')`. `<tng-theme-changer />` and `<tng-text-zoom />` are the matching UI.

## 5. App shell and layout

`tng-app-shell` composes `tng-header`, `tng-sidebar`, `tng-body` and `tng-footer`. The sidebar takes `items: TngNavItem[]` (`label`, `link`, `icon`, `category`,
`children`, `keywords`) and is an off-canvas drawer on phones. Header tools that work alone or inside the header: `tng-search`, `tng-language-switcher`,
`tng-color-mode-switch`, `tng-theme-changer`, `tng-text-zoom`, `tng-notification-bell`.

## 6. Translation (i18n) and labels

- Labels are inputs (section 2), so any approach works: bind them from ngx-translate, Transloco or Angular i18n.
- Optional built-in layer, no extra package:

  ```ts
  provideTngI18n({
    languages: [{ key: 'en', label: 'English' }, { key: 'es', label: 'Español' }],
    defaultLanguage: 'en',
    url: (lang) => `/i18n/${lang}.json`,   // fetched the first time a language is chosen
  });
  ```

  or the same object as `provideTesserang({ i18n })`. Use `{{ 'greeting' | tngT: { name: 'Asha' } }}` (nested JSON keys, `{placeholder}` params,
  fallback to the default language), `TngI18n.use('es')`, and `<tng-language-switcher />` (stores the choice and keeps `<html lang>` in sync).
- Already on another i18n system? Skip `provideTngI18n` and bind `<tng-language-switcher [languages]="langs" [(value)]="lang" (changed)="load($event)" />`.

## 7. SSR and browser APIs

Library code guards browser-only access (`PLATFORM_ID` / `isPlatformBrowser`, the injected `DOCUMENT`, `DestroyRef` for listeners and timers) and is written to be
SSR safe. The docs site itself is a client-rendered app, so server rendering is not exercised end to end in this repository: test your own SSR build.
`TngTheme` reads `localStorage` through the document's window and falls back silently when storage is blocked or missing.

## 8. Overlays and services that need a host element

| You use | Put once in the app | Notes |
|---|---|---|
| `TngToast` (`toast.add({ severity, summary, detail })`) | `<tng-toast position="bottom-center" />` | Without the tag nothing is shown. Toasts last 4000 ms unless `life` or `sticky` is set. |
| `TngConfirm` (`confirm()`, `ask()`) | `<tng-confirm-dialog />` | Without the tag nothing is shown. |
| `TngDialogService.open(Component, config)` | nothing | The service creates and attaches its own host. Inside the opened component `inject(TngDialogRef)` and `inject(TNG_DIALOG_DATA)`. |
| `tng-dialog`, `tng-drawer` | nothing | Content lives in your template; open with the `visible` model: `[(visible)]="open"`. |
| `tng-confirm-popup` | the tag where you want it | Call `ask(event, ...)` on a template reference. |

Services (`TngToast`, `TngConfirm`, `TngDialogService`, `TngTheme`, `TngI18n`, `TngHotkeyService`) are `providedIn: 'root'`: use `inject(...)`, do not add them to `providers`.
`tng-dialog` traps focus, closes on Escape, locks page scroll and restores focus to the opener.

## 9. Extra packages for charts, captcha and icons

| Entry point | Install | Import |
|---|---|---|
| charts | `npm install @angx/ngx-chart-kit chart.js` (Angular 21 or newer) | `import { TngChart } from 'tesserang/chart'` |
| captcha | `npm install @angx/ngx-easy-captcha` (Angular 21 or newer) | `import { TngCaptcha } from 'tesserang/captcha'` |

They are required for those two components and not needed otherwise. Verify a captcha token on your server; the token proves nothing on its own.
Icons are a separate optional package, `tesserang-icons`: install it with `ng add tesserang --icons` (or `npm install tesserang-icons`, then `provideTesseraIcons()` in the app config, `icons.css` in `styles`, and the assets entry `{ "glob": "**/*", "input": "node_modules/tesserang-icons/sets", "output": "/tng-icons" }` in angular.json). Without it `tesserang` has only the few icons its own components use. With it, draw an icon with `<tng-icon name="search" />` (import `TngIcon`): a bare name uses the TesseraNG pack first (about 160 icons) and otherwise the same name in Lucide, Tabler, Heroicons, Bootstrap Icons, Material, Phosphor, Remix, Ionicons, Font Awesome, Feather, Carbon or Simple Icons; `lucide:home` picks a set. Inputs: `name`, `size` (number = px, or a CSS length), `label` (makes it an image for screen readers; without it the icon is decorative). Class form for the TesseraNG icons only: `<i class="tng-i tng-i-user"></i>`. Never write icon markup or SVG by hand for a name that exists; never add an icon font. The sets are JSON files fetched on first use, not in the bundle; keep `sets/NOTICE.md` (credits, Font Awesome needs attribution) with what you ship. Browse the names at https://tesserang.dev/icons.

Other chart types (heatmap, treemap, funnel, Sankey, waterfall, candlestick, bullet, radar, sparkline, gauge) are SVG components in `'tesserang'` with no extra package.

## 10. I need X, use Y

| I need | Use |
|---|---|
| A button or a link that looks like one | `<button tng-button variant="solid" size="md">` (variants `solid`, `outline`, `text`, `danger`; sizes `sm`, `md`, `lg`) |
| A text box / multi-line text | `<input tngInputText>` / `<textarea tngTextarea>` |
| A number, mask, one-time code, password with strength | `tng-input-number`, `tng-input-mask`, `tng-input-otp`, `tng-password` |
| Phone with country picker, money amount, e-mail/tag chips | `tng-phone-input`, `tng-currency-input`, `tng-tag-input` |
| One choice from a long list / several / typed search | `tng-select` / `tng-multi-select` / `tng-autocomplete` |
| One choice from 2 to 5 options | `tng-select-button` or `tng-radio-button` |
| A yes/no, an on/off setting | `tng-checkbox` with `[binary]="true"`, `tng-toggle-switch` |
| A date, a date range, a time | `tng-datepicker`, `tng-time-picker` |
| A table with sort, filter, paging, selection, export | `tng-data-grid` |
| Many thousands of rows | `tng-data-grid` with `[virtual]="true"` and a `height` |
| A hierarchy | `tng-tree` (display), `tng-tree-select` (pick) |
| A Gantt, a Kanban board, a calendar | `tng-gantt`, `tng-kanban`, `tng-scheduler` |
| A bar/line/pie chart | `tng-chart` from `tesserang/chart` |
| A tiny trend line or dial | `tng-sparkline`, `tng-gauge` |
| A modal with my own content | `tng-dialog` (template) or `TngDialogService` (from code) |
| A yes/no confirmation | `TngConfirm` and `<tng-confirm-dialog />` |
| Short feedback after an action | `TngToast` and `<tng-toast />` |
| A side panel / a popup next to an element | `tng-drawer` / `tng-popover` |
| A hint on hover | `tngTooltip` |
| Tabs, an accordion, a wizard | `tng-tabs`, `tng-accordion`, `tng-stepper` |
| Menus | `tng-menu`, `tng-menubar`, `tng-context-menu`, `tng-split-button` |
| Page navigation | `tng-breadcrumb`, `tng-paginator` |
| A whole page frame (header, sidebar, footer) | `tng-app-shell` and friends |
| A Ctrl+K command list | `tng-command-palette` |
| A form generated from JSON | `tng-form-builder` |
| An advanced filter UI | `tng-filter-builder` |
| Show a status, a count, a label | `tng-tag`, `tng-badge`, `tng-stat` |
| Loading placeholders and progress | `tng-skeleton`, `tng-progress-bar`, `tng-progress-spinner` |
| A rich text / markdown editor | `tng-rich-text-editor`, `tng-markdown-editor` |
| Copy to clipboard, show code | `tng-copy-button`, `tng-code-block` |
| A QR code, a signature | `tng-qr-code`, `tng-signature-pad` |
| An icon (any name from Lucide, Tabler, Bootstrap Icons, the TesseraNG pack ...) | `<tng-icon name="home" />` with `tesserang-icons` installed (`ng add tesserang --icons`) |
| Cookie consent, a site banner | `tng-cookie-consent`, `tng-status-banner` |
| Bot protection on a form | `tng-captcha` from `tesserang/captcha` |

Not sure? Search the manifest (`components[].synonyms` and `description`) or read https://tesserang.dev/llms.txt.

## 11. Do and do not

Do:
- Read the component's markdown page (or its manifest entry) before writing the usage; copy the example and adjust.
- Use the exact selector from the manifest, and import the exact class into `imports`.
- Give every control an accessible name (`ariaLabel` input, or a `<label>` pointing at the control's `inputId`).
- Use tokens for colours, and test both light and dark (`document.documentElement.setAttribute('data-tng-mode', 'dark')`).
- Use `@if` / `@for` control flow and signals in your own templates, matching the library.

Do not:
- Create or import an NgModule, or import from deep paths.
- Wrap library components in `@Input`/`@Output` or `EventEmitter` style adapters; bind their inputs, models and outputs directly.
- Hard-code colours that fight the tokens, or style internal classes when a token exists.
- Pass untrusted HTML into any component; none of them need it.
- Forget `<tng-toast />` or `<tng-confirm-dialog />` and then wonder why nothing appears.
- Install `@angx/*` packages or `chart.js` for components that do not need them.
- Add an icon font, an icon library or inline SVG for icons: `tesserang-icons` already covers the major sets through `tng-icon`.

## 12. Pitfalls found in this codebase

- A non-binary `tng-checkbox` bound to a boolean never appears checked (section 3).
- `tng-chart` and `tng-captcha` come from `tesserang/chart` and `tesserang/captcha`, not from `tesserang`, and need the extra packages.
- The stylesheet is required: directive controls (`tngInputText`, `tng-button`, ...) are styled by it, and the tokens live in it.
- `tng-data-grid`: `columns` is required; `virtual` needs a `height` and replaces paging; set `dataKey` so selection matches rows by id, not object identity; selection,
  sort, filters, paging and grouping are two-way models (`[(selection)]`, `[(sort)]`, ...).
- `tng-select` with objects needs `optionLabel`, otherwise it has no property to show as the label.
- Signal Forms use `[formField]` (import `FormField` from `@angular/forms/signals`), not `[formControl]`.
- The `invalid` input does not follow the form's validity automatically.
- `TngTheme.setBrand` accepts only plain hex colours (`#abc` or `#aabbcc`); anything else is ignored. `tokens()` ignores names or values with unsafe characters.
- `tng-select` opens its panel attached to the page body so a scrolling card never clips it; if you restyle it, target the global `tng-*` classes, not your component's scope.

## 13. MCP server (optional)

The package ships a dependency-free MCP server over stdio. Add it to an MCP client (Claude Code, Cursor, VS Code, ...):

```json
{ "mcpServers": { "tesserang": { "command": "npx", "args": ["-y", "tesserang", "mcp"] } } }
```

Tools: `list_components` (optional `category`), `search_components` (`query`), `get_component` (`name`: slug, class name or selector; returns the markdown page),
`get_manifest`, `get_setup_guide` (this file). It reads the files from the package's `ai/` folder and needs no network. Inside a project that already has
`tesserang` installed you can also use `{ "command": "node", "args": ["node_modules/tesserang/mcp/server.mjs"] }`.

## 14. Working on the TesseraNG repository itself

Only if you are changing the library: library in `projects/tesserang` (prefix `tng-`, tokens `--tng-*`), docs in `projects/website`. Standalone, OnPush, signals only,
a one-line JSDoc above every public `input()`, `output()`, `model()`, slot and method plus a class-level JSDoc with an `@example`, dark design in
`:root[data-tng-mode='dark']`, a spec next to each component. After changing components or docs run `npm run gen` (it regenerates the API reference and the AI files
in `projects/website/public` and `projects/tesserang/ai`) and `npm run test:ai`. This file is hand-written at the repository root; `projects/tesserang/AGENTS.md`
and `projects/website/public/AGENTS.md` are copies made by `tools/gen-llm.mjs`, edit only the root one.
