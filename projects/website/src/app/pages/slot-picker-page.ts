import { Component, signal } from '@angular/core';
import { TngSlot, TngSlotGenerator, TngSlotPicker, TngSlotSelection, tngSlotDayKey } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './slot-picker-page.en.json';

registerEn('slot-picker', en);

@Component({
  imports: [TngSlotPicker, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'slot-picker.title' | t }}</h1>
    <p class="lead" [tHtml]="'slot-picker.lead'"></p>

    <web-demo [title]="'slot-picker.gen.title' | t" [code]="genCode" [ts]="genTs">
      <tng-slot-picker [generator]="generator" [timeZone]="zone" [(value)]="chosen" (slotSelect)="picked.set($event)" />
      <p class="muted">{{ 'slot-picker.value' | t }} <code>{{ chosen() ?? ('slot-picker.none' | t) }}</code>@if (picked(); as p) { · {{ 'slot-picker.ends' | t }} {{ p.end }} }</p>
    </web-demo>

    <web-demo [title]="'slot-picker.month.title' | t" [code]="monthCode" [ts]="monthTs">
      <tng-slot-picker view="month" [slots]="slots" [disabledDates]="blocked" [disabledSlots]="held" [showEnd]="true" [hourFormat]="24" />
    </web-demo>

    <web-demo [title]="'slot-picker.zone.title' | t" [code]="zoneCode" [ts]="zoneTs">
      <tng-slot-picker [generator]="generator" [(timeZone)]="zoneChoice" [timeZoneOptions]="zones" [hourFormat]="24" />
    </web-demo>

    <web-demo [title]="'slot-picker.dst.title' | t" [code]="dstCode" [ts]="dstTs">
      <tng-slot-picker [generator]="dstGenerator" timeZone="America/New_York" now="2027-03-10T00:00:00Z" [(value)]="dstValue" />
      <p class="muted">
        {{ 'slot-picker.dst.note' | t }} {{ 'slot-picker.value' | t }} <code>{{ dstValue() ?? ('slot-picker.none' | t) }}</code>
      </p>
    </web-demo>

    <web-demo [title]="'slot-picker.disabled.title' | t" [code]="disabledCode">
      <tng-slot-picker [generator]="generator" [disabled]="true" />
    </web-demo>

    <h2>{{ 'slot-picker.zones.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'slot-picker.zones.iana'"></li>
      <li [tHtml]="'slot-picker.zones.utc'"></li>
      <li [tHtml]="'slot-picker.zones.generator'"></li>
      <li [tHtml]="'slot-picker.zones.fallBack'"></li>
      <li [tHtml]="'slot-picker.zones.workingHours'"></li>
    </ul>

    <h2>{{ 'slot-picker.a11y.heading' | t }}</h2>
    <ul>
      <li>{{ 'slot-picker.a11y.days' | t }}</li>
      <li [tHtml]="'slot-picker.a11y.times'"></li>
      <li>{{ 'slot-picker.a11y.announce' | t }}</li>
      <li>{{ 'slot-picker.a11y.layout' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.75rem 0 0; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class SlotPickerPage {
  protected readonly zone = 'America/New_York';
  protected readonly zoneChoice = signal('America/New_York');
  protected readonly zones = ['America/New_York', 'Europe/London', 'Asia/Kolkata', 'Australia/Sydney'];
  protected readonly chosen = signal<string | null>(null);
  protected readonly picked = signal<TngSlotSelection | null>(null);
  protected readonly dstValue = signal<string | null>(null);

  protected readonly generator: TngSlotGenerator = {
    from: tngSlotDayKey(Date.now(), 'America/New_York'),
    days: 21,
    workingHours: [{ from: '09:00', to: '17:00' }, { from: '10:00', to: '13:00', days: [6] }],
    durationMin: 30,
    breaks: [{ from: '12:00', to: '13:00' }],
    timeZone: 'America/New_York',
  };

  protected readonly dstGenerator: TngSlotGenerator = {
    from: '2027-03-12',
    days: 5,
    workingHours: [{ from: '00:00', to: '06:00', days: [0, 1, 2, 3, 4, 5, 6] }],
    durationMin: 60,
    timeZone: 'America/New_York',
  };

  /** Four slots a weekday for six weeks; some are taken, full or have a few places left. */
  protected readonly slots: TngSlot[] = (() => {
    const out: TngSlot[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      if (d.getDay() === 0 || d.getDay() === 6) continue;
      for (const [h, m] of [[9, 0], [11, 30], [14, 0], [15, 30]]) {
        const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);
        const n = out.length;
        out.push({
          start,
          end: new Date(start.getTime() + 45 * 60_000),
          available: n % 7 !== 3,
          reason: n % 7 === 3 ? 'Already booked' : undefined,
          capacity: n % 5 === 0 ? 0 : n % 5 === 1 ? 2 : undefined,
        });
      }
    }
    return out;
  })();

  protected readonly blocked = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 9);
    return [{ date: d, reason: 'Public holiday' }];
  })();

  protected readonly held = this.slots.slice(5, 7).map((s) => ({ start: s.start, reason: 'Held for a walk-in' }));

  protected readonly genCode = `<tng-slot-picker [generator]="generator" [timeZone]="zone"
  [(value)]="chosen" (slotSelect)="picked.set($event)" />`;
  protected readonly genTs = `import { TngSlotGenerator, TngSlotPicker, TngSlotSelection } from 'tesserang';

generator: TngSlotGenerator = {
  from: '2026-12-14',                          // first day, in the generator zone
  days: 21,
  workingHours: [
    { from: '09:00', to: '17:00' },            // Monday to Friday by default
    { from: '10:00', to: '13:00', days: [6] }, // Saturday mornings
  ],
  durationMin: 30,
  bufferMin: 0,                                // kept free after each slot
  stepMin: 30,                                 // defaults to duration + buffer
  breaks: [{ from: '12:00', to: '13:00' }],    // removed every day
  exclusions: [{ start: '2026-12-24T14:00:00-05:00', end: '2026-12-24T18:00:00-05:00', reason: 'Office party' }],
  timeZone: 'America/New_York',
};
zone = 'America/New_York';
chosen = signal<string | null>(null);          // ISO string, UTC
picked = signal<TngSlotSelection | null>(null);`;

  protected readonly monthCode = `<tng-slot-picker view="month" [slots]="slots" [disabledDates]="blocked"
  [disabledSlots]="held" [showEnd]="true" [hourFormat]="24" />`;
  protected readonly monthTs = `import { TngSlot } from 'tesserang';

slots: TngSlot[] = [
  { start: '2026-12-15T14:00:00Z', end: '2026-12-15T14:45:00Z' },
  { start: '2026-12-15T16:30:00Z', end: '2026-12-15T17:15:00Z', available: false, reason: 'Already booked' },
  { start: '2026-12-16T14:00:00Z', end: '2026-12-16T14:45:00Z', capacity: 0 },   // full
  { start: '2026-12-16T16:30:00Z', end: '2026-12-16T17:15:00Z', capacity: 2 },   // "2 left"
];
blocked = [{ date: '2026-12-25', reason: 'Public holiday' }];
held = [{ start: '2026-12-15T14:00:00Z', reason: 'Held for a walk-in' }];`;

  protected readonly zoneCode = `<tng-slot-picker [generator]="generator" [(timeZone)]="zone"
  [timeZoneOptions]="zones" [hourFormat]="24" />`;
  protected readonly zoneTs = `zone = signal('America/New_York');
zones = ['America/New_York', 'Europe/London', 'Asia/Kolkata', 'Australia/Sydney'];`;

  protected readonly dstCode = `<tng-slot-picker [generator]="dstGenerator" timeZone="America/New_York"
  now="2027-03-10T00:00:00Z" [(value)]="dstValue" />`;
  protected readonly dstTs = `dstGenerator: TngSlotGenerator = {
  from: '2027-03-12',
  days: 5,
  workingHours: [{ from: '00:00', to: '06:00', days: [0, 1, 2, 3, 4, 5, 6] }],
  durationMin: 60,
  timeZone: 'America/New_York',
};
// 13 March: six slots. 14 March (clocks 02:00 -> 03:00): five slots, no 2 AM.`;

  protected readonly disabledCode = `<tng-slot-picker [generator]="generator" [disabled]="true" />`;
}
