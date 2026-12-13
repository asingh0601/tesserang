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
});
