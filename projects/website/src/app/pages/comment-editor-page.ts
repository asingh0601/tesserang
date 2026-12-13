import { Component, signal } from '@angular/core';
import { TngComment, TngCommentThread } from 'tesserang';
import { TngCommentEditor, TngCommentSubmit, TngReaction, TngReactions } from 'tesserang/editors';
import { DemoBlock } from '../shared/demo-block';

const ago = (minutes: number) => new Date(Date.now() - minutes * 60000);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

@Component({
  imports: [TngCommentEditor, TngReactions, TngCommentThread, DemoBlock],
  template: `
    <h1>Comment editor and reactions</h1>
    <p class="lead">
      <code>tng-comment-editor</code> is a compose box for comments: it grows with the text, suggests people after the at sign, takes attachments
      (paste, drop or pick), formats with Markdown shortcuts and a safe preview, and sends with Ctrl or Cmd with Enter.
      <code>tng-reactions</code> is the emoji bar for a message.
    </p>

    <h2>Comment editor</h2>
    <web-demo title="Mentions, attachments, preview and draft" [code]="basicCode" [ts]="basicTs">
      <div class="stack">
        <tng-comment-editor [suggestions]="people" field="name" draftKey="docs-demo-basic" [maxLength]="280" accept="image/*,.pdf,.txt" [maxFiles]="3" (submit)="last.set($event)" />
        @if (last(); as l) {
          <p class="muted">
            Sent: <code>{{ l.text }}</code> · {{ l.mentions.length }} mention(s) ({{ mentionNames(l) }}) · {{ l.files.length }} file(s)
          </p>
        }
      </div>
    </web-demo>

    <web-demo title="Under a comment thread" [code]="threadCode" [ts]="threadTs">
      <div class="stack">
        <tng-comment-thread [(comments)]="comments" [readonly]="true" locale="en" [collapseAfter]="0" />
        <tng-comment-editor [suggestions]="people" field="name" ariaLabel="Add a comment" placeholder="Reply to the team... Type at to mention" (submit)="add($event)" />
      </div>
    </web-demo>

    <web-demo title="Edit an existing comment" [code]="editCode" [ts]="editTs">
      <div class="stack">
        @if (!editing()) {
          <p class="bubble">{{ saved() }}</p>
          <p><button type="button" class="linkbtn" (click)="editing.set(true)">Edit comment</button></p>
        } @else {
          <tng-comment-editor [editText]="saved()" [suggestions]="people" field="name" (submit)="saved.set($event.text); editing.set(false)" (cancel)="editing.set(false)" />
        }
      </div>
    </web-demo>

    <web-demo title="Async send with an error" [code]="handlerCode" [ts]="handlerTs">
      <div class="stack">
        <label class="check"><input type="checkbox" [checked]="fail()" (change)="fail.set(!fail())" /> Make the server fail</label>
        <tng-comment-editor [submitHandler]="send" />
        <p class="muted">Sent so far: {{ sentCount() }}. On a failure the text stays and an error shows; while sending the box is busy.</p>
      </div>
    </web-demo>

    <h2>Reactions</h2>
    <web-demo title="Toggle, picker and who reacted" [code]="rxCode" [ts]="rxTs">
      <div class="stack">
        <label class="check"><input type="checkbox" [checked]="rxFail()" (change)="rxFail.set(!rxFail())" /> Make the server fail (changes are undone)</label>
        <tng-reactions [(reactions)]="reactions" currentUserName="Priya Nair" [maxDistinct]="6" [reactHandler]="react" (reacted)="rxLast.set($event.emoji + ($event.added ? ' added' : ' removed'))" />
        <p class="muted">Last change: {{ rxLast() }}. At most 6 different emojis.</p>
      </div>
    </web-demo>

    <web-demo title="Read only" [code]="roCode" [ts]="roTs">
      <tng-reactions [reactions]="fixed" [readonly]="true" />
    </web-demo>

    <h2>Notes</h2>
    <ul>
      <li>The text keeps Markdown syntax as typed; the preview is built from a parsed tree (no HTML, links and images pass a protocol allowlist). Store the text and render it with your own safe renderer.</li>
      <li><code>submit</code> gives <code>{{ '{ text, mentions, files }' }}</code>. Mentions carry your own suggestion object, so you can read its id. Files are the real <code>File</code> objects: upload them yourself.</li>
      <li>With <code>submitHandler</code> the editor waits for your promise, clears on success and keeps the text on failure. Without it, it emits <code>submit</code> and clears (turn off with <code>clearOnSubmit</code>).</li>
      <li><code>draftKey</code> keeps unsent text in localStorage (with a memory copy when storage is blocked) and restores it. Sending or cancelling removes it.</li>
      <li>The thread has no reply slot of its own: set it to <code>readonly</code> and put the editor below, or inside your own reply row, and add the comment you get from <code>submit</code>.</li>
      <li>Reactions: <code>reactHandler</code> receives the emoji and whether it was added. The bar updates at once and restores that emoji if the handler throws; a chip is busy while its save runs.</li>
    </ul>
    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The text box is a labelled combobox (mentions); the toolbar is a labelled toolbar; the preview toggle has <code>aria-pressed</code>.</li>
      <li>Ctrl or Cmd with Enter sends, Escape cancels (it first closes an open suggestion list), Ctrl or Cmd with B, I and E format.</li>
      <li>Character limit, draft restore, sending and file errors are announced through live regions; file errors use <code>role="alert"</code>.</li>
      <li>Reaction chips are toggle buttons with <code>aria-pressed</code> and a full name ("thumbs up, 3, including you"). The picker is a grid: arrow keys, Home and End move, Enter or Space picks, Escape closes and focus returns to the add button.</li>
      <li>Every text, including the live messages and file errors, is an input.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .stack { display: grid; gap: 0.8rem; width: 100%; max-width: 40rem; min-width: 0; }
    .muted { color: var(--tng-text-muted); margin: 0; font-size: 0.9rem; overflow-wrap: anywhere; }
    .bubble { margin: 0; padding: 0.7rem 0.9rem; border: 1px solid var(--tng-border); border-radius: 12px; background: var(--tng-surface-raised); overflow-wrap: anywhere; }
    .check { display: flex; gap: 0.5rem; align-items: center; color: var(--tng-text-muted); }
    .linkbtn { border: 0; background: none; padding: 0; color: var(--tng-primary); font: inherit; font-weight: 600; text-decoration: underline; cursor: pointer; }
  `,
})
export class CommentEditorPage {
  protected readonly people = [{ name: 'Asha Rao' }, { name: 'Ben Ito' }, { name: 'Chen Wei' }, { name: 'Dana Okafor' }, { name: 'Eli Moss' }];
  protected readonly last = signal<TngCommentSubmit | null>(null);
  protected readonly fail = signal(false);
  protected readonly sentCount = signal(0);
  protected readonly editing = signal(false);
  protected readonly saved = signal('Shipping the new grid on Friday. @Ben Ito can you review the **migration notes**?');
  protected readonly rxFail = signal(false);
  protected readonly rxLast = signal('none');
  private nextId = 10;

  protected readonly comments = signal<TngComment[]>([
    { id: 1, author: { id: 'u-asha', name: 'Asha Rao' }, text: 'The new onboarding flow reads much better.', createdAt: ago(190) },
    { id: 2, author: { id: 'u-ben', name: 'Ben Ito' }, text: 'Agreed. Can we ship it behind a flag first?', createdAt: ago(75) },
  ]);

  protected readonly reactions = signal<TngReaction[]>([
    { emoji: '👍', count: 3, users: ['Asha Rao', 'Ben Ito', 'Chen Wei'] },
    { emoji: '🎉', count: 2, reacted: true, users: ['Dana Okafor', 'Priya Nair'] },
    { emoji: '🚀', count: 1, users: ['Eli Moss'] },
  ]);

  protected readonly fixed: TngReaction[] = [
    { emoji: '❤️', count: 12, users: ['Asha Rao', 'Ben Ito'] },
    { emoji: '👏', count: 4 },
  ];

  protected mentionNames(v: TngCommentSubmit): string {
    return v.mentions.map((m) => m.label).join(', ') || 'none';
  }

  protected add(v: TngCommentSubmit): void {
    this.comments.update((c) => [...c, { id: ++this.nextId, author: { id: 'me', name: 'Priya Nair' }, text: v.text, createdAt: new Date() }]);
  }

  protected readonly send = async (_v: TngCommentSubmit): Promise<void> => {
    await wait(700);
    if (this.fail()) throw new Error('Server error');
    this.sentCount.update((n) => n + 1);
  };

  protected readonly react = async (_emoji: string, _add: boolean): Promise<void> => {
    await wait(500);
    if (this.rxFail()) throw new Error('Server error');
  };

  protected readonly basicCode = `<tng-comment-editor
  [suggestions]="people" field="name"
  draftKey="ticket-42"
  [maxLength]="280"
  accept="image/*,.pdf,.txt" [maxFiles]="3"
  (submit)="save($event)" />`;
  protected readonly basicTs = `import { TngCommentEditor, TngCommentSubmit } from 'tesserang/editors';

@Component({ imports: [TngCommentEditor], templateUrl: './page.html' })
export class Page {
  people = [{ id: 7, name: 'Asha Rao' }, { id: 9, name: 'Ben Ito' }];
  save(v: TngCommentSubmit) {
    // v.text: Markdown syntax, trimmed
    // v.mentions: [{ trigger: '@', label: 'Asha Rao', item: { id: 7, name: 'Asha Rao' } }]
    // v.files: File[] to upload yourself
  }
}`;
  protected readonly threadCode = `<tng-comment-thread [(comments)]="comments" [readonly]="true" [collapseAfter]="0" />
<tng-comment-editor [suggestions]="people" field="name" (submit)="add($event)" />`;
  protected readonly threadTs = `add(v: TngCommentSubmit) {
  this.comments.update((c) => [...c, {
    id: crypto.randomUUID(),
    author: { id: 'me', name: 'Priya Nair' },
    text: v.text,
    createdAt: new Date(),
  }]);
}`;
  protected readonly editCode = `@if (editing()) {
  <tng-comment-editor [editText]="comment.text" (submit)="save($event.text)" (cancel)="editing.set(false)" />
}`;
  protected readonly editTs = `// editText puts the editor in edit mode: it starts with that text,
// shows Save and Cancel, and Save stays disabled until the text changes.
save(text: string) { this.comment = { ...this.comment, text, edited: true }; this.editing.set(false); }`;
  protected readonly handlerCode = `<tng-comment-editor [submitHandler]="send" />`;
  protected readonly handlerTs = `send = async (v: TngCommentSubmit) => {
  await firstValueFrom(this.http.post('/api/comments', { text: v.text })); // throw = text is kept, error shown
};`;
  protected readonly rxCode = `<tng-reactions [(reactions)]="reactions" currentUserName="Priya Nair"
  [maxDistinct]="6" [reactHandler]="react" />`;
  protected readonly rxTs = `import { TngReaction, TngReactions } from 'tesserang/editors';

reactions = signal<TngReaction[]>([
  { emoji: '👍', count: 3, users: ['Asha Rao', 'Ben Ito', 'Chen Wei'] },
  { emoji: '🎉', count: 2, reacted: true, users: ['Dana Okafor', 'Priya Nair'] },
]);
// Called after the bar already changed; throw to undo that emoji.
react = (emoji: string, add: boolean) => firstValueFrom(this.http.put('/api/reactions', { emoji, add }));`;
  protected readonly roCode = `<tng-reactions [reactions]="reactions" [readonly]="true" />`;
  protected readonly roTs = `// readonly hides the picker and turns the chips into plain counts.
reactions: TngReaction[] = [{ emoji: '❤️', count: 12 }, { emoji: '👏', count: 4 }];`;
}
