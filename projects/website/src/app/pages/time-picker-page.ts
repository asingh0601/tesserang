import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngTimePicker } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './time-picker-page.en.json';

registerEn('time-picker', en);

@Component({
  imports: [TngTimePicker, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'time-picker.title' | t }}</h1>
    <p class="lead" [tHtml]="'time-picker.lead'"></p>

    <h2>{{ 'time-picker.value.heading' | t }}</h2>
    <p [tHtml]="'time-picker.value.text'"></p>

    <web-demo [title]="'time-picker.basic.title' | t" [code]="basicCode">
      <tng-time-picker [(ngModel)]="time" placeholder="Pick a time" ariaLabel="Meeting time" />
      <span class="out">{{ time ? time.toLocaleTimeString() : ('time-picker.basic.none' | t) }}</span>
    </web-demo>

    <web-demo [title]="'time-picker.twelve.title' | t" [code]="twelveCode">
      <tng-time-picker [(ngModel)]="time12" [hourFormat]="12" showSeconds ariaLabel="Alarm" />
    </web-demo>

    <web-demo [title]="'time-picker.string.title' | t" [code]="stringCode">
      <tng-time-picker [(ngModel)]="start" valueType="string" [stepMinute]="15" min="09:00" max="17:30" ariaLabel="Start" />
      <span class="out">{{ 'time-picker.string.value' | t }} {{ start ?? 'null' }}</span>
    </web-demo>

    <web-demo [title]="'time-picker.inline.title' | t" [code]="inlineCode">
      <tng-time-picker inline [hourFormat]="12" [(ngModel)]="inlineTime" ariaLabel="Time" />
    </web-demo>

    <web-demo [title]="'time-picker.states.title' | t" [code]="statesCode">
      <tng-time-picker size="small" ariaLabel="Small" placeholder="Small" />
      <tng-time-picker ariaLabel="Medium" placeholder="Medium" />
      <tng-time-picker size="large" ariaLabel="Large" placeholder="Large" />
      <tng-time-picker invalid ariaLabel="Invalid" placeholder="Invalid" />
      <tng-time-picker disabled ariaLabel="Disabled" placeholder="Disabled" />
    </web-demo>

    <h2>{{ 'time-picker.typing.heading' | t }}</h2>
    <p [tHtml]="'time-picker.typing.text'"></p>

    <h2>{{ 'time-picker.a11y.heading' | t }}</h2>
    <ul>
      <li>{{ 'time-picker.a11y.combobox' | t }}</li>
      <li [tHtml]="'time-picker.a11y.spinbutton'"></li>
      <li>{{ 'time-picker.a11y.close' | t }}</li>
      <li>{{ 'time-picker.a11y.texts' | t }}</li>
    </ul>

    <p class="muted" [tHtml]="'time-picker.datepicker'"></p>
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
