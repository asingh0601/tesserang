import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  TngDatepicker,
  TngIftaLabel,
  TngInputNumber,
  TngInputText,
  TngPassword,
  TngSelect,
  TngTextarea,
} from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngIftaLabel, TngInputText, TngTextarea, TngSelect, TngInputNumber, TngDatepicker, TngPassword, FormsModule, DemoBlock],
  template: `
    <h1>Ifta label</h1>
    <p class="lead">
      "In field top alignment": the label always sits small inside the top of the field box and the value sits below it.
      Unlike the float label there is no animation, so an empty field and a filled one look the same.
    </p>

    <web-demo title="Text input" [code]="textCode" [ts]="textTs">
      <div class="col">
        <tng-ifta-label label="Email address">
          <input tngInputText type="email" fluid [(ngModel)]="email" placeholder="name@example.com" />
        </tng-ifta-label>
        <tng-ifta-label label="Full name">
          <input tngInputText fluid [(ngModel)]="name" />
        </tng-ifta-label>
      </div>
    </web-demo>

    <web-demo title="Other controls" [code]="otherCode" [ts]="otherTs">
      <div class="col">
        <tng-ifta-label label="Country">
          <tng-select [options]="countries" [(ngModel)]="country" placeholder="Choose a country" fluid />
        </tng-ifta-label>
        <tng-ifta-label label="Seats">
          <tng-input-number [(ngModel)]="seats" fluid />
        </tng-ifta-label>
        <tng-ifta-label label="Start date">
          <tng-datepicker [(ngModel)]="start" placeholder="mm/dd/yyyy" fluid />
        </tng-ifta-label>
        <tng-ifta-label label="Password">
          <tng-password [(ngModel)]="pass" [toggleMask]="true" fluid />
        </tng-ifta-label>
        <tng-ifta-label label="Notes">
          <textarea tngTextarea fluid rows="3" [(ngModel)]="notes"></textarea>
        </tng-ifta-label>
      </div>
    </web-demo>

    <web-demo title="Projected label" [code]="projectedCode">
      <div class="col">
        <tng-ifta-label>
          <input tngInputText id="company" fluid placeholder="Acme Ltd" />
          <label for="company">Company</label>
        </tng-ifta-label>
      </div>
    </web-demo>

    <h2>Accessibility</h2>
    <ul>
      <li>The label is a real <code>&lt;label&gt;</code>. For native controls it gets <code>for</code> and the control gets an id when it has none, so clicking the label focuses the field.</li>
      <li>For custom controls (<code>tng-select</code>, <code>tng-datepicker</code>) the control also gets <code>aria-labelledby</code> pointing at the label.</li>
      <li>With several controls inside, set <code>for</code> to the id of the one to label.</li>
      <li>The label turns to the primary colour while the control has focus, and to the danger colour when it is invalid.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .col { display: grid; gap: 1rem; width: min(100%, 24rem); }
  `,
})
export class IftaLabelPage {
  protected readonly email = signal('');
  protected readonly name = signal('Priya Raman');
  protected readonly countries = ['India', 'Spain', 'Canada', 'Austria'];
  protected readonly country = signal<string | null>(null);
  protected readonly seats = signal<number | null>(5);
  protected readonly start = signal<Date | null>(null);
  protected readonly pass = signal('');
  protected readonly notes = signal('');

  protected readonly textCode = `<tng-ifta-label label="Email address">
  <input tngInputText type="email" fluid [(ngModel)]="email" placeholder="name@example.com" />
</tng-ifta-label>
<tng-ifta-label label="Full name">
  <input tngInputText fluid [(ngModel)]="name" />
</tng-ifta-label>`;
  protected readonly textTs = `import { signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngIftaLabel, TngInputText } from 'tesserang';

@Component({ imports: [TngIftaLabel, TngInputText, FormsModule], templateUrl: './page.html' })
export class Page {
  readonly email = signal('');
  readonly name = signal('Priya Raman');
}`;
  protected readonly otherCode = `<tng-ifta-label label="Country">
  <tng-select [options]="countries" [(ngModel)]="country" placeholder="Choose a country" fluid />
</tng-ifta-label>
<tng-ifta-label label="Seats">
  <tng-input-number [(ngModel)]="seats" fluid />
</tng-ifta-label>
<tng-ifta-label label="Start date">
  <tng-datepicker [(ngModel)]="start" placeholder="mm/dd/yyyy" fluid />
</tng-ifta-label>
<tng-ifta-label label="Password">
  <tng-password [(ngModel)]="pass" [toggleMask]="true" fluid />
</tng-ifta-label>
<tng-ifta-label label="Notes">
  <textarea tngTextarea fluid rows="3" [(ngModel)]="notes"></textarea>
</tng-ifta-label>`;
  protected readonly otherTs = `import { signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngDatepicker, TngIftaLabel, TngInputNumber, TngPassword, TngSelect, TngTextarea } from 'tesserang';

@Component({
  imports: [TngIftaLabel, TngSelect, TngInputNumber, TngDatepicker, TngPassword, TngTextarea, FormsModule],
  templateUrl: './page.html',
})
export class Page {
  readonly countries = ['India', 'Spain', 'Canada', 'Austria'];
  readonly country = signal<string | null>(null);
  readonly seats = signal<number | null>(5);
  readonly start = signal<Date | null>(null);
  readonly pass = signal('');
  readonly notes = signal('');
}`;
  protected readonly projectedCode = `<tng-ifta-label>
  <input tngInputText id="company" fluid placeholder="Acme Ltd" />
  <label for="company">Company</label>
</tng-ifta-label>`;
}
