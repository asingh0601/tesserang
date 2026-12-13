import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngKnob, TngRating, TngSlider, TngToggleButton } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './slider-page.en.json';

registerEn('slider', en);

@Component({
  imports: [TngSlider, TngRating, TngKnob, TngToggleButton, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'slider.title' | t }}</h1>
    <p class="lead" [tHtml]="'slider.lead'"></p>

    <web-demo [title]="'slider.demos.slider.title' | t" [code]="sliderCode">
      <div style="max-width: 22rem; display: grid; gap: 1.25rem">
        <tng-slider [(ngModel)]="volume" ariaLabel="Volume" [fluid]="true" />
        <tng-slider [(ngModel)]="step" [min]="0" [max]="1" [step]="0.1" ariaLabel="Opacity" [fluid]="true" />
        <tng-slider [(ngModel)]="span" [range]="true" ariaLabel="Price" [fluid]="true" />
        <tng-slider [ngModel]="30" [disabled]="true" [fluid]="true" ariaLabel="Disabled" />
      </div>
      <p class="muted">{{ 'slider.demos.slider.volume' | t }} <code>{{ volume() }}</code> · {{ 'slider.demos.slider.opacity' | t }} <code>{{ step() }}</code> · {{ 'slider.demos.slider.range' | t }} <code>{{ span() }}</code></p>
      <div style="display: flex; gap: 2rem; align-items: flex-start">
        <tng-slider [(ngModel)]="vertical" [vertical]="true" ariaLabel="Vertical" />
        <p class="muted">{{ 'slider.demos.slider.vertical' | t }} <code>{{ vertical() }}</code></p>
      </div>
    </web-demo>

    <web-demo [title]="'slider.demos.rating.title' | t" [code]="ratingCode">
      <tng-rating [(ngModel)]="stars" />
      <tng-rating [(ngModel)]="half" [allowHalf]="true" [showClear]="true" />
      <tng-rating [ngModel]="4" [readonly]="true" />
      <tng-rating [ngModel]="2" [stars]="10" [disabled]="true" />
      <p class="muted">{{ 'slider.demos.rating.stars' | t }} <code>{{ stars() }}</code> · {{ 'slider.demos.rating.half' | t }} <code>{{ half() }}</code></p>
    </web-demo>

    <web-demo [title]="'slider.demos.knob.title' | t" [code]="knobCode">
      <tng-knob ariaLabel="Level" [(ngModel)]="knob" />
      <tng-knob ariaLabel="Temperature" [(ngModel)]="temp" [min]="-20" [max]="40" [size]="120" valueTemplate="{value}°C" />
      <tng-knob ariaLabel="Read-only level" [ngModel]="35" [readonly]="true" [size]="80" [showValue]="false" />
      <p class="muted">{{ 'slider.demos.knob.hint' | t }} <code>{{ knob() }}</code> · <code>{{ temp() }}</code></p>
    </web-demo>

    <web-demo [title]="'slider.demos.toggle.title' | t" [code]="toggleCode">
      <tng-toggle-button [(ngModel)]="on" onLabel="Subscribed" offLabel="Subscribe" onIcon="check" offIcon="bell" />
      <tng-toggle-button [(ngModel)]="grid" onLabel="Grid" offLabel="List" onIcon="grid" offIcon="menu" />
      <tng-toggle-button [ngModel]="false" offLabel="Disabled" [disabled]="true" />
      <p class="muted">{{ 'slider.demos.toggle.subscribed' | t }} <code>{{ on() }}</code> · {{ 'slider.demos.toggle.grid' | t }} <code>{{ grid() }}</code></p>
    </web-demo>


    <p [tHtml]="'slider.model'"></p>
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
