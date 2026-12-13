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
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './header-tools-page.en.json';

registerEn('header-tools', en);

/** The header tools of the app shell, each shown on its own so they can be used anywhere. */
@Component({
  imports: [DemoBlock, TngColorModeSwitch, TngLanguageSwitcher, TngNotificationBell, TngTextZoom, TngThemeChanger, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'header-tools.title' | t }}</h1>
    <p class="lead">{{ 'header-tools.lead' | t }}</p>

    <h2>{{ 'header-tools.language.heading' | t }}</h2>
    <p [tHtml]="'header-tools.language.text'"></p>
    <web-demo [title]="'header-tools.language.demoTitle' | t" [code]="langCode" [ts]="langTs">
      <tng-language-switcher [languages]="languages" [(value)]="language" />
      <span class="muted">{{ 'header-tools.language.selected' | t: { value: language() ?? ('header-tools.language.none' | t) } }}</span>
    </web-demo>

    <h2>{{ 'header-tools.mode.heading' | t }}</h2>
    <p [tHtml]="'header-tools.mode.text'"></p>
    <web-demo [title]="'header-tools.mode.demoTitle' | t" [code]="modeCode">
      <tng-color-mode-switch />
      <tng-color-mode-switch variant="button" />
    </web-demo>

    <h2>{{ 'header-tools.theme.heading' | t }}</h2>
    <p [tHtml]="'header-tools.theme.text'"></p>
    <web-demo [title]="'header-tools.theme.demoTitle' | t" [code]="themeCode">
      <tng-theme-changer />
    </web-demo>
    <web-demo [title]="'header-tools.theme.customTitle' | t" [code]="themeCustomCode">
      <tng-theme-changer [themes]="brands" />
    </web-demo>

    <h2>{{ 'header-tools.zoom.heading' | t }}</h2>
    <p [tHtml]="'header-tools.zoom.text'"></p>
    <web-demo [title]="'header-tools.zoom.demoTitle' | t" [code]="zoomCode">
      <tng-text-zoom />
      <tng-text-zoom [min]="80" [max]="150" [step]="10" />
    </web-demo>

    <h2>{{ 'header-tools.bell.heading' | t }}</h2>
    <p>{{ 'header-tools.bell.text' | t }}</p>
    <web-demo [title]="'header-tools.bell.demoTitle' | t" [code]="bellCode" [ts]="bellTs">
      <tng-notification-bell [items]="notes()" (itemClicked)="read($event)" (markAllRead)="readAll()" />
      <span class="muted">{{ 'header-tools.bell.unread' | t: { count: unread() } }}</span>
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
