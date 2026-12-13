import { Component, signal } from '@angular/core';
import { TngSlot, TngSlotGenerator, TngSlotPicker, TngSlotSelection, tngSlotDayKey } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngSlotPicker, DemoBlock],
  template: `
    <h1>Time slot picker</h1>
    <p class="lead">
      Choose a day, then a free time slot. Slots are listed by you or generated from working hours, shown in the time zone you
      pick (only <code>Intl</code>, no date library) and the choice is a plain ISO string you can bind with
      <code>[(value)]</code>, <code>ngModel</code> or a reactive form.
    </p>

    <web-demo title="Generated slots in a week strip" [code]="genCode" [ts]="genTs">
      <tng-slot-picker [generator]="generator" [timeZone]="zone" [(value)]="chosen" (slotSelect)="picked.set($event)" />
      <p class="muted">Value: <code>{{ chosen() ?? 'none' }}</code>@if (picked(); as p) { · ends {{ p.end }} }</p>
    </web-demo>

    <web-demo title="Month calendar with taken, full and blocked slots" [code]="monthCode" [ts]="monthTs">
      <tng-slot-picker view="month" [slots]="slots" [disabledDates]="blocked" [disabledSlots]="held" [showEnd]="true" [hourFormat]="24" />
    </web-demo>

    <web-demo title="Time zone selector, 12 or 24 hours" [code]="zoneCode" [ts]="zoneTs">
      <tng-slot-picker [generator]="generator" [(timeZone)]="zoneChoice" [timeZoneOptions]="zones" [hourFormat]="24" />
    </web-demo>

    <web-demo title="Across a daylight saving change (New York, 14 March 2027)" [code]="dstCode" [ts]="dstTs">
      <tng-slot-picker [generator]="dstGenerator" timeZone="America/New_York" now="2027-03-10T00:00:00Z" [(value)]="dstValue" />
      <p class="muted">
        Pick a slot on Saturday 13 and on Sunday 14 March: the clocks jump from 2:00 to 3:00, so Sunday has no 2 AM slot and the
        offset changes from GMT-5 to GMT-4. Value: <code>{{ dstValue() ?? 'none' }}</code>
      </p>
    </web-demo>

    <web-demo title="Disabled" [code]="disabledCode">
      <tng-slot-picker [generator]="generator" [disabled]="true" />
    </web-demo>

    <h2>Time zones and daylight saving</h2>
    <ul>
      <li><code>timeZone</code> is an IANA name such as <code>Europe/Berlin</code>. An unknown name falls back to the browser's zone. Days, week strips and slot labels all follow it, so a slot at 23:30 in Tokyo lands on the right day for a visitor in Los Angeles.</li>
      <li>The model value is always UTC (<code>toISOString()</code>), so the chosen instant is the same whatever zone is shown.</li>
      <li>The generator walks <em>real</em> time inside each working window: a 9 to 17 window on a spring-forward day still has 8 hours of slots, and a window that crosses the change (for example 0 to 6) is one hour shorter. A wall-clock time that does not exist is moved forward by the length of the gap.</li>
      <li>When clocks go back the repeated hour shows two slots with the same clock time; the picker then adds the zone offset to both labels so they can be told apart. A wall-clock time that happens twice resolves to its first occurrence.</li>
      <li>Working hours are written in the generator's <code>timeZone</code> (default: the displayed zone). Set it to the provider's zone and show visitors their own.</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>Days are a group of toggle buttons with a roving tab stop: Left and Right (and Up and Down) move by a day or a week, Home and End go to the start or end of the week, Page Up and Page Down change the week or month. Enter or Space picks.</li>
      <li>Times are a listbox of options (also a roving tab stop); the arrow keys follow the visible grid, Home and End jump to the first or last time. Unavailable times stay focusable, are marked <code>aria-disabled</code> and read their reason.</li>
      <li>Picking a day announces how many times it has. Days without times and blocked days show a message in place of the list.</li>
      <li>On a narrow container the day list sits above the times; on a wide one they sit side by side. Every text is an input, so the picker can be translated.</li>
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
