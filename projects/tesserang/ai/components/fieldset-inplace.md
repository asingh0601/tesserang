# Fieldset and inplace

> Collapsible grouped sections and click-to-edit content.

- Docs page: https://tesserang.dev/fieldset-inplace
- Category: Display
- Selectors: `tng-fieldset`, `tng-inplace`
- Classes: `TngFieldset`, `TngInplace`
- Import from: `tesserang`

## When to use

Use fieldset and inplace when you need this: collapsible grouped sections and click-to-edit content.

## When not to use

If this is not quite what you need, look at: [Comment thread](https://tesserang.dev/components/comment-thread.md) (nested comments with replies, edit and delete); [Diff viewer](https://tesserang.dev/components/diff-viewer.md) (compare two texts side by side or inline); [Flags](https://tesserang.dev/components/flags.md) (country flags as inline SVG, with a searchable gallery); [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md) (inline notices, anchored confirmations and a blocking cover with a spinner).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngFieldset, TngInplace } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-fieldset legend="Advanced options" [toggleable]="true" [(collapsed)]="collapsed">
  Content here
</tng-fieldset>
```

```ts
import { Component, signal } from '@angular/core';
import { TngFieldset } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngFieldset],
  template: `
    <tng-fieldset legend="Advanced options" [toggleable]="true" [(collapsed)]="collapsed">
    Content here
    </tng-fieldset>
  `,
})
export class Example {
  protected readonly collapsed = signal<any>(null); // set the initial value
}
```

## More examples

### fieldset-inplace.inplace.title

```html
<tng-inplace [(active)]="editing" [closable]="true">
  <span display>{{ title }}</span>
  <input content tngInputText [(ngModel)]="title" />
</tng-inplace>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngFieldset (`tng-fieldset`)

Import: `import { TngFieldset } from 'tesserang';`

A grouped section with a legend. With `toggleable` the legend becomes a button that collapses the content. Bind `[(collapsed)]` to control it. Project a custom legend with `<ng-container legend>`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `legend` | `string` | `''` | Text of the legend shown on the fieldset border. |
| `toggleable` | `boolean` | `false` | Lets the user collapse and expand the content by clicking the legend. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(collapsed)]` | `boolean` | `false` | Two-way flag that is true while the content is collapsed. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(toggled)` | `{ originalEvent: Event; collapsed: boolean }` | Fires after the user expands or collapses the section. |

### TngInplace (`tng-inplace`)

Import: `import { TngInplace } from 'tesserang';`

Click-to-edit. Shows `<ng-container display>` until activated (click, Enter or Space), then shows `<ng-container content>`. Bind `[(active)]` to control it; Escape or the close button deactivates.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `disabled` | `boolean` | `false` | Prevents switching to the editing content. |
| `closable` | `boolean` | `false` | Shows a close button beside the content. |
| `closeLabel` | `string` | `'Close'` | Accessible label of the close button. |
| `ariaLabel` | `string` |  | Accessible name of the display trigger. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(active)]` | `boolean` | `false` | Two-way flag that is true while the editing content is shown. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(activated)` | `Event` | Emits when the editing content is shown. |
| `(deactivated)` | `Event` | Emits when the display content is shown again. |

## Accessibility and keyboard

- TngInplace: Bind `[(active)]` to control it; Escape or the close button deactivates.

## Related

- [Comment thread](https://tesserang.dev/components/comment-thread.md): Nested comments with replies, edit and delete.
- [Diff viewer](https://tesserang.dev/components/diff-viewer.md): Compare two texts side by side or inline.
- [Flags](https://tesserang.dev/components/flags.md): Country flags as inline SVG, with a searchable gallery.
- [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md): Inline notices, anchored confirmations and a blocking cover with a spinner.

---

Source of truth: https://tesserang.dev/fieldset-inplace (this file is generated by `tools/gen-llm.mjs`).
