import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TngScheduler } from './scheduler';
import { TngSchedulerEvent, TngSchedulerEventPick, TngSchedulerView } from './scheduler-utils';

@Component({
  imports: [TngScheduler],
  template: `
    <tng-scheduler
      [events]="events"
      [date]="date"
      [view]="view()"
      [editable]="editable()"
      [nowIndicator]="false"
      [resources]="resources()"
      [scrollToHour]="scrollTo()"
      [dragPointer]="pointer()"
      (eventClick)="clicked.push($event.id)"
      (eventPick)="picks.push($event)"
      (eventChange)="changes.push($event.event.id)"
    >
      @if (custom()) {
        <ng-template #event let-e let-v="view" let-compact="compact"><i class="mine" [attr.data-v]="v" [attr.data-c]="compact">{{ e.title }}!</i></ng-template>
      }
    </tng-scheduler>
  `,
})
class Host {
  date = new Date(2026, 11, 16);
  view = signal<TngSchedulerView>('month');
  editable = signal(true);
  resources = signal<readonly string[] | null>(null);
  scrollTo = signal<number | null>(null);
  pointer = signal<'mouse' | 'any'>('any');
  custom = signal(false);
  clicked: (string | number)[] = [];
  picks: TngSchedulerEventPick[] = [];
  changes: (string | number)[] = [];
  events: TngSchedulerEvent[] = [
    { id: 'a', title: 'Hearing', start: new Date(2026, 11, 16, 9), end: new Date(2026, 11, 16, 10), className: 'needs-ack extra', muted: false, icon: 'check', resource: 'court' },
    { id: 'b', title: 'Done call', start: new Date(2026, 11, 16, 11), end: new Date(2026, 11, 16, 12), muted: true, editable: false, resource: 'office' },
    { id: 'c', title: 'No resource', start: new Date(2026, 11, 17, 9), end: new Date(2026, 11, 17, 10) },
  ];
}

describe('TngScheduler event state, template, pick, resources, scroll, drag pointer', () => {
  afterEach(() => vi.restoreAllMocks());

  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    const flush = async () => {
      f.detectChanges();
      await f.whenStable();
      f.detectChanges();
    };
    return { f, root, flush, evs: () => Array.from(root.querySelectorAll<HTMLElement>('.tng-sch__ev')) };
  }

  it('className, muted and icon reach the chip', async () => {
    const { evs } = await render();
    const a = evs().find((e) => e.dataset['id'] === 'a')!;
    expect(a.classList.contains('needs-ack')).toBe(true);
    expect(a.classList.contains('extra')).toBe(true);
    expect(a.classList.contains('is-muted')).toBe(false);
    expect(a.querySelector('tng-icon.tng-sch__evi')).not.toBeNull();
    const b = evs().find((e) => e.dataset['id'] === 'b')!;
    expect(b.classList.contains('is-muted')).toBe(true);
  });

  it('an #event template replaces the chip content in every view and gets view and compact', async () => {
    const { f, root, flush } = await render();
    f.componentInstance.custom.set(true);
    await flush();
    const mine = root.querySelector<HTMLElement>('.mine')!;
    expect(mine.textContent).toBe('Hearing!');
    expect(mine.dataset['v']).toBe('month');
    expect(mine.dataset['c']).toBe('true');
    expect(root.querySelector('.tng-sch__evn')).toBeNull();
    f.componentInstance.view.set('agenda');
    await flush();
    expect(root.querySelector<HTMLElement>('.mine')!.dataset['c']).toBe('false');
    f.componentInstance.view.set('week');
    await flush();
    expect(root.querySelectorAll('.tng-sch__ev--blk .mine').length).toBe(3);
  });

  it('a click emits eventClick and eventPick with the chip rectangle', async () => {
    const { f, evs } = await render();
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ x: 5, y: 6, top: 6, left: 5, width: 40, height: 18, right: 45, bottom: 24, toJSON: () => ({}) } as DOMRect);
    evs().find((e) => e.dataset['id'] === 'a')!.click();
    expect(f.componentInstance.clicked).toEqual(['a']);
    expect(f.componentInstance.picks.length).toBe(1);
    expect(f.componentInstance.picks[0].event.id).toBe('a');
    expect(f.componentInstance.picks[0].anchor.width).toBe(40);
  });

  it('resources filters the events and hides those without a resource', async () => {
    const { f, flush, evs } = await render();
    expect(evs().length).toBe(3);
    f.componentInstance.resources.set(['court']);
    await flush();
    expect(evs().map((e) => e.dataset['id'])).toEqual(['a']);
    f.componentInstance.resources.set([]);
    await flush();
    expect(evs().length).toBe(0);
    f.componentInstance.resources.set(null);
    await flush();
    expect(evs().length).toBe(3);
  });

  it('a per-event editable false pins it: no grab cursor class and no grip', async () => {
    const { f, flush, evs, root } = await render();
    expect(evs().find((e) => e.dataset['id'] === 'a')!.classList.contains('is-edit')).toBe(true);
    expect(evs().find((e) => e.dataset['id'] === 'b')!.classList.contains('is-edit')).toBe(false);
    f.componentInstance.view.set('day');
    await flush();
    const blocks = Array.from(root.querySelectorAll<HTMLElement>('.tng-sch__ev--blk'));
    expect(blocks.find((e) => e.dataset['id'] === 'a')!.querySelector('[data-resize]')).not.toBeNull();
    expect(blocks.find((e) => e.dataset['id'] === 'b')?.querySelector('[data-resize]') ?? null).toBeNull();
  });

  it('dragPointer mouse ignores a touch press on an editable event (no drag timer, no change)', async () => {
    const { f, flush, evs } = await render();
    f.componentInstance.pointer.set('mouse');
    f.componentInstance.view.set('week');
    await flush();
    vi.useFakeTimers();
    const el = evs().find((e) => e.dataset['id'] === 'a')!;
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'touch', pointerId: 7, clientX: 10, clientY: 10 }));
    vi.advanceTimersByTime(600);
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', pointerId: 7, clientX: 10, clientY: 10 }));
    vi.useRealTimers();
    expect(f.componentInstance.changes).toEqual([]);
    expect((f.nativeElement as HTMLElement).querySelector('.tng-sch--dragging')).toBeNull();
  });

  it('scrollToHour scrolls the time grid; it does nothing in month view or when unset', async () => {
    const { f, root, flush } = await render();
    const orig = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop');
    Object.defineProperty(Element.prototype, 'scrollTop', {
      configurable: true,
      get(this: { _st?: number }) {
        return this._st ?? 0;
      },
      set(this: { _st?: number }, v: number) {
        this._st = v;
      },
    });
    f.componentInstance.view.set('week');
    f.componentInstance.scrollTo.set(8);
    // fake geometry: header 40, all-day 20, body starts at 60 and is 2400 high (24 hours of 100)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const c = this.className;
      const r = (top: number, height: number) => ({ x: 0, y: top, top, left: 0, width: 100, height, right: 100, bottom: top + height, toJSON: () => ({}) }) as DOMRect;
      if (c.includes('tng-sch__head')) return r(0, 40);
      if (c.includes('tng-sch__allday')) return r(40, 20);
      if (c.includes('tng-sch__tbody')) return r(60, 2400);
      return r(0, 500);
    });
    await flush();
    const sc = root.querySelector<HTMLElement>('.tng-sch__scroll')!;
    expect(sc.scrollTop).toBe(60 + 800 - 60);
    f.componentInstance.view.set('month');
    await flush();
    expect(root.querySelector('.tng-sch__scroll')).toBeNull();
    if (orig) Object.defineProperty(Element.prototype, 'scrollTop', orig);
  });
});
