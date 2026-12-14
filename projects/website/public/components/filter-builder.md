# Filter builder

> An and/or rule editor that builds a query for a grid or an API.

- Docs page: https://tesserang.dev/filter-builder
- Category: Data
- Selectors: `tng-filter-builder`
- Classes: `TngFilterBuilder`
- Import from: `tesserang/forms`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use filter builder when you need this: an and/or rule editor that builds a query for a grid or an API.

## When not to use

If this is not quite what you need, look at: [Data grid](https://tesserang.dev/components/grid.md) (virtual scrolling, sorting, filters, selection, column tools and CSV export); [List row and filter bar](https://tesserang.dev/components/list-filter.md) (a record as a row with a status stripe, and filters with chips, collapse and URL sync); [Saved views](https://tesserang.dev/components/saved-views.md) (save, name, share and restore grid filters, sorts and columns); [Email builder](https://tesserang.dev/components/email-builder.md) (drag and drop blocks to design an email and export email safe HTML).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngFilterBuilder } from 'tesserang/forms';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-filter-builder [fields]="fields" [formControl]="control" ariaLabel="Saved filter" />
```

```ts
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngFilterBuilder } from 'tesserang/forms';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngFilterBuilder],
  template: `
    <tng-filter-builder [fields]="fields" [formControl]="control" ariaLabel="Saved filter" />
  `,
})
export class Example {
  protected readonly fields = []; // your data
  protected readonly control = []; // your data
}
```

## More examples

### filter-builder.live.title

```html
<tng-filter-builder [fields]="fields" [(value)]="query" ariaLabel="Employee filter" />
<p>{{ matched().length }} of {{ people.length }} match: {{ summary() }}</p>
```

```ts
fields: TngFilterField[] = [
  { name: 'name', label: 'Name', type: 'text' },
  { name: 'department', label: 'Department', type: 'select', options: [{ label: 'Sales', value: 'sales' } /* ... */] },
  { name: 'age', label: 'Age', type: 'number' },
  { name: 'active', label: 'Active', type: 'boolean' },
  { name: 'hired', label: 'Hired', type: 'date' },
];
query = signal<TngFilterGroup>({ combinator: 'and', rules: [{ field: 'age', operator: 'between', value: [28, 45] }] });

matched = computed(() => people.filter((p) => tngEvaluateFilter(p, this.query(), { fields: this.fields })));
summary = computed(() => tngFilterToString(this.query(), { fields: this.fields }));
```

### filter-builder.json.title

```html
<pre>{{ json() }}</pre>
```

```ts
// { combinator: 'and' | 'or', not?: boolean, rules: (Rule | Group)[] }
// Rule: { field, operator, value }; between takes [from, to], any of takes an array, empty takes nothing.
json = computed(() => JSON.stringify(this.query(), null, 2));
```

### filter-builder.ops.title

```html
<tng-filter-builder
  [fields]="fields"
  [(value)]="simple"
  [maxDepth]="1"
  [operators]="{ text: ['contains', 'equals'], number: ['gte', 'lte', 'between'] }"
  [operatorLabels]="{ contains: 'includes', gte: 'from', lte: 'up to' }"
  addRuleLabel="New condition"
  emptyMessage="No conditions: everyone is included." />
```

```ts
simple = signal<TngFilterGroup>({ combinator: 'and', rules: [] });
```

### filter-builder.form.title

```html
<button tng-button (click)="toggleLock()">Lock the filter</button>
<tng-filter-builder [fields]="fields" [formControl]="control" ariaLabel="Saved filter" />
```

```ts
control = new FormControl<TngFilterGroup>({ combinator: 'or', rules: [] }, { nonNullable: true });
toggleLock() { this.control.disable(); }   // the builder follows the control's disabled state
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngFilterBuilder (`tng-filter-builder`)

Import: `import { TngFilterBuilder } from 'tesserang/forms';`

An editor for a nested and/or query. The model is a tree `{ combinator, not?, rules: (rule | group)[] }`; rules are `{ field, operator, value }`. Test rows with `tngEvaluateFilter(row, query)` and describe the query with `tngFilterToString(query)`. Works with `[(value)]`, `ngModel`, reactive forms and Signal Forms. Keyboard: the query is an ARIA tree. Arrow keys move between groups and rules, Right enters a group, Left goes to the parent, Enter edits the focused row, Escape returns to the row, Alt+Up / Alt+Down reorder and Delete removes.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `fields` | `readonly TngFilterField[], readonly TngFilterField[]` | `[]` | The fields a rule can test: name, label, type (text, number, boolean, date, select) and options for select. |
| `operators` | `Partial<Record<TngFilterFieldType, readonly TngFilterOperator[]>>` |  | Operators offered per field type; types left out use the built-in lists. |
| `operatorLabels` | `Partial<Record<TngFilterOperator, string>>` |  | Replacement texts for operators, such as `{ contains: 'includes' }`. |
| `maxDepth` | `number` | `3` | How deep groups may nest; the top group is level 1 (default 3). |
| `disabled` | `boolean` | `false` | Disables every control. |
| `ariaLabel` | `string` | `'Filter'` | Accessible name of the whole query tree. |
| `andLabel` | `string` | `'And'` | Text of the button that joins a group's rules with and. |
| `orLabel` | `string` | `'Or'` | Text of the button that joins a group's rules with or. |
| `notLabel` | `string` | `'Not'` | Text of the button that negates a group. |
| `combinatorLabel` | `string` | `'Match rules with'` | Accessible name of the and/or switch. |
| `addRuleLabel` | `string` | `'Add rule'` | Text of the add rule button. |
| `addGroupLabel` | `string` | `'Add group'` | Text of the add group button. |
| `removeLabel` | `string` | `'Remove'` | Accessible name of the remove buttons. |
| `moveUpLabel` | `string` | `'Move up'` | Accessible name of the move up buttons. |
| `moveDownLabel` | `string` | `'Move down'` | Accessible name of the move down buttons. |
| `groupLabel` | `string` | `'Group'` | Word for a group in accessible names. |
| `ruleLabel` | `string` | `'Rule'` | Word for a rule in accessible names. |
| `fieldLabel` | `string` | `'Field'` | Accessible name of the field picker. |
| `operatorLabel` | `string` | `'Operator'` | Accessible name of the operator picker. |
| `valueLabel` | `string` | `'Value'` | Accessible name of the value editor. |
| `fromLabel` | `string` | `'From'` | Accessible name of the first value of a between rule. |
| `toLabel` | `string` | `'To'` | Accessible name of the second value of a between rule. |
| `fieldPlaceholder` | `string` | `'Select a field'` | Placeholder of the field picker. |
| `valuePlaceholder` | `string` | `'Value'` | Placeholder of text, number and date values. |
| `listPlaceholder` | `string` | `'Type and press Enter'` | Placeholder of the list editor for the any of operator. |
| `selectPlaceholder` | `string` | `'Select'` | Placeholder of the option pickers. |
| `yesLabel` | `string` | `'Yes'` | Text shown beside a ticked boolean value. |
| `noLabel` | `string` | `'No'` | Text shown beside an unticked boolean value. |
| `emptyMessage` | `string` | `'No rules yet. Add a rule or a group.'` | Text shown in a group without rules. |
| `addedMessage` | `string` | `'{item} added'` | Announcement after a rule or group is added; `{item}` is replaced by the word. |
| `removedMessage` | `string` | `'{item} removed'` | Announcement after a rule or group is removed; `{item}` is replaced by the word. |
| `movedMessage` | `string` | `'{item} moved to position {position} of {total}'` | Announcement after a move; `{item}`, `{position}` and `{total}` are replaced. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `TngFilterGroup` | `tngCreateFilterGroup()` | The query tree being edited; bind with `[(value)]`. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-filter-builder [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-filter-builder formControlName="field" />` or `<tng-filter-builder [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-filter-builder [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).

## Accessibility and keyboard

- TngFilterBuilder: Keyboard: the query is an ARIA tree.
- TngFilterBuilder: Arrow keys move between groups and rules, Right enters a group, Left goes to the parent, Enter edits the focused row, Escape returns to the row, Alt+Up / Alt+Down reorder and Delete removes.

## Related

- [Data grid](https://tesserang.dev/components/grid.md): Virtual scrolling, sorting, filters, selection, column tools and CSV export.
- [List row and filter bar](https://tesserang.dev/components/list-filter.md): A record as a row with a status stripe, and filters with chips, collapse and URL sync.
- [Saved views](https://tesserang.dev/components/saved-views.md): Save, name, share and restore grid filters, sorts and columns.
- [Email builder](https://tesserang.dev/components/email-builder.md): Drag and drop blocks to design an email and export email safe HTML.

---

Source of truth: https://tesserang.dev/filter-builder (this file is generated by `tools/gen-llm.mjs`).
