import { Component, computed, signal } from '@angular/core';
import { TngOrderStatus, TngOrderTracking, TngTrackingEvent } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngOrderTracking, DemoBlock],
  template: `
    <h1>Order tracking</h1>
    <p class="lead">
      A shipment timeline: ordered, packed, shipped, out for delivery and delivered, or a delivery exception or return, with
      the estimated delivery and the carrier's events with time and place. It is horizontal in wide spaces, vertical below
      36rem of width, and announces status changes to screen readers.
    </p>

    <web-demo title="In transit" [code]="basicCode" [ts]="basicTs">
      <div class="stack">
      <tng-order-tracking [status]="status()" [events]="shown()" estimatedDelivery="2026-12-18" carrier="DHL Express" trackingNumber="JD014600003018" timeZone="UTC" locale="en-GB" />
      <div class="chips" role="group" aria-label="Change the status of this demo">
        @for (s of statuses; track s) {
          <button type="button" class="chip" [class.on]="status() === s" (click)="status.set(s)">{{ s }}</button>
        }
      </div>
      </div>
    </web-demo>

    <web-demo title="Delivery exception" [code]="exceptionCode">
      <div class="stack">
      <tng-order-tracking status="exception" [events]="exceptionEvents" estimatedDelivery="2026-12-19" carrier="Parcel Co" timeZone="UTC" locale="en-GB" />
      </div>
    </web-demo>

    <web-demo title="Delivered, steps only, with translated labels" [code]="labelsCode">
      <div class="stack">
      <tng-order-tracking
        status="delivered"
        [events]="deliveredEvents"
        [showEvents]="false"
        timeZone="UTC"
        locale="de-DE"
        ariaLabel="Sendungsverlauf"
        [labels]="de"
      />
      </div>
    </web-demo>

    <h2>Accessibility and behaviour</h2>
    <ul>
      <li>The steps are an ordered list; the current one has <code>aria-current="step"</code> and every step carries a visually hidden state (completed, current step, not yet reached), so state is never shown by colour alone.</li>
      <li>When <code>status</code> changes after the first render, a polite live region announces it (<code>labels.changed</code>).</li>
      <li>Each step shows the date of its first event with that <code>status</code>. Events without a status only appear in the history. Dates are real <code>&lt;time&gt;</code> elements and use <code>locale</code> and <code>timeZone</code>.</li>
      <li>For an exception or a return the path stops at the last step reached and the problem is drawn in the danger colour with an icon, not just a colour.</li>
      <li>Layout follows the width of the container, not the screen. Colours come from <code>--tng-*</code> tokens, so dark mode follows the theme; the pulse animation stops with reduced motion.</li>
    </ul>
  `,
  styles: `
    .stack { min-width: 0; width: 100%; }
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .chips { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 1.25rem; }
    .chip { min-height: 2.25rem; padding: 0 0.8rem; border: 1px solid var(--tng-border-strong); border-radius: 999px; background: var(--tng-surface); color: var(--tng-text); font: inherit; font-size: 0.85rem; cursor: pointer; }
    .chip.on { background: var(--tng-primary); border-color: var(--tng-primary); color: var(--tng-on-primary, #fff); }
    .chip:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class OrderTrackingPage {
  protected readonly status = signal<TngOrderStatus>('shipped');
  protected readonly statuses: TngOrderStatus[] = ['ordered', 'packed', 'shipped', 'out-for-delivery', 'delivered', 'exception', 'returned'];

  /** The demo's events up to the chosen status, as a carrier feed would report them. */
  protected readonly shown = computed(() => {
    const order = ['ordered', 'packed', 'shipped', 'out-for-delivery', 'delivered'];
    const at = order.indexOf(this.status());
    return this.events.filter((e) => !e.status || at < 0 || order.indexOf(e.status) <= at);
  });

  protected readonly events: TngTrackingEvent[] = [
    { time: '2026-12-10T09:02:00Z', title: 'Order placed', status: 'ordered' },
    { time: '2026-12-10T15:30:00Z', title: 'Packed at the warehouse', status: 'packed', location: 'Leipzig, DE' },
    { time: '2026-12-11T08:10:00Z', title: 'Picked up by the carrier', status: 'shipped', location: 'Leipzig, DE' },
    { time: '2026-12-12T11:45:00Z', title: 'Arrived at the sorting hub', location: 'Cologne, DE', detail: 'Parcel scanned on the belt' },
    { time: '2026-12-13T05:20:00Z', title: 'Out for delivery', status: 'out-for-delivery', location: 'Dublin, IE' },
    { time: '2026-12-13T14:05:00Z', title: 'Delivered, left with the neighbour', status: 'delivered', location: 'Dublin, IE' },
  ];
  protected readonly exceptionEvents: TngTrackingEvent[] = [
    { time: '2026-12-10T09:02:00Z', title: 'Order placed', status: 'ordered' },
    { time: '2026-12-10T15:30:00Z', title: 'Packed', status: 'packed' },
    { time: '2026-12-11T08:10:00Z', title: 'Shipped', status: 'shipped', location: 'Leipzig, DE' },
    { time: '2026-12-13T10:40:00Z', title: 'Delivery attempt failed: nobody home', status: 'exception', location: 'Paris, FR', detail: 'A second attempt is planned for the next working day.' },
  ];
  protected readonly deliveredEvents: TngTrackingEvent[] = [
    { time: '2026-12-01T10:00:00Z', title: 'Bestellt', status: 'ordered' },
    { time: '2026-12-02T10:00:00Z', title: 'Verpackt', status: 'packed' },
    { time: '2026-12-03T10:00:00Z', title: 'Versendet', status: 'shipped' },
    { time: '2026-12-04T10:00:00Z', title: 'In Zustellung', status: 'out-for-delivery' },
    { time: '2026-12-04T15:00:00Z', title: 'Zugestellt', status: 'delivered' },
  ];
  protected readonly de = {
    ordered: 'Bestellt',
    packed: 'Verpackt',
    shipped: 'Versendet',
    outForDelivery: 'In Zustellung',
    delivered: 'Zugestellt',
    done: 'abgeschlossen',
    current: 'aktueller Schritt',
    upcoming: 'noch nicht erreicht',
  };

  protected readonly basicCode = `<tng-order-tracking
  [status]="status()"
  [events]="events"
  estimatedDelivery="2026-12-18"
  carrier="DHL Express"
  trackingNumber="JD014600003018"
  timeZone="UTC" />`;
  protected readonly basicTs = `import { Component, computed, signal } from '@angular/core';
import { TngOrderStatus, TngOrderTracking, TngTrackingEvent } from 'tesserang';

@Component({
  imports: [TngOrderTracking],
  template: \`<tng-order-tracking [status]="status()" [events]="shown()" estimatedDelivery="2026-12-18" carrier="DHL Express" />\`,
})
export class Shipment {
  status = signal<TngOrderStatus>('shipped');
  events: TngTrackingEvent[] = [
    { time: '2026-12-10T09:02:00Z', title: 'Order placed', status: 'ordered' },
    { time: '2026-12-11T08:10:00Z', title: 'Picked up by the carrier', status: 'shipped', location: 'Leipzig, DE' },
    // an event without a status only appears in the history
    { time: '2026-12-12T11:45:00Z', title: 'Arrived at the sorting hub', location: 'Cologne, DE' },
  ];
}`;
  protected readonly exceptionCode = `<tng-order-tracking status="exception" [events]="exceptionEvents" estimatedDelivery="2026-12-19" carrier="Parcel Co" />`;
  protected readonly labelsCode = `<tng-order-tracking status="delivered" [events]="events" [showEvents]="false" locale="de-DE"
  ariaLabel="Sendungsverlauf"
  [labels]="{ ordered: 'Bestellt', packed: 'Verpackt', shipped: 'Versendet', outForDelivery: 'In Zustellung', delivered: 'Zugestellt' }" />`;
}
