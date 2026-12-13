import { Component, inject, signal } from '@angular/core';
import { TngComment, TngCommentThread } from 'tesserang';
import { TngCommentEditor, TngCommentSubmit, TngReaction, TngReactions } from 'tesserang/editors';
import { DemoBlock } from '../shared/demo-block';
import { SiteI18n, SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './comment-editor-page.en.json';

registerEn('comment-editor', en);

const ago = (minutes: number) => new Date(Date.now() - minutes * 60000);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

@Component({
  imports: [TngCommentEditor, TngReactions, TngCommentThread, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'comment-editor.title' | t }}</h1>
    <p class="lead" [tHtml]="'comment-editor.lead'"></p>

    <h2>{{ 'comment-editor.editor.heading' | t }}</h2>
    <web-demo [title]="'comment-editor.editor.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <div class="stack">
        <tng-comment-editor [suggestions]="people" field="name" draftKey="docs-demo-basic" [maxLength]="280" accept="image/*,.pdf,.txt" [maxFiles]="3" (submit)="last.set($event)" />
        @if (last(); as l) {
          <p class="muted">
            {{ 'comment-editor.editor.basic.sent' | t }} <code>{{ l.text }}</code> · {{ 'comment-editor.editor.basic.counts' | t: { mentions: l.mentions.length, names: mentionNames(l), files: l.files.length } }}
          </p>
        }
      </div>
    </web-demo>

    <web-demo [title]="'comment-editor.editor.thread.title' | t" [code]="threadCode" [ts]="threadTs">
      <div class="stack">
        <tng-comment-thread [(comments)]="comments" [readonly]="true" locale="en" [collapseAfter]="0" />
        <tng-comment-editor [suggestions]="people" field="name" [ariaLabel]="'comment-editor.editor.thread.ariaLabel' | t" [placeholder]="'comment-editor.editor.thread.placeholder' | t" (submit)="add($event)" />
      </div>
    </web-demo>

    <web-demo [title]="'comment-editor.editor.edit.title' | t" [code]="editCode" [ts]="editTs">
      <div class="stack">
        @if (!editing()) {
          <p class="bubble">{{ saved() }}</p>
          <p><button type="button" class="linkbtn" (click)="editing.set(true)">{{ 'comment-editor.editor.edit.button' | t }}</button></p>
        } @else {
          <tng-comment-editor [editText]="saved()" [suggestions]="people" field="name" (submit)="saved.set($event.text); editing.set(false)" (cancel)="editing.set(false)" />
        }
      </div>
    </web-demo>

    <web-demo [title]="'comment-editor.editor.async.title' | t" [code]="handlerCode" [ts]="handlerTs">
      <div class="stack">
        <label class="check"><input type="checkbox" [checked]="fail()" (change)="fail.set(!fail())" /> {{ 'comment-editor.editor.async.fail' | t }}</label>
        <tng-comment-editor [submitHandler]="send" />
        <p class="muted">{{ 'comment-editor.editor.async.status' | t: { count: sentCount() } }}</p>
      </div>
    </web-demo>

    <h2>{{ 'comment-editor.reactions.heading' | t }}</h2>
    <web-demo [title]="'comment-editor.reactions.toggle.title' | t" [code]="rxCode" [ts]="rxTs">
      <div class="stack">
        <label class="check"><input type="checkbox" [checked]="rxFail()" (change)="rxFail.set(!rxFail())" /> {{ 'comment-editor.reactions.toggle.fail' | t }}</label>
        <tng-reactions [(reactions)]="reactions" currentUserName="Priya Nair" [maxDistinct]="6" [reactHandler]="react" (reacted)="rxLast.set($event)" />
        <p class="muted">{{ 'comment-editor.reactions.toggle.status' | t: { change: rxText() } }}</p>
      </div>
    </web-demo>

    <web-demo [title]="'comment-editor.reactions.readOnly.title' | t" [code]="roCode" [ts]="roTs">
      <tng-reactions [reactions]="fixed" [readonly]="true" />
    </web-demo>

    <h2>{{ 'comment-editor.notes.heading' | t }}</h2>
    <ul>
      <li>{{ 'comment-editor.notes.markdown' | t }}</li>
      <li [tHtml]="'comment-editor.notes.submit'"></li>
      <li [tHtml]="'comment-editor.notes.handler'"></li>
      <li [tHtml]="'comment-editor.notes.draft'"></li>
      <li [tHtml]="'comment-editor.notes.thread'"></li>
      <li [tHtml]="'comment-editor.notes.reactions'"></li>
    </ul>
    <h2>{{ 'comment-editor.accessibility.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'comment-editor.accessibility.combobox'"></li>
      <li>{{ 'comment-editor.accessibility.keys' | t }}</li>
      <li [tHtml]="'comment-editor.accessibility.live'"></li>
      <li [tHtml]="'comment-editor.accessibility.chips'"></li>
      <li>{{ 'comment-editor.accessibility.texts' | t }}</li>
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
  private readonly site = inject(SiteI18n);
  protected readonly rxLast = signal<{ emoji: string; added: boolean } | null>(null);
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
    return v.mentions.map((m) => m.label).join(', ') || this.site.t('comment-editor.none');
  }

  protected rxText(): string {
    const r = this.rxLast();
    return r ? this.site.t(r.added ? 'comment-editor.reactions.toggle.added' : 'comment-editor.reactions.toggle.removed', { emoji: r.emoji }) : this.site.t('comment-editor.none');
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
