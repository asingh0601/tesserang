import { Component, signal } from '@angular/core';
import { TngButton, TngDataView, TngMeterGroup, TngMeterItem, TngTag, TngTimeline, TngTimelineEvent, TngTreeTable, TngTreeTableColumn, TngTreeTableColumnResize, TngTreeTableNode } from 'tesserang';
import { TngOrganizationChart, TngOrgNode } from 'tesserang/diagrams';
import { DemoBlock } from '../shared/demo-block';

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
  imports: [TngButton, TngTimeline, TngOrganizationChart, TngMeterGroup, TngDataView, TngTreeTable, TngTag, DemoBlock],
  template: `
    <h1>Timeline, organization chart, meter group, data view and tree table</h1>
    <p class="lead">Components for showing structured data: events along a line, a hierarchy as boxes and connectors, parts of a whole, a collection as list or cards, and a tree with columns.</p>

    <h2>Timeline</h2>
    <web-demo title="Alternating vertical timeline" [code]="timelineCode">
      <tng-timeline [value]="events" align="alternate" ariaLabel="Order progress" />
    </web-demo>
    <web-demo title="Horizontal with custom content" [code]="timelineHCode">
      <tng-timeline [value]="events" layout="horizontal" align="bottom">
        <ng-template #content let-e><strong>{{ e.title }}</strong><br /><small class="muted">{{ e.description }}</small></ng-template>
      </tng-timeline>
    </web-demo>

    <h2>Organization chart</h2>
    <web-demo title="Selectable, collapsible chart" [code]="orgCode">
      <tng-organization-chart [value]="org" selectionMode="single" [(selection)]="picked" ariaLabel="Company structure" />
      <p class="muted">Selected: <code>{{ pickedName() }}</code>. Arrow keys move between boxes; + and - expand and collapse.</p>
    </web-demo>
    <web-demo title="Toolbar, search, collapsed state and tree keys" [code]="orgToolsCode" [ts]="orgToolsTs">
      <tng-organization-chart
        [value]="bigOrg" [(collapsedIds)]="orgCollapsed" showToolbar searchable keyNav="tree"
        selectionMode="single" ariaLabel="Company structure with tools" />
      <p class="muted">Collapsed: <code>{{ orgCollapsed()?.join(', ') || 'none' }}</code></p>
    </web-demo>
    <web-demo title="Zoom, pan, fit to width and a list on phones" [code]="orgZoomCode">
      <tng-organization-chart [value]="bigOrg" showToolbar zoomable [layoutBelow]="480" ariaLabel="Zoomable company structure" />
    </web-demo>
    <web-demo title="Export as SVG or PNG" [code]="orgExportCode" [ts]="orgExportTs">
      <button tng-button variant="outline" type="button" (click)="exportChart(chart, 'png')">Download PNG</button>
      <button tng-button variant="outline" type="button" (click)="exportChart(chart, 'svg')">Download SVG</button>
      <tng-organization-chart #chart [value]="org" ariaLabel="Company structure for export" />
    </web-demo>

    <h3>Organization chart: accessibility and keyboard</h3>
    <p>
      Every node is a <code>treeitem</code> that is also the focusable element, so a screen reader announces its name, level, position in the
      set, expanded and selected state when focus lands on it. There is a single tab stop (roving tabindex). The name comes from the node box;
      a collapsed node also announces how many nodes are hidden.
    </p>
    <ul>
      <li><strong>Always:</strong> Home and End (first and last visible node), <code>*</code> (expand the siblings), Enter or Space (select), Shift+Down and Shift+Up (expand and collapse), Escape (to the search box when <code>searchable</code>), F3 (next match).</li>
      <li><strong><code>keyNav="chart"</code> (default):</strong> Up parent, Down first child (expands a collapsed node first), Left and Right siblings, <code>+</code> and <code>-</code> expand and collapse.</li>
      <li><strong><code>keyNav="tree"</code>:</strong> Up and Down through the visible nodes in order, Right expands a collapsed node or enters the first child, Left collapses or goes to the parent.</li>
      <li><strong>Zoomable:</strong> <code>+</code>, <code>-</code> and <code>0</code> zoom (and no longer expand or collapse); Ctrl+wheel and a trackpad pinch zoom, two fingers pinch on touch, dragging the background pans with a mouse. The page keeps scrolling with the plain wheel unless <code>wheelZoom="always"</code>.</li>
    </ul>
    <h3>Organization chart: export</h3>
    <p>
      <code>exportImage('svg' | 'png')</code> works without dependencies: it copies the computed styles of the chart into an SVG
      <code>foreignObject</code>, so the boxes stay HTML. It is faithful in browsers; some vector editors cannot show a foreignObject
      (use PNG there). Images inside a custom node template must be data URLs or same-origin to be drawn. For paper, the chart has print CSS: hide the
      toolbar, no scroll box, full size, so <kbd>Ctrl</kbd>+<kbd>P</kbd> prints the whole chart.
    </p>

    <h2>Meter group</h2>
    <web-demo title="Segments with a legend" [code]="meterCode">
      <tng-meter-group [value]="usage" [showPercent]="true" ariaLabel="Storage usage" />
      <tng-meter-group [value]="usage" orientation="vertical" legendPosition="end" />
    </web-demo>

    <h2>Data view</h2>
    <web-demo title="List and grid with a paginator" [code]="viewCode">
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

    <h2>Tree table</h2>
    <web-demo title="Hierarchical rows with columns" [code]="ttCode">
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

    <h3 class="sub">Resizable columns</h3>
    <p class="lead">Add <code>resizableColumns</code> and every header gets a drag handle on its right edge. Double click the handle to fit the column to its widest content. With the keyboard, focus a header and press <kbd>Alt</kbd>+<kbd>Left</kbd> or <kbd>Alt</kbd>+<kbd>Right</kbd> (add <kbd>Shift</kbd> for a bigger step) or <kbd>Alt</kbd>+<kbd>Home</kbd> to auto-fit. Columns keep a minimum width (<code>minColumnWidth</code> or the column's <code>minWidth</code>), and a column with <code>resizable: false</code> stays fixed. <code>(columnResize)</code> reports the column and its new width.</p>
    <web-demo title="Resize the task columns" [code]="ttResizeCode" [ts]="ttResizeTs">
      <tng-tree-table [value]="tasks" [columns]="resizeColumns" resizableColumns [minColumnWidth]="70" (columnResize)="onResize($event)" ariaLabel="Resizable project tasks" />
      <p class="muted" aria-live="polite">{{ lastResize() }}</p>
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
    return p && !Array.isArray(p) ? p.label : 'none';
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
  protected readonly lastResize = signal('Drag a header edge, or focus a header and press Alt+Left or Alt+Right.');
  protected onResize(e: TngTreeTableColumnResize): void {
    this.lastResize.set(`${e.column.header}: ${e.previousWidth || 'auto'} to ${e.width} px.`);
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
