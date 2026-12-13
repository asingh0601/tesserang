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

    <h2>API</h2>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>selectionMode</td><td>'single' | 'range'</td><td>'single'</td></tr>
        <tr><td>inline</td><td>boolean</td><td>false</td></tr>
        <tr><td>min / max</td><td>Date</td><td>-</td></tr>
        <tr><td>disabledDates / disabledDays</td><td>Date[] / number[] (0 = Sunday)</td><td>[]</td></tr>
        <tr><td>weekStart</td><td>0-6</td><td>locale default</td></tr>
        <tr><td>locale, format</td><td>string, Intl.DateTimeFormatOptions</td><td>app locale, 2-digit numeric</td></tr>
        <tr><td>placeholder, ariaLabel, inputId</td><td>string</td><td>-</td></tr>
        <tr><td>disabled, invalid, fluid</td><td>boolean</td><td>false</td></tr>
        <tr><td>showToday / showClear</td><td>boolean</td><td>true</td></tr>
        <tr><td>todayLabel, clearLabel, prevLabel, nextLabel, toggleLabel</td><td>string</td><td>English</td></tr>
      </tbody>
    </table>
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
  protected readonly inlineCode = `<tng-datepicker [inline]="true" locale="de-DE" [(ngModel)]="d" />`;
}
