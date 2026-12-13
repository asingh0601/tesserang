import { DecimalPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { TngCompareCollapsed, TngCompareSplit } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngCompareSplit, DemoBlock, DecimalPipe],
  template: `
    <h1>Compare split</h1>
    <p class="lead">
      Two panes of any content with a draggable divider, built for comparing: before and after text, two tables, two images, two code listings.
      Project the panes with <code>tngCompareStart</code> and <code>tngCompareEnd</code> and bind <code>[(position)]</code>.
    </p>

    <web-demo title="Before and after text" [code]="textCode" [ts]="textTs">
      <tng-compare-split [(position)]="pos" startLabel="Original" endLabel="Edited" style="height: 15rem">
        <pre tngCompareStart class="code code--old">{{ before }}</pre>
        <pre tngCompareEnd class="code code--new">{{ after }}</pre>
      </tng-compare-split>
      <p class="muted">Divider at {{ pos() | number: '1.0-0' }}%. Drag it, use the arrow keys, Home and End, or double click it to collapse a side.</p>
    </web-demo>

    <web-demo title="Top and bottom, with the collapsed side bound" [code]="verticalCode" [ts]="verticalTs">
      <tng-compare-split orientation="vertical" [(collapsed)]="collapsed" [position]="35" startLabel="Query" endLabel="Result" style="height: 16rem">
        <div tngCompareStart><code>SELECT name, total FROM orders WHERE total &gt; 500;</code></div>
        <table tngCompareEnd class="grid">
          <thead><tr><th>name</th><th>total</th></tr></thead>
          <tbody>
            @for (r of rows; track r[0]) {
              <tr><td>{{ r[0] }}</td><td>{{ r[1] }}</td></tr>
            }
          </tbody>
        </table>
      </tng-compare-split>
      <p class="muted">Collapsed side: {{ collapsed() ?? 'none' }}</p>
    </web-demo>

    <web-demo title="Two panels with a minimum size and a remembered position" [code]="storeCode">
      <tng-compare-split [minSize]="25" storageKey="tng-demo-compare" startLabel="Revision 1" endLabel="Revision 2" style="height: 11rem">
        <div tngCompareStart class="swatch swatch--a">Revision 1</div>
        <div tngCompareEnd class="swatch swatch--b">Revision 2</div>
      </tng-compare-split>
      <p class="muted">Neither side can get under 25%. Reload the page: the divider stays where you left it.</p>
    </web-demo>

    <web-demo title="Stacks on narrow containers" [code]="stackCode">
      <tng-compare-split [stackBelow]="520" startLabel="Plan A" endLabel="Plan B" style="height: 14rem">
        <div tngCompareStart class="swatch swatch--a">Plan A: side by side above 520px of width</div>
        <div tngCompareEnd class="swatch swatch--b">Plan B: stacked below it</div>
      </tng-compare-split>
    </web-demo>

    <h2>Why not the splitter</h2>
    <p>
      The splitter divides a layout into any number of panels and reports sizes after a drag. Compare split is a different tool for a different job:
      exactly two named panes, a two-way <code>position</code> and <code>collapsed</code>, collapse by double click, a stored position, stacking on narrow
      containers and spoken sizes for the divider. Folding that into the splitter would have meant a second, incompatible content model inside it, so it
      stays a small separate component and the two share only the idea of a separator role.
    </p>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The divider is a focusable <code>separator</code> with <code>aria-valuenow</code>, a minimum, a maximum and a spoken value (<code>valueTextTemplate</code>). The two panes are labelled regions.</li>
      <li>Arrow keys move it by <code>keyStep</code> percent (Left and Right side by side, Up and Down when stacked vertically, mirrored in right-to-left pages), Home and End go to the limits, Enter collapses the smaller side or restores it.</li>
      <li>A collapsed pane is inert and hidden from assistive technology; the divider stays so it can be dragged back out.</li>
      <li>The divider uses <code>touch-action: none</code>, so a finger drag moves it without scrolling the page, and it grows on coarse pointers.</li>
      <li>Every label is an input. Colours come from the theme tokens, so dark mode follows.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.5rem 0 0; }
    .code { margin: 0; font: 0.8rem/1.5 ui-monospace, Consolas, monospace; white-space: pre-wrap; }
    .code--old, .code--new { box-sizing: border-box; height: 100%; padding: 0.75rem 1rem; }
    .code--old { background: color-mix(in srgb, var(--tng-danger) 9%, var(--tng-surface)); }
    .code--new { background: color-mix(in srgb, var(--tng-success) 10%, var(--tng-surface)); }
    .code--old::before, .code--new::before { display: block; margin-bottom: 0.6rem; font: 700 0.6875rem/1 var(--tng-font, system-ui); letter-spacing: 0.06em; text-transform: uppercase; }
    .code--old::before { content: 'Original'; color: color-mix(in srgb, var(--tng-danger) 78%, var(--tng-text)); }
    .code--new::before { content: 'Edited'; color: color-mix(in srgb, var(--tng-success) 78%, var(--tng-text)); }
    .grid { border-collapse: collapse; width: 100%; font-size: 0.85rem; }
    .grid th, .grid td { text-align: left; padding: 0.3rem 0.5rem; border-bottom: 1px solid var(--tng-border); }
    .swatch { display: flex; align-items: center; justify-content: center; height: 100%; text-align: center; font-weight: 600; border-radius: 6px; padding: 0.5rem; }
    .swatch--a { background: color-mix(in srgb, var(--tng-primary) 18%, var(--tng-surface)); }
    .swatch--b { background: color-mix(in srgb, var(--tng-warning) 22%, var(--tng-surface)); }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class CompareSplitPage {
  protected readonly pos = signal(50);
  protected readonly collapsed = signal<TngCompareCollapsed>(null);
  protected readonly before = `function total(items) {
  let sum = 0;
  for (const i of items) {
    sum += i.price;
  }
  return sum;
}`;
  protected readonly after = `function total(items, taxRate = 0) {
  const sum = items.reduce((s, i) => s + i.price * i.qty, 0);
  return sum * (1 + taxRate);
}`;
  protected readonly rows = [
    ['Acme Ltd', '1,240'],
    ['Birch & Co', '980'],
    ['Cedar Works', '760'],
    ['Delta Foods', '655'],
    ['Elm Studio', '530'],
  ];

  protected readonly textCode = `<tng-compare-split [(position)]="pos" startLabel="Original" endLabel="Edited" style="height: 15rem">
  <pre tngCompareStart>{{ before }}</pre>
  <pre tngCompareEnd>{{ after }}</pre>
</tng-compare-split>`;
  protected readonly textTs = `import { Component, signal } from '@angular/core';
import { TngCompareSplit } from 'tesserang';

@Component({ imports: [TngCompareSplit], template: \`<!-- the HTML tab -->\` })
export class Diff {
  pos = signal(50); // percent of the first pane
  before = 'function total(items) { ... }';
  after = 'function total(items, taxRate = 0) { ... }';
}`;

  protected readonly verticalCode = `<tng-compare-split orientation="vertical" [(collapsed)]="collapsed" [position]="35" style="height: 16rem">
  <div tngCompareStart>SELECT name, total FROM orders ...</div>
  <table tngCompareEnd>...</table>
</tng-compare-split>`;
  protected readonly verticalTs = `collapsed = signal<TngCompareCollapsed>(null); // 'start' | 'end' | null`;

  protected readonly storeCode = `<tng-compare-split [minSize]="25" storageKey="my-compare" startLabel="Revision 1" endLabel="Revision 2" style="height: 11rem">
  <div tngCompareStart>Revision 1</div>
  <div tngCompareEnd>Revision 2</div>
</tng-compare-split>`;

  protected readonly stackCode = `<tng-compare-split [stackBelow]="520" style="height: 14rem">
  <div tngCompareStart>Plan A</div>
  <div tngCompareEnd>Plan B</div>
</tng-compare-split>`;
}
