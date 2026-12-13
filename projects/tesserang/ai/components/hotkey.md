# Hotkeys

> Keyboard shortcuts on any element and an overlay that lists them.

- Docs page: https://tesserang.dev/hotkey
- Category: Navigation
- Selectors: `[tngHotkey]`, `tng-hotkey-cheatsheet`
- Classes: `TngHotkey`, `TngHotkeyCheatsheet`
- Import from: `tesserang`

## Overview

`tngHotkey` runs code when a keyboard shortcut is pressed; `tng-hotkey-cheatsheet` lists every shortcut that has a description. One document listener serves all of them. Press `?` anywhere on this page to see the list of the shortcuts used in the demos below.

## When to use

Use hotkeys when you need this: keyboard shortcuts on any element and an overlay that lists them.

## When not to use

If this is not quite what you need, look at: [Shortcuts dialog](https://tesserang.dev/components/shortcuts-dialog.md) (a cheat sheet of keyboard shortcuts opened with a key, grouped and searchable).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngHotkey, TngHotkeyCheatsheet } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<input tngInputText [(ngModel)]="note"
  tngHotkey="ctrl+enter" allowInInputs description="Send the note" (triggered)="send()" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngHotkey, TngInputText } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngHotkey, TngInputText],
  template: `
    <input tngInputText [(ngModel)]="note"
    tngHotkey="ctrl+enter" allowInInputs description="Send the note" (triggered)="send()" />
  `,
})
export class Example {
  protected readonly note = signal<any>(null); // set the initial value
  protected send(): void {
    // your code
  }
}
```

## More examples

### Save with Ctrl+S or Cmd+S

```html
<button
  tng-button
  tngHotkey="mod+s"
  description="Save the document"
  group="Document"
  (triggered)="save()"
>Save</button>
```

```ts
saved = signal(0);
save() { this.saved.update((n) => n + 1); }
```

### Several modifiers and a sequence

```html
<span tngHotkey="alt+shift+p" description="Open the command palette" group="Navigation" (triggered)="palette()"></span>
<span tngHotkey="g then h" description="Go to home" group="Navigation" (triggered)="go('/')"></span>
<span tngHotkey="g then i" description="Go to the inbox" group="Navigation" (triggered)="go('/inbox')"></span>
```

```ts
// the directive can sit on any element, even one that is never shown
go(url: string) { this.router.navigateByUrl(url); }
```

### Element scope and allowInInputs

```html
<div tabindex="0" tngHotkey="e" scope="element" description="Edit the focused panel" (triggered)="toggleEdit()">
  <input tngInputText [(ngModel)]="note"
    tngHotkey="ctrl+enter" allowInInputs description="Send the note" (triggered)="send()" />
</div>
```

```ts
note = '';
send() { this.api.post(this.note); this.note = ''; }
```

### Open it from a button or with the question mark

```html
<tng-hotkey-cheatsheet [(visible)]="sheet" />
<button tng-button (click)="sheet.set(true)">Show shortcuts</button>
```

```ts
sheet = signal(false);
// <tng-hotkey-cheatsheet trigger="" /> turns the question mark off.
// Register shortcuts in code too:
private hotkeys = inject(TngHotkeyService);
constructor() {
  const off = this.hotkeys.register('mod+k', () => this.search(), { description: 'Search', group: 'Navigation' });
  inject(DestroyRef).onDestroy(off);
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngHotkey (`[tngHotkey]`)

Import: `import { TngHotkey } from 'tesserang';`

Runs `triggered` when a keyboard shortcut is pressed: `<button tngHotkey="mod+s" (triggered)="save()">`. The value is a combo such as `mod+s` (`mod` is Cmd on Apple platforms, Ctrl elsewhere), `ctrl+shift+p`, `?`, or a sequence such as `g then h` (the next key must come within one second).

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `combo` (required) | `string` |  | The shortcut, for example `mod+s`, `ctrl+shift+p` or `g then h`. |
| `scope` | `'global' \| 'element'` | `'global'` | `global` listens on the whole page; `element` only when the key press happens inside the host element. |
| `preventDefault` | `boolean` | `true` | Call `preventDefault()` on the key event (stops the browser's own Ctrl+S, for example). |
| `allowInInputs` | `boolean` | `false` | Also fire while the user types in an input, textarea, select or editable element. |
| `description` | `string` | `''` | Text for the cheat sheet. Shortcuts without a description are not listed there. |
| `group` | `string` | `''` | Group heading in the cheat sheet. |
| `disabled` | `boolean` | `false` | Turns the shortcut off. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(triggered)` | `KeyboardEvent` | Emits the keyboard event when the shortcut is pressed. |

### TngHotkeyCheatsheet (`tng-hotkey-cheatsheet`)

Import: `import { TngHotkeyCheatsheet } from 'tesserang';`

A dialog that lists every registered shortcut with a description, grouped, with key caps. It opens when the user presses `?` (change it with `trigger`). Bind `[(visible)]` to open it from a button too.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `trigger` | `string` | `'?'` | The key that opens it. Empty turns the shortcut off. |
| `header` | `string` | `'Keyboard shortcuts'` | Dialog title. |
| `emptyText` | `string` | `'No keyboard shortcuts are registered on this page.'` | Text when no shortcut has a description. |
| `defaultGroup` | `string` | `'General'` | Heading for shortcuts that have no group. |
| `thenLabel` | `string` | `'then'` | Word between the steps of a sequence such as `g then h`. |
| `triggerDescription` | `string` | `'Show keyboard shortcuts'` | Description of the trigger key itself in the list. |
| `triggerGroup` | `string` | `'Help'` | Group of the trigger key itself in the list. |
| `closeLabel` | `string` | `'Close'` | Accessible label of the close button. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(visible)]` | `boolean` | `false` | Whether the cheat sheet is open. Two-way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(triggered)` | `KeyboardEvent` | Emits when the user opened the cheat sheet with the trigger key. |

## Accessibility and keyboard

- Shortcuts are an extra: every action should stay reachable with the mouse and the Tab key. Put a shortcut on the control that performs the action, so a screen reader user finds the same thing.
- Single key shortcuts (`?`, `E`) are off while a text field has focus, which keeps typing and speech input safe. Consider letting users turn them off (WCAG 2.1.4) by binding `disabled` to a setting.
- The cheat sheet is a dialog: focus is trapped, `Esc` or the close button closes it and focus returns to where it was. Each shortcut is a row with its key caps in `kbd` elements.
- All visible text (`header`, `emptyText`, `defaultGroup`, `thenLabel`, `triggerDescription`, `closeLabel`) is an input so you can translate it.
- Names: `enter`, `escape`/`esc`, `space`, `tab`, `arrowup`/`up`, `backspace`, `delete`, `f1` to `f12`, `plus` or `ctrl++` for the plus key.
- TngHotkey: Runs `triggered` when a keyboard shortcut is pressed: `<button tngHotkey="mod+s" (triggered)="save()">`.

## Gotchas

- `TngHotkey` has required inputs: `combo`.
- `TngHotkey` is a directive: put `[tngHotkey]` on an element, it is not a tag of its own.

## Related

- [Shortcuts dialog](https://tesserang.dev/components/shortcuts-dialog.md): A cheat sheet of keyboard shortcuts opened with a key, grouped and searchable.

---

Source of truth: https://tesserang.dev/hotkey (this file is generated by `tools/gen-llm.mjs`).
