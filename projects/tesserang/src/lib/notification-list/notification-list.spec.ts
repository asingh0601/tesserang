import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngNotificationFilter, TngNotificationItem, TngNotificationList, tngToBellNotifications } from './notification-list';

const NOW = new Date(2026, 11, 13, 15, 0, 0).getTime();
const at = (daysAgo: number, hour = 9) => new Date(2026, 11, 13 - daysAgo, hour, 0, 0);

function seed(): TngNotificationItem[] {
  return [
    { id: 1, title: 'Invoice paid', text: 'Order 1042', time: at(0, 14), read: false, severity: 'success' },
    { id: 2, title: 'New login', time: at(0, 8), read: true, severity: 'warning' },
    { id: 3, title: 'Weekly report', time: at(1), read: false, link: '/reports' },
    { id: 4, title: 'Welcome', time: at(9), read: true },
  ];
}

@Component({
  imports: [TngNotificationList],
  template: `<tng-notification-list
    [(items)]="items"
    [(filter)]="filter"
    [now]="now"
    locale="en"
    [hasMore]="true"
    (itemClicked)="clicked.push($event.id)"
    (markedRead)="read.push($event)"
    (markAllRead)="markAll = markAll + 1"
    (dismissed)="dismissed.push($event.id)"
    (loadMore)="more = more + 1"
    (unreadCountChange)="counts.push($event)"
  />`,
})
class Host {
  initial = seed();
  items = signal<TngNotificationItem[]>(this.initial);
  filter = signal<TngNotificationFilter>('all');
  now = NOW;
  clicked: (string | number)[] = [];
  read: (string | number)[][] = [];
  dismissed: (string | number)[] = [];
  counts: number[] = [];
  markAll = 0;
  more = 0;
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

describe('notification list', () => {
  it('groups by day with the default labels and shows the unread badge', async () => {
    const f = await setup();
    expect(qa(f, '.tng-notifs__group-title').map((e) => e.textContent?.trim())).toEqual(['Today', 'Yesterday', 'Earlier']);
    expect(qa(f, '.tng-notifs__group')[0].querySelectorAll('li').length).toBe(2);
    expect(q(f, '.tng-notifs__badge').textContent?.trim()).toBe('2');
    expect(qa(f, '.tng-notifs__item.is-unread').length).toBe(2);
    expect(f.componentInstance.counts.at(-1)).toBe(2);
  });

  it('marks an item read on click and emits, without mutating the input', async () => {
    const f = await setup();
    (qa(f, '.tng-notifs__main')[0] as HTMLButtonElement).click();
    await flush(f);
    expect(f.componentInstance.clicked).toEqual([1]);
    expect(f.componentInstance.read).toEqual([[1]]);
    expect(f.componentInstance.items()[0].read).toBe(true);
    expect(f.componentInstance.initial[0].read).toBe(false);
    expect(q(f, '.tng-notifs__badge').textContent?.trim()).toBe('1');
    expect(f.componentInstance.counts.at(-1)).toBe(1);
  });

  it('renders a link item as an anchor', async () => {
    const f = await setup();
    const a = q(f, 'a.tng-notifs__main') as HTMLAnchorElement;
    expect(a.getAttribute('href')).toBe('/reports');
  });

  it('marks all as read', async () => {
    const f = await setup();
    const all = qa(f, '.tng-notifs__link')[0] as HTMLButtonElement;
    all.click();
    await flush(f);
    expect(f.componentInstance.markAll).toBe(1);
    expect(f.componentInstance.items().every((i) => i.read)).toBe(true);
    expect(q(f, '.tng-notifs__badge')).toBeNull();
    expect(all.disabled).toBe(true);
  });

  it('dismisses an item and filters to unread with an empty state', async () => {
    const f = await setup();
    (qa(f, '.tng-notifs__dismiss')[3] as HTMLButtonElement).click();
    await flush(f);
    expect(f.componentInstance.dismissed).toEqual([4]);
    expect(f.componentInstance.items().length).toBe(3);

    (qa(f, '.tng-segmented button')[1] as HTMLButtonElement).click();
    await flush(f);
    expect(f.componentInstance.filter()).toBe('unread');
    expect(qa(f, '.tng-notifs__item').length).toBe(2);

    (qa(f, '.tng-notifs__link')[0] as HTMLButtonElement).click();
    await flush(f);
    expect(qa(f, '.tng-notifs__item').length).toBe(2);
    (qa(f, '.tng-segmented button')[0] as HTMLButtonElement).click();
    (qa(f, '.tng-segmented button')[1] as HTMLButtonElement).click();
    await flush(f);
    expect(q(f, '.tng-notifs__empty').textContent).toContain('all caught up');
  });

  it('announces new items in the live region and emits loadMore', async () => {
    const f = await setup();
    expect(q(f, '[role="status"]').textContent?.trim()).toBe('');
    f.componentInstance.items.set([{ id: 9, title: 'Fresh', time: at(0, 15), read: false }, ...f.componentInstance.items()]);
    await flush(f);
    expect(q(f, '[role="status"]').textContent?.trim()).toBe('1 new notifications');
    (q(f, '.tng-notifs__more') as HTMLButtonElement).click();
    expect(f.componentInstance.more).toBe(1);
  });

  it('converts items to the header bell shape', () => {
    const bell = tngToBellNotifications(seed(), NOW, 'en');
    expect(bell[0]).toEqual({ id: 1, title: 'Invoice paid', text: 'Order 1042', time: '1 hour ago', read: false });
    expect(bell[2].link).toBe('/reports');
  });

  it('treats a null items input as empty and renders hostile text as text', async () => {
    const f = await setup();
    f.componentInstance.items.set(null as unknown as TngNotificationItem[]);
    await flush(f);
    expect(q(f, '.tng-notifs__empty')).toBeTruthy();
    f.componentInstance.items.set([
      { id: 'h', title: '<img src=x onerror=alert(1)>', text: '{{7*7}} __proto__', time: 'garbage', link: 'javascript:alert(1)', read: false, severity: '"><svg onload=1>' as never },
    ]);
    await flush(f);
    expect(f.nativeElement.querySelector('img, svg[onload]')).toBeNull();
    const a = f.nativeElement.querySelector('a.tng-notifs__main');
    expect(a?.getAttribute('href') ?? '').not.toMatch(/^javascript:/i);
    expect(f.nativeElement.textContent).toContain('{{7*7}}');
  });
});
