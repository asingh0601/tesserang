import { Component, signal } from '@angular/core';
import { TngComment, TngCommentThread } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './comment-thread-page.en.json';

registerEn('comment-thread', en);

const ago = (minutes: number) => new Date(Date.now() - minutes * 60000);

@Component({
  imports: [TngCommentThread, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'comment-thread.title' | t }}</h1>
    <p class="lead">{{ 'comment-thread.lead' | t }}</p>

    <web-demo [title]="'comment-thread.demos.basic' | t"[code]="basicCode" [ts]="basicTs">
      <tng-comment-thread [(comments)]="comments" currentUserId="me" currentUserName="Priya Nair" locale="en" (commentAdded)="log('added', $event)" (commentEdited)="log('edited', $event)" (commentDeleted)="log('deleted', $event)" (replied)="log('replied', $event.comment)" />
      <p class="muted" style="width:100%">{{ 'comment-thread.demos.lastEvent' | t }} <code>{{ last() }}</code> · {{ 'comment-thread.demos.topLevel' | t: { count: comments().length } }}</p>
    </web-demo>

    <web-demo [title]="'comment-thread.demos.limit' | t"[code]="limitCode" [ts]="limitTs">
      <tng-comment-thread [comments]="long" [readonly]="true" [collapseAfter]="2" [maxDepth]="2" />
    </web-demo>

    <h2>{{ 'comment-thread.notes.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'comment-thread.notes.immutable'"></li>
      <li [tHtml]="'comment-thread.notes.author'"></li>
      <li>{{ 'comment-thread.notes.ids' | t }}</li>
      <li [tHtml]="'comment-thread.notes.links'"></li>
      <li [tHtml]="'comment-thread.notes.times'"></li>
    </ul>
    <h2>{{ 'comment-thread.a11y.heading' | t }}</h2>
    <ul>
      <li>{{ 'comment-thread.a11y.structure' | t }}</li>
      <li>{{ 'comment-thread.a11y.focus' | t }}</li>
      <li>{{ 'comment-thread.a11y.texts' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); margin: 1rem 0 0; }
  `,
})
export class CommentThreadPage {
  protected readonly last = signal('none');
  protected readonly comments = signal<TngComment[]>([
    {
      id: 1,
      author: { id: 'u-asha', name: 'Asha Rao' },
      text: 'The new onboarding flow reads much better. Notes are in https://example.com/onboarding-notes (draft).',
      createdAt: ago(190),
      replies: [
        {
          id: 2,
          author: { id: 'me', name: 'Priya Nair' },
          text: 'Thanks! I will add the empty states tomorrow.',
          createdAt: ago(75),
          replies: [{ id: 3, author: { id: 'u-asha', name: 'Asha Rao' }, text: 'Great. Please keep <b>the copy</b> short.', createdAt: ago(20), edited: true }],
        },
      ],
    },
    { id: 4, author: { id: 'u-ben', name: 'Ben Ito' }, text: 'Can we ship this behind a flag first?', createdAt: ago(8) },
  ]);

  protected readonly long: TngComment[] = [
    { id: 'a', author: { name: 'Cy Lund' }, text: 'Release notes drafted.', createdAt: ago(60 * 26) },
    { id: 'b', author: { name: 'Dee Park' }, text: 'Reviewed, two small remarks.', createdAt: ago(60 * 5) },
    {
      id: 'c',
      author: { name: 'Eli Moss' },
      text: 'Merged.',
      createdAt: ago(40),
      replies: [
        { id: 'c1', author: { name: 'Cy Lund' }, text: 'Deployed.', createdAt: ago(30), replies: [{ id: 'c2', author: { name: 'Dee Park' }, text: 'Not shown: depth limit does not hide data.', createdAt: ago(10) }] },
      ],
    },
  ];

  protected log(kind: string, c: TngComment): void {
    this.last.set(`${kind}: ${c.text.slice(0, 40)}`);
  }

  protected readonly basicCode = `<tng-comment-thread
  [(comments)]="comments"
  currentUserId="me"
  currentUserName="Priya Nair"
  (commentAdded)="save($event)"
  (commentEdited)="update($event)"
  (commentDeleted)="remove($event)"
  (replied)="saveReply($event.parentId, $event.comment)" />`;
  protected readonly basicTs = `import { TngComment, TngCommentThread } from 'tesserang';

@Component({ imports: [TngCommentThread], templateUrl: './thread.html' })
export class Thread {
  comments = signal<TngComment[]>([
    { id: 1, author: { id: 'u-asha', name: 'Asha Rao' }, text: 'Looks good.', createdAt: new Date(),
      replies: [{ id: 2, author: { id: 'me', name: 'Priya Nair' }, text: 'Thanks!', createdAt: new Date() }] },
  ]);
  save(c: TngComment) { /* POST, then replace the local id with the server id */ }
}`;
  protected readonly limitCode = `<tng-comment-thread [comments]="comments" [readonly]="true" [collapseAfter]="2" [maxDepth]="2" />`;
  protected readonly limitTs = `// collapseAfter: lists longer than this show "Show N more"
// maxDepth: the deepest level that still gets a Reply button
comments: TngComment[] = [ /* ... */ ];`;
}
