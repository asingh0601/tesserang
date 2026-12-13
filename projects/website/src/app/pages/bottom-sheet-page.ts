import { Component, signal } from '@angular/core';
import { TngBottomSheet, TngButton, TngSheetDismissReason } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngBottomSheet, TngButton, DemoBlock],
  template: `
    <h1>Bottom sheet</h1>
    <p class="lead">
      A sheet that slides up from the bottom of the screen and rests at snap points, such as 25%, 60% and 100% of the viewport height. Drag or flick it,
      or use the keyboard. Modal by default; switch <code>modal</code> off to use it as a bottom panel on desktop. Bind <code>[(open)]</code> and
      <code>[(snapIndex)]</code>.
    </p>

    <web-demo title="Snap points, drag and flick" [code]="basicCode" [ts]="basicTs">
      <button tng-button (click)="open.set(true)">Open filters</button>
      <p class="muted">Snap {{ snap() + 1 }} of 3 · last close: {{ reason() }}</p>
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

    <web-demo title="Not dismissible, two snap points" [code]="lockedCode">
      <button tng-button variant="outline" (click)="pinned.set(true)">Open order summary</button>
      <tng-bottom-sheet [(open)]="pinned" [dismissible]="false" [snapPoints]="[35, 80]" [backdrop]="false" ariaLabel="Order summary">
        <div tngSheetHeader class="head"><h2>Order summary</h2></div>
        <p>Three items, $128.40 with shipping.</p>
        <button tng-button (click)="pinned.set(false)">Place order</button>
        <p class="muted">There is no way to dismiss this sheet except the button: Escape, the backdrop and a downward drag stop at the lowest snap.</p>
      </tng-bottom-sheet>
    </web-demo>

    <web-demo title="Bottom panel on desktop (non-modal)" [code]="panelCode">
      <button tng-button variant="outline" (click)="panel.set(!panel())">{{ panel() ? 'Hide' : 'Show' }} console</button>
      <tng-bottom-sheet [(open)]="panel" [modal]="false" [snapPoints]="[20, 45]" maxWidth="44rem" ariaLabel="Console">
        <div tngSheetHeader class="head"><h2>Console</h2></div>
        <pre class="log">12:01:03 build started
12:01:04 compiled 214 modules
12:01:05 no errors
12:01:09 watching for changes</pre>
      </tng-bottom-sheet>
      <p class="muted">The page behind stays usable and scrollable. Escape closes it while focus is inside.</p>
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>A modal sheet is a <code>dialog</code> with <code>aria-modal</code>: focus moves inside (to <code>[autofocus]</code>, the first control or the handle), Tab stays inside, Escape closes it, focus returns to the opener, and the page behind is locked from scrolling without a layout jump.</li>
      <li>The handle is a button. Up and Down change the snap point, Home and End jump to the lowest and highest, Enter or Space steps up and wraps to the lowest, and Down on the lowest snap closes a dismissible sheet. Each step is announced ("Sheet height 60 percent, step 2 of 3").</li>
      <li>Drag the handle or header with a mouse, pen or finger; a flick is projected by its speed, so a hard flick down closes the sheet or skips a snap. With touch, dragging the content only takes over when the content is scrolled to the top, so scrolling is never stolen.</li>
      <li>Snap points are percentages of the viewport height; unsorted, duplicate and out-of-range values are cleaned and <code>snapIndex</code> refers to the sorted list. Pulling past the top or the lowest snap resists.</li>
      <li>The content keeps a bottom padding for the safe area (<code>env(safe-area-inset-bottom)</code>) and for the part below the screen edge, so the last line is always reachable. <code>prefers-reduced-motion</code> removes the slide. Every text is an input.</li>
      <li>The layer is moved to the end of the page body, so a transformed parent cannot clip it. Content inside stays alive while the sheet is closed; wrap heavy content in <code>&#64;if (open())</code>.</li>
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
