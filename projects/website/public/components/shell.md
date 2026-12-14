# App shell

- Docs page: https://tesserang.dev/shell
- Category: Guides
- Selectors: `tng-app-shell`, `tng-header`, `tng-sidebar`, `tng-body`, `tng-footer`, `tng-search`
- Classes: `TngAppShell`, `TngHeader`, `TngSidebar`, `TngBody`, `TngFooter`, `TngSearch`
- Import from: `tesserang`

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngAppShell, TngHeader, TngSidebar, TngBody, TngFooter, TngSearch } from 'tesserang';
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

### shell.demos.together

```html
<tng-app-shell>
  <tng-header>
    <a start href="/">Brand</a>
    <tng-search [items]="searchItems" />
    <div end>
      <tng-text-zoom />
      <tng-language-switcher [languages]="languages" [(value)]="lang" />
      <tng-theme-changer />
      <tng-color-mode-switch />
      <tng-notification-bell [items]="notes" />
    </div>
  </tng-header>
  <tng-sidebar [items]="nav" />
  <tng-body><router-outlet /></tng-body>
  <tng-footer>© 2026 Acme</tng-footer>
</tng-app-shell>
```

### shell.demos.nav

```html
const nav: TngNavItem[] = [
  { label: 'Home', link: '/', icon: 'home', category: 'Main', exact: true },
  { label: 'Cases', icon: 'folder', category: 'Work', expandOnly: true, children: [
    { label: 'Open', link: '/cases/open' },
    { label: 'Closed', link: '/cases/closed' },
  ]},
];
```

### shell.demos.rail

```html
<tng-sidebar [items]="nav" [(collapsed)]="collapsed" [collapsible]="true" persistKey="app" [(expanded)]="openGroups">
  <ng-template #item let-item let-collapsed="collapsed">...</ng-template>
</tng-sidebar>
<tng-app-shell [showSidebar]="!publicPage" [showHeader]="true" [showFooter]="!publicPage">...</tng-app-shell>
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

### TngHeader (`tng-header`)

Import: `import { TngHeader } from 'tesserang';`

The top bar. Put the brand in `[start]`, the search in the middle and the tools in `[end]`: `<tng-header><a start>Brand</a><tng-search /> <div end>...tools</div></tng-header>`

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `menuLabel` | `string` | `'Menu'` | Accessible label of the button that opens the sidebar on small screens. |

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

### TngBody (`tng-body`)

Import: `import { TngBody } from 'tesserang';`

The page content area: padded, and capped to a readable width unless `fluid`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `bare` | `boolean` | `false` | No padding and no maximum width, and it fills the height of a `fullHeight` shell. |
| `fluid` | `boolean` | `false` | Removes the maximum content width so the body fills the page when true. |

### TngFooter (`tng-footer`)

Import: `import { TngFooter } from 'tesserang';`

`<tng-footer><span>© 2026 Acme</span><nav links>...</nav></tng-footer>`

No inputs, outputs or public methods.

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

## Accessibility and keyboard

- TngSearch: Press `/` or Ctrl+K anywhere to focus it; arrows move, Enter chooses, Escape closes.

## Gotchas

- Compose `tng-app-shell` with `tng-header`, `tng-sidebar`, `tng-body` and `tng-footer`; the sidebar is an off canvas drawer on phones.
- `tng-sidebar` takes `items: TngNavItem[]` (`label`, `link`, `icon`, `category`, `children`).
- `TngSidebar` has required inputs: `items`.

---

Source of truth: https://tesserang.dev/shell (this file is generated by `tools/gen-llm.mjs`).
