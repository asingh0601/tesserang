import { Component } from '@angular/core';
import { TngButton } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './button-page.en.json';

registerEn('button', en);

@Component({
  imports: [TngButton, DemoBlock, SiteTranslatePipe],
  template: `
    <h1>{{ 'button.title' | t }}</h1>
    <p class="lead">{{ 'button.lead' | t }}</p>

    <web-demo [title]="'button.variants' | t" [code]="variants">
      <button tng-button>Solid</button>
      <button tng-button variant="outline">Outline</button>
      <button tng-button variant="text">Text</button>
      <button tng-button variant="danger">Danger</button>
    </web-demo>

    <web-demo [title]="'button.sizes' | t" [code]="sizes">
      <button tng-button size="sm">Small</button>
      <button tng-button size="md">Medium</button>
      <button tng-button size="lg">Large</button>
    </web-demo>

    <web-demo [title]="'button.states' | t" [code]="states">
      <button tng-button [loading]="true">Saving</button>
      <button tng-button disabled>Disabled</button>
    </web-demo>


  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; white-space: nowrap; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class ButtonPage {
  protected readonly variants = `<button tng-button>Solid</button>
<button tng-button variant="outline">Outline</button>
<button tng-button variant="text">Text</button>
<button tng-button variant="danger">Danger</button>`;
  protected readonly sizes = `<button tng-button size="sm">Small</button>
<button tng-button size="md">Medium</button>
<button tng-button size="lg">Large</button>`;
  protected readonly states = `<button tng-button [loading]="true">Saving</button>
<button tng-button disabled>Disabled</button>`;
}
