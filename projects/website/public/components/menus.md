# Menubar and mega menu

> Menu bars, tiered and context menus, mega menus and stacked panel menus.

- Docs page: https://tesserang.dev/menus
- Category: Navigation
- Selectors: `tng-menubar`, `tng-tiered-menu`, `tng-context-menu`, `tng-mega-menu`, `tng-panel-menu`
- Classes: `TngMenubar`, `TngTieredMenu`, `TngContextMenu`, `TngMegaMenu`, `TngPanelMenu`
- Import from: `tesserang`

## Overview

Five ways to present the same `TngMenuItem` model (label, icon, disabled, separator, command, items). All are keyboard operable: arrows move, Right and Left open and close levels, Escape closes, Home and End jump.

## When to use

Use menubar and mega menu when you need this: menu bars, tiered and context menus, mega menus and stacked panel menus.

## When not to use

If this is not quite what you need, look at: [Menu](https://tesserang.dev/components/menu.md) (dropdown menus with icons, separators and submenus); [Scroll top](https://tesserang.dev/components/scroll-top.md) (a button that appears after scrolling and takes you back up); [Tabs and accordion](https://tesserang.dev/components/tabs.md) (switch between panels or fold content away).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngMenubar, TngTieredMenu, TngContextMenu, TngMegaMenu, TngPanelMenu } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-menubar [items]="items" ariaLabel="Main" (itemSelected)="onPick($event)">
  <strong tngMenubarStart>Acme</strong>
  <input tngMenubarEnd placeholder="Search" />
</tng-menubar>
```

```ts
import { Component } from '@angular/core';
import { TngMenubar } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngMenubar],
  template: `
    <tng-menubar [items]="items" ariaLabel="Main" (itemSelected)="onPick($event)">
    <strong tngMenubarStart>Acme</strong>
    <input tngMenubarEnd placeholder="Search" />
    </tng-menubar>
  `,
})
export class Example {
  protected readonly items = []; // your data
  protected onPick(): void {
    // your code
  }
}
```

## More examples

### Menubar

```html
<tng-menubar [items]="items" ariaLabel="Main" (itemSelected)="onPick($event)">
  <strong tngMenubarStart>Acme</strong>
  <input tngMenubarEnd placeholder="Search" />
</tng-menubar>

items: TngMenuItem[] = [
  { label: 'File', items: [{ label: 'New' }, { label: 'Open recent', items: [{ label: 'report.md' }] }] },
  { label: 'Edit', items: [{ label: 'Copy' }, { label: 'Delete', danger: true }] },
  { label: 'Help' },
];
```

### Tiered menu

```html
<button tng-button (click)="tm.toggle($event)">Open</button>
<tng-tiered-menu #tm [popup]="true" [items]="items" />
```

### Context menu

```html
<!-- the target is the element the menu sits in -->
<div class="area">
  Right-click here
  <tng-context-menu [items]="items" />
</div>

<!-- or: <tng-context-menu target="document" [items]="items" /> -->
```

### Mega menu

```html
<tng-mega-menu [items]="mega" />

mega: TngMegaMenuItem[] = [
  { label: 'Products', columns: [
      { label: 'Build', items: [{ label: 'Components' }, { label: 'Charts' }] },
      { label: 'Ship', items: [{ label: 'Docs' }] },
  ] },
  { label: 'About', url: '/about' },
];
```

### Mega menu, vertical

```html
<tng-mega-menu orientation="vertical" [items]="mega" />
```

### Panel menu

```html
<tng-panel-menu [items]="items" [(expanded)]="open" ariaLabel="Navigation" />

open = signal<TngMenuItem[]>([]);   // the items currently expanded
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngMenubar (`tng-menubar`)

Import: `import { TngMenubar } from 'tesserang';`

A horizontal bar of top level entries; entries with `items` open a drop down (sub menus cascade). Left and Right move along the bar (and switch the open drop down), Down or Enter opens, Escape closes. Below 40rem the bar collapses behind a toggle button. <tng-menubar [items]="items"><b tngMenubarStart>Brand</b><input tngMenubarEnd /></tng-menubar>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `TngMenuItem[]` | `[]` | Top-level menu entries, each with an optional submenu. |
| `ariaLabel` | `string` |  | Accessible name of the menu bar. |
| `toggleLabel` | `string` | `'Toggle menu'` | Label of the toggle button shown on narrow screens. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(itemSelected)` | `TngMenuItem` | A leaf item was chosen. |

### TngTieredMenu (`tng-tiered-menu`)

Import: `import { TngTieredMenu } from 'tesserang';`

A menu whose sub menus cascade to the side as tiers. Inline or, with `popup`, floating next to a trigger (`menu.toggle($event)`). Built on the same list as {@link TngMenu}, so the keyboard model is the same: arrows move, Right opens a tier, Left or Escape closes it. <tng-tiered-menu #tm [popup]="true" [items]="items" /> <button (click)="tm.toggle($event)">Open</button>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `TngMenuItem[]` | `[]` | Menu items; an item with children opens a nested submenu. |
| `popup` | `boolean` | `false` | Float next to a trigger instead of rendering inline. |
| `ariaLabel` | `string` |  | Accessible name announced by screen readers. |
| `placement` | `'bottom-start' \| 'bottom-end' \| 'top-start' \| 'top-end' \| 'right' \| 'left'` | `'bottom-start'` | Where a popup menu opens relative to its trigger. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(itemSelected)` | `TngMenuItem` | Emits the item the user selects. |
| `(shown)` | `void` | Emits when the popup menu opens. |
| `(hidden)` | `void` | Emits when the popup menu closes. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `toggle` | `(target: Event \| HTMLElement): void` |  |
| `show` | `(target: Event \| HTMLElement): void` |  |
| `showAt` | `(x: number, y: number): void` |  |
| `hide` | `(): void` |  |

### TngContextMenu (`tng-context-menu`)

Import: `import { TngContextMenu } from 'tesserang';`

A menu that opens at the pointer on right click (or a long press on touch screens) over a target. By default the target is the element the component sits in; set `target` to another element, an `ElementRef`, or `'document'` for the whole page. <div>Right-click me <tng-context-menu [items]="items" /></div>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `TngMenuItem[]` | `[]` | The menu items to show. |
| `target` | `HTMLElement \| ElementRef<HTMLElement> \| 'document'` | `null` | Element, `ElementRef` or `'document'`. Default: the parent element. |
| `ariaLabel` | `string` |  | Accessible name of the menu. |
| `longPress` | `number` | `600` | Open on a long press of this many milliseconds on touch screens; 0 turns it off. |
| `disabled` | `boolean` | `false` | Leave the browser's own menu alone while this is true. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(itemSelected)` | `TngMenuItem` | Emits the item the user chooses. |
| `(shown)` | `void` | Emits when the menu opens. |
| `(hidden)` | `void` | Emits when the menu closes. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `show` | `(e: MouseEvent): void` | Opens at the pointer of a `contextmenu` (or any mouse) event. |
| `showAt` | `(x: number, y: number): void` |  |
| `hide` | `(): void` |  |

### TngMegaMenu (`tng-mega-menu`)

Import: `import { TngMegaMenu } from 'tesserang';`

A bar (or a vertical list) of entries that open a wide panel of several columns. Left and Right (Up and Down when vertical) move along the bar, Down (Right when vertical) or Enter opens the panel, inside it Up and Down walk a column, Left and Right jump columns, Escape closes. <tng-mega-menu [items]="items" />

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `TngMegaMenuItem[]` | `[]` | Top-level menu items with their columns. |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Direction of the menu bar: horizontal (default) or vertical. |
| `ariaLabel` | `string` |  | Accessible name of the menu. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(itemSelected)` | `TngMenuItem \| TngMegaMenuItem` | A link inside a panel (or a top level link) was chosen. |

### TngPanelMenu (`tng-panel-menu`)

Import: `import { TngPanelMenu } from 'tesserang';`

A stacked menu whose entries expand in place to show their children, to any depth. Fits sidebars. `expanded` holds the open items (by reference). Up and Down walk the visible rows, Right opens a branch or enters it, Left closes it or goes to the parent, Enter and Space activate. <tng-panel-menu [items]="items" [(expanded)]="open" />

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `TngMenuItem[]` | `[]` | Menu entries, each with an optional list of nested items. |
| `multiple` | `boolean` | `true` | Allow several branches open at the same level. Default true. |
| `ariaLabel` | `string` |  | Accessible name of the menu. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(expanded)]` | `TngMenuItem[]` | `[]` | The items that are open. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(itemSelected)` | `TngMenuItem` | A leaf item was chosen. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `toggle` | `(it: TngMenuItem, open = !this.isOpen(it)): void` | Opens or closes a branch. |

## Accessibility and keyboard

- TngMenubar: Left and Right move along the bar (and switch the open drop down), Down or Enter opens, Escape closes.
- TngTieredMenu: Built on the same list as {@link TngMenu}, so the keyboard model is the same: arrows move, Right opens a tier, Left or Escape closes it.
- TngMegaMenu: Left and Right (Up and Down when vertical) move along the bar, Down (Right when vertical) or Enter opens the panel, inside it Up and Down walk a column, Left and Right jump columns, Escape closes.

## Related

- [Menu](https://tesserang.dev/components/menu.md): Dropdown menus with icons, separators and submenus.
- [Scroll top](https://tesserang.dev/components/scroll-top.md): A button that appears after scrolling and takes you back up.
- [Tabs and accordion](https://tesserang.dev/components/tabs.md): Switch between panels or fold content away.

---

Source of truth: https://tesserang.dev/menus (this file is generated by `tools/gen-llm.mjs`).
