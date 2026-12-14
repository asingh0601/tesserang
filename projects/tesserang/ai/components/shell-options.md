# App shell options

> Sidebar-first layout, drawer breakpoint, full-height shell, print rules, richer sidebar entries, full screen button, expandable search, profile menu links, per-language links, palette and resolved mode.

- Docs page: https://tesserang.dev/shell-options
- Category: Layout
- Selectors: `tng-app-shell`, `tng-sidebar`, `tng-fullscreen-toggle`, `tng-search`, `tng-profile-menu`, `tng-language-switcher`, `inject(TngTheme)`
- Classes: `TngAppShell`, `TngSidebar`, `TngFullscreenToggle`, `TngSearch`, `TngProfileMenu`, `TngLanguageSwitcher`, `TngTheme`
- Import from: `tesserang`, `tesserang/blocks`

## When to use

Use app shell options when you need this: sidebar-first layout, drawer breakpoint, full-height shell, print rules, richer sidebar entries, full screen button, expandable search, profile menu links, per-language links, palette and resolved mode.

## When not to use

If this is not quite what you need, look at: [Header tools](https://tesserang.dev/components/header-tools.md) (language switcher, colour mode, theme colour, text size and notification bell); [Translation](https://tesserang.dev/components/i18n.md) (built-in language layer: pass your JSON, switch language, no extra packages); [Print report](https://tesserang.dev/components/print-report.md) (a paged layout with headers, footers and page breaks for printing); [Button](https://tesserang.dev/components/button.md) (variants, sizes and a loading state for buttons and links).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngAppShell, TngSidebar, TngFullscreenToggle, TngSearch, TngLanguageSwitcher, TngTheme } from 'tesserang';
import { TngProfileMenu } from 'tesserang/blocks';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-app-shell scrollTop>
  <tng-header>...</tng-header>
  <tng-sidebar [items]="nav" />
  <tng-body><router-outlet /></tng-body>
  <tng-footer>...</tng-footer>
</tng-app-shell>
```

```ts
import { Component } from '@angular/core';
import { TngAppShell, TngBody, TngFooter, TngHeader, TngSidebar } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngAppShell, TngBody, TngFooter, TngHeader, TngSidebar],
  template: `
    <tng-app-shell scrollTop>
    <tng-header>...</tng-header>
    <tng-sidebar [items]="nav" />
    <tng-body><router-outlet /></tng-body>
    <tng-footer>...</tng-footer>
    </tng-app-shell>
  `,
})
export class Example {
  protected readonly nav = []; // your data
}
```

## More examples

### shell-options.layout.demo

```html
<tng-app-shell layout="sidebar-first">
  <tng-header>
    <span start>Page title</span>
    <div end><tng-color-mode-switch /></div>
  </tng-header>
  <tng-sidebar [items]="nav">
    <a brand routerLink="/"><tng-icon name="sparkles" /> Acme</a>   <!-- as tall as the header -->
    <div footer>Signed in as Maya Rao</div>                       <!-- stays at the bottom -->
  </tng-sidebar>
  <tng-body><router-outlet /></tng-body>
  <tng-footer>© 2026 Acme</tng-footer>
</tng-app-shell>
```

```ts
import { TngNavItem } from 'tesserang';

const nav: TngNavItem[] = [
  { label: 'Home', link: '/', icon: 'home', exact: true, id: 'nav-home' },
  // a badge with a tone and a spoken name
  { label: 'Inbox', link: '/inbox', icon: 'mail', badge: 3, badgeTone: 'danger', badgeLabel: '3 unread messages', id: 'nav-inbox' },
  { label: 'Billing', link: '/billing', icon: 'credit-card', badge: 2, badgeTone: 'warning', badgeLabel: '2 invoices overdue' },
  // an outside link in a new tab: the arrow mark shows by itself, or force it with external
  { label: 'Documentation', href: 'https://example.com/docs', target: '_blank', icon: 'book' },
  { label: 'Status', href: 'https://status.example.com', external: true },
];
// id becomes data-nav-id on the link: target it from a tour step with [data-nav-id="nav-inbox"].
```

### shell-options.drawer.demo

```html
<tng-app-shell [drawerBreakpoint]="1200" (compactChange)="narrow.set($event)">
  <tng-header>...</tng-header>
  <tng-sidebar [items]="nav" />
  <tng-body>
    @if (narrow()) { <app-card-list /> } @else { <app-table /> }
  </tng-body>
</tng-app-shell>
```

```ts
import { Component, signal } from '@angular/core';
import { TngAppShell, TngBody, TngHeader, TngSidebar } from 'tesserang';

@Component({
  selector: 'app-root',
  imports: [TngAppShell, TngHeader, TngSidebar, TngBody],
  templateUrl: './app.html',
})
export class App {
  // compactChange fires only when the value flips, so start from what you expect.
  protected readonly narrow = signal(false);
}
```

### shell-options.full.demo

```html
<!-- chat, map or editor pages: no footer, the page scrolls itself -->
<tng-app-shell [fullHeight]="true" [printChrome]="true">
  <tng-header>...</tng-header>
  <tng-sidebar [items]="nav" />
  <tng-body bare>
    <app-chat style="height: 100%" />
  </tng-body>
</tng-app-shell>
```

### shell-options.nav.demo

```html
<tng-sidebar [items]="nav" />
```

```ts
import { TngNavItem } from 'tesserang';

const nav: TngNavItem[] = [
  { label: 'Home', link: '/', icon: 'home', exact: true, id: 'nav-home' },
  // a badge with a tone and a spoken name
  { label: 'Inbox', link: '/inbox', icon: 'mail', badge: 3, badgeTone: 'danger', badgeLabel: '3 unread messages', id: 'nav-inbox' },
  { label: 'Billing', link: '/billing', icon: 'credit-card', badge: 2, badgeTone: 'warning', badgeLabel: '2 invoices overdue' },
  // an outside link in a new tab: the arrow mark shows by itself, or force it with external
  { label: 'Documentation', href: 'https://example.com/docs', target: '_blank', icon: 'book' },
  { label: 'Status', href: 'https://status.example.com', external: true },
];
// id becomes data-nav-id on the link: target it from a tour step with [data-nav-id="nav-inbox"].
```

### shell-options.nav.hoverDemo

```html
<tng-sidebar [items]="nav" [(collapsed)]="collapsed" [collapsible]="true" [expandOnHover]="true" />
```

### shell-options.fullscreen.demo

```html
<div #stage class="panel">
  <tng-fullscreen-toggle [target]="stage" (changed)="full.set($event)" />
</div>

<!-- no target: the whole page -->
<tng-fullscreen-toggle enterLabel="Full screen" exitLabel="Leave full screen" />
```

### shell-options.search.demo

```html
<tng-search
  [items]="results()"
  [expandable]="true"
  [loading]="pending()"
  [filter]="false"
  (opened)="paused.set(true)"
  (closed)="paused.set(false)"
  (selected)="open($event)" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngAppShell (`tng-app-shell`)

Import: `import { TngAppShell } from 'tesserang';`

The page frame: `<tng-header>`, `<tng-sidebar>`, the page body and `<tng-footer>`. The footer sits under the body, beside the sidebar, so a sticky sidebar keeps its full height to the end of the page. Below 900px the sidebar is a drawer, opened by the header's menu button. Add `scrollTop` for a back-to-top button on every page. One shell can serve every kind of page. `[showSidebar]`, `[showHeader]` and `[showFooter]` (all default true) switch a part off, for example from route data, so a public page without a sidebar uses the same shell: with no sidebar the header's menu button and the phone drawer go too, and with no header the page starts at the top.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `layout` | `'header-first' \| 'sidebar-first'` | `'header-first'` | `header-first` (default): the header runs across the top and the sidebar sits under it. `sidebar-first`: the sidebar runs the full window height from the top edge, with a `[brand]` row as tall as the header, and the header sits beside it over the content only. |
| `drawerBreakpoint` | `number` | `900` | Window width in px below which the sidebar is an off-canvas drawer (default 900). |
| `fullHeight` | `boolean` | `false` | Pins the shell to the window height with no footer or back-to-top button, so the routed page scrolls itself (chat, map, editor pages). Use `tng-body bare` inside. |
| `printChrome` | `boolean` | `false` | Keeps the header, sidebar and footer when printing. By default printing shows only the page. |
| `scrollTop` | `boolean` | `false` | Shows a back-to-top button on every page of the shell, after the page has been scrolled past `scrollTopThreshold`. |
| `scrollTopThreshold` | `number` | `400` | Pixels scrolled before the back-to-top button appears. |
| `scrollTopLabel` | `string` | `'Back to top'` | Accessible name of the back-to-top button. |
| `showSidebar` | `boolean` | `true` | Shows the sidebar (default true). Switch it off for pages without one; the header's menu button goes with it. |
| `showHeader` | `boolean` | `true` | Shows the header (default true). With none, the page starts at the top and the sidebar sticks to the top edge. |
| `showFooter` | `boolean` | `true` | Shows the footer (default true). |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(menuOpen)]` | `boolean` | `false` |  |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(compactChange)` | `boolean` | Emits when `compact` changes. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `toggleMenu` | `(): void` |  |

### TngSidebar (`tng-sidebar`)

Import: `import { TngSidebar } from 'tesserang';`

Data driven navigation. Hide what a person may not open with `visible`; category headings and groups that end up empty disappear, and a group with one child shows that child directly.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` (required) | `TngNavItem[]` |  | Navigation entries, each with an optional list of children. |
| `visible` | `(item: TngNavItem) => boolean` | `() => true` | Return false to hide an entry (for example when the person lacks a permission). |
| `label` | `string` | `'Main navigation'` | Accessible name of the navigation. |
| `filterable` | `boolean` | `false` | Adds a search box above the list that filters entries by label and keywords. |
| `filterPlaceholder` | `string` | `'Filter'` | Placeholder of the filter box. |
| `variant` | `'default' \| 'rail'` | `'default'` | `rail` draws a guide line beside text-only entries, as documentation sites do. |
| `collapsible` | `boolean` | `false` | Shows a button at the bottom that collapses and expands the sidebar. |
| `persistKey` | `string` | `null` | Remembers the collapsed state in this browser under `tng-sidebar:<key>`. Leave empty to not remember it. |
| `expandOnHover` | `boolean` | `false` | With `collapsed`: the rail opens over the content while the pointer or keyboard focus is on it, and closes again after (nothing is pushed aside). |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(collapsed)]` | `boolean` | `false` | The collapsed icon rail: only icons show (the label becomes the tooltip) and the sidebar narrows to `--tng-sidebar-collapsed-width` (4rem). Two way bindable. On a phone the sidebar is a drawer and ignores this. |
| `[(expanded)]` | `string[]` | `[]` | Labels of the groups that are open. Two way bindable: bind it to open or close groups from outside, and read it to see what the person opened. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(groupToggled)` | `{ item: TngNavItem; open: boolean }` | Emits when a group is opened or closed by the person. |
| `(itemClicked)` | `TngNavItem` | Emits the entry a person clicked (links, external links and groups with a link). |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#item` | `ng-template` | `#item` template that draws the inside of every entry (icon, label, badge): context `$implicit`/`item`, `depth`, `active`, `collapsed`. The link, its active style and the groups stay. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `setGroupOpen` | `(label: string, open: boolean, item?: TngNavItem): void` | Opens or closes the group with this label. |
| `expandAll` | `(): void` | Opens every group. |
| `collapseAll` | `(): void` | Closes every group, the one holding the open page as well. |
| `toggleCollapsed` | `(): void` | Narrows the sidebar to the icon rail, or widens it again. |

### TngFullscreenToggle (`tng-fullscreen-toggle`)

Import: `import { TngFullscreenToggle } from 'tesserang';`

A button that puts the page (or one element) in full screen and back. It hides itself where the Fullscreen API is missing (iPhone Safari).

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `target` | `HTMLElement` | `null` | The element to put in full screen. Default: the whole page. |
| `enterLabel` | `string` | `'Enter full screen'` | Accessible name while not in full screen. |
| `exitLabel` | `string` | `'Exit full screen'` | Accessible name while in full screen. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `boolean` | Emits true when full screen starts and false when it ends (also when the person presses Escape). |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `toggle` | `(): void` |  |

### TngSearch (`tng-search`)

Import: `import { TngSearch } from 'tesserang';`

Search box with a result list. Give it `items` and it filters them itself; for server side search set `[filter]="false"`, listen to `queryChange` and pass the results as `items`. Press `/` or Ctrl+K anywhere to focus it; arrows move, Enter chooses, Escape closes.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `TngSearchItem[]` | `[]` | Items that can be searched and shown as results. |
| `placeholder` | `string` | `'Search'` | Placeholder of the search input. |
| `label` | `string` | `'Search'` | Accessible name of the search input. |
| `clearLabel` | `string` | `'Clear search'` | Accessible label of the button that clears the search text. |
| `emptyLabel` | `string` | `'No results'` | Text shown when nothing matches the query. |
| `filter` | `boolean` | `true` | Filter `items` by the query here. Turn off when the server already filtered them. |
| `maxResults` | `number` | `8` | Maximum number of results shown (default 8). |
| `minChars` | `number` | `1` | Minimum number of characters before results appear (default 1). |
| `navigate` | `boolean` | `true` | Open `link` with the router when a result is chosen. |
| `expandable` | `boolean` | `false` | Rests as a search icon and opens to the full box when focused (or while it holds text). |
| `loading` | `boolean` | `false` | Shows "Searching..." instead of "No results" while server side results are on their way. |
| `loadingLabel` | `string` | `'Searching...'` | Label shown while `loading`. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(query)]` | `string` | `''` | Two-way search text. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(opened)` | `void` | Emits when the box gets focus. |
| `(closed)` | `void` | Emits when the box loses focus and its list closes. |
| `(selected)` | `TngSearchItem` | Emits the item when the user picks a result. |

### TngProfileMenu (`tng-profile-menu`)

Import: `import { TngProfileMenu } from 'tesserang/blocks';`

An avatar button that opens an account menu: the person's name and e-mail, your items, slots for a theme switch and a language picker, and sign out. Arrow keys move between items, Escape closes and gives focus back to the button.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `user` | `TngProfileUser` | `{ name: '' }` | The signed in person. |
| `items` | `TngProfileMenuEntry[]` | `DEFAULT_ITEMS` | Menu entries: items, `{ separator: true }` lines and `{ section: 'Title' }` group headings. Sign out is separate. |
| `notifications` | `number` | `0` | Unread notifications; a badge shows on the avatar when above zero. |
| `showSignOut` | `boolean` | `true` | Shows the sign out item at the end of the menu. |
| `placement` | `TngPopoverPlacement` | `'bottom-end'` | Where the menu opens relative to the avatar. |
| `signOutLabel` | `string` | `'Sign out'` | Text of the sign out item. |
| `menuLabel` | `string` | `'Account menu'` | Accessible name of the menu and, with the user name, of the avatar button. |
| `notificationsLabel` | `string` | `'{n} unread notifications'` | Text added to the button name when there are notifications; `{n}` is the count. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(openChange)` | `boolean` | Emits true when the menu opens and false when it closes. |
| `(itemSelected)` | `TngProfileMenuItem` | Emits the chosen item. The menu closes and focus returns to the avatar button. |
| `(signOut)` | `void` | Emits when the user chooses sign out. The app ends the session. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#header` | `ng-template` | `#header` template replaces the default name and e-mail block (context `$implicit`/`user`: the person). To keep that block and add to it, project content with the attribute `tngProfileCard` (shown under it, for a role, plan or balance) and `tngProfileFooter` (shown above sign out). |
| `#trigger` | `ng-template` | `#trigger` template replaces the avatar inside the button (context `$implicit`/`user`, `open`). The button, its menu role and keyboard handling stay. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `open` | `(): void` | Opens the menu and moves focus to its first item. |
| `close` | `(): void` | Closes the menu and returns focus to the avatar button. |

### TngLanguageSwitcher (`tng-language-switcher`)

Import: `import { TngLanguageSwitcher } from 'tesserang';`

Picks a language. With `provideTngI18n()` it needs no inputs: it lists the configured languages and switches `TngI18n`, which also loads that language's JSON. Without it, it only holds the choice and tells you (`changed`), so you can wire it to ngx-translate, Angular i18n or anything else. The choice is stored and restored. `<tng-language-switcher />` or `<tng-language-switcher [languages]="langs" [(value)]="lang" (changed)="load($event)" />`

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `languages` | `TngLanguage[]` |  | Languages the user can choose from. Optional when `provideTngI18n()` is used. |
| `label` | `string` | `'Language'` | Accessible name of the switcher. |
| `storageKey` | `string` | `DEFAULT_KEY` | localStorage key of the saved choice (default `tng-language`). `null` turns remembering off. |
| `hrefFor` | `((key: string) => string)` | `null` | Makes each language an ordinary link, for sites whose languages live at their own address (`/es/...`): return the address for a language key. The click still switches the language without a reload when JavaScript runs; search engines and middle-click get the real link. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `string` |  | The selected language key. Two way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `string` | Emits the language code when the user picks a language. |

### TngTheme

Import: `import { TngTheme } from 'tesserang';`

Switches light, dark or system mode and remembers the choice.

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `set` | `(mode: TngMode): void` |  |
| `tokens` | `(overrides: Record<string, string>, mode?: 'light' \| 'dark'): void` | Overrides any --tng-* token at runtime, e.g. { 'brand-600': '#7c3aed' }. Without `mode` the value is set inline on the root and applies to every mode; with `mode` `'light'` or `'dark'` it goes into the palette stylesheet and applies to that scheme only (`dark` also covers `system` while the operating system is dark). |
| `palette` | `(palette: TngPalette): void` | Sets token overrides per colour scheme in one call (the same object as `provideTesserang({ palette })`). Calls add to earlier ones. Only plain token names and values are accepted. The overrides live in a constructed stylesheet, so no inline style is needed. |
| `resetTokens` | `(): void` | Removes every runtime override and returns to the stylesheet tokens. |
| `setBrand` | `(color: string \| null): void` | Re-brands every component from one colour and remembers it. Pass null to go back to the default. |
| `exportTokens` | `(format: TngTokenFormat, options: TngTokenExportOptions = {}): string` | The design tokens as text (W3C JSON, Tokens Studio, CSS, SCSS or Tailwind) with the brand chosen at runtime applied. |

## Accessibility and keyboard

- TngSearch: Press `/` or Ctrl+K anywhere to focus it; arrows move, Enter chooses, Escape closes.
- TngProfileMenu: Arrow keys move between items, Escape closes and gives focus back to the button.

## Gotchas

- `TngSidebar` has required inputs: `items`.
- `TngTheme` is a service provided in root: use `inject(TngTheme)`, do not add it to `providers`.

## Related

- [Header tools](https://tesserang.dev/components/header-tools.md): Language switcher, colour mode, theme colour, text size and notification bell.
- [Translation](https://tesserang.dev/components/i18n.md): Built-in language layer: pass your JSON, switch language, no extra packages.
- [Print report](https://tesserang.dev/components/print-report.md): A paged layout with headers, footers and page breaks for printing.
- [Button](https://tesserang.dev/components/button.md): Variants, sizes and a loading state for buttons and links.

---

Source of truth: https://tesserang.dev/shell-options (this file is generated by `tools/gen-llm.mjs`).
