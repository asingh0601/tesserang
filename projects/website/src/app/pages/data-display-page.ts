import { Component, signal } from '@angular/core';
import { TngButton, TngDataView, TngMeterGroup, TngMeterItem, TngTag, TngTimeline, TngTimelineEvent, TngTreeTable, TngTreeTableColumn, TngTreeTableColumnResize, TngTreeTableNode } from 'tesserang';
import { TngOrganizationChart, TngOrgNode } from 'tesserang/diagrams';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './data-display-page.en.json';

registerEn('data-display', en);

interface Product {
  name: string;
  category: string;
  price: number;
  stock: number;
}

const PRODUCTS: Product[] = [
  { name: 'Desk lamp', category: 'Home', price: 34, stock: 12 },
  { name: 'Notebook', category: 'Office', price: 6, stock: 120 },
  { name: 'Backpack', category: 'Travel', price: 58, stock: 0 },
  { name: 'Water bottle', category: 'Outdoor', price: 18, stock: 44 },
  { name: 'Headphones', category: 'Audio', price: 89, stock: 7 },
  { name: 'Keyboard', category: 'Office', price: 72, stock: 19 },
  { name: 'Plant pot', category: 'Home', price: 15, stock: 33 },
  { name: 'Coffee mug', category: 'Home', price: 9, stock: 80 },
  { name: 'Tent', category: 'Outdoor', price: 160, stock: 4 },
  { name: 'Speaker', category: 'Audio', price: 49, stock: 21 },
];

@Component({
  imports: [TngButton, TngTimeline, TngOrganizationChart, TngMeterGroup, TngDataView, TngTreeTable, TngTag, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'data-display.title' | t }}</h1>
    <p class="lead">{{ 'data-display.lead' | t }}</p>

    <h2>{{ 'data-display.timeline.heading' | t }}</h2>
    <web-demo [title]="'data-display.timeline.alternate' | t" [code]="timelineCode">
      <tng-timeline [value]="events" align="alternate" ariaLabel="Order progress" />
    </web-demo>
    <web-demo [title]="'data-display.timeline.horizontal' | t" [code]="timelineHCode">
      <tng-timeline [value]="events" layout="horizontal" align="bottom">
        <ng-template #content let-e><strong>{{ e.title }}</strong><br /><small class="muted">{{ e.description }}</small></ng-template>
      </tng-timeline>
    </web-demo>

    <h2>{{ 'data-display.org.heading' | t }}</h2>
    <web-demo [title]="'data-display.org.selectable' | t" [code]="orgCode">
      <tng-organization-chart [value]="org" selectionMode="single" [(selection)]="picked" ariaLabel="Company structure" />
      <p class="muted">{{ 'data-display.org.selected' | t }} <code>{{ pickedName() || ('data-display.org.none' | t) }}</code>{{ 'data-display.org.selectedHelp' | t }}</p>
    </web-demo>
    <web-demo [title]="'data-display.org.tools' | t" [code]="orgToolsCode" [ts]="orgToolsTs">
      <tng-organization-chart
        [value]="bigOrg" [(collapsedIds)]="orgCollapsed" showToolbar searchable keyNav="tree"
        selectionMode="single" ariaLabel="Company structure with tools" />
      <p class="muted">{{ 'data-display.org.collapsed' | t }} <code>{{ orgCollapsed()?.join(', ') || ('data-display.org.none' | t) }}</code></p>
    </web-demo>
    <web-demo [title]="'data-display.org.zoom' | t" [code]="orgZoomCode">
      <tng-organization-chart [value]="bigOrg" showToolbar zoomable [layoutBelow]="480" ariaLabel="Zoomable company structure" />
    </web-demo>
    <web-demo [title]="'data-display.org.export.title' | t" [code]="orgExportCode" [ts]="orgExportTs">
      <button tng-button variant="outline" type="button" (click)="exportChart(chart, 'png')">{{ 'data-display.org.export.png' | t }}</button>
      <button tng-button variant="outline" type="button" (click)="exportChart(chart, 'svg')">{{ 'data-display.org.export.svg' | t }}</button>
      <tng-organization-chart #chart [value]="org" ariaLabel="Company structure for export" />
    </web-demo>

    <h3>{{ 'data-display.org.accessibility.heading' | t }}</h3>
    <p [tHtml]="'data-display.org.accessibility.intro'"></p>
    <ul>
      <li [tHtml]="'data-display.org.accessibility.always'"></li>
      <li [tHtml]="'data-display.org.accessibility.chart'"></li>
      <li [tHtml]="'data-display.org.accessibility.tree'"></li>
      <li [tHtml]="'data-display.org.accessibility.zoomable'"></li>
    </ul>
    <h3>{{ 'data-display.org.exportNotes.heading' | t }}</h3>
    <p [tHtml]="'data-display.org.exportNotes.text'"></p>

    <h2>{{ 'data-display.meter.heading' | t }}</h2>
    <web-demo [title]="'data-display.meter.segments' | t" [code]="meterCode">
      <tng-meter-group [value]="usage" [showPercent]="true" ariaLabel="Storage usage" />
      <tng-meter-group [value]="usage" orientation="vertical" legendPosition="end" />
    </web-demo>

    <h2>{{ 'data-display.dataView.heading' | t }}</h2>
    <web-demo [title]="'data-display.dataView.listGrid' | t" [code]="viewCode">
      <tng-data-view [value]="products" [rows]="4" sortField="name" [rowsPerPageOptions]="[4, 8]" ariaLabel="Products">
        <div header><strong>Products</strong></div>
        <ng-template #listItem let-p>
          <div class="item-row">
            <div><strong>{{ p.name }}</strong><div class="muted">{{ p.category }}</div></div>
            <div class="item-end">
              <span>\${{ p.price }}</span>
              <tng-tag [severity]="p.stock === 0 ? 'danger' : p.stock < 10 ? 'warn' : 'success'">{{ p.stock === 0 ? 'Out of stock' : p.stock + ' in stock' }}</tng-tag>
            </div>
          </div>
        </ng-template>
        <ng-template #gridItem let-p>
          <div class="item-card">
            <strong>{{ p.name }}</strong>
            <span class="muted">{{ p.category }}</span>
            <span>\${{ p.price }}</span>
            <tng-tag [severity]="p.stock === 0 ? 'danger' : p.stock < 10 ? 'warn' : 'success'">{{ p.stock === 0 ? 'Out of stock' : p.stock + ' in stock' }}</tng-tag>
          </div>
        </ng-template>
      </tng-data-view>
    </web-demo>

    <h2>{{ 'data-display.treeTable.heading' | t }}</h2>
    <web-demo [title]="'data-display.treeTable.hierarchical' | t" [code]="ttCode">
      <tng-tree-table [value]="tasks" [columns]="columns" selectionMode="single" [(selection)]="task" ariaLabel="Project tasks">
        <ng-template #cell let-node let-column="column" let-value="value">
          @if (column.field === 'status') {
            <tng-tag [severity]="value === 'Done' ? 'success' : value === 'Blocked' ? 'danger' : 'primary'">{{ value }}</tng-tag>
          } @else {
            {{ value }}
          }
        </ng-template>
      </tng-tree-table>
    </web-demo>

    <h3 class="sub">{{ 'data-display.treeTable.resizable.heading' | t }}</h3>
    <p class="lead" [tHtml]="'data-display.treeTable.resizable.intro'"></p>
    <web-demo [title]="'data-display.treeTable.resizable.demo' | t" [code]="ttResizeCode" [ts]="ttResizeTs">
      <tng-tree-table [value]="tasks" [columns]="resizeColumns" resizableColumns [minColumnWidth]="70" (columnResize)="onResize($event)" ariaLabel="Resizable project tasks" />
      <p class="muted" aria-live="polite">{{ lastResize().key | t: lastResize().params }}</p>
    </web-demo>


  `,
  styles: `
    .sub { margin: 1.75rem 0 0.4rem; font-size: 1.1rem; }
    .item-row { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
    .item-end { display: flex; align-items: center; gap: 0.75rem; }
    .item-card { display: flex; flex-direction: column; gap: 0.35rem; align-items: flex-start; padding: 0.9rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface); }
  `,
})
export class DataDisplayPage {
  protected readonly events: TngTimelineEvent[] = [
    { title: 'Ordered', date: '09 Dec 10:12', description: 'Payment received', marker: '1' },
    { title: 'Packed', date: '09 Dec 15:40', description: 'Left the warehouse shelf', marker: '2' },
    { title: 'Shipped', date: '10 Dec 08:05', description: 'Handed to the carrier', marker: '3' },
    { title: 'Delivered', date: '12 Dec 13:30', description: 'Signed for at the door', marker: '4', color: 'var(--tng-success)' },
  ];

  protected readonly org: TngOrgNode[] = [
    {
      label: 'Dana Whitfield',
      subtitle: 'Chief executive',
      children: [
        { label: 'Omar Haddad', subtitle: 'Engineering', children: [{ label: 'Priya Nair', subtitle: 'Frontend' }, { label: 'Luis Ortega', subtitle: 'Backend' }, { label: 'Mei Tanaka', subtitle: 'Quality' }] },
        { label: 'Grace Obi', subtitle: 'Operations', children: [{ label: 'Tomas Berg', subtitle: 'Support' }] },
        { label: 'Hannah Cole', subtitle: 'Finance' },
      ],
    },
  ];
  protected readonly picked = signal<TngOrgNode | TngOrgNode[] | null>(null);
  protected readonly orgCollapsed = signal<string[] | null>(null);
  protected readonly bigOrg: TngOrgNode[] = [
    {
      label: 'Dana Whitfield',
      subtitle: 'Chief executive',
      children: ['Engineering', 'Operations', 'Finance', 'Marketing', 'People'].map((d, i) => ({
        label: ['Omar Haddad', 'Grace Obi', 'Hannah Cole', 'Ravi Menon', 'Sofia Lund'][i],
        subtitle: d,
        children: [1, 2, 3].map((n) => ({ label: d + ' lead ' + n, subtitle: 'Team ' + n, children: i < 2 ? [{ label: d + ' member ' + n }] : undefined })),
      })),
    },
  ];
  protected async exportChart(chart: TngOrganizationChart, format: 'png' | 'svg'): Promise<void> {
    await chart.downloadImage('company-structure', format);
  }
  protected pickedName(): string {
    const p = this.picked();
    return p && !Array.isArray(p) ? p.label : '';
  }

  protected readonly usage: TngMeterItem[] = [
    { label: 'Documents', value: 34 },
    { label: 'Photos', value: 26 },
    { label: 'Videos', value: 18 },
    { label: 'Other', value: 7 },
  ];

  protected readonly products = PRODUCTS;

  protected readonly columns: TngTreeTableColumn[] = [
    { field: 'name', header: 'Task', sortable: true, width: '45%' },
    { field: 'owner', header: 'Owner', sortable: true },
    { field: 'status', header: 'Status' },
    { field: 'hours', header: 'Hours', align: 'end', sortable: true },
  ];
  protected readonly tasks: TngTreeTableNode[] = [
    {
      expanded: true,
      data: { name: 'Website relaunch', owner: 'Dana', status: 'Active', hours: 120 },
      children: [
        { data: { name: 'Design', owner: 'Mei', status: 'Done', hours: 40 }, children: [{ data: { name: 'Wireframes', owner: 'Mei', status: 'Done', hours: 16 } }, { data: { name: 'Visual style', owner: 'Priya', status: 'Done', hours: 24 } }] },
        { data: { name: 'Build', owner: 'Omar', status: 'Active', hours: 64 }, children: [{ data: { name: 'Pages', owner: 'Priya', status: 'Active', hours: 40 } }, { data: { name: 'API', owner: 'Luis', status: 'Blocked', hours: 24 } }] },
        { data: { name: 'Launch', owner: 'Grace', status: 'Active', hours: 16 } },
      ],
    },
    { data: { name: 'Quarterly report', owner: 'Hannah', status: 'Done', hours: 22 } },
  ];
  protected readonly task = signal<TngTreeTableNode | TngTreeTableNode[] | null>(null);

  protected readonly resizeColumns: TngTreeTableColumn[] = [
    { field: 'name', header: 'Task', sortable: true, width: '16rem' },
    { field: 'owner', header: 'Owner', width: '9rem' },
    { field: 'status', header: 'Status', width: '8rem' },
    { field: 'hours', header: 'Hours', align: 'end', width: '7rem', resizable: false },
  ];
  protected readonly lastResize = signal<{ key: string; params: Record<string, string | number> }>({ key: 'data-display.treeTable.resizable.hint', params: {} });
  protected onResize(e: TngTreeTableColumnResize): void {
    this.lastResize.set({
      key: 'data-display.treeTable.resizable.resized',
      params: { column: e.column.header, from: e.previousWidth || 'auto', to: e.width },
    });
  }

  protected readonly timelineCode = `<tng-timeline [value]="events" align="alternate" />

events: TngTimelineEvent[] = [
  { title: 'Ordered', date: '09 Dec 10:12', description: 'Payment received', marker: '1' },
  { title: 'Delivered', date: '12 Dec 13:30', color: 'var(--tng-success)' },
];`;
  protected readonly timelineHCode = `<tng-timeline [value]="events" layout="horizontal" align="bottom">
  <ng-template #content let-e><strong>{{ e.title }}</strong></ng-template>
</tng-timeline>`;
  protected readonly orgCode = `<tng-organization-chart [value]="org" selectionMode="single" [(selection)]="picked" />

org: TngOrgNode[] = [
  { label: 'Dana Whitfield', subtitle: 'Chief executive', children: [{ label: 'Omar Haddad', subtitle: 'Engineering' }] },
];`;
  protected readonly orgToolsCode = `<tng-organization-chart
  [value]="org" [(collapsedIds)]="collapsed"
  showToolbar searchable keyNav="tree" selectionMode="single" />`;
  protected readonly orgToolsTs = `collapsed = signal<string[] | null>(null); // node ids; nodes without an id use their position, such as '0-1'

// from code: @ViewChild / viewChild(TngOrganizationChart)
chart.expandAll();
chart.collapseAll();
chart.goToMatch(1);`;
  protected readonly orgZoomCode = `<tng-organization-chart [value]="org" showToolbar zoomable [layoutBelow]="480" />
<!-- fitWidth scales the chart down to the available width; wheelZoom: 'ctrl' | 'always' | 'off' -->`;
  protected readonly orgExportCode = `<button (click)="save(chart)">Download PNG</button>
<tng-organization-chart #chart [value]="org" />`;
  protected readonly orgExportTs = `async save(chart: TngOrganizationChart) {
  const blob = await chart.exportImage('png'); // or 'svg'; chart.downloadImage('team', 'png') saves it
}`;
  protected readonly meterCode = `<tng-meter-group [value]="usage" [showPercent]="true" />

usage: TngMeterItem[] = [{ label: 'Documents', value: 34 }, { label: 'Photos', value: 26 }];`;
  protected readonly viewCode = `<tng-data-view [value]="products" [rows]="4" sortField="name">
  <div header>Products</div>
  <ng-template #listItem let-p>{{ p.name }} {{ p.price }}</ng-template>
  <ng-template #gridItem let-p><div class="card">{{ p.name }}</div></ng-template>
</tng-data-view>`;
  protected readonly ttResizeCode = `<tng-tree-table
  [value]="tasks" [columns]="columns"
  resizableColumns [minColumnWidth]="70"
  (columnResize)="onResize($event)" />`;
  protected readonly ttResizeTs = `columns: TngTreeTableColumn[] = [
  { field: 'name', header: 'Task', width: '16rem' },
  { field: 'owner', header: 'Owner', minWidth: 90 },
  { field: 'hours', header: 'Hours', resizable: false },
];

onResize(e: TngTreeTableColumnResize) {
  // e.column, e.width (px), e.previousWidth (px): store the widths if you want to restore them later
}`;
  protected readonly ttCode = `<tng-tree-table [value]="tasks" [columns]="columns" selectionMode="single" [(selection)]="task">
  <ng-template #cell let-node let-column="column" let-value="value">
    @if (column.field === 'status') { <tng-tag>{{ value }}</tng-tag> } @else { {{ value }} }
  </ng-template>
</tng-tree-table>

tasks: TngTreeTableNode[] = [
  { expanded: true, data: { name: 'Website relaunch', owner: 'Dana' }, children: [{ data: { name: 'Design', owner: 'Mei' } }] },
];`;
}
