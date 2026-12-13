import { Component, computed, signal } from '@angular/core';
import { TngAiMessage, TngChatComposer, TngChatMessage, TngChatSend, TngChatThread, TngCitation, TngCitations, TngPromptSuggestion, TngPromptSuggestions, TngTypingIndicator } from 'tesserang/chat';
import { DemoBlock } from '../shared/demo-block';

const FENCE = '`'.repeat(3);

/** A canned Markdown answer with a code block and citation markers. */
const ANSWER = [
  'Short answer: **debounce the input** and cancel the request that is still running [1].',
  '',
  'In Angular a `Subject` plus `switchMap` does both at once [2]:',
  '',
  FENCE + 'ts',
  'const results$ = this.query$.pipe(',
  '  debounceTime(250),',
  '  distinctUntilChanged(),',
  "  switchMap((q) => this.http.get('/api/search', { params: { q } })),",
  ');',
  FENCE,
  '',
  '- `debounceTime` waits until the user stops typing.',
  '- `switchMap` drops the answer of an older query.',
  '',
  'For a signal based version see the resource API [3].',
].join('\n');

const SOURCES: TngCitation[] = [
  { title: 'Debouncing user input', url: 'https://example.com/guides/debounce', snippet: 'Wait for a pause in typing before sending a request, so a fast typist triggers one call instead of ten.' },
  { title: 'Cancelling requests with switchMap', url: 'https://example.org/rxjs/switch-map', snippet: 'switchMap unsubscribes from the previous inner observable when a new value arrives, which cancels the old request.' },
  { title: 'Signal resources', url: 'https://example.net/docs/resource', snippet: 'A resource reloads when its params signal changes and aborts the request still in flight.' },
];

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Streams `text` word by word until the signal is aborted. */
async function* fakeStream(text: string, signal: AbortSignal, delay = 28): AsyncGenerator<string> {
  for (const part of text.match(/\s*\S+/g) ?? []) {
    await sleep(delay);
    if (signal.aborted) return;
    yield part;
  }
}

@Component({
  imports: [TngChatThread, TngChatComposer, TngAiMessage, TngTypingIndicator, TngPromptSuggestions, TngCitations, DemoBlock],
  template: `
    <h1>Chat and AI messages</h1>
    <p class="lead">
      Six parts that build an assistant chat: a message thread, a prompt composer with attachments, a streaming Markdown message, a typing indicator, suggested
      prompts and source citations. They are independent, so use the whole set or only the part you need.
    </p>

    <web-demo title="A full conversation with a streaming assistant" [code]="chatCode" [ts]="chatTs">
      <div class="chat">
        <tng-chat-thread class="chat__thread" [messages]="messages()" [busy]="busy() && !streamingNow()" (retry)="retry($event)" (regenerate)="regenerate()" />
        @if (!hasUserMessage()) {
          <tng-prompt-suggestions [items]="prompts" (pick)="ask($event.prompt)" />
        }
        <tng-chat-composer
          [(value)]="draft"
          [busy]="busy()"
          maxLength="500"
          hint="Enter to send, Shift+Enter for a new line"
          placeholder="Ask about debouncing, caching, anything"
          (send)="onSend($event)"
          (stop)="stopAnswer()"
        />
      </div>
      <p class="muted">Ask anything: the assistant is a script that streams one canned answer. Use Stop while it writes, or Regenerate afterwards.</p>
    </web-demo>

    <web-demo title="Composer: attachments, limits and states" [code]="composerCode" [ts]="composerTs">
      <div class="narrow">
        <tng-chat-composer
          [(value)]="note"
          accept="image/*,.pdf"
          [maxFileSize]="2097152"
          [maxFiles]="3"
          maxLength="120"
          placeholder="Drop, paste or attach up to 3 images or PDFs"
          hint="Images and PDF, 2 MB each. Try pasting a screenshot."
          sendOn="mod-enter"
          (send)="sent.set($event.text + ' + ' + $event.files.length + ' file(s)')"
        />
        <p class="muted">Last send: {{ sent() }}. This one sends with Ctrl+Enter (Enter adds a line).</p>
        <tng-chat-composer value="Read only text" [readonly]="true" />
        <tng-chat-composer [disabled]="true" placeholder="Disabled" />
        <tng-chat-composer [busy]="true" value="Working" />
      </div>
    </web-demo>

    <web-demo title="AI message: streaming, thinking, code and sources" [code]="aiCode" [ts]="aiTs">
      <div class="narrow">
        <p><button type="button" class="btn" (click)="restart()">{{ running() ? 'Restart the stream' : 'Stream the answer again' }}</button></p>
        <tng-ai-message [content]="stream()" thinking="The user asks how to avoid a request per keystroke. Debounce plus switchMap is the standard answer." [citations]="sources" />
      </div>
    </web-demo>

    <web-demo title="Typing indicator" [code]="typingCode">
      <p class="row"><tng-typing-indicator /> <tng-typing-indicator label="Maya is writing" [showLabel]="true" /></p>
    </web-demo>

    <web-demo title="Prompt suggestions" [code]="suggestCode" [ts]="suggestTs">
      <div class="narrow">
        <tng-prompt-suggestions [items]="prompts" (pick)="picked.set($event.prompt)" />
        <tng-prompt-suggestions [items]="cards" layout="cards" ariaLabel="Starter prompts" (pick)="picked.set($event.prompt)" />
        <p class="muted">Picked: {{ picked() || 'nothing yet' }}</p>
      </div>
    </web-demo>

    <web-demo title="Citations: chips and list" [code]="citeCode">
      <div class="narrow">
        <tng-citations [items]="sources" (pick)="cited.set($event.number)" />
        <tng-citations [items]="sources" variant="list" label="References" />
        <p class="muted">Last source activated: {{ cited() || 'none' }}. Hover or focus a chip to read its snippet; Escape closes it.</p>
      </div>
    </web-demo>

    <web-demo title="Roles, error state and 5,000 messages" [code]="threadCode" [ts]="threadTs">
      <div class="row">
        <button type="button" class="btn" (click)="fill(5000)">Load 5,000 messages</button>
        <button type="button" class="btn" (click)="fill(0)">Reset</button>
      </div>
      <tng-chat-thread class="big" [messages]="threadMessages()" (retry)="fixError($event)" />
      <p class="muted">{{ threadMessages().length }} messages in the model; only the newest 100 are in the page, older ones load when you scroll up.</p>
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The thread is a scrollable <code>role="log"</code> region you can focus and scroll with the arrow keys. It does not announce itself; one separate polite live region reads a short summary (author and the first 200 characters) when a reply is complete, never chunk by chunk while it streams.</li>
      <li>Messages are articles named by author and time; day dividers are separators. The jump to latest button, retry buttons and message actions are real buttons in the tab order.</li>
      <li>The composer: Enter sends and Shift+Enter inserts a line (set <code>sendOn="mod-enter"</code> for the opposite). Enter pressed to confirm an IME candidate never sends. Over the character limit the counter turns red, the box is marked invalid and a status message is spoken. Refused files show an alert with the reason.</li>
      <li>Suggestions are one tab stop; arrow keys, Home and End move between them, Enter or Space picks. Citation chips are links (http and https only) or buttons; the snippet popover opens on hover and focus and closes with Escape, and an inline marker such as [1] moves focus to its chip.</li>
      <li>The typing indicator is a status with screen-reader text and no motion when the visitor prefers reduced motion; the streaming cursor stops blinking too.</li>
      <li>Message Markdown is built as DOM nodes, never <code>innerHTML</code>: raw HTML stays visible as text and link addresses pass the same protocol allowlist as the Markdown editor.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.5rem 0 0; }
    .chat { display: flex; flex-direction: column; gap: 0.75rem; height: 34rem; max-width: 52rem; }
    .chat tng-chat-thread { flex: 1 1 auto; min-height: 0; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); }
    .narrow { display: flex; flex-direction: column; gap: 0.75rem; max-width: 40rem; min-width: 0; width: 100%; }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; margin: 0 0 0.75rem; }
    .big { height: 26rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); }
    .btn { padding: 0.4rem 0.9rem; border: 1px solid var(--tng-border-strong); border-radius: var(--tng-radius); background: var(--tng-surface); color: var(--tng-text); font: inherit; cursor: pointer; }
    .btn:hover { border-color: var(--tng-primary); }
    .btn:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class ChatPage {
  // ---- full conversation
  protected readonly prompts: TngPromptSuggestion[] = [
    { label: 'How do I debounce a search box?' },
    { label: 'Explain switchMap' },
    { label: 'Cancel a request in flight' },
  ];
  protected readonly cards: TngPromptSuggestion[] = [
    { label: 'Summarise this page', description: 'A three sentence overview of the open document.' },
    { label: 'Write a unit test', description: 'Vitest and TestBed for the selected component.' },
    { label: 'Review my template', description: 'Find accessibility and performance problems.' },
  ];
  protected readonly sources = SOURCES;
  protected readonly draft = signal('');
  protected readonly busy = signal(false);
  protected readonly messages = signal<TngChatMessage[]>([
    { id: 1, role: 'system', content: 'Today you are chatting with a demo assistant.' },
    { id: 2, role: 'assistant', content: 'Hi! Ask me something, or pick a suggestion below.', time: Date.now() - 60000 },
  ]);
  protected readonly hasUserMessage = computed(() => this.messages().some((m) => m.role === 'user'));
  protected readonly streamingNow = computed(() => this.messages().some((m) => m.status === 'streaming'));
  private abort: AbortController | null = null;
  private nextId = 10;

  protected onSend(e: TngChatSend): void {
    this.ask(e.text);
  }

  protected ask(text: string): void {
    if (this.busy()) return;
    const id = this.nextId++;
    this.messages.update((m) => [...m, { id, role: 'user', name: 'You', content: text, time: Date.now() }]);
    void this.answer();
  }

  protected retry(m: TngChatMessage): void {
    this.messages.update((list) => list.map((x) => (x.id === m.id ? { ...x, status: 'done' } : x)));
    void this.answer();
  }

  protected regenerate(): void {
    if (this.busy()) return;
    this.messages.update((list) => {
      const i = list.map((m) => m.role).lastIndexOf('assistant');
      return i > 1 ? list.slice(0, i) : list;
    });
    void this.answer();
  }

  protected stopAnswer(): void {
    this.abort?.abort();
  }

  private async answer(): Promise<void> {
    const id = this.nextId++;
    const ctl = (this.abort = new AbortController());
    this.busy.set(true);
    await sleep(700); // "thinking": the typing indicator shows
    let text = '';
    if (!ctl.signal.aborted) {
      this.messages.update((m) => [...m, { id, role: 'assistant', content: '', status: 'streaming', time: Date.now() }]);
      for await (const chunk of fakeStream(ANSWER, ctl.signal)) {
        text += chunk;
        this.patch(id, { content: text, citations: SOURCES });
      }
      this.patch(id, { status: 'done', content: ctl.signal.aborted ? text + '\n\n*Stopped.*' : text, citations: SOURCES });
    }
    this.busy.set(false);
  }

  private patch(id: number, change: Partial<TngChatMessage>): void {
    this.messages.update((list) => list.map((m) => (m.id === id ? { ...m, ...change } : m)));
  }

  // ---- composer
  protected readonly note = signal('');
  protected readonly sent = signal('nothing yet');

  // ---- standalone ai message
  private streamCtl: AbortController | null = null;
  protected readonly running = signal(false);
  protected readonly stream = signal<AsyncIterable<string>>(this.makeStream());

  private makeStream(): AsyncIterable<string> {
    this.streamCtl?.abort();
    const ctl = (this.streamCtl = new AbortController());
    this.running.set(true);
    const src = fakeStream(ANSWER, ctl.signal, 22);
    const done = () => {
      if (this.streamCtl === ctl) this.running.set(false);
    };
    return (async function* () {
      try {
        yield* src;
      } finally {
        done();
      }
    })();
  }

  protected restart(): void {
    this.stream.set(this.makeStream());
  }

  // ---- misc
  protected readonly picked = signal('');
  protected readonly cited = signal(0);

  // ---- big thread
  protected readonly threadMessages = signal<TngChatMessage[]>(this.demoThread());

  protected fill(n: number): void {
    this.threadMessages.set(this.demoThread(n));
  }

  protected fixError(m: TngChatMessage): void {
    this.threadMessages.update((list) => list.map((x) => (x.id === m.id ? { ...x, status: 'done', error: undefined } : x)));
  }

  private demoThread(n = 0): TngChatMessage[] {
    const now = Date.now();
    if (!n) {
      return [
        { id: 'a', role: 'system', content: 'Conversation started', time: now - 86400000 * 2 },
        { id: 'b', role: 'user', name: 'Maya Rao', content: 'Can you check the invoice export?', time: now - 86400000 * 2 + 1000 },
        { id: 'c', role: 'user', name: 'Maya Rao', content: 'It misses the VAT column.', time: now - 86400000 * 2 + 30000 },
        { id: 'd', role: 'assistant', content: 'Found it: the **VAT** column is hidden by the export preset.', time: now - 86400000 * 2 + 90000 },
        { id: 'e', role: 'user', name: 'Maya Rao', content: 'Thanks, please fix it.', time: now - 86400000 + 5000 },
        { id: 'f', role: 'user', name: 'Maya Rao', content: 'Send me the file when it is done.', status: 'error', error: 'Network error. Not delivered.', time: now - 3600000 },
      ];
    }
    return Array.from({ length: n }, (_, i) => ({
      id: i + 1,
      role: i % 2 ? ('assistant' as const) : ('user' as const),
      name: i % 2 ? undefined : 'Maya Rao',
      content: i % 2 ? `Answer ${i + 1}: here is the result for **item ${i + 1}**.` : `Question ${i + 1}: what is the status of item ${i + 1}?`,
      time: now - (n - i) * 90000,
    }));
  }

  // ---- code samples
  protected readonly chatCode = `<tng-chat-thread [messages]="messages()" [busy]="busy() && !streaming()" (retry)="retry($event)" (regenerate)="regenerate()" />
<tng-prompt-suggestions [items]="prompts" (pick)="ask($event.prompt)" />
<tng-chat-composer
  [(value)]="draft"
  [busy]="busy()"
  maxLength="500"
  (send)="onSend($event)"
  (stop)="stop()"
/>`;
  protected readonly chatTs = `import { Component, signal } from '@angular/core';
import { TngChatComposer, TngChatMessage, TngChatSend, TngChatThread, TngPromptSuggestions } from 'tesserang/chat';

@Component({
  imports: [TngChatThread, TngChatComposer, TngPromptSuggestions],
  template: \`<!-- the HTML tab -->\`,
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
}`;

  protected readonly composerCode = `<tng-chat-composer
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
<tng-chat-composer [busy]="true" />   <!-- send turns into stop -->`;
  protected readonly composerTs = `onSend({ text, files }: TngChatSend) {
  // text is trimmed; files are the File objects the user attached (dropped, pasted or picked)
  upload(files); ask(text);
}`;

  protected readonly aiCode = `<!-- content: a string, a Signal<string> or an AsyncIterable<string> -->
<tng-ai-message
  [content]="stream"
  thinking="The user asks how to avoid a request per keystroke."
  [citations]="sources"
  (regenerate)="again()"
  (copied)="log($event)"
/>`;
  protected readonly aiTs = `async function* stream(): AsyncGenerator<string> {
  for await (const part of response.body) yield decode(part);
}

stream$ = stream();                       // chunks are appended as they arrive
sources: TngCitation[] = [
  { title: 'Debouncing user input', url: 'https://example.com/guides/debounce', snippet: 'Wait for a pause in typing...' },
];
// "[1]" in the text becomes a button that focuses the first source`;

  protected readonly typingCode = `<tng-typing-indicator />
<tng-typing-indicator label="Maya is writing" [showLabel]="true" />`;

  protected readonly suggestCode = `<tng-prompt-suggestions [items]="prompts" (pick)="composer.value.set($event.prompt)" />
<tng-prompt-suggestions [items]="cards" layout="cards" ariaLabel="Starter prompts" (pick)="ask($event.prompt)" />`;
  protected readonly suggestTs = `prompts = ['How do I debounce a search box?', 'Explain switchMap'];       // plain strings work
cards: TngPromptSuggestion[] = [
  { label: 'Summarise this page', description: 'A three sentence overview.', prompt: 'Summarise the open page' },
];`;

  protected readonly citeCode = `<tng-citations [items]="sources" (pick)="open($event.citation)" />
<tng-citations [items]="sources" variant="list" label="References" />`;

  protected readonly threadCode = `<tng-chat-thread [messages]="messages()" style="height: 26rem" (retry)="resend($event)">
  <ng-template #actions let-m><button type="button" (click)="pin(m)">Pin</button></ng-template>
  <ng-template #empty>Nothing here yet.</ng-template>
</tng-chat-thread>`;
  protected readonly threadTs = `messages = signal<TngChatMessage[]>([
  { id: 1, role: 'system', content: 'Conversation started' },
  { id: 2, role: 'user', name: 'Maya Rao', content: 'Hi', time: Date.now() },
  { id: 3, role: 'assistant', content: 'Hello **Maya**', time: Date.now() },
  { id: 4, role: 'user', content: 'Send the file', status: 'error', error: 'Not delivered' }, // shows Retry
]);
// Only the newest 100 are rendered (initialCount); older ones load while scrolling up.`;
}
