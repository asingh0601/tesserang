import { Component, signal } from '@angular/core';
import { TngRangeCalendar, TngRangeCalendarValue, TngRangeDayRule } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './range-calendar-page.en.json';

registerEn('range-calendar', en);

@Component({
  imports: [TngRangeCalendar, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'range-calendar.title' | t }}</h1>
    <p class="lead">{{ 'range-calendar.lead' | t }}</p>

    <h2>{{ 'range-calendar.basic.heading' | t }}</h2>
    <web-demo [title]="'range-calendar.basic.demo' | t" [code]="basicCode">
      <div class="box">
        <tng-range-calendar [(value)]="stay" [months]="2" [minRange]="2" [maxRange]="14" (rangeSelect)="picked.set($event[0].toDateString() + ' - ' + $event[1].toDateString())" />
        <p class="note" aria-live="polite">{{ 'range-calendar.basic.picked' | t: { range: picked() || '-' } }}</p>
      </div>
    </web-demo>

    <h2>{{ 'range-calendar.rules.heading' | t }}</h2>
    <p [tHtml]="'range-calendar.rules.intro'"></p>
    <web-demo [title]="'range-calendar.rules.demo' | t" [code]="rulesCode" [ts]="rulesTs">
      <div class="box">
        <tng-range-calendar [(value)]="stay2" [months]="1" [dayRules]="rules" [min]="today" [minRange]="1">
          <ng-template #day let-d let-ctx="ctx">
            <span class="num">{{ ctx.day }}</span>
            @if (!ctx.disabled) {
              <small class="price">{{ price(d) }}</small>
            }
          </ng-template>
        </tng-range-calendar>
      </div>
    </web-demo>

    <h2>{{ 'range-calendar.api.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'range-calendar.api.value'"></li>
      <li [tHtml]="'range-calendar.api.limits'"></li>
      <li [tHtml]="'range-calendar.api.rules'"></li>
      <li [tHtml]="'range-calendar.api.events'"></li>
      <li [tHtml]="'range-calendar.api.labels'"></li>
    </ul>

    <h2>{{ 'range-calendar.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'range-calendar.a11y.keys'"></li>
      <li>{{ 'range-calendar.a11y.names' | t }}</li>
      <li>{{ 'range-calendar.a11y.live' | t }}</li>
      <li>{{ 'range-calendar.a11y.dark' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .box { width: 100%; min-width: 0; }
    .note { color: var(--tng-text-muted); margin: 0.5rem 0 0; }
    .num { display: block; }
    .price { display: block; font-size: 0.65rem; color: var(--tng-text-muted); }
  `,
})
export class RangeCalendarPage {
  protected readonly stay = signal<TngRangeCalendarValue>([null, null]);
  protected readonly stay2 = signal<TngRangeCalendarValue>([null, null]);
  protected readonly picked = signal('');
  protected readonly today = new Date();

  /** Every seventh day is booked, every fifth day cannot start a stay. */
  protected readonly rules = (d: Date): TngRangeDayRule | null => {
    if (d.getDate() % 7 === 0) return { disabled: true, reason: 'Booked' };
    if (d.getDate() % 5 === 0) return { noStart: true, reason: 'No arrivals' };
    return null;
  };

  protected price(d: Date): string {
    return '$' + (80 + (d.getDay() === 5 || d.getDay() === 6 ? 30 : 0));
  }

  protected readonly basicCode = `<tng-range-calendar [(value)]="stay" [months]="2" [minRange]="2" [maxRange]="14"
  (rangeSelect)="onPick($event)" />`;
  protected readonly rulesCode = `<tng-range-calendar [(value)]="stay" [months]="1" [dayRules]="rules" [min]="today">
  <ng-template #day let-d let-ctx="ctx">
    <span>{{ ctx.day }}</span>
    @if (!ctx.disabled) { <small>{{ price(d) }}</small> }
  </ng-template>
</tng-range-calendar>`;
  protected readonly rulesTs = `import { Component, signal } from '@angular/core';
import { TngRangeCalendar, TngRangeCalendarValue, TngRangeDayRule } from 'tesserang';

@Component({ imports: [TngRangeCalendar], template: '...' })
export class Stay {
  stay = signal<TngRangeCalendarValue>([null, null]);
  today = new Date();
  rules = (d: Date): TngRangeDayRule | null =>
    d.getDate() % 7 === 0 ? { disabled: true, reason: 'Booked' } : d.getDate() % 5 === 0 ? { noStart: true } : null;
  price = (d: Date) => '$' + (d.getDay() > 4 ? 110 : 80);
}`;
}
