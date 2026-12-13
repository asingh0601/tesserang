import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngDatepicker } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './datepicker-page.en.json';

registerEn('datepicker', en);

@Component({
  imports: [TngDatepicker, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'datepicker.title' | t }}</h1>
    <p class="lead" [tHtml]="'datepicker.lead'"></p>

    <web-demo [title]="'datepicker.demos.single' | t" [code]="singleCode">
      <tng-datepicker [(ngModel)]="date" placeholder="mm/dd/yyyy" ariaLabel="Date" />
      <span class="out">{{ date ? date.toDateString() : ('datepicker.noDate' | t) }}</span>
    </web-demo>

    <web-demo [title]="'datepicker.demos.range' | t" [code]="rangeCode">
      <tng-datepicker selectionMode="range" [(ngModel)]="range" placeholder="Start - end" ariaLabel="Date range" />
    </web-demo>

    <web-demo [title]="'datepicker.demos.limits' | t" [code]="limitCode">
      <tng-datepicker [(ngModel)]="limited" [min]="min" [max]="max" [disabledDays]="[0, 6]" [weekStart]="1" ariaLabel="Weekday" />
    </web-demo>

    <web-demo [title]="'datepicker.demos.inline' | t" [code]="inlineCode">
      <tng-datepicker [inline]="true" locale="de-DE" [(ngModel)]="inline" />
    </web-demo>


    <h2>{{ 'datepicker.dateTime.heading' | t }}</h2>
    <p class="muted" [tHtml]="'datepicker.dateTime.intro'"></p>

    <web-demo [title]="'datepicker.demos.time24' | t" [code]="timeCode">
      <tng-datepicker showTime [(ngModel)]="stamp" placeholder="mm/dd/yyyy hh:mm" ariaLabel="Date and time" />
      <span class="out">{{ stamp ? stamp.toLocaleString() : ('datepicker.noValue' | t) }}</span>
    </web-demo>

    <web-demo [title]="'datepicker.demos.time12' | t" [code]="time12Code">
      <tng-datepicker showTime showSeconds [hourFormat]="12" [stepMinute]="5" [(ngModel)]="stamp12" ariaLabel="Appointment" />
    </web-demo>

    <web-demo [title]="'datepicker.demos.timeOnly' | t" [code]="timeOnlyCode">
      <tng-datepicker timeOnly [hourFormat]="12" [(ngModel)]="clock" placeholder="hh:mm" ariaLabel="Time" />
    </web-demo>

    <p class="muted" [tHtml]="'datepicker.footer'"></p>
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
