import { Component, signal, viewChild } from '@angular/core';
import { TngButton, TngDashboardGrid, TngDashboardItem, TngDashboardWidgetDef, tngGridMove, tngGridRestore } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './dashboard-grid-page.en.json';

registerEn('dashboard-grid', en);

@Component({
  imports: [TngDashboardGrid, TngDashboardWidgetDef, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'dashboard-grid.title' | t }}</h1>
    <p class="lead" [tHtml]="'dashboard-grid.lead'"></p>

    <web-demo [title]="'dashboard-grid.demos.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <div class="bar">
        <button tng-button size="sm" [variant]="editing() ? 'solid' : 'outline'" (click)="editing.set(!editing())" [attr.aria-pressed]="editing()">
          {{ (editing() ? 'dashboard-grid.demos.basic.done' : 'dashboard-grid.demos.basic.edit') | t }}
        </button>
        <button tng-button size="sm" variant="outline" (click)="addWidget()">{{ 'dashboard-grid.demos.basic.add' | t }}</button>
        <button tng-button size="sm" variant="text" (click)="saved.set(grid.serialize())">{{ 'dashboard-grid.demos.basic.save' | t }}</button>
        <button tng-button size="sm" variant="text" (click)="grid.restore(saved())" [disabled]="!saved()">{{ 'dashboard-grid.demos.basic.restore' | t }}</button>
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
      <p class="muted">{{ 'dashboard-grid.demos.basic.layoutNow' | t }} <code>{{ summary() }}</code>{{ removed() ? ('dashboard-grid.demos.basic.removed' | t: { id: removed() }) : '' }}</p>
    </web-demo>

    <web-demo [title]="'dashboard-grid.demos.locked.title' | t"[code]="lockedCode" [ts]="lockedTs">
      <tng-dashboard-grid [(layout)]="pinned" [editing]="true" [compact]="false" [columns]="8" [rowHeight]="56" [removable]="false">
        <ng-template tngDashboardWidget="header"><strong>Pinned header (locked)</strong></ng-template>
        <ng-template tngDashboardWidget="a" let-item>Min 2 x 1, max 4 x 3. Now {{ item.w }} x {{ item.h }}</ng-template>
        <ng-template tngDashboardWidget="b">Stays where you drop it, only pushed down when in the way.</ng-template>
      </tng-dashboard-grid>
    </web-demo>

    <web-demo [title]="'dashboard-grid.demos.restore.title' | t" [code]="restoreCode" [ts]="restoreTs">
      <p class="muted">{{ 'dashboard-grid.demos.restore.note' | t }}</p>
      <pre class="raw">{{ badJson }}</pre>
      <tng-dashboard-grid [layout]="repaired" [rowHeight]="44">
        <ng-template tngDashboardWidget="*" let-item>{{ item.id }} at {{ item.x }},{{ item.y }} ({{ item.w }}x{{ item.h }})</ng-template>
      </tng-dashboard-grid>
    </web-demo>

    <web-demo [title]="'dashboard-grid.demos.engine.title' | t" [code]="engineCode" [ts]="engineTs">
      <p [tHtml]="'dashboard-grid.demos.engine.text'" [tHtmlParams]="{ result: engineResult }"></p>
    </web-demo>

    <h2>{{ 'dashboard-grid.why.heading' | t }}</h2>
    <p>{{ 'dashboard-grid.why.text' | t }}</p>

    <h2>{{ 'dashboard-grid.a11y.heading' | t }}</h2>
    <ul>
      <li>{{ 'dashboard-grid.a11y.edit' | t }}</li>
      <li [tHtml]="'dashboard-grid.a11y.live'"></li>
      <li [tHtml]="'dashboard-grid.a11y.touch'"></li>
      <li [tHtml]="'dashboard-grid.a11y.breakpoint'"></li>
      <li [tHtml]="'dashboard-grid.a11y.locked'"></li>
      <li>{{ 'dashboard-grid.a11y.notIncluded' | t }}</li>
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
