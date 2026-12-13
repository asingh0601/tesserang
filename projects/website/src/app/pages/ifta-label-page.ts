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
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './ifta-label-page.en.json';

registerEn('ifta-label', en);

@Component({
  imports: [TngIftaLabel, TngInputText, TngTextarea, TngSelect, TngInputNumber, TngDatepicker, TngPassword, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'ifta-label.title' | t }}</h1>
    <p class="lead">{{ 'ifta-label.lead' | t }}</p>

    <web-demo [title]="'ifta-label.text' | t" [code]="textCode" [ts]="textTs">
      <div class="col">
        <tng-ifta-label label="Email address">
          <input tngInputText type="email" fluid [(ngModel)]="email" placeholder="name@example.com" />
        </tng-ifta-label>
        <tng-ifta-label label="Full name">
          <input tngInputText fluid [(ngModel)]="name" />
        </tng-ifta-label>
      </div>
    </web-demo>

    <web-demo [title]="'ifta-label.other' | t" [code]="otherCode" [ts]="otherTs">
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

    <web-demo [title]="'ifta-label.projected' | t" [code]="projectedCode">
      <div class="col">
        <tng-ifta-label>
          <input tngInputText id="company" fluid placeholder="Acme Ltd" />
          <label for="company">Company</label>
        </tng-ifta-label>
      </div>
    </web-demo>

    <h2>{{ 'ifta-label.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'ifta-label.a11y.label'"></li>
      <li [tHtml]="'ifta-label.a11y.custom'"></li>
      <li [tHtml]="'ifta-label.a11y.several'"></li>
      <li [tHtml]="'ifta-label.a11y.colors'"></li>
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
