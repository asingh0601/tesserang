import { Component, signal } from '@angular/core';
import { TngMenuItem, TngSplitButton } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './split-button-page.en.json';

registerEn('split-button', en);

@Component({
  imports: [TngSplitButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'split-button.title' | t }}</h1>
    <p class="lead" [tHtml]="'split-button.lead'"></p>

    <web-demo [title]="'split-button.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <tng-split-button label="Save" icon="check" [items]="saveItems" (clicked)="log('Saved')" />
      <p class="muted">{{ 'split-button.basic.lastAction' | t }} <code>{{ last() }}</code></p>
    </web-demo>

    <web-demo [title]="'split-button.variants.title' | t" [code]="variantsCode" [ts]="itemsTs">
      <tng-split-button label="Solid" [items]="saveItems" />
      <tng-split-button label="Outline" variant="outline" [items]="saveItems" />
      <tng-split-button label="Text" variant="text" [items]="saveItems" />
      <tng-split-button label="Delete" variant="danger" [items]="deleteItems" />
    </web-demo>

    <web-demo [title]="'split-button.sizes.title' | t" [code]="sizesCode" [ts]="itemsTs">
      <tng-split-button label="Small" size="sm" [items]="saveItems" />
      <tng-split-button label="Medium" size="md" [items]="saveItems" />
      <tng-split-button label="Large" size="lg" [items]="saveItems" />
    </web-demo>

    <web-demo [title]="'split-button.placement.title' | t" [code]="placementCode" [ts]="itemsTs">
      <tng-split-button label="Below, start" placement="bottom-start" [items]="saveItems" />
      <tng-split-button label="Below, end" placement="bottom-end" [items]="saveItems" />
      <tng-split-button label="Above" placement="top-end" [items]="saveItems" />
    </web-demo>

    <web-demo [title]="'split-button.state.title' | t" [code]="stateCode" [ts]="itemsTs">
      <tng-split-button label="Publishing" [loading]="true" [items]="saveItems" />
      <tng-split-button label="Disabled" [disabled]="true" [items]="saveItems" />
    </web-demo>

    <h2>{{ 'split-button.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'split-button.a11y.trigger'"></li>
      <li>{{ 'split-button.a11y.open' | t }}</li>
      <li>{{ 'split-button.a11y.menu' | t }}</li>
      <li [tHtml]="'split-button.a11y.stops'"></li>
      <li [tHtml]="'split-button.a11y.translate'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); margin: 0.5rem 0 0; width: 100%; }
    web-demo tng-split-button { margin-right: 0.5rem; }
  `,
})
export class SplitButtonPage {
  protected readonly last = signal('none');
  protected log(text: string): void {
    this.last.set(text);
  }

  protected readonly saveItems: TngMenuItem[] = [
    { label: 'Save as draft', icon: 'file', command: () => this.log('Saved as draft') },
    { label: 'Save and close', icon: 'check', command: () => this.log('Saved and closed') },
    { separator: true },
    { label: 'Download copy', icon: 'download', command: () => this.log('Downloaded') },
    { label: 'Export (not available)', icon: 'copy', disabled: true },
  ];
  protected readonly deleteItems: TngMenuItem[] = [
    { label: 'Archive', icon: 'folder', command: () => this.log('Archived') },
    { separator: true },
    { label: 'Delete forever', icon: 'x', danger: true, command: () => this.log('Deleted') },
  ];

  protected readonly itemsTs = `import { TngMenuItem, TngSplitButton } from 'tesserang';

@Component({ imports: [TngSplitButton], templateUrl: './page.html' })
export class Page {
  readonly saveItems: TngMenuItem[] = [
    { label: 'Save as draft', icon: 'file', command: () => this.log('Saved as draft') },
    { label: 'Save and close', icon: 'check', command: () => this.log('Saved and closed') },
    { separator: true },
    { label: 'Download copy', icon: 'download' },
  ];
}`;
  protected readonly basicTs = `import { signal } from '@angular/core';
import { TngMenuItem, TngSplitButton } from 'tesserang';

@Component({ imports: [TngSplitButton], templateUrl: './page.html' })
export class Page {
  readonly last = signal('none');
  log(text: string) { this.last.set(text); }

  readonly saveItems: TngMenuItem[] = [
    { label: 'Save as draft', icon: 'file', command: () => this.log('Saved as draft') },
    { label: 'Save and close', icon: 'check', command: () => this.log('Saved and closed') },
  ];
}`;
  protected readonly basicCode = `<tng-split-button label="Save" icon="check" [items]="saveItems" (clicked)="log('Saved')" />`;
  protected readonly variantsCode = `<tng-split-button label="Solid" [items]="saveItems" />
<tng-split-button label="Outline" variant="outline" [items]="saveItems" />
<tng-split-button label="Text" variant="text" [items]="saveItems" />
<tng-split-button label="Delete" variant="danger" [items]="deleteItems" />`;
  protected readonly sizesCode = `<tng-split-button label="Small" size="sm" [items]="saveItems" />
<tng-split-button label="Medium" size="md" [items]="saveItems" />
<tng-split-button label="Large" size="lg" [items]="saveItems" />`;
  protected readonly placementCode = `<tng-split-button label="Below, start" placement="bottom-start" [items]="saveItems" />
<tng-split-button label="Below, end" placement="bottom-end" [items]="saveItems" />
<tng-split-button label="Above" placement="top-end" [items]="saveItems" />`;
  protected readonly stateCode = `<tng-split-button label="Publishing" [loading]="true" [items]="saveItems" />
<tng-split-button label="Disabled" [disabled]="true" [items]="saveItems" />`;
}
