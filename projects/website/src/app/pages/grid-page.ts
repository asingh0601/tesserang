import { Component, signal } from '@angular/core';
import { TngDataGrid, TngGridCell, TngGridColumn, TngGridLazyEvent } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

interface Person {
  id: number;
  name: string;
  role: string;
  city: string;
  age: number;
  salary: number;
  joined: string;
  active: boolean;
}

const ROLES = ['Designer', 'Engineer', 'Analyst', 'Manager', 'Intern'];
const CITIES = ['Delhi', 'Mumbai', 'Pune', 'Chennai', 'Kolkata', 'Jaipur'];
const FIRST = ['Asha', 'Ravi', 'Meera', 'Kabir', 'Isha', 'Dev', 'Nila', 'Arjun', 'Tara', 'Vik'];
const LAST = ['Sharma', 'Iyer', 'Patel', 'Rao', 'Singh', 'Das', 'Nair', 'Gupta'];

function makePeople(n: number): Person[] {
  return Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    name: `${FIRST[i % FIRST.length]} ${LAST[(i * 7) % LAST.length]}`,
    role: ROLES[(i * 3) % ROLES.length],
    city: CITIES[(i * 5) % CITIES.length],
    age: 22 + ((i * 11) % 40),
    salary: 30000 + ((i * 7919) % 90000),
    joined: new Date(2015 + (i % 11), (i * 3) % 12, 1 + (i % 27)).toISOString().slice(0, 10),
    active: i % 4 !== 0,
  }));
}

@Component({
  imports: [TngDataGrid, TngGridCell, DemoBlock],
  template: `
    <h1>Data grid</h1>
    <p class="lead">Sorting, filters, paging, selection, column resize and hide, CSV export, virtual scroll and server side mode.</p>

    <web-demo title="Full featured" [code]="fullCode">
      <div class="wide">
        <tng-data-grid
          label="People"
          [data]="people"
          [columns]="columns"
          dataKey="id"
          selectionMode="multiple"
          [(selection)]="selected"
          globalSearch
          columnChooser
          exportable
          resizable
          striped
          [rowsPerPageOptions]="[5, 10, 25]"
          [rows]="5"
        >
          <ng-template tngCell="active" let-value>
            <span class="pill" [class.pill--off]="!value">{{ value ? 'Active' : 'Inactive' }}</span>
          </ng-template>
        </tng-data-grid>
        <p class="muted">Selected: {{ selected().length }}. Shift click a header to sort by several columns.</p>
      </div>
    </web-demo>

    <web-demo title="Virtual scroll, 10,000 rows" [code]="virtualCode">
      <div class="wide">
        <tng-data-grid label="Large list" [data]="big" [columns]="smallColumns" virtual height="320px" density="compact" />
      </div>
    </web-demo>

    <web-demo title="Server side (lazy)" [code]="lazyCode">
      <div class="wide">
        <tng-data-grid
          label="Server data"
          [data]="serverRows()"
          [columns]="smallColumns"
          lazy
          [totalRecords]="serverTotal()"
          [loading]="loading()"
          globalSearch
          [rows]="8"
          [rowsPerPageOptions]="[8, 16]"
          (lazyLoad)="load($event)"
        />
      </div>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Input</th><th>Purpose</th></tr></thead>
      <tbody>
        <tr><td>data, columns</td><td>Rows and column definitions (field, header, type, filter, format, width...)</td></tr>
        <tr><td>selectionMode, [(selection)], dataKey</td><td>none, single or multiple; dataKey identifies rows</td></tr>
        <tr><td>[(sort)], [(filters)], [(search)]</td><td>Current state; bind them to restore or save a view</td></tr>
        <tr><td>paginator, [(rows)], [(first)]</td><td>Paging; virtual replaces it for long lists</td></tr>
        <tr><td>lazy, totalRecords, (lazyLoad)</td><td>You sort, filter and page on the server</td></tr>
        <tr><td>globalSearch, columnChooser, exportable, resizable</td><td>Toolbar tools</td></tr>
        <tr><td>tngCell="field"</td><td>Template that draws one column's cells</td></tr>
        <tr><td>labels</td><td>Translated texts</td></tr>
      </tbody>
    </table>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); }
    .lead { margin: 0 0 1rem; }
    .wide { width: 100%; min-width: 0; }
    .muted { margin: 0.6rem 0 0; font-size: 0.85rem; }
    .pill { padding: 0.1rem 0.55rem; border-radius: 999px; background: color-mix(in srgb, var(--tng-success) 18%, transparent); color: var(--tng-success); font-size: 0.75rem; font-weight: 600; }
    .pill--off { background: var(--tng-surface-raised); color: var(--tng-text-muted); }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
    td:first-child { white-space: nowrap; }
  `,
})
export class GridPage {
  protected readonly people = makePeople(48);
  protected readonly big = makePeople(10000);
  protected readonly selected = signal<Person[]>([]);

  protected readonly columns: TngGridColumn<Person>[] = [
    { field: 'name', header: 'Name', filter: 'text', width: '12rem' },
    { field: 'role', header: 'Role', filter: 'select' },
    { field: 'city', header: 'City', filter: 'select' },
    { field: 'age', header: 'Age', type: 'number', filter: 'range', width: '9rem' },
    { field: 'salary', header: 'Salary', type: 'number', format: (v) => `₹${(v as number).toLocaleString()}` },
    { field: 'joined', header: 'Joined', type: 'date' },
    { field: 'active', header: 'Status', filter: 'boolean' },
  ];

  protected readonly smallColumns: TngGridColumn<Person>[] = [
    { field: 'id', header: '#', type: 'number', width: '5rem' },
    { field: 'name', header: 'Name' },
    { field: 'role', header: 'Role' },
    { field: 'city', header: 'City' },
    { field: 'salary', header: 'Salary', type: 'number' },
  ];

  // a pretend server
  private readonly all = makePeople(240);
  protected readonly serverRows = signal<Person[]>([]);
  protected readonly serverTotal = signal(0);
  protected readonly loading = signal(false);

  protected load(e: TngGridLazyEvent): void {
    this.loading.set(true);
    setTimeout(() => {
      const q = e.search.trim().toLowerCase();
      let rows = this.all.filter((p) => !q || `${p.name} ${p.role} ${p.city}`.toLowerCase().includes(q));
      for (const s of [...e.sort].reverse()) {
        const f = s.field as keyof Person;
        rows = [...rows].sort((a, b) => (a[f] < b[f] ? -1 : a[f] > b[f] ? 1 : 0) * s.order);
      }
      this.serverTotal.set(rows.length);
      this.serverRows.set(rows.slice(e.first, e.first + e.rows));
      this.loading.set(false);
    }, 450);
  }

  protected readonly fullCode = `<tng-data-grid
  [data]="people" [columns]="columns" dataKey="id"
  selectionMode="multiple" [(selection)]="selected"
  globalSearch columnChooser exportable resizable striped>
  <ng-template tngCell="active" let-value>
    <span class="pill">{{ value ? 'Active' : 'Inactive' }}</span>
  </ng-template>
</tng-data-grid>

columns: TngGridColumn<Person>[] = [
  { field: 'name', header: 'Name', filter: 'text' },
  { field: 'age', header: 'Age', type: 'number', filter: 'range' },
];`;

  protected readonly virtualCode = `<tng-data-grid [data]="tenThousandRows" [columns]="columns" virtual height="320px" />`;

  protected readonly lazyCode = `<tng-data-grid lazy [data]="rows()" [totalRecords]="total()" [loading]="loading()"
  (lazyLoad)="load($event)" globalSearch />

load(e: TngGridLazyEvent) {
  // e.first, e.rows, e.sort, e.filters, e.search -> ask your API, then set rows and total
}`;
}
