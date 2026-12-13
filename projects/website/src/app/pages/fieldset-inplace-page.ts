import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngFieldset, TngInplace, TngInputText } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngFieldset, TngInplace, TngInputText, FormsModule, DemoBlock],
  template: `
    <h1>Fieldset and inplace</h1>
    <p class="lead">A grouped section that can collapse, and a click-to-edit wrapper that swaps display and edit content.</p>

    <web-demo title="Fieldset" [code]="fieldsetCode">
      <div style="display: grid; gap: 1rem; max-width: 30rem">
        <tng-fieldset legend="Account">
          <p style="margin: 0.75rem 0 0">A plain fieldset groups related content under a legend.</p>
        </tng-fieldset>
        <tng-fieldset legend="Advanced options" [toggleable]="true" [(collapsed)]="collapsed">
          <p style="margin: 0.75rem 0 0">Toggleable: press the legend to collapse. State: <code>{{ collapsed() ? 'collapsed' : 'open' }}</code></p>
        </tng-fieldset>
        <tng-fieldset legend="Collapsed at start" [toggleable]="true" [collapsed]="true">
          <p style="margin: 0.75rem 0 0">Hidden until opened.</p>
        </tng-fieldset>
      </div>
    </web-demo>

    <web-demo title="Inplace" [code]="inplaceCode">
      <tng-inplace [(active)]="editing" [closable]="true" ariaLabel="Edit title">
        <span display>{{ title() }} <small class="muted">(click to edit)</small></span>
        <input content tngInputText type="text" [value]="title()" (input)="title.set($any($event.target).value)" (keydown.enter)="editing.set(false)" />
      </tng-inplace>
      <p class="muted">Enter or Escape leaves the edit; the close button does too.</p>
    </web-demo>


  `,
})
export class FieldsetInplacePage {
  protected readonly collapsed = signal(false);
  protected readonly editing = signal(false);
  protected readonly title = signal('Quarterly report');

  protected readonly fieldsetCode = `<tng-fieldset legend="Advanced options" [toggleable]="true" [(collapsed)]="collapsed">
  Content here
</tng-fieldset>`;
  protected readonly inplaceCode = `<tng-inplace [(active)]="editing" [closable]="true">
  <span display>{{ title }}</span>
  <input content tngInputText [(ngModel)]="title" />
</tng-inplace>`;
}
