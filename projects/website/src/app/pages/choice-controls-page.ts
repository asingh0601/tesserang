import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngCheckbox, TngRadioButton, TngToggleSwitch } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './choice-controls-page.en.json';

registerEn('choice', en);

/** One page serves the three choice controls; the route data picks the heading. */
@Component({
  imports: [FormsModule, TngCheckbox, TngRadioButton, TngToggleSwitch, DemoBlock, SiteTranslatePipe],
  template: `
    <h1>{{ 'choice.title' | t }}</h1>
    <p class="lead">{{ 'choice.lead' | t }}</p>

    <web-demo [title]="'choice.bool.title' | t" [code]="boolCode">
      <label class="item"><tng-checkbox [binary]="true" [(ngModel)]="agree" /> {{ 'choice.bool.agree' | t }}</label>
      <span class="muted">{{ 'choice.value' | t: { value: agree() } }}</span>
    </web-demo>

    <web-demo [title]="'choice.group.title' | t" [code]="groupCode">
      @for (c of cities; track c) {
        <label class="item"><tng-checkbox [value]="c" [(ngModel)]="picked" /> {{ c }}</label>
      }
      <span class="muted">{{ 'choice.value' | t: { value: picked().join(', ') || ('choice.none' | t) } }}</span>
    </web-demo>

    <web-demo [title]="'choice.radio.title' | t" [code]="radioCode">
      @for (s of sizes; track s) {
        <label class="item"><tng-radio-button name="size" [value]="s" [(ngModel)]="size" /> {{ s }}</label>
      }
      <span class="muted">{{ 'choice.value' | t: { value: size() } }}</span>
    </web-demo>

    <web-demo [title]="'choice.switch.title' | t" [code]="switchCode">
      <label class="item"><tng-toggle-switch [ariaLabel]="'choice.switch.notifications' | t" [(ngModel)]="on" /> {{ 'choice.switch.notifications' | t }}</label>
      <label class="item"><tng-toggle-switch [ariaLabel]="'choice.switch.disabled' | t" [ngModel]="true" disabled /> {{ 'choice.switch.disabled' | t }}</label>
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
