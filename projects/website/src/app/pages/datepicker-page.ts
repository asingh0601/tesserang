import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngDatepicker } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngDatepicker, FormsModule, DemoBlock],
  template: `
    <h1>Datepicker</h1>
    <p class="lead">
      Pick a date or a range from a popup or inline calendar. Month and year names, week start and date format follow the
      locale through Intl. Works with <code>ngModel</code> and reactive forms.
    </p>

    <web-demo title="Single date" [code]="singleCode">
      <tng-datepicker [(ngModel)]="date" placeholder="mm/dd/yyyy" ariaLabel="Date" />
      <span class="out">{{ date ? date.toDateString() : 'No date' }}</span>
    </web-demo>

    <web-demo title="Range" [code]="rangeCode">
      <tng-datepicker selectionMode="range" [(ngModel)]="range" placeholder="Start - end" ariaLabel="Date range" />
    </web-demo>

    <web-demo title="Limits: min, max, no weekends, Monday first" [code]="limitCode">
      <tng-datepicker [(ngModel)]="limited" [min]="min" [max]="max" [disabledDays]="[0, 6]" [weekStart]="1" ariaLabel="Weekday" />
    </web-demo>

    <web-demo title="Inline, German locale" [code]="inlineCode">
      <tng-datepicker [inline]="true" locale="de-DE" [(ngModel)]="inline" />
    </web-demo>


    <h2>Date and time</h2>
    <p class="muted">
      <code>showTime</code> adds hour, minute (and with <code>showSeconds</code> second) spinner columns under the calendar;
      the value is a <code>Date</code> with that time. Picking a day keeps the popup open so the time can be set; Done,
      Escape or a press outside closes it. <code>timeOnly</code> shows just the spinner. <code>hourFormat</code> is 12 or 24.
      Time applies to single selection (not ranges), and <code>min</code> and <code>max</code> limit the day, not the time.
      For a plain time field see the time picker.
    </p>

    <web-demo title="Date and time, 24 hour" [code]="timeCode">
      <tng-datepicker showTime [(ngModel)]="stamp" placeholder="mm/dd/yyyy hh:mm" ariaLabel="Date and time" />
      <span class="out">{{ stamp ? stamp.toLocaleString() : 'No value' }}</span>
    </web-demo>

    <web-demo title="Date and time, 12 hour with seconds, 5 minute steps" [code]="time12Code">
      <tng-datepicker showTime showSeconds [hourFormat]="12" [stepMinute]="5" [(ngModel)]="stamp12" ariaLabel="Appointment" />
    </web-demo>

    <web-demo title="Time only" [code]="timeOnlyCode">
      <tng-datepicker timeOnly [hourFormat]="12" [(ngModel)]="clock" placeholder="hh:mm" ariaLabel="Time" />
    </web-demo>

    <p class="muted">
      Value: a <code>Date</code> (single) or <code>[start, end]</code> (range, written once both ends are picked).
      Outputs: <code>changed</code>, <code>opened</code>, <code>closed</code>. Keyboard: arrows, Home, End, PageUp,
      PageDown (Shift for a year), Enter, Escape. Click the month or the year in the header for a quick pick.
    </p>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .out { margin-left: 0.75rem; color: var(--tng-text-muted); }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class DatepickerPage {
  protected date: Date | null = null;
  protected range: [Date | null, Date | null] | null = null;
  protected limited: Date | null = null;
  protected inline: Date | null = new Date();
  protected readonly min = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 10);
    return d;
  })();
  protected readonly max = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d;
  })();

  protected readonly singleCode = `<tng-datepicker [(ngModel)]="date" placeholder="mm/dd/yyyy" />`;
  protected readonly rangeCode = `<tng-datepicker selectionMode="range" [(ngModel)]="range" />`;
  protected readonly limitCode = `<tng-datepicker [(ngModel)]="d" [min]="min" [max]="max"
  [disabledDays]="[0, 6]" [weekStart]="1" />`;
  protected stamp: Date | null = null;
  protected stamp12: Date | null = new Date(2025, 5, 12, 15, 30, 0);
  protected clock: Date | null = null;
  protected readonly timeCode = `<tng-datepicker showTime [(ngModel)]="stamp" />`;
  protected readonly time12Code = `<tng-datepicker showTime showSeconds [hourFormat]="12"
  [stepMinute]="5" [(ngModel)]="stamp" />`;
  protected readonly timeOnlyCode = `<tng-datepicker timeOnly [hourFormat]="12" [(ngModel)]="clock" />`;
  protected readonly inlineCode = `<tng-datepicker [inline]="true" locale="de-DE" [(ngModel)]="d" />`;
}
