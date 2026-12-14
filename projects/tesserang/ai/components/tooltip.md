# Tooltip and popover

> Hints on hover and focus, and anchored floating panels.

- Docs page: https://tesserang.dev/tooltip
- Category: Overlay
- Selectors: `[tngTooltip]`, `tng-popover`
- Classes: `TngTooltip`, `TngPopover`
- Import from: `tesserang`

## When to use

Use tooltip and popover when you need this: hints on hover and focus, and anchored floating panels.

## When not to use

If this is not quite what you need, look at: [Overlay and feedback options](https://tesserang.dev/components/overlay-options.md) (tour steps and waiting, bare and inset popovers, dialog frame, badge confirm, cookie notice, banners, messages, spinning icons and tags, multiline tooltips, busy overlay, autosave and clear button); [Dialog and drawer](https://tesserang.dev/components/dialog.md) (modal windows, confirmation prompts and side panels); [Window](https://tesserang.dev/components/window.md) (a draggable, resizable window with minimise and maximise).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngTooltip, TngPopover } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<button tng-button tngTooltip="Shown above" tooltipPosition="top">Top</button>
```

```ts
import { Component } from '@angular/core';
import { TngButton, TngTooltip } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngButton, TngTooltip],
  template: `
    <button tng-button tngTooltip="Shown above" tooltipPosition="top">Top</button>
  `,
})
export class Example {}
```

## More examples

### tooltip.positions.title

```html
<button tng-button tngTooltip="Shown above" tooltipPosition="top">Top</button>
<button tng-button tngTooltip="Instant" [tooltipShowDelay]="0">No delay</button>
```

### tooltip.popover.title

```html
<button tng-button (click)="pop.toggle($event)">Account</button>
<tng-popover #pop width="16rem" ariaLabel="Account">
  <strong>Signed in</strong>
  <button tng-button size="sm" (click)="pop.hide()">Close</button>
</tng-popover>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngTooltip (`[tngTooltip]`)

Import: `import { TngTooltip } from 'tesserang';`

`<button tngTooltip="Save">` shows a short hint on hover and on keyboard focus, and links it with aria-describedby. Escape or a press hides it.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `tngTooltip` | `string` | `''` | The hint text. An empty text shows nothing. |
| `tooltipPosition` | `TngTooltipPosition` | `'top'` | Side of the trigger the tooltip is placed on: top (default), bottom, left or right. |
| `tooltipShowDelay` | `number` | `250` | Milliseconds before showing. Default 250. |
| `tooltipHideDelay` | `number` | `0` | Milliseconds to wait before hiding. Default 0. |
| `tooltipDisabled` | `boolean` | `false` | Disables the tooltip so it never shows. |
| `tooltipMultiline` | `boolean` | `false` | Keeps the line breaks (`\n`) of the text and aligns the text to the start, for a short list of facts. |
| `tooltipClass` | `string` | `''` | Extra CSS class(es) added to the bubble (it lives under the page body, so style it with a global rule such as `.my-tip.tng-tooltip`). |

### TngPopover (`tng-popover`)

Import: `import { TngPopover } from 'tesserang';`

A floating panel anchored to any element. Call `toggle(event)` (or pass an element) from a button's click handler. Closes on outside press, Escape, resize and when the anchor scrolls away. `<button (click)="pop.toggle($event)">Open</button> <tng-popover #pop>content</tng-popover>`

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `placement` | `TngPopoverPlacement` | `'bottom-start'` | Where the popover opens relative to its anchor (default bottom-start). |
| `width` | `string` |  | Width of the popover as a CSS length; sized to its content when unset. |
| `ariaLabel` | `string` |  | Accessible name of the popover. |
| `dismissable` | `boolean` | `true` | Close when a press lands outside. Default true. |
| `offset` | `number` | `8` | Gap between anchor and panel in px. |
| `panelClass` | `string` | `''` | Extra classes on the overlay pane (`.tng-overlay-pane`, the element that holds the `.tng-popover` panel inside `document.body`). The classes of `<tng-popover class="x">` are copied to the same element, so write `.x .tng-popover` to style the panel. |
| `menu` | `boolean` | `false` | A menu: the panel gets `role="menu"`, arrow keys, Home and End move between its items, and Tab closes it. |
| `tabWalk` | `boolean` | `false` | With `menu`: Tab and Shift+Tab move through the panel's items one by one instead of closing it (a panel with several links, such as an account card). Tab past the last item closes it. |
| `closeOnItemClick` | `boolean` | `false` | Close when an item inside is activated: a link, a button or an element with `role="menuitem"` (not `aria-haspopup`/`aria-expanded` controls). |
| `autoFocus` | `boolean` | `true` | Move focus into the panel on open (default true). Turn off for a hover card or a panel opened from a field being typed in. |
| `keepMounted` | `boolean` | `false` | Keep the content in the page (hidden) while the panel is closed, so crawlers and server-rendered HTML contain its links. It is moved into the floating panel on open and back on close. |
| `closeOnScroll` | `boolean` | `false` | Close when the page or any ancestor of the anchor scrolls (not when the panel itself scrolls). |
| `sheet` | `'never' \| 'phone' \| 'inset'` | `'never'` | Below 640px: `phone` shows the panel as a bottom sheet across the full width; `inset` shows it as a full-width card with 10px side margins under its anchor (an account menu under a header bar); `never` keeps the floating panel. |
| `appearance` | `'framed' \| 'bare'` | `'framed'` | `bare` removes the frame (padding, border, background, shadow, clipping, max height) so the content draws its own card. |
| `trigger` | `'click' \| 'hover' \| 'focus' \| 'tap' \| 'manual'` | `'manual'` | Opens the popover without wiring events by hand. `click` toggles on a click of the anchor, `hover` opens on pointer enter (after `openDelay`) and closes on leave (after `closeDelay`), `focus` opens on focus and closes on blur, `tap` opens on hover with a mouse and on a tap/click on touch screens, `manual` (default) leaves it to `toggle()`/`show()`. |
| `triggerElement` | `HTMLElement \| string` |  | The element `trigger` listens on: an element or a CSS selector. Defaults to the element just before the popover in the template. |
| `group` | `string` |  | Only one popover with the same group name is open at a time. |
| `openDelay` | `number` | `0` | Delay in ms before `hoverEnter()` opens. |
| `closeDelay` | `number` | `150` | Delay in ms before `hoverLeave()` closes; moving onto the panel cancels it. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(shown)` | `void` | Emits when the popover opens. |
| `(hidden)` | `void` | Emits when the popover closes. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `wireTrigger` | `(): void` | Attaches the `trigger` listeners; call again after changing `trigger` or `triggerElement` at run time. |
| `toggle` | `(target?: Event \| HTMLElement): void` | Opens the panel at the anchor, or closes it when it is open for the same anchor. |
| `show` | `(target?: Event \| HTMLElement): void` |  |
| `hide` | `(): void` |  |
| `reposition` | `(): void` | Re-measures after the content changes size. |
| `hoverEnter` | `(target?: Event \| HTMLElement): void` | Opens after `openDelay` (use from `mouseenter` or `focusin` of the anchor). Does not move focus unless `autoFocus` is on. |
| `hoverLeave` | `(): void` | Closes after `closeDelay` (use from `mouseleave` or `focusout` of the anchor); the panel cancels it while the pointer is on it. |

## Accessibility and keyboard

- TngTooltip: `<button tngTooltip="Save">` shows a short hint on hover and on keyboard focus, and links it with aria-describedby.
- TngTooltip: Escape or a press hides it.
- TngPopover: Closes on outside press, Escape, resize and when the anchor scrolls away.

## Gotchas

- `tngTooltip` is a directive and its text is the attribute itself: `<button tngTooltip="Save" tooltipPosition="bottom">`. The other inputs are `tooltipShowDelay`, `tooltipHideDelay` (milliseconds) and `tooltipDisabled`.
- `TngTooltip` is a directive: put `[tngTooltip]` on an element, it is not a tag of its own.

## Related

- [Overlay and feedback options](https://tesserang.dev/components/overlay-options.md): Tour steps and waiting, bare and inset popovers, dialog frame, badge confirm, cookie notice, banners, messages, spinning icons and tags, multiline tooltips, busy overlay, autosave and clear button.
- [Dialog and drawer](https://tesserang.dev/components/dialog.md): Modal windows, confirmation prompts and side panels.
- [Window](https://tesserang.dev/components/window.md): A draggable, resizable window with minimise and maximise.

---

Source of truth: https://tesserang.dev/tooltip (this file is generated by `tools/gen-llm.mjs`).
