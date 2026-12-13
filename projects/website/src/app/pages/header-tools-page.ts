import { Component, signal } from '@angular/core';
import {
  TngColorModeSwitch,
  TngLanguage,
  TngLanguageSwitcher,
  TngNotification,
  TngNotificationBell,
  TngTextZoom,
  TngThemeChanger,
} from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

/** The header tools of the app shell, each shown on its own so they can be used anywhere. */
@Component({
  imports: [DemoBlock, TngColorModeSwitch, TngLanguageSwitcher, TngNotificationBell, TngTextZoom, TngThemeChanger],
  template: `
    <h1>Header tools</h1>
    <p class="lead">
      Five small controls that belong in an app header but work anywhere: language, colour mode, brand colour, text size and a
      notification bell. Each one remembers the visitor's choice in local storage and applies it to the whole page, so the demos below
      change this site as you use them.
    </p>

    <h2>Language switcher</h2>
    <p>A compact menu of the languages you pass in. The choice is stored and shared through <code>[(value)]</code>.</p>
    <web-demo title="Language switcher" [code]="langCode" [ts]="langTs">
      <tng-language-switcher [languages]="languages" [(value)]="language" />
      <span class="muted">Selected: {{ language() ?? 'none' }}</span>
    </web-demo>

    <h2>Colour mode</h2>
    <p>Light, dark or follow the system. It sets <code>data-tng-mode</code> on the page and stores the choice under <code>tng-mode</code>.</p>
    <web-demo title="Segmented and button variants" [code]="modeCode">
      <tng-color-mode-switch />
      <tng-color-mode-switch variant="button" />
    </web-demo>

    <h2>Theme changer</h2>
    <p>A palette button with a set of sober brand colours. It calls <code>TngTheme.setBrand()</code>, so every shade token is rebuilt.</p>
    <web-demo title="Theme changer" [code]="themeCode">
      <tng-theme-changer />
    </web-demo>
    <web-demo title="Your own colours" [code]="themeCustomCode">
      <tng-theme-changer [themes]="brands" />
    </web-demo>

    <h2>Text size</h2>
    <p>Smaller, reset and larger buttons that scale the root font size between <code>min</code> and <code>max</code> percent.</p>
    <web-demo title="Text zoom" [code]="zoomCode">
      <tng-text-zoom />
      <tng-text-zoom [min]="80" [max]="150" [step]="10" />
    </web-demo>

    <h2>Notification bell</h2>
    <p>A bell with an unread badge and a dropdown list. You own the data; the bell emits what the user clicks.</p>
    <web-demo title="Notification bell" [code]="bellCode" [ts]="bellTs">
      <tng-notification-bell [items]="notes()" (itemClicked)="read($event)" (markAllRead)="readAll()" />
      <span class="muted">Unread: {{ unread() }}</span>
    </web-demo>
  `,
})
export class HeaderToolsPage {
  protected readonly languages: TngLanguage[] = [
    { key: 'en', label: 'English' },
    { key: 'es', label: 'Español' },
    { key: 'hi', label: 'हिन्दी' },
  ];
  protected readonly language = signal<string | undefined>(undefined);

  protected readonly brands = [
    { name: 'Ocean', color: '#0369a1' },
    { name: 'Forest', color: '#166534' },
    { name: 'Claret', color: '#881337' },
  ];

  protected readonly notes = signal<TngNotification[]>([
    { id: 1, title: 'Invoice paid', text: 'Acme paid invoice 1048.', time: 'Just now' },
    { id: 2, title: 'New comment', text: 'Asha replied on the launch plan.', time: '12 min ago' },
    { id: 3, title: 'Backup finished', text: 'Nightly backup completed.', time: 'Yesterday', read: true },
  ]);

  protected unread(): number {
    return this.notes().filter((n) => !n.read).length;
  }

  protected read(n: TngNotification): void {
    this.notes.update((l) => l.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
  }

  protected readAll(): void {
    this.notes.update((l) => l.map((x) => ({ ...x, read: true })));
  }

  protected readonly langCode = `<tng-language-switcher [languages]="languages" [(value)]="language" (changed)="load($event)" />`;
  protected readonly langTs = `import { Component, signal } from '@angular/core';
import { TngLanguage, TngLanguageSwitcher } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngLanguageSwitcher],
  template: \`<tng-language-switcher [languages]="languages" [(value)]="language" />\`,
})
export class Example {
  protected readonly languages: TngLanguage[] = [
    { key: 'en', label: 'English' },
    { key: 'es', label: 'Español' },
  ];
  protected readonly language = signal<string | undefined>(undefined);
}`;
  protected readonly modeCode = `<tng-color-mode-switch />
<tng-color-mode-switch variant="button" />`;
  protected readonly themeCode = `<tng-theme-changer />`;
  protected readonly themeCustomCode = `<tng-theme-changer [themes]="[
  { name: 'Ocean', color: '#0369a1' },
  { name: 'Forest', color: '#166534' },
]" />`;
  protected readonly zoomCode = `<tng-text-zoom />
<tng-text-zoom [min]="80" [max]="150" [step]="10" />`;
  protected readonly bellCode = `<tng-notification-bell
  [items]="notes()"
  (itemClicked)="read($event)"
  (markAllRead)="readAll()"
/>`;
  protected readonly bellTs = `import { Component, signal } from '@angular/core';
import { TngNotification, TngNotificationBell } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngNotificationBell],
  template: \`<tng-notification-bell [items]="notes()" (itemClicked)="read($event)" (markAllRead)="readAll()" />\`,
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
}`;
}
