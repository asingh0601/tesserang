import { Component, signal } from '@angular/core';
import { TngButton, TngWindow, TngWindowPoint, TngWindowSize } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngWindow, TngButton, DemoBlock],
  template: `
    <h1>Window</h1>
    <p class="lead">
      A floating, non-modal window: drag it by the title bar, resize it from any edge or corner, minimise it to a chip,
      maximise it, and stack several of them. The page behind stays usable. On a phone it opens maximised.
    </p>

    <web-demo title="Two windows that stack" [code]="stackCode" [ts]="stackTs">
      <div class="row">
        <button tng-button (click)="openBoth()">Open two windows</button>
        <button tng-button variant="outline" (click)="notes.set(true)">Notes only</button>
        <button tng-button variant="outline" (click)="inspector.set(true)">Inspector only</button>
      </div>
      <p class="muted">Click a window to bring it in front of the other one. Drag the title bar, double click it to maximise.</p>

      <tng-window header="Notes" [(open)]="notes" [position]="{ x: 56, y: 96 }" [size]="{ width: 360, height: 260 }" ariaLabel="Meeting notes">
        <p>Agenda for Thursday</p>
        <ul>
          <li>Review the release checklist</li>
          <li>Decide on the pricing page copy</li>
          <li>Plan the accessibility audit</li>
        </ul>
        <div tngFooter><button tng-button size="sm" (click)="notes.set(false)">Done</button></div>
      </tng-window>

      <tng-window header="Inspector" [(open)]="inspector" [position]="{ x: 200, y: 160 }" [size]="{ width: 340, height: 240 }" [closeOnEscape]="true">
        <p>Selected: <code>order-4821</code></p>
        <p class="muted">Press Escape while this window has focus to close it. The other window stays open.</p>
        <label>Quick note <input class="field" type="text" placeholder="Type here" /></label>
      </tng-window>
    </web-demo>

    <web-demo title="Position and size as models" [code]="modelCode" [ts]="modelTs">
      <button tng-button (click)="panel.set(true)">Open the panel</button>
      <p class="muted">
        Position <code>{{ pos()?.x ?? '-' }}, {{ pos()?.y ?? '-' }}</code> · size <code>{{ size().width }} × {{ size().height }}</code>
        (move or resize it and watch the numbers).
      </p>
      <tng-window header="Live panel" [(open)]="panel" [(position)]="pos" [(size)]="size" [minWidth]="260" [minHeight]="160" [maxWidth]="640" [maxHeight]="480">
        <p>This window is between 260 × 160 and 640 × 480 and cannot leave the screen.</p>
      </tng-window>
    </web-demo>

    <web-demo title="Fixed window with a header slot" [code]="fixedCode" [ts]="fixedTs">
      <button tng-button variant="outline" (click)="fixed.set(true)">Open the fixed window</button>
      <tng-window header="Export" [(open)]="fixed" [resizable]="false" [minimizable]="false" [maximizable]="false" [position]="{ x: 120, y: 120 }" [size]="{ width: 320, height: 200 }">
        <span tngHeader> &middot; 3 files</span>
        <p>Not resizable, minimisable or maximisable; it can still be dragged and closed.</p>
        <div tngFooter>
          <button tng-button variant="outline" size="sm" (click)="fixed.set(false)">Cancel</button>
          <button tng-button size="sm" (click)="fixed.set(false)">Export</button>
        </div>
      </tng-window>
    </web-demo>

    <h2>Behaviour</h2>
    <ul>
      <li><strong>Stacking.</strong> Opening or pressing inside a window brings it to the front. <code>TngWindowManager</code> keeps the order; inject it to read <code>topId()</code> or call <code>bringToFront(id)</code>.</li>
      <li><strong>Inside the viewport.</strong> Dragging, resizing and keyboard moves stop at the screen edges, and a browser resize pulls the window back in. The maths are exported as <code>tngWindowMove</code>, <code>tngWindowResize</code>, <code>tngWindowClamp</code> and <code>tngWindowKeyboard</code>.</li>
      <li><strong>Minimise.</strong> The window hides and a chip with its title appears at the bottom of the screen; the chip restores it and returns focus into the window.</li>
      <li><strong>Phones.</strong> At 480px and narrower the window opens maximised (<code>maximizeOnMobile</code>, <code>mobileBreakpoint</code>); the restore button returns it to a floating window. Touch dragging and resizing use pointer events, with larger handles on touch screens.</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The window is <code>role="dialog"</code> with <code>aria-modal="false"</code> and is named by <code>ariaLabel</code> or its header.</li>
      <li>Focus moves into the window when it opens (the first control, not the title bar buttons) and returns to the element that opened it when it closes.</li>
      <li><kbd>Alt</kbd> + arrow keys move the window; <kbd>Alt</kbd> + <kbd>Shift</kbd> + arrow keys resize it from the bottom right corner (<code>keyboardStep</code> pixels at a time).</li>
      <li><kbd>Esc</kbd> closes the window that has focus when <code>closeOnEscape</code> is set; other windows stay open. Every button label is an input.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .muted { color: var(--tng-text-muted); }
    .field { display: block; width: 100%; margin-top: 0.25rem; padding: 0.4rem 0.6rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius-sm); background: var(--tng-surface); color: var(--tng-text); font: inherit; }
    kbd { padding: 0.05rem 0.35rem; border: 1px solid var(--tng-border); border-radius: 4px; background: var(--tng-surface-raised); font-size: 0.85em; }
  `,
})
export class WindowPage {
  protected readonly notes = signal(false);
  protected readonly inspector = signal(false);
  protected readonly panel = signal(false);
  protected readonly fixed = signal(false);
  protected readonly pos = signal<TngWindowPoint | null>(null);
  protected readonly size = signal<TngWindowSize>({ width: 380, height: 260 });

  protected openBoth(): void {
    this.notes.set(true);
    this.inspector.set(true);
  }

  protected readonly stackCode = `<button tng-button (click)="notes.set(true); inspector.set(true)">Open two windows</button>

<tng-window header="Notes" [(open)]="notes" [position]="{ x: 56, y: 96 }" [size]="{ width: 360, height: 260 }">
  <p>Agenda for Thursday</p>
  <div tngFooter><button tng-button size="sm" (click)="notes.set(false)">Done</button></div>
</tng-window>

<tng-window header="Inspector" [(open)]="inspector" [position]="{ x: 200, y: 160 }" [closeOnEscape]="true">
  <p>Selected: order-4821</p>
</tng-window>`;
  protected readonly stackTs = `import { Component, signal } from '@angular/core';
import { TngButton, TngWindow } from 'tesserang';

@Component({
  imports: [TngButton, TngWindow],
  templateUrl: './workspace.html',
})
export class Workspace {
  protected readonly notes = signal(false);
  protected readonly inspector = signal(false);
}`;
  protected readonly modelCode = `<tng-window
  header="Live panel"
  [(open)]="panel"
  [(position)]="pos"
  [(size)]="size"
  [minWidth]="260" [minHeight]="160"
  [maxWidth]="640" [maxHeight]="480">
  ...
</tng-window>`;
  protected readonly modelTs = `import { signal } from '@angular/core';
import { TngWindowPoint, TngWindowSize } from 'tesserang';

panel = signal(false);
pos = signal<TngWindowPoint | null>(null); // null: placed by cascade on open
size = signal<TngWindowSize>({ width: 380, height: 260 });`;
  protected readonly fixedCode = `<tng-window header="Export" [(open)]="fixed" [resizable]="false" [minimizable]="false" [maximizable]="false">
  <span tngHeader> &middot; 3 files</span>
  <p>Not resizable, minimisable or maximisable.</p>
  <div tngFooter>
    <button tng-button variant="outline" size="sm" (click)="fixed.set(false)">Cancel</button>
    <button tng-button size="sm">Export</button>
  </div>
</tng-window>`;
  protected readonly fixedTs = `fixed = signal(false);`;
}
