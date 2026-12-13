import { Component, signal } from '@angular/core';
import { TngButton, TngStep, TngStepper } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngStepper, TngStep, TngButton, DemoBlock],
  template: `
    <h1>Stepper</h1>
    <p class="lead">A step by step flow. Steps are children; the active one shows its content.</p>

    <web-demo title="Horizontal" [code]="horizontal">
      <div class="wide">
        <tng-stepper #s [(value)]="step">
          <tng-step value="1" label="Account" description="Your details">
            <p>Create your account.</p>
            <button tng-button size="sm" (click)="s.next()">Next</button>
          </tng-step>
          <tng-step value="2" label="Plan" description="Pick one">
            <p>Choose a plan.</p>
            <button tng-button size="sm" variant="outline" (click)="s.prev()">Back</button>
            <button tng-button size="sm" (click)="s.next()">Next</button>
          </tng-step>
          <tng-step value="3" label="Done">
            <p>All set.</p>
            <button tng-button size="sm" variant="outline" (click)="s.prev()">Back</button>
          </tng-step>
        </tng-stepper>
      </div>
    </web-demo>

    <web-demo title="Vertical, linear" [code]="vertical">
      <div class="wide">
        <tng-stepper #v orientation="vertical" [linear]="true" [(value)]="step2">
          <tng-step value="a" label="Details"><p>First step.</p><button tng-button size="sm" (click)="v.next()">Continue</button></tng-step>
          <tng-step value="b" label="Review"><p>Second step.</p><button tng-button size="sm" (click)="v.next()">Continue</button></tng-step>
          <tng-step value="c" label="Finish"><p>Last step.</p></tng-step>
        </tng-stepper>
      </div>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Component</th><th>Input</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>tng-stepper</td><td>value (two way, key of the active step)</td><td>first step</td></tr>
        <tr><td></td><td>orientation: 'horizontal' | 'vertical'</td><td>'horizontal'</td></tr>
        <tr><td></td><td>linear (header buttons only go back)</td><td>false</td></tr>
        <tr><td>tng-step</td><td>value (required), label, description, disabled, invalid</td><td>-</td></tr>
      </tbody>
    </table>
    <p>Stepper methods: next(), prev(). Output: changed.</p>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .wide { width: 100%; }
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
