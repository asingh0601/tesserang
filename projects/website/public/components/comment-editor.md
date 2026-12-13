# Comment editor and reactions

> A comment box with mentions, attachments, and emoji reactions for a message.

- Docs page: https://tesserang.dev/comment-editor
- Category: Form
- Selectors: `tng-comment-editor`, `tng-reactions`
- Classes: `TngCommentEditor`, `TngReactions`
- Import from: `tesserang/editors`

## Overview

`tng-comment-editor` is a compose box for comments: it grows with the text, suggests people after the at sign, takes attachments (paste, drop or pick), formats with Markdown shortcuts and a safe preview, and sends with Ctrl or Cmd with Enter. `tng-reactions` is the emoji bar for a message.

## When to use

Use comment editor and reactions when you need this: a comment box with mentions, attachments, and emoji reactions for a message.

## When not to use

If this is not quite what you need, look at: [Code editor](https://tesserang.dev/components/code-editor.md) (a light code editor with line numbers and syntax highlighting, no external dependency); [Terminal, editor, helpers](https://tesserang.dev/components/extras.md) (terminal, virtual scroller, rich-text editor, ripple, focus trap, key filter and more); [Listbox and tree select](https://tesserang.dev/components/list-pickers.md) (always-visible lists, a dropdown showing a tree, and nested cascading options); [Markdown editor](https://tesserang.dev/components/markdown-editor.md) (write markdown with a toolbar and a live safe preview).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngCommentEditor, TngReactions } from 'tesserang/editors';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-comment-editor [suggestions]="people" draftKey="ticket-42" [maxLength]="2000"
  (submit)="save($event)" />
```

```ts
import { Component } from '@angular/core';
import { TngCommentEditor } from 'tesserang/editors';

@Component({
  selector: 'app-example',
  imports: [TngCommentEditor],
  template: `
    <tng-comment-editor [suggestions]="people" draftKey="ticket-42" [maxLength]="2000"
    (submit)="save($event)" />
  `,
})
export class Example {
  protected readonly people = []; // your data
  protected save(): void {
    // your code
  }
}
```

## More examples

### Mentions, attachments, preview and draft

```html
<tng-comment-editor
  [suggestions]="people" field="name"
  draftKey="ticket-42"
  [maxLength]="280"
  accept="image/*,.pdf,.txt" [maxFiles]="3"
  (submit)="save($event)" />
```

```ts
import { TngCommentEditor, TngCommentSubmit } from 'tesserang/editors';

@Component({ imports: [TngCommentEditor], templateUrl: './page.html' })
export class Page {
  people = [{ id: 7, name: 'Asha Rao' }, { id: 9, name: 'Ben Ito' }];
  save(v: TngCommentSubmit) {
    // v.text: Markdown syntax, trimmed
    // v.mentions: [{ trigger: '@', label: 'Asha Rao', item: { id: 7, name: 'Asha Rao' } }]
    // v.files: File[] to upload yourself
  }
}
```

### Under a comment thread

```html
<tng-comment-thread [(comments)]="comments" [readonly]="true" [collapseAfter]="0" />
<tng-comment-editor [suggestions]="people" field="name" (submit)="add($event)" />
```

```ts
add(v: TngCommentSubmit) {
  this.comments.update((c) => [...c, {
    id: crypto.randomUUID(),
    author: { id: 'me', name: 'Priya Nair' },
    text: v.text,
    createdAt: new Date(),
  }]);
}
```

### Edit an existing comment

```html
@if (editing()) {
  <tng-comment-editor [editText]="comment.text" (submit)="save($event.text)" (cancel)="editing.set(false)" />
}
```

```ts
// editText puts the editor in edit mode: it starts with that text,
// shows Save and Cancel, and Save stays disabled until the text changes.
save(text: string) { this.comment = { ...this.comment, text, edited: true }; this.editing.set(false); }
```

### Async send with an error

```html
<tng-comment-editor [submitHandler]="send" />
```

```ts
send = async (v: TngCommentSubmit) => {
  await firstValueFrom(this.http.post('/api/comments', { text: v.text })); // throw = text is kept, error shown
};
```

### Toggle, picker and who reacted

```html
<tng-reactions [(reactions)]="reactions" currentUserName="Priya Nair"
  [maxDistinct]="6" [reactHandler]="react" />
```

```ts
import { TngReaction, TngReactions } from 'tesserang/editors';

reactions = signal<TngReaction[]>([
  { emoji: '👍', count: 3, users: ['Asha Rao', 'Ben Ito', 'Chen Wei'] },
  { emoji: '🎉', count: 2, reacted: true, users: ['Dana Okafor', 'Priya Nair'] },
]);
// Called after the bar already changed; throw to undo that emoji.
react = (emoji: string, add: boolean) => firstValueFrom(this.http.put('/api/reactions', { emoji, add }));
```

### Read only

```html
<tng-reactions [reactions]="reactions" [readonly]="true" />
```

```ts
// readonly hides the picker and turns the chips into plain counts.
reactions: TngReaction[] = [{ emoji: '❤️', count: 12 }, { emoji: '👏', count: 4 }];
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngCommentEditor (`tng-comment-editor`)

Import: `import { TngCommentEditor } from 'tesserang/editors';`

A comment compose box. It grows with the text, suggests people after `@` (it uses `tng-mention`), takes attachments by paste, drop or the file picker, offers bold, italic and code with Markdown syntax (also Ctrl or Cmd with B, I, E) and a safe preview, sends with Ctrl or Cmd with Enter and cancels with Escape. It can edit an existing comment (`editText`), keeps a draft per `draftKey`, enforces a character limit and shows a busy state. Put it under `tng-comment-thread` (set the thread to `readonly` and add what `submit` gives you to its comments).

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `suggestions` | `readonly unknown[]` | `[]` | The people (or anything else) the trigger character suggests: strings, or objects with a label field. |
| `triggers` | `readonly string[]` | `['@']` | The trigger characters, for example `['@', '#']`. |
| `field` | `string` | `undefined` | Label field of object suggestions, for example `'name'`. |
| `loadingSuggestions` | `boolean` | `false` | Shows a loading row in the suggestion list while you fetch suggestions on the server. |
| `editText` | `string` | `null` | The text of the comment being edited. When set, the editor is in edit mode: it starts with this text, shows Save, and cannot save an unchanged text. |
| `draftKey` | `string` | `null` | Key of the draft: the text is kept under it (localStorage, with a memory copy) and restored next time. Not used when editing. |
| `maxLength` | `number` | `0` | Most characters allowed; 0 means no limit. Going over blocks sending. |
| `busy` | `boolean` | `false` | Shows a busy state from outside, for example while the parent saves. The editor also sets it itself while `submitHandler` runs. |
| `submitHandler` | `((value: TngCommentSubmit) => Promise<unknown> \| unknown)` | `null` | Saves the comment. Returns a promise: the editor clears after it resolves and keeps the text (and shows `errorLabel`) when it rejects. |
| `clearOnSubmit` | `boolean` | `true` | Clears the text and files after `submit` (when no `submitHandler` is set). Turn off when you clear it yourself. |
| `cancelable` | `boolean` | `false` | Shows a Cancel button (always shown in edit mode). |
| `allowFiles` | `boolean` | `true` | Lets people attach files (button, paste and drop). |
| `accept` | `string` | `''` | Allowed file types like the `accept` attribute: `image/*,.pdf`. Empty allows everything. |
| `maxFiles` | `number` | `5` | Most attached files; 0 means no limit. |
| `maxFileSize` | `number` | `10 * 1024 * 1024` | Largest file in bytes; 0 means no limit. |
| `previewable` | `boolean` | `true` | Shows the Preview button. |
| `rows` | `number` | `3` | Visible rows when empty. |
| `maxRows` | `number` | `12` | The box grows with the text up to this many rows, then scrolls. |
| `locale` | `string` | `undefined` | Locale used for the size text of files. |
| `placeholder` | `string` | `'Write a comment... Type @ to mention someone'` | Placeholder of the text box. |
| `ariaLabel` | `string` | `'Comment'` | Accessible name of the text box. |
| `toolbarLabel` | `string` | `'Formatting'` | Accessible name of the formatting toolbar. |
| `boldLabel` | `string` | `'Bold'` | Label of the bold button. |
| `italicLabel` | `string` | `'Italic'` | Label of the italic button. |
| `codeLabel` | `string` | `'Code'` | Label of the code button. |
| `attachLabel` | `string` | `'Attach files'` | Label of the attach button and of the file list. |
| `removeFileLabel` | `string` | `'Remove'` | Label of the remove file button (the file name follows). |
| `previewLabel` | `string` | `'Preview'` | Label of the preview button. |
| `writeLabel` | `string` | `'Write'` | Label of the button that returns from the preview to the text box. |
| `nothingToPreviewLabel` | `string` | `'Nothing to preview'` | Text shown in the preview of an empty comment. |
| `submitLabel` | `string` | `'Comment'` | Label of the send button. |
| `saveLabel` | `string` | `'Save'` | Label of the save button in edit mode. |
| `cancelLabel` | `string` | `'Cancel'` | Label of the cancel button. |
| `sendingLabel` | `string` | `'Sending...'` | Label of the send button while it is busy. |
| `hintLabel` | `string` | `'Ctrl+Enter to send, Esc to cancel'` | Short hint under the box; empty hides it. |
| `draftRestoredLabel` | `string` | `'Draft restored'` | Text shown after a saved draft was restored. |
| `errorLabel` | `string` | `'Could not send. Your comment was kept.'` | Error shown when `submitHandler` fails. |
| `sentLabel` | `string` | `'Comment sent'` | Screen reader text after sending. |
| `overLimitLabel` | `string` | `'{count} characters over the limit'` | Screen reader text when the limit is exceeded; `{count}` is replaced by the characters over. |
| `remainingLabel` | `string` | `'{count} characters left'` | Screen reader text near the limit; `{count}` is replaced by the characters left. |
| `typeErrorLabel` | `string` | `'{name}: this type of file is not allowed.'` | Error for a file of a type that is not allowed; `{name}` is replaced. |
| `sizeErrorLabel` | `string` | `'{name} is larger than {max}.'` | Error for a file that is too big; `{name}` and `{max}` are replaced. |
| `countErrorLabel` | `string` | `'You can attach at most {max} files.'` | Error when too many files are attached; `{max}` is replaced. |
| `duplicateErrorLabel` | `string` | `'{name} is already attached.'` | Error for a file that is already attached; `{name}` is replaced. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(text)]` | `string` | `''` | The text. Two-way. Markdown syntax is kept as typed. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(submit)` | `TngCommentSubmit` | Emits the comment when the user sends it (Ctrl or Cmd with Enter, or the button). |
| `(cancel)` | `void` | Emits when the user cancels (Escape or the Cancel button). The editor resets itself: text, files and draft. |
| `(rejected)` | `TngCommentRejected[]` | Emits the files that were refused (type, size, count or duplicate). |
| `(submitFailed)` | `unknown` | Emits when `submitHandler` failed; the text and files are kept. |
| `(searchChange)` | `{ trigger: string; query: string }` | Emits what the user typed after a trigger so you can load suggestions from a server. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` | Moves focus into the text box. |
| `clear` | `(): void` | Clears the text, the files, the preview and the saved draft. |

### TngReactions (`tng-reactions`)

Import: `import { TngReactions } from 'tesserang/editors';`

An emoji reaction bar for a message: one chip per emoji with its count, a click toggles your own reaction (`aria-pressed`), a "who reacted" list, and a picker with a small built-in emoji set (no network, arrow keys move through the grid). A distinct-reaction limit applies. With `reactHandler` the change shows at once and is undone when the handler throws. Changes are announced politely.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `currentUserName` | `string` | `'You'` | Name stored in `users` when the current user reacts. |
| `maxDistinct` | `number` | `12` | Most different emojis one message may have; 0 means no limit. |
| `maxNames` | `number` | `8` | Most names listed per emoji in the "who reacted" list. |
| `emojis` | `readonly string[]` | `TNG_REACTION_EMOJIS` | The emojis offered by the picker; defaults to a built-in set of 24. |
| `readonly` | `boolean` | `false` | Shows the bar without the picker, and chips cannot be toggled. |
| `reactHandler` | `((emoji: string, add: boolean) => Promise<unknown> \| unknown)` | `null` | Saves a change: receives the emoji and whether it was added, returns a promise. When it rejects, the change is undone. |
| `label` | `string` | `'Reactions'` | Accessible name of the reaction bar. |
| `addLabel` | `string` | `'Add reaction'` | Label of the add reaction button. |
| `whoLabel` | `string` | `'Who reacted'` | Label of the button that opens the "who reacted" list. |
| `pickerLabel` | `string` | `'Choose a reaction'` | Accessible name of the emoji picker. |
| `noReactionsLabel` | `string` | `'No reactions yet'` | Text shown when a read-only message has no reactions. |
| `chipLabel` | `string` | `'{emoji}, {count}'` | Name of a chip; `{emoji}` and `{count}` are replaced. |
| `chipMineLabel` | `string` | `'{emoji}, {count}, including you'` | Name of a chip you reacted with; `{emoji}` and `{count}` are replaced. |
| `moreNamesLabel` | `string` | `'and {count} more'` | Text for names beyond the cap; `{count}` is replaced. |
| `peopleLabel` | `string` | `'{count} people'` | Text when the names are not known; `{count}` is replaced. |
| `addedLabel` | `string` | `'You reacted with {emoji}'` | Screen reader text after you added a reaction; `{emoji}` is replaced. |
| `removedLabel` | `string` | `'You removed your {emoji} reaction'` | Screen reader text after you removed a reaction; `{emoji}` is replaced. |
| `failedLabel` | `string` | `'Could not save your {emoji} reaction. It was restored.'` | Screen reader text when saving failed and the change was undone; `{emoji}` is replaced. |
| `limitLabel` | `string` | `'This message already has the most different reactions allowed.'` | Screen reader text when the limit of different reactions is reached. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(reactions)]` | `TngReaction[]` | `[]` | The reactions on the message. Two-way: the component writes a new array on every change. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(reacted)` | `TngReactionChange` | Emits after the user added or removed their reaction (and it was saved, when a handler is set). |
| `(failed)` | `TngReactionChange` | Emits when the handler failed and the change was undone. |

## Accessibility and keyboard

- The text box is a labelled combobox (mentions); the toolbar is a labelled toolbar; the preview toggle has `aria-pressed`.
- Ctrl or Cmd with Enter sends, Escape cancels (it first closes an open suggestion list), Ctrl or Cmd with B, I and E format.
- Character limit, draft restore, sending and file errors are announced through live regions; file errors use `role="alert"`.
- Reaction chips are toggle buttons with `aria-pressed` and a full name ("thumbs up, 3, including you"). The picker is a grid: arrow keys, Home and End move, Enter or Space picks, Escape closes and focus returns to the add button.
- Every text, including the live messages and file errors, is an input.
- TngCommentEditor: It grows with the text, suggests people after `@` (it uses `tng-mention`), takes attachments by paste, drop or the file picker, offers bold, italic and code with Markdown syntax (also Ctrl or Cmd with B, I, E) and a safe preview, sends with Ctrl or Cmd with Enter and cancels with Escape.
- TngReactions: An emoji reaction bar for a message: one chip per emoji with its count, a click toggles your own reaction (`aria-pressed`), a "who reacted" list, and a picker with a small built-in emoji set (no network, arrow keys move through the grid).
- TngReactions: Changes are announced politely.

## Related

- [Code editor](https://tesserang.dev/components/code-editor.md): A light code editor with line numbers and syntax highlighting, no external dependency.
- [Terminal, editor, helpers](https://tesserang.dev/components/extras.md): Terminal, virtual scroller, rich-text editor, ripple, focus trap, key filter and more.
- [Listbox and tree select](https://tesserang.dev/components/list-pickers.md): Always-visible lists, a dropdown showing a tree, and nested cascading options.
- [Markdown editor](https://tesserang.dev/components/markdown-editor.md): Write markdown with a toolbar and a live safe preview.

---

Source of truth: https://tesserang.dev/comment-editor (this file is generated by `tools/gen-llm.mjs`).
