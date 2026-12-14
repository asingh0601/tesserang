import { Component, signal } from '@angular/core';
import { TngMenuItem, TngStat, TngStep, TngStepper, TngTab, TngTabs, TngTag, TngTimeline, TngTimelineEvent } from 'tesserang';
import { TngDataGrid, TngGridCell, TngGridColumn, TngGridRowDetail, TngRowToggle, TngSortableHeader, TngTable, TngTableSort } from 'tesserang/data';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './table-options-page.en.json';

registerEn('table-options', en);

interface Row {
  id: number;
  name: string;
  plan: string;
  seats: number;
  amount: number;
  notes: string;
}

@Component({
  imports: [TngTable, TngSortableHeader, TngRowToggle, TngDataGrid, TngGridCell, TngGridRowDetail, TngTag, TngStat, TngTabs, TngTab, TngStepper, TngStep, TngTimeline, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'table-options.title' | t }}</h1>
    <p class="lead">{{ 'table-options.lead' | t }}</p>

    <h2>{{ 'table-options.table.heading' | t }}</h2>
    <p [tHtml]="'table-options.table.intro'"></p>
    <web-demo [title]="'table-options.table.sortToggle' | t" [code]="tableCode" [ts]="tableTs">
      <div class="scroll">
        <table tngTable class="tng-table--striped" [loading]="busy()" [attr.aria-label]="'table-options.table.label' | t">
          <thead>
            <tr>
              <th tngSortable="name" [(sort)]="sort" clearable>{{ 'table-options.col.name' | t }}</th>
              <th tngSortable="plan" [(sort)]="sort" clearable>{{ 'table-options.col.plan' | t }}</th>
              <th tngSortable="amount" [(sort)]="sort" clearable class="tng-cell-num">{{ 'table-options.col.amount' | t }}</th>
            </tr>
          </thead>
          <tbody>
            @for (r of sorted(); track r.id) {
              <tr [tngRowToggle]="'d-' + r.id" [(expanded)]="open[r.id]">
                <td>{{ r.name }}</td>
                <td>{{ r.plan }}</td>
                <td class="tng-cell-num">{{ r.amount }}</td>
              </tr>
              @if (open[r.id]) {
                <tr class="tng-row-detail" [id]="'d-' + r.id">
                  <td colspan="3">{{ r.notes }}</td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
      <button type="button" class="plain" (click)="busy.set(!busy())">{{ 'table-options.table.toggleLoading' | t }}</button>
    </web-demo>

    <web-demo [title]="'table-options.table.cards' | t" [code]="cardsCode">
      <table tngTable class="tng-table--cards" [stackBelow]="640" [attr.aria-label]="'table-options.table.label' | t">
        <thead>
          <tr>
            <th>{{ 'table-options.col.name' | t }}</th>
            <th>{{ 'table-options.col.plan' | t }}</th>
            <th class="tng-cell-num">{{ 'table-options.col.amount' | t }}</th>
            <th>{{ 'table-options.col.status' | t }}</th>
          </tr>
        </thead>
        <tbody>
          @for (r of rows.slice(0, 3); track r.id) {
            <tr>
              <td class="tng-cell-title" [attr.data-label]="'table-options.col.name' | t">{{ r.name }}</td>
              <td class="tng-cell-hide-sm" [attr.data-label]="'table-options.col.plan' | t">{{ r.plan }}</td>
              <td class="tng-cell-num tng-cell-order-2" [attr.data-label]="'table-options.col.amount' | t">{{ r.amount }}</td>
              <td class="tng-cell-status" [attr.data-label]="'table-options.col.status' | t"><tng-tag severity="success" dot>OK</tng-tag></td>
            </tr>
          }
        </tbody>
      </table>
    </web-demo>

    <h2>{{ 'table-options.grid.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'table-options.grid.columns'"></li>
      <li [tHtml]="'table-options.grid.rows'"></li>
      <li [tHtml]="'table-options.grid.select'"></li>
    </ul>
    <web-demo [title]="'table-options.grid.demo' | t" [code]="gridCode" [ts]="gridTs">
      <tng-data-grid
        class="full"
        [data]="rows"
        [columns]="columns"
        dataKey="id"
        [label]="'table-options.table.label' | t"
        [paginator]="false"
        footer
        [totals]="{ amount: 'Total 5,370' }"
        [rowMenu]="menu"
        (rowMenuSelected)="menuPick.set($event.item.label ?? '')"
      >
        <ng-template tngCell="actions" let-row="row">
          <button type="button" class="plain" (click)="menuPick.set('Edit ' + row.name)">{{ 'table-options.grid.edit' | t }}</button>
        </ng-template>
        <ng-template tngRowDetail let-row>{{ row.notes }}</ng-template>
      </tng-data-grid>
      <p class="note" aria-live="polite">{{ 'table-options.grid.picked' | t: { item: menuPick() || '-' } }}</p>
    </web-demo>

    <web-demo [title]="'table-options.grid.selectAll' | t" [code]="selectAllCode">
      <tng-data-grid class="full" [data]="rows" [columns]="plainColumns" dataKey="id" [label]="'table-options.table.label' | t" selectionMode="multiple" selectAllScope="all" [(selection)]="picked" [rows]="2" />
    </web-demo>

    <web-demo [title]="'table-options.grid.skeleton' | t" [code]="skeletonCode">
      <tng-data-grid class="full" [data]="[]" [columns]="plainColumns" [label]="'table-options.table.label' | t" loading [loadingRows]="4" [paginator]="false" />
    </web-demo>

    <h2>{{ 'table-options.tag.heading' | t }}</h2>
    <web-demo [title]="'table-options.tag.demo' | t" [code]="tagCode">
      <div class="row">
        <tng-tag variant="outlined" severity="danger">{{ 'table-options.tag.locked' | t }}</tng-tag>
        <tng-tag variant="solid" severity="dark" uppercase>{{ 'table-options.tag.solid' | t }}</tng-tag>
        <tng-tag icon="check" size="sm" severity="success">{{ 'table-options.tag.small' | t }}</tng-tag>
        <tng-tag interactive [pressed]="tagOn()" (activated)="tagOn.set(!tagOn())" severity="primary">{{ 'table-options.tag.filter' | t }}</tng-tag>
      </div>
    </web-demo>

    <h2>{{ 'table-options.stat.heading' | t }}</h2>
    <web-demo [title]="'table-options.stat.demo' | t" [code]="statCode">
      <div class="row">
        <tng-stat class="tile" size="sm" icon="check" label="Revenue" value="$12.4k" [delta]="8.2" deltaLabel="vs last month" note="Updated 5 minutes ago" />
        <tng-stat class="tile" size="sm" label="Churn" value="2.1%" [delta]="-0.4" goodWhen="down" tone="success" interactive [pressed]="statOn()" (activated)="statOn.set(!statOn())" />
      </div>
    </web-demo>

    <h2>{{ 'table-options.tabs.heading' | t }}</h2>
    <web-demo [title]="'table-options.tabs.demo' | t" [code]="tabsCode">
      <tng-tabs class="full" variant="pill" orientation="vertical">
        <tng-tab value="a" label="Inbox" [badge]="3" icon="check">{{ 'table-options.tabs.panelA' | t }}</tng-tab>
        <tng-tab value="b" label="Sent" [badge]="0">{{ 'table-options.tabs.panelB' | t }}</tng-tab>
        <tng-tab value="c" label="Drafts" [disabled]="true">-</tng-tab>
      </tng-tabs>
    </web-demo>

    <h2>{{ 'table-options.stepper.heading' | t }}</h2>
    <web-demo [title]="'table-options.stepper.demo' | t" [code]="stepperCode">
      <tng-stepper class="full" showProgress [compactBelow]="560" [(value)]="step">
        <tng-step value="1" label="Details" />
        <tng-step value="2" label="Documents" warning>{{ 'table-options.stepper.warn' | t }}</tng-step>
        <tng-step value="3" label="Review" />
      </tng-stepper>
    </web-demo>

    <h2>{{ 'table-options.timeline.heading' | t }}</h2>
    <web-demo [title]="'table-options.timeline.demo' | t" [code]="timelineCode">
      <tng-timeline class="full" [value]="events" [ariaLabel]="'table-options.timeline.label' | t" />
    </web-demo>

    <h2>{{ 'table-options.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'table-options.a11y.sort'"></li>
      <li [tHtml]="'table-options.a11y.toggle'"></li>
      <li>{{ 'table-options.a11y.loading' | t }}</li>
      <li>{{ 'table-options.a11y.cards' | t }}</li>
      <li>{{ 'table-options.a11y.rowMenu' | t }}</li>
      <li>{{ 'table-options.a11y.pressed' | t }}</li>
      <li>{{ 'table-options.a11y.dark' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .full { display: block; width: 100%; min-width: 0; }
    .scroll { width: 100%; overflow-x: auto; }
    .row { display: flex; flex-wrap: wrap; gap: 0.6rem; align-items: center; width: 100%; }
    .tile { flex: 1 1 11rem; min-width: 0; }
    .note { color: var(--tng-text-muted); margin: 0.5rem 0 0; }
    .plain { font: inherit; color: var(--tng-primary); background: none; border: 0; padding: 0.25rem 0; cursor: pointer; text-decoration: underline; }
  `,
})
export class TableOptionsPage {
  protected readonly rows: Row[] = [
    { id: 1, name: 'Ada Lovelace', plan: 'Pro', seats: 5, amount: 1450, notes: 'Renews in March.' },
    { id: 2, name: 'Grace Hopper', plan: 'Team', seats: 12, amount: 3120, notes: 'Invoice paid by card.' },
    { id: 3, name: 'Alan Turing', plan: 'Free', seats: 1, amount: 0, notes: 'Trial ends Friday.' },
    { id: 4, name: 'Edsger Dijkstra', plan: 'Pro', seats: 3, amount: 800, notes: 'Asked for an invoice.' },
  ];
  protected readonly sort = signal<TngTableSort | null>(null);
  protected readonly busy = signal(false);
  protected readonly open: Record<number, boolean> = {};
  protected readonly menuPick = signal('');
  protected readonly picked = signal<Row[]>([]);
  protected readonly tagOn = signal(false);
  protected readonly statOn = signal(false);
  protected readonly step = signal<string | number | undefined>('2');

  protected sorted(): Row[] {
    const s = this.sort();
    if (!s) return this.rows;
    const f = s.field as keyof Row;
    const dir = s.direction === 'asc' ? 1 : -1;
    return [...this.rows].sort((a, b) => (a[f] < b[f] ? -dir : a[f] > b[f] ? dir : 0));
  }

  protected readonly columns: TngGridColumn<Row>[] = [
    { field: 'name', header: 'Name', sticky: 'start', width: '10rem' },
    { field: 'plan', header: 'Plan', hideBelow: 520 },
    { field: 'seats', header: 'Seats', type: 'number', aggregate: 'sum', hideBelow: 520 },
    { field: 'amount', header: 'Amount', type: 'number', width: '9rem' },
    { field: 'actions', header: '', type: 'actions', sticky: 'end', width: '5rem' },
  ];
  protected readonly plainColumns: TngGridColumn<Row>[] = [
    { field: 'name', header: 'Name' },
    { field: 'amount', header: 'Amount', type: 'number' },
  ];
  protected readonly menu = (row: Row): TngMenuItem[] => [{ label: 'Open ' + row.name }, { label: 'Archive ' + row.name, danger: true }];

  protected readonly events: TngTimelineEvent[] = [
    { title: 'Filed', date: '12 Nov', state: 'done' },
    { title: 'Served', date: '20 Nov', state: 'done' },
    { title: 'Hearing', date: '3 Dec', state: 'current' },
    { title: 'Judgment', date: 'Pending', state: 'upcoming' },
  ];

  protected readonly tableCode = `<table tngTable class="tng-table--striped" [loading]="busy()" aria-label="Customers">
  <thead><tr>
    <th tngSortable="name" [(sort)]="sort" clearable>Name</th>
    <th tngSortable="amount" [(sort)]="sort" clearable class="tng-cell-num">Amount</th>
  </tr></thead>
  <tbody>
    @for (r of sorted(); track r.id) {
      <tr [tngRowToggle]="'d-' + r.id" [(expanded)]="open[r.id]">
        <td>{{ r.name }}</td><td class="tng-cell-num">{{ r.amount }}</td>
      </tr>
      @if (open[r.id]) { <tr class="tng-row-detail" [id]="'d-' + r.id"><td colspan="2">{{ r.notes }}</td></tr> }
    }
  </tbody>
</table>`;
  protected readonly tableTs = `import { TngRowToggle, TngSortableHeader, TngTable, TngTableSort } from 'tesserang/data';

sort = signal<TngTableSort | null>(null);   // { field, direction }
open: Record<number, boolean> = {};
sorted = () => /* sort your own rows by sort() */ rows;`;
  protected readonly cardsCode = `<table tngTable class="tng-table--cards" [stackBelow]="640">
  <thead>...</thead>
  <tbody><tr>
    <td class="tng-cell-title" data-label="Name">Ada</td>
    <td class="tng-cell-hide-sm" data-label="Plan">Pro</td>
    <td class="tng-cell-num tng-cell-order-2" data-label="Amount">1450</td>
    <td class="tng-cell-status" data-label="Status"><tng-tag severity="success" dot>OK</tng-tag></td>
  </tr></tbody>
</table>`;
  protected readonly gridCode = `<tng-data-grid [data]="rows" [columns]="columns" dataKey="id" [paginator]="false"
  footer [totals]="{ amount: 'Total 5,370' }" [rowMenu]="menu" (rowMenuSelected)="onMenu($event)">
  <ng-template tngCell="actions" let-row="row"><button (click)="edit(row)">Edit</button></ng-template>
  <ng-template tngRowDetail let-row>{{ row.notes }}</ng-template>
</tng-data-grid>`;
  protected readonly gridTs = `columns: TngGridColumn<Row>[] = [
  { field: 'name', header: 'Name', sticky: 'start' },
  { field: 'plan', header: 'Plan', hideBelow: 520 },
  { field: 'amount', header: 'Amount', type: 'number' },
  { field: 'actions', header: '', type: 'actions', sticky: 'end' },
];
menu = (row: Row): TngMenuItem[] => [{ label: 'Open ' + row.name }];
// rowLink = (row: Row) => ['/customers', row.id]   // makes each row a link`;
  protected readonly selectAllCode = `<tng-data-grid [data]="rows" [columns]="columns" selectionMode="multiple" selectAllScope="all"
  [(selection)]="picked" (selectAllRequested)="resolveOnServer($event)" [rows]="2" />`;
  protected readonly skeletonCode = `<tng-data-grid [data]="[]" [columns]="columns" loading [loadingRows]="4" [paginator]="false" />`;
  protected readonly tagCode = `<tng-tag variant="outlined" severity="danger">Locked</tng-tag>
<tng-tag variant="solid" severity="dark" uppercase>Solid</tng-tag>
<tng-tag icon="check" size="sm" severity="success">Small</tng-tag>
<tng-tag interactive [pressed]="on()" (activated)="toggle()">Filter</tng-tag>`;
  protected readonly statCode = `<tng-stat size="sm" icon="check" label="Revenue" value="$12.4k" [delta]="8.2" deltaLabel="vs last month" note="Updated 5 minutes ago" />
<tng-stat size="sm" label="Churn" value="2.1%" [delta]="-0.4" goodWhen="down" tone="success" interactive [pressed]="on()" (activated)="toggle()" />`;
  protected readonly tabsCode = `<tng-tabs variant="pill" orientation="vertical">
  <tng-tab value="a" label="Inbox" [badge]="3" icon="check">...</tng-tab>
  <tng-tab value="b" label="Sent" [badge]="0">...</tng-tab>
  <tng-tab value="c" label="Reports" [link]="['/reports']" />  <!-- a router link tab -->
</tng-tabs>`;
  protected readonly stepperCode = `<tng-stepper showProgress [compactBelow]="560" [(value)]="step">
  <tng-step value="1" label="Details" />
  <tng-step value="2" label="Documents" warning>...</tng-step>
  <tng-step value="3" label="Review" />
</tng-stepper>`;
  protected readonly timelineCode = `<tng-timeline [value]="[
  { title: 'Filed', date: '12 Nov', state: 'done' },
  { title: 'Hearing', date: '3 Dec', state: 'current' },
  { title: 'Judgment', date: 'Pending', state: 'upcoming' }
]" ariaLabel="Case progress" />`;
}
