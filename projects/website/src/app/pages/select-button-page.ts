import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngSelectButton } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './select-button-page.en.json';

registerEn('select-button', en);

@Component({
  imports: [FormsModule, TngSelectButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'select-button.title' | t }}</h1>
    <p class="lead">{{ 'select-button.lead' | t }}</p>

    <web-demo [title]="'select-button.demos.single' | t" [code]="single">
      <tng-select-button ariaLabel="View" [(ngModel)]="view" [options]="views" optionLabel="label" optionValue="value" [allowEmpty]="false" />
      <span class="val">{{ view() }}</span>
    </web-demo>

    <web-demo [title]="'select-button.demos.multiple' | t" [code]="multi">
      <tng-select-button ariaLabel="Days" [(ngModel)]="days" [options]="dayOptions" [multiple]="true" />
      <span class="val">{{ days() }}</span>
    </web-demo>

    <web-demo [title]="'select-button.demos.custom' | t" [code]="custom">
      <tng-select-button ariaLabel="Plan" [(ngModel)]="plan" [options]="plans" optionLabel="name" optionValue="id" optionDisabled="soon">
        <ng-template #item let-o>
          <strong>{{ o.name }}</strong>
          <small>{{ o.price }}</small>
        </ng-template>
      </tng-select-button>
    </web-demo>


    <p [tHtml]="'select-button.footer'"></p>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .val { color: var(--tng-text-muted); font-size: 0.85rem; }
    small { margin-left: 0.4rem; opacity: 0.75; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; white-space: nowrap; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class SelectButtonPage {
  protected readonly views = [
    { label: 'List', value: 'list' },
    { label: 'Grid', value: 'grid' },
    { label: 'Table', value: 'table' },
  ];
  protected readonly dayOptions = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  protected readonly plans = [
    { id: 'free', name: 'Free', price: '$0' },
    { id: 'pro', name: 'Pro', price: '$9' },
    { id: 'team', name: 'Team', price: '$29', soon: true },
  ];
  protected readonly view = signal('list');
  protected readonly days = signal<string[]>(['Mon']);
  protected readonly plan = signal('free');

  protected readonly single = `<tng-select-button [(ngModel)]="view" [options]="views"
  optionLabel="label" optionValue="value" [allowEmpty]="false" />`;
  protected readonly multi = `<tng-select-button [(ngModel)]="days" [options]="dayOptions" [multiple]="true" />`;
  protected readonly custom = `<tng-select-button [(ngModel)]="plan" [options]="plans"
  optionLabel="name" optionValue="id" optionDisabled="soon">
  <ng-template #item let-o>
    <strong>{{ o.name }}</strong>
    <small>{{ o.price }}</small>
  </ng-template>
</tng-select-button>`;
}
