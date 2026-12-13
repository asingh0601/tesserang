import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import {
  TngAppShell,
  TngBody,
  TngColorModeSwitch,
  TngFooter,
  TngHeader,
  TngLanguage,
  TngLanguageSwitcher,
  TngNotification,
  TngNotificationBell,
  TngSearch,
  TngSearchItem,
  TngSidebar,
  TngTextZoom,
  TngThemeChanger,
} from 'tesserang';
import { COMPONENTS, NAV } from './nav';
import { Crumbs } from './shared/crumbs';
import { LogoMark } from './shared/logo-mark';
import { Toc } from './shared/toc';

@Component({
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    TngAppShell,
    TngHeader,
    TngSidebar,
    TngBody,
    TngFooter,
    TngSearch,
    TngColorModeSwitch,
    TngThemeChanger,
    TngTextZoom,
    TngLanguageSwitcher,
    TngNotificationBell,
    LogoMark,
    Crumbs,
    Toc,
  ],
  selector: 'web-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  private readonly router = inject(Router);

  protected readonly nav = NAV;
  protected readonly year = new Date().getFullYear();

  private readonly url = signal(this.router.url.split(/[?#]/)[0]);
  /** The landing page has no sidebar and no table of contents. */
  protected readonly home = computed(() => this.url() === '/');

  protected readonly searchItems: TngSearchItem[] = [
    ...NAV.filter((n) => n.link && n.category !== 'Components' || n.link === '/components').map((n) => ({ label: n.label, link: n.link, icon: n.icon, badge: n.category })),
    ...COMPONENTS.map((c) => ({ label: c.label, link: c.link, description: c.desc, keywords: c.tags.join(' '), icon: 'grid', badge: c.category })),
  ];

  protected readonly languages: TngLanguage[] = [
    { key: 'en', label: 'English' },
    { key: 'es', label: 'Español' },
    { key: 'hi', label: 'हिन्दी' },
  ];
  protected readonly language = signal<string | undefined>(undefined);

  protected readonly notifications = signal<TngNotification[]>([
    { id: 1, title: 'Welcome to TesseraNG', text: 'This bell is a demo with sample data.', time: 'Just now' },
    { id: 2, title: 'Tokens updated', text: 'Pick a theme colour from the palette button.', time: '5 min ago' },
    { id: 3, title: 'Dark mode', text: 'Try light, dark or system.', time: 'Yesterday', read: true },
  ]);

  constructor() {
    // tesserang.com shows the landing page; tesserang.dev opens straight on the docs.
    if (typeof location !== 'undefined' && location.hostname.endsWith('tesserang.dev') && location.pathname === '/') {
      void this.router.navigateByUrl('/components', { replaceUrl: true });
    }
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.url.set(this.router.url.split(/[?#]/)[0]));
  }

  protected markAllRead(): void {
    this.notifications.update((list) => list.map((n) => ({ ...n, read: true })));
  }

  protected read(n: TngNotification): void {
    this.notifications.update((list) => list.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
  }
}
