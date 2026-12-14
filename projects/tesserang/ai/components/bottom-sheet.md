# Bottom sheet

> A sheet that slides up from the bottom with snap points, built for phones.

- Docs page: https://tesserang.dev/bottom-sheet
- Category: Overlay
- Selectors: `tng-bottom-sheet`
- Classes: `TngBottomSheet`
- Import from: `tesserang`

## When to use

Use bottom sheet when you need this: a sheet that slides up from the bottom with snap points, built for phones.

## When not to use

If this is not quite what you need, look at: [Shortcuts dialog](https://tesserang.dev/components/shortcuts-dialog.md) (a cheat sheet of keyboard shortcuts opened with a key, grouped and searchable).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngBottomSheet } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<button (click)="open.set(true)">Filters</button>
<tng-bottom-sheet [(open)]="open" [(snapIndex)]="snap" [snapPoints]="[25, 60, 100]" ariaLabel="Filters">
  <div tngSheetHeader><h2>Filters</h2></div>
  ...the content...
</tng-bottom-sheet>
```

```ts
import { Component, signal } from '@angular/core';
import { TngBottomSheet } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngBottomSheet],
  template: `
    <button (click)="open.set(true)">Filters</button>
    <tng-bottom-sheet [(open)]="open" [(snapIndex)]="snap" [snapPoints]="[25, 60, 100]" ariaLabel="Filters">
    <div tngSheetHeader><h2>Filters</h2></div>
    ...the content...
    </tng-bottom-sheet>
  `,
})
export class Example {
  protected readonly open = signal<any>(null); // set the initial value
  protected readonly snap = signal<any>(null); // set the initial value
}
```

## More examples

### bottom-sheet.demos.snap.title

```html
<button tng-button (click)="open.set(true)">Open filters</button>

<tng-bottom-sheet [(open)]="open" [(snapIndex)]="snap" [snapPoints]="[25, 60, 100]" ariaLabel="Filters" (dismissed)="reason.set($event)">
  <div tngSheetHeader>
    <h2>Filters</h2>
  </div>
  <!-- any content; it scrolls inside the sheet -->
  <label><input type="checkbox" /> On sale</label>
</tng-bottom-sheet>
```

```ts
import { Component, signal } from '@angular/core';
import { TngBottomSheet, TngSheetDismissReason } from 'tesserang';

@Component({ imports: [TngBottomSheet], template: `<!-- the HTML tab -->` })
export class Filters {
  open = signal(false);
  snap = signal(0); // index into the sorted snap points
  reason = signal<TngSheetDismissReason | 'none'>('none'); // 'escape' | 'backdrop' | 'drag' | 'handle'
}
```

### bottom-sheet.demos.locked.title

```html
<tng-bottom-sheet [(open)]="pinned" [dismissible]="false" [snapPoints]="[35, 80]" [backdrop]="false" ariaLabel="Order summary">
  <div tngSheetHeader><h2>Order summary</h2></div>
  <button tng-button (click)="pinned.set(false)">Place order</button>
</tng-bottom-sheet>
```

### bottom-sheet.demos.panel.title

```html
<tng-bottom-sheet [(open)]="panel" [modal]="false" [snapPoints]="[20, 45]" maxWidth="44rem" ariaLabel="Console">
  <div tngSheetHeader><h2>Console</h2></div>
  <pre>...</pre>
</tng-bottom-sheet>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngBottomSheet (`tng-bottom-sheet`)

Import: `import { TngBottomSheet } from 'tesserang';`

A sheet that slides up from the bottom of the screen and rests at snap points (for example 25%, 60% and 100% of the viewport height). Drag or flick the handle, or drag the content when it is scrolled to the top; modal by default with a backdrop, focus trap, focus return, Escape and scroll lock, or non-modal as a bottom panel for desktop. Bind `[(open)]` and `[(snapIndex)]`. The handle is a button: Up and Down change the snap, Down on the lowest snap closes. <tng-bottom-sheet [(open)]="open" [snapPoints]="[30, 60, 100]">Content</tng-bottom-sheet>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `snapPoints` | `number[]` | `[30, 60, 100]` | Snap heights in percent of the viewport height. Unsorted, duplicate or out-of-range values are cleaned. |
| `modal` | `boolean` | `true` | Modal sheets dim the page, trap focus, lock page scroll and close on Escape or a backdrop click. Off makes a bottom panel. |
| `backdrop` | `boolean` | `true` | Show the dimming backdrop (modal only). Without it a transparent layer still blocks the page. |
| `dismissible` | `boolean` | `true` | Allow closing by Escape, backdrop click, dragging down and Down on the lowest snap. Off keeps the sheet at its lowest snap. |
| `showHandle` | `boolean` | `true` | Show the drag handle button at the top. |
| `maxWidth` | `string` | `''` | CSS width limit, for example `40rem`, to use the sheet as a centred bottom panel on wide screens. |
| `ariaLabel` | `string` | `'Bottom sheet'` | Accessible name of the sheet. |
| `handleLabel` | `string` | `'Resize sheet'` | Accessible name of the handle button. |
| `handleHint` | `string` | `'Press Up or Down to change the height. Down on the lowest height closes the sheet.'` | Description read with the handle. |
| `snapText` | `string` | `'Sheet height {percent} percent, step {index} of {count}'` | Spoken after a snap change; `{percent}`, `{index}` and `{count}` are replaced. |
| `closedText` | `string` | `'Sheet closed'` | Spoken when the sheet closes. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(open)]` | `boolean` | `false` | Whether the sheet is open. |
| `[(snapIndex)]` | `number` | `0` | Index of the snap point the sheet rests at (in the sorted list). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(dismissed)` | `TngSheetDismissReason` | Emits why the sheet closed itself (not when the app sets `open` to false). |

## Accessibility and keyboard

- TngBottomSheet: Drag or flick the handle, or drag the content when it is scrolled to the top; modal by default with a backdrop, focus trap, focus return, Escape and scroll lock, or non-modal as a bottom panel for desktop.

## Related

- [Shortcuts dialog](https://tesserang.dev/components/shortcuts-dialog.md): A cheat sheet of keyboard shortcuts opened with a key, grouped and searchable.

---

Source of truth: https://tesserang.dev/bottom-sheet (this file is generated by `tools/gen-llm.mjs`).
