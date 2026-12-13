# Split button

> A button with a menu of related actions.

- Docs page: https://tesserang.dev/split-button
- Category: Form
- Selectors: `tng-split-button`
- Classes: `TngSplitButton`
- Import from: `tesserang`

## Overview

A primary action joined to a trigger that opens a menu of related actions. The menu uses the same item model as `tng-menu`, so separators, icons, links, disabled and destructive items all work.

## When to use

Use split button when you need this: a button with a menu of related actions.

## When not to use

If this is not quite what you need, look at: [Button](https://tesserang.dev/components/button.md) (variants, sizes and a loading state for buttons and links); [Choice controls](https://tesserang.dev/components/choice.md) (binary and grouped choices that work with forms); [Listbox and tree select](https://tesserang.dev/components/list-pickers.md) (always-visible lists, a dropdown showing a tree, and nested cascading options); [Select](https://tesserang.dev/components/select.md) (single select, multi-select with chips, and autocomplete).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngSplitButton } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-split-button label="Save" icon="check" [items]="saveItems" (clicked)="log('Saved')" />
```

```ts
import { Component } from '@angular/core';
import { TngSplitButton } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngSplitButton],
  template: `
    <tng-split-button label="Save" icon="check" [items]="saveItems" (clicked)="log('Saved')" />
  `,
})
export class Example {
  protected readonly saveItems = []; // your data
  protected log(): void {
    // your code
  }
}
```

## More examples

### Variants

```html
<tng-split-button label="Solid" [items]="saveItems" />
<tng-split-button label="Outline" variant="outline" [items]="saveItems" />
<tng-split-button label="Text" variant="text" [items]="saveItems" />
<tng-split-button label="Delete" variant="danger" [items]="deleteItems" />
```

```ts
import { TngMenuItem, TngSplitButton } from 'tesserang';

@Component({ imports: [TngSplitButton], templateUrl: './page.html' })
export class Page {
  readonly saveItems: TngMenuItem[] = [
    { label: 'Save as draft', icon: 'file', command: () => this.log('Saved as draft') },
    { label: 'Save and close', icon: 'check', command: () => this.log('Saved and closed') },
    { separator: true },
    { label: 'Download copy', icon: 'download' },
  ];
}
```

### Sizes

```html
<tng-split-button label="Small" size="sm" [items]="saveItems" />
<tng-split-button label="Medium" size="md" [items]="saveItems" />
<tng-split-button label="Large" size="lg" [items]="saveItems" />
```

```ts
import { TngMenuItem, TngSplitButton } from 'tesserang';

@Component({ imports: [TngSplitButton], templateUrl: './page.html' })
export class Page {
  readonly saveItems: TngMenuItem[] = [
    { label: 'Save as draft', icon: 'file', command: () => this.log('Saved as draft') },
    { label: 'Save and close', icon: 'check', command: () => this.log('Saved and closed') },
    { separator: true },
    { label: 'Download copy', icon: 'download' },
  ];
}
```

### Menu position

```html
<tng-split-button label="Below, start" placement="bottom-start" [items]="saveItems" />
<tng-split-button label="Below, end" placement="bottom-end" [items]="saveItems" />
<tng-split-button label="Above" placement="top-end" [items]="saveItems" />
```

```ts
import { TngMenuItem, TngSplitButton } from 'tesserang';

@Component({ imports: [TngSplitButton], templateUrl: './page.html' })
export class Page {
  readonly saveItems: TngMenuItem[] = [
    { label: 'Save as draft', icon: 'file', command: () => this.log('Saved as draft') },
    { label: 'Save and close', icon: 'check', command: () => this.log('Saved and closed') },
    { separator: true },
    { label: 'Download copy', icon: 'download' },
  ];
}
```

### Loading and disabled

```html
<tng-split-button label="Publishing" [loading]="true" [items]="saveItems" />
<tng-split-button label="Disabled" [disabled]="true" [items]="saveItems" />
```

```ts
import { TngMenuItem, TngSplitButton } from 'tesserang';

@Component({ imports: [TngSplitButton], templateUrl: './page.html' })
export class Page {
  readonly saveItems: TngMenuItem[] = [
    { label: 'Save as draft', icon: 'file', command: () => this.log('Saved as draft') },
    { label: 'Save and close', icon: 'check', command: () => this.log('Saved and closed') },
    { separator: true },
    { label: 'Download copy', icon: 'download' },
  ];
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngSplitButton (`tng-split-button`)

Import: `import { TngSplitButton } from 'tesserang';`

A primary action button joined to a trigger that opens a menu of related actions. The menu is a {@link TngMenu}, so items, separators, icons, links and sub menus work the same way. The trigger opens the menu with Click, Enter, Space or ArrowDown, Escape closes it and focus returns to the trigger. <tng-split-button label="Save" [items]="items" (clicked)="save()" />

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `''` | Text of the primary button (used when no content is projected). |
| `icon` | `string` |  | Name of a `tng-icon` shown before the label. |
| `items` | `TngMenuItem[]` | `[]` | Menu entries: the same model as `tng-menu` (separators, icons, commands, links, sub menus). |
| `variant` | `TngButtonVariant` | `'solid'` | Visual style, shared with `tng-button`: solid, outline, text or danger. |
| `size` | `TngButtonSize` | `'md'` | Size, shared with `tng-button`: sm, md or lg. |
| `disabled` | `boolean` | `false` | Disables the primary button and the menu trigger. |
| `loading` | `boolean` | `false` | Shows a spinner on the primary button and blocks it while true. |
| `placement` | `'bottom-start' \| 'bottom-end' \| 'top-start' \| 'top-end' \| 'right' \| 'left'` | `'bottom-end'` | Where the menu opens relative to the trigger. |
| `menuLabel` | `string` | `'More actions'` | Accessible name of the menu trigger and of the menu. |
| `ariaLabel` | `string` |  | Accessible name of the whole button group (optional). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(clicked)` | `MouseEvent` | The primary button was clicked. |
| `(itemSelected)` | `TngMenuItem` | A menu item without a sub menu was chosen. |
| `(shown)` | `void` | The menu opened. |
| `(hidden)` | `void` | The menu closed. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `show` | `(): void` | Opens the menu. |
| `hide` | `(): void` | Closes the menu and returns focus to the trigger. |

## Accessibility and keyboard

- The trigger is a button with `aria-haspopup="menu"`, `aria-expanded` and an accessible name (`menuLabel`, default "More actions").
- Enter, Space, click or ArrowDown on the trigger opens the menu and focuses the first item.
- Arrow keys, Home, End and typing a letter move inside the menu; Escape closes it and focus returns to the trigger.
- The primary button and the trigger are two tab stops. While `loading` the primary button is blocked and announced busy.
- Provide a translated `menuLabel` for non English apps.
- TngSplitButton: The trigger opens the menu with Click, Enter, Space or ArrowDown, Escape closes it and focus returns to the trigger.

## Related

- [Button](https://tesserang.dev/components/button.md): Variants, sizes and a loading state for buttons and links.
- [Choice controls](https://tesserang.dev/components/choice.md): Binary and grouped choices that work with forms.
- [Listbox and tree select](https://tesserang.dev/components/list-pickers.md): Always-visible lists, a dropdown showing a tree, and nested cascading options.
- [Select](https://tesserang.dev/components/select.md): Single select, multi-select with chips, and autocomplete.

---

Source of truth: https://tesserang.dev/split-button (this file is generated by `tools/gen-llm.mjs`).
