# GoEzLaw to TesseraNG: one consolidated request (2026-12-14)

Everything the GoEzLaw client still needs from the library before it can run on TesseraNG alone. Four read-only audits of the client, each checked against the library source (newest state, 22.0.3 to 22.0.4). The owner wants this handled as ONE batch and one release, not a release per item.

Item ids: A = shell, layout, CSS framework; B = forms and inputs; C = data display and charts; D = overlays, editor, chat, icons. `A-G13` means "Part A, G13" below. Each item has what the site does, counts, example files, what the library lacks, a proposed API and a size.

## Same request found by two audits: build once
- Notification bell/centre: A-G9 = D-G3.
- Flags (`tng-flag`, bundled artwork): B-G5 = D-G16 (flag part).
- Header search, collapsible/compact: A-G12 = D-G10.
- `tng-icon [spin]`: C-G12 = D-G11 (spin part); also noted in A.
- Lightbox embedded video: C-G17 = D-G15.
- Rich text editor: B-G8 is superseded by D-G1 (D compared features; B did not).
- Tour on phones: A-G19 (tour part) = D-G8.

## What each group unlocks on the site
| Removes | Needs |
|---|---|
| AdminLTE CSS and JS, OverlayScrollbars | A-G1 to A-G8, A-G10 to A-G12, A-G9/D-G3 |
| `bootstrap` (second copy too) | A-G13 (dark hook), A-G14 (base layer), A-G15, A-G16 (tokens), A-G17 |
| `ColorModeService` stylesheet rewriting, 307 dark blocks by hand | A-G13, A-G18 |
| `quill`, `ngx-quill` | D-G1 |
| `chart.js`, `@angx/ngx-chart-kit` | C-G15 (native SVG bar, stacked bar, line, area, mixed in `tesserang/viz`) |
| `flag-icons` | B-G5/D-G16 |
| `google-libphonenumber` | B-G6 |
| `bi:` and `fa6-solid:` icon sets (0.85 MB set file on signed-in pages) | D-G16: about 356 of 472 glyphs missing from the own pack, no solid style, no brands |
| Local form markup (788 labels, 175 field wrappers) | B-G1 (`tng-form-field`, validation messages) |
| `_data-table-shared.scss`, `dt-card-*` markup, 31 plain tables | C-G1 to C-G4 |
| `_case-list-shared.scss`, 16 hand-made lists | C-G6 |
| 28 hand-made filter strips | C-G7 |
| Global confirm and dialog restyles in `styles.scss` | D-G4, D-G5 |
| 5 hover-card components (about 700 lines) | D-G6, D-G7 |
| Local tour (about 400 lines) | D-G8 |
| Local law calendar (about 1,700 lines), stay calendar (about 500) | C-G13, C-G14 |

## Suggested order (largest effect on the site first)
1. A-G13, A-G14, A-G16: dark hook, base layer, tokens (unblocks removing Bootstrap).
2. A-G1 to A-G8: shell (unblocks removing AdminLTE).
3. D-G16: icons (solid style, missing glyphs, brands, `tng-flag`).
4. B-G1: form field.
5. C-G15: native charts.
6. C-G1 to C-G7: tables, list rows, filter bar.
7. D-G1, D-G2: editor image frame, chat slots (already in progress on your side).
8. Everything else (small options).

## Not requests
Each part has a section 2, "Already possible, just not adopted". That is GoEzLaw's own work and is being done there. If you see an entry in a section 1 that the library already covers, say so and it moves to that list.

Notes found on the way: `tng.kanban.expandLabel` has a wrong default in `i18n/keys.json`; `tng.kanban.collapseLabel` has a null default (D, section 5). `tng-stepper` needs `ngSkipHydration` on the signup page (D, section 6).

---



# PART A

## Gap audit 1: page shell, layout and CSS framework

Client: `D:\Projects\lawoffice\goezlaw-new\goezlaw\ClientApp` (paths below are relative to it, `src/app/...` unless said).
Library checked: source at `D:\Projects\npm-libraries\tesserang\projects\tesserang` (`src/lib/shell/*.ts`, `src/styles/*.scss`, `ai/components/*.md`). The installed copy `node_modules/tesserang` reports version 22.0.3 (the brief said 22.0.2) and already ships `styles/tesserang-layout.css` and `styles/bootstrap-map.json`; `package.json` still says `^22.0.2`.
Read only: nothing was edited or run. Counts come from regex scans of every `.html`/`.ts` (class attributes, inline templates) and `.scss` under `src`; they are exact for literal `class="..."` tokens and miss classes built at run time.

---

### 0. What the shell is built on today

| Layer | Where | Size / facts |
|---|---|---|
| AdminLTE 4.0.0-rc3 CSS | `public/assets/admin-lte/css/adminlte.min.css` (299 KB) | NOT in `angular.json`. Fetched at run time by `goezlaw-layout.component.ts` `ngOnInit` through `DynamicContentLoaderService`. It embeds a complete Bootstrap 5.3 build, so Bootstrap is on the page twice (this file plus `bootstrap.min.css`, 232 KB, in `angular.json` styles). |
| AdminLTE JS | `public/assets/admin-lte/js/adminlte.min.js` (18 KB) | Loaded by `goezlaw-layout.component.ts` (`loadThemeScript`, immediately when signed in, at first pointer/key/scroll for visitors). Features used by the site: `data-lte-toggle="fullscreen"` (1 place, `header.component.html` line 170). Sidebar toggle is already replaced by `header.component.ts` (`toggleSidebar`); treeview open state is done in Angular (`sidebar.component.ts` `openGroups`). Card/chat toggles unused. |
| AdminLTE layout contract | `index.html` `<body class="layout-fixed fixed-header sidebar-expand-lg sidebar-mini sidebar-collapse">`, and classes `app-wrapper`, `app-header navbar`, `app-sidebar`, `sidebar-brand`, `sidebar-wrapper`, `sidebar-menu`, `nav-header`, `nav-item`, `nav-link`, `nav-icon`, `nav-arrow`, `nav-treeview`, `menu-open`, `app-main`, `app-footer`, `sidebar-open`, `sidebar-collapse`, `sidebar-overlay`, `elevation-4` | 51 hits in `sidebar.component.scss`, 22 in `sidebar.component.html`, 14 in `header.component.scss`, 14 in `goezlaw-layout.component.scss`, 14 in `services/tour.service.ts` (tour selectors such as `.app-sidebar a[href$="/divorce"]`), 12 in `header.component.ts`, 11 in `header.component.html`, 10 in `styles-dark.scss`, 10 in `receipt.component.scss`, 5 each in `law-billing.component.scss` and `law-calendar.component.scss` (print rules). The grid areas `lte-app-sidebar / lte-app-header / lte-app-main / lte-app-footer` are what place the parts: the layout comments say a stray child "was auto-placed into an implicit track". |
| OverlayScrollbars 2.12 | `index.html` loads it from `cdnjs.cloudflare.com` (CSS and JS) once idle; `sidebar.component.ts` declares `OverlayScrollbarsGlobal` and inits it on `.sidebar-wrapper` inside a `DOMContentLoaded` listener added in `ngAfterViewInit` (that event has normally fired by then, so this call is probably dead; AdminLTE's own script also inits it on the same element, unverified). | Third-party CDN script, only for a themed sidebar scrollbar. |
| Bootstrap CSS | `angular.json` styles; `bootstrap` 5.3.9 in `package.json` | Used for reboot/typography, a few utilities, `--bs-*` colour variables. See section 3. |
| Other global styles | `angular.json`: `tesserang.css`, `tesserang-icons/icons.css`, `quill/dist/quill.snow.css`, `src/styles.scss` (434 lines) | Quill CSS is for one page (`admin-email-builder`). |
| Other `index.html` items | Google Fonts "Chivo" (preconnect, preload, noscript), inline scripts for colour mode, cookie notice flag, per-host manifest switch, async style arming, `tng-icons/bi.json` preload | Fonts: not a library matter (see section 3). |
| `angular.json` assets | `flag-icons` SVGs copied to `assets/flags`, `tesserang-icons/sets` to `/tng-icons` | Flags: library already has flags (section 2). |

The header, sidebar, footer and layout are four local components (`shared/components/header`, `sidebar`, `footer`, `goezlaw-layout`; 1,429 + 414 + 293 + 180 lines of SCSS) that sit on AdminLTE's CSS grid. None of them use `tng-app-shell`, `tng-header`, `tng-sidebar`, `tng-body` or `tng-footer` today (`provideTesserang` is not called either; only `provideTngI18n`).

---

### 1. Gaps: the library lacks something

#### G1. Sidebar-first shell layout, with a brand row and footer slot in the sidebar (medium)
- Site today: the sidebar runs the full window height from the top edge; its first row (`.sidebar-brand`: logo mask plus wordmark) is exactly as tall as the header (`--app-header-h` = 3.75rem) so the two bottom rules form one line; the header sits beside it, over the content only. Done with AdminLTE grid areas. Files: `goezlaw-layout.component.html/.scss`, `sidebar.component.html` (lines 1-10), `sidebar.component.scss` (lines 9-65, 317-330), `header.component.html` (brand shown below `d-md-none` when the sidebar shows its own), `header.component.scss`.
- Library: `tng-app-shell` (`src/lib/shell/app-shell.ts`) always stacks `tng-header` on top of a row of `tng-sidebar` plus content; the sidebar is `position: sticky; top: var(--tng-header-height)`. `tng-sidebar` has no projected brand or footer area (its only slot is the `#item` template) and no way to pull the sidebar up beside the header.
- Proposed API: `tng-app-shell [layout]="'header-first' | 'sidebar-first'"` (default `header-first`); `<tng-sidebar>` gains `<ng-content select="[brand]">` (sticky top row, height `--tng-header-height`, collapses to the mark in rail mode via a `collapsed` class on the host) and `<ng-content select="[footer]">` (sticky bottom, above the collapse button). In `sidebar-first` the header skips its burger on desktop and the shell passes `--tng-sidebar-width` to the header's left offset.
- It would let the site delete: AdminLTE CSS+JS for the layout (about 317 KB of vendored files plus the run-time loader in `goezlaw-layout.component.ts`), `goezlaw-layout.component.scss` (grid hacks), most of `sidebar.component.scss` and `header.component.scss` structure rules, `styles-dark.scss` section "AdminLTE shell".

#### G2. Collapsed rail that expands on hover (small)
- Site: `body.sidebar-mini.sidebar-collapse` shows a 4.6rem icon rail that widens over the content while the pointer is on it (`sidebar.component.scss` lines 66-97, `:not(:hover)` rules).
- Library: `TngSidebar` `collapsed` model/`collapsible` button give a fixed rail of `--tng-sidebar-collapsed-width` (4rem); CSS has no `:hover` expansion, and `--tng-sidebar-collapsed-width` is not defined in `tokens.scss` (only used with a fallback).
- Proposed: `expandOnHover = input(false)` on `tng-sidebar` (overlays the content, does not push it; also on focus-within for keyboard); define `--tng-sidebar-collapsed-width` in tokens.
- Count: 1 place. Removes the hover/rail rules in `sidebar.component.scss`.

#### G3. Drawer breakpoint and a public "compact" state (small)
- Site: the off-canvas breakpoint is 992 px (AdminLTE `lg`) and `header.component.ts` calls `matchMedia('(max-width: 991.98px)')` (`isCompact`) to decide that the drawer starts closed and that the person's saved desktop preference is not written while on a phone. Layouts of the whole site (the `.row/.col` grid, `d-lg-*`) switch at the same 992 px.
- Library: the drawer breakpoint is hard coded to 900 px in `app-shell.ts`, `sidebar.ts`, `header.ts`, `body.ts`; nothing public tells the app whether the shell is currently in drawer mode (`TngAppShell.hasSidebar`, `menuOpen` are public; no `compact`).
- Proposed: `tng-app-shell [drawerBreakpoint]="992"` (px, default 900, applied through a host class set from a `matchMedia` signal rather than a CSS `@media` literal), plus a public readonly signal `compact` and an output `(compactChange)`. Same value used by `tng-header` (burger) and `tng-body` padding.
- Count: 4 literal 992/991.98 uses in the shell code (`header.component.ts`, `goezlaw-layout`, AdminLTE css itself). Removes `isCompact()` and the saved-state workaround.

#### G4. Full-height (non-scrolling) page mode (small)
- Site: `FULL_HEIGHT_ROUTES = ['immigration/session']` in `goezlaw-layout.component.ts`: the shell is pinned to 100dvh, no footer, no scroll-top button, `.app-main` padding 0 and a flex column so the routed page scrolls itself (`goezlaw-layout.component.scss` lines 8-45).
- Library: `showFooter` exists, but `tng-shell` is `min-height: 100vh` and `tng-body` always pads and caps width; there is no fixed-height mode.
- Proposed: `tng-app-shell [fullHeight]="bool"` (height 100dvh, overflow hidden, `tng-shell__main` becomes a flex column with `min-height: 0`, scroll-top hidden) and `tng-body [bare]` (no padding, no max-width).
- Count: 1 route. Small, but the same two hooks are needed by any app with a map/chat/editor page.

#### G5. Print behaviour of the shell (small)
- Site: three pages carry `::ng-deep body.xxx-printing ...` blocks that hide `app-header`, `app-sidebar`, `app-footer`, `.sidebar-overlay`, `.skip-link`, toasts and banners and reset `.app-main` padding/overflow: `pages/user/law-matters/office/billing/law-billing.component.scss` lines 33-38, `pages/user/law-matters/law-calendar/law-calendar.component.scss` lines 96-103, `pages/guest/receipt/receipt.component.scss` (about line 186).
- Library: no `@media print` anywhere in `src/lib/shell/*.ts` (checked with grep).
- Proposed: the shell hides header, sidebar, scrim, footer, scroll-top and removes body padding/limits under `@media print` by default, with `tng-app-shell [printChrome]="true"` to keep them. No new class names needed.
- Count: 3 files, about 25 lines of repeated hiding rules.

#### G6. Sticky banner offset under the header (small)
- Site: `.imp-banner` ("signed in as") is `position: sticky; top: var(--app-header-h)` inside the content column (`goezlaw-layout.component.scss`), z-index 1050 below the header's 1060. Also `.transition-banner-global` (sticky top 0) and `.sessions-notice`.
- Library: `tng-status-banner [sticky]` is `position: sticky; top: 0; z-index: 1100` (`src/lib/status-banner/status-banner.scss` lines 38-42). It would overlap the sticky header (z-index 40) and cannot sit under it; no `action` button slot styling for a "return to my account" button beyond `[tngAction]`.
- Proposed: `top: var(--tng-sticky-offset, 0px)` (the shell sets `--tng-sticky-offset: var(--tng-header-height)` on the content column) and a `z-index` token (see G17).
- Count: 3 banners (`imp-banner`, `sessions-notice`, `transition-banner-global`) in `goezlaw-layout.component.html`; plus `shared/components/test-banner` (87 lines, an editable form inside a banner; stays local).

#### G7. Sidebar entry extras: badge tone and label, external-link mark, stable hook (small)
- Site: the recycle-bin entry shows a red "99+" count with its own `aria-label` (`sidebar.component.html`, `.nav-count`); entries that live on another host open in a new tab and carry a small arrow-up-right mark (`sidebar.component.scss` lines 406+); the product tour finds entries with `.app-sidebar a[href$="/divorce"]`-style selectors (`services/tour.service.ts`, 8 selectors).
- Library: `TngNavItem.badge` exists but is always the danger pill with no accessible label; `href` + `target="_blank"` draws a plain link with no external marker; there is no data attribute to target an entry.
- Proposed: `TngNavItem.badgeTone?: 'danger'|'primary'|'info'|'success'|'neutral'`, `badgeLabel?: string` (aria-label), `external?: boolean` (draws the mark when `target="_blank"`), `id?: string` rendered as `data-nav-id` on the link.
- Count: 1 badge, about 6 external entries (ops/infra/logs), 8 tour selectors. Removes `.nav-count`, the external mask CSS, the selector coupling.

#### G8. Fullscreen toggle (small)
- Site: header button wired to AdminLTE JS (`data-lte-toggle="fullscreen"`, two icons swapped by the script) in `header.component.html` lines 169-175. This is the only AdminLTE script feature the site still takes from the file.
- Library: no fullscreen component (grep over `ai/components` and `src/lib/shell`; `dialog`, `galleria`, `block-ui` only have their own internal fullscreen).
- Proposed: `tng-fullscreen-toggle` (header tool, in `header-tools`): `target` (default `document.documentElement`), `label`, `enterLabel`/`exitLabel`, `(changed)`; hides itself when the Fullscreen API is missing (iOS Safari).
- Count: 1 place. With G1 it removes `adminlte.min.js` entirely.

#### G9. Notification bell: server-paged list with tabs, day sections, row menu, load more (medium)
- Site: a hand-built panel in `header.component.html` lines 66-155 (about 90 template lines) plus about 450 lines of `.notif-*` SCSS and the SignalR-fed `NotificationStateService`: All/Unread tabs with unread count, "Today/Yesterday/Earlier" section headings, per-row three-dot menu whose entries depend on the row (mark read or unread; "mute" only when `entityKey` is set; remove), a count chip for grouped events ("x3"), tone-coloured icon avatar, relative time with full date tooltip, "load more" button and scroll-to-load.
- Library: `tng-notification-bell` (`src/lib/shell/notification-bell.ts`) takes `items`, `count`, `itemActions` (one fixed set for every row), `(markAllRead)`, `(opened)`, `(itemClicked)`, `(itemAction)`; its items support `icon` and `tone`. It has no tabs, no day sections, no load more, no per-row conditional actions, no group count, no `title` tooltip for the time. `tng-notification-list` has the filter, day groups, `hasMore`/`loadMore`, `dismissed`, but only a dismiss action, no popup and no mute/unread toggle.
- Proposed: on `tng-notification-bell`: `[(filter)]` ("all"|"unread", shows the tabs), `groupByDay` (+ the three labels from the list), `hasMore`, `loading`, `(loadMore)`; on `TngNotification`: `actions?: {id,label,icon}[]` (per row, overrides `itemActions`), `count?: number` (grouped chip), `timeTitle?: string`. Cleanest: let the bell embed `tng-notification-list` when `mode="centre"`.
- Count: 1 place (the header). Removes the whole `.notif-*` block and the `notif-backdrop`.

#### G10. Account menu: router links and a custom trigger (small to medium)
- Site: the header account menu is a bespoke card (hero with avatar, plan pill, wallet strip, badges, session line, link list with chevrons, tour button, sign out) in `header.component.html` lines 193-319 and about 900 lines of `header.component.scss`, drawn in a `tng-popover` through `appMenuPanel` (`shared/directives/menu-panel.directive.ts`).
- Library: `tng-profile-menu` (`tesserang/blocks`, `blocks/src/blocks-auth/profile-menu.ts`) has `#header` slot, `tngProfileCard`, `tngProfileFooter`, `items` with `icon`, `badge`, `danger`, `href`, sections, sign out. Missing: a router link per item (`href` only allows http/https/mailto/tel/relative URLs, so every click is a full page load), an item that runs a callback without being a link is covered by `itemSelected` (fine), a custom trigger (the site shows avatar plus a membership pill under it), and an `open` model/output.
- Proposed: `TngProfileMenuItem.link?: string | any[]` (router navigation), `#trigger` template (context `user`, `open`), `[(open)]`.
- Count: 1 place. Mostly "already possible" (section 2); these two additions remove the last reasons to keep `.uc-nav-*` and the popover wrapper.

#### G11. Header tool persistence keys and a link mode for the language switcher (small)
- Site: its own switchers (`shared/components/language-switcher`, `theme-switcher`, `font-size-switcher`, `color-mode-switcher`; about 886 lines in total with SCSS) store under `language`, `theme`, `fontSizePercent` (range 90 to 120) and `color_mode`; the language list is real `<a href hreflang>` links (`?lang=es`, `addressForLanguage`) plus a hidden `<nav class="lang-links">` so the server HTML and crawlers carry one address per language.
- Library: `tng-language-switcher` has `flag` per language (good) but no per-language `href`; the stored keys are fixed (`tng-language`, `tng-zoom`, `tng-brand`, `tng-mode`); `TngTextZoom` already has `min`/`max`/`step`.
- Proposed: `[hrefFor]="(key) => string"` on `tng-language-switcher` (renders anchors with `hreflang`, plus the hidden crawler list when set); `storageKey` input on `tng-language-switcher`, `tng-text-zoom`, `tng-theme-changer`, `tng-color-mode-switch` (or `provideTesserang({ storageKeys })`) so existing visitors keep their saved choice and the server-side reader (`?lang`, cookie) keeps working.
- Count: 4 local components, 1 header. Removes about 880 lines (TS+HTML+SCSS) and `ColorModeService` once G13 is done.

#### G12. Header search: compact trigger that expands over the bar (small)
- Site: `shared/components/nav-search` (420 lines TS, 90 SCSS) wraps `tng-search` with an icon button that opens the box across the header (on a phone across the whole bar) and a close button; results are built from the router config and menu data with server-less filtering.
- Library: `tng-search` (`src/lib/shell/search.ts`) has `items`, `query`, `filter`, `maxResults`, `minChars`, `navigate`, `(selected)`, groups, badge, description, icon, disabled rows. No collapsed/expandable mode, no `loading` state for server search.
- Proposed: `expandable = input(false)` (icon button, expands on click/`/`/Ctrl+K and returns on Escape/blur; on phones overlays the whole header), `loading` input, `(opened)`/`(closed)`.
- Count: 1 place. Removes `nav-search.component.html/.scss` and the open/close code; the route-to-item builder stays app code.

#### G13. A dark-mode hook for application stylesheets (large, the most important item for this area)
- Site: 225 files (307 blocks) write their dark design as `@media (prefers-color-scheme: dark) { ... }` (CLAUDE.md rule: "write dark blocks only as @media ... any other way will not follow the switcher"). To let a visitor force light or dark, `services/color-mode.service.ts` loops over every stylesheet and rewrites each media rule's `mediaText` (and watches `<head>` for new sheets). `index.html` sets `data-bs-theme` and `data-tng-mode` itself before first paint. 89 more rules in `styles-dark.scss` target `html[data-bs-theme="dark"]`.
- Library: dark tokens are applied by `:root[data-tng-mode='dark']` and, for `system`, by `@media (prefers-color-scheme: dark) { :root[data-tng-mode='system'] }` (`src/lib/theme/tokens.scss`); `TngTheme.set()` and `<tng-color-mode-switch>` drive it. The Sass mixin `tng-dark-tokens` is NOT in the published package (`node_modules/tesserang/tokens/tesserang.tokens.scss` is tokens only; `styles/` ships compiled CSS only), and the docs tell apps to target `:root[data-tng-mode='dark']`. An app that adopts `TngTheme` therefore has to rewrite 307 media blocks into two selectors each (forced dark, and system dark when mode is `system`) or keep its own rewriting hack.
- Proposed: ship a Sass partial `tesserang/styles/dark` exposing `@mixin tng-dark { ... }`, which emits `:root[data-tng-mode='dark'] & { ... }` and `@media (prefers-color-scheme: dark) { :root[data-tng-mode='system'] & { ... } }` (use `:host-context` equivalent for encapsulated component styles, or document `ViewEncapsulation`-safe form), plus a codemod in `schematics` that turns `@media (prefers-color-scheme: dark)` into `@include tng-dark`. Optionally a `TngTheme.resolved` signal (`'light'|'dark'`) for TS-side colours (the site's `ColorModeService.resolved()`; charts and `style=""` colours need it).
- Removes: `ColorModeService` and its stylesheet rewriting, the `data-bs-theme` mirror in `index.html`, most of `styles-dark.scss`.
- Size: large for the library only in the sense of a mixin plus a codemod and documentation; the 225-file rewrite is app work.

#### G14. A base layer (reboot) and typographic defaults (medium)
- Site: nothing in `styles.scss` sets body colour/background, link colour, heading weights and line height, `hr`, `code`, `img`, `label`, `button`, table defaults; they come from Bootstrap's reboot and `--bs-body-*` variables. `styles.scss` only adds a wide `margin: 0; padding: 0` reset (lines 60-130), the font, and `small { font-size: 12px; margin-left: 5px; font-style: italic }`. 554 `<h1>` to `<h6>` tags and 32 `<hr>` or similar exist in the templates.
- Library: `tesserang.css` holds tokens and control styles; `tesserang-layout.css` adds `box-sizing: border-box` and helpers only. No body colours, headings, links, `hr`, `code`, `kbd`, `blockquote`, `table`.
- Proposed: an opt-in `tesserang-base.css` (or `provideTesserang({ base: true })`) in `@layer tng-base`: body font/size/colour/background from tokens, `a` colour and hover with `--tng-primary`, heading scale (`h1..h6`, tokens `--tng-heading-*`), `hr`, `code`/`kbd`/`pre`, `img { max-width:100% }`, `[hidden]`, `button/input/select/textarea { font: inherit }`, `small`. In a layer so any unlayered app CSS wins (as already done for layout).
- It is the last Bootstrap dependency that is not a class: without it, removing `bootstrap.min.css` changes every page.

#### G15. Utilities missing from `tesserang-layout.css` (small)
- Site classes that Bootstrap supplies and the layout layer lacks: `fs-1..6` (2 uses), `lead` (1), `lh-*` (3 are local names, none needed), `text-warning/success/danger` exist; `rounded-left`-style side radii (1, probably a typo), `w-50/w-75`, `position-*` offsets, `float-*`, `visually-hidden-focusable` (0). Everything else counted below exists (`tng-me-2`, `tng-ms-auto`, `tng-d-flex`, `tng-items-center`, `tng-justify-between`, `tng-text-end`, `tng-text-muted`, `tng-w-100`, `tng-shadow-sm`, `tng-row`, `tng-col-md-6`, `tng-g-3`, `tng-container`).
- Proposed: `tng-fs-1..6`, `tng-lead`, `tng-w-25/50/75`, `tng-fw-light`, `tng-lh-1/sm/base/lg`, `tng-text-secondary`, `tng-opacity-*`. Minor, include only because the list is one-shot.
- Also: the layout CSS is a separate file (`tesserang-layout.css`) that `angular.json` does not load yet; the CSS-only helpers are not mentioned in `AGENTS.md` section 1. (docs note, not a code gap)

#### G16. Colour tokens that the site still reads from Bootstrap (small)
- Site: `var(--bs-*)` appears 2,638 times in 155 files (scss, ts, html). Mapped by `styles/bootstrap-map.json`: `--bs-secondary-color` 680, `--bs-border-color` 480, `--bs-body-color` 323, `--bs-body-bg` 297, `--bs-primary` 241, `--bs-tertiary-bg` 174, `--bs-danger` 133, `--bs-success` 79, `--bs-warning` 26, `--bs-info` 13, `--bs-warning-text-emphasis` 6, `--bs-success-text-emphasis` 1, `--bs-secondary-bg` 1, `--bs-body-font-family` 3, `--bs-secondary` 2.
- Not in the map and used: `--bs-primary-rgb`, `--bs-danger-rgb`, `--bs-success-rgb` (2 each, for `rgba(var(--x-rgb), .15)`), `--bs-tertiary-color` (1), `--bs-border-color-subtle` (2), `--bs-gray` (2), `--bs-gutter-y` (3). The rest (`--bs-alert-*` 18, `--bs-btn-*` 10, `--bs-table-*` 6, `--bs-tooltip-*` 2, `--bs-popover-header-color`) are inside Bootstrap component overrides that disappear with the component.
- Library tokens (`tokens.scss`, installed `tesserang.css`): no `*-rgb` triplets, no tertiary text, no subtle border, danger/success/warning are not re-tuned for dark (only the `*-emphasis` ones are), `--tng-info` exists only in dark in the mixin shown (it is also in the light list, checked in installed CSS).
- Proposed: add `--tng-primary-rgb`, `--tng-danger-rgb`, `--tng-success-rgb`, `--tng-warning-rgb`, `--tng-info-rgb`, `--tng-text-subtle`, `--tng-border-subtle`; a lighter dark-mode `--tng-danger`, `--tng-success`, `--tng-warning` for text and outline use on dark surfaces. The site currently hard-codes `#f1707d` for dark danger text in `styles-tesserang.scss` (`.gz-sev-danger`).
- Removes: the Bootstrap-variable half of the `styles-tesserang.scss` bridge (neutrals map) and a find-and-replace of 2,638 uses (app work, mapping exists).

#### G17. Overlay and sticky z-index tokens (small)
- Site: `header.component.scss` lines 26 and 75 use `z-index: 1060 !important` and `1070 !important`; `goezlaw-layout.component.scss` uses 1050 for banners; the library's own values are 40 (header), 25/30 (scrim, drawer), 1100 (status banner), 1200 (overlay panes), 1300 (dialogs). Two `!important` z-index overrides remain.
- Proposed: `--tng-z-header`, `--tng-z-drawer`, `--tng-z-sticky`, `--tng-z-overlay`, `--tng-z-dialog`, `--tng-z-toast` in `tokens.scss`, used by every component. (Already requested in `docs/FEEDBACK-goezlaw.md`, part B; included here so the list is complete.)

#### G18. Dark palette in one place (small, convenience)
- Site: `styles-tesserang.scss` redefines 8 dark tokens (`--tng-bg #0e1415`, surface, raised, border, border-strong, text, muted, primary, primary-hover, on-primary) because the library's dark palette is blue-navy (`#0a1220`), and 8 light brand tokens built with `color-mix` from `--theme-color`. `--theme-color` itself has 1,215 uses in 192 files (site token, not library).
- Library: works today by overriding CSS variables after the library sheet (what the site does). `TngTheme.setBrand(hex)` takes a plain hex and sets inline tokens on `:root`; there is no mode-specific token override and no neutral-hue knob.
- Proposed (optional): `provideTesserang({ palette: { light?: Partial<Tokens>, dark?: Partial<Tokens> } })` and `TngTheme.tokens(overrides, mode?)`; or one `--tng-neutral-hue` input to retint the dark greys. Without it the bridge file stays, at about 40 lines.

#### G19. Phone tooling inside the shell: header menus and the tour (small)
- Site: product tour `shared/components/tour` (124 TS + 36 HTML + SCSS) and `services/tour.service.ts` (steps with an icon for target-less steps, skip of steps whose target is missing, progress dots, a bottom sheet card on phones).
- Library: `tng-tour` has `target`, `title`, `content`, `placement`, `disableInteraction`, `nextLabel`, `missingTarget: 'skip'|'center'`, `closeOnMaskClick`, `(finished)`, `(skipped)`. Missing from the step type: `icon`; unverified (not found in `tour.ts`): a phone-width sheet layout and progress dots.
- Proposed: `TngTourStep.icon`, `progress="dots"|"text"`, and a documented narrow-screen behaviour.
- Count: 1 place (agency sign-in tour). Mostly adoptable (section 2).

---

### 2. Already possible, just not adopted

| Pattern | Count | Library component |
|---|---|---|
| Whole page frame on AdminLTE grid | 4 local components, 1 layout | `tng-app-shell`, `tng-header`, `tng-sidebar`, `tng-body`, `tng-footer` (after G1 for the sidebar-first look; the default `header-first` layout works today). Sidebar already has category headings, groups, `expandOnly`, `keepHeading`, single child collapse, `visible` predicate, `href`/`target`, `exact`, `badge`, `disabled`, `[(collapsed)]`, `persistKey`, `[(expanded)]`, 3-level nesting, route-active reveal and scroll, auto-close of hand opened groups on navigation, phone drawer with scrim and Escape. |
| OverlayScrollbars on the sidebar | 1 | Library sets thin themed native scrollbars (`styles/scrollbars.scss`); drop the CDN script and `OverlayScrollbarsGlobal` code. |
| Header switchers (colour mode, theme colour, text size, language) | 4 local components | `tng-color-mode-switch`, `tng-theme-changer`, `tng-text-zoom [min]="90" [max]="120"`, `tng-language-switcher` (has `flag`). Needs G11 only for the saved-key and `hreflang` parts. |
| Header search | 1 | `tng-search` already used inside `nav-search`; groups, badges, descriptions, disabled rows exist. |
| Page loader `app-loader` (full-screen dots) | 1 | `tng-block-ui [blocked] fullScreen` (`src/lib/block-ui`). |
| Impersonation banner, sessions notice, transition banner | 3 | `tng-status-banner` (severity, title, `[tngAction]`, dismissible with storage, countdown); needs G6 for the offset only. |
| Cookie notice on the home page | 1 (`pages/guest/home-page/home-page.component.html`) | `tng-cookie-consent` (position, categories, storage, version). |
| Skip link (`.skip-link` referenced in print rules) | 1 | `tng-skip-links`. |
| Account menu | 1 | `tng-profile-menu` with `#header`, `tngProfileCard`, `tngProfileFooter` (see G10 for router links). |
| Product tour | 1 | `tng-tour` (see G19). |
| Danger outline/text button (`gz-sev-danger`) | 30 uses in 21 files | `<button tng-button severity="danger" variant="outline">` (`TngButtonSeverity` includes `danger`; `button.scss` has `--sev-danger` for solid, outline and text). The `styles-tesserang.scss` comment saying severity has no danger is out of date; check dark contrast (G16). |
| Full width button (`gz-fluid`) | 4 uses in 3 files | `block` input on `tng-button`. |
| Brand tokens from `--theme-color` (8 hand built tokens) | 1 bridge | `inject(TngTheme).setBrand(hex)` derives them; the site's theme switcher can call it next to `--theme-color`. Not verified against the site's dark primary rule. |
| Flag SVGs copied from `flag-icons` | 6 files, `angular.json` assets entry | `TngLanguage.flag` with `tesseraFlagUrl`, and the sets under `tesserang-icons/sets/flags`. |
| Bootstrap grid | 171 `col-*` uses and 21 `row` in 12 files; `container` 9 in 6 files; `g-3` 19 | `tng-row`, `tng-col-sm-12`, `tng-col-md-6`, `tng-container`, `tng-g-3` from `tesserang-layout.css` (not in `angular.json` yet), or `tng-auto-grid`. Same breakpoints (576/768/992/1200/1400). |
| Spacing and flex utilities | `me-2` 130, `me-1` 28, `mb-0` 23, `mt-2` 22, `mb-2` 13, `mt-3` 11, `mt-1` 9, `ms-auto` 9 (273 spacing tokens in 74 files); `p*` 17 in 10 files; `gap-*` 25 in 8 files; `d-*` 52 in 12 files; `flex-*` 14; `justify/align` 18 | `tng-m*-N` (steps 0 to 5 equal Bootstrap's 0, .25, .5, 1, 1.5, 3 rem), `tng-gap-N`, `tng-d-*` (with `-sm/-md/-lg/-xl/-xxl`), `tng-flex-*`, `tng-items-*`, `tng-justify-*`. |
| Text and colour utilities | `text-muted` 75, `text-end` 38, `text-center` 31, `text-danger` 18, `text-nowrap` 5, `text-warning` 4, `text-success` 2, `text-truncate` 1 (174 in 19 files); `fw-semibold` 11, `fw-normal` 2, `small` 42 (class), `fs-4` 2; `bg-body` 1, `bg-light` 1; `shadow-sm` 8, `border-0` 4, `shadow` 1; `w-100` 28; `visually-hidden` 2, `sr-only` 1 | `tng-text-muted`, `tng-text-end`, `tng-text-center`, `tng-text-danger`, `tng-text-nowrap`, `tng-text-truncate`, `tng-fw-semibold`, `tng-text-sm`, `tng-bg-body`, `tng-shadow-sm`, `tng-border-0`, `tng-w-100`, `tng-visually-hidden`. |
| Bootstrap components still named in templates | `btn` 9 (6 files) and `btn-primary` 4 (2 files), `card`/`card-body`/`card-header`/`card-footer`/`card-title` 29 (6 files, mostly `admin-email-builder`, `misc-payment`), `form-control` 23 (10 files), `form-select` 2 (2 files), `form-label` 7 (1 file), `dropdown`/`dropdown-menu`/`dropdown-item` 11 (5 header switcher files), `nav`/`nav-item`/`nav-link`/`navbar` 36 (header and sidebar, AdminLTE), `is-invalid` 5 | `tng-button`, `tng-card`, `tngInputText`/`tngTextarea`, `tng-select`, `<label>` or `tng-float-label`, `tng-popover` + `tng-menu`, `tng-sidebar`/`tng-menubar`. Zero uses of `.badge`, `.alert`, `.modal`, `.list-group`, `.progress`, `.spinner-*`, `.accordion`, `.collapse`, `.tooltip`, `.breadcrumb`, `.pagination`, `.offcanvas`, `.toast`, `form-check`, `input-group` as classes in templates (the original migration removed them). |
| Plain `<table>` | 70 tags in 51 files; 37 already carry `tngTable`, 22 files do not (for example `pricing`, `receipt`, `ledger-payments`, `event-registrations`, `financial-relief-checker`, `insolvency-analyzer`) | `table[tngTable]` with `tng-table--striped/--compact/--stack/--cards/--bare/--sticky` modifiers. |
| App-side `--bs-*` variables | 2,638 uses in 155 files | Replace with `--tng-*` using `styles/bootstrap-map.json` (see G16 for the few unmapped). |
| `--theme-color` | 1,215 uses in 192 files | Site token for the brand; could become `--tng-primary` (app decision, not a library gap). |

---

### 3. Not a library matter

- Google Fonts "Chivo" (preconnect, preload, noscript in `index.html`): font loading is the app's; the library only reads `--tng-font`.
- Inline scripts in `index.html` (colour mode before first paint, `data-cookie-answered` flag, per-host manifest and apple-touch-icon switch for `infra.`/`logs.`, async style arming for a nonce-based CSP): app and hosting specifics; the first one shrinks if G13 lands.
- `bi.json` preload and the `/tng-icons` asset mapping: setup the library's own docs prescribe.
- Quill (`quill`, `ngx-quill`, `quill.snow.css` in `angular.json`, 1 page, `admin-email-builder`): editor concern for another area (library has `tng-rich-text-editor` and `tng-email-builder`).
- `@microsoft/signalr` (2 files), `google-libphonenumber` (1 file, `custom-inputs/phone-number`), `@angx/ngx-chart-kit` (6 files) and `@angx/ngx-easy-captcha` (4 files), `@angular/cdk` (2 files, `input-text`, `password`), `chart.js` colours in `user-dashboard.component.scss`: server/transport or the owner's own libraries that `tesserang/chart` and `tesserang/captcha` wrap; covered by other areas.
- `shared/components/test-banner` (editable test-notification target) and `demo-ribbon`: product features of the test and demo sites.
- Route-based sidebar visibility (`GUEST_ROUTES`, `FULL_HEIGHT_ROUTES` in `goezlaw-layout.component.ts`), permission filtering and the "fold services into one group for administrators" logic in `sidebar.component.ts`: business rules; the library's `visible` predicate and `[(expanded)]` fit them, the rules stay app code.
- `sidebar-data.ts` (527 lines of menu data) and the breadcrumb builder (`breadcrumbs.component.ts`, already on `tng-breadcrumb`): app data.
- `.row.g-3 { row-gap: +10px }`, the global `small { ... }` override and `cursor: pointer` on `a` in `styles.scss`: site look rules, to be rewritten once the Bootstrap classes are gone.
- Bridge parts that are plain app choices: brand/neutral token values in `styles-tesserang.scss`, phone and country flag chips, timeline marker ripple, dialog header chip wrapping (`.modal-header-inner`). They are the site's own design, not missing library features (the dark palette convenience is G18).

---

### Summary of what would let the site drop each dependency

| Dependency | Needs from the library | Notes |
|---|---|---|
| AdminLTE CSS (299 KB, includes a second Bootstrap) and JS (18 KB), vendored in `public/assets/admin-lte` | G1, G2, G3, G4, G5, G8 | The remaining AdminLTE-only behaviour is fullscreen (G8). |
| OverlayScrollbars (CDN) | none | Adopt the library's scrollbars. |
| Bootstrap CSS (232 KB) | G14 (base layer), G15, G16, G17, G13 (dark hook) | Class usage is already small; the blockers are the reboot defaults, 2,638 `--bs-*` reads and 307 dark blocks. |
| Local header tools and notification panel | G9, G10, G11, G12 | About 2,000 lines of TS/HTML/SCSS. |
| `ColorModeService` media rewrite | G13 | Largest structural change. |


# PART B

## Gap audit 2: forms and inputs (GoEzLaw client)

Client: `D:\Projects\lawoffice\goezlaw-new\goezlaw\ClientApp\src\app` (239 `.html` templates). Library truth: `D:\Projects\npm-libraries\tesserang` (source 22.0.4; installed copy 22.0.3). Read-only audit; counts come from regex scans of the templates (multi-line tags included). "Native" means a plain `<input>`, `<select>` or `<textarea>`; `tngInputText` or `tngTextarea` on a native element is the library's own pattern and is not counted as a gap.

Headline: the client is already about 90 percent on the library (`tngInputText` on 289 text inputs and 49 textareas, `tng-select` 148, `tng-checkbox` 77, `tng-input-number` 27, `tng-currency-input` 14, `tng-datepicker` 10). The real gaps are few, and most are in how fields are composed (label, hint, error), not in single controls.

### 1. Gaps: the library lacks something

#### G1. Form field wrapper (label, required mark, hint, error text, valid and invalid state)
- Today: every field is assembled by hand. 788 `<label` tags in 121 files, 175 `class="field"` wrappers in 22 files (plus `bq-field`, `auth-field`, `cc-field`, `eb-field`, `lg-*` families), 265 hint-style elements in 81 files, 129 error-style elements in 54 files, 52 `<form>` in 36 files, 5 `req-star` spans. The local `app-validation-error` (error "pill" with a switch over `required`, `email`, `pattern`, `minlength`, `unique` and so on, mapped to i18n keys) is used by the 8 `custom-inputs` wrappers (`input-text`, `password`, `email-input`, `file-input`, `generic-select`, `social-security`, `country-select`, `phone-number`), and each of those wrappers repeats the same `tng-float-label` + `tng-input-group` + `<label>` + required star + `app-validation-error` + hand-made `input-valid` / `input-invalid` classes (green and red border and label colour). Bootstrap `form-control` still sits in 26 places (11 files), `form-select` 4, `form-label` 7, `is-invalid` 5, `input-group` 42 (12 files), `fieldset` 11 (9 files), `legend` 10.
- Examples: `shared/components/validation-error/validation-error.component.html`, `shared/components/custom-inputs/input-text/input-text.component.html`, `.../password/password.component.html`, `shared/components/intake-form/intake-fields.component.html`, `shared/components/bankruptcy-questionnaire/bankruptcy-questionnaire.component.html`, `pages/guest/make-payment/credit-card-payment/credit-card-payment.component.html`.
- Library lacks: no field wrapper. Checked: `float-label`, `ifta-label`, `icon-field`, `input-group`, `fieldset` (selectors `tng-float-label`, `tng-ifta-label`, `tng-icon-field`, `tng-input-group`, `tng-fieldset`) and the whole selector list in `ai/manifest.json`; nothing takes a label plus hint plus error. Controls only have `[invalid]`; there is no `valid` (success) state on `tngInputText`, `tng-float-label` or `tng-input-group`. `tng-form-builder` renders a whole form from a schema but is not a reusable wrapper. `tng-form-wizard` (see section 2) has per-step validation but no field layout.
- Proposed API: `<tng-form-field [label]="..." [hint]="..." [required]="true" [control]="ctrl" [labelVariant]="'over' | 'in' | 'on' | 'top'"> <input tngInputText ... /> </tng-form-field>`. Behaviour: generates the id and wires `for`, `aria-describedby`, `aria-invalid`, `aria-required`; shows the error after touched or dirty (`[showErrorOn]="'touched' | 'dirty' | 'submitted'"`); error text from a provider `provideTngValidationMessages({ required: 'key', email: 'key', minlength: 'key {requiredLength}' })` resolved through `TngI18n`, with a `[messages]` override and `[error]` (a string for server errors); `[valid]` or `showValid` for the success state; slots `tngFieldPrefix`, `tngFieldSuffix` (the icon addon), `tngFieldHint`; also a `tngFieldGroup` or form-level `[submitted]` input so one `novalidate` form can reveal all errors. Add `valid` input to `tngInputText`, `tng-input-group` and the select family for the success border.
- Size: large (new component plus a validation-message provider; the `valid` state is small).
- Would remove: `app-validation-error` and its scss, most of the 8 `custom-inputs` wrapper templates (they shrink to a `ControlValueAccessor` that is no longer needed at all for plain text, email, password and select), the `.field` / `bq-field` / `auth-field` / `cc-field` label-and-error CSS families, 26 `form-control` and 5 `is-invalid` Bootstrap uses, the `req-star` markup.

#### G2. File picker without a visible drop zone, and a drop-target directive
- Today: 18 native `<input type="file">` in 15 files (most `hidden`, opened by a button or a `<label>`) plus 1 inside the local `file-input` wrapper (that wrapper, `app-file-input`, has 0 uses: dead code). 8 uses of the local `appFileDrop` directive in 8 files add the drag-over class and extension filter (`shared/directives/file-drop.directive.ts`, 66 lines). The library's `tng-file-upload` is used only 2 times (`pages/guest/case-upload`, `pages/guest/tax-debt-upload`) plus `tng-file-manager` once.
- Examples: `pages/user/immigration/immigration-intake/immigration-intake.component.html` (one slot per required document), `liquor-intake`, `liquor-prepare`, `business-sale-intake` (same slot pattern, 4 files), `immigration-chat` (3 inputs, an attach button and a drop target on the whole input row), `law-matters/law-matter-detail/law-documents.component.html`, `user-profile` (logo drop card), `issue-detail`, `issue-list`, `financial-check` (2 inputs with `capture="environment"`), `insolvency-analyzer` and `tax-debt-analyzer` (PDF upload button), `divorce-list` (bypass file), `translation-result`, `admin-document-settings`.
- Library lacks: `tng-file-upload` (checked `file-upload/file-upload.ts`, `ai/components/chips-upload.md`) always draws its own box with the "Drag and drop files here, or [Choose]" prompt and the file list. It has `accept`, `multiple`, `capture`, `maxFileSize`, `maxFiles`, `uploadHandler`, `autoUpload`, `pasteFiles` and the `#item` template, which cover the rules. Missing: (a) a compact "button only" look (no zone, no list) for a single slot or an attach icon; (b) a headless trigger so any button can open the picker; (c) a drop-target directive for an arbitrary element (a card, the chat input row) with the drag-over class and `accept` filtering. No other selector in the library does this (`dragover` appears only in `file-upload` and `order-list`).
- Proposed API: `<tng-file-upload variant="button" [accept] [multiple] [capture] [busy]="uploading()" (selected)="..."> Upload </tng-file-upload>` (variant `zone | button | inline`); directive `<button tngFilePicker [accept] [multiple] [capture] (filesPicked)="..."> ` (creates and clicks a hidden input, no template input needed); directive `<div tngFileDrop [accept] [disabled] [multiple] (filesDropped)="..." >` adding `.tng-file-drop--over` and an optional `[overlay]` hint text; shared validation output `(rejected)` like the zone.
- Size: medium (one variant plus two small directives; they can share the zone's validation code).
- Would remove: `FileDropDirective`, the 15 files of hidden `<input type="file">` plumbing (`#fileInput.click()`, `(change)` handlers reading `event.target.files`), the unused `app-file-input` component, local drag-over CSS (`.ask-drop`, `.doc-drop`, `.drag-over`, `.bypass-file-input`, `.pf-logo-input`).

#### G3. Masked secret field with show and hide (SSN)
- Today: SSN boxes are a native `<input [type]="show ? 'text' : 'password'" inputmode="numeric" maxlength="11">` with a local show or hide button, in 3 places of `pages/guest/client-intake/client-intake-public.component.html` (lines 206, 415, 636) and `shared/components/bankruptcy-questionnaire/bankruptcy-questionnaire.component.html:67`. The one place that uses `tng-input-mask` (`shared/components/custom-inputs/social-security`, mask `999-99-9999`) has no reveal toggle.
- Library lacks: `tng-input-mask` (`input-mask/input-mask.ts`) has `mask`, `slotChar`, `autoClear`, `unmask`, `fluid`, `invalid`, outputs `completed`, `focused`, `blurred`, `changed`, but no `toggleMask` or `masked` option; `tng-password` has `toggleMask` but no pattern mask.
- Proposed API: on `tng-input-mask`, `[secret]="true"` (shows dots, keeps the mask format while revealed) or `[toggleMask]="true"` with `showLabel` / `hideLabel` like `tng-password`; `[(revealed)]` model so a page can reveal programmatically.
- Size: small (an option).
- Would remove: 4 hand-made reveal inputs and their `showSsn` state, the `bq-pw` / `bq-toggle` CSS, `maxlength=11` plumbing; the dashes-in-9-digit-box bug class goes away with `unmask`.

#### G4. Sanitise-and-limit input directive (digits only with a cap, title case)
- Today: `appDigitsOnly="9"` (A-Number, SSN, 8 uses in 5 files: `immigration-clients`, `immigration-intake`, `intake-fields` x2) strips non-digits on every `input` event and caps the length; `appTitleCase` (blur, 1 use via `app-input-text [titleCase]`, 18 `app-address-input` uses) title-cases names.
- Library lacks: `tngKeyFilter` (`key-filter/key-filter.ts`, presets `int num alpha alphanum hex`, or a RegExp) blocks keys and cleans paste and drop, but: the `int` preset allows `-`; it does not cap length (native `maxlength` does that for typing, but paste is cut by the browser only after the clean step, which is fine); it does not clean autofill or programmatic value writes (it listens to `beforeinput`, `paste`, `drop` only). There is no text-transform directive.
- Already possible for digits: `<input tngInputText [tngKeyFilter]="/\d/" maxlength="9">` (a RegExp). Only autofill with dashes would slip through (the old directive handled it); that is the one real digits gap.
- Proposed API: `tngKeyFilter` option `[tngKeyFilterSanitize]="true"` (also clean on `input`, so autofill is covered), and `[tngKeyFilterMax]`; new `tngTextCase="title" | "upper" | "lower" | "sentence"` with `[tngTextCaseOn]="'blur' | 'input'"` for names and codes (`autocapitalize="characters"` voucher codes are the second use).
- Size: small (option) and small (one directive).
- Would remove: `digits-only.directive.ts`, `title-case-input.directive.ts`, and the `titleCase`, `regex` plumbing of `app-input-text`.

#### G5. Bundled flag artwork
- Today: `flag-icons` (package.json) is not used at all in code; `angular.json` only copies `node_modules/flag-icons/flags/4x3` to `assets/flags`. The site draws flags as `/assets/flags/<iso>.svg` through `[flagUrl]` on `tng-phone-input` (`phone-number.component.ts:136`), a `.gz-flag` CSS mask span in `country-select` (2 templates) and `language-switcher` (1). 3 components, 1 asset glob, 1 npm dependency.
- Library lacks: `tng-phone-input` offers `flagUrl` and a `tngPhoneFlag` slot; otherwise emoji, or a two-letter chip where the OS draws no flag emoji (Windows). `tesserang-icons` has no flag set (checked `projects/tesserang-icons/src`: `icon-aliases.ts`, `provide.ts`, `tessera-icons.ts`). No `tng-flag` component.
- Proposed API: `<tng-flag code="us" [size]="16" [ratio]="'4x3' | '1x1'" />` fed by an optional `provideTesseraFlags()` that loads SVGs lazily like the icon sets; `tng-phone-input` and `tng-select` option templates use it by default when provided (`flags="svg"` input); `TngCountrySelect`-style helper is not needed.
- Size: medium (asset set plus a small component).
- Would remove: the `flag-icons` dependency and `angular.json` asset glob, `.gz-flag` CSS (country-select, language-switcher, `styles-tesserang.scss` chip rule), the local `flagUrl` function.

#### G6. Phone: strict validity and parsing of saved numbers (library is plausibility-only)
- Today: `google-libphonenumber` is imported in exactly 1 file (`shared/components/custom-inputs/phone-number/phone-number.component.ts`) for: parsing a saved number into region plus E.164, `isValidNumberForRegion`, `AsYouTypeFormatter` to rebuild the text, and the dial code. `app-phone-number` is used 6 times in 4 files (`signup`, `divorce-party`, `property-booking`, `user-profile`); 20 other `type="tel"` fields are `tngInputText` or bare (6 bare: `intake-fields` x2, `bankruptcy-questionnaire`, `plaud-device-order`, `test-banner`) and are not phone controls at all.
- Library lacks: the phone input itself exists (`tng-phone-input`, 1 direct use, wrapped once by the site): country picker with search, `preferredCountries`, `country` model, `valueType` `e164 | object`, as-you-type grouping, `formatted`, `valid`, `blurred`, `autoDetect`. Checked `phone-input/phone-input.ts` and `phone-data.ts`: validity is digit-count plausibility ("min", "max", trunk prefix); the docs say it cannot tell whether a number is assigned. There is no hook for a stricter check, and the value has no leading-digit rules (for example US area codes cannot start with 0 or 1).
- Proposed API: `[validator]="(value: TngPhoneValue) => boolean | string"` input (or `[strictRules]="true"` with a small per-country leading-digit table for US and Canada); everything else is already there.
- Size: small (an option).
- Would remove: the `google-libphonenumber` dependency (about 500 kB of metadata in the client bundle if not lazy) and the ~100 lines of parse, format and validate code in the wrapper. If plausibility validation is accepted by the owner, nothing is missing and the wrapper can go with `[(ngModel)]` directly; the wrapper's other job (the `IPhoneNumber` form group with `countryId`, `dialCode`, `isWhatsAppEnabled`) is site data shape, not a library matter.

#### G7. Card payment form: holder name, billing fields, auto-advance
- Today (after `card-js` was removed): `pages/guest/make-payment/credit-card-payment/credit-card-payment.component.{html,ts,scss}` (123 + 207 + 209 lines) plus `shared/helper/card-rules.ts` (143 lines: brand detection, grouping, Luhn, expiry parse and format, CVC length). Six native text inputs: number, holder name, expiry, CVC, billing address, ZIP, each with a local `.cc-field` label, leading icon, brand icon, error paragraph, caret-preserving formatter and focus auto-advance (number to name to expiry to CVC).
- Library has: `tng-card-input` (import `TngCardInput` from `tesserang/payments`; also `tng-iban-input`, `tng-vat-input`): number grouped by scheme, scheme badge, Luhn, expiry `MM/YY` rejecting past dates, CVC length by scheme, autofill hints `cc-number`, `cc-exp`, `cc-csc`, `acceptedBrands` row, `messages`, `name` prefix, `tngSize`, validator reporting `{ card: { number, expiry, cvc } }`. Checked `payments/src/payment-inputs/payment-inputs.ts` and `ai/components/payment-inputs.md`. This replaces `card-rules.ts` and three of the six inputs today (not yet adopted: see section 2).
- Library lacks: a cardholder name field (`autocomplete="cc-name"`), billing address and ZIP, auto-advance between the three fields (no focus-advance code in the source), a four-digit-year expiry (`MM/YYYY`; the site sends year to the gateway). Billing address and ZIP can simply be two `tngInputText` boxes next to it.
- Proposed API: `showHolder` (adds the name field, value `{ holder }`), `autoAdvance` (default on), `expiryFormat="MM/YY" | "MM/YYYY"`, optional `showBillingZip` (value `{ zip }`, `autocomplete="billing postal-code"`, a postal-code check for US and any).
- Size: small to medium (options on an existing component).
- Would remove: `card-rules.ts` and its spec, about 330 lines of the local payment component, the `.cc-*` CSS.

#### G8. Rich text editor still on Quill
- Today: `ngx-quill` and `quill` for 1 editor: `pages/user/admin/email-builder/admin-email-builder.component.html:308` (`<quill-editor formControlName="body" [modules] [customOptions]>`), with `quill.snow.css` in `angular.json`.
- Library has: `tng-rich-text-editor` (`ai/components/rich-text-editor.md`: WYSIWYG with tables, images, links, clean paste; `tesserang/editors`) and `tng-email-builder`. Not adopted. I did not compare its toolbar and output format with the Quill modules in use (`quillModules`, `quillOptions` in the `.ts`); that is the one thing to verify before swapping, and the missing feature, if any, is unknown.
- Size: not a gap until checked. Listed so the coordinator can decide; belongs to the other area audit if one covers editors.
- Would remove: `ngx-quill`, `quill`, the `quill.snow.css` style entry.

#### G9. Small items with a library hook but a missing option (all small)
- **Select with translated string options** (`app-string-select`, 6 uses in 4 files, 68 lines): `tng-select` has `emptyValue`, `showClear`, `placeholder` (so the '' model is possible), but `optionLabel` is only a field name (`list-utils.ts optionLabelOf`), so string options that need a translation prefix or a function need two `ng-template`s (`#item` and `#selectedItem`). Proposed: `[optionLabelFn]="(o) => string"` and `optionLabelPrefix="key.prefix."` (looked up through `TngI18n`, also used by filtering). Removes `string-select` and the `labelPrefix` helper pattern.
- **Native select as a page-size picker** (16 bare native `<select>` in 11 files: `ledger-payments`, `payment-history`, `messages-received` page-size; `logs/*` status and sort; `agency-list` sort; `immigration-*` chooseMatter): `tng-paginator` already has `rowsPerPageOptions`; the local `app-mini-pager` (`shared/components/mini-pager`) is a separate pager used with a native select. Nothing missing for the logs and filters (`tng-select` does it); listed in section 2.
- **Search box with a clear button** (13 `type="search"`, 10 on `tngInputText`; 4 files hand-draw a `.search-clear` button: `ledger-payments`, `bankruptcy-list`, `corporation-list`, `divorce-list`): `tng-clearable` exists (0 uses). Nothing missing.
- **Copy field** (3 read-only URL inputs with select-on-focus: `admin-property-settings` x2, `case-status-link-dialog`): `tng-copy-button` exists (8 uses elsewhere). Nothing missing.
- **Date input in the middle of a sentence**: no gap, see section 4 (iso-date-field).

### 2. Already possible, just not adopted

| Pattern today | Count | Library component to use |
|---|---|---|
| Native `<input type="number">` (18 with Bootstrap `form-control`, 12 bare, 17 with `tngInputText`) | 47 inputs, about 20 files (`admin-events`, `billing-settings` x7, `law-messaging-admin` x6, `admin-property-settings` x4, `referrals` x2, `intake-fields` x4, `financial-check`, `childcare-config`) | `tng-input-number` (`min`, `max`, `step`, `minFractionDigits`, `maxFractionDigits`, `suffix` for percent) or `tng-currency-input` for money; the library has 27 and 14 uses already |
| Native `<input type="date">`, `datetime-local`, `time` | 8 bare + 7 `tngInputText` date, 2 datetime-local, 2 time = 19 inputs in 9 files (`logs/*`, `law-calendar`, `law-billing`, `dactiscan-appointments`) | `tng-datepicker valueType="string"` (see section 4: gives the same `yyyy-MM-dd` strings) or `tng-time-picker valueType="string"` |
| Native `<input type="checkbox">` | 12 in 7 files (`admin-events`, `immigration-chat` consent x2, `law-calendar`, `divorce-list`, `membership`, `app-logs` column picker, `membership-plans`) | `tng-checkbox` (77 uses elsewhere); the 2 `membership` and `app-logs` ones are in lists, `tng-listbox` or `tng-checkbox` |
| Native `<input type="radio">` | 3 in 2 files (`public-divorce` type chooser, `agency-merge` keep-this-one) | `tng-radio-button` (12 uses), or `tng-choice-card` / `tng-select-button` for the chooser look |
| Native `<input type="range">` | 1 (`admin-email-builder:279`, image width) | `tng-slider` (`ai/components/slider.md`) |
| Native `<select>` | 16 bare + 2 Bootstrap `form-select` = 18 in 13 files | `tng-select` (148 uses); page size: `tng-paginator [rowsPerPageOptions]` |
| Credit card number, expiry, CVC | 3 of the 6 inputs in `credit-card-payment`; `card-rules.ts` | `tng-card-input` from `tesserang/payments` (gaps in G7) |
| Bare text, email, tel, url and textarea inputs without `tngInputText` | 51 text + 4 email + 6 tel + 4 url + 8 textarea (about 73 inputs, 26 files: `admin-property-settings` 9, `intake-fields` 9, `bankruptcy-questionnaire` 7, `plaud-device-order` 7, `credit-card-payment` 6, `home-page` contact form 4, `app-logs` filters, `admin-events`, `client-intake-public`, `coupon-box`, `voucher-box`, `two-factor-replace`, `sql-console`, `test-banner`) | add `tngInputText` or `tngTextarea` (with `tngSize`, `invalid`, `fluid`); `tng-password` for the 5 bare password boxes (`sql-console`, `two-factor-replace`, `client-intake` SSN reveal). 4 hidden honeypot inputs stay native |
| Phone entered as free text | 20 `type="tel"` fields (`intake-fields`, `client-intake-public`, `contact-dialog`, `dactiscan-booking`, `plaud-device-order`, `test-banner`) against 6 `app-phone-number` uses | `tng-phone-input` (already wrapped once); only matters if E.164 is wanted there |
| 2-factor and recovery code box | `login.component.html:32` (text, up to 14 chars: 6-digit code or a recovery code) | `tng-input-otp` handles the 6-digit code (`length`, `integerOnly`); the recovery path needs a plain text input, so keep a toggle between the two, or `tng-otp-verify` (`tesserang/blocks`, `ai/components/auth-blocks.md`) |
| Quantity buttons (minus, number, plus) | 2: `event-booking` and `launch-event` (`.eb-stepper`, `.ev-stepper`) | `tng-quantity-stepper` |
| Multi-step flows | local step lists in `event-booking`, `launch-event`, `public-divorce`, `immigration-intake` and 3 more (autosave status line: 5 files: `immigration-intake`, `liquor-intake`, `liquor-prepare`, `business-sale-intake`, `public-divorce`) | `tng-stepper` is used once (`signup`); `tng-form-wizard` with `tng-autosave-indicator` (`tesserang/forms`; per-step validation, draft autosave and the saved / saving / error status) would replace the 5 hand-made `autosave--<state>` blocks |
| Local pager beside a native select | `app-mini-pager` in 3 pages | `tng-paginator` (31 uses already) |
| Search box with hand-drawn clear button | 4 files | `tng-clearable` around the input, or `tng-search` (already used in `nav-search`) |
| Read-only URL with select-on-focus | 3 | `tng-copy-button` beside a read-only `tngInputText` |
| Dynamic field renderer | `shared/components/intake-form` (types: text, textarea, date, choice, country, checklist, number, email, phone, file, address, group, year, money) and `bankruptcy-questionnaire` | `tng-form-builder` renders a form from a JSON schema; it would only replace the template, not the answer-model logic, and needs checking against the site's rules (conditional fields, repeating groups) |
| Local menu keyboard directive `appMenuPanel` | 9 uses in 6 files | `tng-popover [menu]="true" [closeOnItemClick]="true"` (`popover/popover.ts`: arrow keys, Home, End, Tab closes; focus returns to the trigger) |
| Signature, rating, tag or chip input, address autocomplete | 0 today | Nothing to adopt now: `tng-signature-pad`, `tng-rating`, `tng-tag-input` / `tng-chips`, `tng-address-autocomplete` exist if needed (the site's ZIP-driven city and county lookup is its own database, not a provider) |

### 3. Not a library matter

- `@angx/ngx-easy-captcha` (and `app-goezlaw-captcha` wrapper, 7 mentions in 6 files): the owner's own package; note only. The library also ships a `captcha` entry point (`tesserang/captcha`, `ai/components/captcha.md`), not examined here.
- Honeypot `<input name="website" tabindex="-1">` (4 files: `client-intake-public`, `dactiscan-booking`, `event-booking`, `launch-event`): bot trap, must stay a hidden native input.
- `app-phone-number` form shape (`IPhoneNumber`: `countryId`, `dialCode`, `isWhatsAppEnabled`, `number`): GoEzLaw data model.
- `app-address-input`, `app-city-select`, `app-county-select`, `app-state-select`, `app-country-select`, `app-gender-select`, `app-intake-address`, `app-intake-country`: GoEzLaw data and rules (ZIP-driven lookups against its own API); they already sit on `tng-select`. They will shrink if G1 lands.
- `shared/helper/iso-date.ts`: string-to-Date converters stay for API payloads and query strings (see section 4).
- `google-libphonenumber` stays only if the owner wants strict validation and rejects G6.
- Card data handling and the gateway call (Authorize.Net, server side): site logic. The component docs say send card data to the provider and never to your own server; that is a payment-architecture question for the site.
- Local `file-manager-tng`, `file-viewer-dialog`: wrappers over `tng-file-manager` and `tng-file-preview`, belong to the files audit.

### 4. The four local wrapper components

| Local code | Size and uses | Library option in the newest source that makes it unnecessary | Still missing |
|---|---|---|---|
| `shared/components/iso-date-field` (`app-iso-date-field`) | 98 lines; 88 uses in 39 files | `tng-datepicker` `valueType="string"` writes `yyyy-MM-dd`, with `showTime` `yyyy-MM-ddTHH:mm`, with `timeOnly` `HH:mm`; `emptyValue=''` gives the native "empty string" behaviour; `min` and `max` take `Date | string`; `dateFormat="mm/dd/yy"`, `hourFormat=12`, `locale`, `size`, `inputId`, `ariaLabel`, `placeholder`, `invalid`, `disabled`, `fluid`, `opened` / `closed` outputs; `typedOutOfRange="accept"` keeps a typed out-of-range date for the form's validator. `tng-time-picker valueType="string"` does the time case (`datepicker/datepicker.ts` lines 541-553, `time-picker/time-picker.ts` line 178). | Nothing found. To verify when swapping: (a) a stored value with extra parts ("2026-05-06T00:00:00") must display but not be rewritten (the library reads leniently through `parseLocal` and only emits when the user changes it; a test is cheap); (b) the old field marks touched on open and close, the library calls `onTouched` on blur and on panel close (line 808), same effect; (c) date-only panel closes after a pick (the wrapper calls `close(false)`): confirm the default. If (a) fails it becomes a small option `lenientRead`. |
| `shared/components/string-select` (`app-string-select`) | 68 lines; 6 uses in 4 files | `tng-select [options]="strings" emptyValue="" [showClear]="true" [placeholder]` with `#item` and `#selectedItem` templates already gives the '' model and a clear button. | A label rule for string options (translation prefix or function): `optionLabel` is only a field path (`common/list-utils.ts`). Proposed `optionLabelFn` / `optionLabelPrefix` (G9). |
| `shared/directives/menu-panel.directive.ts` (`appMenuPanel`) | 64 lines; 9 uses in 6 files | `tng-popover [menu]="true" [closeOnItemClick]="true"` (`popover/popover.ts` lines 82-86: `role="menu"`, arrows, Home, End, Tab closes, item click closes, links, buttons and `role="menuitem"`). | Nothing found. One detail to check: the local directive also moves focus into the menu from the panel container on ArrowDown; the library does this via `autoFocus` (default true). |
| `shared/helper/iso-date.ts` | 70 lines (+ spec); used only by `iso-date-field` and `admin-email-builder` | Not needed for the picker once `valueType="string"` is used. | Stays for the one other caller (`admin-email-builder`) and for API payloads; not a library matter. |

### 5. Summary table of counts used above

- Native `<input>`/`<select>`/`<textarea>` total in templates: input 581 tags, select 20, textarea 62 (the first scan counted `tngT` pipes as library hits; the strict scan counts `tngInputText` / `tngTextarea` only).
- Not on `tngInputText` or `tngTextarea`: text 51 bare plus 3 Bootstrap, email 4, tel 6, url 4, search 3, number 30, password 5, date 8, datetime-local 2, file 18, checkbox 12, radio 3, range 1, hidden 1, select 18, textarea 8.
- OTP/code inputs: 1 `tng-input-otp` (in `app-otp-input`, 2 uses) plus the login 2FA native box. Masked inputs: 1 `tng-input-mask` (SSN); money 14 `tng-currency-input`; ZIP, EIN and card number are plain text (ZIP in `credit-card-payment`, `plaud-device-order`, `address-input` as `app-input-text`). No color inputs, no canvas, no signature pads, no rating, no tag or chip inputs, no address autocomplete in the client.
- Wrappers: `app-input-text` 40 uses in 11 files, `app-address-input` 18 in 9, `app-iso-date-field` 88 in 39, `app-generic-select` 10 in 7, `app-date-select` 6, `app-phone-number` 6 in 4, `app-password` 5 in 3, `app-string-select` 6 in 4, `app-social-security` 2, `app-otp-input` 2, `app-email-input` 2, `app-generic-checkbox` 4, `app-generic-radio` 1, `app-file-input` 0.
- Largest gaps in order: G1 form field wrapper (large), G2 file picker variant and drop directive (medium), G5 flag artwork (medium), G7 card holder and billing extras (small to medium), G3 masked secret, G4 key-filter sanitise and text-case, G6 phone strict validator, G9 select label rule (all small). Most of the rest is adoption of existing components.


# PART C

## Gap audit 3: data display and charts (GoEzLaw client vs TesseraNG)

Read-only audit. Client: `D:\Projects\lawoffice\goezlaw-new\goezlaw\ClientApp\src\app`. Library truth: `D:\Projects\npm-libraries\tesserang\projects\tesserang` (docs in `ai/components/*.md`, sources checked). Everything named below as "exists" was also found in the installed 22.0.2 bundle (`node_modules/tesserang/fesm2022`), so none of it needs 22.0.3.

Counts come from grep over `*.html` unless said otherwise. The site is already far along: 37 tables are on `tngTable`, 28 pages use `tng-paginator`, 41 files use `tng-empty-state`, `tng-message` is in 19 files, `tng-stat`/`tng-kpi-grid`/`tng-donut-chart`/`tng-kanban`/`tng-timeline`/`tng-qr-code`/`tng-file-preview` are all in use. What is left is a short list.

---

### 1. Gaps: the library lacks something

#### G1. Plain table sort header (sortable `th`) , small
- Today: 4 pages sort by hand: `th.dt-sortable`/`dt-sorted` + `aria-sort` + icon (`sales-reps`, `admin-employees`, `agency-list` `th.sortable`, `app-logs`), 8 hits in 3 files plus the `_data-table-shared.scss` rules (`pages/user/_data-table-shared.scss`).
- Library lacks: `tngTable` (`data/src/table/table.ts`) has no sorted/sortable styling or `aria-sort` helper. `tng-data-grid` sorts but only through its own columns.
- Proposed: `th[tngSortable]` directive: inputs `tngSortable="field"`, `[(sort)]` or `sortState` input (`'asc' | 'desc' | null`), output `(sortChange)`; draws the arrow icon, sets `aria-sort`, makes the cell a button (Enter/Space). Or classes `tng-th--sortable` / `tng-th--asc` / `tng-th--desc` plus the icon.
- Removes: `.dt-sortable`, `.dt-sorted`, `ariaSort()` helpers in 4 components.

#### G2. Plain table: row expansion (detail row), clickable row, loading state, sticky end column, numeric cells, footer totals , medium
- Today: the 6 log tables (`lg-table--cards` in `ai-translate-logs` x2, `app-logs`, `email-logs` x2, `message-logs`) toggle a following `<tr class="detail">` on row click (`tr.lg-click`, `aria-expanded`). `dt-row` rows are clickable. `.dt-loading` / `.gz-table-wrap--loading` dim the table while a server page loads (`ledger-payments`, `event-registrations`, `accounting`, `agency-list` `is-loading`). `ledger-payments` has a sticky right actions column (`.lp-actions-col { position: sticky; right: 0 }`). `.dt-num` (right aligned, tabular figures) is used on all money columns. `.gz-table` has `tfoot` styling.
- Library lacks (checked `table.ts`): only `tng-table--striped/compact/bare/sticky/no-hover/caps/stack/cards`, `tng-row--*` tones, `tng-align-end`, `tng-cell-title/hide-sm/actions`. No: detail row, clickable row (cursor, focus ring), loading dim, sticky first/last column, numeric cell, `tfoot` styling.
- Proposed (all CSS modifiers on the existing directive, no new component): `tng-table--clickable` (+ `tr.tng-row--clickable`), `tng-table--loading` (dim and `aria-busy`), `tng-cell-sticky-end` / `tng-cell-sticky-start`, `tng-cell-num`, `tfoot` styling, `tr.tng-row-detail` (a full-width row that follows an expandable row; `tng-row--open` on the parent). Optional: a `[tngRowToggle]` directive that wires `aria-expanded`/`aria-controls` and keyboard.
- Removes: `_data-table-shared.scss` (172 lines: `.dt-wrap`, `.dt-table`, `.gz-table`, loading, num), `_logs-shared.scss` table rules, most of the per-page `*-table` scss.

#### G3. Plain table card mode on phones needs more slots , medium
- Today: 20 files / 23 rows use the local phone card (`dt-card-row`, `dt-card-title`, `dt-card-status`, `dt-card-field` + `data-label`, `dt-card-actions`; `_data-table-shared.scss` lines 74-110, breakpoint 760 px). The logs use their own `lg-table--cards` (per-page grid, e.g. `app-logs.component.scss` lines 135-154 with `order` per column). 32 files carry `data-label`. `tng-table--cards` is used 0 times.
- Library lacks: `tng-table--cards` only knows a title cell, hidden cells and an actions cell. No **status/badge cell at the top right**, no wide (full-row) cell, no label column width, fixed 640 px breakpoint (client uses 760), no `order` control.
- Proposed: `tng-cell-status` (top right of the card), `tng-cell-wide`, token `--tng-table-cards-below` (or `tngTable` input `stackBelow` in px, like the data grid's), `--tng-table-card-label-width`, `tng-cell-order-N` or `data-order`.
- Removes: the whole phone-card block in `_data-table-shared.scss`, `lg-table--cards` rules in 4 log components, and the `dt-card-*` classes from 20 templates.

#### G4. Data grid: what keeps it off the 31 plain tables and the 37 `tngTable` tables , large
Only 1 page uses `tng-data-grid` (`admin-email-builder`). Reasons the others cannot move (checked `data-grid.ts`, `grid-types.ts`, `grid.md`):
- No pinned/sticky columns (`TngGridColumn` has no `sticky`/`pinned`).
- No row actions column helper or per-row menu (works only via a `tngCell` template; no `actions` column type).
- No `rowExpandable(row)` predicate and no expand-on-row-click (expansion needs the chevron; logs and billing expand on click).
- No `rowSelectable(row)` predicate; no select-all across a lazy dataset.
- Footer totals are computed from loaded rows only (`footer` + `aggregate`); with `lazy` server paging there is no way to pass server totals (money tables on `accounting`, `ledger-payments`, `agency-list`).
- Empty and loading are text/overlay only: no `#empty` slot (the site uses `tng-empty-state` with an icon and action), no skeleton rows.
- No per-column responsive hide (`hideBelow`); `stackBelow` exists (good) but the card cannot place a status cell (see G3).
- No row link (`href`/`routerLink` row) and no row `title`/context menu.
- Proposed: `TngGridColumn` options `sticky: 'start' | 'end'`, `type: 'actions'` (or `#actions` slot with `tng-menu`), `hideBelow: number`; inputs `rowExpandable`, `rowSelectable`, `expandOnRowClick`, `totals` (object keyed by field, for lazy mode), `loadingRows` (skeleton) and `#empty` template; `rowLink: (row) => string | any[]`.
- Removes: the ~30 hand-built tables and their scss (`dt-*`, `gz-*`, `lg-*`, `*-table` in 28 files, about 31 plain plus 37 `tngTable` tables where a grid would give sort/paging/columns for free). Not all need the grid; G1-G3 cover simple ones.

#### G5. Feature comparison matrix (plans x services) , medium
- Today: 3 tables: `guest/pricing/pricing.component.html` (`pr-table`, grouped rows, highlighted "recommended" column, per-cell price / free / tick), `user/membership/membership.component.html` (`feature-table`, same idea per group), `admin/membership-plans` (`mp-compare`, on `tngTable`). Needs horizontal scroll with a sticky first column.
- Library lacks: `tng-pricing-table` (`pricing-table.md`) is plan cards only; `tng-permissions-matrix` is roles x permissions toggles. No comparison table.
- Proposed: `tng-compare-table` with `plans` (name, highlighted), `groups` (`label`, `icon`, `rows`), row cells `true | false | string | { price, unit, free }`, `[highlight]` plan id, sticky first column, `stackBelow`. Reuses `TngPlan` types.
- Removes: `pr-table`, `feature-table`, `mp-compare` markup and about 300 lines of scss across 3 files.

#### G6. Case-list row (hand-made list rows) , large (one component) or medium (data-view options)
- Today: 8 case lists (divorce, bankruptcy, corporation, business-sale, flsa, immigration, liquor, law-matters) draw `.case-row` from `pages/user/_case-list-shared.scss` (244 lines): status stripe, identity column (reference, date, parties, agency), info grid, status pill with edit button, action rail in a fixed 3-column grid, avatar, phone layout. About 8 more office lists (`of-row` in `law-tasks`, `law-appointments`, `law-billing`, `law-contacts`, `law-today`, `conflicts-panel`, `stages-panel`, `templates-panel`) are the same idea in simpler form. Server paging with `tng-paginator`.
- Library lacks: `tng-data-view` (`data-display.md`) has list/grid toggle, client paging and `#listItem`, but no `lazy`/`totalRecords`, no `loading`, no `#empty` slot, no row stripe/tone, no selection. No list-row primitive.
- Proposed: (a) `tng-data-view`: `lazy`, `totalRecords`, `loading` (skeleton items), `#empty`, `itemClass`; (b) new `tng-list-row` (or `tng-record-row`): inputs `tone` (stripe colour), `interactive`, `muted`; slots `[leading]` (avatar), default (identity), `[meta]`, `[status]`, `[actions]` with an auto phone stack at a given width. Pair it with G7 `tng-avatar`.
- Removes: `_case-list-shared.scss` row rules, 8 divorce-style copies of `.case-row`, `of-row`/`of-list` in 8 files.

#### G7. Filter strip above lists , medium
- Today: 16 pages use `.filter-bar` + `.filter-group` + `.filter-label` (`_case-list-shared.scss` lines 20-36); about 12 more toolbars (`of-toolbar` x4, `page-toolbar` x3, `filter-row` x3, `ledger-toolbar`, `mp-toolbar`, `tr-filters`, `rec-filters`, `lg-row filters`). Typical content: label + `tng-select`/`tng-select-button`/`tng-datepicker`, a search box (`search-wrap`, 39 files with a search class), a hand-made typeahead (`agency-filter-dropdown` in the divorce list), and a Clear button. Active filters are not shown as chips.
- Library has: `tng-toolbar` (start/center/end slots and arrow keys; no wrapping, no labels), `tng-search` (global command-style search box), `tng-filter-builder` (and/or rule editor), `tng-saved-views`, `tng-selection-toolbar`, `tng-chip`, `tng-autocomplete`, `tng-icon-field`.
- Library lacks: a **filter bar** layout: label-over-control groups that wrap, equal height, phone stack or collapse into one "Filters (n)" drawer, a Reset button that knows how many are active, optional removable chips of the active values, optional URL sync.
- Proposed: `tng-filter-bar` with `[(value)]` (record), `activeCount`, `(reset)`, `collapseBelow` (px), `showChips`; child `tng-filter-group label="..."`; a `compact` option.
- Removes: `.filter-bar`/`.filter-group` in `_case-list-shared.scss` and ~12 per-page toolbar blocks; the hand typeahead is separately "already possible" (see section 2).

#### G8. Tag/pill variants , small
- Today: local pill/badge/chip families: `dt-pill` (16 uses, tones success/info/warn/danger/disabled/locked, with border and icon), `.status-badge` (about 20), `*-pill` (about 50 across `pb-`, `mp-`, `mr-`, `w-`, `role-`, `lm-`, `ev-`, `ep-`, `zp-`), `law-badge` (29), `ref-badge` (10), `.chip` (about 20), Bootstrap-style `class="badge"` (135 hits in 53 files). `tng-tag` is used 6 times, `tng-badge` once.
- Library has: `tng-tag` with `severity` (neutral/primary/success/warn/danger/info), `size`, `dot`, `icon`, `color`, `rounded` (`tag.ts`).
- Library lacks: a **variant** (soft = today, `outlined`, `solid`) so that a "disabled" dark-slate and a "locked" red pill with border can be made; a `removable`/`(removed)` output (that is `tng-chip`), a `clickable`/`interactive` state (some pills are filter buttons), `uppercase` micro-text style, tone `secondary`/`dark`.
- Proposed: `tng-tag` inputs `variant: 'soft' | 'outlined' | 'solid'`, `interactive` (button semantics + `(activated)`), severity `'secondary' | 'dark'`.
- Removes: `.dt-pill`, `.status-badge`, `*-pill` families and the Bootstrap `badge` classes (about 250 elements in about 60 files, most of them simple text-on-tint).

#### G9. Stat tile extras , small
- Today: 9 files draw their own tiles (`lg-tile` x18 in the 4 log pages, `vc-tile`, `rf-tile`, `cc-tile`, `of-tiles`, `pf-tile` (clickable account tiles with an arrow), `summary-card`). `tng-stat` is in 6 files, `tng-kpi-grid` in 1.
- Library has: `tng-stat` (label, value, change, trend, delta, sparkline, tone, accent, note), `tng-kpi-grid`.
- Library lacks: `icon` input, and `interactive` / `routerLink` (a tile that is a link or filter button; `pf-tile`, and the log tiles that act as filters).
- Proposed: `tng-stat` `icon`, `interactive` + `(activated)` + `href`/`routerLink` passthrough, `size: 'sm' | 'md'`.
- Removes: the hand tiles above (about 60 elements).

#### G10. Tabs: count badge, link tabs, vertical , small
- Today: 14 hand-made tab strips with `role="tablist"` (`ledger-payments` `tab-bar`/`tab-pill-count`, `client-intakes` `cl-tabs`, `efiling-inbox`, `immigration-list`, `immigration-recordings`, `law-calendar`, `payment-history`, `bookings`, `zelle-payments`, `launch-event`, `admin-infra` `src-switch`, `admin-membership-plans`, `admin-email-builder`, `sign-in-as`). They show a count bubble and filter one list. `tng-tabs` is in 16 files already.
- Library has: `tng-tabs` with `hidePanels` (strip only), `tngTabLabel` template (icon/badge markup), scrolling strip on phones, `keepAlive`.
- Library lacks: a built-in `badge`/`count` input on `tng-tab` (needs a label template each time), `routerLink` tabs (strip drives the route), `orientation="vertical"`, a `variant` (underline / pill).
- Proposed: `tng-tab` `badge: string | number`, `icon`, `link` (router commands), `tng-tabs` `variant`, `orientation`.
- Removes: the 14 hand strips and `tab-pill*` / `cl-tabs` / `ev-tabs` css.

#### G11. Stepper: done state, summary and rail-only mode , small to medium
- Today: about 19 pages draw their own step rail (`stepper-bar` progress + numbered `.step` buttons with `.done/.active/.locked/.has-missing`): `create-divorce`, `immigration-intake`, `liquor-intake`, `liquor-prepare`, `business-sale-intake`, `flsa-questionnaire`, `bankruptcy-screen`, `public-divorce`, `dactiscan-booking` (`ds-rail`), `event-booking`, `zelle-payment`, `property-booking`, `service-info`, `support`, `remote-support`, `referrals`, `agency-merge`, `admin-plaud-devices`, `recording-detail`. Only `signup` uses `tng-stepper`.
- Library has: `tng-stepper` with step `label`, `description`, `disabled`, `invalid`, `error`, `linear`, `orientation`; also `tng-form-wizard` and `tng-checkout-stepper`.
- Library lacks: step `completed` (done) set by the app (steps are done out of order here), a "Step 2 of 6" text with a thin progress bar, a navigation-only mode where the page owns the content (`hidePanels`), `warning` (has-missing) state apart from `invalid`/`error`, and a compact phone layout (current step only plus dots).
- Proposed: `tng-step` `completed`, `warning`; `tng-stepper` `hidePanels`, `showProgress` (+ `progressLabel` template/format), `compactBelow`.
- Removes: the rail css and progress bar in the 19 pages (about 120 class hits).

#### G12. Inline spinner icon , small
- Today: `<tng-icon name="bi:arrow-repeat" class="gz-spin">` 130 times, `name="refresh"` + `gz-spin` 29 times, plus per-page copies (`tf-spin`, `pb-spin`, `to-spin`, `vc-spin`, `spin`) (216 class hits in 103 files). Defined in `styles-tesserang.scss` lines 78-80.
- Library lacks: `tng-icon` has only `block` and `filled` inputs (`shell/icon.ts`). `tng-progress-spinner` exists but is a ring, not an inline icon; `tng-button [loading]` exists (162 `[loading]` uses already).
- Proposed: `tng-icon` input `spin: boolean` (reduced-motion safe), or a built-in `tng-icon name="spinner"`.
- Removes: `.gz-spin`, the 5 per-page spin classes.

#### G13. Scheduler: custom event content and state , medium
- Today: the law calendar is hand built: `pages/user/law-matters/law-calendar/` (month, time grid, agenda, popover, about 1,700 lines). Events carry icons, status (scheduled / missed / done / cancelled), overdue and "needs acknowledgement" styling, side by side overlap layout, a quick-view popover anchored to the event, drag to move for mouse only (touch gets a "Move to..." action), click on an empty slot to create, first visible hour 7.
- Library has: `tng-scheduler` (month/week/day/agenda, drag move/resize, `slotSelect`, `eventChange`, `eventClick`, `hourStart/hourEnd`, `resourceColors`, `+N more`).
- Library lacks (checked `scheduler.ts`, `scheduler-utils.ts`): an event content template, event state classes (`class`, `muted`, `badge`, `icon`), initial scroll hour while the full day stays scrollable (`hourStart` hides hours), anchor rect in `eventClick`, `editable` per event / mouse-only drag, all-day and timed events at string-local time without a `Date` offset, filters by `resource`.
- Proposed: `#event` template (context: event, view, `compact`), `TngSchedulerEvent` fields `className`, `muted`, `icon`, `editable`, `data`; input `scrollToHour`, `dragPointer: 'mouse' | 'any'`; `eventClick` payload `{ event, anchor: DOMRect }`.
- Removes: `cal-month`, `cal-time-grid`, `cal-agenda` components and their scss (about 1,100 of the 1,700 lines; the popover and dialogs stay).

#### G14. Range calendar with per-day cell content (stay calendar) , medium
- Today: `user/property-booking/stay-calendar` (about 500 lines): multi-month grid, each day shows a night price, taken/own/turnover states with source colours (GoEzLaw/Airbnb/Vrbo), check-in/check-out range with min/max nights, hover preview, legend.
- Library lacks (`datepicker.md`): `numberOfMonths`/stacked months, a `#day` cell template (price, state), per-day `class`, `minRange`/`maxRange`, range hover preview, check-in-only days (turnover). `tng-slot-picker` and `tng-resource-timeline` do not cover it.
- Proposed: `tng-datepicker` (inline, range) inputs `months`, `minRange`, `maxRange`, `dayClass: (date) => string`, `#day` template, `disabledDates` with reason (exists in slot-picker); or a new `tng-range-calendar`.
- Removes: `stay-calendar` component (3 files, 496 lines).

#### G15. Charts: `tng-chart` passes only 12 of the chart kit's 30 inputs , medium, and chart.js stays
- Today: `<chart-kit>` 10 times in 4 pages: `user-dashboard` (4: stacked bar, area, in 2 layouts), `accounting` (3: stacked bar with two stacks "revenue"/"cost", area with negative values, bar per source), `app-logs` (stacked bar, click on a bar), `email-logs`, `ai-translate-logs`. Imports: `@angx/ngx-chart-kit` in 5 components plus `CHART_KIT_THEME_ATTRIBUTES` in `app.config.ts`; `chart.js` is only a dependency of the kit (no direct import anywhere).
- What the site passes: `locale`, `caption`, `description`, `categoryHeader`, `valueFormat`, `axisFormat`, `axisStep`, `emptyText`, `loading`, `animate`, `beginAtZero`, `legend`, `stacked`, `selectable` + `(pointSelect)`, `seriesStyle` (`barRadius`, `barThickness`, `barEnds`, `barWidth`, `fillOpacity`, `pointRadius`, `lineWidth`, `tension`), per-series `stack` and per-series `type` (area), series colours through `--chart-kit-series-<key>` variables.
- Library today: `tng-chart` (`chart/src/chart.ts`) wraps the same `chart-kit` and requires `@angx/ngx-chart-kit` and `chart.js` as peers (docs `chart.md`: "Requires: npm install @angx/ngx-chart-kit chart.js"). It forwards only `data, type, caption, description, height, stacked, legend, axes, dataTable, selectable, valueFormat, axisFormat`. Missing against the kit's inputs: `locale`, `categoryHeader`, `loading`/`loadingText`, `emptyText`/`errorText`/`emptyValueText`, `axisStep`/`axisMin`/`axisMax`, `beginAtZero`, `animate`, `seriesStyle`, `palette`, `legendPosition`, `tooltips`, `aspectRatio`, `categoryFormat`, `cutout`, `showShare`, `(chartCreate)`, `(renderError)`.
- So: adopting `tng-chart` today would lose the site's formats, empty/loading text, axis step and bar styling, and it would **not** let `chart.js` or the kit be removed.
- Proposed (two steps): (1) forward every kit input from `TngChart` (same names, same defaults). (2) To really drop `chart.js` and the kit: a pure SVG cartesian chart in `tesserang/viz` (`tng-bar-chart`, or a `tng-chart` engine switch) with bar, stacked bar with named stacks, line, area, mixed series types, signed axis, tick formatter and step, tooltip, legend toggle, click event, `emptyText`, `loading`, dark tokens, responsive width, screen reader table. Existing SVG charts (`tng-sparkline`, `tng-heatmap`, `tng-waterfall`, `tng-radar`, `tng-donut-chart`, `tng-funnel`) have no axes.
- Removes: `@angx/ngx-chart-kit` and `chart.js` (2 packages), `CHART_KIT_*` providers, `--chart-kit-series-*` css in the 4 pages.

#### G16. Compact data viz primitives that look hand-made (small each)
- Today: infra page: 6 `app-infra-gauge` rings (`admin-infra/infra-gauge.component.ts`, 62 lines, with centre label and sub-label, tone from page tokens), 6 `.meter` horizontal bars, an hourly error bar strip (`.bars`/`.bar-col`); accounting `rank-bar` x6 (ranked horizontal bars); dashboard `ins-bar`, `issue-mix-bar`, `ag-mix-bar` (stacked share bars), `ag-start-bar`; `aia-meter`, `ms-meter`, `mr-bar`, `rd-bar` (usage meters); 5 intake pages `stepper-bar`.
- These are **already possible** with `tng-gauge` (type `circle`/`meter`, thresholds, `centerText`, `subLabel`), `tng-meter-group` (stacked shares), `tng-progress-bar`, `tng-sparkline type="bar"`. Remaining small gaps: `tng-progress-bar` has no `tone` thresholds or label slot (for `rank-bar` with a name and an amount), `tng-gauge` has no `tone` driven by CSS variable names the page already uses (use `thresholds`), `tng-meter-group` has no value-less thin variant.
- Proposed: `tng-progress-bar` `thresholds` and `label`/`valueText` slots, `size: 'xs'`.

#### G17. Image lightbox: embedded video , small
- Today: `property-booking.component.html` lines 229-262: hand-made lightbox with thumbnails, counter, captions and a YouTube `<iframe>` slide.
- Library has: `tng-lightbox` and `tng-galleria` (thumbnails, zoom, swipe, video files by extension, `type: 'video'`).
- Library lacks: an embed item (`type: 'embed'` with an allowed-host list, iframe `allow` and referrer policy) for YouTube.
- Proposed: `TngLightboxItem.type: 'embed'` with `embedUrl`, `allowedHosts` input.
- Removes: the 40-line hand lightbox, `.lb-*` css.

#### G18. Slot picker: month change event and loading , small
- Today: `guest/dactiscan/dactiscan-booking` (1,453 lines in 3 files) draws a month grid with free-slot dots, morning/afternoon lists and a loading state, and fetches slots per month.
- Library has: `tng-slot-picker` with `view="month"`, `groupByPeriod`, `naive`, `showDayCount`, `disabledDates` with reasons.
- Library lacks: `(monthChange)`/`(rangeChange)` output (to load slots per visible range), `loading`, `error` + retry slot.
- Proposed: `(visibleRangeChange)`, `loading`, `#error`.
- Removes: the hand calendar (about 120 template lines and the matching scss and TS in dactiscan-booking).

#### G19. Description list (key-value) , medium
- Today: 63 `<dl>` in 39 files: `facts` (16), `lg-kv`, `rc-kv`, `qv-list`, `ss-facts`, `pb-review`, `rd-facts`, `pd-facts`, `resume-facts`, `ticket-rows`; plus label/value rows made of `<span>`s.
- Library lacks: no description list component in the manifest (checked all selectors). `tng-card`, `tng-fieldset` and `tng-panel` hold content but do not lay out label/value pairs.
- Proposed: `tng-descriptions` (items array or `<tng-description label="">` children), inputs `columns`, `layout: 'horizontal' | 'vertical' | 'stacked'`, `bordered`, `size`, `labelWidth`, phone collapse to one column, `copyable` per item.
- Removes: about 10 local `dl` styles and many one-off label/value grids.

#### G20. Status tracker for guests (timeline with current/done state) , small
- Today: `guest/case-status`, `guest/matter-status`, `launch-event`, `admin/childcare-config` use local timeline markup (`class="...timeline"`, 6 hits in 4 files); `tng-timeline` is used 4 times elsewhere.
- Library has: `tng-timeline`, `tng-order-tracking`, `tng-activity-feed`. The earlier feedback file (`docs/FEEDBACK-goezlaw.md`) asked for a "current" event state and `<time datetime>`; confirm whether it landed before adopting.
- Proposed (only if still missing): `TngTimelineEvent.state: 'done' | 'current' | 'upcoming'` and `time` markup.

---

### 2. Already possible, just not adopted

| Pattern | Count (files / hits) | Library component |
|---|---|---|
| Plain `<table>` without `tngTable` | 31 tables in 28 files (`dt-table` 6, `gz-table` 7, `lg-table` 6, infra `dt` 3, others 9) | `table[tngTable]` plus G1-G3 modifiers, or `tng-data-grid` for the simple read-only ones |
| Tables carrying `tngTable` but still styled by local classes | 37 tables | keep, trim the local scss (`tng-table--compact`, `--cards`, `--sticky` are used 3 / 0 / 0 times) |
| `tng-table--cards` for phones | 0 uses, 20 files use `dt-card-row` | `tng-table--cards` + `tng-cell-title/actions/hide-sm` for the simple tables |
| Hand-made collapsible sections (`aria-expanded` toggles, `<details>`) | about 20 files, 71 `aria-expanded` hits (menus excluded), `<details>` 3 | `tng-panel` (toggleable), `tng-accordion`, `tng-fieldset`; the site uses them 0 times |
| Notices and callouts (`notice` 14 files / 39 hits, `*-banner` 17 files, `note`/`ci-note` families, `class="alert"` 3) | about 40 files | `tng-message` (has `title`, `actions` slot, `closable`, severity incl. `secondary` for neutral notes); `tng-inline-message`; `tng-status-banner` for page banners. `tng-message` is in 19 files already |
| Initials circles (`row-avatar` 8 files, `.avatar` 15 files, 31 hits) | 15 files | `tng-avatar` (`label`, `initialsMode`, `tone`, `shape`, `status`, `sizePx`); used 4 times |
| Bootstrap `class="badge"` (135), `*-pill` (144), `.chip` (156) | 53 / 47 / 51 files | `tng-tag` (severity, dot, icon, color, size) and `tng-chip`; used 6 and 0 times |
| Stat tiles (`lg-tile`, `vc-tile`, `rf-tile`, `cc-tile`, `of-tiles`, `summary-card`) | 9 files | `tng-stat`, `tng-kpi-grid` |
| Stepper bars and meters (`stepper-bar` 5 pages, `.meter` 6, `rank-bar` 6, `ins-bar`/`mix-bar` 4, `*-meter` 4) | about 25 elements | `tng-progress-bar`, `tng-meter-group`, `tng-gauge type="meter"` |
| Ring gauge `app-infra-gauge` (6 uses) | 1 component | `tng-gauge type="circle"` with `thresholds`, `centerText`, `subLabel` |
| Hourly error bars on the infra page | 1 | `tng-sparkline type="bar"` |
| Typeahead dropdown for the agency filter (`agency-filter-dropdown`) | 2 files | `tng-autocomplete` (used once) |
| Search box with icon (`search-wrap`, about 39 files with a search class) | about 30 | `tng-icon-field` + `tng-input-icon` + `tngClearable` (used 3 / 40 times) |
| Hand tab strips with counts | 14 | `tng-tabs hidePanels` + `tngTabLabel` (until G10 lands) |
| Law calendar (month / week / day / agenda) | 1 feature, 3 components | `tng-scheduler` (see G13 for what is missing before moving) |
| Dactiscan day and time picker | 1 page | `tng-slot-picker view="month" groupByPeriod naive` (see G18) |
| Skeletons (`aia-skeleton`, `jr-board--skeleton`, `pm-skeleton`, infra `skeleton-wrap`) | 4 files | `tng-skeleton` (used 23 times in 8 files) |
| Empty states (`law-empty` 16, `dt-empty` 7, `rank-empty` 6, `ep-empty` 6, `zp-empty` 5 and others) | 60 files / 104 hits | `tng-empty-state` (41 files already) |
| Pagination | all done | `tng-paginator` in 28 files; no Bootstrap pagination left |
| Timeline / activity history | 4 local, 5 library uses | `tng-timeline`, `tng-activity-feed`, `tng-order-tracking` |
| Kanban | done | `tng-kanban` in `issue-list` |
| QR codes | done | `tng-qr-code` (3 uses), no QR package in `package.json` |
| File and PDF preview | done | `tng-file-preview` (file viewer dialog). The 3 iframes are: Google Maps embed (home page), YouTube (lightbox, G17), translation editor frame |
| Donut charts | done | `tng-donut-chart` (2 uses on accounting) |

---

### 3. Not a library matter

- `iframe` of the translation editor (`translations/translation-editor`): an external editor app embedded by URL, not a library component.
- Google Maps embed on the home page (`home-page.component.html` line 513): third-party embed; `tng-choropleth` and `tng-location-picker` are for other jobs.
- `chart.js` and `@angx/ngx-chart-kit` themselves stay until G15 step 2 exists (the library's own `tng-chart` depends on both).
- Rich-text email editing with `ngx-quill` (`admin-email-builder`): editors are outside this audit; `tng-rich-text-editor`/`tng-email-builder` exist and belong to the forms audit.
- Sidebar `nav-treeview` (AdminLTE, `shared/components/sidebar`): shell audit.
- Maps, tree views, org charts, carousels, galleries: no hand-made instances found (0 grep hits for leaflet, `<tng-tree`, `carousel`, `gallery` classes); nothing to request.
- Print layouts (receipt `rc-items`, `work-invoice-print.ts` builds its own HTML table string): print output; `tng-print-report` exists but a printed invoice may be better kept as server or string HTML.


# PART D

## Gap audit 4: overlays, feedback, rich content, icons

Area: rich text, chat, tour, overlays and feedback, icons, i18n, SSR/a11y workarounds.
Client: `D:\Projects\lawoffice\goezlaw-new\goezlaw\ClientApp\src\app` (paths below are relative to it unless absolute).
Library source checked: `D:\Projects\npm-libraries\tesserang\projects\tesserang` (version 22.0.4, `dist/tesserang` also 22.0.4; the client has 22.0.2/22.0.3 installed). Library files read: `editors/src/rich-text-editor/*`, `chat/src/chat/*`, `src/lib/{tour,confirmdialog,popover,dialog,drawer,toast,message,status-banner,block-ui,bottom-sheet,cookie-consent,notification-list,whats-new,comment-thread,tooltip,galleria}`, `src/lib/shell/{notification-bell,search}.ts`, `media/src/lightbox`, `tesserang-icons/src/*`, `dist/tesserang/i18n/keys.json`, `dist/tesserang-icons/sets/*`.
Nothing was edited, built or run in either repository.

---

### 1. Gaps: the library lacks something

#### G1. Rich text editor: image selection frame (resize, align, alt, move up/down, remove)
- **Today:** the e-mail builder (`pages/user/admin/email-builder/admin-email-builder.component.ts`, `.html`, `.scss`; the only Quill use, 1 place) uses `ngx-quill` + `quill` with a toolbar of: bold italic underline strike; color + background; header 1/2/3/normal; ordered + bullet list; align (as **inline style**, `attributors/style/align` whitelist right/center/justify, because mail clients ignore classes); link, image, blockquote, clean. No custom blot is registered in `src` (no `Quill.register`); width/alt are applied with `formatText(index,1,'width'|'alt')` which means the local `img` format is the stock one. About 250 lines of hand code draw a selection frame beside the text, a drag handle (pointer events), width in px and 25/50/75/100 %, left/centre/right, alt text, delete and "move picture above/below the paragraph", all positioned with `getBoundingClientRect`.
- **Also today:** merge tokens `{{RecepientName}}` etc. are inserted at the caret (`insertText` + `getSelection(true)`); the toolbar image button, paste and drop all go to an `uploader` hook which downsizes the photo on a canvas (max width, JPEG 0.86) and uploads it to `/email asset` and inserts by public URL; a read-only view renders the saved HTML with `bypassSecurityTrustHtml` (3 places: `admin-email-builder.component.ts` lines 232, 233, 807, 808, plus `[innerHTML]` in `.html` lines 21 and 23). No Delta use, no custom paste handling, no `readOnly` Quill instance (a separate `[innerHTML]` preview is used).
- **Library check (`editors/src/rich-text-editor/rich-text-editor.ts`, `rte-sanitize.ts`):** it already has everything else: `toolbar` ids (`format` menu with Paragraph/Heading 1..; `bold italic underline strike subscript superscript color highlight size align bulletList numberedList taskList outdent indent quote code codeBlock link image table rule clear`), `text-align` kept as inline style by the sanitiser, `<img width height alt>` kept, `imageHandler` (file -> URL, used for pick, paste, drop), `insertText` that restores the last caret, `insertHtml`, `getHtml`, `readonly`, `[(ngModel)]`/reactive forms, **22.0.4 imports Quill 1/2 HTML** (`quillNormalize` in `rte-sanitize.ts`, so saved campaigns load unchanged). What is missing: after an image is inserted nothing lets the user select it, resize it, change alignment/alt or move it. `insertImageUrl(url, alt)` also has no width. `imageHandler` returns only a string URL.
- **Proposed API:**
  - Image selection UI inside `tng-rich-text-editor`: click an `img` shows a frame with a corner drag handle and a small bar (width in px, percent presets, align left/centre/right, alt text, move up/down, remove). Enable with `[imageTools]="true"` (default true). Labels in `TngRteLabels` (`imageWidth`, `imageAlign`, `imageMoveUp`, `imageMoveDown`, `imageRemove`).
  - `TngRteImageHandler` may return `string | { url: string; width?: number; height?: number; alt?: string }` so the site can set the natural width on insert.
  - `[maxImageWidth]="600"` input that clamps the resize handle.
  - Optional output `(imageSelect)` (the `<img>` or null) for apps that draw their own bar.
- **Size:** medium.
- **Lets the site remove:** `ngx-quill`, `quill`, `quill.snow.css` from `angular.json` (line 31 and 58), `styles-dark.scss` lines 246-249 (`.ql-*` dark rules), about 250 lines of component code and the `.ql-*`/`.img-frame` rules in the e-mail builder scss, the canvas downsizing could stay as an `imageHandler`.
- **Also needed for the move (small, listed for completeness):** keep `<a>` colours, `<blockquote>`, heading levels 1 to 3 (the `format` menu has them) and an opt-in to keep `style="color"`/`background-color` (the default `allowStyles` already does). Replace the 4 `bypassSecurityTrustHtml` previews with the exported `tngSanitizeHtml()` (see section 2).

#### G2. Chat: slots and options the "Chat with EZ" page needs
- **Today:** `pages/user/immigration/immigration-chat/immigration-chat.component.{ts,html,css}` (1,328 + 581 + 1,801 lines) is the only chat; the Issues, comments and messaging pages are not chats (see G12 for comments). It hand-draws: bubbles with user and assistant avatars, a regex "markdown" (`renderMarkdown`, about 15 lines, bound with `[innerHTML]`, no table or link support), a blinking cursor, three dots plus "searching" status and "N seconds" counter, scroll anchoring (`stickToBottom` 80 px, `scrollTop = scrollHeight`), per-turn retry on failure, the composer (textarea, paperclip, upload chips with spinner/error/remove, drop zone, send button), file cards under an assistant message (generated .docx/.pdf with download, "upload edited version", warnings), intake card at the top, a token-balance pill and a documents pill in a top bar, two full-screen consent/resume modals and one "fill-in question" modal.
- **Library check (`chat/src/chat`):** `tng-chat-thread` (bubbles, groups, avatars incl. `avatarIcon`, retry output, `#header` and `#footer` slots, stick-to-bottom with threshold, jump-to-latest, per-message `data`, `#message` and `#actions` slots), `tng-chat-composer` (auto-grow, attachments, drop, paste, `fileStatus` upload chips with progress and error, stop button, `maxLength`), `tng-ai-message` (Markdown to DOM, never innerHTML, code copy, streaming cursor, thinking, citations), `tng-typing-indicator`. Most of the page is therefore **already possible** (section 2). What is missing:
  1. **A slot below the message text** (`#after`, context `$implicit` message): `#message` replaces the whole body (the Markdown rendering is lost), `#actions` is hover-only. The site needs persistent content under the text: attachment names on user messages, generated-file cards, warnings, and the "failed, your text is saved, Retry" line.
  2. **Busy text for the typing indicator:** the site shows a status line beside the dots ("Searching sources", "Still working, 12 s"). `typingLabel` is screen-reader only. Proposed `[busyText]` input on `tng-chat-thread` and `tng-typing-indicator` (string, shown next to the dots) and a `#busy` slot.
  3. **Markdown pre-processing hook:** the site strips machine blocks (ask-prompts, file markers) from the streamed text before display and also while a block is still open (an odd number of fence markers). Proposed `[transform]="(text: string) => string"` input on `tng-chat-thread`/`tng-ai-message` applied to `content` before parsing.
  4. **Composer extras:** a slot for buttons beside the textarea (`#leading`, e.g. the packet button) and a way to hide attach per page (`[attachments]="false"` exists, fine). Also `accept` is a string but the site validates by extension list with its own messages; `(attachmentRejected)` covers it.
- **Size:** small each (slots/inputs), together medium.
- **Lets the site remove:** `immigration-chat.component.css` (about 1,000 of its 1,801 lines), `renderMarkdown`, the scroll code, the chip/composer markup, `FileDropDirective` use in the chat, about 500 lines of TS/HTML.
- **Out of scope for the library:** the three modal question cards (consent, resume, ask-prompt) are app flows; use `tng-dialog` (section 2).

#### G3. Notification bell/centre: filter tabs, section headings, per-item conditional actions, repeat count, load more
- **Today:** `shared/components/header/header.component.html` lines 66-152 (1 place) draws the bell, the panel, All/Unread tabs, "Today/Earlier" section headings, a tone-coloured avatar icon per entry, repeat count ("x3"), an unread dot, a "..." menu per item with mark read/unread, mute (only when `entityKey` is set) and remove, empty states, infinite-scroll "Load more", a backdrop and about 300 lines of `header.component.scss` (`notif-*`). Data comes from `NotificationStateService`.
- **Library check:** `tng-notification-bell` (`src/lib/shell/notification-bell.ts`: `items`, `count`, `itemActions` = one fixed list of `{id,label,icon}` for every item, `itemClicked`, `itemAction`, `markAllRead`, `opened`) and `tng-notification-list` (`src/lib/notification-list`: day grouping, All/Unread segmented filter, `hasMore`/`loadMore`, `loading`, dismiss, severity/icon). Neither has all of it: the bell has no filter, no sections, no load more; the list has no per-item action menu and no repeat count; neither lets actions depend on the item.
- **Proposed API:**
  - `TngNotificationItem`/`TngNotification`: `count?: number` (shows "x3"), `actions?: TngNotificationAction[]` (per-item override of `itemActions`), `group?: string` (already on the list item; add to the bell).
  - `tng-notification-bell`: `[showFilter]` (All/Unread, reusing the list's segmented control), `[hasMore]`, `(loadMore)`, `[loading]`, `[groupBy]="'day'"` (or reuse `tng-notification-list` as the bell's panel: `[panel]="'list'"`).
  - `tng-notification-list`: `[itemActions]`, `(itemAction)`.
  - Optional `[desktopNotifications]`: the site also fires browser notifications from the bell state (`HeaderComponent`, `desktop-notify-prompt`), keep app-side.
- **Size:** medium.
- **Lets the site remove:** the bell markup (about 90 lines HTML), about 300 lines scss, `notifSection`, `notifMenuFor`, the backdrop element.

#### G4. Confirm dialog: icon badge, accent band, phone stacking (replaces global `:has()` restyles)
- **Today:** two confirm paths with one design: `TngConfirm` (48 files inject it, about 13 direct `confirm({...})` plus `ask()` callers via `accounting-http.service.ts`, the case lists, `settings.component.ts`, `manual-form.component.ts`) and `ConfirmPromptService` + `shared/components/confirm-prompt/confirm-prompt.component.ts` (52 files, about 70 `ask()` calls) which is a local `tng-dialog` with class `confirm-prompt`. `src/styles.scss` lines 315-387 (about 70 lines) restyle both: 18 px radius, 5 px accent band (`::before` gradient, red when danger), tinted icon badge (52 px, `color-mix`), larger title, 108 px min-width buttons, stacked full-width buttons below 480 px, footer tint, dark overrides; the library dialog has no class, so it is found with `.tng-dialog:has(.tng-confirm__body)` and `:has(.tng-dialog__footer .tng-button--danger)`.
- **Library check (`src/lib/confirmdialog/confirmdialog.ts`):** has `severity` (`danger|warning|info|success`, tints the bare icon, red accept button), `icon`, `panelClass`, `width`, `hideReject`, `dismissable`, `ask()` promise, `acceptVariant`. Missing: the icon in a tinted rounded badge, a coloured top band, centred layout, phone stacking, cancel/confirm sizing, and a title icon + custom message/body (the local prompt takes a `titleKey` and a translated message with a name inside).
- **Proposed API:** `TngConfirmOptions.appearance?: 'plain' | 'badge'` (tinted icon badge, accent band keyed on `severity`), `TngConfirmOptions.stackButtonsOnPhone?: boolean` (default true), `tng-confirm--<severity>` class already exists (keep), and a global CSS token set (`--tng-confirm-radius`, `--tng-confirm-accent`). Also let `message` accept a `TemplateRef` or HTML-safe parts so a name can be bolded.
- **Size:** small to medium.
- **Lets the site remove:** `confirm-prompt.component.ts` (80 lines) by moving its 52 callers to `TngConfirm.ask()` (no gap for that move, it is "already possible" apart from the look), and the 70 lines in `styles.scss`.

#### G5. Dialog: density and frame options (headless, flush body, compact padding, rounded)
- **Today:** 105 `<tng-dialog>` in 54 files. Local restyles: `.headless-dialog` (`admin-employees.component.scss` 586-590: header off with `[showHeader]="false"`, body padding 0 via `contentStyle`, panel `border-radius:18px; overflow:hidden`), `.plan-dialog` (`admin-membership-plans.component.scss` 248-256: header, body, footer paddings, `max-height: min(88vh,900px)`, `overflow-x:hidden !important`), `.permissions-dialog .tng-dialog__body` (`admin-employees.component.scss` 311), the `modal-header-inner` title-with-icon pattern (26 places in 3 files, 20 `tngHeader` templates) and `.dialog-state` (`styles.scss` 171).
- **Library check (`src/lib/dialog/dialog.ts`):** inputs `header`, `modal`, `closable`, `closeOnEscape`, `dismissableMask`, `draggable`, `position`, `width`, `maxWidth`, `showHeader`, `contentStyle`, `panelClass`, `maskClass`, `resizable`, `breakpoints`. No `radius`, no padding/density control, no header icon, no max-height, no footer behaviour on phones.
- **Proposed API:** `[density]="'comfortable' | 'compact' | 'flush'"` (`flush` = body padding 0, edge-to-edge footer), `[radius]="'md' | 'lg' | 'xl'"`, `[headerIcon]="'bi:...'"` plus `[headerTone]`, `[maxHeight]="'88vh'"`, `[footerStack]="'phone'"` (buttons stack, full width, primary on top).
- **Size:** small (inputs).
- **Lets the site remove:** the three dialog-specific scss blocks and the `modal-header-inner` header templates.

#### G6. Popover: bare frame, phone inset, open/close outputs, trigger input
- **Today:** 7 `<tng-popover>` (header user menu, language, colour mode, text size, theme colour, agency membership/payments in `agency-list.component.html` 490). `styles.scss` 178-244 and 406-427 restyle them: `.gz-hdr-pop .tng-popover {padding:0;border:0;background:transparent;box-shadow:none;overflow:visible;max-height:none}` (each menu is its own card), `.agency-details-popover .tng-popover {padding:0}`, and `.gz-user-pop.tng-overlay-pane {left:10px !important;right:10px !important;top:54px !important;transform:none !important}` on phones. Also 9 uses of the local `MenuPanelDirective` (`shared/directives/menu-panel.directive.ts`, arrow keys and close on item click).
- **Library check (`src/lib/popover/popover.ts`):** inputs `placement`, `width`, `ariaLabel`, `dismissable`, `offset`, `panelClass`, `menu`, `closeOnItemClick`, `autoFocus`, `keepMounted`, `closeOnScroll`, `sheet` (`'never'|'phone'` = bottom sheet), `group`, `openDelay`, `closeDelay`; methods `toggle`, `hoverEnter`, `hoverLeave`, `isOpen`. `menu` + `closeOnItemClick` already replace `MenuPanelDirective` (section 2). Missing: an unframed variant, a phone mode that insets the pane under the bar (the site wants a full-width card, not a bottom sheet), outputs, and a declarative trigger.
- **Proposed API:** `[appearance]="'framed' | 'bare'"` (bare removes padding, border, background, shadow, clip, max-height); `[phone]="'sheet' | 'inset' | 'none'"` (extend `sheet`: `'inset'` = 10 px side margins under the anchor); outputs `(opened)` and `(closed)` (the site loads data lazily when a hover card opens); `[trigger]="'click' | 'hover' | 'focus' | 'manual'"` so a hover card needs no `(mouseenter)` wiring.
- **Size:** small.
- **Lets the site remove:** about 45 lines in `styles.scss`, `MenuPanelDirective` (9 uses) and the 5 hand-made hover cards (G7).

#### G7. Hover/identity card (user, business, address, error code, log identity)
- **Today:** five local components draw a hand-positioned fixed `div role="dialog"` that opens on hover, focus or tap and closes on leave: `shared/components/user-name` (31 usages), `business-name` (53), `address-card` (2), `error-code` (7), `pages/user/admin/logs/shared/log-identity.component.ts` (9). Each has its own placement, viewport clamping, touch handling, close button and dark styles (about 700 lines in total). Plus `pages/user/law-matters/law-calendar/cal-popover.component.ts` (5 usages: an event card anchored to a calendar chip, a bottom sheet with scrim on phones).
- **Library check:** `TngPopover` has `hoverEnter()/hoverLeave()` with `openDelay/closeDelay`, `group`, `sheet='phone'`, `autoFocus=false` "for a hover card" (comment in source), anchors to an `Event | HTMLElement`. There is no declarative hover/tap card and no tap-to-open on touch; the five components wire it by hand.
- **Proposed API:** a `tngHoverCard` directive or `<tng-hover-card [trigger]="el">` with `openOn="hover focus tap"`, `placement`, `closeButton`, `(opened)` for lazy data, `sheet="phone"`; content as a template. Could simply be G6's `[trigger]` plus `(opened)`.
- **Size:** medium (a directive on top of popover).
- **Lets the site remove:** the five components' positioning/touch code (about 500 lines) while keeping their card content.

#### G8. Tour: icon, phone sheet, visible-only targets, availability filter, remember-seen
- **Today:** `services/tour.service.ts` (98 lines) and `shared/components/tour/tour.component.{ts,html,scss}` (124 + 36 + 135 lines), 1 tour, mounted in `goezlaw-layout.component.html` line 50, started from `header.component.ts` and automatically on first sign-in. It does: 18 steps, a centred step with an **icon** (welcome, done), a step only when its target is **really visible** (size above 4 px, inside viewport, not `visibility:hidden`; `querySelectorAll` and the first visible match, because the sidebar is off-canvas on phones and some items are role-dependent), **progress dots counting only the steps that remain after filtering**, a **bottom sheet card on phones** (`< 640 px`, top or bottom depending on target), left/right placement beside a tall target, a click shield so nothing behind is clickable, **seen per user in localStorage** (`tour_seen_<userId>`) so it runs once per device, Escape and arrow keys, focus moved to the card.
- **Library check (`src/lib/tour/tour.ts`):** `steps` (`target` selector or element, `title`, `content` plain text, `placement`, `disableInteraction`, `nextLabel`), `open`/`step` models, labels, `spotlightPadding`, `closeOnMaskClick`, `scrollIntoView`, `missingTarget: 'center'|'skip'`, outputs `finished`, `skipped`; SVG cutout, ring, arrow, dots, `Step n of m`, Escape/arrow keys, focus, aria-live. Already covers placement, dots, spotlight, skip/next/back and keys. Missing:
  1. `TngTourStep.icon` (badge on a target-less card).
  2. Target resolution that ignores hidden elements and takes the first **visible** match (`resolve()` uses `querySelector`, so a selector matching a hidden desktop copy first fails or points at the wrong thing); a `visibleOnly` flag on step or tour.
  3. With `missingTarget="skip"` the dots and `Step n of m` still count the skipped steps (list is the full array). Proposed: compute the effective list once on open (`[steps]` filtered by availability) so progress counts only shown steps, or a per-step `when?: () => boolean`.
  4. A phone layout: card as a bottom or top sheet below a breakpoint (`[sheetBelow]="640"`).
  5. Remember dismissed/finished: `[storageKey]="'tour_seen_42'"` and `(finished)`/`(skipped)` already exist; proposed `storageKey` + `TngTour.hasSeen(key)`/`reset(key)` helper, same pattern as `tng-status-banner`/`tng-whats-new`.
  6. First-step button text: per-step `nextLabel` exists (site uses "Start" on step 1), fine.
- **Size:** small to medium.
- **Lets the site remove:** `tour.component.*` and most of `tour.service.ts` (keep the step list and the seen flag).

#### G9. Cookie notice: server-rendered bar and a re-accept notice
- **Today:** the home page (`pages/guest/home-page/home-page.component.html` lines 12-36, `.ts` 380-415, `.scss` about 150 lines for `.cookie-policy-bar`/`.cookie-declined-notice`) draws a bar with Accept/Decline and, after Decline, a notice with an "Accept" button; the choice is the plain word `accepted|declined` under `localStorage['cookie_consent']`; Decline also clears sign-in keys from storage; `index.html` lines 24-31 sets `html[data-cookie-answered]` before first paint and `styles.scss` 431 hides the bar until Angular removes it. The bar is **server-rendered on purpose** (layout shift 0.155 in PageSpeed when added later).
- **Library check (`src/lib/cookie-consent/cookie-consent.ts`):** `tng-cookie-consent` has `position` (`bar`, ...), `storage`, `tngPlainConsentStorage({ key, accepted, declined })` (exactly this site's format), `consentChange`, `TngConsent.reset()/openPreferences()`, texts, `inline`. It only opens in the browser after reading storage (`if (!this.browser) return;` in the constructor effect), so it cannot be server-drawn, and there is no "declined notice" with an accept button.
- **Proposed API:** `[renderOnServer]="true"` (draw closed-unknown state in SSR and hide it with an attribute the page can set before paint, e.g. `[answeredAttribute]="'data-cookie-answered'"`), `(declined)`/`(accepted)` outputs (for clearing sign-in keys), `[showDeclinedNotice]` with `declinedText`.
- **Size:** small to medium.
- **Lets the site remove:** about 60 lines of home-page TS/HTML, about 150 lines of scss, the `index.html` script and the global hide rule (1 place; the notice is on the home page only).

#### G10. Global header search: collapsible mode
- **Today:** `shared/components/nav-search/nav-search.component.{html,scss,ts}` (24 + 90 + 420 lines), 1 place in the header. It already uses `tng-search` but wraps it in a local expand/collapse (icon button that opens a field, close button) and overrides `.tng-search__field/__input` (scss 47-55).
- **Library check (`src/lib/shell/search.ts`):** inputs `items`, `query`, `placeholder`, `label`, `filter`, `maxResults`, `minChars`, `navigate`; output `selected`; result groups. No collapsible mode.
- **Proposed API:** `[collapsible]="true"` (renders an icon button that expands to the field and collapses on blur/Escape with a close button), `[(expanded)]`, `[size]`. `tng-command-palette` (0 uses) is an alternative but changes the interaction.
- **Size:** small.
- **Lets the site remove:** the expand/collapse state and about 90 lines of scss.

#### G11. Inline banners: icon, tone, no-storage dismiss, outputs; also `tng-icon` spin
- **Today:** about 53 hand-drawn notice blocks next to 28 `<tng-message>`: classes `notice` (25), `pd-banner` (7), `result-banner` (6), `zl-banner` (3), `tr-wallet-banner` (2), `cu-notice` (2), and one each of `wallet-banner`, `sessions-notice` (with a close), `sk-banner`, `sqlc-notice`, `tu-notice`, `upgrade-banner`, `w-notice`; plus app-level strips `test-banner` (`shared/components/test-banner`, with an inline edit form), `demo-ribbon`, `desktop-notify-prompt` (aside card with enable/not-now and a 2-week snooze), `user-dashboard` nudge (`ag-nudge`, once per sign-in) and the announcements list (`announcement-card`, "new" badge by date). Most of these are **already possible** with `tng-message` (it has `severity`, `icon`, `title`, `closable`, `life`, `[actions]` slot, section 2).
- **Gap left:** `tng-status-banner` (`src/lib/status-banner`) has `severity`, `title`, `dismissible`+`storageKey`+`version`, `sticky`, `inline`, `until` countdown and an `[tngAction]` slot but no `icon` input (fixed SVG per severity), no `(dismissed)` output and no `tone` for a neutral/"test environment" strip. `tng-message` has no `sticky`/page-strip layout. The site's snooze ("not now" hides 14 days) is not in `storageKey` (it hides forever per `version`).
- **Proposed API:** `tng-status-banner`: `[icon]`, `(dismissed)`, `[snoozeDays]`, `severity="neutral"`; `tng-message`: `[layout]="'card' | 'strip'"`.
- **Size:** small.
- **Lets the site remove:** about 13 banner class families of scss, `demo-ribbon`, most of `desktop-notify-prompt`.
- **`tng-icon` spin (small, 179 places):** the site draws every spinner as `<tng-icon name="bi:arrow-repeat" class="gz-spin">` (179 occurrences in html; `.gz-spin` in `styles-tesserang.scss` 78-80) and uses `tng-progress-spinner` 0 times. Proposed `[spin]="true"` on `tng-icon` (respecting `prefers-reduced-motion`) so the global class and keyframes go.

#### G12. Comment thread: per-comment flag, composer extras, author slot, flat mode
- **Today:** `shared/components/comments/comments.component.{ts,html,scss}` (83 + 50 + 207 lines), used by 11 `<app-comments>` (divorce, bankruptcy, corporation, business-sale lists, issue detail ...). Flat list, bubbles, "mine" highlight, an **Internal** badge and a head-office-only "mark internal" checkbox in the composer, the author name is the hover card `app-user-name` (G7), time with tooltip in the user's time zone, `readonly` mode.
- **Library check (`src/lib/comment-thread/comment-thread.ts`):** `comments` model with `author`, `text`, `createdAt`, `edited`, `replies`, **`badge`** (so "Internal" is possible), `submitHandler`, replies up to `maxDepth`, edit/delete, `readonly`, collapse. Missing: extra fields on the draft (an `internal` flag) and a composer slot for the checkbox; an author slot (hover card, "You" for the signed-in user is `currentUserId`, fine); `maxDepth=1` as flat is possible; time tooltip/zone formatter (`locale` only).
- **Proposed API:** `#composerExtras` slot with context `{ draft }` and `TngCommentDraft.data?: unknown` filled from `(draftData)` or a `[draftData]` input; `#author` slot (context comment); `[timeFormatter]`.
- **Size:** small.
- **Lets the site remove:** `comments.component.*` (about 340 lines) in 11 places.

#### G13. Loading overlay service with delay
- **Today:** `LoaderService` (`services/loader.service.ts`, show/hide BehaviorSubject) + `shared/components/loader/*` (one full-screen dimmed overlay with a three-dot animation, mounted once in `app.component.html` line 3); 93 references to `LoaderService` in the http services; local `.is-busy` states. `tng-block-ui` is used 0 times.
- **Library check (`src/lib/block-ui/block-ui.ts`):** `TngBlockUi` component with `blocked`, `message`, `label`, `spinner`, `fullScreen`; no service, no show delay or minimum visible time.
- **Proposed API:** an injectable `TngBusy` (`show()`/`hide()` with a counter so overlapping requests do not hide each other) with `showDelay` (default 150 ms) and `minVisible` (default 300 ms) options, plus a root `<tng-busy-host />`. Or the same inputs on `tng-block-ui` (`[delay]`, `[minDuration]`) and a root service.
- **Size:** small to medium.
- **Lets the site remove:** `loader.component.*` (about 130 lines) and `LoaderService`.

#### G14. Tooltip: multi-line option and `tooltipClass`
- **Today:** 103 `[tngTooltip]` uses (adopted). One restyle: `agency-list.component.scss` 695, `.loc-tip .tng-tooltip { white-space: pre-line; text-align:left; font-size:12px; padding:10px 12px }` for a multi-line location tip.
- **Library check (`src/lib/tooltip/tooltip.ts`):** inputs `tngTooltip`, `tooltipPosition`, `tooltipShowDelay`, `tooltipHideDelay`, `tooltipDisabled`; no multi-line or class option (`max-width` only in scss).
- **Proposed API:** `tooltipClass`, `[tooltipMultiline]` (`white-space: pre-line`, left aligned).
- **Size:** small.
- **Related:** about 380 native `title` tooltips remain (section 2).

#### G15. Lightbox: embedded video (YouTube/iframe)
- **Today:** `pages/user/property-booking/property-booking.component.html` 228-260 is a hand-made lightbox (mask, caption, counter, prev/next, arrow keys, an `<iframe>` YouTube item). 1 place.
- **Library check (`media/src/lightbox/lightbox-logic.ts`, `src/lib/galleria`):** `tng-lightbox` takes `src`, `type: 'image'|'video'` (file extension based, `poster`); no embed item. `tng-galleria` has fullscreen, thumbnails, navigators.
- **Proposed API:** `TngLightboxItem.type: 'embed'` with `embedUrl` (allow-listed hosts, `allow` attribute).
- **Size:** small.
- **Lets the site remove:** the lightbox markup and about 80 lines of scss/TS.

#### G16. Icons: the library's own pack covers about a quarter of what the site draws (details in section 4)
- **Today:** 2,843 `<tng-icon>` tags and **about 472 distinct glyph names**: Bootstrap Icons (`bi:`, 356 explicit names, 404 distinct including names held as data such as `icon: 'bi-chat-dots'` in routes and sidebar data), Font Awesome 6 solid (55 explicit, 68 distinct including FA brands and regular), 1 Lucide (`lucide:home` in the breadcrumbs). Client stylesheet loads `tesserang-icons/icons.css`, and `app.config.ts` calls `provideTesseraIcons()`; the full third-party JSON sets are copied to `/tng-icons` (angular.json 50). No `<i class="bi ...">` or `fa` classes remain (0); `tngIconName()` and the `iconName` pipe still translate legacy strings (`bi bi-x`, `fa-solid fa-flag`, `pi-*`) for data coming from the server (case types) and menu data.
- **Library check:** own pack `tesserang-icons/src/tessera-icons.ts` (plus `src/lib/icons/core-icons.ts`) has **160 original line glyphs**. `tng-plus` (`dist/tesserang-icons/sets/tng-plus.json`) is **adapted from Bootstrap Icons and Font Awesome Free** (per `tools/gen-icon-packs.mjs`), not original; it supplies `filled`. Everything else is third-party (Lucide, Tabler, Bootstrap, Material, Phosphor, Remix, Ionicons, Feather, Carbon, MDI, Simple Icons, Heroicons, FA).
- **Coverage of the site's glyphs by the 160-glyph own pack (counts from a scan of html/ts/scss, names in section 4):**
  - Bootstrap names: 404 distinct. Own pack has the same name for **72**, a 1:1 alias for **22** (`arrow-repeat -> refresh`, `x-lg -> x`, ...). **310 are not in the own pack** (269 exist only in `tng-plus`, i.e. adapted Bootstrap glyphs; 41 are in no library extra set and are served only from the full `bi` JSON).
  - Font Awesome names: 68 distinct. Own pack covers **22** (16 same name, 6 aliases). **46 are not**: 31 in `tng-plus` only, 15 in neither (`comment-sms`, `microchip`, `microphone`, `toggle-on`, 7 brand card logos, `x` brand and regular).
  - **Total glyphs the own pack lacks: about 356 of about 472 (75 %).**
  - **Solid/filled style:** the own pack has **no filled variants** (0). The site uses 61 `-fill` Bootstrap names (`bell-fill`, `check-circle-fill`, `exclamation-triangle-fill`, `lock-fill`, `star-fill`, `trash-fill` ...). `tng-icon [filled]` falls back to `tng-plus` (adapted).
  - **Brand icons:** the own pack has none. The site needs WhatsApp (`bi:whatsapp`), card logos (Visa, Mastercard, Amex, Discover, Diners Club, JCB; `fa6-brands:cc-*`), and X (`fa6-brands:x`).
  - **Flags:** the library ships 278 flag SVGs (`dist/tesserang-icons/sets/flags/<iso>.svg`, helper `tesseraFlagUrl()` in `tesserang-icons/src/provide.ts`); the site still ships the third-party `flag-icons` npm package (angular.json 45-46 copies `node_modules/flag-icons/flags/4x3` to `assets/flags`; `package.json` line 33). There is no `tng-flag` component, so a `.gz-flag` span with a CSS variable is used (country select 2 places, language switcher 2 places) plus `<img class="manual-flag-img">` (translation result 2 places) and the phone input `flagUrl` (1 place, 1 callback).
  - **Inline SVG / CSS-mask icons:** 16 `<svg>` in 5 files (admin-infra 10 incl. brand logos, create-divorce 2, infra-gauge 1, 2 how-it-works illustrations: illustrations and brand logos, keep local); CSS masks: logo mark (`.logo-mask`, `styles.scss` 21; also `_auth-scene.scss` 51, `not-found.component.scss` 224: brand asset, keep), breadcrumb house (`breadcrumbs.component.ts` 80: a hand mask where `bi:house`/own `home` exists), sidebar "elsewhere" arrow (`sidebar.component.scss` 411: an embedded data-URI of `bi:box-arrow-up-right`), file-manager kind icons (`file-manager-tng.component.scss` 54-72: 8 data-URI masks to restyle the library's file icons; the library already has a per-item icon slot, see section 2).
- **Proposed library work:**
  1. Draw the missing glyphs in the own pack in **both styles** (line and solid) so `filled` is original: priority list = the 310 + 46 names in section 4 (about 360 glyphs; the rest of the long tail is `-fill`/`-circle` variants of ones already listed).
  2. Add an **alias table** for every Bootstrap and Font Awesome name the site uses so the site keeps its names (`TESSERA_ICON_ALIASES` exists with only 22 bi and 6 fa pairs).
  3. Add **brand glyphs** to the pack (WhatsApp, Visa, Mastercard, Amex, Discover, Diners Club, JCB, X) or a dedicated `tng-brand` set with original or permitted marks.
  4. Add **`<tng-flag code="us" [size]>`** (4:3 rounded SVG with hairline, from the shipped flags) and let `tng-select` options take `flag`.
  5. A `[spin]` input (G11).
- **Size:** large (drawing work), others small.
- **Lets the site remove:** the third-party `flag-icons` package and the need to serve the Bootstrap Icons and Font Awesome JSON sets under `/tng-icons` (`bi.json` is 1.0 MB and `fa6-solid.json` 0.8 MB in the library's `sets` folder; fetched on first use), `tngIconName()` mapping and `IconNamePipe` after the server data uses own names, `.gz-flag`, `.gz-spin`, the sidebar/breadcrumb mask hacks.

---

### 2. Already possible, just not adopted

| Pattern | Count today | Library component |
|---|---|---|
| Confirm prompts through two paths (`ConfirmPromptService` 52 files, ~70 calls; `TngConfirm` 48 files) | 2 designs | one path: `TngConfirm.ask({ severity, icon, header, acceptLabel })`, with `severity="danger"` and `panelClass` for the site look (the local `.cp-title--danger`/`gz-sev-danger` markers are not needed) |
| Hand-made modal cards | `consent-overlay` x2 and `ask-overlay` (immigration chat), `tok-overlay` (`immigration-token-buy`), `draft-warning-overlay` x4 (`create-divorce.component.html` 58-110), `manual-modal` already in a dialog | `tng-dialog` (`closable`, `closeOnEscape`, `dismissableMask` false for the disclaimer); the 4 draft warnings are `TngConfirm.ask({ severity: 'warning'/'success', hideReject })` |
| Lightbox for photos | 1 (`property-booking.component.html`) | `tng-lightbox` for images (only embedded video is a gap, G15) |
| Side panels with a backdrop | `app-logs` fields panel (`side-backdrop`), agency list filters panel (`filters-panel`, `filters-backdrop`, collapsible groups) | `tng-drawer` (`position`, `modal`, `dismissableMask`, `closeOnEscape`); filter groups: `tng-accordion` |
| Dropdown menus drawn with a backdrop button | notification item menu, matter stage menu (`law-matter-detail.component.html` 48-62, `w-backdrop`, `w-menu`) | `tng-popover [menu]="true" closeOnItemClick` or `tng-menu` |
| Arrow-key behaviour on menu panels | `MenuPanelDirective`, 9 uses | `tng-popover [menu]="true"` already adds roving arrow keys and closes on item click |
| Why-card on notification templates | `ns-why-card` in `admin-notification-settings.component.html` 426 | `tng-popover` or `tng-dialog` |
| Inline notices | about 53 hand-drawn (`notice`, `pd-banner`, `result-banner`, `zl-banner`, ...) vs 28 `tng-message` | `tng-message` (`severity`, `icon`, `title`, `closable`, `[actions]`) |
| Announcements list on the dashboard | `announcement-card` | `tng-activity-feed` or `tng-whats-new` (`entries`, `storageKey`, tags new/improved) |
| Native `title` attributes as tooltips | about 380 (`[title]` 304, `[attr.title]` 75, static few) vs 103 `[tngTooltip]` | `tngTooltip` (touch and keyboard friendly) |
| Spinner as `tng-icon.gz-spin` | 179 | `tng-progress-spinner` (0 uses) or `tng-button [loading]`; `tng-icon [spin]` once added |
| Header menus restyled with CSS | 5 `tng-popover` | fine today; G6 only removes the CSS |
| Flags | `flag-icons` package, `/assets/flags` | `tesseraFlagUrl()` from `tesserang-icons` (278 flags already served at `/tng-icons/flags`); phone input and `tng-select` accept `flagUrl` |
| Chat thread, composer, typing, streaming Markdown, code copy, citations, retry, stop, upload chips, intake card on top, consent block on bottom | 1 chat page | `tng-chat-thread` (`#header`, `#footer`, `#actions`, `data`, `avatarIcon`), `tng-chat-composer` (`fileStatus`, `showStop`), `tng-ai-message`, `tng-typing-indicator`; only G2 items missing |
| Cookie answer format `accepted`/`declined` in `localStorage['cookie_consent']` | 1 | `tngPlainConsentStorage({ key: 'cookie_consent' })` matches it exactly |
| Image upload through own endpoint with public URL | e-mail builder | `tng-rich-text-editor [imageHandler]` |
| Merge token at the caret from outside the editor | e-mail builder `insertToken` | `TngRichTextEditor.insertText(token)` (remembers the last caret) |
| Saved Quill HTML (lists as `<ol data-list>`, `ql-indent-N`, align as inline style) | existing campaigns | `tng-rich-text-editor` loads it (`quillNormalize`, 22.0.4) |
| HTML preview of saved campaign (4 `bypassSecurityTrustHtml`) | 4 | `tngSanitizeHtml()` exported by `tesserang/editors`, or `tng-rich-text-editor [readonly]="true" [showSource]="false"` |
| Source-code comparison for toolbar | e-mail builder | toolbar ids `bold italic underline strike color highlight format align bulletList numberedList link image quote clear` all exist |
| Hand mask icons for the file manager | `file-manager-tng.component.scss` | the `#icon` template of `tng-file-manager` (file-manager.ts line 522 passes `item`, `kind`) |
| Global search | `nav-search` already uses `tng-search` | only the collapsible mode is missing (G10) |

---

### 3. Not a library matter

- `ez-bot` mascot (inline SVG via `bypassSecurityTrustHtml`), `immigration-art.ts`, `plaud-art.ts`, `infra-gauge`, `admin-infra` brand SVGs and the logo mask (`.logo-mask`): brand artwork and illustrations.
- The chat's server protocol (`chatStream` in `immigration-http.service.ts`), token metering pill, intake progress bar, generated-document download logic, ask-prompt parsing: GoEzLaw domain.
- `Hide machine blocks` text pre-processing in the chat: app logic (G2.3 only adds a hook).
- E-mail merge field names and the server-side placeholder resolver (`EmailPropertyResolver.cs`): app/backend.
- E-mail sending/HTML cleanliness for mail clients (`attributors/style/align`): the site's requirement is met by the library's inline `text-align`.
- Desktop (OS) notification permission flow: browser API, stays in `desktop-notify-prompt` + header.
- `SqlConsoleComponent`, deploy panel, ops banners: internal tools.

---

### 4. Icon inventory (full lists)

Method: regex scan of all `html`, `ts`, `scss`, `css` under `src` for `bi:NAME`, `fa6-*:NAME`, `lucide:NAME` and for class-style strings `bi-NAME`, `fa-NAME`, `pi-NAME` (those held as data). Names the server sends at run time (for example `ImmigrationResources/case-types.json`) and names built by string concatenation are not counted. Library names read from `projects/tesserang-icons/src/tessera-icons.ts` (160 own names, with `src/lib/icons/core-icons.ts`), `icon-aliases.ts`, `dist/tesserang-icons/sets/{bi,fa6-solid,tng-plus}.json`.

Other prefixes found: `lucide:` 1 (`home`), `fa6-brands:` 4 (`cc-amex`, `cc-discover`, `cc-visa`, `x`), `fa6-regular:` 1 (`x`), `flag:` 0 (flags are CSS/`img`), `tabler`, `mdi`, `ph`, `ri` etc.: 0. `pi-*` (PrimeIcons) names still arrive from the server and are mapped by `tngIconName()` to 25 Bootstrap names.

#### Bootstrap Icons used (404 distinct)
**In the own pack under the same name (72):**
activity archive arrow-down arrow-left arrow-right arrow-up arrow-up-right award bell bookmark briefcase bug building camera check-circle chevron-down chevron-left chevron-right chevron-up circle clipboard clock compass copy cpu credit-card database dot download eye flag folder gift globe grid hash heart image inbox key laptop layers list lock mic moon paperclip pause percent phone pie-chart plus plus-circle power save search send shield shuffle sliders square star sun table tag terminal trash type unlock upload x x-circle

**Mapped by alias to an own glyph (22):**
arrow-clockwise -> refresh, arrow-counterclockwise -> undo, arrow-repeat -> refresh, arrows-fullscreen -> maximize, arrows-move -> move, box-arrow-in-right -> log-in, box-arrow-right -> log-out, box-seam -> package, camera-video -> video, check-lg -> check, clock-history -> history, dash -> minus, dash-lg -> minus, fullscreen-exit -> minimize, plus-lg -> plus, slash-circle -> ban, text-center -> align-center, text-left -> align-left, text-right -> align-right, three-dots -> more-horizontal, trash3 -> trash, x-lg -> x

**Not in the own pack, present in `tng-plus` only (adapted Bootstrap, 269):**
1-circle 2-circle 3-circle 4-circle 5-circle 6-circle alarm arrow-down-left arrow-down-right arrow-left-right arrow-right-circle arrow-up-circle arrow-up-circle-fill at bank bank2 bar-chart bell-fill bell-slash box-arrow-in-down-left box-arrow-up box-arrow-up-right briefcase-fill broadcast bug-fill building-add building-fill building-gear building-lock buildings buildings-fill calculator calculator-fill calendar-check calendar-event calendar-plus calendar-x calendar2-check calendar2-event card-text caret-down-fill cart cash-coin cash-stack chat chat-dots chat-dots-fill chat-left-text chat-left-text-fill check-circle-fill check-square-fill check2-all check2-square chevron-double-down chevron-double-left chevron-double-right chevron-double-up circle-half clipboard-check clipboard-data clipboard2-check clipboard2-pulse cloud-arrow-up cloud-check cloud-download cloud-slash cloud-upload cloud-upload-fill code-slash coin credit-card-2-front cup-hot cup-straw currency-dollar dash-circle database-down database-exclamation database-gear diagram-3 display door-open easel2 envelope envelope-at envelope-check envelope-exclamation envelope-fill envelope-open envelope-paper envelope-slash envelope-x exclamation-circle exclamation-circle-fill exclamation-diamond exclamation-lg exclamation-triangle exclamation-triangle-fill eye-fill eye-slash file-earmark file-earmark-arrow-down file-earmark-arrow-down-fill file-earmark-arrow-up file-earmark-check file-earmark-check-fill file-earmark-excel file-earmark-fill file-earmark-image file-earmark-lock2 file-earmark-lock2-fill file-earmark-medical file-earmark-pdf file-earmark-pdf-fill file-earmark-play file-earmark-plus file-earmark-richtext file-earmark-ruled file-earmark-spreadsheet file-earmark-text file-earmark-text-fill file-earmark-word file-earmark-word-fill file-earmark-x files fingerprint fire flag-fill folder-plus folder-symlink folder-x folder2 folder2-open funnel gear gear-fill gem gender-female gender-male geo-alt geo-alt-fill gift-fill globe2 graph-up graph-up-arrow grip-vertical hammer hand-index hand-thumbs-down hand-thumbs-up hand-thumbs-up-fill hdd-network hdd-rack hdd-stack headset heart-fill heart-half heart-pulse heartbreak heartbreak-fill hourglass-bottom hourglass-split house house-door house-gear house-heart houses images info-circle intersect journal-bookmark journal-check journal-plus journal-text journal-x kanban key-fill life-preserver lightning-charge lightning-charge-fill lightning-fill link-45deg list-check list-ol list-ul lock-fill magic mailbox map map-fill megaphone mic-fill p-circle patch-check patch-check-fill pause-circle pause-circle-fill pencil pencil-fill pencil-square people people-fill person person-badge person-bounding-box person-check person-circle person-dash person-fill person-gear person-lines-fill person-lock person-plus person-vcard person-video3 person-workspace person-x pin-angle pin-angle-fill pin-map play-circle plug printer puzzle qr-code qr-code-scan question-circle receipt receipt-cutoff reply robot rocket-takeoff rss safe send-check send-exclamation shield-check shield-exclamation shield-fill-check shield-fill-x shield-lock shield-lock-fill shield-x shop signpost-2 signpost-split sort-down sort-up speedometer2 star-fill sticky stop-circle stopwatch tag-fill tags telephone telephone-fill ticket-perforated ticket-perforated-fill toggles translate trash-fill truck ui-checks umbrella wallet2 wifi-off window-stack wrench-adjustable x-circle-fill

**In no library extra set, only in the full third-party `bi` JSON (41):**
archive-fill arrow-down-up arrow-return-left arrow-right-short arrows-angle-contract arrows-angle-expand arrows-collapse arrows-expand bag-check bar-chart-line bookmarks-fill box box-arrow-left calendar2-week calendar3 car-front chat-left-quote-fill chat-square-text chat-text check2 check2-circle circle-fill clipboard2 file-earmark-person floppy2-fill gear-wide-connected globe-americas layout-three-columns moon-stars person-fill-up phone-flip play-fill plus-circle-fill question-lg shield-shaded slash-circle-fill sliders2 stars stop-fill trash3-fill whatsapp

(Two data names, `building-columns` and `file-lines`, are Font Awesome names written without prefix in data and are counted under Font Awesome.)

#### Font Awesome 6 used (68 distinct incl. data names)
**Own pack, same name (16):** flag x bell book briefcase building circle credit-card flag gift key server sliders star terminal users
**Own pack by alias (6):** chart-line -> trending-up, clock-rotate-left -> history, comments -> message, file-lines -> file, paper-plane -> send, trash-can -> trash
**`tng-plus` only (31, adapted):** building-columns bullhorn calculator calendar-check coins display envelope envelope-open-text file-circle-check fingerprint gauge gavel handshake headset heart-crack house house-circle-check id-badge language life-ring money-bill network-wired passport scale-balanced scroll store tags umbrella umbrella-beach user-tie users-viewfinder
**In no extra set (15):** brand: cc-amex cc-diners-club cc-discover cc-jcb cc-mastercard cc-visa (6 as data/prefixed), `fa6-brands:x`, `fa6-regular:x`; solid: comment-sms microchip microphone toggle-on

#### Summary numbers
| | Count |
|---|---|
| `<tng-icon` tags | 2,843 |
| Distinct Bootstrap names | 404 (own: 72, alias: 22, tng-plus only: 269, nowhere else: 41) |
| Distinct Font Awesome names | 68 (own: 16, alias: 6, tng-plus only: 31, nowhere else: 15) |
| Lucide | 1 (`lucide:home`) |
| Remaining `<i class="bi|fa ...">` | 0 |
| Inline `<svg>` | 16 in 5 files (illustrations, brand logos, 2 divorce check marks) |
| CSS mask icons | logo (3 files), breadcrumb house, sidebar elsewhere arrow, 8 file-manager kind icons |
| Glyphs the own pack lacks | about 356 of about 472 (about 75 %) |
| Solid (`-fill`) glyph names used | 61 Bootstrap; own pack has 0 |
| Own pack size | 160 line glyphs, no solid, no brand |
| Flags | 278 SVGs shipped by the library; site still uses the `flag-icons` package |

---

### 5. i18n

- Library key list: `dist/tesserang/i18n/keys.json` has **697** keys, **72 with a null default**. By component: `changelog` 6 (`typeLabels.*`), `chartSummary` 17 (bullet, candle, radar summaries), `cookieConsent` 3 (`description`, `preferencesDescription`, `savedMessage`), `kanban` 1 (`collapseLabel`), `mediaPlayer` 30 (`labels.*`), `resourceTimeline` 1 (`instructions`), `sidebar` 1 (`collapse`), `signaturePad` 4 (`messages.*`), `skipLinks` 3, `sparkline` 3 (`wins`, `draws`, `losses`), `whatsNew` 3 (`emptyLabel`, `title`, `triggerLabel`). The null comes from keys whose English default is a module constant or a template, not a literal, so `build-i18n-keys.mjs` could not read it.
- **Relevant to this site:** only `tng.kanban.collapseLabel` (kanban is used in 2 places; its sibling `tng.kanban.expandLabel` is also wrong in the list: its default is the string `"tng.kanban.collapseLabel"`, a bug in the generated file; the site has both keys in its own `en.json` and `es.json`, so no user-visible effect). The other 71 belong to components the site does not use (`cookieConsent` and `whatsNew` would matter if G9 or the announcements move).
- **Site coverage:** `public/assets/i18n/en.json` and `es.json` carry 126 of the 697 `tng.*` keys (39 top-level groups) which equals the components in use. Keys of used components the site lacks: `tng.header.menuLabel`, `tng.qrCode.ariaLabel`, `tng.qrCode.errorText` (4 `tng-qr-code` uses), `tng.sidebar.{label,collapse,expand,filterPlaceholder,noMatches}` (the local sidebar is not the library one) and all five `tng.tour.*` keys (needed once the tour moves). Texts the library draws with an English default and no `tng.*` key: none found in the components the site uses, other than the three QR/header keys above.
- Texts that cannot be translated today: every `label` input of components the site passes without a `labels` object falls through to `TngI18n` (works), the **confirm dialog message** and `header` are plain strings already translated by the caller (fine), and the **icon `label`/tooltip** strings are the site's. No hard-coded English found that `TngI18n` cannot reach.
- **Request:** ship `tng.*` keys for every component in `keys.json` with real English defaults (fix the null ones and the `expandLabel` default), and keep a machine-readable `es.json` in the package so the site does not hand-maintain 126 keys.

---

### 6. SSR, hydration and accessibility workarounds in the client caused by library behaviour

1. **`pages/guest/signup/signup.component.ts` line 28: `host: { ngSkipHydration: 'true' }`.** Comment: the `tng-stepper`'s server markup does not match what the browser builds (NG0500 right after `<tng-stepper>`), hydration stopped half-way and the page stayed server-rendered without handlers. Request: make `tng-stepper` hydration-stable (same DOM on server and browser, no browser-only branches during first render).
2. **Cookie consent only renders in the browser** (G9): the site draws its own bar so the first screen does not shift.
3. **`shared/components/custom-inputs/goezlaw-captcha/goezlaw-captcha.component.ts` line 40:** the widget keeps the app "unstable" (NG0506, hydration never finishes), so it is built and refreshed outside the zone. This is the site's own captcha, not the library's (`tesserang/captcha` exists but is not used), noted for completeness.
4. **`shared/components/custom-inputs/phone-number/phone-number.component.ts` line 91:** a bound class changed after first check (NG0100) in the site's own wrapper; line 135: the library phone input draws emoji flags (two letters on Windows) unless `flagUrl` is passed. Request: default `tng-phone-input` flags to the shipped SVGs when `tesserang-icons` is registered.
5. **`app.config.ts` lines 20-24:** charts redrew on every class/style change on `<html>`; the site sets `CHART_KIT_THEME_ATTRIBUTES` (chart kit is a separate package, not TesseraNG).
6. **Toast on the server:** `AlertService` returns early when not in the browser, because a message added during server rendering is drawn into the page that is sent out, "a box nobody asked for ... whose close button does nothing" (`services/alert.service.ts` comment). In `toast.ts` only the timers are guarded by `isPlatformBrowser`; `add()` itself still stores the item. Not re-tested: request that `TngToast.add()` be a no-op on the server so the site's guard can go (small).
7. **Print:** four places hide library overlays by hand in print (`receipt.component.scss` 190, `law-calendar.component.scss` 99, `law-billing.component.scss` 34, plus `.tour-overlay`): `.modal-backdrop, .offcanvas-backdrop, .tng-dialog__mask, .tng-overlay-pane, .tng-toast, .tng-toast-stack, .tng-scroll-top, .cdk-overlay-container { display: none !important }`. Request: library `@media print { .tng-dialog__mask, .tng-overlay-pane, .tng-toast-stack, .tng-scroll-top, .tng-tour { display: none } }` (size small).
8. **Dark mode and `prefers-color-scheme` forcing:** the site rewrites `@media (prefers-color-scheme: dark)` rules at run time (`ColorModeService`, documented in the project `CLAUDE.md`) because a page cannot override the media query. The library already follows `data-tng-mode`/`data-bs-theme`; its own stylesheets use `@media (prefers-color-scheme: dark)` in places (for example `src/lib/tour/tour.scss` line 215), which then ignore the site's Appearance switcher unless the site's forcing script also rewrites them (it rewrites every sheet, so it works, but only by that trick). Request: library overlay styles should key on `[data-tng-mode='dark']` as well as the media query.
9. **a11y:** `tng-tour` has `aria-modal`, labelled/described-by and an aria-live announcement (better than the local tour, which has only `aria-label`). The local hover cards use `role="dialog"` with `aria-haspopup`; `tng-popover` offers focus handling (`autoFocus`) and Escape through the library's overlay stack. Moving to library parts improves keyboard behaviour; no workaround for a library a11y bug was found.

---

### 7. Version note

The client has `tesserang` 22.0.2 in `package.json` (`^22.0.2`, lock shows 22.0.3) while the source and `dist` are 22.0.4. Items already available only in 22.0.4 and relevant here: Quill HTML import, `insertText`/`setSelection`/`formatRange` on the rich text editor, chat message `data`, `#header`/`#footer` slots, `avatarIcon`, upload-status chips and stop toggle, confirm `severity`/`panelClass`, popover `menu/hover/keepMounted/sheet`, `tngPlainConsentStorage`, `TngI18n` key list. Upgrade before starting any of the "already possible" migrations.

---

## Part E: addendum from the Website session (found adopting 22.0.3)

- **E-1 `tng-input-number`:** `outOfRange="clamp" | "invalid"` (invalid keeps the typed value and sets the min/max validator error and `aria-invalid`, like the date picker's `typedOutOfRange`). Also keep every typed decimal when `maxFractionDigits` is unset (no locale default rounding).
- **E-2 `tng-time-picker`:** `emptyValue` (`''` or `null`), as the date picker has.
- **E-3 `tng-popover [menu]`:** only (b) remains, and it is unconfirmed: an option so Tab moves through the panel's focusable items instead of closing it. (a) and (c) were withdrawn: the Website session tested 22.0.3 and arrows already walk a swatch grid and focus starts on the panel.
- **E-4 `tng-gauge`:** CSS-driven size: accept a CSS length or honour `--tng-gauge-size` with the SVG at 100% (96px desktop, 72px phone).
- **E-5 `tng-message`:** `role` input (`alert` | `status` | `none`); a way to class or spin the icon (ties in with `tng-icon [spin]`).
- **E-6 `tng-tag`:** icon spin for in-progress states; an option for a fixed minimum width without wrapping the label.
- **E-7 `tng-autosave-indicator`:** an idle text slot/input ("Saved at {time}") and an option to drop the delay/hold on "Saving...". `tng-clearable`: a `(cleared)` output distinct from the model change.
- Correction to Parts C/D: `tng-message` already has `title` and an actions slot, so those items are adoption work, not requests.
