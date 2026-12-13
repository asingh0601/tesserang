import { Component, computed, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TngButton } from 'tesserang';
import { TngFilterBuilder, TngFilterField, TngFilterGroup, tngEvaluateFilter, tngFilterToString } from 'tesserang/forms';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './filter-builder-page.en.json';

registerEn('filter-builder', en);

interface Person {
  name: string;
  department: string;
  age: number;
  salary: number;
  active: boolean;
  hired: string;
}

const PEOPLE: Person[] = [
  { name: 'Ana Souza', department: 'engineering', age: 29, salary: 84000, active: true, hired: '2021-02-15' },
  { name: 'Ben Okafor', department: 'sales', age: 41, salary: 67000, active: true, hired: '2016-09-01' },
  { name: 'Chen Wei', department: 'engineering', age: 35, salary: 98000, active: true, hired: '2018-05-21' },
  { name: 'Dara Levi', department: 'design', age: 27, salary: 72000, active: false, hired: '2022-11-07' },
  { name: 'Elif Demir', department: 'support', age: 32, salary: 51000, active: true, hired: '2020-01-13' },
  { name: 'Farid Haddad', department: 'sales', age: 46, salary: 71000, active: false, hired: '2014-03-30' },
  { name: 'Grace Kim', department: 'design', age: 38, salary: 89000, active: true, hired: '2017-08-14' },
  { name: 'Hugo Martin', department: 'support', age: 24, salary: 46000, active: true, hired: '2024-04-02' },
  { name: 'Ines Costa', department: 'engineering', age: 44, salary: 112000, active: true, hired: '2013-06-10' },
  { name: 'Jonas Berg', department: 'sales', age: 30, salary: 62000, active: true, hired: '2023-01-23' },
];

@Component({
  imports: [TngFilterBuilder, TngButton, ReactiveFormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'filter-builder.title' | t }}</h1>
    <p class="lead" [tHtml]="'filter-builder.lead'"></p>

    <web-demo [title]="'filter-builder.live.title' | t" [code]="liveCode" [ts]="liveTs">
      <tng-filter-builder [fields]="fields" [(value)]="query" ariaLabel="Employee filter" />
      <p class="muted"><strong>{{ matched().length }}</strong> {{ 'filter-builder.live.matches' | t: { total: people.length } }} <code>{{ summary() || ('filter-builder.live.everything' | t) }}</code></p>
      <div class="tbl-scroll">
        <table>
          <thead><tr><th>Name</th><th>Department</th><th>Age</th><th>Salary</th><th>Active</th><th>Hired</th></tr></thead>
          <tbody>
            @for (p of matched(); track p.name) {
              <tr><td>{{ p.name }}</td><td>{{ p.department }}</td><td>{{ p.age }}</td><td>{{ p.salary }}</td><td>{{ p.active ? 'Yes' : 'No' }}</td><td>{{ p.hired }}</td></tr>
            } @empty {
              <tr><td colspan="6">{{ 'filter-builder.live.empty' | t }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    </web-demo>

    <web-demo [title]="'filter-builder.json.title' | t" [code]="jsonCode" [ts]="jsonTs">
      <pre class="json">{{ json() }}</pre>
    </web-demo>

    <web-demo [title]="'filter-builder.ops.title' | t" [code]="opsCode" [ts]="opsTs">
      <tng-filter-builder
        [fields]="fields"
        [(value)]="simple"
        [maxDepth]="1"
        [operators]="{ text: ['contains', 'equals'], number: ['gte', 'lte', 'between'] }"
        [operatorLabels]="{ contains: 'includes', gte: 'from', lte: 'up to' }"
        addRuleLabel="New condition"
        emptyMessage="No conditions: everyone is included."
        ariaLabel="Simple filter"
      />
      <p class="muted">{{ simpleSummary() || ('filter-builder.ops.none' | t) }}</p>
    </web-demo>

    <web-demo [title]="'filter-builder.form.title' | t" [code]="formCode" [ts]="formTs">
      <p><button tng-button variant="outline" size="sm" (click)="toggleLock()">{{ locked() ? ('filter-builder.form.unlock' | t) : ('filter-builder.form.lock' | t) }}</button></p>
      <tng-filter-builder [fields]="fields" [formControl]="control" ariaLabel="Saved filter" />
      <p class="muted">{{ 'filter-builder.form.status' | t: { count: control.value.rules.length, state: locked() ? ('filter-builder.form.disabled' | t) : ('filter-builder.form.enabled' | t) } }}</p>
    </web-demo>

    <h2>{{ 'filter-builder.operators.heading' | t }}</h2>
    <p>{{ 'filter-builder.operators.intro' | t }}</p>
    <ul>
      <li [tHtml]="'filter-builder.operators.text'"></li>
      <li [tHtml]="'filter-builder.operators.number'"></li>
      <li [tHtml]="'filter-builder.operators.boolean'"></li>
      <li [tHtml]="'filter-builder.operators.date'"></li>
      <li [tHtml]="'filter-builder.operators.select'"></li>
    </ul>
    <p [tHtml]="'filter-builder.operators.incomplete'"></p>

    <h2>{{ 'filter-builder.a11y.heading' | t }}</h2>
    <p>{{ 'filter-builder.a11y.intro' | t }}</p>
    <ul>
      <li [tHtml]="'filter-builder.a11y.vertical'"></li>
      <li [tHtml]="'filter-builder.a11y.horizontal'"></li>
      <li [tHtml]="'filter-builder.a11y.enter'"></li>
      <li [tHtml]="'filter-builder.a11y.reorder'"></li>
      <li>{{ 'filter-builder.a11y.live' | t }}</li>
    </ul>
    <p>{{ 'filter-builder.a11y.responsive' | t }}</p>
  `,
  styles: `
    .tbl-scroll {
      overflow-x: auto;
    }
    .json {
      margin: 0;
      max-height: 20rem;
      overflow: auto;
      font-size: 0.8125rem;
    }
  `,
})
export class FilterBuilderPage {
  protected readonly people = PEOPLE;

  protected readonly fields: TngFilterField[] = [
    { name: 'name', label: 'Name', type: 'text' },
    {
      name: 'department',
      label: 'Department',
      type: 'select',
      options: [
        { label: 'Engineering', value: 'engineering' },
        { label: 'Sales', value: 'sales' },
        { label: 'Design', value: 'design' },
        { label: 'Support', value: 'support' },
      ],
    },
    { name: 'age', label: 'Age', type: 'number' },
    { name: 'salary', label: 'Salary', type: 'number' },
    { name: 'active', label: 'Active', type: 'boolean' },
    { name: 'hired', label: 'Hired', type: 'date' },
  ];

  protected readonly query = signal<TngFilterGroup>({
    combinator: 'and',
    rules: [
      { field: 'age', operator: 'between', value: [28, 45] },
      {
        combinator: 'or',
        rules: [
          { field: 'department', operator: 'equals', value: 'engineering' },
          { field: 'salary', operator: 'gte', value: 85000 },
        ],
      },
    ],
  });
  protected readonly matched = computed(() => PEOPLE.filter((p) => tngEvaluateFilter(p, this.query(), { fields: this.fields })));
  protected readonly summary = computed(() => tngFilterToString(this.query(), { fields: this.fields }));
  protected readonly json = computed(() => JSON.stringify(this.query(), null, 2));

  protected readonly simple = signal<TngFilterGroup>({ combinator: 'and', rules: [{ field: 'name', operator: 'contains', value: 'a' }] });
  protected readonly simpleSummary = computed(() =>
    tngFilterToString(this.simple(), { fields: this.fields, operatorLabels: { contains: 'includes', gte: 'from', lte: 'up to' } }),
  );

  protected readonly control = new FormControl<TngFilterGroup>({ combinator: 'or', rules: [{ field: 'active', operator: 'equals', value: false }] }, { nonNullable: true });
  protected readonly locked = signal(false);

  protected toggleLock(): void {
    this.locked.update((v) => !v);
    if (this.locked()) this.control.disable();
    else this.control.enable();
  }

  protected readonly liveCode = `<tng-filter-builder [fields]="fields" [(value)]="query" ariaLabel="Employee filter" />
<p>{{ matched().length }} of {{ people.length }} match: {{ summary() }}</p>`;
  protected readonly liveTs = `fields: TngFilterField[] = [
  { name: 'name', label: 'Name', type: 'text' },
  { name: 'department', label: 'Department', type: 'select', options: [{ label: 'Sales', value: 'sales' } /* ... */] },
  { name: 'age', label: 'Age', type: 'number' },
  { name: 'active', label: 'Active', type: 'boolean' },
  { name: 'hired', label: 'Hired', type: 'date' },
];
query = signal<TngFilterGroup>({ combinator: 'and', rules: [{ field: 'age', operator: 'between', value: [28, 45] }] });

matched = computed(() => people.filter((p) => tngEvaluateFilter(p, this.query(), { fields: this.fields })));
summary = computed(() => tngFilterToString(this.query(), { fields: this.fields }));`;

  protected readonly jsonCode = `<pre>{{ json() }}</pre>`;
  protected readonly jsonTs = `// { combinator: 'and' | 'or', not?: boolean, rules: (Rule | Group)[] }
// Rule: { field, operator, value }; between takes [from, to], any of takes an array, empty takes nothing.
json = computed(() => JSON.stringify(this.query(), null, 2));`;

  protected readonly opsCode = `<tng-filter-builder
  [fields]="fields"
  [(value)]="simple"
  [maxDepth]="1"
  [operators]="{ text: ['contains', 'equals'], number: ['gte', 'lte', 'between'] }"
  [operatorLabels]="{ contains: 'includes', gte: 'from', lte: 'up to' }"
  addRuleLabel="New condition"
  emptyMessage="No conditions: everyone is included." />`;
  protected readonly opsTs = `simple = signal<TngFilterGroup>({ combinator: 'and', rules: [] });`;

  protected readonly formCode = `<button tng-button (click)="toggleLock()">Lock the filter</button>
<tng-filter-builder [fields]="fields" [formControl]="control" ariaLabel="Saved filter" />`;
  protected readonly formTs = `control = new FormControl<TngFilterGroup>({ combinator: 'or', rules: [] }, { nonNullable: true });
toggleLock() { this.control.disable(); }   // the builder follows the control's disabled state`;
}
