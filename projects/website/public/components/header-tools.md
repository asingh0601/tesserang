# Header tools

> Language switcher, colour mode, theme colour, text size and notification bell.

- Docs page: https://tesserang.dev/header-tools
- Category: Layout
- Selectors: `tng-language-switcher`, `tng-color-mode-switch`, `tng-theme-changer`, `tng-text-zoom`, `tng-notification-bell`
- Classes: `TngLanguageSwitcher`, `TngColorModeSwitch`, `TngThemeChanger`, `TngTextZoom`, `TngNotificationBell`
- Import from: `tesserang`

## Overview

Five small controls that belong in an app header but work anywhere: language, colour mode, brand colour, text size and a notification bell. Each one remembers the visitor's choice in local storage and applies it to the whole page, so the demos below change this site as you use them.

## When to use

Use header tools when you need this: language switcher, colour mode, theme colour, text size and notification bell.

## When not to use

If this is not quite what you need, look at: [Translation](https://tesserang.dev/components/i18n.md) (built-in language layer: pass your JSON, switch language, no extra packages); [Color picker](https://tesserang.dev/components/color-picker.md) (inline or popup picker with hue and saturation area, hex and RGB); [Notification list](https://tesserang.dev/components/notification-list.md) (a notification centre list with read, unread and grouping); [Print report](https://tesserang.dev/components/print-report.md) (a paged layout with headers, footers and page breaks for printing).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngLanguageSwitcher, TngColorModeSwitch, TngThemeChanger, TngTextZoom, TngNotificationBell } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-language-switcher [languages]="languages" [(value)]="language" (changed)="load($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngLanguageSwitcher } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngLanguageSwitcher],
  template: `
    <tng-language-switcher [languages]="languages" [(value)]="language" (changed)="load($event)" />
  `,
})
export class Example {
  protected readonly language = signal<any>(null); // set the initial value
  protected readonly languages = []; // your data
  protected load(): void {
    // your code
  }
}
```

## More examples

### Segmented and button variants

```html
<tng-color-mode-switch />
<tng-color-mode-switch variant="button" />
```

### Theme changer

```html
<tng-theme-changer />
```

### Your own colours

```html
<tng-theme-changer [themes]="[
  { name: 'Ocean', color: '#0369a1' },
  { name: 'Forest', color: '#166534' },
]" />
```

### Text zoom

```html
<tng-text-zoom />
<tng-text-zoom [min]="80" [max]="150" [step]="10" />
```

### Notification bell

```html
<tng-notification-bell
  [items]="notes()"
  (itemClicked)="read($event)"
  (markAllRead)="readAll()"
/>
```

```ts
import { Component, signal } from '@angular/core';
import { TngNotification, TngNotificationBell } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngNotificationBell],
  template: `<tng-notification-bell [items]="notes()" (itemClicked)="read($event)" (markAllRead)="readAll()" />`,
})
export class Example {
  protected readonly notes = signal<TngNotification[]>([
    { id: 1, title: 'Invoice paid', text: 'Acme paid invoice 1048.', time: 'Just now' },
  ]);

  protected read(n: TngNotification): void {
    this.notes.update((l) => l.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
  }

  protected readAll(): void {
    this.notes.update((l) => l.map((x) => ({ ...x, read: true })));
  }
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngLanguageSwitcher (`tng-language-switcher`)

Import: `import { TngLanguageSwitcher } from 'tesserang';`

Picks a language. With `provideTngI18n()` it needs no inputs: it lists the configured languages and switches `TngI18n`, which also loads that language's JSON. Without it, it only holds the choice and tells you (`changed`), so you can wire it to ngx-translate, Angular i18n or anything else. The choice is stored and restored. `<tng-language-switcher />` or `<tng-language-switcher [languages]="langs" [(value)]="lang" (changed)="load($event)" />`

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `languages` | `TngLanguage[]` |  | Languages the user can choose from. Optional when `provideTngI18n()` is used. |
| `label` | `string` | `'Language'` | Accessible name of the switcher. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `string` |  | The selected language key. Two way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `string` | Emits the language code when the user picks a language. |

### TngColorModeSwitch (`tng-color-mode-switch`)

Import: `import { TngColorModeSwitch } from 'tesserang';`

Light, dark or system. `variant="segmented"` shows all three; `variant="button"` is one button that cycles through them.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'segmented' \| 'button'` | `'segmented'` | Look of the switch: segmented buttons (default) or a single cycling button. |
| `label` | `string` | `'Appearance'` | Accessible name of the switch. |
| `lightLabel` | `string` | `'Light'` | Label of the light mode option. |
| `systemLabel` | `string` | `'System'` | Label of the follow-the-system option. |
| `darkLabel` | `string` | `'Dark'` | Label of the dark mode option. |

### TngThemeChanger (`tng-theme-changer`)

Import: `import { TngThemeChanger } from 'tesserang';`

A palette button that re-brands the whole app and remembers the choice.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `themes` | `TngThemeChoice[]` | `TNG_DEFAULT_THEMES` | Theme colors the user can choose from. |
| `label` | `string` | `'Theme colour'` | Accessible name of the theme control. |

### TngTextZoom (`tng-text-zoom`)

Import: `import { TngTextZoom } from 'tesserang';`

Smaller, reset, larger: scales the whole page by changing the root font size.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `min` | `number` | `90` | Smallest text size in percent (default 90). |
| `max` | `number` | `130` | Largest text size in percent (default 130). |
| `step` | `number` | `5` | Percentage points added or removed by each button press (default 5). |
| `label` | `string` | `'Text size'` | Accessible name of the control. |
| `smallerLabel` | `string` | `'Smaller text'` | Accessible label of the smaller text button. |
| `largerLabel` | `string` | `'Larger text'` | Accessible label of the larger text button. |
| `resetLabel` | `string` | `'Reset text size'` | Accessible label of the reset button. |

### TngNotificationBell (`tng-notification-bell`)

Import: `import { TngNotificationBell } from 'tesserang';`

A bell with an unread badge and a dropdown list. It holds no data of its own: pass `items` and react to `itemClicked` and `markAllRead`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `TngNotification[]` | `[]` | Notifications to list in the popup. |
| `count` | `number` |  | Overrides the unread count, for example when only the newest items are loaded. |
| `label` | `string` | `'Notifications'` | Accessible name of the bell button. |
| `markAllLabel` | `string` | `'Mark all as read'` | Label of the button that marks all notifications as read. |
| `emptyLabel` | `string` | `'You have no notifications'` | Text shown when there are no notifications. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(itemClicked)` | `TngNotification` | Emits the notification when the user clicks it. |
| `(markAllRead)` | `void` | Emits when the user clicks the mark all as read button. |
| `(opened)` | `void` | Emits when the notification popup opens. |

## Related

- [Translation](https://tesserang.dev/components/i18n.md): Built-in language layer: pass your JSON, switch language, no extra packages.
- [Color picker](https://tesserang.dev/components/color-picker.md): Inline or popup picker with hue and saturation area, hex and RGB.
- [Notification list](https://tesserang.dev/components/notification-list.md): A notification centre list with read, unread and grouping.
- [Print report](https://tesserang.dev/components/print-report.md): A paged layout with headers, footers and page breaks for printing.

---

Source of truth: https://tesserang.dev/header-tools (this file is generated by `tools/gen-llm.mjs`).
