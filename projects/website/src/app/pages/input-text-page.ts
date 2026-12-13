import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngInputText, TngTextarea } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './input-text-page.en.json';

registerEn('input-text', en);

@Component({
  imports: [FormsModule, TngInputText, TngTextarea, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'input-text.title' | t }}</h1>
    <p class="lead">{{ 'input-text.lead' | t }}</p>

    <web-demo [title]="'input-text.demos.basic.title' | t" [code]="basic">
      <input tngInputText placeholder="Your name" [(ngModel)]="name" />
      <span class="muted">{{ 'input-text.demos.basic.value' | t: { value: name() || ('input-text.demos.basic.empty' | t) } }}</span>
    </web-demo>

    <web-demo [title]="'input-text.demos.sizes' | t" [code]="sizes">
      <input tngInputText tngSize="small" placeholder="Small" />
      <input tngInputText placeholder="Medium" />
      <input tngInputText tngSize="large" placeholder="Large" />
    </web-demo>

    <web-demo [title]="'input-text.demos.states' | t" [code]="states">
      <input tngInputText placeholder="Invalid" invalid />
      <input tngInputText placeholder="Disabled" disabled />
    </web-demo>

    <web-demo [title]="'input-text.demos.types.title' | t" [code]="types">
      <div class="fields">
        <label class="field">
          <span>Email</span>
          <input tngInputText type="email" name="email" autocomplete="email" inputmode="email" placeholder="name@example.com" email required [(ngModel)]="email" #em="ngModel" [invalid]="em.invalid && (em.dirty || em.touched)" />
          @if (em.invalid && (em.dirty || em.touched)) {
            <small class="err" role="alert">{{ em.errors?.['required'] ? 'Enter your email address.' : 'This does not look like an email address.' }}</small>
          }
        </label>
        <label class="field">
          <span>Phone</span>
          <input tngInputText type="tel" name="phone" autocomplete="tel" inputmode="tel" placeholder="+1 415 555 2671" [(ngModel)]="phone" />
        </label>
        <label class="field">
          <span>Website</span>
          <input tngInputText type="url" name="site" autocomplete="url" inputmode="url" placeholder="https://example.com" [(ngModel)]="site" />
        </label>
        <label class="field">
          <span>Search</span>
          <input tngInputText type="search" name="q" placeholder="Search…" [(ngModel)]="query" />
        </label>
      </div>
      <p class="muted" [tHtml]="'input-text.demos.types.note'"></p>
    </web-demo>

    <web-demo [title]="'input-text.demos.textarea' | t" [code]="area">
      <textarea tngTextarea autoResize fluid placeholder="Type a few lines, the box grows"></textarea>
    </web-demo>


  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); }
    .lead { margin: 0 0 1rem; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; white-space: nowrap; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
    .fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 1rem; width: 100%; }
    .field { display: flex; flex-direction: column; gap: 0.35rem; min-width: 0; font-size: 0.85rem; font-weight: 600; }
    .field input { width: 100%; }
    .err { color: var(--tng-danger); font-weight: 400; }
  `,
})
export class InputTextPage {
  protected readonly name = signal('');
  protected readonly email = signal('');
  protected readonly phone = signal('');
  protected readonly site = signal('');
  protected readonly query = signal('');
  protected readonly basic = `<input tngInputText placeholder="Your name" [(ngModel)]="name" />`;
  protected readonly sizes = `<input tngInputText tngSize="small" />
<input tngInputText />
<input tngInputText tngSize="large" />`;
  protected readonly states = `<input tngInputText invalid />
<input tngInputText disabled />`;
  protected readonly types = `<input tngInputText type="email" autocomplete="email" inputmode="email"
       email required [(ngModel)]="email" #em="ngModel"
       [invalid]="em.invalid && (em.dirty || em.touched)" />
@if (em.invalid && (em.dirty || em.touched)) {
  <small role="alert">This does not look like an email address.</small>
}

<input tngInputText type="tel" autocomplete="tel" inputmode="tel" [(ngModel)]="phone" />
<input tngInputText type="url" autocomplete="url" inputmode="url" [(ngModel)]="site" />
<input tngInputText type="search" [(ngModel)]="query" />`;
  protected readonly area = `<textarea tngTextarea autoResize fluid></textarea>`;
}
