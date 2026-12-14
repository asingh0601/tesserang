import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { TngComment, TngCommentDraft, TngCommentThread } from './comment-thread';

@Component({
  imports: [TngCommentThread],
  template: `
    <tng-comment-thread
      [(comments)]="comments"
      [(draftData)]="data"
      currentUserId="u1"
      locale="en"
      [flat]="flat()"
      [timeFormatter]="fmt"
      [submitHandler]="handler"
      (commentAdded)="added.push($event)"
    >
      <ng-template #composerExtras let-value let-set="set">
        <label><input id="internal" type="checkbox" [checked]="value === true" (change)="set($any($event.target).checked)" /> Internal</label>
      </ng-template>
      <ng-template #author let-c><a class="who" href="#">{{ c.author.name }}!</a></ng-template>
    </tng-comment-thread>
  `,
})
class Host {
  comments = signal<TngComment[]>([
    {
      id: 1,
      author: { id: 'u2', name: 'Ben' },
      text: 'Root',
      createdAt: new Date(),
      flagged: true,
      replies: [{ id: 2, author: { id: 'u3', name: 'Cy' }, text: 'Reply', createdAt: new Date() }],
    },
  ]);
  data = signal<unknown>(undefined);
  flat = signal(false);
  added: TngComment[] = [];
  drafts: TngCommentDraft[] = [];
  fmt = () => 'TZ-TIP';
  handler = (d: TngCommentDraft) => {
    this.drafts.push(d);
  };
}

async function setup() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  return f;
}
const q = (f: { nativeElement: HTMLElement }, s: string) => f.nativeElement.querySelector(s) as HTMLElement | null;

describe('TngCommentThread composer extras, author slot, flag, flat and time formatter', () => {
  it('flagged comment gets the is-flagged class, others do not', async () => {
    const f = await setup();
    const all = Array.from((f.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.tng-comments__comment'));
    expect(all[0].classList.contains('is-flagged')).toBe(true);
    expect(all[1].classList.contains('is-flagged')).toBe(false);
  });

  it('the author slot replaces the name', async () => {
    const f = await setup();
    expect(q(f, '.who')?.textContent).toBe('Ben!');
    expect(q(f, '.tng-comments__name')).toBeNull();
  });

  it('timeFormatter builds the time tooltip', async () => {
    const f = await setup();
    expect(q(f, '.tng-comments__time')?.getAttribute('title')).toBe('TZ-TIP');
  });

  it('composer extras reach the draft: data goes to the handler and onto the comment, then clears', async () => {
    const f = await setup();
    const cb = q(f, '#internal') as HTMLInputElement;
    cb.checked = true;
    cb.dispatchEvent(new Event('change'));
    f.detectChanges();
    expect(f.componentInstance.data()).toBe(true);
    const ta = q(f, 'textarea.tng-comments__input') as HTMLTextAreaElement;
    ta.value = 'Note';
    ta.dispatchEvent(new Event('input'));
    f.detectChanges();
    (q(f, 'button[type=submit]') as HTMLButtonElement).click();
    await f.whenStable();
    f.detectChanges();
    expect(f.componentInstance.drafts[0].data).toBe(true);
    expect(f.componentInstance.added[0].data).toBe(true);
    expect(f.componentInstance.data()).toBeUndefined();
  });

  it('without a #composerExtras template nothing extra renders and data stays undefined', async () => {
    TestBed.resetTestingModule();
    @Component({ imports: [TngCommentThread], template: `<tng-comment-thread [comments]="[]" />` })
    class Plain {}
    TestBed.configureTestingModule({ imports: [Plain] });
    const f = TestBed.createComponent(Plain);
    f.detectChanges();
    expect(f.nativeElement.querySelector('.tng-comments__extras')).toBeNull();
  });

  it('flat shows replies in one list and offers no Reply button', async () => {
    const f = await setup();
    expect(f.nativeElement.querySelectorAll('.tng-comments__list.is-nested').length).toBe(1);
    expect(f.nativeElement.querySelectorAll('.tng-comments__link[data-focus^="reply-"]').length).toBeGreaterThan(0);
    f.componentInstance.flat.set(true);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(f.nativeElement.querySelectorAll('.tng-comments__list.is-nested').length).toBe(0);
    expect(f.nativeElement.querySelectorAll('.tng-comments__comment').length).toBe(2);
    expect(f.nativeElement.querySelectorAll('.tng-comments__link[data-focus^="reply-"]').length).toBe(0);
  });
});
