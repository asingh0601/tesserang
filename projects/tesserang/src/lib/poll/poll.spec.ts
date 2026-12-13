import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngPoll, TngPollOption, tngPollApplyVote, tngPollFormatRemaining, tngPollPercents, tngPollRemaining } from './poll';

describe('poll percentages', () => {
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

  it('adds up to 100 with the largest remainder', () => {
    expect(tngPollPercents([1, 1, 1])).toEqual([34, 33, 33]);
    expect(tngPollPercents([2, 1])).toEqual([67, 33]);
    expect(tngPollPercents([5, 3, 2])).toEqual([50, 30, 20]);
    expect(sum(tngPollPercents([7, 11, 13, 17, 19]))).toBe(100);
  });

  it('gives ties to the earlier option and keeps order', () => {
    expect(tngPollPercents([1, 1, 1, 1, 1, 1, 1])).toEqual([15, 15, 14, 14, 14, 14, 14]);
    expect(sum(tngPollPercents([1, 1, 1, 1, 1, 1, 1]))).toBe(100);
  });

  it('handles zero votes, empty, negative, NaN and fractions', () => {
    expect(tngPollPercents([0, 0, 0])).toEqual([0, 0, 0]);
    expect(tngPollPercents([])).toEqual([]);
    expect(tngPollPercents([-4, Number.NaN, 3])).toEqual([0, 0, 100]);
    expect(tngPollPercents([2.9, 2.1])).toEqual([50, 50]);
  });

  it('is exact for one option and for huge counts', () => {
    expect(tngPollPercents([9])).toEqual([100]);
    expect(sum(tngPollPercents([1e12, 3e12, 1e12 + 1]))).toBe(100);
  });

  it('sums to 100 for random counts', () => {
    for (let n = 2; n <= 20; n++) {
      const counts = Array.from({ length: n }, (_, i) => ((i * 7919 + n * 104729) % 97) + (i % 3));
      if (sum(counts) > 0) expect(sum(tngPollPercents(counts))).toBe(100);
    }
  });
});

describe('poll time and vote helpers', () => {
  it('splits the remaining time and formats it', () => {
    const now = 1_000_000;
    expect(tngPollFormatRemaining(tngPollRemaining(now + 2 * 86400000 + 3 * 3600000, now)!)).toBe('2d 3h');
    expect(tngPollFormatRemaining(tngPollRemaining(now + 4 * 3600000 + 5 * 60000, now)!)).toBe('4h 05m');
    expect(tngPollFormatRemaining(tngPollRemaining(now + 200000, now)!)).toBe('3m 20s');
    expect(tngPollFormatRemaining(tngPollRemaining(now + 12000, now)!)).toBe('12s');
  });

  it('marks a passed time as done and an unreadable time as null', () => {
    expect(tngPollRemaining(10, 20)).toMatchObject({ done: true, ms: 0 });
    expect(tngPollRemaining(Number.NaN, 20)).toBeNull();
  });

  it('moves a vote between options without going below zero', () => {
    const o: TngPollOption[] = [
      { id: 'a', label: 'A', votes: 0 },
      { id: 'b', label: 'B', votes: 2, voters: ['Ann'] },
    ];
    const out = tngPollApplyVote(o, ['a'], ['b'], 'Ann');
    expect(out[0].votes).toBe(0);
    expect(out[1].votes).toBe(3);
    expect(out[1].voters).toEqual(['Ann']);
    expect(o[1].votes).toBe(2);
    expect(tngPollApplyVote(o, [], ['zzz'])).toEqual(o);
  });
});

@Component({
  imports: [TngPoll],
  template: `<tng-poll
    question="Lunch <b>spot</b>?"
    [(options)]="options"
    [(myVote)]="mine"
    [multiple]="multiple()"
    [maxChoices]="max()"
    [allowChange]="change()"
    [showResultsBeforeVote]="peek()"
    [closesAt]="closes()"
    [anonymous]="anon()"
    currentUserName="Me"
    [voteHandler]="handler()"
    (voted)="votes.push($event.choices)"
    (voteFailed)="fails = fails + 1"
  />`,
})
class Host {
  options = signal<TngPollOption[]>([
    { id: 'a', label: 'Thai <img src=x onerror=alert(1)>', votes: 3, voters: ['Ann', 'Bo'] },
    { id: 'b', label: 'Pizza', votes: 1 },
    { id: 'c', label: 'Salad', votes: 0 },
  ]);
  mine = signal<string[]>([]);
  multiple = signal(false);
  max = signal(0);
  change = signal(false);
  peek = signal(false);
  closes = signal<Date | null>(null);
  anon = signal(true);
  handler = signal<((c: string[]) => unknown) | null>(null);
  votes: string[][] = [];
  fails = 0;
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  const click = async (sel: string, i = 0) => {
    (el.querySelectorAll<HTMLElement>(sel)[i] as HTMLElement).click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  return { f, el, host: f.componentInstance, click };
}

describe('TngPoll', () => {
  it('renders radios and hides results before voting', () => {
    const { el } = setup();
    expect(el.querySelectorAll('input[type=radio]').length).toBe(3);
    expect(el.querySelector('.tng-poll__results')).toBeNull();
    expect((el.querySelector('.tng-poll__btn.is-primary') as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows labels as text, never as HTML', () => {
    const { el } = setup();
    expect(el.querySelector('.tng-poll__label img')).toBeNull();
    expect(el.textContent).toContain('<img src=x onerror=alert(1)>');
    expect(el.querySelector('.tng-poll__question b')).toBeNull();
  });

  it('votes, shows results with percentages and marks your vote', async () => {
    const { el, host, click, f } = setup();
    await click('input[type=radio]', 1);
    await click('.tng-poll__btn.is-primary');
    expect(host.mine()).toEqual(['b']);
    expect(host.options()[1].votes).toBe(2);
    expect(host.votes).toEqual([['b']]);
    const pct = [...el.querySelectorAll('.tng-poll__pct')].map((x) => x.textContent!.trim());
    expect(pct).toEqual(['60%', '40%', '0%']);
    expect(pct.map((p) => parseInt(p)).reduce((a, b) => a + b, 0)).toBe(100);
    expect(el.querySelectorAll('.tng-poll__you').length).toBe(1);
    expect(el.querySelector('.tng-poll__total')!.textContent).toContain('5 votes in total');
    expect(el.querySelector('input')).toBeNull();
    f.destroy();
  });

  it('limits multiple choice to maxChoices', async () => {
    const { el, host, click, f } = setup();
    host.multiple.set(true);
    host.max.set(2);
    f.detectChanges();
    await click('input[type=checkbox]', 0);
    await click('input[type=checkbox]', 1);
    const boxes = el.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
    expect(boxes[2].disabled).toBe(true);
    await click('.tng-poll__btn.is-primary');
    expect(host.mine()).toEqual(['a', 'b']);
  });

  it('rolls the vote back when the handler throws', async () => {
    const { el, host, click, f } = setup();
    host.handler.set(() => Promise.reject(new Error('offline')));
    f.detectChanges();
    await click('input[type=radio]', 2);
    await click('.tng-poll__btn.is-primary');
    expect(host.mine()).toEqual([]);
    expect(host.options()[2].votes).toBe(0);
    expect(host.fails).toBe(1);
    expect(host.votes).toEqual([]);
    expect(el.querySelector('.tng-poll__error')).not.toBeNull();
    expect(el.querySelector('input[type=radio]')).not.toBeNull();
  });

  it('rolls back when the handler throws synchronously', async () => {
    const { host, click, f } = setup();
    host.handler.set(() => {
      throw new Error('sync');
    });
    f.detectChanges();
    await click('input[type=radio]', 0);
    await click('.tng-poll__btn.is-primary');
    expect(host.mine()).toEqual([]);
    expect(host.fails).toBe(1);
  });

  it('changes a vote when allowed', async () => {
    const { el, host, click, f } = setup();
    host.change.set(true);
    host.mine.set(['a']);
    f.detectChanges();
    expect(el.textContent).toContain('Change vote');
    await click('.tng-poll__actions .tng-poll__btn');
    expect((el.querySelector('input[type=radio]:checked') as HTMLInputElement).value).toBe('a');
    await click('input[type=radio]', 1);
    await click('.tng-poll__btn.is-primary');
    expect(host.mine()).toEqual(['b']);
    expect(host.options()[0].votes).toBe(2);
    expect(host.options()[1].votes).toBe(2);
  });

  it('shows results first when asked, with the form beside them', () => {
    const { el, host, f } = setup();
    host.peek.set(true);
    f.detectChanges();
    expect(el.querySelector('.tng-poll__results')).not.toBeNull();
    expect(el.querySelector('input[type=radio]')).not.toBeNull();
  });

  it('closes in the past: results only, no form, no change button', () => {
    const { el, host, f } = setup();
    host.closes.set(new Date(Date.now() - 1000));
    host.change.set(true);
    host.mine.set(['a']);
    f.detectChanges();
    expect(el.querySelector('input')).toBeNull();
    expect(el.textContent).toContain('Poll closed');
    expect(el.textContent).not.toContain('Change vote');
  });

  it('shows a countdown for a future closing time', () => {
    const { el, host, f } = setup();
    host.closes.set(new Date(Date.now() + 90 * 60000));
    f.detectChanges();
    expect(el.querySelector('[role=timer]')!.textContent).toMatch(/Closes in 1h \d\dm/);
  });

  it('lists voter names for a named poll and nothing for an anonymous one', () => {
    const { el, host, f } = setup();
    host.peek.set(true);
    f.detectChanges();
    expect(el.querySelector('.tng-poll__voters')).toBeNull();
    host.anon.set(false);
    f.detectChanges();
    expect(el.querySelector('.tng-poll__voters')!.textContent).toContain('Ann, Bo');
  });

  it('survives zero votes, no options and many options', () => {
    const { el, host, f } = setup();
    host.peek.set(true);
    host.options.set(Array.from({ length: 20 }, (_, i) => ({ id: 'o' + i, label: 'Option ' + i, votes: 0 })));
    f.detectChanges();
    expect(el.querySelectorAll('.tng-poll__row').length).toBe(20);
    expect([...el.querySelectorAll('.tng-poll__pct')].every((p) => p.textContent!.trim() === '0%')).toBe(true);
    host.options.set([]);
    f.detectChanges();
    expect(el.textContent).toContain('no options');
  });
});
