import { Component, signal } from '@angular/core';
import { TngButton, TngStep, TngStepper } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './stepper-page.en.json';

registerEn('stepper', en);

@Component({
  imports: [TngStepper, TngStep, TngButton, DemoBlock, SiteTranslatePipe],
  template: `
    <h1>{{ 'stepper.title' | t }}</h1>
    <p class="lead">{{ 'stepper.lead' | t }}</p>

    <web-demo [title]="'stepper.horizontal' | t" [code]="horizontal">
      <div class="wide">
        <tng-stepper #s [(value)]="step">
          <tng-step value="1" label="Account" description="Your details">
            <p>Create your account.</p>
            <button tng-button size="sm" (click)="s.next()">Next</button>
          </tng-step>
          <tng-step value="2" label="Plan" description="Pick one">
            <p>Choose a plan.</p>
            <div class="btns">
              <button tng-button size="sm" variant="outline" (click)="s.prev()">Back</button>
              <button tng-button size="sm" (click)="s.next()">Next</button>
            </div>
          </tng-step>
          <tng-step value="3" label="Done">
            <p>All set.</p>
            <button tng-button size="sm" variant="outline" (click)="s.prev()">Back</button>
          </tng-step>
        </tng-stepper>
      </div>
    </web-demo>

    <web-demo [title]="'stepper.vertical' | t" [code]="vertical">
      <div class="wide">
        <tng-stepper #v orientation="vertical" [linear]="true" [(value)]="step2">
          <tng-step value="a" label="Details"><p>First step.</p><button tng-button size="sm" (click)="v.next()">Continue</button></tng-step>
          <tng-step value="b" label="Review"><p>Second step.</p><button tng-button size="sm" (click)="v.next()">Continue</button></tng-step>
          <tng-step value="c" label="Finish"><p>Last step.</p></tng-step>
        </tng-stepper>
      </div>
    </web-demo>


    <p>{{ 'stepper.methods' | t }}</p>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .wide { width: 100%; }
    .btns { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; white-space: nowrap; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class StepperPage {
  protected readonly step = signal<string | number | undefined>('1');
  protected readonly step2 = signal<string | number | undefined>('a');

  protected readonly horizontal = `<tng-stepper #s [(value)]="step">
  <tng-step value="1" label="Account" description="Your details">
    <p>Create your account.</p>
    <button tng-button size="sm" (click)="s.next()">Next</button>
  </tng-step>
  <tng-step value="2" label="Plan">
    <button tng-button size="sm" variant="outline" (click)="s.prev()">Back</button>
  </tng-step>
</tng-stepper>`;
  protected readonly vertical = `<tng-stepper #v orientation="vertical" [linear]="true" [(value)]="step">
  <tng-step value="a" label="Details">...</tng-step>
  <tng-step value="b" label="Review">...</tng-step>
</tng-stepper>`;
}
