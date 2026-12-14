# Chat and AI messages

> Message thread, prompt composer with attachments, streaming Markdown message, typing indicator, suggested prompts and source citations.

- Docs page: https://tesserang.dev/chat
- Category: Display
- Selectors: `tng-chat-thread`, `tng-chat-composer`, `tng-ai-message`, `tng-typing-indicator`, `tng-prompt-suggestions`, `tng-citations`
- Classes: `TngChatThread`, `TngChatComposer`, `TngAiMessage`, `TngTypingIndicator`, `TngPromptSuggestions`, `TngCitations`
- Import from: `tesserang/chat`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use chat and AI messages when you need this: message thread, prompt composer with attachments, streaming Markdown message, typing indicator, suggested prompts and source citations.

## When not to use

If this is not quite what you need, look at: [Comment thread](https://tesserang.dev/components/comment-thread.md) (nested comments with replies, edit and delete); [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md) (inline notices, anchored confirmations and a blocking cover with a spinner); [Overlay and feedback options](https://tesserang.dev/components/overlay-options.md) (tour steps and waiting, bare and inset popovers, dialog frame, badge confirm, cookie notice, banners, messages, spinning icons and tags, multiline tooltips, busy overlay, autosave and clear button).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngChatThread, TngChatComposer, TngAiMessage, TngTypingIndicator, TngPromptSuggestions, TngCitations } from 'tesserang/chat';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-chat-thread [messages]="messages()" [busy]="busy()" (retry)="resend($event)" style="height: 28rem" />
```

```ts
import { Component } from '@angular/core';
import { TngChatThread } from 'tesserang/chat';

@Component({
  selector: 'app-example',
  imports: [TngChatThread],
  template: `
    <tng-chat-thread [messages]="messages()" [busy]="busy()" (retry)="resend($event)" style="height: 28rem" />
  `,
})
export class Example {
  protected resend(): void {
    // your code
  }
}
```

## More examples

### chat.full.title

```html
<tng-chat-thread [messages]="messages()" [busy]="busy() && !streaming()" (retry)="retry($event)" (regenerate)="regenerate()" />
<tng-prompt-suggestions [items]="prompts" (pick)="ask($event.prompt)" />
<tng-chat-composer
  [(value)]="draft"
  [busy]="busy()"
  maxLength="500"
  (send)="onSend($event)"
  (stop)="stop()"
/>
```

```ts
import { Component, signal } from '@angular/core';
import { TngChatComposer, TngChatMessage, TngChatSend, TngChatThread, TngPromptSuggestions } from 'tesserang/chat';

@Component({
  imports: [TngChatThread, TngChatComposer, TngPromptSuggestions],
  template: `<!-- the HTML tab -->`,
})
export class Chat {
  draft = signal('');
  busy = signal(false);
  messages = signal<TngChatMessage[]>([]);
  private abort = new AbortController();

  async onSend({ text }: TngChatSend) {
    this.messages.update((m) => [...m, { id: crypto.randomUUID(), role: 'user', content: text, time: Date.now() }]);
    this.busy.set(true);
    const id = crypto.randomUUID();
    this.abort = new AbortController();
    this.messages.update((m) => [...m, { id, role: 'assistant', content: '', status: 'streaming' }]);
    let acc = '';
    for await (const chunk of yourApi.stream(text, this.abort.signal)) {
      acc += chunk; // the thread keeps the view at the bottom while this grows
      this.messages.update((m) => m.map((x) => (x.id === id ? { ...x, content: acc } : x)));
    }
    this.messages.update((m) => m.map((x) => (x.id === id ? { ...x, status: 'done' } : x)));
    this.busy.set(false);
  }

  stop() { this.abort.abort(); }
}
```

### chat.composer.title

```html
<tng-chat-composer
  [(value)]="note"
  accept="image/*,.pdf"
  [maxFileSize]="2097152"
  [maxFiles]="3"
  maxLength="120"
  sendOn="mod-enter"
  hint="Images and PDF, 2 MB each."
  (send)="onSend($event)"
  (attachmentRejected)="log($event.reason)"
/>
<tng-chat-composer [readonly]="true" value="Read only text" />
<tng-chat-composer [disabled]="true" />
<tng-chat-composer [busy]="true" />   <!-- send turns into stop -->
```

```ts
onSend({ text, files }: TngChatSend) {
  // text is trimmed; files are the File objects the user attached (dropped, pasted or picked)
  upload(files); ask(text);
}
```

### chat.ai.title

```html
<!-- content: a string, a Signal<string> or an AsyncIterable<string> -->
<tng-ai-message
  [content]="stream"
  thinking="The user asks how to avoid a request per keystroke."
  [citations]="sources"
  (regenerate)="again()"
  (copied)="log($event)"
/>
```

```ts
async function* stream(): AsyncGenerator<string> {
  for await (const part of response.body) yield decode(part);
}

stream$ = stream();                       // chunks are appended as they arrive
sources: TngCitation[] = [
  { title: 'Debouncing user input', url: 'https://example.com/guides/debounce', snippet: 'Wait for a pause in typing...' },
];
// "[1]" in the text becomes a button that focuses the first source
```

### chat.typing.title

```html
<tng-typing-indicator />
<tng-typing-indicator label="Maya is writing" [showLabel]="true" />
```

### chat.suggest.title

```html
<tng-prompt-suggestions [items]="prompts" (pick)="composer.value.set($event.prompt)" />
<tng-prompt-suggestions [items]="cards" layout="cards" ariaLabel="Starter prompts" (pick)="ask($event.prompt)" />
```

```ts
prompts = ['How do I debounce a search box?', 'Explain switchMap'];       // plain strings work
cards: TngPromptSuggestion[] = [
  { label: 'Summarise this page', description: 'A three sentence overview.', prompt: 'Summarise the open page' },
];
```

### chat.cite.title

```html
<tng-citations [items]="sources" (pick)="open($event.citation)" />
<tng-citations [items]="sources" variant="list" label="References" />
```

### chat.thread.title

```html
<tng-chat-thread [messages]="messages()" style="height: 26rem" (retry)="resend($event)">
  <ng-template #actions let-m><button type="button" (click)="pin(m)">Pin</button></ng-template>
  <ng-template #empty>Nothing here yet.</ng-template>
</tng-chat-thread>
```

```ts
messages = signal<TngChatMessage[]>([
  { id: 1, role: 'system', content: 'Conversation started' },
  { id: 2, role: 'user', name: 'Maya Rao', content: 'Hi', time: Date.now() },
  { id: 3, role: 'assistant', content: 'Hello **Maya**', time: Date.now() },
  { id: 4, role: 'user', content: 'Send the file', status: 'error', error: 'Not delivered' }, // shows Retry
]);
// Only the newest 100 are rendered (initialCount); older ones load while scrolling up.
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngChatThread (`tng-chat-thread`)

Import: `import { TngChatThread } from 'tesserang/chat';`

A scrolling list of chat messages with user, assistant and system roles, avatars, grouped consecutive messages, day dividers and an error and retry state. It stays at the bottom while an answer streams, shows a "jump to latest" button after the reader scrolled up, and renders only the newest messages (older ones load while scrolling up) so a thread of 5,000 messages stays fast. Screen readers hear one short announcement when a reply is complete, not every chunk.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `messages` | `readonly TngChatMessage[]` | `[]` | The messages, oldest first. Replace the array (or the message object) to update; rows are tracked by `id`. |
| `busy` | `boolean` | `false` | Shows a typing indicator after the last message (use while waiting for the first chunk of an answer). |
| `markdown` | `boolean` | `true` | Renders assistant messages as Markdown with `tng-ai-message`; turn off to show plain text. |
| `assistantActions` | `boolean` | `true` | Shows copy, regenerate and thumbs buttons under finished assistant messages. |
| `showAvatars` | `boolean` | `true` | Shows an avatar column. |
| `showTimestamps` | `boolean` | `true` | Shows the time beside the name of each group. |
| `groupGapMinutes` | `number` | `5` | Messages from the same author closer together than this many minutes are grouped. |
| `initialCount` | `number` | `100` | How many of the newest messages are rendered at first; older ones load while scrolling up. |
| `loadStep` | `number` | `100` | How many older messages each load adds. |
| `locale` | `string` |  | Locale of dates and times; defaults to the browser's. |
| `announce` | `boolean` | `true` | Reads out a short announcement when a reply is complete. |
| `announceDelay` | `number` | `1200` | Milliseconds a reply must stay unchanged before it is announced. |
| `busyText` | `string` | `''` | Status text shown next to the typing dots while `busy` ("Searching sources", "Still working, 12 s"); empty keeps it screen-reader only. |
| `transform` | `((text: string) => string)` | `null` | Pre-processing hook applied to the text of assistant messages before it is parsed as Markdown (strip machine blocks, close an open fence). |
| `htmlRenderer` | `((text: string) => string)` | `null` | Markdown render hook for assistant messages: returns HTML for a text; it is always sanitised and never assigned to `innerHTML` raw. |
| `stickThreshold` | `number` | `48` | Distance in px from the bottom within which the thread keeps following new messages. Default 48. |
| `ariaLabel` | `string` | `'Conversation'` | Accessible name of the message list. |
| `jumpLabel` | `string` | `'Jump to latest'` | Text of the jump to latest button. |
| `earlierLabel` | `string` | `'Show earlier messages'` | Text of the button that loads older messages. |
| `retryLabel` | `string` | `'Retry'` | Text of the retry button on a failed message. |
| `errorText` | `string` | `'The message could not be sent.'` | Default text of a failed message. |
| `sendingText` | `string` | `'Sending…'` | Text under a message that is still being sent. |
| `emptyText` | `string` | `'No messages yet.'` | Text when the thread has no messages (and no `#empty` template). |
| `typingLabel` | `string` | `'Assistant is typing'` | Screen-reader text of the typing indicator. |
| `userLabel` | `string` | `'You'` | Name shown for a user message without a `name`. |
| `assistantLabel` | `string` | `'Assistant'` | Name shown for an assistant message without a `name`. |
| `systemLabel` | `string` | `'System'` | Name used for a system message. |
| `todayLabel` | `string` | `'Today'` | Divider text for the current day. |
| `yesterdayLabel` | `string` | `'Yesterday'` | Divider text for the previous day. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(retry)` | `TngChatMessage` | Emits the failed message when its retry button is pressed. |
| `(regenerate)` | `TngChatMessage` | Emits the assistant message whose regenerate button was pressed. |
| `(atBottomChange)` | `boolean` | Emits true or false when the reader reaches or leaves the bottom. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#message` | `ng-template` | Custom body of a message (replaces the default text or Markdown); the context has `$implicit` (message), `first` and `last`. |
| `#actions` | `ng-template` | Content of the per-message actions slot (shown on hover, on focus and always on touch screens); same context as `message`. |
| `#after` | `ng-template` | Content under the text of every message, always visible (attachment names, generated-file cards, warnings); same context as `message`. Unlike `message` it keeps the default text or Markdown body. |
| `#busy` | `ng-template` | Content shown next to the typing dots while `busy` (a status line such as "Searching sources"); replaces `busyText`. |
| `#empty` | `ng-template` | Content shown when there are no messages. |
| `#header` | `ng-template` | Content at the top of the scrolling area, above the first message (an intake card, a notice); it scrolls with the messages. |
| `#footer` | `ng-template` | Content at the end of the scrolling area, below the last message and the typing indicator (a processing status, a consent block). |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `scrollToBottom` | `(smooth = false): void` | Scrolls to the newest message and keeps following new content. `smooth` animates unless the visitor prefers reduced motion. |
| `loadEarlier` | `(): void` | Renders the next page of older messages (also triggered by scrolling to the top). |

### TngChatComposer (`tng-chat-composer`)

Import: `import { TngChatComposer } from 'tesserang/chat';`

The prompt box of a chat: an auto-growing textarea, attachments (button, drag and drop, pasted images with size and type limits), a character limit and a send button that turns into a stop button while the assistant is busy. Enter sends and Shift+Enter adds a line (or switch to Ctrl+Enter); Enter during IME composition never sends. Works with `[(value)]`, `ngModel`, reactive forms and Signal Forms.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `fileStatus` | `ReadonlyMap<File, TngChatFileStatus>` | `null` | Upload state per file for status chips (upload on pick): a map from the `File` to `{ status: 'uploading' \| 'ready' \| 'error', progress?, message? }`. While a file is `uploading` sending is paused; an `error` chip shows `message` and can still be removed. |
| `showStop` | `boolean` | `true` | Shows the stop button while `busy` (default). Off keeps the send button, disabled, so the box cannot cancel. |
| `placeholder` | `string` | `'Message the assistant…'` | Placeholder text. |
| `ariaLabel` | `string` | `'Message'` | Accessible name of the text box. |
| `busy` | `boolean` | `false` | Shows the assistant as working: the send button becomes a stop button and sending is paused. |
| `disabled` | `boolean` | `false` | Disables the whole composer. |
| `readonly` | `boolean` | `false` | Makes the text read-only (selectable, not editable, cannot send). |
| `sendOn` | `'enter' \| 'mod-enter'` | `'enter'` | Which key sends: `enter` (Shift+Enter adds a line) or `mod-enter` (Ctrl or Cmd+Enter sends, Enter adds a line). |
| `rows` | `number` | `1` | Rows shown when the box is empty. |
| `maxRows` | `number` | `8` | Rows the box may grow to before it scrolls. |
| `maxLength` | `number` | `0` | Maximum number of characters; 0 means no limit. Over the limit the counter turns red and sending is disabled. |
| `attachments` | `boolean` | `true` | Allows attaching files (button, drop and paste). |
| `accept` | `string` | `''` | Accepted files as in the HTML `accept` attribute, for example `image/*,.pdf`; empty accepts everything. |
| `maxFileSize` | `number` | `10 * 1024 * 1024` | Largest file in bytes; 0 means no limit. |
| `maxFiles` | `number` | `5` | Most files at a time; 0 means no limit. |
| `clearOnSend` | `boolean` | `true` | Clears the text and files after sending. |
| `hint` | `string` | `''` | Small text under the box, for example "Enter to send, Shift+Enter for a new line". |
| `sendLabel` | `string` | `'Send message'` | Label of the send button. |
| `stopLabel` | `string` | `'Stop generating'` | Label of the stop button. |
| `attachLabel` | `string` | `'Attach files'` | Label of the attach button. |
| `removeLabel` | `string` | `'Remove'` | Prefix of the accessible name of a remove button ("Remove photo.png"). |
| `filesLabel` | `string` | `'Attachments'` | Accessible name of the attachment list. |
| `dropLabel` | `string` | `'Drop files to attach'` | Text of the drop overlay. |
| `overLimitLabel` | `string` | `'The message is too long.'` | Spoken when the text is over `maxLength`. |
| `typeErrorText` | `string` | `'{0} is not an accepted file type.'` | Error text for a file of the wrong type; `{0}` is the file name. |
| `sizeErrorText` | `string` | `'{0} is larger than {1}.'` | Error text for a file that is too large; `{0}` is the file name, `{1}` the limit. |
| `countErrorText` | `string` | `'{0} was not added: at most {1} files.'` | Error text when too many files are attached; `{0}` is the file name, `{1}` the limit. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `string` | `''` | The text in the box, two-way bindable. |
| `[(files)]` | `File[]` | `[]` | Files waiting to be sent, two-way bindable (cleared after a send). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(send)` | `TngChatSend` | Emits the text and files when the user sends. |
| `(stop)` | `void` | Emits when the stop button is pressed. |
| `(attachmentRejected)` | `TngChatAttachmentIssue` | Emits for every file that was refused, with the reason. |
| `(filesAdded)` | `File[]` | Emits the files that were accepted when they are added (button, drop or paste): start uploading them here. |
| `(fileRemoved)` | `File` | Emits a file the user removed from the list: cancel its upload here. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#leading` | `ng-template` | Extra controls placed in the button bar after the attach button (for example a "packet" button). |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` | Moves focus into the text box. |
| `submit` | `(): void` | Sends now, as if the send button was pressed; does nothing when sending is not possible. |
| `addFiles` | `(list: readonly File[]): void` | Adds files as if they were dropped, applying the type, size and count limits. |
| `remove` | `(file: File): void` | Removes one waiting file. |

### TngAiMessage (`tng-ai-message`)

Import: `import { TngAiMessage } from 'tesserang/chat';`

An assistant answer. The text is Markdown, built into DOM nodes from a parsed tree (never `innerHTML`; raw HTML stays visible as text and links pass a protocol allowlist). `content` can be a string, a `Signal<string>` or an `AsyncIterable<string>` of chunks; while it streams a blinking cursor trails the text and the actions are hidden. Code blocks get a copy button, `[1]` markers become links to the `citations`, and `thinking` adds a collapsible section.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `content` | `string \| AsyncIterable<string> \| Signal<string>` | `''` | The answer: a string, a `Signal<string>` that grows, or an `AsyncIterable<string>` of chunks. |
| `streaming` | `boolean` | `false` | Marks the text as still being written (cursor, no actions). It is also on automatically while an async iterable runs. |
| `markdown` | `boolean` | `true` | Renders the text as Markdown; turn off to show it as plain text. |
| `transform` | `((text: string) => string)` | `null` | Pre-processing hook: a function applied to the text before it is parsed (strip machine blocks, close an open code fence while streaming). It also runs on every streamed update, so keep it fast. The result is still rendered as safe Markdown. |
| `htmlRenderer` | `((text: string) => string)` | `null` | Markdown render hook: a function that turns the text into HTML with your own Markdown engine (tables, footnotes, ...). The HTML is always passed through the allow-list sanitiser `tngSanitizeHtml` and rebuilt as DOM nodes, never assigned to `innerHTML` unsanitised. When it throws or is not set the built-in renderer is used. |
| `thinking` | `string` | `''` | Reasoning text for the collapsible section; leave empty to hide the section. |
| `citations` | `readonly TngCitation[]` | `[]` | Sources; `[n]` markers in the text link to the item with that number. |
| `showActions` | `boolean` | `true` | Shows the actions row when the message is complete. |
| `showCopy` | `boolean` | `true` | Shows the copy button. |
| `showRegenerate` | `boolean` | `true` | Shows the regenerate button. |
| `showFeedback` | `boolean` | `true` | Shows the thumbs up and down buttons. |
| `copyLabel` | `string` | `'Copy message'` | Label of the copy button. |
| `copiedLabel` | `string` | `'Copied'` | Spoken and shown after copying. |
| `copyCodeLabel` | `string` | `'Copy code'` | Label of the copy button on code blocks. |
| `regenerateLabel` | `string` | `'Regenerate response'` | Label of the regenerate button. |
| `goodLabel` | `string` | `'Good response'` | Label of the thumbs up button. |
| `badLabel` | `string` | `'Bad response'` | Label of the thumbs down button. |
| `feedbackSpoken` | `string` | `'Feedback sent: {0}'` | Spoken after a thumbs click; `{0}` is replaced by the button label. |
| `thinkingLabel` | `string` | `'Thinking'` | Label of the thinking section when it is finished. |
| `thinkingActiveLabel` | `string` | `'Thinking…'` | Label of the thinking section while the answer has not started. |
| `actionsLabel` | `string` | `'Message actions'` | Name of the actions toolbar. |
| `sourcesLabel` | `string` | `'Sources'` | Heading above the sources. |
| `sourceLabel` | `string` | `'Source'` | Prefix of the accessible name of an inline `[n]` marker ("Source 1: title"). |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(thinkingOpen)]` | `boolean` | `false` | Whether the thinking section is open. |
| `[(feedback)]` | `TngAiFeedback` | `null` | Thumbs state, two-way bindable: `up`, `down` or null. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(copied)` | `string` | Emits the message text after the copy button was used. |
| `(regenerate)` | `void` | Emits when the regenerate button is pressed. |
| `(citationClick)` | `{ citation: TngCitation; number: number }` | Emits when a source chip or an inline marker is activated. |
| `(streamEnd)` | `string` | Emits when an async iterable has delivered its last chunk. |
| `(streamError)` | `unknown` | Emits when an async iterable throws. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#extraActions` | `ng-template` | Extra buttons placed after the standard actions; the template receives the message text. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `copyAll` | `(): void` | Copies the whole message text to the clipboard and emits `copied`. |

### TngTypingIndicator (`tng-typing-indicator`)

Import: `import { TngTypingIndicator } from 'tesserang/chat';`

Three bouncing dots that show somebody is writing. The animation stops when the visitor prefers reduced motion; a screen reader hears `label` instead of the dots.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `'Assistant is typing'` | Text read by screen readers (and shown when `showLabel` is on). |
| `showLabel` | `boolean` | `false` | Shows the label next to the dots instead of keeping it screen-reader only. |

### TngPromptSuggestions (`tng-prompt-suggestions`)

Import: `import { TngPromptSuggestions } from 'tesserang/chat';`

Suggested prompts shown as chips or cards. One suggestion is a tab stop; the arrow keys, Home and End move between them and Enter or Space picks one.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly (string \| TngPromptSuggestion)[]` | `[]` | The suggestions: plain strings or objects with a label, description and the prompt to send. |
| `layout` | `'chips' \| 'cards'` | `'chips'` | `chips` (small pills) or `cards` (title and description). |
| `ariaLabel` | `string` | `'Suggested prompts'` | Accessible name of the group. |
| `disabled` | `boolean` | `false` | Disables every suggestion. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(pick)` | `TngPromptSuggestion & { prompt: string }` | Emits the chosen suggestion; `prompt` is already filled in (defaults to the label). |

### TngCitations (`tng-citations`)

Import: `import { TngCitations } from 'tesserang/chat';`

Numbered source chips (or a list) for an assistant answer. Each chip shows the number, title and site, links to the source when its address is `http` or `https`, and opens a popover with the snippet on hover or focus. Inline `[1]` markers in a {@link TngAiMessage} point at these items.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly TngCitation[]` | `[]` | The sources, in display order. |
| `variant` | `'chips' \| 'list'` | `'chips'` | `chips` (compact, wrapping row) or `list` (one source per line with its snippet). |
| `popover` | `boolean` | `true` | Opens a popover with the snippet when a chip is hovered or focused (chips variant). |
| `label` | `string` | `'Sources'` | Heading above the sources; an empty string hides it. |
| `newTabLabel` | `string` | `'(opens in a new tab)'` | Screen-reader text added to links that open in a new tab. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(pick)` | `TngCitationSelect` | Emits when a source is clicked or activated with the keyboard. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focusNumber` | `(n: number): boolean` | Moves focus to the chip of a source number and flashes it; returns false when there is no such source. |
| `closePopover` | `(): void` | Closes the snippet popover. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-chat-composer [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-chat-composer formControlName="field" />` or `<tng-chat-composer [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-chat-composer [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).

## Accessibility and keyboard

- TngChatThread: Screen readers hear one short announcement when a reply is complete, not every chunk.
- TngTypingIndicator: The animation stops when the visitor prefers reduced motion; a screen reader hears `label` instead of the dots.
- TngPromptSuggestions: One suggestion is a tab stop; the arrow keys, Home and End move between them and Enter or Space picks one.

## Related

- [Comment thread](https://tesserang.dev/components/comment-thread.md): Nested comments with replies, edit and delete.
- [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md): Inline notices, anchored confirmations and a blocking cover with a spinner.
- [Overlay and feedback options](https://tesserang.dev/components/overlay-options.md): Tour steps and waiting, bare and inset popovers, dialog frame, badge confirm, cookie notice, banners, messages, spinning icons and tags, multiline tooltips, busy overlay, autosave and clear button.

---

Source of truth: https://tesserang.dev/chat (this file is generated by `tools/gen-llm.mjs`).
