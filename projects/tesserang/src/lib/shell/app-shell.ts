import { booleanAttribute, ChangeDetectionStrategy, Component, inject, input, model, ViewEncapsulation } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { TngScrollTop } from '../scroll-top/scroll-top';
import { TngTextPipe } from '../i18n/i18n';

/**
 * The page frame: `<tng-header>`, `<tng-sidebar>`, the page body and `<tng-footer>`. The footer sits under the body, beside the sidebar, so a sticky sidebar keeps its full height to the end of the page.
 * Below 900px the sidebar is a drawer, opened by the header's menu button.
 *
 * Add `scrollTop` for a back-to-top button on every page.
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
  imports: [TngScrollTop, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-shell',
    '[class.tng-shell--menu-open]': 'menuOpen()',
    '(keydown.escape)': 'menuOpen.set(false)',
  },
  template: `
    <ng-content select="tng-header" />
    <div class="tng-shell__row">
      <ng-content select="tng-sidebar" />
      @if (menuOpen()) {
        <div class="tng-shell__scrim" (click)="menuOpen.set(false)"></div>
      }
      <div class="tng-shell__col">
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
    }
    .tng-shell__main {
      flex: 1;
      min-width: 0;
    }
    .tng-shell__scrim {
      display: none;
    }
    @media (max-width: 900px) {
      .tng-shell__scrim {
        display: block;
        position: fixed;
        inset: var(--tng-header-height) 0 0;
        z-index: 25;
        background: rgba(0, 0, 0, 0.45);
      }
    }
  `,
})
export class TngAppShell {
  /** Whether the phone drawer is open. Two way bindable. */
  /** Shows a back-to-top button on every page of the shell, after the page has been scrolled past `scrollTopThreshold`. */
  readonly scrollTop = input(false, { transform: booleanAttribute });
  /** Pixels scrolled before the back-to-top button appears. */
  readonly scrollTopThreshold = input(400);
  /** Accessible name of the back-to-top button. */
  readonly scrollTopLabel = input('Back to top');

  readonly menuOpen = model(false);

  constructor() {
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.menuOpen.set(false));
  }

  toggleMenu(): void {
    this.menuOpen.update((v) => !v);
  }
}
