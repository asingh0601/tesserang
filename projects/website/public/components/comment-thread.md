# Comment thread

> Nested comments with replies, edit and delete.

- Docs page: https://tesserang.dev/comment-thread
- Category: Display
- Selectors: `tng-comment-thread`
- Classes: `TngCommentThread`
- Import from: `tesserang`

## When to use

Use comment thread when you need this: nested comments with replies, edit and delete.

## When not to use

If this is not quite what you need, look at: [Chat and AI messages](https://tesserang.dev/components/chat.md) (message thread, prompt composer with attachments, streaming Markdown message, typing indicator, suggested prompts and source citations); [Scheduler, slot picker, lightbox and comments: extras](https://tesserang.dev/components/scheduler-extras.md) (#event template, resources, range-driven slot loading, embeds and comment extras); [Copy button](https://tesserang.dev/components/copy-button.md) (copy text to the clipboard with feedback); [Fieldset and inplace](https://tesserang.dev/components/fieldset-inplace.md) (collapsible grouped sections and click-to-edit content).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngCommentThread } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-comment-thread [comments]="comments" [readonly]="true" [collapseAfter]="2" [maxDepth]="2" />
```

```ts
import { Component } from '@angular/core';
import { TngCommentThread } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngCommentThread],
  template: `
    <tng-comment-thread [comments]="comments" [readonly]="true" [collapseAfter]="2" [maxDepth]="2" />
  `,
})
export class Example {
  protected readonly comments = []; // your data
}
```

## More examples

### comment-thread.demos.basic

```html
<tng-comment-thread
  [(comments)]="comments"
  currentUserId="me"
  currentUserName="Priya Nair"
  (commentAdded)="save($event)"
  (commentEdited)="update($event)"
  (commentDeleted)="remove($event)"
  (replied)="saveReply($event.parentId, $event.comment)" />
```

```ts
import { TngComment, TngCommentThread } from 'tesserang';

@Component({ imports: [TngCommentThread], templateUrl: './thread.html' })
export class Thread {
  comments = signal<TngComment[]>([
    { id: 1, author: { id: 'u-asha', name: 'Asha Rao' }, text: 'Looks good.', createdAt: new Date(),
      replies: [{ id: 2, author: { id: 'me', name: 'Priya Nair' }, text: 'Thanks!', createdAt: new Date() }] },
  ]);
  save(c: TngComment) { /* POST, then replace the local id with the server id */ }
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngCommentThread (`tng-comment-thread`)

Import: `import { TngCommentThread } from 'tesserang';`

A nested comment thread with a composer, replies, edit and delete for the current user's own comments, relative times, and collapsing of long lists. The text is rendered as plain text (links are built as DOM nodes, never as HTML). The component never mutates what you pass in: it writes a new array to `comments`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `currentUserId` | `string \| number` | `null` | Id of the signed-in user. Comments whose author id matches can be edited and deleted. |
| `currentUserName` | `string` | `'You'` | Display name used for comments the user posts. |
| `currentUserAvatar` | `string` | `undefined` | Picture URL used for comments the user posts. |
| `maxDepth` | `number` | `4` | How many levels of replies may nest; a comment at the last level has no Reply button. |
| `collapseAfter` | `number` | `5` | Lists longer than this show a "Show more" button for the rest; 0 shows every comment. |
| `linkify` | `boolean` | `true` | Turns http and https URLs in the text into links. |
| `readonly` | `boolean` | `false` | Hides the composer and every action, leaving a read-only thread. |
| `locale` | `string` | `undefined` | Locale for relative times and dates, for example en-GB; defaults to the browser locale. |
| `label` | `string` | `'Comments'` | Accessible name of the thread. |
| `composerLabel` | `string` | `'Add a comment'` | Accessible name of the new comment field. |
| `placeholder` | `string` | `'Write a comment...'` | Placeholder of the new comment field. |
| `replyPlaceholder` | `string` | `'Write a reply...'` | Placeholder of the reply field. |
| `postLabel` | `string` | `'Post'` | Label of the button that sends a comment or reply. |
| `submitHandler` | `((draft: TngCommentDraft) => Promise<unknown> \| unknown)` | `null` | Saves a new comment or reply on your server. The comment is added only after the promise resolves (a `false` result cancels it, a comment object replaces it); a rejection keeps the text and shows `errorLabel`. Without it comments are added at once. |
| `sendingLabel` | `string` | `'Sending...'` | Label of the Post button while `submitHandler` runs. |
| `errorLabel` | `string` | `'Could not send. Your comment was kept.'` | Error shown when `submitHandler` rejects. |
| `flat` | `boolean` | `false` | Flat list: replies stored in the data are shown in one list in order, and no Reply button is offered. |
| `timeFormatter` | `((value: TngTimeValue) => string)` | `null` | Builds the tooltip of a comment's time (for example in the signed-in user's time zone). Default: the locale's full date. |
| `replyLabel` | `string` | `'Reply'` | Label of the Reply button. |
| `editLabel` | `string` | `'Edit'` | Label of the Edit button. |
| `deleteLabel` | `string` | `'Delete'` | Label of the Delete button. |
| `cancelLabel` | `string` | `'Cancel'` | Label of the Cancel button. |
| `saveLabel` | `string` | `'Save'` | Label of the button that saves an edit. |
| `editedLabel` | `string` | `'edited'` | Text marking an edited comment, shown in parentheses. |
| `emptyLabel` | `string` | `'No comments yet. Be the first to write one.'` | Text shown when there are no comments. |
| `confirmDeleteLabel` | `string` | `'Delete this comment?'` | Question shown before a delete is confirmed. |
| `showMoreLabel` | `string` | `'Show {count} more'` | Label of the button that reveals hidden comments; `{count}` is replaced by the number. |
| `showFewerLabel` | `string` | `'Show fewer'` | Label of the button that collapses an expanded list. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(comments)]` | `TngComment[]` | `[]` | Two-way list of top-level comments. The component writes a new array instead of changing the one you pass. |
| `[(draftData)]` | `unknown` | `undefined` | Value that a `#composerExtras` control (a checkbox such as "internal note") collects; sent as `draft.data` and stored on the new comment's `data`, then cleared. Two-way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(commentAdded)` | `TngComment` | Emits a new top-level comment after it was added to `comments`. |
| `(commentEdited)` | `TngComment` | Emits the updated comment after an edit was saved. |
| `(commentDeleted)` | `TngComment` | Emits the removed comment (with its replies) after a delete was confirmed. |
| `(replied)` | `TngCommentReply` | Emits the parent id and the new reply after a reply was added. |
| `(submitFailed)` | `unknown` | Emits when `submitHandler` rejected; the text is kept. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#composerExtras` | `ng-template` | Template (`#composerExtras`) for controls in the composer, for example a checkbox. Context: `$implicit` is the current `draftData`, `set(value)` changes it, `parentId` is the id of the comment being answered (null for the top composer). |
| `#author` | `ng-template` | Template (`#author`) that replaces the author name in a comment's header, for example with a hover card. Context: `$implicit` is the comment, `author` its author. |

## Related

- [Chat and AI messages](https://tesserang.dev/components/chat.md): Message thread, prompt composer with attachments, streaming Markdown message, typing indicator, suggested prompts and source citations.
- [Scheduler, slot picker, lightbox and comments: extras](https://tesserang.dev/components/scheduler-extras.md): #event template, resources, range-driven slot loading, embeds and comment extras.
- [Copy button](https://tesserang.dev/components/copy-button.md): Copy text to the clipboard with feedback.
- [Fieldset and inplace](https://tesserang.dev/components/fieldset-inplace.md): Collapsible grouped sections and click-to-edit content.

---

Source of truth: https://tesserang.dev/comment-thread (this file is generated by `tools/gen-llm.mjs`).
