import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton, TngFloatLabel, TngIconField, TngInputGroup, TngInputGroupAddon, TngInputIcon, TngInputText, TngInputNumber } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './input-decor-page.en.json';

registerEn('input-decor', en);

@Component({
  imports: [FormsModule, TngInputText, TngInputNumber, TngButton, TngFloatLabel, TngIconField, TngInputIcon, TngInputGroup, TngInputGroupAddon, DemoBlock, SiteTranslatePipe],
  template: `
    <h1>{{ 'input-decor.title' | t }}</h1>
    <p class="lead">{{ 'input-decor.lead' | t }}</p>

    <h2>{{ 'input-decor.floatLabel.heading' | t }}</h2>
    <p class="lead">{{ 'input-decor.floatLabel.intro' | t }}</p>
    <web-demo [title]="'input-decor.floatLabel.variants' | t" [code]="floatCode">
      <tng-float-label>
        <input tngInputText id="fl1" [(ngModel)]="name1" />
        <label for="fl1">Over</label>
      </tng-float-label>
      <tng-float-label variant="in">
        <input tngInputText id="fl2" [(ngModel)]="name2" />
        <label for="fl2">In</label>
      </tng-float-label>
      <tng-float-label variant="on">
        <input tngInputText id="fl3" [(ngModel)]="name3" />
        <label for="fl3">On</label>
      </tng-float-label>
    </web-demo>

    <h2>{{ 'input-decor.iconField.heading' | t }}</h2>
    <web-demo [title]="'input-decor.iconField.startEnd' | t" [code]="iconCode">
      <tng-icon-field>
        <tng-input-icon name="search" />
        <input tngInputText placeholder="Search" />
      </tng-icon-field>
      <tng-icon-field>
        <input tngInputText placeholder="Email" />
        <tng-input-icon name="user" position="end" />
      </tng-icon-field>
    </web-demo>

    <h2>{{ 'input-decor.inputGroup.heading' | t }}</h2>
    <web-demo [title]="'input-decor.inputGroup.addons' | t" [code]="groupCode">
      <tng-input-group>
        <tng-input-group-addon>https://</tng-input-group-addon>
        <input tngInputText placeholder="example.com" />
        <button tng-button>Go</button>
      </tng-input-group>
      <tng-input-group>
        <tng-input-group-addon>$</tng-input-group-addon>
        <tng-input-number [(ngModel)]="amount" mode="decimal" [maxFractionDigits]="2" />
        <tng-input-group-addon>.00</tng-input-group-addon>
      </tng-input-group>
    </web-demo>


  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    tng-float-label { max-width: 18rem; margin: 0.6rem 0; }
    tng-icon-field, tng-input-group { max-width: 22rem; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; white-space: nowrap; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class InputDecorPage {
  protected readonly name1 = signal('');
  protected readonly name2 = signal('');
  protected readonly name3 = signal('');
  protected readonly amount = signal<number | null>(25);

  protected readonly floatCode = `<tng-float-label>
  <input tngInputText id="a" [(ngModel)]="name" />
  <label for="a">Over</label>
</tng-float-label>
<tng-float-label variant="in">...</tng-float-label>
<tng-float-label variant="on">...</tng-float-label>`;
  protected readonly iconCode = `<tng-icon-field>
  <tng-input-icon name="search" />
  <input tngInputText placeholder="Search" />
</tng-icon-field>
<tng-icon-field>
  <input tngInputText placeholder="Email" />
  <tng-input-icon name="user" position="end" />
</tng-icon-field>`;
  protected readonly groupCode = `<tng-input-group>
  <tng-input-group-addon>https://</tng-input-group-addon>
  <input tngInputText placeholder="example.com" />
  <button tng-button>Go</button>
</tng-input-group>`;
}
