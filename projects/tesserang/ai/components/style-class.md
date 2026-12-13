# Style class

> Toggle or add a CSS class on another element from a click.

- Docs page: https://tesserang.dev/style-class
- Category: Display
- Selectors: `[tngStyleClass]`
- Classes: `TngStyleClass`
- Import from: `tesserang`

## Overview

A declarative class toggle. On a click (or another event) a directive adds, removes or toggles CSS classes on a target element, with optional enter and leave classes and animation hooks. No component code needed.

## When to use

Use style class when you need this: toggle or add a CSS class on another element from a click.

## When not to use

Prefer a native element when the browser already gives you the control and you need no styling or behaviour beyond it.

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngStyleClass } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<button tng-button tngStyleClass selector="@next" toggleClass="highlight">Toggle highlight</button>
```

```ts
import { Component } from '@angular/core';
import { TngButton, TngStyleClass } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngButton, TngStyleClass],
  template: `
    <button tng-button tngStyleClass selector="@next" toggleClass="highlight">Toggle highlight</button>
  `,
})
export class Example {}
```

## More examples

### Toggle a class on the next element

```html
<button tng-button tngStyleClass selector="@next" toggleClass="highlight">Toggle highlight</button>
<div class="box">This box gains and loses "highlight".</div>
```

### Enter and leave with animation

```html
<button tngStyleClass selector="@next"
  enterClass="visible" leaveClass="hidden"
  enterActiveClass="fade-in" leaveActiveClass="fade-out"
  [initiallyShown]="true">Show or hide</button>
<div class="box visible">...</div>

/* styles */
.hidden { display: none; }
.fade-in { animation: in 220ms ease-out; }
.fade-out { animation: out 200ms ease-in forwards; }
```

### Hide on outside click

```html
<button tngStyleClass selector="@next" toggleClass="show" hideOnOutsideClick>Open panel</button>
<div class="panel">Click anywhere outside to close.</div>
```

### Other targets

```html
<div class="box">
  <button tngStyleClass selector="@parent" toggleClass="highlight">@parent</button>
  <button tngStyleClass selector="#by-id" toggleClass="highlight">CSS selector</button>
</div>
<div id="by-id" class="box">Target with id by-id</div>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngStyleClass (`[tngStyleClass]`)

Import: `import { TngStyleClass } from 'tesserang';`

A small declarative class toggle. On an event (click by default) it toggles or adds and removes CSS classes on a target element, with optional enter and leave classes and animation hooks. <button tngStyleClass selector="@next" toggleClass="is-open">Toggle</button> <div>...</div> Two modes: `toggleClass` flips classes on every event. `enterClass` / `leaveClass` track a shown state instead: showing adds `enterClass` and removes `leaveClass`; hiding plays `leaveActiveClass`, then adds `leaveClass` and removes `enterClass`. Animation classes (`enterActiveClass`, `leaveActiveClass`) stay on the target until its animation or transition ends, and are skipped when the visitor prefers reduced motion.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `selector` | `string` | `'@next'` | Which element to change: `@next`, `@prev`, `@parent`, `@grandparent`, `@self` or a CSS selector. |
| `target` | `HTMLElement \| ElementRef<HTMLElement>` |  | An element to change; wins over `selector`. |
| `toggleClass` | `string` |  | Classes (space separated) toggled on the target on every event. |
| `enterClass` | `string` |  | Classes added when the target is shown (removed when it is hidden). |
| `leaveClass` | `string` |  | Classes added when the target is hidden (removed when it is shown). |
| `enterActiveClass` | `string` |  | Classes present only while the show animation or transition runs. |
| `leaveActiveClass` | `string` |  | Classes present only while the hide animation or transition runs, before `leaveClass` is applied. |
| `hideOnOutsideClick` | `boolean` | `false` | Reverts the change when the visitor clicks anywhere outside the host and the target. |
| `event` | `string` | `'click'` | The DOM event on the host that triggers the change. |
| `initiallyShown` | `boolean` | `false` | Starts in the shown state (for enter and leave classes). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(entered)` | `HTMLElement` | The target was shown (enter classes applied). |
| `(left)` | `HTMLElement` | The target was hidden (leave classes applied). |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `isActive` | `(): boolean` | True while the target counts as shown (enter and leave mode) or has the first toggle class (toggle mode). |
| `show` | `(): void` | Applies the show state to the target. |
| `hide` | `(): void` | Applies the hide state to the target. |
| `toggle` | `(): void` | Flips between shown and hidden. |

## Accessibility and keyboard

- The directive only changes classes. When the target shows or hides content, also set `aria-expanded` and `aria-controls` on the trigger yourself, or prefer a real disclosure component such as accordion.
- Use a native `` as the trigger so Enter and Space work. A link or submit button used as trigger has its default action prevented.
- Animation classes are skipped when `prefers-reduced-motion: reduce` is set.

## Gotchas

- `TngStyleClass` is a directive: put `[tngStyleClass]` on an element, it is not a tag of its own.

---

Source of truth: https://tesserang.dev/style-class (this file is generated by `tools/gen-llm.mjs`).
