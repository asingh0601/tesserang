import { Component, signal } from '@angular/core';
import { TngMenuItem, TngSplitButton } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngSplitButton, DemoBlock],
  template: `
    <h1>Split button</h1>
    <p class="lead">
      A primary action joined to a trigger that opens a menu of related actions. The menu uses the same item model as
      <code>tng-menu</code>, so separators, icons, links, disabled and destructive items all work.
    </p>

    <web-demo title="Basic" [code]="basicCode" [ts]="basicTs">
      <tng-split-button label="Save" icon="check" [items]="saveItems" (clicked)="log('Saved')" />
      <p class="muted">Last action: <code>{{ last() }}</code></p>
    </web-demo>

    <web-demo title="Variants" [code]="variantsCode" [ts]="itemsTs">
      <tng-split-button label="Solid" [items]="saveItems" />
      <tng-split-button label="Outline" variant="outline" [items]="saveItems" />
      <tng-split-button label="Text" variant="text" [items]="saveItems" />
      <tng-split-button label="Delete" variant="danger" [items]="deleteItems" />
    </web-demo>

    <web-demo title="Sizes" [code]="sizesCode" [ts]="itemsTs">
      <tng-split-button label="Small" size="sm" [items]="saveItems" />
      <tng-split-button label="Medium" size="md" [items]="saveItems" />
      <tng-split-button label="Large" size="lg" [items]="saveItems" />
    </web-demo>

    <web-demo title="Menu position" [code]="placementCode" [ts]="itemsTs">
      <tng-split-button label="Below, start" placement="bottom-start" [items]="saveItems" />
      <tng-split-button label="Below, end" placement="bottom-end" [items]="saveItems" />
      <tng-split-button label="Above" placement="top-end" [items]="saveItems" />
    </web-demo>

    <web-demo title="Loading and disabled" [code]="stateCode" [ts]="itemsTs">
      <tng-split-button label="Publishing" [loading]="true" [items]="saveItems" />
      <tng-split-button label="Disabled" [disabled]="true" [items]="saveItems" />
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The trigger is a button with <code>aria-haspopup="menu"</code>, <code>aria-expanded</code> and an accessible name (<code>menuLabel</code>, default "More actions").</li>
      <li>Enter, Space, click or ArrowDown on the trigger opens the menu and focuses the first item.</li>
      <li>Arrow keys, Home, End and typing a letter move inside the menu; Escape closes it and focus returns to the trigger.</li>
      <li>The primary button and the trigger are two tab stops. While <code>loading</code> the primary button is blocked and announced busy.</li>
      <li>Provide a translated <code>menuLabel</code> for non English apps.</li>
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
