# Overlay and feedback options

> Tour steps and waiting, bare and inset popovers, dialog frame, badge confirm, cookie notice, banners, messages, spinning icons and tags, multiline tooltips, busy overlay, autosave and clear button.

- Docs page: https://tesserang.dev/overlay-options
- Category: Overlay
- Selectors: `tng-tour`, `tng-popover`, `tng-dialog`, `inject(TngConfirm)`, `tng-cookie-consent`, `tng-status-banner`, `tng-message`, `tng-icon`, `tng-tag`, `[tngTooltip]`, `inject(TngBusy)`, `tng-busy-host`, `tng-autosave-indicator`, `tng-clearable`
- Classes: `TngTour`, `TngPopover`, `TngDialog`, `TngConfirm`, `TngCookieConsent`, `TngStatusBanner`, `TngMessage`, `TngIcon`, `TngTag`, `TngTooltip`, `TngBusy`, `TngBusyHost`, `TngAutosaveIndicator`, `TngClearable`
- Import from: `tesserang`, `tesserang/forms`

## When to use

Use overlay and feedback options when you need this: tour steps and waiting, bare and inset popovers, dialog frame, badge confirm, cookie notice, banners, messages, spinning icons and tags, multiline tooltips, busy overlay, autosave and clear button.

## When not to use

If this is not quite what you need, look at: [Cookie consent](https://tesserang.dev/components/cookie-consent.md) (a consent banner with categories and a saved choice); [Dialog and drawer](https://tesserang.dev/components/dialog.md) (modal windows, confirmation prompts and side panels); [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md) (inline notices, anchored confirmations and a blocking cover with a spinner); [Tooltip and popover](https://tesserang.dev/components/tooltip.md) (hints on hover and focus, and anchored floating panels).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngTour, TngPopover, TngDialog, TngConfirm, TngCookieConsent, TngStatusBanner, TngMessage, TngIcon, TngTag, TngTooltip, TngBusy, TngBusyHost, TngClearable } from 'tesserang';
import { TngAutosaveIndicator } from 'tesserang/forms';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-tour [steps]="steps" [(open)]="open" [(step)]="step"
  (finished)="onFinished()" (skipped)="onSkipped($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngTour } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngTour],
  template: `
    <tng-tour [steps]="steps" [(open)]="open" [(step)]="step"
    (finished)="onFinished()" (skipped)="onSkipped($event)" />
  `,
})
export class Example {
  protected readonly open = signal<any>(null); // set the initial value
  protected readonly step = signal<any>(null); // set the initial value
  protected readonly steps = []; // your data
  protected onFinished(): void {
    // your code
  }
  protected onSkipped(): void {
    // your code
  }
}
```

## More examples

### overlay-options.tour.demo

```html
<tng-tour
  [steps]="steps"
  [(open)]="open"
  progress="dots"
  [sheetBelow]="640"
  storageKey="app-tour-v1"
  (finished)="seen.set(true)" />
```

```ts
import { TngTour, TngTourStep } from 'tesserang';

steps: TngTourStep[] = [
  { title: 'Welcome', content: 'A short tour.', icon: 'sparkles' },            // no target: a centred card with an icon badge
  { target: '#new', title: 'Create a project', content: 'Start here.' },
  { target: '#admin', title: 'Admin tools', content: 'Administrators only.', when: () => this.user.isAdmin() },
  { title: 'That is all', content: 'Open the tour again from help.', icon: 'check-circle' },
];

// start by itself once per device
ngAfterViewInit() {
  if (!TngTour.hasSeen('app-tour-v1')) this.open.set(true);
}
// TngTour.reset('app-tour-v1') forgets it
```

### overlay-options.tour.waitDemo

```html
<tng-tour
  [steps]="steps"
  [(open)]="open"
  [waitForTarget]="2000"
  missingTarget="center"
  (targetsMissing)="log($event)" />
```

### overlay-options.popover.hoverDemo

```html
<button tng-button>Hover or focus me</button>
<tng-popover trigger="tap" width="14rem">Opens on hover and on a tap.</tng-popover>
<!-- trigger: click | hover | focus | tap | manual. The anchor is the element just before the popover. -->
```

### overlay-options.popover.bareDemo

```html
<button tng-button (click)="card.toggle($event)">Show the card</button>
<tng-popover #card appearance="bare">
  <div class="my-card">...</div>   <!-- no padding, border, background or shadow from the popover -->
</tng-popover>
```

### overlay-options.popover.walkDemo

```html
<button tng-button aria-haspopup="menu" (click)="acc.toggle($event)">Account</button>
<tng-popover #acc [menu]="true" [tabWalk]="true" [closeOnItemClick]="true" sheet="inset" ariaLabel="Account links">
  <button type="button" role="menuitem">Your profile</button>
  <button type="button" role="menuitem">Billing</button>
  <button type="button" role="menuitem">Sign out</button>
</tng-popover>
```

### overlay-options.dialog.demo

```html
<tng-dialog
  [(visible)]="open"
  header="Delete the project"
  headerIcon="alert-triangle"
  headerTone="warning"
  density="compact"
  radius="lg"
  maxHeight="min(88vh, 900px)"
  footerStack="phone">
  <p>This removes the project and its files.</p>
  <div tngFooter>
    <button tng-button variant="outline" (click)="open.set(false)">Cancel</button>
    <button tng-button variant="danger" (click)="remove()">Delete</button>
  </div>
</tng-dialog>
```

### overlay-options.confirm.demo

```html
<tng-confirm-dialog />   <!-- once, in the app -->

const ok = await this.confirm.ask({
  header: 'Delete your account?',
  message: 'All your data is removed. This cannot be undone.',
  severity: 'danger',
  appearance: 'badge',          // tinted icon badge and an accent band
  acceptLabel: 'Delete account',
  rejectLabel: 'Keep account',
});
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngTour (`tng-tour`)

Import: `import { TngTour } from 'tesserang';`

A product tour. Bind `[(open)]` and optionally `[(step)]`; pass `steps`. The page is dimmed with a spotlight around the target of the current step and a card with an arrow explains it. Escape or Skip closes, arrow keys move between steps, focus moves to the card and returns to the opener afterwards.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `steps` | `TngTourStep[]` | `[]` | The steps of the tour, in order. |
| `nextLabel` | `string` | `'Next'` | Text of the forward button. |
| `backLabel` | `string` | `'Back'` | Text of the back button. |
| `skipLabel` | `string` | `'Skip'` | Text of the button that closes the tour early. |
| `doneLabel` | `string` | `'Done'` | Text of the forward button on the last step. |
| `stepLabel` | `string` | `'Step {n} of {total}'` | Progress text; `{n}` is the current step and `{total}` the number of steps. |
| `spotlightPadding` | `number` | `6` | Space in pixels between the target and the edge of the spotlight. |
| `closeOnMaskClick` | `boolean` | `false` | Closes the tour when the dimmed page is clicked. |
| `scrollIntoView` | `boolean` | `true` | Scrolls the target into view when a step is shown. |
| `missingTarget` | `TngTourMissingTarget` | `'center'` | What to do when a step's target is not found: show the card in the centre or go on to the next step. |
| `waitForTarget` | `number` | `0` | Milliseconds to wait for targets that are not on the page yet when the tour opens (a menu still rendering, a route that just loaded). The tour checks every 100 ms and starts as soon as every target is visible, or when the time is up, and then applies `missingTarget` to what is still missing. 0 (default) does not wait. |
| `progress` | `TngTourProgress` | `'both'` | Which progress indicators the card shows: `both` (default), `dots`, `text` or `none`. |
| `sheetBelow` | `number` | `640` | Viewport width in pixels below which the card becomes a sheet pinned to the top or bottom edge (the side away from the target). 0 turns it off. |
| `storageKey` | `string` | `''` | localStorage key to remember that the tour was finished or skipped. Read it with `TngTour.hasSeen(key)` to decide whether to start the tour automatically; `TngTour.reset(key)` forgets it. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(open)]` | `boolean` | `false` | Whether the tour is showing. Two-way bindable. |
| `[(step)]` | `number` | `0` | Index of the current step, starting at 0 and reset to 0 when the tour closes. Two-way bindable; `(stepChange)` emits the new index whenever it moves. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(targetsMissing)` | `TngTourStep[]` | Emits the steps whose target was missing when the tour started (after any `waitForTarget`), so the app can log or explain them. |
| `(finished)` | `void` | Emits when the last step's forward button is pressed. |
| `(skipped)` | `number` | Emits the index of the step that was showing when the tour was skipped, closed with Escape or by a mask click. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `next` | `(): void` | Moves to the next step, or finishes the tour on the last one. |
| `back` | `(): void` | Moves to the previous step. |
| `skip` | `(): void` | Closes the tour and emits `skipped`. |
| `finish` | `(): void` | Closes the tour and emits `finished`. |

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

### TngDialog (`tng-dialog`)

Import: `import { TngDialog } from 'tesserang';`

A dialog window. Bind `[(visible)]`; project the body, and optionally `<div tngHeader>` and `<div tngFooter>`. The panel is moved to `document.body` while open; the classes of `<tng-dialog class="x">` are copied to its mask (and kept in sync). Traps focus, closes on Escape, locks page scroll and restores focus to the opener on close.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `header` | `string` | `''` | Title text shown in the header. |
| `modal` | `boolean` | `true` | Shows a backdrop and blocks interaction with the page behind. |
| `closable` | `boolean` | `true` | Shows a close button and lets the user dismiss it. When false, Escape and a click on the mask do not close it either: close it from your own code. |
| `closeOnEscape` | `boolean` | `true` | Closes when the user presses Escape. |
| `dismissableMask` | `boolean` | `false` | Close when the backdrop is pressed. |
| `draggable` | `boolean` | `false` | Lets the user drag the dialog by its header. |
| `position` | `TngDialogPosition` | `'center'` | Where the dialog sits on screen: center (default), top or bottom. |
| `width` | `string` | `'30rem'` | CSS width, for example `32rem`. |
| `maxWidth` | `string` | `'calc(100vw - 2rem)'` | Largest CSS width of the dialog. |
| `closeLabel` | `string` | `'Close'` | Accessible label of the close button. |
| `showHeader` | `boolean` | `true` | Shows the header bar with title and close button. When false the title is only the accessible name. |
| `contentStyle` | `Record<string, string> \| string` | `null` | Inline style of the scrolling body, for example `{ 'max-height': '60vh' }`. |
| `panelClass` | `string` | `''` | Extra CSS class names added to the dialog panel. |
| `maskClass` | `string` | `''` | Extra classes on the full-screen mask that holds the panel (the host's own classes are copied there too, so `.my-dialog .tng-dialog__body` works). |
| `resizable` | `boolean` | `false` | Adds a drag handle in the bottom-right corner (also operable with the arrow keys) to resize the dialog. |
| `resizeLabel` | `string` | `'Resize dialog'` | Accessible label of the resize handle. |
| `breakpoints` | `Record<string, string>` | `null` | Width changes below a viewport width, for example `{ '960px': '75vw', '640px': '100vw' }`. The smallest key that is at least the viewport width wins; `100vw` (or `100%`) turns the dialog full-screen. |
| `density` | `'comfortable' \| 'compact' \| 'flush'` | `'comfortable'` | Spacing: `comfortable` (default), `compact` (tighter header, body and footer) or `flush` (no body padding and an edge-to-edge footer, for content that draws its own layout). |
| `radius` | `'md' \| 'lg' \| 'xl'` | `'md'` | Corner radius of the panel: `md` (default), `lg` or `xl`. |
| `headerIcon` | `string` | `''` | Icon name (see `tng-icon`) drawn in a tinted rounded badge before the title. |
| `headerTone` | `'primary' \| 'danger' \| 'warning' \| 'success' \| 'info' \| 'neutral'` | `'primary'` | Colour of the header icon badge. |
| `maxHeight` | `string` | `''` | Largest CSS height of the panel, for example `min(88vh, 900px)`; the body scrolls. Unset keeps the default `100dvh - 2rem`. |
| `footerStack` | `'never' \| 'phone'` | `'never'` | `phone` stacks the footer buttons full width below 480px with the last (primary) button on top. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(visible)]` | `boolean` | `false` | Whether the dialog is open. Two-way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(opened)` | `void` | Emits after it has opened. |
| `(closed)` | `void` | Emits after it has closed. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `close` | `(): void` |  |

### TngConfirm

Import: `import { TngConfirm } from 'tesserang';`

Opens confirmation dialogs. Place one `<tng-confirm-dialog />` in the app, then call `confirm()`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultHeader` | `string` | `'Confirm'` | Default texts, override for other languages. |
| `acceptLabel` | `string` | `'Yes'` | Text of the accept button. |
| `rejectLabel` | `string` | `'No'` | Text of the reject button. |
| `closeLabel` | `string` | `'Close'` | Accessible text of the close button. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `confirm` | `(options: TngConfirmOptions): void` |  |
| `ask` | `(options: Omit<TngConfirmOptions, 'accept' \| 'reject'>): Promise<boolean>` | Same as `confirm`, resolved with the outcome. |
| `resolve` | `(outcome: TngConfirmOutcome): void` | Called by the host once the dialog has been answered. |
| `close` | `(): void` |  |

### TngCookieConsent (`tng-cookie-consent`)

Import: `import { TngCookieConsent } from 'tesserang';`

A cookie consent banner with a preferences dialog. It appears until the visitor chooses and then remembers the choice in localStorage (and optionally a cookie); change `version` to ask again. Designed without dark patterns: "Reject non-essential" and "Accept all" are the same size, weight and colour, the banner never blocks the page, nothing is pre-selected except what you mark `defaultOn`, and closing the preferences dialog without saving counts as no choice. The banner is non-modal and does not take focus; the preferences dialog is modal, traps focus, closes on Escape and returns focus to the button that opened it. Read the result through the `TngConsent` service.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `categories` | `TngConsentCategory[]` | `TNG_DEFAULT_CONSENT_CATEGORIES` | Categories shown in the preferences dialog. Mark strictly necessary ones `required`. Defaults to necessary, preferences, analytics and marketing. |
| `storageKey` | `string` | `'tng-consent'` | localStorage key the choice is saved under. |
| `storage` | `TngConsentStorage` | `null` | Your own place to keep the choice (see {@link tngPlainConsentStorage}); replaces localStorage and the cookie. |
| `cookieName` | `string` | `''` | Also write the choice to a cookie with this name (for servers that read it). Empty (default) writes none. |
| `cookieDays` | `number` | `180` | Lifetime of the optional cookie in days. |
| `version` | `string \| number` | `1` | Consent version; raising it discards an older saved choice and asks again. |
| `position` | `TngConsentPosition` | `'bar'` | Where the banner sits: bar (full width at the bottom), card (bottom-left) or center. |
| `inline` | `boolean` | `false` | Render in the page flow instead of fixed to the viewport, for demos and previews. |
| `title` | `string` | `'We value your privacy'` | Banner heading. |
| `description` | `unknown` | `DEFAULT_DESCRIPTION` | Banner text. |
| `policyUrl` | `string` | `''` | Address of the privacy or cookie policy; the link is hidden when empty. Only http, https, mailto, tel and relative addresses are used. |
| `policyLabel` | `string` | `'Read our cookie policy'` | Text of the policy link. |
| `rejectLabel` | `string` | `'Reject non-essential'` | Label of the button that refuses everything except required categories. |
| `acceptLabel` | `string` | `'Accept all'` | Label of the button that allows every category. |
| `customiseLabel` | `string` | `'Customise'` | Label of the button that opens the preferences dialog. |
| `saveLabel` | `string` | `'Save choices'` | Label of the button that saves the switches in the preferences dialog. |
| `preferencesTitle` | `string` | `'Cookie preferences'` | Title of the preferences dialog. |
| `preferencesDescription` | `unknown` | `DEFAULT_PREFS_DESCRIPTION` | Intro text of the preferences dialog. |
| `requiredLabel` | `string` | `'Always active'` | Text beside the switch of a required category. |
| `closeLabel` | `string` | `'Close'` | Accessible label of the dialog close button. |
| `savedMessage` | `unknown` | `DEFAULT_SAVED_MESSAGE` | Screen reader message announced after a choice is saved. |
| `renderOnServer` | `boolean` | `false` | Draws the bar on the server (and in the first browser render, so hydration matches) before the visitor's choice is known, so a bar that is part of the first paint does not shift the layout later. The browser then closes it when a valid choice exists. Hide it before first paint with an inline script that sets the attribute named by `answeredAttribute` on `<html>` when the choice is already stored. |
| `answeredAttribute` | `string` | `'data-tng-consent-answered'` | Name of the attribute on `<html>` that hides a server-drawn bar while it is present (default `data-tng-consent-answered`). The component sets it once a choice exists and removes it on reset. For another name add `:root[name] .tng-consent--ssr { display: none }` to your styles. |
| `showDeclinedNotice` | `boolean` | `false` | After a refusal, keeps a small notice with an Accept button on screen (so the visitor can change their mind in one click). |
| `declinedText` | `unknown` | `DEFAULT_DECLINED` | Text of the notice shown after a refusal. |
| `declinedActionLabel` | `string` | `'Accept'` | Label of the button in the notice shown after a refusal. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(open)]` | `boolean` | `false` | Whether the banner is showing. It opens by itself when there is no valid saved choice and closes after a choice. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(consentChange)` | `TngConsentRecord` | Emits the saved choice after the visitor accepts, rejects or saves. |
| `(accepted)` | `TngConsentRecord` | Emits the saved choice when the visitor allows at least one optional category (accept all, or saved switches). |
| `(declined)` | `TngConsentRecord` | Emits the saved choice when the visitor allows no optional category (reject, or all switches off). Use it to clear storage you own. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `openPreferences` | `(): void` | Opens the preferences dialog (the Customise button does the same). |
| `acceptAll` | `(): void` | Allows every category and saves. |
| `rejectNonEssential` | `(): void` | Allows only the required categories and saves. |
| `saveChoices` | `(): void` | Saves the switches as set in the preferences dialog. |

### TngStatusBanner (`tng-status-banner`)

Import: `import { TngStatusBanner } from 'tesserang';`

A site-wide banner for status messages such as an outage or planned maintenance. Project the message as content, and an optional action (a link or button) with the `tngAction` attribute. Danger and warning use `role="alert"`, the others `role="status"`. `dismissible` plus a stable `id` and `version` remembers the dismissal in localStorage; a new `version` shows the banner again. `until` adds a live countdown whose text comes from `countdownText`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `severity` | `TngStatusSeverity` | `'info'` | Colour, icon and role: info, success, warning, danger or maintenance. |
| `icon` | `string` | `''` | Name of a `tng-icon` to show instead of the built-in icon of the severity (for example `lucide:flask-conical`). |
| `title` | `string` | `''` | Bold lead-in text before the message. |
| `dismissible` | `boolean` | `false` | Shows a close button. The dismissal is remembered in localStorage unless `remember` is false. |
| `remember` | `boolean` | `true` | Whether a dismissal is stored. False hides the banner for this visit only and writes nothing to storage. |
| `snoozeDays` | `number` | `0` | Days a dismissal lasts; the banner comes back afterwards. 0 (default) means until `version` changes. |
| `storageKey` | `string` | `'tng-status-banner'` | localStorage key that holds the dismissed banners. |
| `id` | `string` | `'default'` | Identifies this banner in storage; use a different id for each announcement. |
| `version` | `string \| number` | `1` | Raise it to show a dismissed banner again, for example when the message changes. |
| `sticky` | `boolean` | `false` | Stay at the top of the viewport while the page scrolls. |
| `inline` | `boolean` | `false` | Draw as a bordered card in the page flow (for demos and previews); overrides `sticky`. |
| `until` | `Date \| string \| number` | `null` | Date to count down to: a Date, a timestamp in ms or an ISO string. |
| `countdownText` | `string` | `'Starts in {time}'` | Text of the countdown; `{time}` is replaced by the remaining time, for example `Starts in {time}`. |
| `endedText` | `string` | `''` | Text shown once the countdown has reached zero; nothing when empty. |
| `locale` | `string` | `''` | Language for the numbers and units of the countdown. The browser language when empty. |
| `dismissLabel` | `string` | `'Dismiss'` | Accessible label of the close button. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(dismissed)` | `void` | Emits when the visitor dismisses the banner. |
| `(countdownEnded)` | `void` | Emits once when the countdown given by `until` reaches zero. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `dismiss` | `(): void` | Hides the banner and, when `dismissible`, remembers it for this id and version. |

### TngMessage (`tng-message`)

Import: `import { TngMessage } from 'tesserang';`

An inline notice in a severity colour. Close it with the button, or let `life` (ms) dismiss it. Errors and warnings are announced as alerts, the rest as status updates. Add a bold `title`, a custom `icon`, and buttons with the attribute `actions` (a row under the text); a list or any markup can be projected as the content. <tng-message severity="warn" [closable]="true">Your trial ends soon.</tng-message>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `severity` | `TngMessageSeverity` | `'info'` | Tone of the message: info (default), success, warn or error. |
| `layout` | `'card' \| 'strip'` | `'card'` | Shape of the message: `card` (default) is a bordered box with a coloured left edge; `strip` is a full-width, one-line banner for the top of a page or card (no side borders or radius, the text on one line with an ellipsis, the `actions` on the same line, the close button at the end). |
| `text` | `string` | `''` | Plain text; content can be projected instead or as well. |
| `title` | `string` | `''` | A bold line above the text. |
| `icon` | `string` |  | A `tng-icon` name instead of the severity icon. Hide the icon with `[showIcon]="false"`. |
| `iconSpin` | `boolean` | `false` | Spins the icon, for a busy notice ("Saving..."). Pair it with a `loader` style icon. |
| `role` | `'auto' \| 'alert' \| 'status' \| 'none'` | `'auto'` | The ARIA role: `auto` (default) announces warnings and errors as `alert` and the rest as `status`; `alert` and `status` force one; `none` sets no role, for a static note that is already on the page and should not be read out when it loads. |
| `closable` | `boolean` | `false` | Shows a close button when true. |
| `showIcon` | `boolean` | `true` | Shows the severity icon when true (default). |
| `life` | `number` | `0` | Milliseconds until it dismisses itself; 0 keeps it. |
| `closeLabel` | `string` | `'Close'` | Accessible label of the close button. |
| `severity` | `TngMessageSeverity` | `'error'` | Tone of the inline message: error (default), info, success or warn. |
| `text` | `string` | `''` | Text of the inline message. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(visible)]` | `boolean` | `true` | Two-way visibility of the message; becomes false when it is closed. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(closed)` | `void` | Emits when the user closes the message. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `close` | `(): void` |  |

### TngIcon (`tng-icon`)

Import: `import { TngIcon } from 'tesserang';`

An icon drawn as SVG in the current text colour. `name` is an icon of the built-in TesseraNG pack (`search`, `home`, `arrow-right`, ...), or `prefix:name` for any registered icon set (`lucide:home`, `tabler:bell`; see `provideTngIcons()`). A name that no set knows is treated as an icon font class (for example `bi bi-gear`), so existing icon fonts keep working.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` |  | Name of the icon: `search` for the built-in pack, `prefix:name` for another registered set, or an icon font class. |
| `size` | `string \| number` |  | Width and height: a CSS length (`1.5rem`) or a number of pixels. Default is 1.15rem. |
| `block` | `boolean` | `false` | Shows the icon as a block centred in its container (large state icons); it stays inline by default. |
| `filled` | `boolean` | `false` | Draws the solid (filled) style of the icon: `<tng-icon name="lock" filled />` shows `lock-fill` when the set has it and the normal icon when it does not. You can also write the name yourself (`lock-fill`, or `tng-plus:lock-fill`). The solid icons are in the `tng-plus` set of `tesserang-icons`. |
| `spin` | `boolean` | `false` | Turns the icon round and round, for a busy state (use it with a `loader`/`refresh` style icon). Slower under reduced motion. |
| `label` | `string` |  | Accessible name. Without it the icon is decorative and hidden from screen readers; with it the icon is an image with this name. |

### TngTag (`tng-tag`)

Import: `import { TngTag } from 'tesserang';`

A small status label, e.g. "Paid" or "Draft".

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `severity` | `TngSeverity` | `'neutral'` | Colour meaning of the tag, for example neutral (default), primary, success, warn or danger. |
| `rounded` | `boolean` | `true` | Whether the tag has fully rounded (pill) corners; true by default. |
| `size` | `TngTagSize` | `'md'` | Size: sm, md (default) or lg. |
| `icon` | `string` |  | A `tng-icon` name drawn before the text. |
| `iconSpin` | `boolean` | `false` | Spins the icon, for an in-progress state such as "Syncing". |
| `minWidth` | `string` |  | A minimum width (CSS length) that keeps the label on one line and centred, so tags of one column line up. |
| `dot` | `boolean` | `false` | Draws a small coloured dot before the text (a status dot). |
| `color` | `string` |  | Any CSS colour: replaces the severity colour (text, tint and dot). Dark mode lightens it like the others. |
| `variant` | `TngTagVariant` | `'soft'` | Look of the tag: `soft` (tinted, default), `outlined` (border, no fill) or `solid` (filled, white text). |
| `interactive` | `boolean` | `false` | Makes the tag a button (focusable, Enter and Space) that emits `activated`, for a tag that filters a list. Defaults to `false`. |
| `pressed` | `boolean` | `null` | The on/off state of an interactive tag, exposed as `aria-pressed`; `null` (default) means it is not a toggle. |
| `uppercase` | `boolean` | `false` | Small upper-case micro text with a little letter spacing. Defaults to `false`. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(activated)` | `void` | Emits when an interactive tag is clicked or activated with Enter or Space. |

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

### TngBusy

Import: `import { TngBusy } from 'tesserang';`

A page-wide loading overlay you drive from code. Call `show()` when a request starts and `hide()` when it ends: a counter keeps the overlay up until every overlapping request has finished, `showDelay` keeps it from flashing for fast requests and `minVisible` keeps it up long enough to be seen. Put `<tng-busy-host />` once in the root component to draw it.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `'Loading'` | Announced to screen readers while the overlay shows and no message is set. |
| `spinner` | `boolean` | `true` | Shows a spinner on the overlay. |
| `showDelay` | `number` | `null` | Overrides `TngBusy.showDelay` (milliseconds) when set. |
| `minVisible` | `number` | `null` | Overrides `TngBusy.minVisible` (milliseconds) when set. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `show` | `(): void` | Starts a busy period. Every `show()` needs one `hide()`. |
| `hide` | `(): void` | Ends one busy period. The overlay goes when the last one ends (after `minVisible` if it was already showing). |
| `reset` | `(): void` | Ends every busy period at once and hides the overlay (for example after a navigation). |
| `run` | `(work: Promise<T> \| (() => Promise<T>)): Promise<T>` | Runs a promise inside a busy period and returns its result. |

### TngBusyHost (`tng-busy-host`)

Import: `import { TngBusyHost } from 'tesserang';`

Draws the `TngBusy` overlay. Place it once, near the root of the app; nothing shows without it.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `'Loading'` | Announced to screen readers while the overlay shows and no message is set. |
| `spinner` | `boolean` | `true` | Shows a spinner on the overlay. |
| `showDelay` | `number` | `null` | Overrides `TngBusy.showDelay` (milliseconds) when set. |
| `minVisible` | `number` | `null` | Overrides `TngBusy.minVisible` (milliseconds) when set. |

### TngAutosaveIndicator (`tng-autosave-indicator`)

Import: `import { TngAutosaveIndicator } from 'tesserang/forms';`

Shows whether a draft is saved: nothing while idle, "Saving..." while a save runs, "Saved at 14:05" afterwards and "Could not save" with a Retry button on failure. The text is a polite live region. A save that finishes quickly never shows "Saving..." at all, and once shown it stays for a minimum time, so the text does not flicker.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `status` | `TngSaveStatus` | `'idle'` | The save state to show: idle, saving, saved or error. |
| `savedAt` | `Date \| number` |  | When the last save finished (a Date or milliseconds); shown as HH:MM after "Saved at". |
| `detail` | `string` |  | A short reason shown after the error text, for example the message of the exception. |
| `locale` | `string` |  | Locale used to format the time, for example `en-GB`. Defaults to the browser's. |
| `idleText` | `string` | `''` | Text shown while idle (empty by default). |
| `keepSaved` | `boolean` | `false` | While idle, keeps showing "Saved at {time}" once `savedAt` is set, instead of the idle text. Default false (idle shows only `idleText`). |
| `savingText` | `string` | `'Saving…'` | Text shown while saving. |
| `savedText` | `string` | `'Saved at'` | Text shown before the time once saved. |
| `errorText` | `string` | `'Could not save'` | Text shown when saving failed. |
| `retryText` | `string` | `'Retry'` | Label of the retry button. |
| `showAfter` | `number` | `300` | Milliseconds a save must last before "Saving..." appears; faster saves skip it. `0` shows it at once. |
| `minVisible` | `number` | `600` | Milliseconds "Saving..." stays visible once it has appeared. `0` lets it go as soon as the save ends. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(retry)` | `void` | Emits when the user presses Retry after a failed save. |

### TngClearable (`tng-clearable`)

Import: `import { TngClearable } from 'tesserang';`

Adds a clear (x) button to the text box inside it. The button shows while the box has text; pressing it empties the box, tells `ngModel`, reactive forms and signal forms, and puts the focus back in the box.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `'Clear'` | Accessible name of the clear button. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(cleared)` | `void` | Emits only when the person presses the clear button (not when the value changes any other way, such as typing or a form reset). |

## Accessibility and keyboard

- TngTour: Escape or Skip closes, arrow keys move between steps, focus moves to the card and returns to the opener afterwards.
- TngPopover: Closes on outside press, Escape, resize and when the anchor scrolls away.
- TngDialog: Traps focus, closes on Escape, locks page scroll and restores focus to the opener on close.
- TngCookieConsent: The banner is non-modal and does not take focus; the preferences dialog is modal, traps focus, closes on Escape and returns focus to the button that opened it.
- TngMessage: Errors and warnings are announced as alerts, the rest as status updates.
- TngTooltip: `<button tngTooltip="Save">` shows a short hint on hover and on keyboard focus, and links it with aria-describedby.
- TngTooltip: Escape or a press hides it.

## Gotchas

- `TngConfirm` is a service provided in root: use `inject(TngConfirm)`, do not add it to `providers`.
- `TngTooltip` is a directive: put `[tngTooltip]` on an element, it is not a tag of its own.
- `TngBusy` is a service provided in root: use `inject(TngBusy)`, do not add it to `providers`.

## Related

- [Cookie consent](https://tesserang.dev/components/cookie-consent.md): A consent banner with categories and a saved choice.
- [Dialog and drawer](https://tesserang.dev/components/dialog.md): Modal windows, confirmation prompts and side panels.
- [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md): Inline notices, anchored confirmations and a blocking cover with a spinner.
- [Tooltip and popover](https://tesserang.dev/components/tooltip.md): Hints on hover and focus, and anchored floating panels.

---

Source of truth: https://tesserang.dev/overlay-options (this file is generated by `tools/gen-llm.mjs`).
