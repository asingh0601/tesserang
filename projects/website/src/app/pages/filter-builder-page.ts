import { Component, computed, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TngButton } from 'tesserang';
import { TngFilterBuilder, TngFilterField, TngFilterGroup, tngEvaluateFilter, tngFilterToString } from 'tesserang/forms';
import { DemoBlock } from '../shared/demo-block';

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
  imports: [TngFilterBuilder, TngButton, ReactiveFormsModule, DemoBlock],
  template: `
    <h1>Filter builder</h1>
    <p class="lead">
      An and/or rule editor that builds a query tree for a grid or an API. The model is plain JSON, and the helpers
      <code>tngEvaluateFilter</code> and <code>tngFilterToString</code> test rows against it and describe it in words.
    </p>

    <web-demo title="Filter a list live" [code]="liveCode" [ts]="liveTs">
      <tng-filter-builder [fields]="fields" [(value)]="query" ariaLabel="Employee filter" />
      <p class="muted"><strong>{{ matched().length }}</strong> of {{ people.length }} people match: <code>{{ summary() || 'everything' }}</code></p>
      <div class="tbl-scroll">
        <table>
          <thead><tr><th>Name</th><th>Department</th><th>Age</th><th>Salary</th><th>Active</th><th>Hired</th></tr></thead>
          <tbody>
            @for (p of matched(); track p.name) {
              <tr><td>{{ p.name }}</td><td>{{ p.department }}</td><td>{{ p.age }}</td><td>{{ p.salary }}</td><td>{{ p.active ? 'Yes' : 'No' }}</td><td>{{ p.hired }}</td></tr>
            } @empty {
              <tr><td colspan="6">No one matches.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </web-demo>

    <web-demo title="The query is plain JSON" [code]="jsonCode" [ts]="jsonTs">
      <pre class="json">{{ json() }}</pre>
    </web-demo>

    <web-demo title="Custom operators, labels and no nesting" [code]="opsCode" [ts]="opsTs">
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
      <p class="muted">{{ simpleSummary() || 'no conditions' }}</p>
    </web-demo>

    <web-demo title="Reactive forms and disabled" [code]="formCode" [ts]="formTs">
      <p><button tng-button variant="outline" size="sm" (click)="toggleLock()">{{ locked() ? 'Unlock the filter' : 'Lock the filter' }}</button></p>
      <tng-filter-builder [fields]="fields" [formControl]="control" ariaLabel="Saved filter" />
      <p class="muted">The control holds {{ control.value.rules.length }} top level entries and is {{ locked() ? 'disabled' : 'enabled' }}.</p>
    </web-demo>

    <h2>Operators and values</h2>
    <p>Each field type has its own operators. The value editor is the matching control.</p>
    <ul>
      <li><strong>text</strong>: contains, does not contain, equals, does not equal, starts with, ends with, any of (a list of words), empty, not empty. Comparison ignores case.</li>
      <li><strong>number</strong>: equals, does not equal, greater, at least, less, at most, between, any of, empty, not empty.</li>
      <li><strong>boolean</strong>: equals, does not equal, with a checkbox.</li>
      <li><strong>date</strong>: equals, does not equal, before, after, between, empty, not empty. Values are <code>YYYY-MM-DD</code> strings and are compared by day.</li>
      <li><strong>select</strong>: equals, does not equal, any of, none of, empty, not empty, using the field's <code>options</code>.</li>
    </ul>
    <p>
      A rule whose value is not filled in yet is skipped by <code>tngEvaluateFilter</code>, so a half-built query never hides every row.
      Pass <code>ignoreIncomplete: false</code> to test it as it stands.
    </p>

    <h2>Accessibility and keyboard</h2>
    <p>
      The query is an ARIA tree: groups and rules are tree items with level, position and size, and a group's rules are
      in a group. One item is in the tab order; Tab then walks the controls in the row.
    </p>
    <ul>
      <li><kbd>Arrow Down</kbd> and <kbd>Arrow Up</kbd> move between items, <kbd>Home</kbd> and <kbd>End</kbd> jump to the first and last.</li>
      <li><kbd>Arrow Right</kbd> goes into a group, <kbd>Arrow Left</kbd> to the parent group.</li>
      <li><kbd>Enter</kbd> or <kbd>F2</kbd> moves into the controls of the focused row, <kbd>Escape</kbd> returns to the row.</li>
      <li><kbd>Alt</kbd> + <kbd>Arrow Up</kbd> or <kbd>Arrow Down</kbd> reorders the focused item, <kbd>Delete</kbd> removes it. The Up, Down and Remove buttons do the same.</li>
      <li>Adding, removing and moving are announced in a polite live region; all texts are inputs.</li>
    </ul>
    <p>Below 640px of the component's own width the rules stack, and below 440px each control takes a full row.</p>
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
