import { Component, signal } from '@angular/core';
import { TngScheduler, TngSchedulerEvent, TngSchedulerEventChange, TngSchedulerSlot } from 'tesserang/planning';
import { DemoBlock } from '../shared/demo-block';

const at = (dayOffset: number, h: number, m = 0): Date => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + dayOffset, h, m);
};
/** Offset in days from today to this week's Monday. */
const monday = (): number => {
  const d = new Date().getDay();
  return d === 0 ? -6 : 1 - d;
};

function sampleEvents(): TngSchedulerEvent[] {
  const w = monday();
  return [
    { id: 1, title: 'Sprint planning', start: at(w, 9), end: at(w, 10, 30), color: '#0ea5e9' },
    { id: 2, title: 'Design review', start: at(w, 10), end: at(w, 11), color: '#8b5cf6' },
    { id: 3, title: 'Lunch with Priya', start: at(w, 12, 30), end: at(w, 13, 30), color: '#16a34a' },
    { id: 4, title: 'Daily standup', start: at(w + 1, 9, 30), end: at(w + 1, 9, 45), color: '#0ea5e9' },
    { id: 5, title: 'Customer call: Northwind', start: at(w + 1, 14), end: at(w + 1, 15), color: '#f59e0b' },
    { id: 6, title: 'Release freeze', start: at(w + 2, 0), end: at(w + 4, 0), allDay: true, color: '#dc2626' },
    { id: 7, title: 'Dentist', start: at(w + 2, 8), end: at(w + 2, 9), color: '#16a34a' },
    { id: 8, title: 'Quarterly roadmap', start: at(w + 2, 11), end: at(w + 2, 12, 30), color: '#8b5cf6' },
    { id: 9, title: 'Code review', start: at(w + 2, 11, 30), end: at(w + 2, 12), color: '#0ea5e9' },
    { id: 10, title: 'Pairing session', start: at(w + 2, 11, 45), end: at(w + 2, 13), color: '#f59e0b' },
    { id: 11, title: 'Demo day', start: at(w + 3, 15), end: at(w + 3, 16, 30), color: '#8b5cf6' },
    { id: 12, title: 'Team offsite', start: at(w + 8, 0), end: at(w + 10, 0), allDay: true, color: '#16a34a' },
    { id: 13, title: 'Board meeting', start: at(w + 5, 10), end: at(w + 5, 12), color: '#dc2626' },
    { id: 14, title: 'Yoga', start: at(w - 2, 18), end: at(w - 2, 19), color: '#16a34a' },
    { id: 15, title: 'Invoice run', start: at(w + 7, 9), end: at(w + 7, 10), color: '#f59e0b' },
    { id: 16, title: 'Hiring sync', start: at(w + 7, 11), end: at(w + 7, 11, 30), color: '#0ea5e9' },
  ];
}

/** Six meetings on one day, to show "+N more" in the month view. */
function busyDay(): TngSchedulerEvent[] {
  const titles = ['Inbox zero', 'Stand-up', 'Support rota', 'Vendor call', 'Budget check', 'Retro prep'];
  const colors = ['#0ea5e9', '#f59e0b', undefined, '#dc2626', '#0ea5e9', undefined];
  const resources = [undefined, undefined, 'Support', undefined, undefined, 'Design'];
  return titles.map((title, i) => ({
    id: `busy-${i}`,
    title,
    start: at(1, 8 + i),
    end: at(1, 9 + i),
    color: colors[i],
    resource: resources[i],
  }));
}

@Component({
  imports: [TngScheduler, DemoBlock],
  template: `
    <h1>Scheduler</h1>
    <p class="lead">
      A calendar with month, week, day and agenda views. Events stack, overlap side by side, span days, and can be dragged and resized with
      mouse, touch or keyboard. All times are local to the browser; there is no time zone conversion.
    </p>

    <web-demo title="Basic month" [code]="monthCode" [ts]="monthTs">
      <tng-scheduler [events]="events()" [(date)]="monthDate" (eventClick)="clicked.set($event.title)" (slotSelect)="picked.set(describe($event))" />
      <p class="note" aria-live="polite">Clicked: {{ clicked() || 'nothing yet' }}. Picked: {{ picked() || 'nothing yet' }}</p>
    </web-demo>

    <web-demo title="Week with editable events" [code]="weekCode" [ts]="weekTs">
      <tng-scheduler
        [events]="weekEvents()"
        view="week"
        [editable]="true"
        [slotMinutes]="30"
        [hourStart]="7"
        [hourEnd]="20"
        [firstDayOfWeek]="1"
        (eventChange)="onChange($event)"
        (slotSelect)="onSlot($event)"
      />
      <p class="note" aria-live="polite">{{ changeText() }}</p>
    </web-demo>

    <web-demo title="Day view" [code]="dayCode" [ts]="dayTs">
      <tng-scheduler [events]="events()" [date]="midweek" view="day" [slotMinutes]="15" [hourStart]="8" [hourEnd]="18" [views]="['day', 'agenda']" />
    </web-demo>

    <web-demo title="Agenda" [code]="agendaCode" [ts]="agendaTs">
      <tng-scheduler [events]="events()" view="agenda" [agendaDays]="21" [views]="['agenda', 'month']" emptyLabel="Nothing planned" />
    </web-demo>

    <web-demo title="Custom colours and more than fits" [code]="colorCode" [ts]="colorTs">
      <tng-scheduler [events]="busy()" [date]="tomorrow" [maxEventsPerDay]="2" [resourceColors]="colors" />
    </web-demo>

    <web-demo title="Translated labels and locale" [code]="i18nCode" [ts]="i18nTs">
      <tng-scheduler
        [events]="events()"
        locale="de"
        [firstDayOfWeek]="1"
        todayLabel="Heute"
        monthLabel="Monat"
        weekLabel="Woche"
        dayLabel="Tag"
        agendaLabel="Liste"
        previousLabel="Zurück"
        nextLabel="Weiter"
        allDayLabel="Ganztägig"
        moreLabel="weitere"
        viewsLabel="Ansicht"
      />
    </web-demo>

    <h2>Behaviour</h2>
    <ul>
      <li>Overlapping timed events in the week and day views share the column width; events that only touch do not.</li>
      <li>In the month view a multi-day event is one bar per week row. Beyond <code>maxEventsPerDay</code> rows a day shows "+N more", which opens a list of that day.</li>
      <li>An all-day event ends exclusively when its end is exactly midnight (like iCalendar); an all-day event whose end equals its start covers that one day.</li>
      <li>Dragging never changes the <code>events</code> array. The <code>eventChange</code> output carries the original event plus the new start and end; apply it by replacing the array.</li>
      <li>Drags snap to <code>slotMinutes</code>. In the month view an event moves by whole days and keeps its time of day. The week and day views resize by the bottom edge.</li>
      <li>On touch, press and hold an event or cell for about a third of a second to start a drag; a quick swipe scrolls the page as usual.</li>
      <li>On a narrow screen the week view shows about three days and scrolls sideways, and the toolbar wraps onto two lines.</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <p>
      The calendar is a <code>grid</code> of <code>gridcell</code>s with a single tab stop; every event is a button labelled with its title, time and date. A live region announces the
      period when it changes.
    </p>
    <ul>
      <li><kbd>Arrow keys</kbd> move between days (month) or days and time slots (week, day); the arrow up from the first slot reaches the all-day row.</li>
      <li><kbd>Home</kbd> and <kbd>End</kbd> go to the start or end of the week row, or to the first and last slot of the day.</li>
      <li><kbd>PageUp</kbd> and <kbd>PageDown</kbd> change the month, week, day or agenda period.</li>
      <li><kbd>Enter</kbd> or <kbd>Space</kbd> on a cell emits <code>slotSelect</code>; <kbd>Enter</kbd> on an event emits <code>eventClick</code>.</li>
      <li><kbd>Alt</kbd>+arrows move a focused event when <code>editable</code> is on; <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>Up</kbd> or <kbd>Down</kbd> change its length.</li>
      <li><kbd>Esc</kbd> closes the "more" list (focus returns to its button) or cancels a drag.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .note { margin: 0.75rem 0 0; color: var(--tng-text-muted); font-size: 0.875rem; }
    h2 { margin: 2rem 0 0.5rem; }
    ul { padding-inline-start: 1.25rem; line-height: 1.6; }
    kbd { padding: 0.05rem 0.35rem; border: 1px solid var(--tng-border-strong); border-radius: 4px; font-size: 0.8rem; background: var(--tng-surface-raised); }
  `,
})
export class SchedulerPage {
  protected readonly events = signal<TngSchedulerEvent[]>(sampleEvents());
  protected readonly weekEvents = signal<TngSchedulerEvent[]>(sampleEvents());
  protected readonly busy = signal<TngSchedulerEvent[]>(busyDay());
  protected readonly monthDate = signal(new Date());
  protected readonly midweek = at(monday() + 2, 12);
  protected readonly tomorrow = at(1, 12);
  protected readonly clicked = signal('');
  protected readonly picked = signal('');
  protected readonly changeText = signal('Drag an event or its bottom edge, or Tab to an event and press Alt+arrows.');
  protected readonly colors = { Design: '#8b5cf6', Support: '#16a34a' };

  protected describe(s: TngSchedulerSlot): string {
    const f = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: s.allDay ? undefined : 'short' });
    return s.allDay ? `${f.format(s.start)} (all day)` : `${f.format(s.start)} to ${f.format(s.end)}`;
  }

  protected onChange(c: TngSchedulerEventChange): void {
    this.weekEvents.update((list) => list.map((e) => (e.id === c.event.id ? { ...e, start: c.start, end: c.end } : e)));
    this.changeText.set(`${c.event.title} now ${c.start.toLocaleString()} to ${c.end.toLocaleTimeString()}`);
  }

  protected onSlot(s: TngSchedulerSlot): void {
    this.changeText.set(`Picked ${this.describe(s)}`);
  }

  protected readonly monthCode = `<tng-scheduler
  [events]="events()"
  [(date)]="date"
  (eventClick)="open($event)"
  (slotSelect)="create($event)" />`;
  protected readonly monthTs = `import { TngScheduler, TngSchedulerEvent, TngSchedulerSlot } from 'tesserang/planning';

date = signal(new Date());
events = signal<TngSchedulerEvent[]>([
  { id: 1, title: 'Sprint planning', start: new Date(2026, 11, 14, 9), end: new Date(2026, 11, 14, 10, 30), color: '#0ea5e9' },
  { id: 2, title: 'Release freeze', start: new Date(2026, 11, 16), end: new Date(2026, 11, 18), allDay: true, color: '#dc2626' },
]);
open(e: TngSchedulerEvent) { /* show details */ }
create(s: TngSchedulerSlot) { /* s.start, s.end, s.allDay */ }`;

  protected readonly weekCode = `<tng-scheduler
  [events]="events()"
  view="week"
  [editable]="true"
  [slotMinutes]="30"
  [hourStart]="7"
  [hourEnd]="20"
  [firstDayOfWeek]="1"
  (eventChange)="onChange($event)"
  (slotSelect)="onSlot($event)" />`;
  protected readonly weekTs = `onChange(c: TngSchedulerEventChange) {
  // the input array is never mutated: replace it
  this.events.update(list => list.map(e => (e.id === c.event.id ? { ...e, start: c.start, end: c.end } : e)));
}`;

  protected readonly dayCode = `<tng-scheduler [events]="events()" [date]="day" view="day" [slotMinutes]="15" [hourStart]="8" [hourEnd]="18" [views]="['day', 'agenda']" />`;
  protected readonly dayTs = `day = new Date();
events = signal<TngSchedulerEvent[]>([...]);`;

  protected readonly agendaCode = `<tng-scheduler [events]="events()" view="agenda" [agendaDays]="21" [views]="['agenda', 'month']" emptyLabel="Nothing planned" />`;
  protected readonly agendaTs = `events = signal<TngSchedulerEvent[]>([...]);`;

  protected readonly colorCode = `<tng-scheduler [events]="events()" [maxEventsPerDay]="2" [resourceColors]="colors" />`;
  protected readonly colorTs = `// a colour per event ...
{ id: 1, title: 'Vendor call', start, end, color: '#f59e0b' }
// ... or per resource
colors = { Design: '#8b5cf6', Support: '#16a34a' };
{ id: 2, title: 'Support rota', start, end, resource: 'Support' }`;

  protected readonly i18nCode = `<tng-scheduler [events]="events()" locale="de" [firstDayOfWeek]="1"
  todayLabel="Heute" monthLabel="Monat" weekLabel="Woche" dayLabel="Tag" agendaLabel="Liste"
  previousLabel="Zurück" nextLabel="Weiter" allDayLabel="Ganztägig" moreLabel="weitere" viewsLabel="Ansicht" />`;
  protected readonly i18nTs = `events = signal<TngSchedulerEvent[]>([...]);`;
}
