import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngDateRangeSlider, TngRangeValue } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './date-range-slider-page.en.json';

registerEn('date-range-slider', en);

@Component({
  imports: [TngDateRangeSlider, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'date-range-slider.title' | t }}</h1>
    <p class="lead" [tHtml]="'date-range-slider.lead'"></p>

    <web-demo [title]="'date-range-slider.numbers.title' | t" [code]="numberCode" [ts]="numberTs">
      <div class="box">
        <tng-date-range-slider [(value)]="price" [min]="0" [max]="500" [step]="10" [histogram]="histogram" [format]="euro" [ticks]="6" ariaLabel="Price" />
      </div>
      <p class="muted">{{ 'date-range-slider.numbers.price' | t }} <code>{{ price() }}</code></p>
    </web-demo>

    <web-demo [title]="'date-range-slider.dates.title' | t" [code]="dateCode" [ts]="dateTs">
      <div class="box">
        <tng-date-range-slider type="date" [(value)]="stay" min="2027-03-01" max="2027-03-31" [ticks]="['2027-03-01', '2027-03-15', '2027-03-31']" [minGap]="2" ariaLabel="Stay" fromLabel="check-in" toLabel="check-out" />
      </div>
      <p class="muted">{{ 'date-range-slider.dates.stay' | t }} <code>{{ stayText() }}</code> {{ 'date-range-slider.dates.gap' | t }}</p>
    </web-demo>

    <web-demo [title]="'date-range-slider.time.title' | t" [code]="timeCode" [ts]="timeTs">
      <div class="box">
        <tng-date-range-slider type="time" [(value)]="hours" min="06:00" max="22:00" [step]="15" [minGap]="30" [pushable]="true" [ticks]="5" ariaLabel="Opening hours" />
      </div>
      <p class="muted">{{ 'date-range-slider.time.hours' | t }} <code>{{ hours() }}</code>. {{ 'date-range-slider.time.hint' | t }}</p>
    </web-demo>

    <web-demo [title]="'date-range-slider.forms.title' | t" [code]="formCode" [ts]="formTs">
      <div class="box" style="display: grid; gap: 1.5rem">
        <tng-date-range-slider [(ngModel)]="model" [min]="0" [max]="100" ariaLabel="Score" />
        <tng-date-range-slider [ngModel]="[20, 60]" [disabled]="true" ariaLabel="Disabled" />
        <tng-date-range-slider [ngModel]="[10, 90]" [invalid]="true" ariaLabel="Invalid" />
      </div>
      <p class="muted">ngModel: <code>{{ model }}</code></p>
    </web-demo>

    <web-demo [title]="'date-range-slider.rtl.title' | t" [code]="rtlCode">
      <div class="box" dir="rtl">
        <tng-date-range-slider [ngModel]="[25, 75]" [ticks]="3" ariaLabel="النطاق" />
      </div>
    </web-demo>

    <h2>{{ 'date-range-slider.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'date-range-slider.a11y.roles'"></li>
      <li [tHtml]="'date-range-slider.a11y.keys'"></li>
      <li>{{ 'date-range-slider.a11y.pointer' | t }}</li>
      <li [tHtml]="'date-range-slider.a11y.dates'"></li>
    </ul>
  `,
  styles: `
    .box {
      width: 100%;
      max-width: 34rem;
      padding: 0.5rem 0 0.75rem;
    }
  `,
})
export class DateRangeSliderPage {
  protected readonly price = signal<TngRangeValue | null>([120, 340]);
  protected readonly stay = signal<TngRangeValue | null>(['2027-03-08', '2027-03-14']);
  protected readonly hours = signal<TngRangeValue | null>(['09:00', '17:30']);
  protected model: TngRangeValue | null = [30, 70];
  protected readonly histogram = [2, 5, 9, 14, 22, 31, 38, 33, 27, 21, 15, 12, 8, 6, 4, 3, 2, 1, 1, 1, 0, 1, 0, 0, 1];
  protected readonly euro = (v: number | Date | string) => `€${v}`;

  protected stayText(): string {
    const v = this.stay();
    if (!v) return '–';
    return v.map((d) => (d instanceof Date ? d.toDateString() : String(d))).join(' to ');
  }

  protected readonly numberCode = `<tng-date-range-slider [(value)]="price" [min]="0" [max]="500" [step]="10"
  [histogram]="histogram" [format]="euro" [ticks]="6" ariaLabel="Price" />`;
  protected readonly numberTs = `price = signal<[number, number] | null>([120, 340]);
histogram = [2, 5, 9, 14, 22, 31, 38, 33, 27, 21, 15, 12, 8, 6, 4, 3, 2, 1, 1, 1, 0, 1, 0, 0, 1];
euro = (v: number | Date | string) => \`€\${v}\`;`;
  protected readonly dateCode = `<tng-date-range-slider type="date" [(value)]="stay" min="2027-03-01" max="2027-03-31"
  [ticks]="['2027-03-01', '2027-03-15', '2027-03-31']" [minGap]="2"
  ariaLabel="Stay" fromLabel="check-in" toLabel="check-out" />`;
  protected readonly dateTs = `// Values may be Date objects or YYYY-MM-DD strings; the slider emits Dates (local midnight).
stay = signal<[Date | string, Date | string] | null>(['2027-03-08', '2027-03-14']);`;
  protected readonly timeCode = `<tng-date-range-slider type="time" [(value)]="hours" min="06:00" max="22:00"
  [step]="15" [minGap]="30" [pushable]="true" [ticks]="5" ariaLabel="Opening hours" />`;
  protected readonly timeTs = `hours = signal<[string, string] | null>(['09:00', '17:30']);   // HH:mm, step is in minutes`;
  protected readonly formCode = `<tng-date-range-slider [(ngModel)]="model" [min]="0" [max]="100" ariaLabel="Score" />
<tng-date-range-slider [ngModel]="[20, 60]" [disabled]="true" ariaLabel="Disabled" />
<tng-date-range-slider [ngModel]="[10, 90]" [invalid]="true" ariaLabel="Invalid" />`;
  protected readonly formTs = `model: [number, number] | null = [30, 70];`;
  protected readonly rtlCode = `<div dir="rtl">
  <tng-date-range-slider [ngModel]="[25, 75]" [ticks]="3" ariaLabel="النطاق" />
</div>`;
}
