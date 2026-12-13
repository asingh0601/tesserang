import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngDateRangeSlider, TngRangeValue } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngDateRangeSlider, FormsModule, DemoBlock],
  template: `
    <h1>Range slider</h1>
    <p class="lead">
      A two-handle slider for a range of numbers, dates or times of day. It works with <code>ngModel</code>, reactive forms and
      <code>[(value)]</code>, shows a tooltip while dragging, and every handle is a proper slider for keyboard and screen reader users.
    </p>

    <web-demo title="Numbers with a histogram" [code]="numberCode" [ts]="numberTs">
      <div class="box">
        <tng-date-range-slider [(value)]="price" [min]="0" [max]="500" [step]="10" [histogram]="histogram" [format]="euro" [ticks]="6" ariaLabel="Price" />
      </div>
      <p class="muted">Price: <code>{{ price() }}</code></p>
    </web-demo>

    <web-demo title="Dates (step in days)" [code]="dateCode" [ts]="dateTs">
      <div class="box">
        <tng-date-range-slider type="date" [(value)]="stay" min="2027-03-01" max="2027-03-31" [ticks]="['2027-03-01', '2027-03-15', '2027-03-31']" [minGap]="2" ariaLabel="Stay" fromLabel="check-in" toLabel="check-out" />
      </div>
      <p class="muted">Stay: <code>{{ stayText() }}</code> (minimum two days apart)</p>
    </web-demo>

    <web-demo title="Time of day, pushable handles" [code]="timeCode" [ts]="timeTs">
      <div class="box">
        <tng-date-range-slider type="time" [(value)]="hours" min="06:00" max="22:00" [step]="15" [minGap]="30" [pushable]="true" [ticks]="5" ariaLabel="Opening hours" />
      </div>
      <p class="muted">Hours: <code>{{ hours() }}</code>. Drag one handle into the other and it pushes it along, keeping 30 minutes between them.</p>
    </web-demo>

    <web-demo title="Forms, disabled and invalid" [code]="formCode" [ts]="formTs">
      <div class="box" style="display: grid; gap: 1.5rem">
        <tng-date-range-slider [(ngModel)]="model" [min]="0" [max]="100" ariaLabel="Score" />
        <tng-date-range-slider [ngModel]="[20, 60]" [disabled]="true" ariaLabel="Disabled" />
        <tng-date-range-slider [ngModel]="[10, 90]" [invalid]="true" ariaLabel="Invalid" />
      </div>
      <p class="muted">ngModel: <code>{{ model }}</code></p>
    </web-demo>

    <web-demo title="Right to left" [code]="rtlCode">
      <div class="box" dir="rtl">
        <tng-date-range-slider [ngModel]="[25, 75]" [ticks]="3" ariaLabel="النطاق" />
      </div>
    </web-demo>

    <h2>Keyboard and accessibility</h2>
    <ul>
      <li>Each handle is <code>role="slider"</code> with <code>aria-valuemin</code>, <code>aria-valuemax</code> and <code>aria-valuenow</code>; <code>aria-valuetext</code> is the formatted value ("Mar 15, 2027", "09:30"). The limits of a handle account for <code>minGap</code>.</li>
      <li>Arrow keys step, PageUp and PageDown step ten times (<code>pageSteps</code>), Home and End jump to the ends. In right-to-left layouts the left and right arrows swap; Up and Down always increase and decrease.</li>
      <li>Dragging uses pointer capture, so it keeps working outside the track and on touch screens. Clicking the track moves the nearest handle.</li>
      <li>Dates are counted in local calendar days, so a daylight-saving change never shifts a step. A <code>type="date"</code> slider emits <code>Date</code>s at local midnight, a <code>type="time"</code> slider emits <code>HH:mm</code> strings.</li>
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
