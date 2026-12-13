# Command palette

> A Ctrl+K style searchable list of commands.

- Docs page: https://tesserang.dev/command-palette
- Category: Overlay
- Selectors: `tng-command-palette`
- Classes: `TngCommandPalette`
- Import from: `tesserang`

## Overview

A modal list of commands. The default shortcut is `Ctrl`+`K` (`⌘`+`K` on Apple devices); this site already uses that key for its own search, so the demos below use `Ctrl`+`J` and `Ctrl`+`Shift`+`P`. Type to filter, use the arrow keys to move and Enter to run.

## When to use

Use command palette when you need this: a Ctrl+K style searchable list of commands.

## When not to use

If this is not quite what you need, look at: [Shortcuts dialog](https://tesserang.dev/components/shortcuts-dialog.md) (a cheat sheet of keyboard shortcuts opened with a key, grouped and searchable); [Product tour](https://tesserang.dev/components/tour.md) (highlight parts of the page step by step to guide new users).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngCommandPalette } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-command-palette [(open)]="open" [commands]="commands" shortcut="mod+j" (run)="onRun($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngCommandPalette } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngCommandPalette],
  template: `
    <tng-command-palette [(open)]="open" [commands]="commands" shortcut="mod+j" (run)="onRun($event)" />
  `,
})
export class Example {
  protected readonly open = signal<any>(null); // set the initial value
  protected readonly commands = []; // your data
  protected onRun(): void {
    // your code
  }
}
```

## More examples

### Grouped commands with shortcut hints

```html
<button tng-button (click)="open.set(true)">Open command palette</button>
<tng-command-palette [(open)]="open" [commands]="commands" shortcut="mod+j" (run)="onRun($event)" />
```

```ts
commands: TngCommand[] = [
  { id: 'new-file', label: 'New file', icon: 'file', shortcut: 'mod+n', group: 'File', keywords: ['create'] },
  { id: 'save-all', label: 'Save all', group: 'File', disabled: true },
  { id: 'toggle-theme', label: 'Toggle dark theme', icon: 'moon', group: 'View', keywords: ['appearance'] },
];
open = signal(false);
onRun(command: TngCommand) { /* run command.id */ }
```

### Recent commands and another shortcut

```html
<tng-command-palette
  [(open)]="open" [(recent)]="recent" [maxRecent]="3"
  shortcut="mod+shift+p" [commands]="commands" recentLabel="Recently used" />
```

```ts
recent = signal<string[]>(JSON.parse(localStorage.getItem('recent') ?? '[]'));
// save: effect(() => localStorage.setItem('recent', JSON.stringify(this.recent())));
```

### No global shortcut (button only), empty state

```html
<tng-command-palette [(open)]="open" [commands]="commands" shortcut="" emptyText="Nothing here." />
```

```ts
// shortcut="" removes the global key listener; open it from a button or your own handler.
open = signal(false);
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngCommandPalette (`tng-command-palette`)

Import: `import { TngCommandPalette } from 'tesserang';`

A modal command palette in the style of Ctrl+K: a search box above a grouped list of commands. Bind `[(open)]`, pass `[commands]` and handle `(run)`. Typing filters and ranks (start of label, start of a word, anywhere, keywords, then letters in order) and highlights the matched letters. Keyboard: ArrowUp and ArrowDown (wrapping), Home, End, Enter runs, Escape closes. Focus is trapped while open and returns to the element that had it before.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `commands` | `TngCommand[]` | `[]` | The commands to offer. |
| `shortcut` | `string` | `'mod+k'` | Global key that toggles the palette, for example `mod+k` (Ctrl or Command) or `ctrl+shift+p`. Empty disables the listener. |
| `placeholder` | `string` | `'Type a command or search…'` | Placeholder of the search box. |
| `label` | `string` | `'Command palette'` | Accessible name of the palette and its list. |
| `emptyText` | `string` | `'No matching commands'` | Text shown when nothing matches. |
| `recentLabel` | `string` | `'Recent'` | Heading of the recent commands section. |
| `resultsText` | `string` | `'{n} commands available'` | Announced to screen readers after filtering; `{n}` is replaced by the number of commands. |
| `maxRecent` | `number` | `0` | How many recently run commands to list above the rest while the search box is empty. 0 turns recents off. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(open)]` | `boolean` | `false` | Whether the palette is open. Two-way bindable. |
| `[(recent)]` | `string[]` | `[]` | Ids of the recently run commands, newest first. Two-way bindable so an app can save and restore them. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(run)` | `TngCommand` | Emits the command the user chose, after the palette has closed. |
| `(opened)` | `void` | Emits after the palette has opened and the search box has focus. |
| `(closed)` | `void` | Emits after the palette has closed. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `close` | `(): void` | Closes the palette. |

## Accessibility and keyboard

- The search box is a `combobox` that controls a `listbox`; the highlighted row is announced through `aria-activedescendant`, and the number of results is announced in a polite live region.
- `↑` `↓` move (wrapping), `Home` and `End` jump to the first and last, `Enter` runs, `Esc` closes. Typing always goes to the search box. Tab stays inside the palette.
- The page behind cannot scroll while it is open, and focus returns to whatever had it before.
- All visible text (`placeholder`, `emptyText`, `recentLabel`, `resultsText`, `label`) is an input so you can translate it.
- Disabled commands stay visible, dimmed. The keyboard skips them and Enter cannot run them.
- TngCommandPalette: Keyboard: ArrowUp and ArrowDown (wrapping), Home, End, Enter runs, Escape closes.
- TngCommandPalette: Focus is trapped while open and returns to the element that had it before.

## Related

- [Shortcuts dialog](https://tesserang.dev/components/shortcuts-dialog.md): A cheat sheet of keyboard shortcuts opened with a key, grouped and searchable.
- [Product tour](https://tesserang.dev/components/tour.md): Highlight parts of the page step by step to guide new users.

---

Source of truth: https://tesserang.dev/command-palette (this file is generated by `tools/gen-llm.mjs`).
