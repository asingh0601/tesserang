# Permissions matrix

> A grid of roles against permissions with group toggles and keyboard support.

- Docs page: https://tesserang.dev/permissions-matrix
- Category: Data
- Selectors: `tng-permissions-matrix`
- Classes: `TngPermissionsMatrix`
- Import from: `tesserang`

## Overview

Roles are the columns, permissions (in collapsible groups) the rows. Group, row and column toggles show all, some or none; cells can be read-only or unavailable with a reason; `[(value)]` maps each role to its permission ids and `changed` says exactly what changed.

## When to use

Use permissions matrix when you need this: a grid of roles against permissions with group toggles and keyboard support.

## When not to use

If this is not quite what you need, look at: [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables); [KPI grid](https://tesserang.dev/components/kpi-grid.md) (a grid of KPI cards you reorder by drag or keyboard); [Calendar heatmap](https://tesserang.dev/components/calendar-heatmap.md) (a year of daily values as a grid of coloured squares); [Filter builder](https://tesserang.dev/components/filter-builder.md) (an and/or rule editor that builds a query for a grid or an API).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngPermissionsMatrix } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-permissions-matrix [roles]="roles" [groups]="groups" [(value)]="grants" (changed)="audit($event.diff)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngPermissionsMatrix } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngPermissionsMatrix],
  template: `
    <tng-permissions-matrix [roles]="roles" [groups]="groups" [(value)]="grants" (changed)="audit($event.diff)" />
  `,
})
export class Example {
  protected readonly grants = signal<any>(null); // set the initial value
  protected readonly roles = []; // your data
  protected readonly groups = []; // your data
  protected audit(): void {
    // your code
  }
}
```

## More examples

### Roles and groups with a change log

```html
<tng-permissions-matrix [roles]="roles" [groups]="groups" [(value)]="grants" (changed)="log($event)" />
```

```ts
roles: TngPermRole[] = [{ id: 'owner', label: 'Owner' }, { id: 'editor', label: 'Editor' }];
groups: TngPermMatrixGroup[] = [
  { id: 'content', label: 'Content', permissions: [{ id: 'read', label: 'View pages' }, { id: 'write', label: 'Edit pages' }] },
];
grants = signal<TngPermValue>({ owner: ['read', 'write'], editor: ['read'] });

log(e: TngPermChange) {
  // e.diff.added / e.diff.removed: [{ role, permission }]
}
```

### Read-only and unavailable cells

```html
<tng-permissions-matrix [roles]="roles" [groups]="groups" [(value)]="grants" [cellRule]="rule" />
```

```ts
roles = [{ id: 'owner', label: 'Owner', readonly: true, reason: 'Owners always have every permission' }, ...];
rule = (role: string, perm: string) =>
  role === 'viewer' && perm === 'refund' ? { state: 'disabled', reason: 'Viewers can never change billing' } : null;
```

### Stacked per role (the phone layout)

```html
<tng-permissions-matrix [roles]="roles" [groups]="groups" [(value)]="grants" layout="stacked" />
```

### Disabled

```html
<tng-permissions-matrix [roles]="roles" [groups]="groups" [value]="grants" disabled />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngPermissionsMatrix (`tng-permissions-matrix`)

Import: `import { TngPermissionsMatrix } from 'tesserang';`

A matrix for editing which role has which permission: roles are the columns, permissions (in collapsible groups) the rows. Group, row and column toggles show all, some or none and change every editable cell they cover; cells can be read-only or disabled with a reason. Keyboard: Tab enters the grid, the arrow keys, Home, End and Page keys move between cells, Space toggles. On a narrow container the matrix stacks one block per role. `[(value)]` maps each role id to its permission ids and `changed` reports exactly what changed.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `roles` (required) | `TngPermRole[]` |  | The roles, shown as columns. |
| `groups` (required) | `TngPermMatrixGroup[]` |  | The permissions in collapsible groups, shown as rows. |
| `cellRule` | `TngPermCellRule` | `null` | Decides per cell whether it is `readonly` or `disabled` (with an optional reason); return null for an editable cell. |
| `readonly` | `boolean` | `false` | Makes every cell read-only. |
| `disabled` | `boolean` | `false` | Disables every cell. |
| `layout` | `'auto' \| 'table' \| 'stacked'` | `'auto'` | `auto` stacks one block per role when the component is narrower than `stackBelow`; `table` and `stacked` force one layout. |
| `stackBelow` | `number` | `640` | Width in pixels under which `auto` layout stacks the roles. |
| `maxHeight` | `string` | `'32rem'` | Largest height of the table before it scrolls (headers and the first column stay in view). Any CSS length. |
| `showLegend` | `boolean` | `true` | Shows the legend below the matrix. |
| `ariaLabel` | `string` | `'Permissions'` | Accessible name of the grid. |
| `labels` | `Partial<TngPermLabels>` | `{}` | Replaces any of the texts; give only the ones you change. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `TngPermValue` | `{}` | The grants: an object that maps each role id to the ids of its permissions. Two-way bindable. |
| `[(collapsed)]` | `string[]` | `[]` | Ids of the groups that are collapsed. Two-way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngPermChange` | Emits the new value and the exact cells granted and revoked whenever the user changes something. |

## Accessibility and keyboard

- The table is a `grid` with one tab stop. The arrow keys move between cells, Home and End go to the first and last cell of a row, Ctrl+Home and Ctrl+End to the corners, Page Up and Page Down jump five rows, Space toggles the focused checkbox, and Enter or Space on a group name expands or collapses it.
- Mixed toggles are exposed as `aria-checked="mixed"`. Every checkbox is named after both its permission and its role, and a live region announces each change.
- Headers and the permission names stay in view while a large matrix scrolls (`maxHeight`). Below `stackBelow` pixels the matrix becomes one block per role, with the same toggles.
- TngPermissionsMatrix: Keyboard: Tab enters the grid, the arrow keys, Home, End and Page keys move between cells, Space toggles.

## Gotchas

- `TngPermissionsMatrix` has required inputs: `roles`, `groups`.

## Related

- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.
- [KPI grid](https://tesserang.dev/components/kpi-grid.md): A grid of KPI cards you reorder by drag or keyboard.
- [Calendar heatmap](https://tesserang.dev/components/calendar-heatmap.md): A year of daily values as a grid of coloured squares.
- [Filter builder](https://tesserang.dev/components/filter-builder.md): An and/or rule editor that builds a query for a grid or an API.

---

Source of truth: https://tesserang.dev/permissions-matrix (this file is generated by `tools/gen-llm.mjs`).
