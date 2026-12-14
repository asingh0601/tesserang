# Product tour

> Highlight parts of the page step by step to guide new users.

- Docs page: https://tesserang.dev/tour
- Category: Overlay
- Selectors: `tng-tour`
- Classes: `TngTour`
- Import from: `tesserang`

## When to use

Use product tour when you need this: highlight parts of the page step by step to guide new users.

## When not to use

If this is not quite what you need, look at: [Command palette](https://tesserang.dev/components/command-palette.md) (a Ctrl+K style searchable list of commands); [Overlay and feedback options](https://tesserang.dev/components/overlay-options.md) (tour steps and waiting, bare and inset popovers, dialog frame, badge confirm, cookie notice, banners, messages, spinning icons and tags, multiline tooltips, busy overlay, autosave and clear button); [What's new](https://tesserang.dev/components/whats-new.md) (a changelog popup that shows only unseen entries).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngTour } from 'tesserang';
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

### tour.basic.title

```html
<button tng-button (click)="restart()">Start the tour</button>

<tng-tour [steps]="steps" [(open)]="open" [(step)]="step"
  (finished)="onFinished()" (skipped)="onSkipped($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngButton, TngTour, TngTourStep } from 'tesserang';

@Component({
  selector: 'app-demo',
  imports: [TngButton, TngTour],
  templateUrl: './demo.html',
})
export class Demo {
  open = signal(false);
  step = signal(0);

  steps: TngTourStep[] = [
    { title: 'Welcome', content: 'A short tour of the main controls.' }, // no target: centred
    { target: '#new', title: 'Create a project', content: 'Start here.', placement: 'bottom' },
    { target: '#search', title: 'Find anything', content: 'Search from one place.' },
    { target: '#profile', title: 'Your profile', content: 'Change your settings.', placement: 'left', nextLabel: 'Got it' },
  ];

  restart() {
    this.step.set(0);
    this.open.set(true);
  }
  onFinished() { /* e.g. remember that the tour was seen */ }
  onSkipped(stepIndex: number) { /* stepIndex is where the user stopped */ }
}
```

### tour.options.title

```html
<tng-tour [steps]="steps" [(open)]="open"
  missingTarget="skip" closeOnMaskClick [spotlightPadding]="10"
  backLabel="Previous" stepLabel="{n} / {total}" />
```

```ts
steps: TngTourStep[] = [
  { target: '#does-not-exist', title: 'Never shown', content: 'Skipped: the target is missing.' },
  { target: '#save', title: 'Look but do not touch', content: 'Clicks are blocked.', disableInteraction: true },
  { title: 'All done', content: 'Click the dimmed page to close the tour.' },
];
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

## Accessibility and keyboard

- TngTour: Escape or Skip closes, arrow keys move between steps, focus moves to the card and returns to the opener afterwards.

## Related

- [Command palette](https://tesserang.dev/components/command-palette.md): A Ctrl+K style searchable list of commands.
- [Overlay and feedback options](https://tesserang.dev/components/overlay-options.md): Tour steps and waiting, bare and inset popovers, dialog frame, badge confirm, cookie notice, banners, messages, spinning icons and tags, multiline tooltips, busy overlay, autosave and clear button.
- [What's new](https://tesserang.dev/components/whats-new.md): A changelog popup that shows only unseen entries.

---

Source of truth: https://tesserang.dev/tour (this file is generated by `tools/gen-llm.mjs`).
