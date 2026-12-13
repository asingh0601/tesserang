# Permission tags

> Edit a set of permissions as tags with grouped suggestions and implied permissions.

- Docs page: https://tesserang.dev/permission-tags
- Category: Form
- Selectors: `tng-permission-tags`
- Classes: `TngPermissionTags`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

Edit the permissions of a role as tags. Suggestions come in groups and can be searched; a permission can bring others with it (granting `admin` shows what it implies as greyed tags), and removing a parent warns about what depends on it. Wildcards such as `orders.*` work, and the value is a plain `string[]`.

## When to use

Use permission tags when you need this: edit a set of permissions as tags with grouped suggestions and implied permissions.

## When not to use

If this is not quite what you need, look at: [Address book](https://tesserang.dev/components/address-book.md) (pick, add, edit and delete saved addresses, with a default address); [Chips and file upload](https://tesserang.dev/components/chips-upload.md) (free-text multi-value entry, and a drag and drop file picker with previews); [Choice controls](https://tesserang.dev/components/choice.md) (binary and grouped choices that work with forms); [Recurrence editor](https://tesserang.dev/components/recurrence-editor.md) (edit a repeating event rule (RRULE) with a readable summary and upcoming dates).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngPermissionTags } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-permission-tags [(value)]="perms" [groups]="groups" [implied]="{ admin: ['orders.*', 'users.read'] }" mode="strict" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngPermissionTags } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngPermissionTags],
  template: `
    <tng-permission-tags [(value)]="perms" [groups]="groups" [implied]="{ admin: ['orders.*', 'users.read'] }" mode="strict" />
  `,
})
export class Example {
  protected readonly perms = signal<any>(null); // set the initial value
  protected readonly groups = []; // your data
}
```

## More examples

### Strict mode with groups and implied permissions

```html
<tng-permission-tags
  [(value)]="role"
  [groups]="groups"
  [implied]="implied"
  mode="strict"
  ariaLabel="Role permissions"
/>
```

```ts
import { signal } from '@angular/core';
import { TngPermGroup, TngPermImplied, tngPermExpand } from 'tesserang';

groups: TngPermGroup[] = [
  { label: 'Orders', permissions: [{ value: 'orders.read', label: 'View orders' }, 'orders.write', 'orders.refund'] },
  { label: 'System', permissions: ['admin'] },
];
implied: TngPermImplied = {
  admin: ['orders.*'],
  'orders.refund': ['orders.write'],
  'orders.write': ['orders.read'],
};
role = signal(['orders.refund']);
// Everything the role can do, implied permissions included:
effective = computed(() => tngPermExpand(this.role(), this.implied).effective);
```

### Free text mode, a limit and a reactive form control

```html
<tng-permission-tags [formControl]="scopes" [groups]="groups" mode="free" [max]="6" placeholder="Type a scope and press Enter" />
```

```ts
scopes = new FormControl<string[]>(['read:profile']);
```

### Read only and disabled

```html
<tng-permission-tags [value]="['orders.read', 'users.*']" [readonly]="true" />
<tng-permission-tags [value]="['orders.read']" [disabled]="true" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngPermissionTags (`tng-permission-tags`)

Import: `import { TngPermissionTags } from 'tesserang';`

Edits a set of permission strings as tags. Suggestions come grouped (`groups`), can be searched, and a permission may bring others with it (`implied`): granting `admin` shows what it implies as greyed tags, and removing a parent asks first when other permissions depend on it. Wildcards such as `orders.*` are supported. In strict mode only known permissions are accepted, in free mode any well-formed text. The value is a `string[]` (ngModel, reactive forms, `[(value)]`).

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `groups` | `readonly TngPermGroup[]` | `[]` | Suggestions in named groups. |
| `implied` | `TngPermImplied` |  | Which permissions bring others with them, for example `{ admin: ['orders.*'] }`. Cycles are safe. |
| `mode` | `'strict' \| 'free'` | `'free'` | `strict` accepts only permissions from `groups` (and the implied map); `free` accepts any well-formed text. |
| `allowWildcards` | `boolean` | `true` | Allows wildcards such as `orders.*` and `*`. |
| `max` | `number, unknown` | `null` | Most permissions that can be granted; leave empty for no limit. |
| `placeholder` | `string` | `'Add a permission'` | Hint text shown while nothing is granted. |
| `readonly` | `boolean` | `false` | Shows the tags without letting the user change them. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `inputId` | `string` |  | The id set on the inner input, so an external label can point at it. |
| `ariaLabel` | `string` |  | Accessible name for assistive technology when there is no visible label. |
| `messages` | `Partial<TngPermissionMessages>` | `{}` | Texts of the editor; set only the ones you want to translate. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `string[]` | `[]` | The granted permissions (two-way). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(permissionAdded)` | `string` | Emits a permission after it was added. |
| `(permissionRemoved)` | `string` | Emits a permission after it was removed. |
| `(rejected)` | `{ text: string; reason: TngPermRejectReason; message: string }` | Emits when typed text was refused, with the reason and the text shown to the user. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` | Moves focus to the text box. |
| `add` | `(text: string): boolean` | Adds a permission after checking it (format, wildcards, known list in strict mode, duplicates, limit). Returns whether it was added. |
| `requestRemove` | `(perm: string): void` | Removes a permission; when others depend on it, asks first (the warning appears under the box). |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-permission-tags [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-permission-tags formControlName="field" />` or `<tng-permission-tags [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-permission-tags [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Accessibility and keyboard

- The text box is a combobox with a grouped listbox. Arrow Down opens it and moves through the options, Enter adds the highlighted option or the typed text, comma also adds, Escape closes the list and Backspace in an empty box removes the last tag (with the same warning).
- Every tag has its own remove button named "Remove orders.read". Implied tags are marked in text for screen readers ("implied by admin"), refusals appear under the box and are announced, and adds and removals are announced in a polite live region.
- The suggestion list opens in an overlay so a dialog or a scrolling parent does not clip it. Colours follow the theme tokens, including dark mode.

## Related

- [Address book](https://tesserang.dev/components/address-book.md): Pick, add, edit and delete saved addresses, with a default address.
- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.
- [Choice controls](https://tesserang.dev/components/choice.md): Binary and grouped choices that work with forms.
- [Recurrence editor](https://tesserang.dev/components/recurrence-editor.md): Edit a repeating event rule (RRULE) with a readable summary and upcoming dates.

---

Source of truth: https://tesserang.dev/permission-tags (this file is generated by `tools/gen-llm.mjs`).
