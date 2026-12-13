import { Component, signal, viewChild } from '@angular/core';
import { TngButton, TngDashboardGrid, TngDashboardItem, TngDashboardWidgetDef, tngGridMove, tngGridRestore } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngDashboardGrid, TngDashboardWidgetDef, TngButton, DemoBlock],
  template: `
    <h1>Dashboard grid</h1>
    <p class="lead">
      A grid of widgets you drag and resize. Bind <code>[(layout)]</code> to a list of <code>{{ '{ id, x, y, w, h }' }}</code> cells, give each
      widget a template with <code>tngDashboardWidget</code> and switch <code>[(editing)]</code> on to rearrange. Widgets snap to cells, push
      each other down or float up, and the whole thing works from the keyboard. The layout maths is a set of pure functions you can use without the component.
    </p>

    <web-demo title="Editable dashboard with add, remove and save" [code]="basicCode" [ts]="basicTs">
      <div class="bar">
        <button tng-button size="sm" [variant]="editing() ? 'solid' : 'outline'" (click)="editing.set(!editing())" [attr.aria-pressed]="editing()">
          {{ editing() ? 'Done' : 'Edit layout' }}
        </button>
        <button tng-button size="sm" variant="outline" (click)="addWidget()">Add widget</button>
        <button tng-button size="sm" variant="text" (click)="saved.set(grid.serialize())">Save</button>
        <button tng-button size="sm" variant="text" (click)="grid.restore(saved())" [disabled]="!saved()">Restore</button>
      </div>
      <tng-dashboard-grid #grid [(layout)]="layout" [(editing)]="editing" [rowHeight]="64" (widgetRemoved)="removed.set($event + '')">
        <ng-template tngDashboardWidget="revenue">
          <div class="kpi"><small>Revenue</small><strong>$48,210</strong><span class="up">+12.4%</span></div>
        </ng-template>
        <ng-template tngDashboardWidget="orders">
          <div class="kpi"><small>Orders</small><strong>1,284</strong><span class="up">+3.1%</span></div>
        </ng-template>
        <ng-template tngDashboardWidget="refunds">
          <div class="kpi"><small>Refunds</small><strong>27</strong><span class="down">-0.8%</span></div>
        </ng-template>
        <ng-template tngDashboardWidget="activity">
          <strong>Recent activity</strong>
          <ul class="list">
            <li>Maya shipped order 1042</li>
            <li>Ravi refunded order 1038</li>
            <li>Lena added a coupon</li>
            <li>Tomas updated pricing</li>
            <li>Maya closed ticket 77</li>
          </ul>
        </ng-template>
        <ng-template tngDashboardWidget="traffic">
          <strong>Traffic this week</strong>
          <div class="bars" aria-hidden="true">
            @for (b of bars; track $index) {
              <i [style.height.%]="b"></i>
            }
          </div>
        </ng-template>
        <ng-template tngDashboardWidget="*" let-item>
          <strong>{{ item.title }}</strong>
          <p class="muted">Added from the toolbar.</p>
        </ng-template>
      </tng-dashboard-grid>
      <p class="muted">Layout now: <code>{{ summary() }}</code>{{ removed() ? ' · removed ' + removed() : '' }}</p>
    </web-demo>

    <web-demo title="Locked widget, no compaction and size limits" [code]="lockedCode" [ts]="lockedTs">
      <tng-dashboard-grid [(layout)]="pinned" [editing]="true" [compact]="false" [columns]="8" [rowHeight]="56" [removable]="false">
        <ng-template tngDashboardWidget="header"><strong>Pinned header (locked)</strong></ng-template>
        <ng-template tngDashboardWidget="a" let-item>Min 2 x 1, max 4 x 3. Now {{ item.w }} x {{ item.h }}</ng-template>
        <ng-template tngDashboardWidget="b">Stays where you drop it, only pushed down when in the way.</ng-template>
      </tng-dashboard-grid>
    </web-demo>

    <web-demo title="Restoring bad saved data" [code]="restoreCode" [ts]="restoreTs">
      <p class="muted">The saved text below has a duplicate id, a zero size, a negative position, a widget wider than the grid and an overlap.</p>
      <pre class="raw">{{ badJson }}</pre>
      <tng-dashboard-grid [layout]="repaired" [rowHeight]="44">
        <ng-template tngDashboardWidget="*" let-item>{{ item.id }} at {{ item.x }},{{ item.y }} ({{ item.w }}x{{ item.h }})</ng-template>
      </tng-dashboard-grid>
    </web-demo>

    <web-demo title="The pure layout engine" [code]="engineCode" [ts]="engineTs">
      <p>
        <code>tngGridMove</code> puts <em>revenue</em> at column 3: <code>{{ engineResult }}</code>
      </p>
    </web-demo>

    <h2>Why a new component, not the splitter or masonry</h2>
    <p>
      The splitter divides one box into resizable panes and masonry packs items by content height. A dashboard needs free two-dimensional placement
      with collisions, locking and size limits, which neither does, so the grid has its own engine.
    </p>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>In edit mode every unlocked widget is a tab stop. Press Space or Enter to pick it up, the arrow keys move it one cell, Shift with the arrows resizes it, Space or Enter drops it and Escape cancels. Leaving the widget cancels too. The model changes only on drop.</li>
      <li>A live region announces each step (for example "Revenue at column 3, row 1") and says when a key press can go no further. With compaction on, Up and Down jump past a neighbour when a single row would be undone at once. Every sentence is overridable through <code>texts</code>.</li>
      <li>Drag by the grip, resize from any edge or corner. The grip and handles use <code>touch-action: none</code> so touch drags never scroll the page, while the widget bodies scroll normally. Handles grow on coarse pointers.</li>
      <li>Below the <code>breakpoint</code> width (container, not window) the grid becomes one column in reading order and edit mode is off, because a drag grid is not usable there. Use <code>[breakpoint]="0"</code> to never stack.</li>
      <li>Locked widgets cannot be dragged or resized and nothing can be dropped onto them. The grid is read-only until <code>editing</code> is on. The layout is mirrored in right-to-left pages.</li>
      <li>Not included: auto-scroll of the page while dragging near an edge, and keyboard reordering while stacked.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .bar { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.75rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.5rem 0 0; }
    .muted code, .raw { word-break: break-all; }
    .kpi { display: flex; flex-direction: column; gap: 0.15rem; }
    .kpi small { color: var(--tng-text-muted); }
    .kpi strong { font-size: 1.5rem; }
    .up { color: var(--tng-success); font-size: 0.85rem; }
    .down { color: var(--tng-danger); font-size: 0.85rem; }
    .list { margin: 0.4rem 0 0; padding-left: 1.1rem; line-height: 1.6; }
    .bars { display: flex; align-items: flex-end; gap: 6px; height: 60%; min-height: 2rem; margin-top: 0.5rem; }
    .bars i { flex: 1; background: var(--tng-primary); border-radius: 3px 3px 0 0; opacity: 0.85; }
    .raw { background: var(--tng-surface-raised); border: 1px solid var(--tng-border); border-radius: 8px; padding: 0.5rem; font-size: 0.75rem; white-space: pre-wrap; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class DashboardGridPage {
  protected readonly gridCmp = viewChild.required<TngDashboardGrid>('grid');
  protected readonly editing = signal(false);
  protected readonly saved = signal('');
  protected readonly removed = signal('');
  protected readonly bars = [40, 62, 55, 78, 90, 66, 48];
  private n = 0;

  protected readonly layout = signal<TngDashboardItem[]>([
    { id: 'revenue', x: 0, y: 0, w: 3, h: 2, title: 'Revenue' },
    { id: 'orders', x: 3, y: 0, w: 3, h: 2, title: 'Orders' },
    { id: 'refunds', x: 6, y: 0, w: 3, h: 2, title: 'Refunds' },
    { id: 'activity', x: 9, y: 0, w: 3, h: 4, minW: 3, minH: 3, title: 'Recent activity' },
    { id: 'traffic', x: 0, y: 2, w: 9, h: 3, minW: 4, minH: 2, title: 'Traffic' },
  ]);

  protected readonly pinned = signal<TngDashboardItem[]>([
    { id: 'header', x: 0, y: 0, w: 8, h: 1, locked: true, title: 'Header' },
    { id: 'a', x: 0, y: 1, w: 3, h: 2, minW: 2, minH: 1, maxW: 4, maxH: 3, title: 'Resizable' },
    { id: 'b', x: 4, y: 3, w: 4, h: 2, title: 'Free' },
  ]);

  protected readonly badJson = JSON.stringify([
    { id: 'one', x: 0, y: 0, w: 6, h: 2 },
    { id: 'one', x: 9, y: 9, w: 1, h: 1 },
    { id: 'two', x: -3, y: 0.4, w: 0, h: 'tall' },
    { id: 'three', x: 4, y: 0, w: 40, h: 1 },
    'junk',
  ]);
  protected readonly repaired = tngGridRestore(this.badJson, 12);
  protected readonly engineResult = JSON.stringify(
    tngGridMove([{ id: 'revenue', x: 0, y: 0, w: 3, h: 2 }, { id: 'orders', x: 3, y: 0, w: 3, h: 2 }], 'revenue', 3, 0, 12).map((i) => `${i.id}@${i.x},${i.y}`),
  );

  protected summary(): string {
    return this.layout().map((i) => `${i.id}@${i.x},${i.y} ${i.w}x${i.h}`).join(' · ');
  }

  protected addWidget(): void {
    this.n++;
    this.gridCmp().addWidget({ id: 'note' + this.n, title: 'Note ' + this.n, w: 3, h: 2 });
  }

  protected readonly basicCode = `<button tng-button (click)="editing.set(!editing())">Edit layout</button>
<button tng-button (click)="grid.addWidget({ id: 'note1', title: 'Note', w: 3, h: 2 })">Add widget</button>
<button tng-button (click)="saved.set(grid.serialize())">Save</button>
<button tng-button (click)="grid.restore(saved())">Restore</button>

<tng-dashboard-grid #grid [(layout)]="layout" [(editing)]="editing" [rowHeight]="64">
  <ng-template tngDashboardWidget="revenue">
    <small>Revenue</small> <strong>$48,210</strong>
  </ng-template>
  <ng-template tngDashboardWidget="orders">Orders: 1,284</ng-template>
  <!-- the id * is the template for every widget without its own -->
  <ng-template tngDashboardWidget="*" let-item>{{ item.title }}</ng-template>
</tng-dashboard-grid>`;
  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { TngDashboardGrid, TngDashboardItem, TngDashboardWidgetDef } from 'tesserang';

@Component({
  imports: [TngDashboardGrid, TngDashboardWidgetDef],
  template: \`<!-- the HTML tab -->\`,
})
export class Dashboard {
  editing = signal(false);
  saved = signal('');
  layout = signal<TngDashboardItem[]>([
    { id: 'revenue', x: 0, y: 0, w: 3, h: 2, title: 'Revenue' },
    { id: 'orders', x: 3, y: 0, w: 3, h: 2, title: 'Orders' },
    { id: 'activity', x: 9, y: 0, w: 3, h: 4, minW: 3, minH: 3, title: 'Recent activity' },
  ]);
}`;

  protected readonly lockedCode = `<tng-dashboard-grid [(layout)]="pinned" [editing]="true" [compact]="false" [columns]="8" [rowHeight]="56" [removable]="false">
  <ng-template tngDashboardWidget="header">Pinned header (locked)</ng-template>
  <ng-template tngDashboardWidget="a" let-item>{{ item.w }} x {{ item.h }}</ng-template>
  <ng-template tngDashboardWidget="b">Stays where you drop it</ng-template>
</tng-dashboard-grid>`;
  protected readonly lockedTs = `pinned = signal<TngDashboardItem[]>([
  { id: 'header', x: 0, y: 0, w: 8, h: 1, locked: true },
  { id: 'a', x: 0, y: 1, w: 3, h: 2, minW: 2, minH: 1, maxW: 4, maxH: 3 },
  { id: 'b', x: 4, y: 3, w: 4, h: 2 },
]);`;

  protected readonly restoreCode = `<tng-dashboard-grid [layout]="repaired" [rowHeight]="44">
  <ng-template tngDashboardWidget="*" let-item>{{ item.id }} at {{ item.x }},{{ item.y }}</ng-template>
</tng-dashboard-grid>`;
  protected readonly restoreTs = `import { tngGridRestore } from 'tesserang';

// Broken JSON gives []. Bad entries are dropped or repaired; overlaps are resolved.
const repaired = tngGridRestore(localStorage.getItem('dashboard'), 12);`;

  protected readonly engineCode = `<!-- no component needed -->`;
  protected readonly engineTs = `import { tngGridCompact, tngGridMove, tngGridPlace, tngGridResize } from 'tesserang';

const layout = [
  { id: 'revenue', x: 0, y: 0, w: 3, h: 2 },
  { id: 'orders', x: 3, y: 0, w: 3, h: 2 },
];
const moved = tngGridMove(layout, 'revenue', 3, 0, 12);       // orders is pushed down
const bigger = tngGridResize(layout, 'orders', { w: 6, h: 3 }, 12);
const added = tngGridPlace(layout, { id: 'new', w: 4, h: 2 }, 12); // first free spot
const clean = tngGridCompact(layout, 12);                      // resolves overlaps and floats up`;
}
