import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngWhatsNew, TngWhatsNewEntry } from './whats-new';

const ENTRIES: TngWhatsNewEntry[] = [
  { id: 'e3', version: '2.4.0', date: '2026-12-01', title: 'Dark mode everywhere', description: 'All screens now follow your system.', tag: 'new', link: '/changelog#240' },
  { id: 'e2', version: '2.3.1', date: '2026-11-12', title: 'Faster exports', description: 'CSV exports are twice as fast.', tag: 'improved' },
  { id: 'e1', date: '2026-10-30', title: 'Fixed duplicate invoices', description: 'Resolved a rare double charge.', tag: 'fixed', link: 'javascript:alert(1)' },
];

@Component({
  imports: [TngWhatsNew],
  template: `<tng-whats-new [entries]="entries" storageKey="spec-wn" [onlyUnseen]="onlyUnseen" [showTrigger]="trigger" [(open)]="open" (seen)="ids = $event" />`,
})
class Host {
  entries = ENTRIES;
  onlyUnseen = false;
  trigger = true;
  open = false;
  ids: string[] = [];
}

async function render(setup?: (h: Host) => void) {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  setup?.(f.componentInstance);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}
async function settle(f: { detectChanges(): void; whenStable(): Promise<unknown> }) {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
}
const badge = (f: { nativeElement: unknown }) => (f.nativeElement as HTMLElement).querySelector('.tng-whatsnew__badge')?.textContent?.trim() ?? null;

describe('TngWhatsNew', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => document.body.querySelectorAll('.tng-popover, .tng-dialog__mask').forEach((n) => n.closest('.tng-overlay-host, .tng-dialog__mask')?.remove() ?? n.remove()));

  it('shows the unseen count on the trigger and names it for screen readers', async () => {
    const f = await render();
    expect(badge(f)).toBe('3');
    expect((f.nativeElement as HTMLElement).querySelector('button')!.getAttribute('aria-label')).toBe("What's new, 3 unread");
  });

  it('counts only entries that were not seen', async () => {
    localStorage.setItem('spec-wn', JSON.stringify({ seen: ['e1', 'e2'] }));
    const f = await render();
    expect(badge(f)).toBe('1');
  });

  it('opens a popover with the entries, escapes link protocols and marks them seen on close', async () => {
    const f = await render();
    ((f.nativeElement as HTMLElement).querySelector('.tng-whatsnew__trigger') as HTMLElement).click();
    await settle(f);
    expect(f.componentInstance.open).toBe(true);
    const items = document.body.querySelectorAll('.tng-whatsnew__item');
    expect(items.length).toBe(3);
    const links = Array.from(document.body.querySelectorAll<HTMLAnchorElement>('.tng-whatsnew__link')).map((a) => a.getAttribute('href'));
    expect(links).toEqual(['/changelog#240']);
    expect(document.body.querySelector('time')!.getAttribute('datetime')).toBe('2026-12-01');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await settle(f);
    expect(f.componentInstance.open).toBe(false);
    expect(badge(f)).toBeNull();
    expect(f.componentInstance.ids.sort()).toEqual(['e1', 'e2', 'e3']);
    expect(JSON.parse(localStorage.getItem('spec-wn')!).seen.length).toBe(3);
  });

  it('Mark all as read clears the badge and emits the new ids', async () => {
    const f = await render((h) => (h.open = true));
    await settle(f);
    const mark = document.body.querySelector('.tng-whatsnew__mark') as HTMLButtonElement;
    expect(mark.disabled).toBe(false);
    mark.click();
    await settle(f);
    expect(badge(f)).toBeNull();
    expect(f.componentInstance.ids.length).toBe(3);
    expect((document.body.querySelector('.tng-whatsnew__mark') as HTMLButtonElement).disabled).toBe(true);
  });

  it('onlyUnseen lists nothing but unseen entries and shows an empty state', async () => {
    localStorage.setItem('spec-wn', JSON.stringify({ seen: ['e1', 'e2'] }));
    const f = await render((h) => {
      h.onlyUnseen = true;
      h.open = true;
    });
    await settle(f);
    expect(document.body.querySelectorAll('.tng-whatsnew__item').length).toBe(1);
    expect(document.body.querySelector('.tng-whatsnew__item-title')!.textContent).toContain('Dark mode');
    TestBed.resetTestingModule();
    localStorage.setItem('spec-wn', JSON.stringify({ seen: ['e1', 'e2', 'e3'] }));
    document.body.querySelectorAll('.tng-popover').forEach((n) => n.remove());
    const g = await render((h) => {
      h.onlyUnseen = true;
      h.open = true;
    });
    await settle(g);
    expect(document.body.querySelector('.tng-whatsnew__empty')).not.toBeNull();
  });

  it('without a trigger it opens in a dialog', async () => {
    const f = await render((h) => {
      h.trigger = false;
      h.open = true;
    });
    await settle(f);
    expect((f.nativeElement as HTMLElement).querySelector('.tng-whatsnew__trigger')).toBeNull();
    expect(document.body.querySelector('[role=dialog][aria-modal=true] .tng-whatsnew__item')).not.toBeNull();
  });
});
