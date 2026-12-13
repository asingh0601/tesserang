import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngKnob, TngRating, TngSlider, TngToggleButton } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngSlider, TngRating, TngKnob, TngToggleButton, FormsModule, DemoBlock],
  template: `
    <h1>Slider, rating, knob and toggle button</h1>
    <p class="lead">
      Value pickers that work with <code>ngModel</code> and reactive forms. All of them are keyboard operable and expose
      their value to assistive technology (<code>role="slider"</code> or <code>aria-pressed</code>).
    </p>

    <web-demo title="Slider" [code]="sliderCode">
      <div style="max-width: 22rem; display: grid; gap: 1.25rem">
        <tng-slider [(ngModel)]="volume" ariaLabel="Volume" [fluid]="true" />
        <tng-slider [(ngModel)]="step" [min]="0" [max]="1" [step]="0.1" ariaLabel="Opacity" [fluid]="true" />
        <tng-slider [(ngModel)]="span" [range]="true" ariaLabel="Price" [fluid]="true" />
        <tng-slider [ngModel]="30" [disabled]="true" [fluid]="true" ariaLabel="Disabled" />
      </div>
      <p class="muted">Volume <code>{{ volume() }}</code> · opacity <code>{{ step() }}</code> · range <code>{{ span() }}</code></p>
      <div style="display: flex; gap: 2rem; align-items: flex-start">
        <tng-slider [(ngModel)]="vertical" [vertical]="true" ariaLabel="Vertical" />
        <p class="muted">Vertical: <code>{{ vertical() }}</code></p>
      </div>
    </web-demo>

    <web-demo title="Rating" [code]="ratingCode">
      <tng-rating [(ngModel)]="stars" />
      <tng-rating [(ngModel)]="half" [allowHalf]="true" [showClear]="true" />
      <tng-rating [ngModel]="4" [readonly]="true" />
      <tng-rating [ngModel]="2" [stars]="10" [disabled]="true" />
      <p class="muted">Stars <code>{{ stars() }}</code> · half <code>{{ half() }}</code></p>
    </web-demo>

    <web-demo title="Knob" [code]="knobCode">
      <tng-knob [(ngModel)]="knob" />
      <tng-knob [(ngModel)]="temp" [min]="-20" [max]="40" [size]="120" valueTemplate="{value}°C" />
      <tng-knob [ngModel]="35" [readonly]="true" [size]="80" [showValue]="false" />
      <p class="muted">Drag around the ring or use the arrow keys. <code>{{ knob() }}</code> · <code>{{ temp() }}</code></p>
    </web-demo>

    <web-demo title="Toggle button" [code]="toggleCode">
      <tng-toggle-button [(ngModel)]="on" onLabel="Subscribed" offLabel="Subscribe" onIcon="check" offIcon="bell" />
      <tng-toggle-button [(ngModel)]="grid" onLabel="Grid" offLabel="List" onIcon="grid" offIcon="menu" />
      <tng-toggle-button [ngModel]="false" offLabel="Disabled" [disabled]="true" />
      <p class="muted">Subscribed: <code>{{ on() }}</code> · grid: <code>{{ grid() }}</code></p>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Applies to</th></tr></thead>
      <tbody>
        <tr><td>min, max, step</td><td>number</td><td>slider, knob</td></tr>
        <tr><td>range, vertical, fluid</td><td>boolean</td><td>slider</td></tr>
        <tr><td>stars, allowHalf, showClear, clearLabel</td><td>number, boolean, string</td><td>rating</td></tr>
        <tr><td>size, strokeWidth, showValue, valueTemplate, valueColor</td><td>number, string</td><td>knob</td></tr>
        <tr><td>onLabel, offLabel, onIcon, offIcon, size, fluid</td><td>string, 'small' | 'large'</td><td>toggle-button</td></tr>
        <tr><td>readonly</td><td>boolean</td><td>rating, knob</td></tr>
        <tr><td>disabled, invalid, ariaLabel</td><td></td><td>all</td></tr>
        <tr><td>(sliding) (changed)</td><td>TngSliderChange</td><td>slider (sliding fires while dragging)</td></tr>
        <tr><td>(changed)</td><td>TngRatingChange, TngKnobChange, TngToggleButtonChange</td><td>rating, knob, toggle-button</td></tr>
      </tbody>
    </table>
    <p>The model is a <code>number</code> (slider, rating, knob), a <code>[number, number]</code> for a range slider and a <code>boolean</code> for the toggle button.</p>
  `,
})
export class SliderPage {
  protected readonly volume = signal(40);
  protected readonly step = signal(0.5);
  protected readonly span = signal<[number, number]>([20, 70]);
  protected readonly vertical = signal(60);
  protected readonly stars = signal(3);
  protected readonly half = signal(2.5);
  protected readonly knob = signal(65);
  protected readonly temp = signal(18);
  protected readonly on = signal(false);
  protected readonly grid = signal(true);

  protected readonly sliderCode = `<tng-slider [(ngModel)]="volume" ariaLabel="Volume" [fluid]="true" />
<tng-slider [(ngModel)]="opacity" [min]="0" [max]="1" [step]="0.1" />
<tng-slider [(ngModel)]="span" [range]="true" />   <!-- span: [number, number] -->
<tng-slider [(ngModel)]="level" [vertical]="true" />`;
  protected readonly ratingCode = `<tng-rating [(ngModel)]="stars" />
<tng-rating [(ngModel)]="score" [allowHalf]="true" [showClear]="true" />
<tng-rating [ngModel]="4" [readonly]="true" />`;
  protected readonly knobCode = `<tng-knob [(ngModel)]="level" />
<tng-knob [(ngModel)]="temp" [min]="-20" [max]="40" [size]="120" valueTemplate="{value}°C" />`;
  protected readonly toggleCode = `<tng-toggle-button [(ngModel)]="on" onLabel="Subscribed" offLabel="Subscribe" onIcon="check" offIcon="bell" />`;
}
