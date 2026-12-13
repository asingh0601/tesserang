import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { TngCheckbox, TngRating, TngSelectButton, TngSlider, TngToggleSwitch } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './forms-integration-page.en.json';

registerEn('forms', en);

/** The same controls bound three ways: ngModel, reactive forms and Signal Forms. */
@Component({
  imports: [JsonPipe, FormsModule, ReactiveFormsModule, FormField, TngCheckbox, TngRating, TngSelectButton, TngSlider, TngToggleSwitch, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'forms.title' | t }}</h1>
    <p class="lead" [tHtml]="'forms.lead'"></p>

    <h2>{{ 'forms.signalForms' | t }}</h2>
    <web-demo title="formField" [code]="signalCode" [ts]="signalTs">
      <div class="stack">
        <label class="item"><tng-checkbox [binary]="true" [formField]="sf.agree" /> {{ 'forms.agree' | t }}</label>
        <label class="item"><tng-toggle-switch [formField]="sf.alerts" /> {{ 'forms.alerts' | t }}</label>
        <tng-slider [formField]="sf.volume" [ariaLabel]="'forms.volume' | t" [fluid]="true" />
        <tng-rating [formField]="sf.stars" />
        <tng-select-button [ariaLabel]="'forms.size' | t" [formField]="sf.size" [options]="sizes" />
      </div>
      <pre class="muted" id="sf-out">{{ sfModel() | json }}</pre>
    </web-demo>

    <h2>{{ 'forms.reactiveForms' | t }}</h2>
    <web-demo title="formControl" [code]="reactiveCode">
      <div class="stack" [formGroup]="rf">
        <label class="item"><tng-checkbox [binary]="true" formControlName="agree" /> {{ 'forms.agree' | t }}</label>
        <label class="item"><tng-toggle-switch formControlName="alerts" /> {{ 'forms.alerts' | t }}</label>
        <tng-slider formControlName="volume" [ariaLabel]="'forms.volume' | t" [fluid]="true" />
        <tng-rating formControlName="stars" />
        <tng-select-button [ariaLabel]="'forms.size' | t" formControlName="size" [options]="sizes" />
      </div>
      <pre class="muted" id="rf-out">{{ rf.value | json }}</pre>
    </web-demo>

    <h2>ngModel</h2>
    <web-demo title="ngModel" [code]="modelCode">
      <div class="stack">
        <label class="item"><tng-checkbox [binary]="true" [(ngModel)]="m.agree" /> {{ 'forms.agree' | t }}</label>
        <label class="item"><tng-toggle-switch [(ngModel)]="m.alerts" /> {{ 'forms.alerts' | t }}</label>
        <tng-slider [(ngModel)]="m.volume" [ariaLabel]="'forms.volume' | t" [fluid]="true" />
        <tng-rating [(ngModel)]="m.stars" />
        <tng-select-button [ariaLabel]="'forms.size' | t" [(ngModel)]="m.size" [options]="sizes" />
      </div>
      <pre class="muted" id="m-out">{{ m | json }}</pre>
    </web-demo>
  `,
  styles: `
    .stack { display: flex; flex-direction: column; gap: 1rem; width: 100%; max-width: 24rem; }
    pre { margin: 0; font-size: 0.8rem; }
  `,
})
export class FormsIntegrationPage {
  protected readonly sizes = ['S', 'M', 'L'];

  protected readonly sfModel = signal({ agree: false, alerts: true, volume: 40, stars: 3, size: 'M' });
  protected readonly sf = form(this.sfModel);

  protected readonly rf = new FormGroup({
    agree: new FormControl(false),
    alerts: new FormControl(true),
    volume: new FormControl(40),
    stars: new FormControl(3),
    size: new FormControl('M'),
  });

  protected readonly m = { agree: false, alerts: true, volume: 40, stars: 3, size: 'M' };

  protected readonly signalCode = `<tng-checkbox [binary]="true" [formField]="f.agree" />
<tng-toggle-switch [formField]="f.alerts" />
<tng-slider [formField]="f.volume" />
<tng-rating [formField]="f.stars" />
<tng-select-button [formField]="f.size" [options]="['S', 'M', 'L']" />`;

  protected readonly signalTs = `import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { TngCheckbox, TngRating, TngSelectButton, TngSlider, TngToggleSwitch } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormField, TngCheckbox, TngRating, TngSelectButton, TngSlider, TngToggleSwitch],
  template: \`...\`,
})
export class Example {
  protected readonly model = signal({ agree: false, alerts: true, volume: 40, stars: 3, size: 'M' });
  protected readonly f = form(this.model);
}`;

  protected readonly reactiveCode = `<tng-checkbox [binary]="true" formControlName="agree" />
<tng-toggle-switch formControlName="alerts" />
<tng-slider formControlName="volume" />
<tng-rating formControlName="stars" />
<tng-select-button formControlName="size" [options]="['S', 'M', 'L']" />`;

  protected readonly modelCode = `<tng-checkbox [binary]="true" [(ngModel)]="m.agree" />
<tng-toggle-switch [(ngModel)]="m.alerts" />
<tng-slider [(ngModel)]="m.volume" />
<tng-rating [(ngModel)]="m.stars" />
<tng-select-button [(ngModel)]="m.size" [options]="['S', 'M', 'L']" />`;
}
