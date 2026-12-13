import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngCheckbox, TngRadioButton, TngToggleSwitch } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

/** One page serves the three choice controls; the route data picks the heading. */
@Component({
  imports: [FormsModule, TngCheckbox, TngRadioButton, TngToggleSwitch, DemoBlock],
  template: `
    <h1>Checkbox, radio and switch</h1>
    <p class="lead">Choice controls that work with ngModel and reactive forms.</p>

    <web-demo title="Checkbox, boolean" [code]="boolCode">
      <label class="item"><tng-checkbox [binary]="true" [(ngModel)]="agree" /> I agree</label>
      <span class="muted">Value: {{ agree() }}</span>
    </web-demo>

    <web-demo title="Checkbox group" [code]="groupCode">
      @for (c of cities; track c) {
        <label class="item"><tng-checkbox [value]="c" [(ngModel)]="picked" /> {{ c }}</label>
      }
      <span class="muted">Value: {{ picked().join(', ') || 'none' }}</span>
    </web-demo>

    <web-demo title="Radio button" [code]="radioCode">
      @for (s of sizes; track s) {
        <label class="item"><tng-radio-button name="size" [value]="s" [(ngModel)]="size" /> {{ s }}</label>
      }
      <span class="muted">Value: {{ size() }}</span>
    </web-demo>

    <web-demo title="Toggle switch" [code]="switchCode">
      <label class="item"><tng-toggle-switch ariaLabel="Notifications" [(ngModel)]="on" /> Notifications</label>
      <label class="item"><tng-toggle-switch ariaLabel="Disabled" [ngModel]="true" disabled /> Disabled</label>
    </web-demo>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); }
    .lead { margin: 0 0 1rem; }
    .item { display: inline-flex; align-items: center; gap: 0.5rem; cursor: pointer; }
  `,
})
export class ChoiceControlsPage {
  protected readonly agree = signal(false);
  protected readonly cities = ['Delhi', 'Mumbai', 'Pune'];
  protected readonly picked = signal<string[]>(['Pune']);
  protected readonly sizes = ['Small', 'Medium', 'Large'];
  protected readonly size = signal('Medium');
  protected readonly on = signal(true);

  protected readonly boolCode = `<tng-checkbox [binary]="true" [(ngModel)]="agree" />`;
  protected readonly groupCode = `<tng-checkbox [value]="city" [(ngModel)]="picked" />`;
  protected readonly radioCode = `<tng-radio-button name="size" value="Small" [(ngModel)]="size" />`;
  protected readonly switchCode = `<tng-toggle-switch [(ngModel)]="on" />`;
}
