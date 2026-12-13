import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngTimePicker } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngTimePicker, FormsModule, DemoBlock],
  template: `
    <h1>Time picker</h1>
    <p class="lead">
      Hours, minutes and optional seconds, on a 12 or 24 hour clock. Type a time or use the spinner columns in a popup
      or inline. Works with <code>ngModel</code>, reactive forms and Signal Forms.
    </p>

    <h2>Value</h2>
    <p>
      By default the value is a <code>Date</code> and only its time is used. The picker keeps the date part of the last
      <code>Date</code> it was given (otherwise today's), so you can bind a full date and time. Set
      <code>valueType="string"</code> to bind a 24 hour string, <code>'HH:mm'</code> or <code>'HH:mm:ss'</code> with
      <code>showSeconds</code>, which is easy to store and send.
    </p>

    <web-demo title="Basic" [code]="basicCode">
      <tng-time-picker [(ngModel)]="time" placeholder="Pick a time" ariaLabel="Meeting time" />
      <span class="out">{{ time ? time.toLocaleTimeString() : 'No time' }}</span>
    </web-demo>

    <web-demo title="12 hour clock with seconds" [code]="twelveCode">
      <tng-time-picker [(ngModel)]="time12" [hourFormat]="12" showSeconds ariaLabel="Alarm" />
    </web-demo>

    <web-demo title="String value, 15 minute steps, office hours" [code]="stringCode">
      <tng-time-picker [(ngModel)]="start" valueType="string" [stepMinute]="15" min="09:00" max="17:30" ariaLabel="Start" />
      <span class="out">Value: {{ start ?? 'null' }}</span>
    </web-demo>

    <web-demo title="Inline" [code]="inlineCode">
      <tng-time-picker inline [hourFormat]="12" [(ngModel)]="inlineTime" ariaLabel="Time" />
    </web-demo>

    <web-demo title="Sizes and states" [code]="statesCode">
      <tng-time-picker size="small" ariaLabel="Small" placeholder="Small" />
      <tng-time-picker ariaLabel="Medium" placeholder="Medium" />
      <tng-time-picker size="large" ariaLabel="Large" placeholder="Large" />
      <tng-time-picker invalid ariaLabel="Invalid" placeholder="Invalid" />
      <tng-time-picker disabled ariaLabel="Disabled" placeholder="Disabled" />
    </web-demo>

    <h2>Typing</h2>
    <p>
      The field parses leniently: <code>14:05</code>, <code>9:30 pm</code>, <code>930pm</code>, <code>0930</code>,
      <code>9</code> and <code>12am</code> all work. Text that is not a time is dropped and the last value comes back.
      Times outside <code>min</code> and <code>max</code> are moved to the nearest allowed time.
    </p>

    <h2>Keyboard and accessibility</h2>
    <ul>
      <li>The field is a combobox. Click it, press the arrow down key or use the clock button to open the spinner.</li>
      <li>
        Each column is a <code>spinbutton</code>. Up and Down change it by its step, Page Up and Page Down by a bigger step,
        Home and End jump to the limits, digits type a value, <kbd>A</kbd> and <kbd>P</kbd> set AM and PM. Left and Right move
        between columns. Minutes wrap without changing the hour.
      </li>
      <li>Enter and Escape close the popup and return focus to the field. Tab leaving the popup closes it.</li>
      <li>Every text, including the column names and AM/PM, is an input so it can be translated.</li>
    </ul>

    <p class="muted">
      For a date with a time use the datepicker with <code>showTime</code>; it uses the same spinner.
    </p>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .out { margin-left: 0.75rem; color: var(--tng-text-muted); }
    kbd { padding: 0 0.3rem; border: 1px solid var(--tng-border); border-radius: 4px; font-size: 0.85em; }
  `,
})
export class TimePickerPage {
  protected time: Date | null = null;
  protected time12: Date | null = new Date(2025, 0, 1, 7, 30, 0);
  protected start: string | null = '09:30';
  protected inlineTime: Date | null = new Date(2025, 0, 1, 14, 15, 0);

  protected readonly basicCode = `<tng-time-picker [(ngModel)]="time" placeholder="Pick a time" />`;
  protected readonly twelveCode = `<tng-time-picker [(ngModel)]="time" [hourFormat]="12" showSeconds />`;
  protected readonly stringCode = `<tng-time-picker [(ngModel)]="start" valueType="string"
  [stepMinute]="15" min="09:00" max="17:30" />`;
  protected readonly inlineCode = `<tng-time-picker inline [hourFormat]="12" [(ngModel)]="time" />`;
  protected readonly statesCode = `<tng-time-picker size="small" />
<tng-time-picker />
<tng-time-picker size="large" />
<tng-time-picker invalid />
<tng-time-picker disabled />`;
}
