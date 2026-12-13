import { ChangeDetectionStrategy, Component, inject, model, ViewEncapsulation } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

/**
 * The page frame: `<tng-header>`, `<tng-sidebar>`, the page body and `<tng-footer>`.
 * Below 900px the sidebar is a drawer, opened by the header's menu button.
 *
 * ```html
 * <tng-app-shell>
 *   <tng-header>...</tng-header>
 *   <tng-sidebar [items]="nav" />
 *   <tng-body><router-outlet /></tng-body>
 *   <tng-footer>...</tng-footer>
 * </tng-app-shell>
 * ```
 */
@Component({
  selector: 'tng-app-shell',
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
      <main class="tng-shell__main"><ng-content /></main>
    </div>
    <ng-content select="tng-footer" />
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
