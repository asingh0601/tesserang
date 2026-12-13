import { Component, signal } from '@angular/core';
import {
  TngDataView,
  TngMeterGroup,
  TngMeterItem,
  TngOrganizationChart,
  TngOrgNode,
  TngTag,
  TngTimeline,
  TngTimelineEvent,
  TngTreeTable,
  TngTreeTableColumn,
  TngTreeTableNode,
} from 'tesserang';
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
  imports: [TngTimeline, TngOrganizationChart, TngMeterGroup, TngDataView, TngTreeTable, TngTag, DemoBlock],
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

    <h2>API</h2>
    <table>
      <thead><tr><th>Input / output</th><th>Type</th><th>Applies to</th></tr></thead>
      <tbody>
        <tr><td>value, layout, align, ariaLabel</td><td>events[], 'vertical' | 'horizontal', 'left' | 'right' | 'top' | 'bottom' | 'alternate'</td><td>timeline</td></tr>
        <tr><td>#content, #opposite, #marker</td><td>ng-template, context: $implicit (event), index</td><td>timeline</td></tr>
        <tr><td>value, selectionMode, [(selection)], collapsible</td><td>TngOrgNode[], 'single' | 'multiple'</td><td>organization-chart</td></tr>
        <tr><td>(nodeSelect) (nodeUnselect) (nodeExpand) (nodeCollapse), #node</td><td></td><td>organization-chart</td></tr>
        <tr><td>value, max, orientation, showLegend, legendPosition, showPercent</td><td>{{ '{' }} label, value, color?, icon? {{ '}' }}[]</td><td>meter-group</td></tr>
        <tr><td>value, [(layout)], [(rows)], [(first)], paginator, rowsPerPageOptions</td><td></td><td>data-view</td></tr>
        <tr><td>sortField, sortOrder, trackBy, gridMinWidth, showLayoutToggle, emptyMessage</td><td></td><td>data-view</td></tr>
        <tr><td>#listItem, #gridItem, [header], [footer]</td><td>templates, projected content</td><td>data-view</td></tr>
        <tr><td>value, columns, selectionMode, [(selection)]</td><td>TngTreeTableNode[], TngTreeTableColumn[]</td><td>tree-table</td></tr>
        <tr><td>(nodeExpand) (nodeCollapse) (nodeSelect) (nodeUnselect), #cell</td><td>cell context: $implicit node, column, value</td><td>tree-table</td></tr>
      </tbody>
    </table>
  `,
  styles: `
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
  protected readonly meterCode = `<tng-meter-group [value]="usage" [showPercent]="true" />

usage: TngMeterItem[] = [{ label: 'Documents', value: 34 }, { label: 'Photos', value: 26 }];`;
  protected readonly viewCode = `<tng-data-view [value]="products" [rows]="4" sortField="name">
  <div header>Products</div>
  <ng-template #listItem let-p>{{ p.name }} {{ p.price }}</ng-template>
  <ng-template #gridItem let-p><div class="card">{{ p.name }}</div></ng-template>
</tng-data-view>`;
  protected readonly ttCode = `<tng-tree-table [value]="tasks" [columns]="columns" selectionMode="single" [(selection)]="task">
  <ng-template #cell let-node let-column="column" let-value="value">
    @if (column.field === 'status') { <tng-tag>{{ value }}</tng-tag> } @else { {{ value }} }
  </ng-template>
</tng-tree-table>

tasks: TngTreeTableNode[] = [
  { expanded: true, data: { name: 'Website relaunch', owner: 'Dana' }, children: [{ data: { name: 'Design', owner: 'Mei' } }] },
];`;
}
