# Dock and speed dial

> A magnifying icon dock and a floating action button that fans out.

- Docs page: https://tesserang.dev/dock
- Category: Navigation
- Selectors: `tng-dock`, `tng-speed-dial`
- Classes: `TngDock`, `TngSpeedDial`
- Import from: `tesserang`

## Overview

A dock magnifies icons near the pointer; a speed dial fans a few actions out of one round button. Both take `TngMenuItem`-style items (label, icon, disabled, command, url).

## When to use

Use dock and speed dial when you need this: a magnifying icon dock and a floating action button that fans out.

## When not to use

If this is not quite what you need, look at: [Scroll top](https://tesserang.dev/components/scroll-top.md) (a button that appears after scrolling and takes you back up).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngDock, TngSpeedDial } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-dock [items]="apps" ariaLabel="Applications" (itemSelected)="onOpen($event)" />
```

```ts
import { Component } from '@angular/core';
import { TngDock } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngDock],
  template: `
    <tng-dock [items]="apps" ariaLabel="Applications" (itemSelected)="onOpen($event)" />
  `,
})
export class Example {
  protected readonly apps = []; // your data
  protected onOpen(): void {
    // your code
  }
}
```

## More examples

### Dock

```html
<tng-dock [items]="apps" ariaLabel="Applications" (itemSelected)="onOpen($event)" />

apps: TngDockItem[] = [
  { label: 'Home', icon: 'home' },
  { label: 'Files', icon: 'folder' },
  { label: 'Logo', image: '/assets/logo.svg', command: () => this.open() },
  { separator: true },
  { label: 'Settings', icon: 'sliders' },
];
```

### Dock on the left

```html
<tng-dock [items]="apps" position="left" [size]="40" [magnification]="1.5" />
```

### Directions and types

```html
<tng-speed-dial [items]="actions" direction="up" />
<tng-speed-dial [items]="actions" type="semi-circle" direction="up" />
<tng-speed-dial [items]="actions" type="quarter-circle" direction="up-right" />
<tng-speed-dial [items]="actions" type="circle" />

/* pin it to a corner */
tng-speed-dial { position: fixed; right: 1.5rem; bottom: 1.5rem; }
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngDock (`tng-dock`)

Import: `import { TngDock } from 'tesserang';`

A bar of large icons that magnify near the pointer, like an application dock. Items grow with a smooth curve and push their neighbours aside; the dock itself keeps its size, so leave room on the side the icons grow into. Arrow keys move between items. Magnification is off with reduced motion. <tng-dock [items]="apps" position="bottom" />

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `TngDockItem[]` | `[]` | Dock items to display. |
| `position` | `TngDockPosition` | `'bottom'` | Screen edge the dock is attached to; bottom by default. |
| `size` | `number` | `48` | Size of an item at rest, in px. |
| `magnification` | `number` | `1.6` | Scale of the item under the pointer. 1 turns magnification off. |
| `distance` | `number` | `110` | Distance in px over which the effect fades out. |
| `ariaLabel` | `string` |  | Accessible name announced by screen readers. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(itemSelected)` | `TngDockItem` | Emits the dock item the user activates. |

### TngSpeedDial (`tng-speed-dial`)

Import: `import { TngSpeedDial } from 'tesserang';`

A round action button that fans out a set of smaller actions: in a line (`linear`), around it (`circle`), on a half circle or on a quarter circle. Position it yourself (for example `position: fixed` in the corner), and choose a `direction` that opens toward free space. Escape closes, arrow keys move between the actions. <tng-speed-dial [items]="actions" direction="up" />

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `TngMenuItem[]` | `[]` | Actions shown when the dial is open. |
| `type` | `TngSpeedDialType` | `'linear'` | Layout of the actions: linear (default), circle, semi-circle or quarter-circle. |
| `direction` | `TngSpeedDialDirection` | `'up'` | Direction the actions open in, such as up (default), down, left, right or a diagonal. |
| `spacing` | `number` | `52` | Distance in px between action centres (linear). |
| `radius` | `number` | `96` | Distance in px from the main button's centre to the actions (curved types). |
| `icon` | `string` | `''` | `tng-icon` name of the main button; empty draws a plus. |
| `openIcon` | `string` | `''` | Icon shown while open; empty keeps the main icon (it then rotates). |
| `label` | `string` | `'Actions'` | Accessible name of the main button. |
| `disabled` | `boolean` | `false` | Disables the control and blocks user interaction. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(open)]` | `boolean` | `false` | Whether the actions are shown. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(itemSelected)` | `TngMenuItem` | Emits the action the user selects. |

## Accessibility and keyboard

- TngDock: Arrow keys move between items.
- TngSpeedDial: Escape closes, arrow keys move between the actions.

## Related

- [Scroll top](https://tesserang.dev/components/scroll-top.md): A button that appears after scrolling and takes you back up.

---

Source of truth: https://tesserang.dev/dock (this file is generated by `tools/gen-llm.mjs`).
