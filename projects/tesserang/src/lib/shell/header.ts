import { ChangeDetectionStrategy, Component, inject, input, ViewEncapsulation } from '@angular/core';
import { TngAppShell } from './app-shell';
import { TngIcon } from './icon';
import { TngTextPipe } from '../i18n/i18n';

/**
 * The top bar. Put the brand in `[start]`, the search in the middle and the tools in `[end]`:
 * `<tng-header><a start>Brand</a><tng-search /> <div end>...tools</div></tng-header>`
 *
 * @example
 * ```html
 * <tng-header />
 * ```
 */
@Component({
  selector: 'tng-header',
  imports: [TngIcon, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-header' },
  template: `
    @if (shell?.hasSidebar()) {
      <button type="button" class="tng-iconbtn tng-header__burger" [attr.aria-label]="menuLabel() | tngText: 'tng.header.menuLabel' : 'Menu'" (click)="shell.toggleMenu()">
        <tng-icon name="menu" />
      </button>
    }
    <div class="tng-header__start"><ng-content select="[start]" /></div>
    <div class="tng-header__middle"><ng-content /></div>
    <div class="tng-header__end"><ng-content select="[end]" /></div>
  `,
  styles: `
    .tng-header {
      position: sticky;
      top: 0;
      z-index: 40;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      height: var(--tng-header-height);
      padding: 0 1rem;
      border-bottom: 1px solid var(--tng-border);
      background: color-mix(in srgb, var(--tng-bg) 90%, transparent);
      backdrop-filter: blur(8px);
    }
    .tng-header__start,
    .tng-header__end {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      flex: none;
    }
    .tng-header__middle {
      display: flex;
      align-items: center;
      flex: 1;
      min-width: 0;
      justify-content: center;
    }
    .tng-header__end {
      margin-left: auto;
    }
    .tng-header__burger {
      display: none;
    }
    @media (max-width: 900px) {
      .tng-header__burger {
        display: inline-flex;
      }
    }
  `,
})
export class TngHeader {
  protected readonly shell = inject(TngAppShell, { optional: true });
  /** Accessible label of the button that opens the sidebar on small screens. */
  readonly menuLabel = input('Menu');
}
