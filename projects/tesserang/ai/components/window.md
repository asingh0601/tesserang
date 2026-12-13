# Window

> A draggable, resizable window with minimise and maximise.

- Docs page: https://tesserang.dev/window
- Category: Overlay
- Selectors: `tng-window`
- Classes: `TngWindow`
- Import from: `tesserang`

## Overview

A floating, non-modal window: drag it by the title bar, resize it from any edge or corner, minimise it to a chip, maximise it, and stack several of them. The page behind stays usable. On a phone it opens maximised.

## When to use

Use window when you need this: a draggable, resizable window with minimise and maximise.

## When not to use

If this is not quite what you need, look at: [Dialog and drawer](https://tesserang.dev/components/dialog.md) (modal windows, confirmation prompts and side panels); [Tooltip and popover](https://tesserang.dev/components/tooltip.md) (hints on hover and focus, and anchored floating panels).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngWindow } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-window header="Inspector" [(open)]="inspector" [position]="{ x: 200, y: 160 }" [closeOnEscape]="true">
  <p>Selected: order-4821</p>
</tng-window>
```

```ts
import { Component, signal } from '@angular/core';
import { TngWindow } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngWindow],
  template: `
    <tng-window header="Inspector" [(open)]="inspector" [position]="{ x: 200, y: 160 }" [closeOnEscape]="true">
    <p>Selected: order-4821</p>
    </tng-window>
  `,
})
export class Example {
  protected readonly inspector = signal<any>(null); // set the initial value
}
```

## More examples

### Two windows that stack

```html
<button tng-button (click)="notes.set(true); inspector.set(true)">Open two windows</button>

<tng-window header="Notes" [(open)]="notes" [position]="{ x: 56, y: 96 }" [size]="{ width: 360, height: 260 }">
  <p>Agenda for Thursday</p>
  <div tngFooter><button tng-button size="sm" (click)="notes.set(false)">Done</button></div>
</tng-window>

<tng-window header="Inspector" [(open)]="inspector" [position]="{ x: 200, y: 160 }" [closeOnEscape]="true">
  <p>Selected: order-4821</p>
</tng-window>
```

```ts
import { Component, signal } from '@angular/core';
import { TngButton, TngWindow } from 'tesserang';

@Component({
  imports: [TngButton, TngWindow],
  templateUrl: './workspace.html',
})
export class Workspace {
  protected readonly notes = signal(false);
  protected readonly inspector = signal(false);
}
```

### Position and size as models

```html
<tng-window
  header="Live panel"
  [(open)]="panel"
  [(position)]="pos"
  [(size)]="size"
  [minWidth]="260" [minHeight]="160"
  [maxWidth]="640" [maxHeight]="480">
  ...
</tng-window>
```

```ts
import { signal } from '@angular/core';
import { TngWindowPoint, TngWindowSize } from 'tesserang';

panel = signal(false);
pos = signal<TngWindowPoint | null>(null); // null: placed by cascade on open
size = signal<TngWindowSize>({ width: 380, height: 260 });
```

### Fixed window with a header slot

```html
<tng-window header="Export" [(open)]="fixed" [resizable]="false" [minimizable]="false" [maximizable]="false">
  <span tngHeader> &middot; 3 files</span>
  <p>Not resizable, minimisable or maximisable.</p>
  <div tngFooter>
    <button tng-button variant="outline" size="sm" (click)="fixed.set(false)">Cancel</button>
    <button tng-button size="sm">Export</button>
  </div>
</tng-window>
```

```ts
fixed = signal(false);
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngWindow (`tng-window`)

Import: `import { TngWindow } from 'tesserang';`

A floating, non-modal window. Bind `[(open)]`, give it a `header`, and project the body; optionally `<div tngHeader>` extra title content and `<div tngFooter>` footer content. Drag by the title bar, resize from any edge or corner, minimise to a chip, maximise (also by double click on the title bar). Alt+arrows move it and Alt+Shift+arrows resize it. On a phone it opens maximised.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `header` | `string` | `''` | Title shown in the title bar. |
| `ariaLabel` | `string` | `''` | Accessible name of the window; falls back to the header text. |
| `minWidth` | `number` | `240` | Smallest width the user can resize to. |
| `minHeight` | `number` | `140` | Smallest height the user can resize to. |
| `maxWidth` | `number` | `Infinity` | Largest width the user can resize to (the viewport also limits it). |
| `maxHeight` | `number` | `Infinity` | Largest height the user can resize to (the viewport also limits it). |
| `resizable` | `boolean` | `true` | Lets the user resize from the edges and corners. |
| `minimizable` | `boolean` | `true` | Shows the minimise button. |
| `maximizable` | `boolean` | `true` | Shows the maximise button and maximises on a double click of the title bar. |
| `closable` | `boolean` | `true` | Shows the close button. |
| `closeOnEscape` | `boolean` | `false` | Closes the focused window when the user presses Escape. |
| `maximizeOnMobile` | `boolean` | `true` | Opens maximised on a narrow screen. |
| `mobileBreakpoint` | `number` | `480` | Viewport width in pixels at or below which the mobile behaviour applies. |
| `keyboardStep` | `number` | `16` | Pixels one Alt+arrow press moves (or resizes, with Shift). |
| `closeLabel` | `string` | `'Close'` | Accessible label of the close button. |
| `minimiseLabel` | `string` | `'Minimise'` | Accessible label of the minimise button. |
| `maximiseLabel` | `string` | `'Maximise'` | Accessible label of the maximise button. |
| `restoreLabel` | `string` | `'Restore'` | Accessible label of the restore button and of the minimised chip. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(open)]` | `boolean` | `false` | Whether the window is open. Two-way bindable. |
| `[(position)]` | `TngWindowPoint` | `null` | Position of the top left corner in CSS pixels. Two-way bindable; null places it by cascade when it opens. |
| `[(size)]` | `TngWindowSize` | `{ width: 480, height: 320 }` | Size in CSS pixels. Two-way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(closed)` | `void` | Emits after the window has closed. |
| `(minimised)` | `boolean` | Emits true when the window is minimised and false when it is restored from a chip. |
| `(maximised)` | `boolean` | Emits true when the window is maximised and false when it is restored to its size. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `bringToFront` | `(): void` | Brings the window above every other window. |
| `minimise` | `(): void` | Minimises the window to a chip at the bottom of the screen. |
| `restore` | `(): void` | Brings a minimised window back and focuses it. |
| `maximise` | `(): void` | Maximises the window to fill the viewport. |
| `unmaximise` | `(): void` | Returns a maximised window to its previous position and size. |
| `toggleMaximise` | `(): void` | Maximises, or restores when it already is maximised. |
| `close` | `(): void` | Closes the window. |

## Accessibility and keyboard

- The window is `role="dialog"` with `aria-modal="false"` and is named by `ariaLabel` or its header.
- Focus moves into the window when it opens (the first control, not the title bar buttons) and returns to the element that opened it when it closes.
- `Alt` + arrow keys move the window; `Alt` + `Shift` + arrow keys resize it from the bottom right corner (`keyboardStep` pixels at a time).
- `Esc` closes the window that has focus when `closeOnEscape` is set; other windows stay open. Every button label is an input.
- **Inside the viewport.** Dragging, resizing and keyboard moves stop at the screen edges, and a browser resize pulls the window back in. The maths are exported as `tngWindowMove`, `tngWindowResize`, `tngWindowClamp` and `tngWindowKeyboard`.

## Related

- [Dialog and drawer](https://tesserang.dev/components/dialog.md): Modal windows, confirmation prompts and side panels.
- [Tooltip and popover](https://tesserang.dev/components/tooltip.md): Hints on hover and focus, and anchored floating panels.

---

Source of truth: https://tesserang.dev/window (this file is generated by `tools/gen-llm.mjs`).
