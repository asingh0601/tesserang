# Shortcuts dialog

> A cheat sheet of keyboard shortcuts opened with a key, grouped and searchable.

- Docs page: https://tesserang.dev/shortcuts-dialog
- Category: Overlay
- Selectors: `tng-shortcuts-dialog`
- Classes: `TngShortcutsDialog`
- Import from: `tesserang`

## Overview

A cheat sheet of keyboard shortcuts in a dialog. It opens on a key, never while you type in a field, lists shortcuts in groups, can be searched, and draws key caps for the platform you are on. This site has one too: press `?` anywhere on this page.

## When to use

Use shortcuts dialog when you need this: a cheat sheet of keyboard shortcuts opened with a key, grouped and searchable.

## When not to use

If this is not quite what you need, look at: [Hotkeys](https://tesserang.dev/components/hotkey.md) (keyboard shortcuts on any element and an overlay that lists them); [Bottom sheet](https://tesserang.dev/components/bottom-sheet.md) (a sheet that slides up from the bottom with snap points, built for phones); [Command palette](https://tesserang.dev/components/command-palette.md) (a Ctrl+K style searchable list of commands); [Dialog and drawer](https://tesserang.dev/components/dialog.md) (modal windows, confirmation prompts and side panels).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngShortcutsDialog } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-shortcuts-dialog [(open)]="help" [shortcuts]="[
  { keys: 'mod+k', description: 'Search', group: 'Navigation' },
  { keys: 'g then h', description: 'Go home', group: 'Navigation' }
]" [fromRegistry]="true" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngShortcutsDialog } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngShortcutsDialog],
  template: `
    <tng-shortcuts-dialog [(open)]="help" [shortcuts]="[
    { keys: 'mod+k', description: 'Search', group: 'Navigation' },
    { keys: 'g then h', description: 'Go home', group: 'Navigation' }
    ]" [fromRegistry]="true" />
  `,
})
export class Example {
  protected readonly help = signal<any>(null); // set the initial value
}
```

## More examples

### Your own list, opened with a key or a button

```html
<button tng-button (click)="open.set(true)">Show shortcuts</button>

<tng-shortcuts-dialog [(open)]="open" [shortcuts]="entries" trigger="mod+/" />
```

```ts
import { TngShortcutEntry, TngShortcutsDialog } from 'tesserang';

open = signal(false);
entries: TngShortcutEntry[] = [
  { keys: 'c', description: 'Compose a message', group: 'Mail' },
  { keys: 'mod+enter', description: 'Send the message', group: 'Mail' },   // mod = Cmd on a Mac, Ctrl elsewhere
  { keys: 'g then i', description: 'Go to the inbox', group: 'Go to' },    // a sequence
  { keys: 'Shift + Click', description: 'Select a range', group: 'Selection' }, // not a key: shown as written
];
```

### Read the shortcuts registered with tngHotkey

```html
<tng-shortcuts-dialog [(open)]="sheet" [fromRegistry]="true" />
```

```ts
import { TngHotkeyService } from 'tesserang';

// anything registered with a description is listed
hotkeys.register('mod+shift+e', () => this.export(), { description: 'Export the table', group: 'Data' });
// or on an element: <button tngHotkey="alt+t" description="Toggle the theme" group="View" (triggered)="toggle()">
```

### Show the keys of another platform

```html
<tng-shortcuts-dialog [(open)]="open" [shortcuts]="entries" platform="mac" />
<!-- platform: 'auto' (default, follows the device), 'mac' or 'windows' -->
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngShortcutsDialog (`tng-shortcuts-dialog`)

Import: `import { TngShortcutsDialog } from 'tesserang';`

A keyboard shortcut cheat sheet in a dialog. It opens when the user presses a key (`?` by default, never while typing in a field), lists the shortcuts you give it and, optionally, the ones registered with `tngHotkey` that have a description. Shortcuts are grouped, searchable and drawn as key caps with Cmd or Ctrl matching the platform. The dialog traps focus, closes on Escape and returns focus to where it was.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `shortcuts` | `readonly TngShortcutEntry[]` | `[]` | The shortcuts to list. |
| `fromRegistry` | `boolean` | `false` | Also lists the shortcuts registered with `tngHotkey` or `TngHotkeyService` that have a description. |
| `trigger` | `string` | `'?'` | The key that opens the dialog (a combo such as `?` or `mod+/`). Empty turns it off. |
| `showTrigger` | `boolean` | `true` | Lists the trigger key itself too. |
| `platform` | `'auto' \| 'mac' \| 'windows'` | `'auto'` | Which key symbols to draw: `auto` follows the device, `mac` shows Cmd, Option and Shift symbols, `windows` shows Ctrl, Alt and Shift. |
| `header` | `string` | `'Keyboard shortcuts'` | Dialog title. |
| `width` | `string` | `'38rem'` | Width of the dialog (a CSS length). |
| `searchLabel` | `string` | `'Search shortcuts'` | Accessible label of the search box. |
| `searchPlaceholder` | `string` | `'Search shortcuts'` | Placeholder of the search box. |
| `emptyText` | `string` | `'No shortcuts match your search.'` | Text when the search finds nothing. |
| `noShortcutsText` | `string` | `'No keyboard shortcuts are available on this page.'` | Text when there are no shortcuts at all. |
| `resultsText` | `string` | `'{count} shortcuts shown'` | Spoken count of what is shown; `{count}` is the number of shortcuts. |
| `defaultGroup` | `string` | `'General'` | Heading for shortcuts that have no group. |
| `thenLabel` | `string` | `'then'` | Word between the steps of a sequence such as `g then h`. |
| `triggerDescription` | `string` | `'Show keyboard shortcuts'` | Description of the trigger key in the list. |
| `triggerGroup` | `string` | `'Help'` | Group of the trigger key in the list. |
| `closeLabel` | `string` | `'Close'` | Accessible label of the close button. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(open)]` | `boolean` | `false` | Whether the dialog is open. Two-way bindable. |

## Accessibility and keyboard

- The trigger key (`?` by default) is ignored while an input, textarea, select or editable element has focus, while an IME is composing, and when another handler already used the key. Set `trigger` to `mod+/` or any combo, or to an empty string to open it by button only.
- The dialog is a modal `role="dialog"` with a name: focus moves to the search box, `Tab` stays inside, `Escape` or the close button closes it and focus returns to where it was.
- The search matches every word you type against the description, the group and the keys (try ctrl save). A polite status line says how many shortcuts are shown.
- Keys are real `kbd` elements. `mod` is drawn as Cmd on Apple platforms and Ctrl elsewhere, and a sequence such as `g then h` shows its steps with the word between them. Text that is not a key (`Click`) is shown as written.
- Every text (title, search label, empty text, group names, the word "then") is an input, so the dialog can be translated.
- TngShortcutsDialog: A keyboard shortcut cheat sheet in a dialog.
- TngShortcutsDialog: The dialog traps focus, closes on Escape and returns focus to where it was.

## Related

- [Hotkeys](https://tesserang.dev/components/hotkey.md): Keyboard shortcuts on any element and an overlay that lists them.
- [Bottom sheet](https://tesserang.dev/components/bottom-sheet.md): A sheet that slides up from the bottom with snap points, built for phones.
- [Command palette](https://tesserang.dev/components/command-palette.md): A Ctrl+K style searchable list of commands.
- [Dialog and drawer](https://tesserang.dev/components/dialog.md): Modal windows, confirmation prompts and side panels.

---

Source of truth: https://tesserang.dev/shortcuts-dialog (this file is generated by `tools/gen-llm.mjs`).
