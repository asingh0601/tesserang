import { Component, signal } from '@angular/core';
import { TngBottomSheet, TngButton, TngSheetDismissReason } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './bottom-sheet-page.en.json';

registerEn('bottom-sheet', en);

@Component({
  imports: [TngBottomSheet, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'bottom-sheet.title' | t }}</h1>
    <p class="lead" [tHtml]="'bottom-sheet.lead'"></p>

    <web-demo [title]="'bottom-sheet.demos.snap.title' | t" [code]="basicCode" [ts]="basicTs">
      <button tng-button (click)="open.set(true)">Open filters</button>
      <p class="muted">{{ 'bottom-sheet.demos.snap.status' | t: { n: snap() + 1, reason: reason() } }}</p>
      <tng-bottom-sheet [(open)]="open" [(snapIndex)]="snap" [snapPoints]="[25, 60, 100]" ariaLabel="Filters" (dismissed)="reason.set($event)">
        <div tngSheetHeader class="head">
          <h2>Filters</h2>
          <button tng-button size="sm" variant="text" (click)="open.set(false)">Done</button>
        </div>
        @for (g of groups; track g) {
          <fieldset class="group">
            <legend>{{ g }}</legend>
            @for (o of options; track o) {
              <label class="opt"><input type="checkbox" /> {{ o }} {{ g.toLowerCase() }}</label>
            }
          </fieldset>
        }
      </tng-bottom-sheet>
    </web-demo>

    <web-demo [title]="'bottom-sheet.demos.locked.title' | t" [code]="lockedCode">
      <button tng-button variant="outline" (click)="pinned.set(true)">Open order summary</button>
      <tng-bottom-sheet [(open)]="pinned" [dismissible]="false" [snapPoints]="[35, 80]" [backdrop]="false" ariaLabel="Order summary">
        <div tngSheetHeader class="head"><h2>Order summary</h2></div>
        <p>Three items, $128.40 with shipping.</p>
        <button tng-button (click)="pinned.set(false)">Place order</button>
        <p class="muted">{{ 'bottom-sheet.demos.locked.note' | t }}</p>
      </tng-bottom-sheet>
    </web-demo>

    <web-demo [title]="'bottom-sheet.demos.panel.title' | t" [code]="panelCode">
      <button tng-button variant="outline" (click)="panel.set(!panel())">{{ (panel() ? 'bottom-sheet.demos.panel.hideConsole' : 'bottom-sheet.demos.panel.showConsole') | t }}</button>
      <tng-bottom-sheet [(open)]="panel" [modal]="false" [snapPoints]="[20, 45]" maxWidth="44rem" ariaLabel="Console">
        <div tngSheetHeader class="head"><h2>Console</h2></div>
        <pre class="log">12:01:03 build started
12:01:04 compiled 214 modules
12:01:05 no errors
12:01:09 watching for changes</pre>
      </tng-bottom-sheet>
      <p class="muted">{{ 'bottom-sheet.demos.panel.note' | t }}</p>
    </web-demo>

    <h2>{{ 'bottom-sheet.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'bottom-sheet.a11y.modal'"></li>
      <li [tHtml]="'bottom-sheet.a11y.handle'"></li>
      <li [tHtml]="'bottom-sheet.a11y.drag'"></li>
      <li [tHtml]="'bottom-sheet.a11y.snapPoints'"></li>
      <li [tHtml]="'bottom-sheet.a11y.padding'"></li>
      <li [tHtml]="'bottom-sheet.a11y.layer'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.5rem 0 0; }
    .head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0 1rem 0.5rem; }
    .head h2 { margin: 0; font-size: 1.1rem; }
    .group { border: 1px solid var(--tng-border); border-radius: 8px; margin: 0 0 0.75rem; padding: 0.5rem 0.75rem; }
    .group legend { font-weight: 600; padding: 0 0.25rem; }
    .opt { display: flex; align-items: center; gap: 0.5rem; padding: 0.35rem 0; min-height: 2rem; }
    .log { margin: 0; font: 0.8rem/1.6 ui-monospace, Consolas, monospace; white-space: pre-wrap; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class BottomSheetPage {
  protected readonly open = signal(false);
  protected readonly snap = signal(0);
  protected readonly reason = signal<TngSheetDismissReason | 'none'>('none');
  protected readonly pinned = signal(false);
  protected readonly panel = signal(false);
  protected readonly groups = ['Category', 'Brand', 'Colour', 'Size'];
  protected readonly options = ['Any', 'New', 'Popular', 'On sale'];

  protected readonly basicCode = `<button tng-button (click)="open.set(true)">Open filters</button>

<tng-bottom-sheet [(open)]="open" [(snapIndex)]="snap" [snapPoints]="[25, 60, 100]" ariaLabel="Filters" (dismissed)="reason.set($event)">
  <div tngSheetHeader>
    <h2>Filters</h2>
  </div>
  <!-- any content; it scrolls inside the sheet -->
  <label><input type="checkbox" /> On sale</label>
</tng-bottom-sheet>`;
  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { TngBottomSheet, TngSheetDismissReason } from 'tesserang';

@Component({ imports: [TngBottomSheet], template: \`<!-- the HTML tab -->\` })
export class Filters {
  open = signal(false);
  snap = signal(0); // index into the sorted snap points
  reason = signal<TngSheetDismissReason | 'none'>('none'); // 'escape' | 'backdrop' | 'drag' | 'handle'
}`;

  protected readonly lockedCode = `<tng-bottom-sheet [(open)]="pinned" [dismissible]="false" [snapPoints]="[35, 80]" [backdrop]="false" ariaLabel="Order summary">
  <div tngSheetHeader><h2>Order summary</h2></div>
  <button tng-button (click)="pinned.set(false)">Place order</button>
</tng-bottom-sheet>`;

  protected readonly panelCode = `<tng-bottom-sheet [(open)]="panel" [modal]="false" [snapPoints]="[20, 45]" maxWidth="44rem" ariaLabel="Console">
  <div tngSheetHeader><h2>Console</h2></div>
  <pre>...</pre>
</tng-bottom-sheet>`;
}
