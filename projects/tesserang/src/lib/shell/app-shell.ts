import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, model, numberAttribute, output, PLATFORM_ID, signal, ViewEncapsulation } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { TngScrollTop } from '../scroll-top/scroll-top';
import { TngTextPipe } from '../i18n/i18n';

/**
 * The page frame: `<tng-header>`, `<tng-sidebar>`, the page body and `<tng-footer>`. The footer sits under the body, beside the sidebar, so a sticky sidebar keeps its full height to the end of the page.
 * Below 900px the sidebar is a drawer, opened by the header's menu button.
 *
 * Add `scrollTop` for a back-to-top button on every page.
 *
 * One shell can serve every kind of page. `[showSidebar]`, `[showHeader]` and `[showFooter]` (all default true) switch a part off, for example from route data, so a
 * public page without a sidebar uses the same shell: with no sidebar the header's menu button and the phone drawer go too, and with no header the page starts at the top.
 *
 * ```html
 * <tng-app-shell scrollTop>
 *   <tng-header>...</tng-header>
 *   <tng-sidebar [items]="nav" />
 *   <tng-body><router-outlet /></tng-body>
 *   <tng-footer>...</tng-footer>
 * </tng-app-shell>
 * ```
 */
@Component({
  selector: 'tng-app-shell',
  imports: [TngScrollTop, TngTextPipe, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-shell',
    '[class.tng-shell--menu-open]': 'menuOpen() && hasSidebar()',
    '[class.tng-shell--no-sidebar]': '!hasSidebar()',
    '[class.tng-shell--no-header]': '!showHeader()',
    '[class.tng-shell--no-footer]': '!showFooter()',
    '[class.tng-shell--sidebar-first]': "layout() === 'sidebar-first'",
    '[class.tng-shell--compact]': 'compact()',
    '[class.tng-shell--full-height]': 'fullHeight()',
    '[class.tng-shell--print-chrome]': 'printChrome()',
    '(keydown.escape)': 'menuOpen.set(false)',
  },
  template: `
    <ng-template #hdr><ng-content select="tng-header" /></ng-template>
    @if (layout() === 'header-first') {
      <ng-container [ngTemplateOutlet]="hdr" />
    }
    <div class="tng-shell__row">
      <ng-content select="tng-sidebar" />
      @if (menuOpen() && hasSidebar()) {
        <div class="tng-shell__scrim" (click)="menuOpen.set(false)"></div>
      }
      <div class="tng-shell__col">
        @if (layout() === 'sidebar-first') {
          <ng-container [ngTemplateOutlet]="hdr" />
        }
        <main class="tng-shell__main"><ng-content /></main>
        <ng-content select="tng-footer" />
      </div>
    </div>
    @if (scrollTop()) {
      <tng-scroll-top [threshold]="scrollTopThreshold()" [ariaLabel]="scrollTopLabel() | tngText: 'tng.appShell.scrollTopLabel' : 'Back to top'" />
    }
  `,
  styles: `
    .tng-shell {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
      background: var(--tng-bg);
      color: var(--tng-text);
      font-family: var(--tng-font);
      font-size: var(--tng-font-size);
    }
    .tng-shell__row {
      display: flex;
      flex: 1;
      min-width: 0;
    }
    .tng-shell__col {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-width: 0;
      --tng-sticky-offset: var(--tng-header-height);
    }
    .tng-shell__main {
      flex: 1;
      min-width: 0;
    }
    .tng-shell__scrim {
      display: none;
    }
    .tng-shell--no-sidebar .tng-sidebar,
    .tng-shell--no-header .tng-header,
    .tng-shell--no-footer .tng-footer {
      display: none;
    }
    .tng-shell--no-header {
      --tng-header-height: 0px;
    }
    .tng-shell--compact .tng-shell__scrim {
      display: block;
      position: fixed;
      inset: var(--tng-header-height) 0 0;
      z-index: var(--tng-z-scrim, 25);
      background: rgba(0, 0, 0, 0.45);
    }
    .tng-shell--sidebar-first .tng-header { border-left: 0; }
    .tng-shell--full-height {
      height: 100vh;
      height: 100dvh;
      min-height: 0;
      overflow: hidden;
    }
    .tng-shell--full-height .tng-shell__row { min-height: 0; }
    .tng-shell--full-height .tng-shell__col { min-height: 0; overflow: hidden; }
    .tng-shell--full-height .tng-shell__main { display: flex; flex-direction: column; min-height: 0; overflow: hidden; }
    .tng-shell--full-height .tng-footer,
    .tng-shell--full-height .tng-scroll-top { display: none; }
    @media print {
      .tng-shell:not(.tng-shell--print-chrome) .tng-header,
      .tng-shell:not(.tng-shell--print-chrome) .tng-sidebar,
      .tng-shell:not(.tng-shell--print-chrome) .tng-footer,
      .tng-shell:not(.tng-shell--print-chrome) .tng-shell__scrim,
      .tng-shell:not(.tng-shell--print-chrome) .tng-scroll-top { display: none !important; }
      .tng-shell:not(.tng-shell--print-chrome) { min-height: 0; background: #fff; color: #000; }
      .tng-shell:not(.tng-shell--print-chrome) .tng-body { max-width: none; padding: 0; }
    }
  `,
})
export class TngAppShell {
  /**
   * `header-first` (default): the header runs across the top and the sidebar sits under it.
   * `sidebar-first`: the sidebar runs the full window height from the top edge, with a `[brand]` row as tall as the header, and the header sits beside it over the content only.
   */
  readonly layout = input<'header-first' | 'sidebar-first'>('header-first');
  /** Window width in px below which the sidebar is an off-canvas drawer (default 900). */
  readonly drawerBreakpoint = input(900, { transform: numberAttribute });
  /** True while the window is narrower than `drawerBreakpoint`, so the sidebar is a drawer. */
  private readonly width = signal(Infinity);
  readonly compact = computed(() => this.width() < this.drawerBreakpoint());
  /** Emits when `compact` changes. */
  readonly compactChange = output<boolean>();
  /** Pins the shell to the window height with no footer or back-to-top button, so the routed page scrolls itself (chat, map, editor pages). Use `tng-body bare` inside. */
  readonly fullHeight = input(false, { transform: booleanAttribute });
  /** Keeps the header, sidebar and footer when printing. By default printing shows only the page. */
  readonly printChrome = input(false, { transform: booleanAttribute });
  /** Shows a back-to-top button on every page of the shell, after the page has been scrolled past `scrollTopThreshold`. */
  readonly scrollTop = input(false, { transform: booleanAttribute });
  /** Pixels scrolled before the back-to-top button appears. */
  readonly scrollTopThreshold = input(400);
  /** Accessible name of the back-to-top button. */
  readonly scrollTopLabel = input('Back to top');

  /** Shows the sidebar (default true). Switch it off for pages without one; the header's menu button goes with it. */
  readonly showSidebar = input(true, { transform: booleanAttribute });
  /** Shows the header (default true). With none, the page starts at the top and the sidebar sticks to the top edge. */
  readonly showHeader = input(true, { transform: booleanAttribute });
  /** Shows the footer (default true). */
  readonly showFooter = input(true, { transform: booleanAttribute });

  /** True while the sidebar is shown (`showSidebar`). The header uses it to show its menu button. */
  readonly hasSidebar = computed(() => this.showSidebar());

  readonly menuOpen = model(false);

  constructor() {
    const win = inject(DOCUMENT).defaultView;
    if (isPlatformBrowser(inject(PLATFORM_ID)) && win) {
      this.width.set(win.innerWidth);
      const on = (): void => this.width.set(win.innerWidth);
      win.addEventListener('resize', on, { passive: true });
      inject(DestroyRef).onDestroy(() => win.removeEventListener('resize', on));
      let last = this.compact();
      effect(() => {
        const now = this.compact();
        if (now === last) return;
        last = now;
        this.compactChange.emit(now);
        if (!now) this.menuOpen.set(false);
      });
    }
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((e) => {
        if (e instanceof NavigationEnd) this.menuOpen.set(false);
      });
  }

  toggleMenu(): void {
    this.menuOpen.update((v) => !v);
  }
}
