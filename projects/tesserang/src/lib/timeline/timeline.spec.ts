import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngTimeline, TngTimelineEvent } from './timeline';

const EVENTS: TngTimelineEvent[] = [
  { title: 'Created', date: 'Mon', color: 'rgb(255, 0, 0)', marker: 'A' },
  { title: 'Reviewed', date: 'Tue' },
  { title: 'Shipped', date: 'Wed', color: '#00aa00' },
];

@Component({
  imports: [TngTimeline],
  template: `<tng-timeline [value]="events" ariaLabel="History" />`,
})
class Host {
  events = EVENTS;
}

@Component({
  imports: [TngTimeline],
  template: `<tng-timeline [value]="events" />`,
})
class Host2 {
  events: TngTimelineEvent[] = [
    { title: 'A', date: '12 Dec', dateTime: '2026-12-12' },
    { title: 'B', date: '2026-12-13', current: true },
    { title: 'C', date: 'Soon' },
  ];
}

describe('TngTimeline', () => {
  async function setup() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    const markers = Array.from(f.nativeElement.querySelectorAll('.tng-timeline__marker')) as HTMLElement[];
    return { f, markers };
  }

  it('renders one marker per event and names the list', async () => {
    const { f, markers } = await setup();
    expect(markers.length).toBe(3);
    expect(f.nativeElement.querySelector('ol')?.getAttribute('aria-label')).toBe('History');
    expect(markers[0].textContent?.trim()).toBe('A');
  });

  it('applies a per-event colour to the marker background and border', async () => {
    const { markers } = await setup();
    expect(markers[0].style.backgroundColor).toBe('rgb(255, 0, 0)');
    expect(markers[0].style.borderColor).toBe('rgb(255, 0, 0)');
    expect(markers[2].style.backgroundColor).toBe('rgb(0, 170, 0)');
  });

  it('leaves the marker unstyled when an event has no colour (theme colour from CSS)', async () => {
    const { markers } = await setup();
    expect(markers[1].style.backgroundColor).toBe('');
    expect(markers[1].style.borderColor).toBe('');
    expect(markers[1].getAttribute('style') ?? '').not.toContain('background');
  });

  it('marks the current event and writes dates as time elements', async () => {
    TestBed.configureTestingModule({ imports: [Host2] });
    const f = TestBed.createComponent(Host2);
    f.detectChanges();
    await f.whenStable();
    const el: HTMLElement = f.nativeElement;
    const items = el.querySelectorAll('.tng-timeline__event');
    expect(items[1].getAttribute('aria-current')).toBe('step');
    expect(items[0].getAttribute('aria-current')).toBeNull();
    expect(items[1].querySelector('.tng-timeline__marker--current')).not.toBeNull();
    const times = el.querySelectorAll('time');
    expect(times.length).toBe(2);
    expect(times[0].getAttribute('datetime')).toBe('2026-12-12');
    expect(times[0].textContent).toBe('12 Dec');
    expect(times[1].getAttribute('datetime')).toBe('2026-12-13');
  });
});

@Component({
  imports: [TngTimeline],
  template: `<tng-timeline [value]="events" />`,
})
class HostNoDates {
  events: TngTimelineEvent[] = [{ title: 'A' }, { title: 'B', date: 'Mon' }];
}

describe('TngTimeline opposite column', () => {
  it('is hidden for an event with nothing to show, and kept for one with a date', () => {
    const f = TestBed.createComponent(HostNoDates);
    f.detectChanges();
    const cols = Array.from((f.nativeElement as HTMLElement).querySelectorAll('.tng-timeline__opposite'));
    expect(cols[0].classList.contains('tng-timeline__opposite--none')).toBe(true);
    expect(cols[1].classList.contains('tng-timeline__opposite--none')).toBe(false);
  });
});
