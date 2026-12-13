import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngTagInput, TngTagRejection, tngTagsValidator } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './tag-input-page.en.json';

registerEn('tag-input', en);

@Component({
  imports: [TngTagInput, FormsModule, ReactiveFormsModule, JsonPipe, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'tag-input.title' | t }}</h1>
    <p class="lead" [tHtml]="'tag-input.lead'"></p>

    <web-demo [title]="'tag-input.demos.email.title' | t" [code]="emailCode" [ts]="emailTs">
      <div class="stack">
        <tng-tag-input
          [(ngModel)]="recipients"
          type="email"
          [max]="6"
          fluid
          placeholder="Add an email, press Enter"
          ariaLabel="Recipients"
          (tagRejected)="lastRejection.set($event)"
        />
        <p class="muted">{{ 'tag-input.demos.email.value' | t }} <code>{{ recipients | json }}</code></p>
        <p class="muted">{{ 'tag-input.demos.email.hint' | t }} <code>{{ lastRejection() ? rejection() : ('tag-input.none' | t) }}</code></p>
      </div>
    </web-demo>

    <web-demo [title]="'tag-input.demos.reactive.title' | t" [code]="reactiveCode" [ts]="reactiveTs">
      <div class="stack">
        <tng-tag-input
          [formControl]="skills"
          [pattern]="slugPattern"
          [validate]="notReserved"
          [maxLength]="16"
          [suggestions]="allSkills"
          fluid
          placeholder="Lowercase words, dashes allowed"
          ariaLabel="Skills"
        />
        <p class="muted">{{ 'tag-input.demos.reactive.control' | t }} <code>{{ skills.value | json }}</code></p>
        <p class="muted" [tHtml]="'tag-input.demos.reactive.hint'"></p>
      </div>
    </web-demo>

    <web-demo [title]="'tag-input.demos.validator.title' | t" [code]="validatorCode">
      <div class="stack">
        <tng-tag-input [formControl]="team" type="email" fluid ariaLabel="Team emails" />
        <p class="muted">
          {{ 'tag-input.demos.validator.controlIs' | t }} <code>{{ team.valid ? 'valid' : 'invalid' }}</code>{{ 'tag-input.demos.validator.errors' | t }} <code>{{ team.errors | json }}</code>{{ 'tag-input.demos.validator.badChips' | t }}
        </p>
        <button type="button" class="mini" (click)="fillBad()">{{ 'tag-input.demos.validator.fillBad' | t }}</button>
      </div>
    </web-demo>

    <web-demo [title]="'tag-input.demos.states.title' | t" [code]="stateCode">
      <div class="stack">
        <tng-tag-input [ngModel]="['alpha', 'beta']" tngSize="small" ariaLabel="Small" />
        <tng-tag-input [ngModel]="['alpha', 'beta']" ariaLabel="Default" />
        <tng-tag-input [ngModel]="['alpha', 'beta']" tngSize="large" ariaLabel="Large" />
        <tng-tag-input [ngModel]="['marked', 'invalid']" invalid ariaLabel="Invalid" />
        <tng-tag-input [ngModel]="['disabled']" disabled ariaLabel="Disabled" />
        <tng-tag-input [ngModel]="['read', 'only']" readonly ariaLabel="Read only" />
        <tng-tag-input [ngModel]="['Ada', 'ada', 'ADA']" [allowDuplicates]="true" fluid ariaLabel="Duplicates allowed" />
      </div>
    </web-demo>

    <h2>{{ 'tag-input.rules.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'tag-input.rules.email'"></li>
      <li [tHtml]="'tag-input.rules.pattern'"></li>
      <li [tHtml]="'tag-input.rules.keepInvalid'"></li>
      <li [tHtml]="'tag-input.rules.duplicates'"></li>
      <li [tHtml]="'tag-input.rules.validator'"></li>
    </ul>

    <h2>{{ 'tag-input.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'tag-input.a11y.chips'"></li>
      <li [tHtml]="'tag-input.a11y.invalid'"></li>
      <li [tHtml]="'tag-input.a11y.combobox'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); margin: 0; font-size: 0.9rem; overflow-wrap: anywhere; }
    .stack { display: flex; flex-direction: column; gap: 0.75rem; align-items: flex-start; width: 100%; max-width: 36rem; }
    .mini { font: inherit; padding: 0.3rem 0.8rem; border: 1px solid var(--tng-border); border-radius: 999px; background: var(--tng-surface); color: var(--tng-text); cursor: pointer; }
    .mini:hover { border-color: var(--tng-primary); }
  `,
})
export class TagInputPage {
  protected recipients: string[] = ['team@example.com'];
  protected readonly lastRejection = signal<TngTagRejection | null>(null);
  protected rejection(): string {
    const r = this.lastRejection();
    return r ? `${r.text}: ${r.message}` : 'none';
  }

  protected readonly slugPattern = /^[a-z][a-z0-9-]*$/;
  protected readonly notReserved = (t: string) => (['admin', 'root'].includes(t) ? 'This name is reserved' : null);
  protected readonly allSkills = ['typescript', 'angular', 'accessibility', 'testing', 'design-systems', 'node', 'sql', 'tailwind'];
  protected readonly skills = new FormControl<string[]>(['angular', 'typescript'], { nonNullable: true });
  protected readonly team = new FormControl<string[]>(['dev@example.com'], { nonNullable: true, validators: [tngTagsValidator({ type: 'email' })] });
  protected fillBad(): void {
    this.team.setValue(['ok@example.com', 'oops', 'two@example.com']);
  }

  protected readonly emailCode = `<tng-tag-input
  [(ngModel)]="recipients"
  type="email"
  [max]="6"
  fluid
  placeholder="Add an email, press Enter"
  ariaLabel="Recipients"
  (tagRejected)="lastRejection.set($event)" />`;
  protected readonly emailTs = `import { TngTagInput, TngTagRejection } from 'tesserang';

@Component({ imports: [TngTagInput, FormsModule], templateUrl: './compose.html' })
export class Compose {
  recipients: string[] = ['team@example.com'];
  lastRejection = signal<TngTagRejection | null>(null); // { text, reason, message }
}`;
  protected readonly reactiveCode = `<tng-tag-input
  [formControl]="skills"
  [pattern]="slugPattern"
  [validate]="notReserved"
  [maxLength]="16"
  [suggestions]="allSkills"
  fluid />`;
  protected readonly reactiveTs = `skills = new FormControl<string[]>(['angular'], { nonNullable: true });
slugPattern = /^[a-z][a-z0-9-]*$/;
notReserved = (t: string) => (['admin', 'root'].includes(t) ? 'This name is reserved' : null);
allSkills = ['typescript', 'angular', 'accessibility', 'testing'];`;
  protected readonly validatorCode = `<tng-tag-input [formControl]="team" type="email" fluid />

// TypeScript
team = new FormControl<string[]>([], { nonNullable: true, validators: [tngTagsValidator({ type: 'email' })] });
// team.errors -> { tngTags: { invalid: ['oops'] } }`;
  protected readonly stateCode = `<tng-tag-input [ngModel]="tags" tngSize="small" />
<tng-tag-input [ngModel]="tags" invalid />
<tng-tag-input [ngModel]="tags" disabled />
<tng-tag-input [ngModel]="tags" readonly />
<tng-tag-input [ngModel]="tags" [allowDuplicates]="true" fluid />

<!-- Signal Forms -->
<tng-tag-input [formField]="f.tags" />`;
}
