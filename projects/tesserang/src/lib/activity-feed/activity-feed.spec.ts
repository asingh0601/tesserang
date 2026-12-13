import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngActivity, TngActivityFeed } from './activity-feed';

const NOW = new Date(2026, 11, 13, 15, 0, 0).getTime();
const at = (daysAgo: number, hour = 9) => new Date(2026, 11, 13 - daysAgo, hour, 0, 0);

const ITEMS: TngActivity[] = [
  { id: 1, actor: 'Asha Rao', action: 'merged', target: 'PR #212', time: at(0, 14), tone: 'success', detail: 'Squashed 4 commits <script>x</script>' },
  { id: 2, actor: 'Ben Ito', action: 'closed', target: 'Issue #98', time: at(0, 10) },
  { id: 3, actor: 'Cy Lund', action: 'deployed to production', time: at(1, 18), tone: 'primary' },
  { id: 4, actor: 'Dee Park', action: 'opened', target: 'PR #213', time: at(6, 9) },
];

@Component({
  imports: [TngActivityFeed],
  template: `<tng-activity-feed [items]="items" [limit]="limit()" [(expanded)]="expanded" [now]="now" locale="en" />`,
})
class Host {
  items = ITEMS;
  limit = signal(3);
  expanded = signal(false);
  now = NOW;
}

async function setup() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}
const flush = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
};
const qa = (f: { nativeElement: HTMLElement }, sel: string) => Array.from(f.nativeElement.querySelectorAll<HTMLElement>(sel));
const q = (f: { nativeElement: HTMLElement }, sel: string) => f.nativeElement.querySelector(sel) as HTMLElement;

describe('activity feed', () => {
  it('groups by day and limits the list with a Show more button', async () => {
    const f = await setup();
    expect(qa(f, '.tng-feed__day').map((e) => e.textContent?.trim())).toEqual(['Today', 'Yesterday']);
    expect(qa(f, '.tng-feed__item').length).toBe(3);
    const more = q(f, '.tng-feed__more');
    expect(more.textContent?.trim()).toBe('Show 1 more');
    more.click();
    await flush(f);
    expect(f.componentInstance.expanded()).toBe(true);
    expect(qa(f, '.tng-feed__item').length).toBe(4);
    expect(qa(f, '.tng-feed__day')[2].textContent?.trim()).toBe('Dec 7, 2026');
    expect(q(f, '.tng-feed__more').textContent?.trim()).toBe('Show less');
  });

  it('writes the sentence and relative time', async () => {
    const f = await setup();
    const line = q(f, '.tng-feed__line');
    expect(line.textContent?.replace(/\s+/g, ' ')).toContain('Asha Rao merged PR #212');
    expect(q(f, '.tng-feed__time').textContent?.trim()).toBe('1 hour ago');
    expect(q(f, '.tng-feed__marker').classList.contains('is-success')).toBe(true);
  });

  it('shows the detail as plain text on demand', async () => {
    const f = await setup();
    expect(q(f, '.tng-feed__detail')).toBeNull();
    const t = q(f, '.tng-feed__toggle') as HTMLButtonElement;
    expect(t.getAttribute('aria-expanded')).toBe('false');
    t.click();
    await flush(f);
    expect(t.getAttribute('aria-expanded')).toBe('true');
    expect(q(f, '.tng-feed__detail').textContent).toContain('<script>x</script>');
    expect(q(f, '.tng-feed__detail script')).toBeNull();
    expect(t.getAttribute('aria-controls')).toBe(q(f, '.tng-feed__detail').id);
  });

  it('shows everything with limit 0', async () => {
    const f = await setup();
    f.componentInstance.limit.set(0);
    await flush(f);
    expect(qa(f, '.tng-feed__item').length).toBe(4);
    expect(q(f, '.tng-feed__more')).toBeNull();
  });
});
