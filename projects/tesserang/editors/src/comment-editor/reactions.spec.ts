import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngReaction, TngReactions, tngReactApply } from './comment-editor';

describe('tngReactApply', () => {
  const base: TngReaction[] = [
    { emoji: '👍', count: 2, reacted: false, users: ['Ann', 'Bo'] },
    { emoji: '🎉', count: 1, reacted: true, users: ['Me'] },
  ];

  it('adds to an existing emoji and a new one without changing the input', () => {
    const a = tngReactApply(base, '👍', true, 'Me');
    expect(a[0]).toEqual({ emoji: '👍', count: 3, reacted: true, users: ['Ann', 'Bo', 'Me'] });
    const b = tngReactApply(base, '🔥', true, 'Me');
    expect(b.length).toBe(3);
    expect(b[2]).toEqual({ emoji: '🔥', count: 1, reacted: true, users: ['Me'] });
    expect(base[0].count).toBe(2);
  });

  it('removes and drops an emoji nobody else used', () => {
    expect(tngReactApply(base, '🎉', false, 'Me').map((r) => r.emoji)).toEqual(['👍']);
    const withOthers = tngReactApply(tngReactApply(base, '👍', true, 'Me'), '👍', false, 'Me');
    expect(withOthers[0]).toEqual({ emoji: '👍', count: 2, reacted: false, users: ['Ann', 'Bo'] });
  });

  it('does nothing when adding twice or removing what is not there', () => {
    expect(tngReactApply(base, '🎉', true, 'Me')).toEqual(base);
    expect(tngReactApply(base, '👍', false, 'Me')).toEqual(base);
    expect(tngReactApply(base, '🔥', false, 'Me')).toEqual(base);
  });

  it('keeps counts valid for broken input', () => {
    expect(tngReactApply([{ emoji: 'x', count: -5, reacted: true }], 'x', false)).toEqual([]);
    expect(tngReactApply([{ emoji: 'x', count: Number.NaN }], 'x', true)[0].count).toBe(1);
  });
});

@Component({
  imports: [TngReactions],
  template: `<tng-reactions [(reactions)]="list" currentUserName="Me" [maxDistinct]="max()" [readonly]="ro()" [reactHandler]="handler()" (reacted)="log.push($event.emoji + ':' + $event.added)" (failed)="fails = fails + 1" />`,
})
class Host {
  list = signal<TngReaction[]>([
    { emoji: '👍', count: 2, users: ['Ann', 'Bo'] },
    { emoji: '🎉', count: 1, reacted: true, users: ['Me'] },
  ]);
  max = signal(12);
  ro = signal(false);
  handler = signal<((e: string, add: boolean) => unknown) | null>(null);
  log: string[] = [];
  fails = 0;
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  const flush = async () => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  return { f, el, host: f.componentInstance, flush };
}

describe('TngReactions', () => {
  it('shows chips with counts, pressed state and an accessible name', () => {
    const { el } = setup();
    const chips = el.querySelectorAll<HTMLButtonElement>('.tng-rx__chip');
    expect(chips.length).toBe(2);
    expect(chips[0].getAttribute('aria-pressed')).toBe('false');
    expect(chips[1].getAttribute('aria-pressed')).toBe('true');
    expect(chips[1].getAttribute('aria-label')).toBe('🎉, 1, including you');
    expect(chips[0].getAttribute('title')).toBe('Ann, Bo');
  });

  it('toggles your reaction and announces it', async () => {
    const { el, host, flush } = setup();
    el.querySelectorAll<HTMLButtonElement>('.tng-rx__chip')[0].click();
    await flush();
    expect(host.list()[0]).toMatchObject({ count: 3, reacted: true });
    expect(host.log).toEqual(['👍:true']);
    expect(el.querySelector('.tng-rx__sr')!.textContent).toBe('You reacted with 👍');
    el.querySelectorAll<HTMLButtonElement>('.tng-rx__chip')[0].click();
    await flush();
    expect(host.list()[0]).toMatchObject({ count: 2, reacted: false });
    expect(el.querySelector('.tng-rx__sr')!.textContent).toBe('You removed your 👍 reaction');
  });

  it('removes a chip when the last reaction is taken back', async () => {
    const { el, host, flush } = setup();
    el.querySelectorAll<HTMLButtonElement>('.tng-rx__chip')[1].click();
    await flush();
    expect(host.list().map((r) => r.emoji)).toEqual(['👍']);
  });

  it('rolls back when the handler rejects or throws', async () => {
    const { el, host, flush } = setup();
    const before = JSON.stringify(host.list());
    host.handler.set(() => Promise.reject(new Error('offline')));
    await flush();
    el.querySelectorAll<HTMLButtonElement>('.tng-rx__chip')[0].click();
    await flush();
    expect(JSON.stringify(host.list())).toBe(before);
    expect(host.fails).toBe(1);
    expect(host.log).toEqual([]);
    expect(el.querySelector('.tng-rx__sr')!.textContent).toContain('restored');
    host.handler.set(() => {
      throw new Error('sync');
    });
    await flush();
    el.querySelectorAll<HTMLButtonElement>('.tng-rx__chip')[1].click();
    await flush();
    expect(JSON.stringify(host.list())).toBe(before);
    expect(host.fails).toBe(2);
  });

  it('applies the change at once and ignores a second click while saving', async () => {
    const { el, host, flush } = setup();
    let release!: () => void;
    const calls: string[] = [];
    host.handler.set((e, add) => {
      calls.push(e + add);
      return new Promise<void>((r) => (release = r));
    });
    await flush();
    const chip = () => el.querySelectorAll<HTMLButtonElement>('.tng-rx__chip')[0];
    chip().click();
    chip().click();
    await flush();
    expect(host.list()[0].count).toBe(3);
    expect(calls.length).toBe(1);
    expect(chip().getAttribute('aria-busy')).toBe('true');
    release();
    await flush();
    expect(chip().getAttribute('aria-busy')).toBeNull();
    expect(host.log).toEqual(['👍:true']);
  });

  it('limits the number of distinct reactions through the picker', async () => {
    const { el, host, flush } = setup();
    host.max.set(2);
    await flush();
    (el.querySelector('.tng-rx__add') as HTMLButtonElement).click();
    await flush();
    const picks = document.querySelectorAll<HTMLButtonElement>('.tng-rx__pick');
    expect(picks.length).toBe(24);
    picks[5].click();
    await flush();
    expect(host.list().length).toBe(2);
    expect(el.querySelector('.tng-rx__sr')!.textContent).toContain('most different reactions');
  });

  it('adds a new reaction from the picker with keyboard-friendly buttons', async () => {
    const { el, host, flush } = setup();
    (el.querySelector('.tng-rx__add') as HTMLButtonElement).click();
    await flush();
    const picks = document.querySelectorAll<HTMLButtonElement>('.tng-rx__pick');
    expect(picks[6].getAttribute('tabindex')).toBe('0');
    expect(picks[1].getAttribute('tabindex')).toBe('-1');
    expect(picks[6].getAttribute('aria-pressed')).toBe('true');
    const emoji = picks[7].textContent!.trim();
    picks[7].click();
    await flush();
    expect(host.list().some((r) => r.emoji === emoji && r.reacted && r.count === 1)).toBe(true);
  });

  it('moves through the picker grid with arrow keys', async () => {
    const { el, flush } = setup();
    (el.querySelector('.tng-rx__add') as HTMLButtonElement).click();
    await flush();
    const grid = document.querySelector('.tng-rx__grid') as HTMLElement;
    const key = (k: string, ctrl = false) => {
      (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: k, ctrlKey: ctrl, bubbles: true, cancelable: true }));
      return flush();
    };
    const picks = grid.querySelectorAll<HTMLButtonElement>('.tng-rx__pick');
    picks[0].focus();
    await key('ArrowRight');
    expect(document.activeElement).toBe(picks[1]);
    await key('ArrowDown');
    expect(document.activeElement).toBe(picks[7]);
    await key('End');
    expect(document.activeElement).toBe(picks[11]);
    await key('Home');
    expect(document.activeElement).toBe(picks[6]);
    await key('End', true);
    expect(document.activeElement).toBe(picks[23]);
    await key('ArrowDown');
    expect(document.activeElement).toBe(picks[23]);
    await key('Home', true);
    await key('ArrowLeft');
    expect(document.activeElement).toBe(picks[0]);
  });

  it('is read only: chips do nothing and there is no picker', async () => {
    const { el, host, flush } = setup();
    host.ro.set(true);
    await flush();
    expect(el.querySelector('.tng-rx__add')).toBeNull();
    el.querySelectorAll<HTMLButtonElement>('.tng-rx__chip')[0].click();
    await flush();
    expect(host.list()[0].count).toBe(2);
  });

  it('lists who reacted with a cap', async () => {
    const { el, host, flush } = setup();
    host.list.set([{ emoji: '👍', count: 12, users: Array.from({ length: 12 }, (_, i) => 'User ' + i) }]);
    await flush();
    (el.querySelector('.tng-rx__who') as HTMLButtonElement).click();
    await flush();
    const names = [...document.querySelectorAll('.tng-rx__names li')].map((l) => l.textContent!.trim());
    expect(names.length).toBe(9);
    expect(names[8]).toBe('and 4 more');
  });
});
