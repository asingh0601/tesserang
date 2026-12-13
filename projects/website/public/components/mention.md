# Mention

> A text area that suggests names after an @ or other trigger.

- Docs page: https://tesserang.dev/mention
- Category: Form
- Selectors: `tng-mention`
- Classes: `TngMention`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

A text area that suggests names after an `@` or another trigger typed at the start of a word. The value is the plain text. The list sits at the caret, filters as you type and works with the keyboard.

## When to use

Use mention when you need this: a text area that suggests names after an @ or other trigger.

## When not to use

If this is not quite what you need, look at: [Input text](https://tesserang.dev/components/input-text.md) (text box and text area with size and invalid states); [Address autocomplete](https://tesserang.dev/components/address-autocomplete.md) (suggest addresses from any provider you plug in); [Chips and file upload](https://tesserang.dev/components/chips-upload.md) (free-text multi-value entry, and a drag and drop file picker with previews); [Color picker](https://tesserang.dev/components/color-picker.md) (inline or popup picker with hue and saturation area, hex and RGB).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngMention } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-mention [(ngModel)]="text" [suggestions]="people"
  placeholder="Type @ to mention someone" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngMention } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngMention],
  template: `
    <tng-mention [(ngModel)]="text" [suggestions]="people"
    placeholder="Type @ to mention someone" />
  `,
})
export class Example {
  protected readonly text = signal<any>(null); // set the initial value
  protected readonly people = []; // your data
}
```

## More examples

### Two triggers: @ people and # tags, custom row

```html
<tng-mention #multi [(ngModel)]="note" [triggers]="triggers"
  (mentionSelected)="last = $event.trigger + $event.label">
  <ng-template #item let-p let-trigger="trigger">
    @if (trigger === '@') {
      <strong>{{ p.label }}</strong> <span>{{ p.role }}</span>
    } @else {
      <span>{{ p }}</span>
    }
  </ng-template>
</tng-mention>

<!-- triggers = [{ char: '@', suggestions: people }, { char: '#', suggestions: tags }] -->
<!-- multi.mentions() -> [{ trigger, label, item, start, end }] -->
```

### Fetching suggestions: searchChange

```html
<tng-mention [(ngModel)]="text" [suggestions]="results()" [filter]="false"
  [loading]="searching()" [minChars]="1" (searchChange)="search($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngMention, TngMentionSearch } from 'tesserang';

@Component({
  imports: [FormsModule, TngMention],
  template: `<tng-mention [(ngModel)]="text" [suggestions]="results()" [filter]="false"
    [loading]="searching()" [minChars]="1" (searchChange)="search($event)" />`,
})
export class Demo {
  text = '';
  results = signal<{ label: string }[]>([]);
  searching = signal(false);

  async search(e: TngMentionSearch) {
    this.searching.set(true);
    const res = await fetch('/api/people?q=' + encodeURIComponent(e.query));
    this.results.set(await res.json());
    this.searching.set(false);
  }
}
```

### States

```html
<tng-mention invalid />
<tng-mention disabled />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngMention (`tng-mention`)

Import: `import { TngMention } from 'tesserang';`

A text area that suggests values after a trigger character (`@` for people, `#` for tags, ...). The model is the plain text. A trigger counts at the start of a word; the list sits at the caret and filters as you type. Keys: ArrowUp and ArrowDown move, Enter or Tab insert, Escape closes. For server data listen to `searchChange` and set `suggestions` (turn `filter` off when the server already filtered). `mentions()` lists the mentions in the text.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `suggestions` | `readonly unknown[]` | `[]` | Default suggestions (for triggers that bring none): strings, or objects with a label field. |
| `triggers` | `readonly (string \| TngMentionTrigger)[]` | `['@']` | The triggers: strings, or objects with their own suggestions. Default `['@']`. |
| `field` | `string` |  | Label field of object suggestions (dotted path allowed). Without it `label` is used when present. |
| `minChars` | `number` | `0` | Typed characters after the trigger before the list opens. |
| `maxItems` | `number` | `8` | Most suggestions shown. |
| `filter` | `boolean` | `true` | Filters the suggestions by the typed text (starts-with matches first). Turn off when the app filters, e.g. on the server. |
| `loading` | `boolean` | `false` | Shows a loading row while the list is empty and suggestions are being fetched. |
| `appendSpace` | `boolean` | `true` | Adds a space after an inserted mention. |
| `rows` | `number` | `3` | Visible rows of the text area. |
| `placeholder` | `string` |  | Hint text shown while the text area is empty. |
| `ariaLabel` | `string` |  | Accessible name for assistive technology when there is no visible label. |
| `inputId` | `string` |  | The id set on the text area, so an external label can point at it. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `fluid` | `boolean` | `false` | Makes the control fill the width of its container. |
| `scrollHeight` | `string` | `'14rem'` | Maximum height of the suggestion list as a CSS length. |
| `listLabel` | `string` | `'Suggestions'` | Accessible name of the suggestion list. |
| `loadingLabel` | `string` | `'Searching...'` | Text of the row shown while suggestions load. |
| `countLabel` | `string` | `'{count} suggestions available'` | Screen reader text when suggestions appear; `{count}` is replaced by the number. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(searchChange)` | `TngMentionSearch` | Emits the trigger and the typed query whenever it changes, so an app can fetch suggestions. |
| `(mentionSelected)` | `TngMentionSelection` | Emits when the user picks a suggestion. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#item` | `ng-template` | Template for each suggestion. Context: `$implicit` is the item, plus `trigger`, `query` and `index`. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` | Moves focus to the text area. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-mention [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-mention formControlName="field" />` or `<tng-mention [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-mention [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Accessibility and keyboard

- The text area is a combobox and the list a listbox; the highlighted option is announced through `aria-activedescendant`, and a polite status says how many suggestions there are.
- Arrow Up and Arrow Down move (wrapping), Enter or Tab insert, Escape closes and keeps the list closed for that word.
- A trigger only counts at the start of a word, so an e-mail address such as `name@example.com` does not open the list.
- The list is placed at the caret by measuring a hidden copy of the text area. For very long text (past 20,000 characters before the caret) it sits at the lower left of the field instead.
- TngMention: Keys: ArrowUp and ArrowDown move, Enter or Tab insert, Escape closes.

## Related

- [Input text](https://tesserang.dev/components/input-text.md): Text box and text area with size and invalid states.
- [Address autocomplete](https://tesserang.dev/components/address-autocomplete.md): Suggest addresses from any provider you plug in.
- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.
- [Color picker](https://tesserang.dev/components/color-picker.md): Inline or popup picker with hue and saturation area, hex and RGB.

---

Source of truth: https://tesserang.dev/mention (this file is generated by `tools/gen-llm.mjs`).
