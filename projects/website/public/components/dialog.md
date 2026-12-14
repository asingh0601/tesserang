# Dialog and drawer

> Modal windows, confirmation prompts and side panels.

- Docs page: https://tesserang.dev/dialog
- Category: Overlay
- Selectors: `tng-dialog`, `inject(TngConfirm)`, `tng-drawer`
- Classes: `TngDialog`, `TngConfirm`, `TngDrawer`
- Import from: `tesserang`

## When to use

Use `tng-dialog` for a modal whose content lives in your template; open it by setting the `visible` model.

## When not to use

To open a component from code and get a result back use `TngDialogService`; for a yes/no question use `TngConfirm`.

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngDialog, TngConfirm, TngDrawer } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-dialog [(visible)]="show" header="Drag me" [draggable]="true" [dismissableMask]="true">
  Press and hold the header, then move the pointer.
</tng-dialog>
```

```ts
import { Component, signal } from '@angular/core';
import { TngDialog } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngDialog],
  template: `
    <tng-dialog [(visible)]="show" header="Drag me" [draggable]="true" [dismissableMask]="true">
    Press and hold the header, then move the pointer.
    </tng-dialog>
  `,
})
export class Example {
  protected readonly show = signal<any>(null); // set the initial value
}
```

## More examples

### dialog.demos.dialog.title

```html
<button tng-button (click)="show.set(true)">Open dialog</button>
<tng-dialog [(visible)]="show" header="Edit profile" width="28rem">
  <p>Body content.</p>
  <div tngFooter>
    <button tng-button variant="outline" (click)="show.set(false)">Cancel</button>
    <button tng-button (click)="show.set(false)">Save</button>
  </div>
</tng-dialog>
```

### dialog.demos.confirm.title

```html
<tng-confirm-dialog />   <!-- once, in the app -->

confirm = inject(TngConfirm);
remove() {
  this.confirm.confirm({
    header: 'Delete project',
    message: 'This removes the project and its files.',
    acceptLabel: 'Delete',
    acceptVariant: 'danger',
    accept: () => this.delete(),
    reject: (why) => console.log(why), // 'reject' or 'cancel'
  });
}
// or: if (await this.confirm.ask({ message: 'Sure?' })) { ... }
```

### dialog.demos.drawer.title

```html
<tng-drawer [(visible)]="open" position="right" header="Filters">
  Content
  <div tngFooter><button tng-button (click)="open.set(false)">Done</button></div>
</tng-drawer>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngDialog (`tng-dialog`)

Import: `import { TngDialog } from 'tesserang';`

A dialog window. Bind `[(visible)]`; project the body, and optionally `<div tngHeader>` and `<div tngFooter>`. The panel is moved to `document.body` while open; the classes of `<tng-dialog class="x">` are copied to its mask (and kept in sync). Traps focus, closes on Escape, locks page scroll and restores focus to the opener on close.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `header` | `string` | `''` | Title text shown in the header. |
| `modal` | `boolean` | `true` | Shows a backdrop and blocks interaction with the page behind. |
| `closable` | `boolean` | `true` | Shows a close button and lets the user dismiss it. When false, Escape and a click on the mask do not close it either: close it from your own code. |
| `closeOnEscape` | `boolean` | `true` | Closes when the user presses Escape. |
| `dismissableMask` | `boolean` | `false` | Close when the backdrop is pressed. |
| `draggable` | `boolean` | `false` | Lets the user drag the dialog by its header. |
| `position` | `TngDialogPosition` | `'center'` | Where the dialog sits on screen: center (default), top or bottom. |
| `width` | `string` | `'30rem'` | CSS width, for example `32rem`. |
| `maxWidth` | `string` | `'calc(100vw - 2rem)'` | Largest CSS width of the dialog. |
| `closeLabel` | `string` | `'Close'` | Accessible label of the close button. |
| `showHeader` | `boolean` | `true` | Shows the header bar with title and close button. When false the title is only the accessible name. |
| `contentStyle` | `Record<string, string> \| string` | `null` | Inline style of the scrolling body, for example `{ 'max-height': '60vh' }`. |
| `panelClass` | `string` | `''` | Extra CSS class names added to the dialog panel. |
| `maskClass` | `string` | `''` | Extra classes on the full-screen mask that holds the panel (the host's own classes are copied there too, so `.my-dialog .tng-dialog__body` works). |
| `resizable` | `boolean` | `false` | Adds a drag handle in the bottom-right corner (also operable with the arrow keys) to resize the dialog. |
| `resizeLabel` | `string` | `'Resize dialog'` | Accessible label of the resize handle. |
| `breakpoints` | `Record<string, string>` | `null` | Width changes below a viewport width, for example `{ '960px': '75vw', '640px': '100vw' }`. The smallest key that is at least the viewport width wins; `100vw` (or `100%`) turns the dialog full-screen. |
| `density` | `'comfortable' \| 'compact' \| 'flush'` | `'comfortable'` | Spacing: `comfortable` (default), `compact` (tighter header, body and footer) or `flush` (no body padding and an edge-to-edge footer, for content that draws its own layout). |
| `radius` | `'md' \| 'lg' \| 'xl'` | `'md'` | Corner radius of the panel: `md` (default), `lg` or `xl`. |
| `headerIcon` | `string` | `''` | Icon name (see `tng-icon`) drawn in a tinted rounded badge before the title. |
| `headerTone` | `'primary' \| 'danger' \| 'warning' \| 'success' \| 'info' \| 'neutral'` | `'primary'` | Colour of the header icon badge. |
| `maxHeight` | `string` | `''` | Largest CSS height of the panel, for example `min(88vh, 900px)`; the body scrolls. Unset keeps the default `100dvh - 2rem`. |
| `footerStack` | `'never' \| 'phone'` | `'never'` | `phone` stacks the footer buttons full width below 480px with the last (primary) button on top. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(visible)]` | `boolean` | `false` | Whether the dialog is open. Two-way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(opened)` | `void` | Emits after it has opened. |
| `(closed)` | `void` | Emits after it has closed. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `close` | `(): void` |  |

### TngConfirm

Import: `import { TngConfirm } from 'tesserang';`

Opens confirmation dialogs. Place one `<tng-confirm-dialog />` in the app, then call `confirm()`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultHeader` | `string` | `'Confirm'` | Default texts, override for other languages. |
| `acceptLabel` | `string` | `'Yes'` | Text of the accept button. |
| `rejectLabel` | `string` | `'No'` | Text of the reject button. |
| `closeLabel` | `string` | `'Close'` | Accessible text of the close button. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `confirm` | `(options: TngConfirmOptions): void` |  |
| `ask` | `(options: Omit<TngConfirmOptions, 'accept' \| 'reject'>): Promise<boolean>` | Same as `confirm`, resolved with the outcome. |
| `resolve` | `(outcome: TngConfirmOutcome): void` | Called by the host once the dialog has been answered. |
| `close` | `(): void` |  |

### TngDrawer (`tng-drawer`)

Import: `import { TngDrawer } from 'tesserang';`

A panel that slides in from an edge of the screen. Bind `[(visible)]`; project the body and optionally `<div tngFooter>`. Traps focus, closes on Escape and restores focus on close.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `header` | `string` | `''` | Title text shown in the header. |
| `position` | `TngDrawerPosition` | `'right'` | Edge the drawer slides in from; right by default. |
| `width` | `string` |  | CSS width (left/right) or height (top/bottom). Default `24rem` / `40dvh`. |
| `modal` | `boolean` | `true` | Shows a backdrop and blocks interaction with the page behind. |
| `closable` | `boolean` | `true` | Shows a close button and lets the user dismiss it. |
| `closeOnEscape` | `boolean` | `true` | Closes when the user presses Escape. |
| `dismissableMask` | `boolean` | `true` | Closes the drawer when the user clicks the backdrop. |
| `closeLabel` | `string` | `'Close'` | Accessible label of the close button. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(visible)]` | `boolean` | `false` | Two-way flag that shows or hides the drawer. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(opened)` | `void` | Emits after it has opened. |
| `(closed)` | `void` | Emits after it has closed. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `close` | `(): void` |  |

## Accessibility and keyboard

- TngDialog: Traps focus, closes on Escape, locks page scroll and restores focus to the opener on close.
- TngDrawer: Traps focus, closes on Escape and restores focus on close.

## Gotchas

- Bind with `[(visible)]="open"`; it closes itself on Escape and (with `dismissableMask`) on a backdrop click.
- Focus is trapped while open and returned to the opener afterwards.
- `TngConfirm` (on this page) needs one `<tng-confirm-dialog />` in the app, next to `<router-outlet />`; without it `confirm()` and `ask()` show nothing.
- `TngConfirm` is a service provided in root: use `inject(TngConfirm)`, do not add it to `providers`.

## Related

- [Overlay and feedback options](https://tesserang.dev/components/overlay-options.md): Tour steps and waiting, bare and inset popovers, dialog frame, badge confirm, cookie notice, banners, messages, spinning icons and tags, multiline tooltips, busy overlay, autosave and clear button.
- [Dynamic dialog](https://tesserang.dev/components/dynamic-dialog.md): Open any component in a dialog from code and get its result.
- [Shortcuts dialog](https://tesserang.dev/components/shortcuts-dialog.md): A cheat sheet of keyboard shortcuts opened with a key, grouped and searchable.
- [Tooltip and popover](https://tesserang.dev/components/tooltip.md): Hints on hover and focus, and anchored floating panels.

---

Source of truth: https://tesserang.dev/dialog (this file is generated by `tools/gen-llm.mjs`).
