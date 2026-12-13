import { Component, signal } from '@angular/core';
import { TngBadge } from 'tesserang';
import { TngResourceTimeline, TngRtBooking, TngRtChange, TngRtInvalid, TngRtResource, TngRtSlot } from 'tesserang/planning';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './resource-timeline-page.en.json';

registerEn('resource-timeline', en);

const H = 3_600_000;

function today(): number {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

@Component({
  imports: [TngResourceTimeline, TngBadge, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'resource-timeline.title' | t }}</h1>
    <p class="lead">{{ 'resource-timeline.lead' | t }}</p>

    <web-demo [title]="'resource-timeline.demos.rooms' | t" [code]="roomsCode" [ts]="roomsTs">
      <tng-resource-timeline
        [resources]="rooms"
        [(bookings)]="roomBookings"
        zoom="hour"
        [rangeDays]="5"
        height="26rem"
        (bookingMove)="log('Moved', $event)"
        (bookingResize)="log('Resized', $event)"
        (slotCreate)="create($event)"
        (invalidDrop)="refused($event)"
      >
        <ng-template #booking let-b>
          <strong>{{ b.title }}</strong>
        </ng-template>
      </tng-resource-timeline>
      <p class="muted">{{ 'resource-timeline.lastAction' | t: { last: last() ?? ('resource-timeline.noneYet' | t) } }}</p>
    </web-demo>

    <web-demo [title]="'resource-timeline.demos.staff' | t" [code]="staffCode" [ts]="staffTs">
      <tng-resource-timeline [resources]="staff" [(bookings)]="staffBookings" zoom="day" [rangeDays]="45" [allowOverlap]="true" height="22rem">
        <ng-template #resource let-r>
          <span class="who"><i class="dot" [style.background]="r.data"></i>{{ r.name }}</span>
        </ng-template>
        <ng-template #booking let-b let-selected="selected">
          {{ b.title }} @if (b.locked) { <tng-badge severity="neutral">{{ 'resource-timeline.locked' | t }}</tng-badge> }
        </ng-template>
      </tng-resource-timeline>
    </web-demo>

    <web-demo [title]="'resource-timeline.demos.big' | t" [code]="bigCode" [ts]="bigTs">
      <tng-resource-timeline [resources]="bigResources" [(bookings)]="bigBookings" zoom="day" [rangeDays]="90" [textAlternative]="false" height="24rem" />
      <p class="muted">{{ 'resource-timeline.bigNote' | t: { resources: bigResources.length, bookings: bigBookings().length } }}</p>
    </web-demo>

    <web-demo [title]="'resource-timeline.demos.readonly' | t" [code]="roCode">
      <tng-resource-timeline [resources]="rooms.slice(0, 3)" [bookings]="roomBookings()" zoom="hour" [rangeDays]="2" [readonly]="true" [showToolbar]="false" height="12rem" />
    </web-demo>

    <h2>{{ 'resource-timeline.time.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'resource-timeline.time.axis'"></li>
      <li [tHtml]="'resource-timeline.time.snap'"></li>
      <li [tHtml]="'resource-timeline.time.types'"></li>
      <li [tHtml]="'resource-timeline.time.groups'"></li>
    </ul>

    <h2>{{ 'resource-timeline.conflicts.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'resource-timeline.conflicts.refused'"></li>
      <li [tHtml]="'resource-timeline.conflicts.lanes'"></li>
      <li [tHtml]="'resource-timeline.conflicts.pure'"></li>
    </ul>

    <h2>{{ 'resource-timeline.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'resource-timeline.a11y.grid'"></li>
      <li>{{ 'resource-timeline.a11y.tab' | t }}</li>
      <li [tHtml]="'resource-timeline.a11y.pickedUp'"></li>
      <li>{{ 'resource-timeline.a11y.pointer' | t }}</li>
      <li>{{ 'resource-timeline.a11y.phone' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.6rem 0 0; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
    .who { display: inline-flex; align-items: center; gap: 0.45rem; min-width: 0; }
    .dot { width: 0.65rem; height: 0.65rem; border-radius: 50%; display: inline-block; flex: none; }
  `,
})
export class ResourceTimelinePage {
  protected readonly last = signal<string | null>(null);

  protected readonly rooms: TngRtResource[] = [
    { id: 'a1', name: 'Atlas', group: 'Floor 1' },
    { id: 'a2', name: 'Birch', group: 'Floor 1' },
    { id: 'a3', name: 'Cedar', group: 'Floor 1' },
    { id: 'b1', name: 'Delta', group: 'Floor 2' },
    { id: 'b2', name: 'Elm (closed)', group: 'Floor 2', disabled: true },
    { id: 'b3', name: 'Fjord', group: 'Floor 2' },
  ];

  protected readonly roomBookings = signal<TngRtBooking[]>(
    (() => {
      const t = today();
      const mk = (id: number, resourceId: string, day: number, from: number, len: number, title: string, color?: string): TngRtBooking => ({
        id,
        resourceId,
        start: new Date(t + day * 24 * H + from * H),
        end: new Date(t + day * 24 * H + (from + len) * H),
        title,
        color,
      });
      return [
        mk(1, 'a1', 0, 9, 2, 'Sprint planning'),
        mk(2, 'a1', 0, 13, 1.5, 'Design review', '#8b5cf6'),
        mk(3, 'a2', 0, 10, 3, 'Customer workshop', '#0ea5e9'),
        mk(4, 'a3', 1, 8.5, 1, 'Stand-up'),
        mk(5, 'b1', 0, 14, 2, 'Board meeting', '#dc2626'),
        mk(6, 'b1', 1, 9, 4, 'Training day', '#16a34a'),
        mk(7, 'b3', 0, 11, 1, '1:1'),
        mk(8, 'b3', 2, 15, 2.5, 'Retrospective', '#8b5cf6'),
        mk(9, 'a2', 2, 9, 8, 'Offsite prep', '#ea580c'),
      ];
    })(),
  );

  protected readonly staff: TngRtResource[] = [
    { id: 1, name: 'Maya Chen', data: '#0ea5e9' },
    { id: 2, name: 'Ravi Patel', data: '#8b5cf6' },
    { id: 3, name: 'Lena Fischer', data: '#16a34a' },
    { id: 4, name: 'Tomas Silva', data: '#ea580c' },
  ];

  protected readonly staffBookings = signal<TngRtBooking[]>(
    (() => {
      const t = today();
      const d = (n: number) => new Date(t + n * 24 * H);
      return [
        { id: 'p1', resourceId: 1, start: d(1), end: d(6), title: 'Project Atlas', color: '#0ea5e9' },
        { id: 'p2', resourceId: 1, start: d(4), end: d(9), title: 'Code review rota', color: '#6366f1' },
        { id: 'p3', resourceId: 2, start: d(0), end: d(3), title: 'On leave', locked: true, color: '#64748b' },
        { id: 'p4', resourceId: 2, start: d(5), end: d(12), title: 'Migration', color: '#8b5cf6' },
        { id: 'p5', resourceId: 3, start: d(2), end: d(4), title: 'Audit', color: '#16a34a' },
        { id: 'p6', resourceId: 4, start: d(7), end: d(14), title: 'Customer visit', color: '#ea580c' },
      ] as TngRtBooking[];
    })(),
  );

  protected readonly bigResources: TngRtResource[] = Array.from({ length: 200 }, (_, i) => ({
    id: i,
    name: `Machine ${String(i + 1).padStart(3, '0')}`,
    group: `Line ${Math.floor(i / 25) + 1}`,
  }));

  protected readonly bigBookings = signal<TngRtBooking[]>(
    (() => {
      const t = today();
      let seed = 7;
      const rand = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
      const out: TngRtBooking[] = [];
      for (let r = 0; r < 200; r++) {
        let cursor = t + Math.floor(rand() * 24) * H;
        for (let k = 0; k < 25; k++) {
          const len = (6 + Math.floor(rand() * 60)) * H;
          const gap = Math.floor(rand() * 40) * H;
          out.push({ id: `${r}-${k}`, resourceId: r, start: cursor + gap, end: cursor + gap + len, title: `Job ${r}-${k}` });
          cursor += gap + len;
        }
      }
      return out;
    })(),
  );

  private nextId = 100;

  protected log(what: string, c: TngRtChange): void {
    this.last.set(`${what} "${c.booking.title}" to ${c.booking.resourceId}`);
  }

  protected create(s: TngRtSlot): void {
    const id = ++this.nextId;
    this.roomBookings.update((l) => [...l, { id, resourceId: s.resourceId, start: s.start, end: s.end, title: `New booking ${id - 100}` }]);
    this.last.set(`Created a booking in ${s.resourceId}`);
  }

  protected refused(i: TngRtInvalid): void {
    this.last.set(`Refused: ${i.reason}${i.conflicts.length ? ' (' + i.conflicts.map((c) => c.title).join(', ') + ')' : ''}`);
  }

  protected readonly roomsCode = `<tng-resource-timeline [resources]="rooms" [(bookings)]="bookings" zoom="hour" [rangeDays]="5"
  (bookingMove)="log('Moved', $event)" (bookingResize)="log('Resized', $event)"
  (slotCreate)="create($event)" (invalidDrop)="refused($event)">
  <ng-template #booking let-b><strong>{{ b.title }}</strong></ng-template>
</tng-resource-timeline>`;
  protected readonly roomsTs = `import { TngResourceTimeline, TngRtBooking, TngRtResource, TngRtSlot } from 'tesserang/planning';

rooms: TngRtResource[] = [
  { id: 'a1', name: 'Atlas', group: 'Floor 1' },
  { id: 'b2', name: 'Elm (closed)', group: 'Floor 2', disabled: true },
];
bookings = signal<TngRtBooking[]>([
  { id: 1, resourceId: 'a1', start: '2026-12-14T09:00:00', end: '2026-12-14T11:00:00', title: 'Sprint planning' },
]);

create(slot: TngRtSlot) {
  // { resourceId, start: Date, end: Date }: add the booking yourself, asking for a title first if you like
  this.bookings.update((l) => [...l, { id: crypto.randomUUID(), resourceId: slot.resourceId, start: slot.start, end: slot.end, title: 'New' }]);
}`;

  protected readonly staffCode = `<tng-resource-timeline [resources]="staff" [(bookings)]="bookings" zoom="day" [rangeDays]="45" [allowOverlap]="true">
  <ng-template #resource let-r><i [style.background]="r.data"></i>{{ r.name }}</ng-template>
  <ng-template #booking let-b>{{ b.title }} @if (b.locked) { locked }</ng-template>
</tng-resource-timeline>`;
  protected readonly staffTs = `// A locked booking cannot be moved, resized or deleted. Overlaps stack in lanes with allowOverlap.
{ id: 'p3', resourceId: 2, start: d(0), end: d(3), title: 'On leave', locked: true, color: '#64748b' }`;

  protected readonly bigCode = `<tng-resource-timeline [resources]="resources" [(bookings)]="bookings" zoom="day" [rangeDays]="90" />`;
  protected readonly bigTs = `// 200 resources in 8 groups and 5,000 bookings. Rows and bars are windowed by scroll position, and the
// per-resource lookups are computed once per change, so scrolling and dragging stay smooth.
resources = Array.from({ length: 200 }, (_, i) => ({ id: i, name: 'Machine ' + (i + 1), group: 'Line ' + (Math.floor(i / 25) + 1) }));`;

  protected readonly roCode = `<tng-resource-timeline [resources]="rooms" [bookings]="bookings()" [readonly]="true" [showToolbar]="false" />`;
}
