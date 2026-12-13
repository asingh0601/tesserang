import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton, TngFloatLabel, TngIconField, TngInputGroup, TngInputGroupAddon, TngInputIcon, TngInputText, TngInputNumber } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [FormsModule, TngInputText, TngInputNumber, TngButton, TngFloatLabel, TngIconField, TngInputIcon, TngInputGroup, TngInputGroupAddon, DemoBlock],
  template: `
    <h1>Float label, icon field and input group</h1>
    <p class="lead">Wrappers that decorate a text box.</p>

    <h2>Float label</h2>
    <p class="lead">The label floats when the control has focus or a value. The control needs the tng-filled class, which tngInputText, tngTextarea and the form components add.</p>
    <web-demo title="Variants" [code]="floatCode">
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

    <h2>Icon field</h2>
    <web-demo title="Start and end icons" [code]="iconCode">
      <tng-icon-field>
        <tng-input-icon name="search" />
        <input tngInputText placeholder="Search" />
      </tng-icon-field>
      <tng-icon-field>
        <input tngInputText placeholder="Email" />
        <tng-input-icon name="user" position="end" />
      </tng-icon-field>
    </web-demo>

    <h2>Input group</h2>
    <web-demo title="Addons and buttons" [code]="groupCode">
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

    <h2>API</h2>
    <table>
      <thead><tr><th>Component</th><th>Input</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>tng-float-label</td><td>variant: 'over' | 'in' | 'on'</td><td>'over'</td></tr>
        <tr><td>tng-input-icon</td><td>name (tng-icon name), position: 'start' | 'end'</td><td>- / 'start'</td></tr>
        <tr><td>tng-icon-field, tng-input-group, tng-input-group-addon</td><td>none (content projection)</td><td>-</td></tr>
      </tbody>
    </table>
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
