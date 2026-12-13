import { DOCUMENT } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { RoutePreload } from './shared/route-preload';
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
  TngI18n,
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
import { NAV, translateNav } from './nav';
import { SiteI18n, SiteTranslatePipe, registerEn } from './shared/site-i18n';
import en from './app.en.json';
import { ApiReference } from './shared/api-reference';
import { Pager } from './shared/pager';
import { Crumbs } from './shared/crumbs';
import { AiBar } from './shared/ai-bar';
import { LogoMark } from './shared/logo-mark';
import { VersionPicker } from './shared/version-picker';
import { Toc } from './shared/toc';

import { SupportMenu } from './shared/support-menu';
import { SiteSearch } from './shared/site-search.service';

registerEn('siteShell', en);

/** Languages written right to left. */
const RTL_LANGUAGES = new Set(['ar', 'ur']);

@Component({
  imports: [SupportMenu, SiteTranslatePipe,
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

  private readonly site = inject(SiteI18n);
  protected readonly nav = computed(() => translateNav(NAV, (k) => this.site.t(k)));
  protected readonly year = new Date().getFullYear();

  private readonly url = signal(this.router.url.split(/[?#]/)[0]);
  /** The landing page has no sidebar and no table of contents. */
  protected readonly home = computed(() => this.url() === '/');

  /** Site search: pages, headings inside pages and API members (see shared/site-search.ts). */
  protected readonly search = inject(SiteSearch);

  private static readonly NOTES = [
    { id: 1, key: 'welcome' },
    { id: 2, key: 'tokens' },
    { id: 3, key: 'dark' },
  ];
  private readonly readIds = signal<ReadonlySet<string | number>>(new Set([3]));

  protected readonly notifications = computed<TngNotification[]>(() =>
    App.NOTES.map((n) => ({
      id: n.id,
      title: this.site.t(`siteShell.notifications.${n.key}.title`),
      text: this.site.t(`siteShell.notifications.${n.key}.text`),
      time: this.site.t(`siteShell.notifications.${n.key}.time`),
      ...(this.readIds().has(n.id) ? { read: true } : {}),
    })),
  );

  /** Skip links: the first thing Tab reaches. Links whose target is not on the page (no sidebar on the landing page) are left out. */
  protected readonly skipLinks = computed<TngSkipLink[]>(() => [
    { label: this.site.t('siteShell.skip.main'), target: 'main-content' },
    { label: this.site.t('siteShell.skip.navigation'), target: '.tng-sidebar .tng-nav__link' },
    { label: this.site.t('siteShell.skip.search'), target: 'tng-search input' },
  ]);

  /** The shortcuts of this site, for the cheat sheet (the `?` key opens it). */
  protected readonly siteShortcuts = computed<TngShortcutEntry[]>(() => {
    const t = (k: string) => this.site.t(`siteShell.shortcuts.${k}`);
    return [
      { keys: 'Tab', description: t('tab'), group: t('groupNavigation') },
      { keys: '/', description: t('focusSearch'), group: t('groupSearch') },
      { keys: 'mod+k', description: t('focusSearchTyping'), group: t('groupSearch') },
      { keys: 'arrowdown', description: t('nextResult'), group: t('groupSearch') },
      { keys: 'arrowup', description: t('previousResult'), group: t('groupSearch') },
      { keys: 'enter', description: t('openResult'), group: t('groupSearch') },
      { keys: 'escape', description: t('escape'), group: t('groupGeneral') },
      { keys: 'space', description: t('pickUp'), group: t('groupBoards') },
      { keys: 'arrowdown', description: t('moveItem'), group: t('groupBoards') },
    ];
  });

  protected readonly shortcutsOpen = signal(false);

  private readonly seo = inject(Seo);

  constructor() {
    this.seo.start();
    // right to left languages mirror the page
    const doc = inject(DOCUMENT);
    const i18n = inject(TngI18n);
    effect(() => doc.documentElement.setAttribute('dir', RTL_LANGUAGES.has(i18n.language()) ? 'rtl' : 'ltr'));
    inject(RoutePreload).start();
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
    this.readIds.set(new Set(App.NOTES.map((n) => n.id)));
  }

  protected read(n: TngNotification): void {
    this.readIds.update((s) => new Set(s).add(n.id));
  }
}
