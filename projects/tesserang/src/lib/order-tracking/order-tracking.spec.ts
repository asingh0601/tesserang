import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngOrderStatus, TngOrderTracking, TngTrackingEvent } from './order-tracking';

const EVENTS: TngTrackingEvent[] = [
  { time: '2026-12-10T09:00:00Z', title: 'Order placed', status: 'ordered' },
  { time: '2026-12-10T15:30:00Z', title: 'Packed', status: 'packed', location: 'Leipzig, DE' },
  { time: '2026-12-11T08:10:00Z', title: 'Departed facility', status: 'shipped', location: 'Leipzig, DE' },
  { time: '2026-12-12T11:45:00Z', title: 'Arrived at hub', location: 'Cologne, DE' },
];

@Component({
  imports: [TngOrderTracking],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<tng-order-tracking [status]="status()" [events]="events()" estimatedDelivery="2026-12-18" carrier="DHL" trackingNumber="JD01460" locale="en-US" timeZone="UTC" />`,
})
class Host {
  status = signal<TngOrderStatus>('shipped');
  events = signal<TngTrackingEvent[]>(EVENTS);
}

@Component({
  imports: [TngOrderTracking],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<tng-order-tracking [status]="status()" [steps]="custom" [showEvents]="false" />`,
})
class CustomHost {
  status = signal('review');
  custom = ['received', { status: 'review', label: 'In review' }, { status: 'approved', label: 'Approved' }];
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const steps = () => Array.from(el.querySelectorAll('.tng-track__step'));
  return { f, el, steps };
}

describe('tng-order-tracking', () => {
  it('marks done, current and upcoming steps and sets aria-current', () => {
    const { steps } = setup();
    expect(steps().length).toBe(5);
    expect(steps().map((s) => s.className.includes('--done'))).toEqual([true, true, false, false, false]);
    expect(steps()[2].getAttribute('aria-current')).toBe('step');
    expect(steps()[3].textContent).toContain('not yet reached');
    expect(steps()[0].textContent).toContain('completed');
  });

  it('shows step dates from the events, the estimate, carrier and number', () => {
    const { el, steps } = setup();
    expect(steps()[0].textContent).toContain('Dec 10, 2026');
    expect(steps()[3].querySelector('time')).toBeNull();
    expect(el.textContent).toContain('Estimated delivery');
    expect(el.textContent).toContain('Dec 18, 2026');
    expect(el.textContent).toContain('DHL');
    expect(el.textContent).toContain('JD01460');
  });

  it('lists carrier events newest first with place', () => {
    const { el } = setup();
    const items = Array.from(el.querySelectorAll('.tng-track__event strong')).map((e) => e.textContent);
    expect(items).toEqual(['Arrived at hub', 'Departed facility', 'Packed', 'Order placed']);
    expect(el.textContent).toContain('Cologne, DE');
  });

  it('shows an exception as the last step after the steps reached', () => {
    const { f, steps } = setup();
    f.componentInstance.status.set('exception');
    f.detectChanges();
    expect(steps().length).toBe(4); // ordered, packed, shipped + exception
    expect(steps()[3].className).toContain('--problem');
    expect(steps()[3].textContent).toContain('Delivery exception');
  });

  it('shows a return and a delivered shipment', () => {
    const { f, steps, el } = setup();
    f.componentInstance.status.set('returned');
    f.detectChanges();
    expect(steps()[3].textContent).toContain('Returned');
    f.componentInstance.status.set('delivered');
    f.detectChanges();
    expect(steps().length).toBe(5);
    expect(steps()[4].getAttribute('aria-current')).toBe('step');
    expect(el.textContent).toContain('Delivered');
  });

  it('announces a status change but not the first render', () => {
    const { f, el } = setup();
    const live = () => el.querySelector('[role=status]')!.textContent;
    expect(live()).toBe('');
    f.componentInstance.status.set('out-for-delivery');
    f.detectChanges();
    expect(live()).toBe('Shipment status changed to Out for delivery');
  });

  it('copes with no events and bad dates', () => {
    const { f, el } = setup();
    f.componentInstance.events.set([{ time: 'not a date', title: 'x' }]);
    f.detectChanges();
    expect(el.textContent).toContain('No carrier events yet.');
  });

  it('custom steps replace the shipping path', () => {
    const f = TestBed.createComponent(CustomHost);
    f.detectChanges();
    const items = Array.from((f.nativeElement as HTMLElement).querySelectorAll('.tng-track__step'));
    expect(items.length).toBe(3);
    expect(items[0].textContent).toContain('received');
    expect(items[1].textContent).toContain('In review');
    expect(items[0].className).toContain('--done');
    expect(items[1].getAttribute('aria-current')).toBe('step');
    f.componentInstance.status.set('approved');
    f.detectChanges();
    expect(items[2].querySelector('svg')).not.toBeNull();
  });
});
