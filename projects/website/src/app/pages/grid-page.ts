import { Component, computed, signal } from '@angular/core';
import { TngButton, TngSavedViews, TngSelectionToolbar } from 'tesserang';
import { TngDataGrid, TngGridAggregate, TngGridCell, TngGridCellEdit, TngGridColumn, TngGridColumnState, TngGridFilters, TngGridLazyEvent, TngGridPivot, TngGridSort, TngGridState } from 'tesserang/data';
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
  imports: [TngDataGrid, TngGridCell, TngButton, TngSavedViews, TngSelectionToolbar, DemoBlock],
  template: `
    <h1>Data grid</h1>
    <p class="lead">Sorting, filters, paging, selection, column chooser, grouping with aggregates, inline editing, row expansion, a pivot view, CSV export, virtual scroll and server side mode.</p>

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

    <h2>Column chooser</h2>
    <p class="lead">Add <code>columnChooser</code> for a menu with a checkbox per column, drag handles and Up / Down buttons to reorder, and a reset link. With a <code>stateKey</code> the order and visibility are stored in localStorage (a failing or missing storage is ignored). Try it, then reload the page.</p>
    <web-demo title="Show, hide and reorder columns" [code]="chooserCode" [ts]="chooserTs">
      <div class="wide">
        <tng-data-grid label="People with a column chooser" [data]="people" [columns]="columns" columnChooser stateKey="tng-demo-grid-columns" [rows]="5" [rowsPerPageOptions]="[5, 10]" />
      </div>
    </web-demo>

    <h2>Row grouping and aggregates</h2>
    <p class="lead">Set <code>groupBy</code> to one or more fields for collapsible group header rows. A column <code>aggregate</code> (sum, avg, min, max or count) shows in each group header and, with <code>footer</code>, in a footer row over all filtered rows. Group aggregates cover the whole group even when it spans pages.</p>
    <web-demo title="Group by role and city" [code]="groupCode" [ts]="groupTs">
      <div class="wide">
        <div class="bar" role="group" aria-label="Group by">
          <button type="button" class="chip" [class.is-on]="groupBy().length === 0" (click)="groupBy.set([])">None</button>
          <button type="button" class="chip" [class.is-on]="groupBy().length === 1" (click)="groupBy.set(['role'])">Role</button>
          <button type="button" class="chip" [class.is-on]="groupBy().length === 2" (click)="groupBy.set(['role', 'city'])">Role, then city</button>
        </div>
        <tng-data-grid label="Grouped people" [data]="people" [columns]="groupColumns" [groupBy]="groupBy()" [(collapsedGroups)]="collapsed" footer density="compact" [rows]="40" [paginator]="false" height="420px" />
      </div>
    </web-demo>

    <h2>Editable cells</h2>
    <p class="lead">A column with an <code>editor</code> (text, number, select, boolean or date) is editable: double click a cell, or focus it with the arrow keys and press Enter or F2. Enter saves, Escape cancels, Tab saves and moves to the next editable cell, and a column <code>validate</code> function can reject a value with a message. The grid never changes your rows: apply <code>(cellEdit)</code> to your own data.</p>
    <web-demo title="Edit in place with validation" [code]="editCode" [ts]="editTs">
      <div class="wide">
        <tng-data-grid label="Editable people" [data]="editRows()" [columns]="editColumns" dataKey="id" (cellEdit)="applyEdit($event)" [rows]="6" [rowsPerPageOptions]="[6, 12]" />
        <p class="muted" aria-live="polite">{{ lastEdit() }}</p>
      </div>
    </web-demo>

    <h2>Row expansion</h2>
    <p class="lead">Put an <code>&lt;ng-template #rowDetail let-row&gt;</code> inside the grid and every row gets a chevron button (<code>aria-expanded</code>) that opens the detail below it. <code>expandedRows</code> is a two-way model.</p>
    <web-demo title="Expandable rows" [code]="expandCode" [ts]="expandTs">
      <div class="wide">
        <tng-data-grid label="People with details" [data]="people" [columns]="smallColumns" dataKey="id" [(expandedRows)]="expanded" [rows]="5" [rowsPerPageOptions]="[5, 10]">
          <ng-template #rowDetail let-row>
            <div class="detail">
              <strong>{{ row.name }}</strong> works as {{ row.role }} in {{ row.city }}, joined {{ row.joined }}, age {{ row.age }}.
            </div>
          </ng-template>
        </tng-data-grid>
        <p class="muted">Expanded: {{ expanded().length }}</p>
      </div>
    </web-demo>

    <h2>Pivot view</h2>
    <p class="lead">The <code>pivot</code> input turns the data into a read-only cross-tab: row fields, the field whose values become columns, the field to aggregate, and totals for every row and column. Search and filters still apply.</p>
    <web-demo title="Salary by role and city" [code]="pivotCode" [ts]="pivotTs">
      <div class="wide">
        <div class="bar" role="group" aria-label="Aggregate">
          @for (a of aggregates; track a) {
            <button type="button" class="chip" [class.is-on]="pivotAgg() === a" (click)="pivotAgg.set(a)">{{ a }}</button>
          }
        </div>
        <tng-data-grid label="Pivot of salary" [data]="people" [columns]="columns" [pivot]="pivot()" globalSearch />
      </div>
    </web-demo>

    <h2>Bulk actions with a selection toolbar</h2>
    <p class="lead">A <code>tng-selection-toolbar</code> next to the grid turns row selection into bulk actions. Bind its <code>count</code> to the length of the grid's two-way <code>selection</code>, project the action buttons, and answer <code>(selectAll)</code> and <code>(clear)</code> by changing that selection. The grid itself stays unchanged.</p>
    <web-demo title="Export or delete the selected rows" [code]="bulkCode" [ts]="bulkTs">
      <div class="wide">
        <tng-data-grid label="Team members" [data]="bulkRows()" [columns]="smallColumns" dataKey="id" selectionMode="multiple" [(selection)]="bulkSelection" [rows]="5" [rowsPerPageOptions]="[5, 10]" />
        <tng-selection-toolbar [count]="bulkSelection().length" [total]="bulkRows().length" (selectAll)="bulkSelection.set(bulkRows())" (clear)="bulkSelection.set([])">
          <button tng-button size="sm" variant="outline" type="button" (click)="exportSelected()">Export CSV</button>
          <button tng-button size="sm" variant="danger" type="button" (click)="deleteSelected()">Delete</button>
        </tng-selection-toolbar>
        <p class="muted" aria-live="polite">{{ bulkMessage() }}</p>
      </div>
    </web-demo>

    <h2>Saved views</h2>
    <p class="lead">A <code>tng-saved-views</code> menu keeps named snapshots of the grid: filters, sort, column order and visibility, grouping and search. The grid's <code>getState()</code> and <code>setState()</code> read and apply that snapshot, and <code>sort</code>, <code>filters</code>, <code>search</code> and <code>groupBy</code> are two-way, so the menu always knows the current state and shows a dot when it differs from the applied view. Change a filter, sort a column or hide one, then save a view; reload the page and it is still there.</p>
    <web-demo title="Save, apply and reset grid views" [code]="viewsCode" [ts]="viewsTs">
      <div class="wide">
        <div class="bar">
          <tng-saved-views
            [state]="viewState()"
            [defaultState]="defaultView"
            storageKey="tng-demo-grid-views"
            allowShared
            (viewApplied)="vg.setState($any($event.state))"
            (viewReset)="vg.setState($any($event))"
          />
        </div>
        <tng-data-grid
          #vg
          label="People with saved views"
          [data]="people"
          [columns]="columns"
          dataKey="id"
          globalSearch
          columnChooser
          [(sort)]="vSort"
          [(filters)]="vFilters"
          [(search)]="vSearch"
          [(groupBy)]="vGroup"
          (columnStateChange)="onColumns($event)"
          [rows]="5"
          [rowsPerPageOptions]="[5, 10]"
        />
      </div>
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul class="notes">
      <li>The chevron buttons carry <code>aria-expanded</code> (and <code>aria-controls</code> while open); group headers have <code>aria-level</code> and an expand button named after the group.</li>
      <li>A grid with editable columns gets <code>role="grid"</code> and a roving tab stop: arrow keys, Home and End move between cells, Enter or F2 edits, Escape and Tab as above.</li>
      <li>Editors are named after their column; an invalid value sets <code>aria-invalid</code> and shows the message as an alert. A polite live region announces edit mode, saved values, cancellations and column moves.</li>
      <li>The selection toolbar announces the count in a polite live region and clears the selection on Escape while focus is inside it; the saved views menu is a keyboard operable menu with a naming dialog.</li>
      <li><code>aria-rowcount</code> reports the number of rows (rows of the pivot with its heading row).</li>
      <li>Every text, including the announcements, is part of the <code>labels</code> input for translation.</li>
    </ul>
  `,
  styles: `
    .bar { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 0.75rem; }
    .chip { padding: 0.3rem 0.8rem; border: 1px solid var(--tng-border); border-radius: 999px; background: var(--tng-surface); color: var(--tng-text); font: inherit; font-size: 0.85rem; text-transform: capitalize; cursor: pointer; }
    .chip.is-on { border-color: var(--tng-primary); background: color-mix(in srgb, var(--tng-primary) 14%, var(--tng-surface)); font-weight: 600; }
    .chip:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    .detail { line-height: 1.5; }
    .notes { color: var(--tng-text-muted); line-height: 1.6; }
    h2 { margin: 2rem 0 0.4rem; }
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

  // bulk actions
  protected readonly bulkRows = signal<Person[]>(makePeople(23));
  protected readonly bulkSelection = signal<Person[]>([]);
  protected readonly bulkMessage = signal('Select rows to see the toolbar.');
  protected exportSelected(): void {
    const rows = this.bulkSelection();
    const csv = ['id,name,role,city', ...rows.map((r) => [r.id, r.name, r.role, r.city].join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'selected-members.csv';
    a.click();
    URL.revokeObjectURL(url);
    this.bulkMessage.set(`Exported ${rows.length} rows.`);
  }
  protected deleteSelected(): void {
    const gone = new Set(this.bulkSelection().map((r) => r.id));
    this.bulkRows.update((rows) => rows.filter((r) => !gone.has(r.id)));
    this.bulkMessage.set(`Deleted ${gone.size} rows, ${this.bulkRows().length} left.`);
    this.bulkSelection.set([]);
  }

  // saved views
  protected readonly vSort = signal<TngGridSort[]>([]);
  protected readonly vFilters = signal<TngGridFilters>({});
  protected readonly vSearch = signal('');
  protected readonly vGroup = signal<readonly string[]>([]);
  private readonly vColumns = signal<TngGridColumnState | null>(null);
  protected readonly defaultView: TngGridState = { filters: {}, sort: [], columns: null, groupBy: [], search: '' };
  protected readonly viewState = computed<TngGridState>(() => ({
    filters: this.vFilters(),
    sort: this.vSort(),
    columns: this.vColumns(),
    groupBy: [...this.vGroup()],
    search: this.vSearch(),
  }));
  protected onColumns(c: TngGridColumnState): void {
    // the grid's own order and nothing hidden is the same as "no column state"
    const plain = c.hidden.length === 0 && c.order.join() === this.columns.map((x) => x.field).join();
    this.vColumns.set(plain ? null : c);
  }

  protected readonly groupBy = signal<string[]>(['role']);
  protected readonly collapsed = signal<string[]>([]);
  protected readonly expanded = signal<Person[]>([]);
  protected readonly editRows = signal<Person[]>(makePeople(12));
  protected readonly lastEdit = signal('Edit a cell to see the event here.');
  protected readonly aggregates: TngGridAggregate[] = ['sum', 'avg', 'min', 'max', 'count'];
  protected readonly pivotAgg = signal<TngGridAggregate>('sum');
  protected readonly pivot = computed<TngGridPivot>(() => ({ rows: ['role'], columns: 'city', value: 'salary', aggregate: this.pivotAgg() }));

  protected readonly groupColumns: TngGridColumn<Person>[] = [
    { field: 'name', header: 'Name', aggregate: 'count' },
    { field: 'role', header: 'Role' },
    { field: 'city', header: 'City' },
    { field: 'age', header: 'Age', type: 'number', aggregate: 'avg' },
    { field: 'salary', header: 'Salary', type: 'number', aggregate: 'sum', format: (v) => `₹${(v as number).toLocaleString()}` },
  ];

  protected readonly editColumns: TngGridColumn<Person>[] = [
    { field: 'name', header: 'Name', editor: 'text', validate: (v) => (String(v).trim() ? null : 'Name is required') },
    { field: 'role', header: 'Role', editor: 'select', options: ROLES.map((r) => ({ value: r, label: r })) },
    { field: 'age', header: 'Age', type: 'number', editor: 'number', validate: (v) => (typeof v === 'number' && v >= 18 && v <= 70 ? null : 'Age must be 18 to 70') },
    { field: 'joined', header: 'Joined', type: 'date', editor: 'date' },
    { field: 'active', header: 'Active', type: 'boolean', editor: 'boolean', align: 'center' },
  ];

  protected applyEdit(e: TngGridCellEdit<Person>): void {
    // never change the row you were given: replace it with a copy
    this.editRows.update((rows) => rows.map((r) => (r === e.row ? { ...r, [e.field]: e.value } : r)));
    this.lastEdit.set(`${e.row.name}: ${e.field} changed from ${String(e.oldValue)} to ${String(e.value)}.`);
  }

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

  protected readonly bulkCode = `<tng-data-grid [data]="rows()" [columns]="columns" dataKey="id"
  selectionMode="multiple" [(selection)]="selection" />

<tng-selection-toolbar
  [count]="selection().length" [total]="rows().length"
  (selectAll)="selection.set(rows())" (clear)="selection.set([])">
  <button tng-button size="sm" variant="outline" (click)="exportSelected()">Export CSV</button>
  <button tng-button size="sm" variant="danger" (click)="deleteSelected()">Delete</button>
</tng-selection-toolbar>`;
  protected readonly bulkTs = `selection = signal<Person[]>([]);

deleteSelected() {
  const gone = new Set(this.selection().map((r) => r.id));
  this.rows.update((all) => all.filter((r) => !gone.has(r.id)));
  this.selection.set([]);
}`;

  protected readonly viewsCode = `<tng-saved-views
  [state]="viewState()"
  [defaultState]="defaultView"
  storageKey="my-grid-views"
  (viewApplied)="grid.setState($event.state)"
  (viewReset)="grid.setState($event)" />

<tng-data-grid #grid [data]="people" [columns]="columns" globalSearch columnChooser
  [(sort)]="sort" [(filters)]="filters" [(search)]="search" [(groupBy)]="groupBy"
  (columnStateChange)="columns$.set($event)" />`;
  protected readonly viewsTs = `viewState = computed<TngGridState>(() => ({
  filters: this.filters(), sort: this.sort(), columns: this.columns$(),
  groupBy: [...this.groupBy()], search: this.search(),
}));
defaultView: TngGridState = { filters: {}, sort: [], columns: null, groupBy: [], search: '' };

// keep the views on a server instead of localStorage:
store: TngSavedViewsStore = {
  get: () => fetch('/api/views').then((r) => r.json()),
  set: (views) => fetch('/api/views', { method: 'PUT', body: JSON.stringify(views) }).then(() => undefined),
};`;

  protected readonly chooserCode = `<tng-data-grid [data]="people" [columns]="columns" columnChooser stateKey="people-grid" />`;
  protected readonly chooserTs = `// (columnStateChange) emits { order, hidden } after every change; resetColumns() restores the defaults
columns: TngGridColumn<Person>[] = [
  { field: 'name', header: 'Name' },
  { field: 'city', header: 'City' },
  { field: 'salary', header: 'Salary', type: 'number', hidden: true },
];`;

  protected readonly groupCode = `<tng-data-grid [data]="people" [columns]="columns" [groupBy]="['role', 'city']"
  [(collapsedGroups)]="collapsed" footer />`;
  protected readonly groupTs = `columns: TngGridColumn<Person>[] = [
  { field: 'name', header: 'Name', aggregate: 'count' },
  { field: 'age', header: 'Age', type: 'number', aggregate: 'avg' },
  { field: 'salary', header: 'Salary', type: 'number', aggregate: 'sum' },
];
collapsed = signal<string[]>([]);`;

  protected readonly editCode = `<tng-data-grid [data]="rows()" [columns]="columns" dataKey="id" (cellEdit)="apply($event)" />`;
  protected readonly editTs = `columns: TngGridColumn<Person>[] = [
  { field: 'name', header: 'Name', editor: 'text', validate: (v) => (String(v).trim() ? null : 'Name is required') },
  { field: 'role', header: 'Role', editor: 'select', options: [{ value: 'Designer', label: 'Designer' }] },
  { field: 'age', header: 'Age', type: 'number', editor: 'number', validate: (v) => (v >= 18 ? null : 'Must be an adult') },
  { field: 'joined', header: 'Joined', type: 'date', editor: 'date' },
  { field: 'active', header: 'Active', type: 'boolean', editor: 'boolean' },
];

apply(e: TngGridCellEdit<Person>) {
  rows.update((all) => all.map((r) => (r === e.row ? { ...r, [e.field]: e.value } : r)));
}`;

  protected readonly expandCode = `<tng-data-grid [data]="people" [columns]="columns" dataKey="id" [(expandedRows)]="expanded">
  <ng-template #rowDetail let-row>
    <strong>{{ row.name }}</strong> works as {{ row.role }} in {{ row.city }}.
  </ng-template>
</tng-data-grid>`;
  protected readonly expandTs = `expanded = signal<Person[]>([]);`;

  protected readonly pivotCode = `<tng-data-grid [data]="people" [columns]="columns" [pivot]="pivot" />`;
  protected readonly pivotTs = `pivot: TngGridPivot = { rows: ['role'], columns: 'city', value: 'salary', aggregate: 'sum' };`;

  protected readonly virtualCode = `<tng-data-grid [data]="tenThousandRows" [columns]="columns" virtual height="320px" />`;

  protected readonly lazyCode = `<tng-data-grid lazy [data]="rows()" [totalRecords]="total()" [loading]="loading()"
  (lazyLoad)="load($event)" globalSearch />

load(e: TngGridLazyEvent) {
  // e.first, e.rows, e.sort, e.filters, e.search -> ask your API, then set rows and total
}`;
}
