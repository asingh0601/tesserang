import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngComment, TngCommentDraft, TngCommentReply, TngCommentThread } from './comment-thread';

function seed(): TngComment[] {
  return [
    {
      id: 1,
      author: { id: 'u1', name: 'Asha Rao' },
      text: 'Looks good <b>bold</b> see https://example.com/doc.',
      createdAt: new Date(Date.now() - 5 * 60000),
      replies: [{ id: 2, author: { id: 'u2', name: 'Ben Ito' }, text: 'Thanks!', createdAt: new Date(Date.now() - 60000) }],
    },
    { id: 3, author: { id: 'u2', name: 'Ben Ito' }, text: 'Second', createdAt: new Date(Date.now() - 3 * 3600000) },
  ];
}

@Component({
  imports: [TngCommentThread],
  template: `<tng-comment-thread
    [(comments)]="comments"
    currentUserId="u1"
    currentUserName="Asha Rao"
    locale="en"
    [collapseAfter]="collapse()"
    [maxDepth]="depth()"
    (commentAdded)="added.push($event)"
    (commentEdited)="edited.push($event)"
    (commentDeleted)="deleted.push($event)"
    (replied)="replies.push($event)"
  />`,
})
class Host {
  initial = seed();
  comments = signal<TngComment[]>(this.initial);
  collapse = signal(5);
  depth = signal(4);
  added: TngComment[] = [];
  edited: TngComment[] = [];
  deleted: TngComment[] = [];
  replies: TngCommentReply[] = [];
}

async function setup() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  return f;
}
const flush = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
};
const q = (f: { nativeElement: HTMLElement }, sel: string) => f.nativeElement.querySelector(sel) as HTMLElement;
const qa = (f: { nativeElement: HTMLElement }, sel: string) => Array.from(f.nativeElement.querySelectorAll<HTMLElement>(sel));
const type = (el: HTMLElement, v: string) => {
  (el as HTMLTextAreaElement).value = v;
  el.dispatchEvent(new Event('input'));
};
const btn = (f: { nativeElement: HTMLElement }, text: string, within?: HTMLElement) =>
  Array.from((within ?? f.nativeElement).querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.trim() === text)!;

describe('comment thread', () => {
  it('renders nested comments as plain text with a title and a link built as a DOM node', async () => {
    const f = await setup();
    expect(qa(f, '.tng-comments__comment').length).toBe(3);
    const first = q(f, '.tng-comments__text');
    expect(first.querySelector('b')).toBeNull();
    expect(first.textContent).toContain('<b>bold</b>');
    const a = first.querySelector('a') as HTMLAnchorElement;
    expect(a.getAttribute('href')).toBe('https://example.com/doc');
    expect(a.rel).toContain('noopener');
    const time = q(f, 'time');
    expect(time.textContent?.trim()).toBe('5 minutes ago');
    expect(time.getAttribute('title')).toBeTruthy();
  });

  it('adds a comment immutably and emits commentAdded', async () => {
    const f = await setup();
    const before = f.componentInstance.initial;
    type(q(f, '.tng-comments__composer textarea'), '  Hello there  ');
    await flush(f);
    btn(f, 'Post').click();
    await flush(f);
    const now = f.componentInstance.comments();
    expect(now.length).toBe(3);
    expect(before.length).toBe(2);
    expect(now[2].text).toBe('Hello there');
    expect(now[2].author.id).toBe('u1');
    expect(f.componentInstance.added[0].text).toBe('Hello there');
  });

  it('replies to a comment and emits replied without mutating the input', async () => {
    const f = await setup();
    const original = f.componentInstance.initial[1];
    const replyBtn = qa(f, '.tng-comments__link').filter((b) => b.textContent?.trim() === 'Reply')[2];
    replyBtn.click();
    await flush(f);
    type(q(f, '.tng-comments__replybox textarea'), 'Agreed');
    await flush(f);
    btn(f, 'Post', q(f, '.tng-comments__replybox')).click();
    await flush(f);
    expect(f.componentInstance.replies[0].parentId).toBe(3);
    expect(f.componentInstance.comments()[1].replies?.[0].text).toBe('Agreed');
    expect(original.replies).toBeUndefined();
  });

  it('lets only the current user edit and delete their own comments', async () => {
    const f = await setup();
    const edits = qa(f, '.tng-comments__link').filter((b) => b.textContent?.trim() === 'Edit');
    expect(edits.length).toBe(1);
    edits[0].click();
    await flush(f);
    const field = q(f, 'form textarea[data-focus^="edit-field"]') as HTMLTextAreaElement;
    expect(field.value).toContain('Looks good');
    type(field, 'Changed');
    await flush(f);
    btn(f, 'Save').click();
    await flush(f);
    expect(f.componentInstance.comments()[0].text).toBe('Changed');
    expect(f.componentInstance.comments()[0].edited).toBe(true);
    expect(f.componentInstance.edited.length).toBe(1);
    expect(f.componentInstance.initial[0].text).toContain('Looks good');
    expect(q(f, '.tng-comments__edited')).toBeTruthy();

    qa(f, '.tng-comments__link').find((b) => b.textContent?.trim() === 'Delete')!.click();
    await flush(f);
    expect(f.componentInstance.deleted.length).toBe(0);
    btn(f, 'Delete', q(f, '.tng-comments__actions')).click();
    await flush(f);
    expect(f.componentInstance.deleted[0].id).toBe(1);
    expect(f.componentInstance.comments().map((c) => c.id)).toEqual([3]);
  });

  it('hides Reply at maxDepth and collapses long lists', async () => {
    const f = await setup();
    f.componentInstance.depth.set(1);
    await flush(f);
    expect(qa(f, '.tng-comments__link').filter((b) => b.textContent?.trim() === 'Reply').length).toBe(0);
    f.componentInstance.depth.set(4);
    f.componentInstance.collapse.set(1);
    await flush(f);
    expect(qa(f, '.tng-comments__item').filter((li) => li.parentElement?.classList.contains('is-nested') === false).length).toBe(1);
    const more = q(f, '.tng-comments__more');
    expect(more.textContent?.trim()).toBe('Show 1 more');
    more.click();
    await flush(f);
    expect(qa(f, '.tng-comments__comment').length).toBe(3);
  });
  it('survives malformed comments and never turns hostile text or javascript: URLs into markup', async () => {
    const f = await setup();
    f.componentInstance.comments.set([
      { id: 'x1', text: null, createdAt: 'not a date' } as unknown as TngComment,
      { id: 'x2', author: { name: '<img src=x onerror=alert(1)>' }, text: 'javascript:alert(1) http://a.b/"><svg onload=alert(1)> {{7*7}} __proto__', createdAt: NaN } as unknown as TngComment,
      { id: 'x3', author: { name: 'RTL' }, text: '\u0645\u0631\u062d\u0628\u0627 \ud83d\ude00 ' + 'x'.repeat(10000), createdAt: new Date() },
    ]);
    await flush(f);
    expect(qa(f, '.tng-comments__comment').length).toBe(3);
    expect(f.nativeElement.querySelector('img, svg')).toBeNull();
    expect(qa(f, 'a').every((a) => a.getAttribute('href')?.startsWith('http'))).toBe(true);
    expect(f.nativeElement.textContent).toContain('{{7*7}}');
  });

  it('treats a null comments input as empty', async () => {
    const f = await setup();
    f.componentInstance.comments.set(null as unknown as TngComment[]);
    await flush(f);
    expect(qa(f, '.tng-comments__comment').length).toBe(0);
    expect(q(f, '.tng-comments__empty')).toBeTruthy();
  });
});

@Component({
  imports: [TngCommentThread],
  template: `<tng-comment-thread [(comments)]="comments" [submitHandler]="handler()" (commentAdded)="added.push($event)" (submitFailed)="failed = failed + 1" />`,
})
class HandlerHost {
  comments = signal<TngComment[]>([{ id: 1, author: { name: 'Asha' }, text: 'Hi', createdAt: new Date(), badge: 'Internal' }]);
  added: TngComment[] = [];
  failed = 0;
  handler = signal<(d: TngCommentDraft) => Promise<unknown>>(() => Promise.resolve());
}

describe('comment thread: badge and submitHandler', () => {
  const make = async () => {
    TestBed.configureTestingModule({ imports: [HandlerHost] });
    const f = TestBed.createComponent(HandlerHost);
    f.detectChanges();
    await f.whenStable();
    return f;
  };

  it('shows the badge of a comment as a tag', async () => {
    const f = await make();
    expect(q(f, '.tng-comments__badge').textContent?.trim()).toBe('Internal');
  });

  it('adds the comment only after the handler resolves, with a busy state', async () => {
    const f = await make();
    let done!: (v?: unknown) => void;
    f.componentInstance.handler.set(() => new Promise((r) => (done = r)));
    await flush(f);
    type(q(f, 'textarea'), 'Server note');
    q(f, 'form').dispatchEvent(new Event('submit'));
    await flush(f);
    expect(f.componentInstance.comments().length).toBe(1);
    expect(q(f, 'textarea').hasAttribute('readonly')).toBe(true);
    expect(q(f, '.is-primary').getAttribute('aria-busy')).toBe('true');
    done();
    await flush(f);
    expect(f.componentInstance.comments().length).toBe(2);
    expect(f.componentInstance.added[0].text).toBe('Server note');
    expect(q(f, '.is-primary').hasAttribute('aria-busy')).toBe(false);
  });

  it('uses the comment the handler returns, adds nothing on false, keeps the text on rejection', async () => {
    const f = await make();
    f.componentInstance.handler.set(() => Promise.resolve({ id: 'srv-9', author: { name: 'Asha' }, text: 'Saved', createdAt: new Date() }));
    await flush(f);
    type(q(f, 'textarea'), 'x');
    q(f, 'form').dispatchEvent(new Event('submit'));
    await flush(f);
    expect(f.componentInstance.comments().at(-1)!.id).toBe('srv-9');

    f.componentInstance.handler.set(() => Promise.resolve(false));
    await flush(f);
    type(q(f, 'textarea'), 'y');
    q(f, 'form').dispatchEvent(new Event('submit'));
    await flush(f);
    expect(f.componentInstance.comments().length).toBe(2);

    f.componentInstance.handler.set(() => Promise.reject(new Error('down')));
    await flush(f);
    type(q(f, 'textarea'), 'z');
    q(f, 'form').dispatchEvent(new Event('submit'));
    await flush(f);
    expect(f.componentInstance.comments().length).toBe(2);
    expect(f.componentInstance.failed).toBe(1);
    expect((q(f, 'textarea') as HTMLTextAreaElement).value).toBe('z');
    expect(q(f, '.tng-comments__error')).toBeTruthy();
  });
});
