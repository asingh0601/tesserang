import { afterNextRender, Component, computed, inject, signal, ViewEncapsulation } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import {
  TngAppShell,
  TngBody,
  TngColorModeSwitch,
  TngFooter,
  TngFullscreenToggle,
  TngHeader,
  TngIcon,
  TngLanguage,
  TngLanguageSwitcher,
  TngNavItem,
  TngSearch,
  TngSearchItem,
  TngSegmented,
  TngSidebar,
  TngTheme,
} from 'tesserang';
import { TngProfileMenu, TngProfileMenuEntry, TngProfileUser } from 'tesserang/blocks';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteI18n, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './shell-options-page.en.json';

registerEn('shell-options', en);

@Component({
  encapsulation: ViewEncapsulation.None,
  imports: [
    TngAppShell,
    TngBody,
    TngColorModeSwitch,
    TngFooter,
    TngFullscreenToggle,
    TngHeader,
    TngIcon,
    TngLanguageSwitcher,
    TngProfileMenu,
    TngSearch,
    TngSegmented,
    TngSidebar,
    DemoBlock,
    SiteTranslatePipe,
    SiteHtml,
  ],
  host: { '(window:resize)': 'measure()' },
  template: `
    <h1>{{ 'shell-options.title' | t }}</h1>
    <p class="so-lead">{{ 'shell-options.lead' | t }}</p>
    <p class="so-muted">{{ 'shell-options.stage.scroll' | t }}</p>

    <h2>{{ 'shell-options.layout.heading' | t }}</h2>
    <p [tHtml]="'shell-options.layout.intro'"></p>
    <web-demo [title]="'shell-options.layout.demo' | t" [code]="layoutCode" [ts]="navTs">
      <div class="so-box" role="group" [attr.aria-label]="'shell-options.stage.aria' | t">
        <tng-app-shell layout="sidebar-first" [drawerBreakpoint]="0">
          <tng-header>
            <span start class="so-title">{{ 'shell-options.common.page' | t }}</span>
            <div end><tng-color-mode-switch /></div>
          </tng-header>
          <tng-sidebar [items]="navItems()" [label]="'shell-options.common.menu' | t">
            <span brand class="so-brand"><tng-icon name="sparkles" /> {{ 'shell-options.common.brand' | t }}</span>
            <div footer class="so-user"><tng-icon name="user" /> <span>{{ 'shell-options.common.signedIn' | t }}</span></div>
          </tng-sidebar>
          <tng-body>
            <p>{{ 'shell-options.common.pageText' | t }}</p>
          </tng-body>
          <tng-footer>{{ 'shell-options.common.footer' | t }}</tng-footer>
        </tng-app-shell>
      </div>
      <p class="so-muted" [tHtml]="'shell-options.layout.note'"></p>
    </web-demo>

    <h2>{{ 'shell-options.drawer.heading' | t }}</h2>
    <p [tHtml]="'shell-options.drawer.intro'"></p>
    <web-demo [title]="'shell-options.drawer.demo' | t" [code]="drawerCode" [ts]="drawerTs">
      <div class="so-row">
        <span id="so-bp-label">{{ 'shell-options.drawer.label' | t }}</span>
        <tng-segmented [options]="breakpoints" [(value)]="breakpoint" [label]="'shell-options.drawer.label' | t" />
      </div>
      <p class="so-muted" role="status">
        {{ 'shell-options.drawer.window' | t: { width: width() } }} ·
        {{ 'shell-options.drawer.state' | t: { state: (compactNow() ? 'shell-options.drawer.true' : 'shell-options.drawer.false') | t } }} ·
        {{ 'shell-options.drawer.changes' | t: { count: compactChanges() } }}
      </p>
      <div class="so-box so-box--narrow" role="group" [attr.aria-label]="'shell-options.stage.aria' | t">
        <tng-app-shell [drawerBreakpoint]="breakpoint()" (compactChange)="compactChanges.set(compactChanges() + 1)">
          <tng-header>
            <span start class="so-brand"><tng-icon name="sparkles" /> {{ 'shell-options.common.brand' | t }}</span>
          </tng-header>
          <tng-sidebar [items]="navItems()" [label]="'shell-options.common.menu' | t" />
          <tng-body>
            <p>{{ 'shell-options.common.pageText' | t }}</p>
          </tng-body>
        </tng-app-shell>
      </div>
    </web-demo>

    <h2>{{ 'shell-options.full.heading' | t }}</h2>
    <p [tHtml]="'shell-options.full.intro'"></p>
    <web-demo [title]="'shell-options.full.demo' | t" [code]="fullCode">
      <div class="so-box" role="group" [attr.aria-label]="'shell-options.stage.aria' | t">
        <tng-app-shell [fullHeight]="true" [drawerBreakpoint]="0" [printChrome]="true">
          <tng-header>
            <span start class="so-brand"><tng-icon name="message" /> {{ 'shell-options.common.inbox' | t }}</span>
          </tng-header>
          <tng-sidebar [items]="navItems()" [label]="'shell-options.common.menu' | t" />
          <tng-body [bare]="true">
            <div class="so-pane" tabindex="0" [attr.aria-label]="'shell-options.full.inner' | t">
              <p class="so-muted">{{ 'shell-options.full.inner' | t }}</p>
              @for (n of lines; track n) {
                <p class="so-line">{{ 'shell-options.full.line' | t: { n: n } }}</p>
              }
            </div>
          </tng-body>
          <tng-footer>{{ 'shell-options.common.footer' | t }}</tng-footer>
        </tng-app-shell>
      </div>
    </web-demo>

    <h2>{{ 'shell-options.print.heading' | t }}</h2>
    <p [tHtml]="'shell-options.print.intro'"></p>

    <h2>{{ 'shell-options.nav.heading' | t }}</h2>
    <p [tHtml]="'shell-options.nav.intro'"></p>
    <web-demo [title]="'shell-options.nav.demo' | t" [code]="navCode" [ts]="navTs">
      <div class="so-box so-box--short" role="group" [attr.aria-label]="'shell-options.stage.aria' | t">
        <tng-app-shell [drawerBreakpoint]="0" [showHeader]="false" [showFooter]="false">
          <tng-sidebar [items]="navItems()" [label]="'shell-options.common.menu' | t" />
          <tng-body><p>{{ 'shell-options.common.pageText' | t }}</p></tng-body>
        </tng-app-shell>
      </div>
    </web-demo>
    <h3 class="so-h3">{{ 'shell-options.nav.hover' | t }}</h3>
    <p [tHtml]="'shell-options.nav.hoverIntro'"></p>
    <web-demo [title]="'shell-options.nav.hoverDemo' | t" [code]="hoverCode">
      <div class="so-box so-box--short" role="group" [attr.aria-label]="'shell-options.stage.aria' | t">
        <tng-app-shell [drawerBreakpoint]="0" [showHeader]="false" [showFooter]="false">
          <tng-sidebar [items]="navItems()" [label]="'shell-options.common.menu' | t" [(collapsed)]="collapsed" [collapsible]="true" [expandOnHover]="true" />
          <tng-body><p>{{ 'shell-options.nav.hoverNote' | t }}</p></tng-body>
        </tng-app-shell>
      </div>
    </web-demo>

    <h2>{{ 'shell-options.fullscreen.heading' | t }}</h2>
    <p [tHtml]="'shell-options.fullscreen.intro'"></p>
    <web-demo [title]="'shell-options.fullscreen.demo' | t" [code]="fullscreenCode">
      <div #stage class="so-fs">
        <p>{{ 'shell-options.fullscreen.target' | t }}</p>
        <tng-fullscreen-toggle [target]="stage" (changed)="fullscreen.set($event)" />
        <p class="so-muted" role="status">{{ 'shell-options.fullscreen.state' | t: { state: (fullscreen() ? 'shell-options.fullscreen.on' : 'shell-options.fullscreen.off') | t } }}</p>
      </div>
    </web-demo>

    <h2>{{ 'shell-options.search.heading' | t }}</h2>
    <p [tHtml]="'shell-options.search.intro'"></p>
    <web-demo [title]="'shell-options.search.demo' | t" [code]="searchCode">
      <div class="so-search">
        <tng-search
          [items]="searchItems()"
          [expandable]="true"
          [loading]="slow()"
          [filter]="!slow()"
          [navigate]="false"
          [label]="'shell-options.search.label' | t"
          [placeholder]="'shell-options.common.placeholder' | t"
          (opened)="log('shell-options.search.opened')"
          (closed)="log('shell-options.search.closed')"
        />
      </div>
      <label class="so-check">
        <input type="checkbox" [checked]="slow()" (change)="slow.set($any($event.target).checked)" />
        <span>{{ 'shell-options.search.simulate' | t }}</span>
      </label>
      <p class="so-muted" role="status">{{ 'shell-options.search.events' | t: { list: events().length ? events().join(', ') : ('shell-options.search.none' | t) } }}</p>
    </web-demo>

    <h2>{{ 'shell-options.profile.heading' | t }}</h2>
    <p [tHtml]="'shell-options.profile.intro'"></p>
    <web-demo [title]="'shell-options.profile.demo' | t" [code]="profileCode" [ts]="profileTs">
      <div class="so-row">
        <tng-profile-menu
          [user]="user"
          [items]="profileItems()"
          [menuLabel]="'shell-options.profile.menuLabel' | t"
          [signOutLabel]="'shell-options.profile.signOut' | t"
          (openChange)="menuOpen.set($event)"
          (itemSelected)="picked.set($event.id)"
        >
          <ng-template #trigger let-u let-open="open">
            <span class="so-trigger"><span class="so-initial" aria-hidden="true">{{ u.name.charAt(0) }}</span> {{ u.name }} <tng-icon [name]="open ? 'chevron-up' : 'chevron-down'" /></span>
          </ng-template>
        </tng-profile-menu>
      </div>
      <p class="so-muted" role="status">
        {{ 'shell-options.profile.open' | t: { state: (menuOpen() ? 'shell-options.profile.opened' : 'shell-options.profile.closed') | t } }}
        @if (picked()) { · {{ 'shell-options.profile.selected' | t: { id: picked() } }} }
      </p>
    </web-demo>

    <h2>{{ 'shell-options.language.heading' | t }}</h2>
    <p [tHtml]="'shell-options.language.intro'"></p>
    <web-demo [title]="'shell-options.language.demo' | t" [code]="languageCode">
      <tng-language-switcher [languages]="languages()" [hrefFor]="hrefFor" storageKey="docs-shell-options-language" />
      <p class="so-muted">{{ 'shell-options.language.hrefs' | t }}:</p>
      <ul class="so-list">
        @for (l of languages(); track l.key) {
          <li><code>{{ l.key }}</code> -> <code>{{ hrefFor(l.key) }}</code></li>
        }
      </ul>
    </web-demo>

    <h2>{{ 'shell-options.theme.heading' | t }}</h2>
    <p [tHtml]="'shell-options.theme.intro'"></p>
    <web-demo [title]="'shell-options.theme.demo' | t" [code]="themeCode" [ts]="themeTs">
      <div class="so-row">
        <span>{{ 'shell-options.theme.switch' | t }}</span>
        <tng-color-mode-switch />
      </div>
      <p class="so-muted" role="status">
        {{ 'shell-options.theme.choice' | t: { mode: theme.mode() } }} · {{ 'shell-options.theme.resolved' | t: { mode: theme.resolved() } }}
      </p>
    </web-demo>

    <h2>{{ 'shell-options.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'shell-options.a11y.landmarks'"></li>
      <li [tHtml]="'shell-options.a11y.drawer'"></li>
      <li [tHtml]="'shell-options.a11y.hover'"></li>
      <li [tHtml]="'shell-options.a11y.badge'"></li>
      <li [tHtml]="'shell-options.a11y.fullscreen'"></li>
      <li [tHtml]="'shell-options.a11y.search'"></li>
      <li [tHtml]="'shell-options.a11y.profile'"></li>
    </ul>
  `,
  styles: `
    .so-lead, .so-muted { color: var(--tng-text-muted); }
    .so-lead { margin: 0 0 0.5rem; }
    .so-muted { font-size: 0.9rem; margin: 0.5rem 0; }
    .so-h3 { margin: 1.5rem 0 0.5rem; }
    /* The shell demos: a box of fixed height. The transform makes the box the containing block of the drawer, so it never leaves the box. */
    .so-box { position: relative; width: 100%; height: 24rem; overflow: auto; transform: translateZ(0); border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-bg); }
    .so-box--short { height: 16rem; }
    .so-box .tng-shell { min-height: 100%; min-width: 32rem; }
    .so-box--narrow .tng-shell { min-width: 0; }
    .so-box .tng-shell--full-height { height: 100%; min-height: 0; }
    .so-box .tng-shell .tng-sidebar:not(.tng-sidebar--drawer) { position: static; height: auto; align-self: stretch; }
    .so-box .tng-shell .tng-sidebar--drawer { z-index: 5; }
    .so-box .tng-shell .tng-header { z-index: 4; }
    .so-box .tng-shell__scrim { z-index: 4; }
    .so-title { font-weight: 600; }
    .so-brand { display: inline-flex; align-items: center; gap: 0.4rem; font-weight: 700; color: var(--tng-text); }
    .so-user { display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; color: var(--tng-text-muted); }
    .so-user span { min-width: 0; overflow-wrap: anywhere; }
    .so-pane { box-sizing: border-box; height: 100%; padding: 1rem; overflow: auto; background: var(--tng-surface); }
    .so-line { margin: 0 0 0.5rem; padding: 0.5rem 0.75rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius-sm); background: var(--tng-surface-raised); }
    .so-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
    .so-fs { padding: 1rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface); color: var(--tng-text); }
    .so-fs:fullscreen { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1rem; background: var(--tng-bg); }
    .so-search { max-width: 22rem; min-height: 3rem; }
    .so-check { display: inline-flex; align-items: center; gap: 0.5rem; margin-top: 0.5rem; }
    .so-trigger { display: inline-flex; align-items: center; gap: 0.5rem; }
    .so-initial { display: inline-flex; align-items: center; justify-content: center; width: 1.75rem; height: 1.75rem; border-radius: 50%; background: var(--tng-primary); color: var(--tng-on-primary, #fff); font-weight: 700; font-size: 0.85rem; }
    .so-list { margin: 0; padding-left: 1.25rem; line-height: 1.7; }
    .so-list code, .so-lead code, p code, li code { padding: 0.1rem 0.35rem; border-radius: 4px; background: var(--tng-surface-raised); font-size: 0.85em; overflow-wrap: anywhere; }
  `,
})
export class ShellOptionsPage {
  private readonly site = inject(SiteI18n);
  private readonly doc = inject(DOCUMENT);
  protected readonly theme = inject(TngTheme);

  protected readonly breakpoints = [
    { label: '600', value: 600 },
    { label: '900', value: 900 },
    { label: '1200', value: 1200 },
    { label: '2000', value: 2000 },
  ];
  protected readonly breakpoint = signal(900);
  protected readonly width = signal(0);
  protected readonly compactNow = computed(() => this.width() < this.breakpoint());
  protected readonly compactChanges = signal(0);
  protected readonly collapsed = signal(true);
  protected readonly fullscreen = signal(false);
  protected readonly slow = signal(false);
  protected readonly events = signal<string[]>([]);
  protected readonly menuOpen = signal(false);
  protected readonly picked = signal('');
  protected readonly lines = Array.from({ length: 24 }, (_, i) => i + 1);

  constructor() {
    afterNextRender(() => this.measure());
  }

  protected measure(): void {
    this.width.set(this.doc.defaultView?.innerWidth ?? 0);
  }

  protected log(key: string): void {
    this.events.update((l) => [...l.slice(-3), this.site.t(key)]);
  }

  protected readonly navItems = computed<TngNavItem[]>(() => [
    { label: this.site.t('shell-options.common.home'), link: '/shell-options', icon: 'home', exact: true, id: 'nav-home' },
    { label: this.site.t('shell-options.common.inbox'), link: '/grid', icon: 'mail', badge: 3, badgeTone: 'danger', badgeLabel: this.site.t('shell-options.nav.unread'), id: 'nav-inbox' },
    { label: this.site.t('shell-options.common.billing'), link: '/kanban', icon: 'credit-card', badge: 2, badgeTone: 'warning', badgeLabel: this.site.t('shell-options.nav.due'), id: 'nav-billing' },
    { label: this.site.t('shell-options.common.reports'), link: '/chart', icon: 'chart', badge: this.site.t('shell-options.nav.new'), badgeTone: 'success', badgeLabel: this.site.t('shell-options.nav.beta'), id: 'nav-reports' },
    { label: this.site.t('shell-options.common.docs'), href: 'https://tesserang.dev', target: '_blank', icon: 'book', id: 'nav-docs' },
  ]);

  protected readonly searchItems = computed<TngSearchItem[]>(() => {
    if (this.slow()) return [];
    return ['home', 'inbox', 'billing', 'reports', 'docs'].map((k, i) => ({
      label: this.site.t('shell-options.common.' + k),
      group: i < 3 ? this.site.t('shell-options.common.cases') : this.site.t('shell-options.common.reports'),
      icon: 'file',
    }));
  });

  protected readonly user: TngProfileUser = { name: 'Maya Rao', email: 'maya@example.com' };
  protected readonly profileItems = computed<TngProfileMenuEntry[]>(() => [
    { section: this.site.t('shell-options.profile.account') },
    { id: 'profile', label: this.site.t('shell-options.profile.profile'), icon: 'user', link: '/shell-options' },
    { id: 'settings', label: this.site.t('shell-options.profile.settings'), icon: 'settings', link: '/shell-options' },
    { separator: true },
    { id: 'docs', label: this.site.t('shell-options.profile.docs'), icon: 'book', href: 'https://tesserang.dev' },
  ]);

  protected readonly languages = computed<TngLanguage[]>(() => [
    { key: 'en', label: this.site.t('shell-options.language.english') },
    { key: 'es', label: this.site.t('shell-options.language.spanish') },
  ]);
  protected readonly hrefFor = (key: string): string => '/shell-options?lang=' + key;

  protected readonly layoutCode = `<tng-app-shell layout="sidebar-first">
  <tng-header>
    <span start>Page title</span>
    <div end><tng-color-mode-switch /></div>
  </tng-header>
  <tng-sidebar [items]="nav">
    <a brand routerLink="/"><tng-icon name="sparkles" /> Acme</a>   <!-- as tall as the header -->
    <div footer>Signed in as Maya Rao</div>                       <!-- stays at the bottom -->
  </tng-sidebar>
  <tng-body><router-outlet /></tng-body>
  <tng-footer>© 2026 Acme</tng-footer>
</tng-app-shell>`;

  protected readonly drawerCode = `<tng-app-shell [drawerBreakpoint]="1200" (compactChange)="narrow.set($event)">
  <tng-header>...</tng-header>
  <tng-sidebar [items]="nav" />
  <tng-body>
    @if (narrow()) { <app-card-list /> } @else { <app-table /> }
  </tng-body>
</tng-app-shell>`;
  protected readonly drawerTs = `import { Component, signal } from '@angular/core';
import { TngAppShell, TngBody, TngHeader, TngSidebar } from 'tesserang';

@Component({
  selector: 'app-root',
  imports: [TngAppShell, TngHeader, TngSidebar, TngBody],
  templateUrl: './app.html',
})
export class App {
  // compactChange fires only when the value flips, so start from what you expect.
  protected readonly narrow = signal(false);
}`;

  protected readonly fullCode = `<!-- chat, map or editor pages: no footer, the page scrolls itself -->
<tng-app-shell [fullHeight]="true" [printChrome]="true">
  <tng-header>...</tng-header>
  <tng-sidebar [items]="nav" />
  <tng-body bare>
    <app-chat style="height: 100%" />
  </tng-body>
</tng-app-shell>`;

  protected readonly navCode = `<tng-sidebar [items]="nav" />`;
  protected readonly navTs = `import { TngNavItem } from 'tesserang';

const nav: TngNavItem[] = [
  { label: 'Home', link: '/', icon: 'home', exact: true, id: 'nav-home' },
  // a badge with a tone and a spoken name
  { label: 'Inbox', link: '/inbox', icon: 'mail', badge: 3, badgeTone: 'danger', badgeLabel: '3 unread messages', id: 'nav-inbox' },
  { label: 'Billing', link: '/billing', icon: 'credit-card', badge: 2, badgeTone: 'warning', badgeLabel: '2 invoices overdue' },
  // an outside link in a new tab: the arrow mark shows by itself, or force it with external
  { label: 'Documentation', href: 'https://example.com/docs', target: '_blank', icon: 'book' },
  { label: 'Status', href: 'https://status.example.com', external: true },
];
// id becomes data-nav-id on the link: target it from a tour step with [data-nav-id="nav-inbox"].`;

  protected readonly hoverCode = `<tng-sidebar [items]="nav" [(collapsed)]="collapsed" [collapsible]="true" [expandOnHover]="true" />`;

  protected readonly fullscreenCode = `<div #stage class="panel">
  <tng-fullscreen-toggle [target]="stage" (changed)="full.set($event)" />
</div>

<!-- no target: the whole page -->
<tng-fullscreen-toggle enterLabel="Full screen" exitLabel="Leave full screen" />`;

  protected readonly searchCode = `<tng-search
  [items]="results()"
  [expandable]="true"
  [loading]="pending()"
  [filter]="false"
  (opened)="paused.set(true)"
  (closed)="paused.set(false)"
  (selected)="open($event)" />`;

  protected readonly profileCode = `<tng-profile-menu [user]="user" [items]="items" (openChange)="menuOpen.set($event)" (itemSelected)="log($event.id)">
  <ng-template #trigger let-user let-open="open">
    <span>{{ user.name }} <tng-icon [name]="open ? 'chevron-up' : 'chevron-down'" /></span>
  </ng-template>
</tng-profile-menu>`;
  protected readonly profileTs = `import { TngProfileMenu, TngProfileMenuEntry } from 'tesserang/blocks';

items: TngProfileMenuEntry[] = [
  { section: 'Account' },
  { id: 'profile', label: 'Your profile', icon: 'user', link: '/profile' },     // router navigation, no reload
  { id: 'settings', label: 'Settings', icon: 'settings', link: '/settings' },
  { separator: true },
  { id: 'docs', label: 'Documentation', icon: 'book', href: 'https://example.com/docs' },
];`;

  protected readonly languageCode = `<tng-language-switcher
  [languages]="languages"
  [hrefFor]="hrefFor"
  storageKey="my-app-language" />

// hrefFor = (key: string) => '/' + key + location.pathname;   // /es/pricing`;

  protected readonly themeCode = `import { provideTesserang } from 'tesserang';

provideTesserang({
  mode: 'system',
  // names without the --tng- prefix; applied per colour scheme
  palette: { dark: { bg: '#0e1415', surface: '#151d1f', text: '#e3e9ea' } },
  // keep the choices an existing app already saved
  storageKeys: { mode: 'my-app-mode', brand: 'my-app-brand' },
});`;
  protected readonly themeTs = `import { inject } from '@angular/core';
import { TngTheme } from 'tesserang';

const theme = inject(TngTheme);
theme.mode();      // 'light' | 'dark' | 'system': what the person chose
theme.resolved();  // 'light' | 'dark': what is showing now (a signal)

// chart.js options cannot read CSS tokens, so pick colours from the resolved mode
const grid = computed(() => (theme.resolved() === 'dark' ? '#2a3a3d' : '#e5e7eb'));`;
}
