import { Component, computed, inject, signal } from '@angular/core';
import { Seo } from './shared/seo';
import { docsRedirect, isDocsHost } from './shared/site-host';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationStart, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import {
  TngAppShell,
  TngBody,
  TngColorModeSwitch,
  TngFooter,
  TngHeader,
  TngLanguageSwitcher,
  TngNotification,
  TngNotificationBell,
  TngSearch,
  TngShortcutEntry,
  TngShortcutsDialog,
  TngSkipLink,
  TngSkipLinks,
  TngSidebar,
  TngTextZoom,
  TngThemeChanger,
} from 'tesserang';
import { NAV } from './nav';
import { ApiReference } from './shared/api-reference';
import { Pager } from './shared/pager';
import { Crumbs } from './shared/crumbs';
import { AiBar } from './shared/ai-bar';
import { LogoMark } from './shared/logo-mark';
import { VersionPicker } from './shared/version-picker';
import { Toc } from './shared/toc';

import { SiteTranslator } from './shared/site-translator';
import { SupportMenu } from './shared/support-menu';
import { SiteSearch } from './shared/site-search.service';

@Component({
  imports: [SupportMenu, 
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    TngAppShell,
    TngHeader,
    TngSidebar,
    TngBody,
    TngFooter,
    TngSearch,
    TngSkipLinks,
    TngShortcutsDialog,
    TngColorModeSwitch,
    TngThemeChanger,
    TngTextZoom,
    TngLanguageSwitcher,
    TngNotificationBell,
    LogoMark,
    Crumbs,
    AiBar,
    Toc,
    Pager,
    ApiReference,
    VersionPicker,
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

  /** Site search: pages, headings inside pages and API members (see shared/site-search.ts). */
  protected readonly search = inject(SiteSearch);

  protected readonly notifications = signal<TngNotification[]>([
    { id: 1, title: 'Welcome to TesseraNG', text: 'This bell is a demo with sample data.', time: 'Just now' },
    { id: 2, title: 'Tokens updated', text: 'Pick a theme colour from the palette button.', time: '5 min ago' },
    { id: 3, title: 'Dark mode', text: 'Try light, dark or system.', time: 'Yesterday', read: true },
  ]);

  /** Skip links: the first thing Tab reaches. Links whose target is not on the page (no sidebar on the landing page) are left out. */
  protected readonly skipLinks: TngSkipLink[] = [
    { label: 'Skip to main content', target: 'main-content' },
    { label: 'Skip to navigation', target: '.tng-sidebar .tng-nav__link' },
    { label: 'Skip to search', target: 'tng-search input' },
  ];

  /** The shortcuts of this site, for the cheat sheet (the `?` key opens it). */
  protected readonly siteShortcuts: TngShortcutEntry[] = [
    { keys: 'Tab', description: 'On a fresh page: show the skip links', group: 'Navigation' },
    { keys: '/', description: 'Focus the search box', group: 'Search' },
    { keys: 'mod+k', description: 'Focus the search box, also while typing', group: 'Search' },
    { keys: 'arrowdown', description: 'Next search result', group: 'Search' },
    { keys: 'arrowup', description: 'Previous search result', group: 'Search' },
    { keys: 'enter', description: 'Open the highlighted search result', group: 'Search' },
    { keys: 'escape', description: 'Leave the search box, close menus and dialogs', group: 'General' },
    { keys: 'space', description: 'Pick up or drop the focused card or list item (kanban, sortable list)', group: 'Boards and lists' },
    { keys: 'arrowdown', description: 'Move a picked-up item; with nothing picked up, move focus', group: 'Boards and lists' },
  ];

  protected readonly shortcutsOpen = signal(false);

  private readonly siteTranslator = inject(SiteTranslator);
  private readonly seo = inject(Seo);

  constructor() {
    this.seo.start();
    // tesserang.com is only the landing page (its home route); every other path belongs to tesserang.dev. tesserang.dev opens on the docs.
    if (typeof location !== 'undefined') {
      const target = docsRedirect(location.hostname, location.pathname, location.search, location.hash);
      if (target) location.replace(target);
      else if (isDocsHost(location.hostname) && location.pathname === '/') void this.router.navigateByUrl('/components', { replaceUrl: true });
    }
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.url.set(this.router.url.split(/[?#]/)[0]);
        // a link clicked on tesserang.com that leaves the landing page opens on tesserang.dev
        if (typeof location !== 'undefined') {
          const target = docsRedirect(location.hostname, location.pathname, location.search, location.hash);
          if (target) location.replace(target);
        }
      });

    // A new page starts at the top, at once: the stylesheet's smooth scrolling would otherwise glide up from wherever the reader was.
    // Back and Forward (popstate) keep the router's position restore, and a link to a heading (#fragment) scrolls to that heading.
    let fresh = false;
    this.router.events.pipe(takeUntilDestroyed()).subscribe((e) => {
      if (e instanceof NavigationStart) fresh = e.navigationTrigger !== 'popstate';
      else if (e instanceof NavigationEnd && fresh && typeof window !== 'undefined' && !this.router.parseUrl(e.urlAfterRedirects).fragment) {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
    });
  }

  protected markAllRead(): void {
    this.notifications.update((list) => list.map((n) => ({ ...n, read: true })));
  }

  protected read(n: TngNotification): void {
    this.notifications.update((list) => list.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
  }
}
