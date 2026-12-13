import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { TngIcon } from 'tesserang';
import { filter } from 'rxjs';
import { NAV, navLabelKey } from '../nav';
import { SiteI18n, SiteTranslatePipe, registerEn } from './site-i18n';
import en from './pager.en.json';

registerEn('pager', en);

/** Previous / next page links at the foot of each docs page. */
@Component({
  selector: 'web-pager',
  imports: [RouterLink, TngIcon, SiteTranslatePipe],
  template: `
    @if (prev() || next()) {
      <nav class="pager" [attr.aria-label]="'pager.nav' | t">
        @if (prev(); as p) {
          <a class="pager__link" [routerLink]="p.link">
            <span class="pager__dir"><tng-icon name="chevron-left" /> {{ 'pager.previous' | t }}</span>
            <span class="pager__name">{{ label(p.link) }}</span>
          </a>
        } @else {
          <span></span>
        }
        @if (next(); as x) {
          <a class="pager__link pager__link--next" [routerLink]="x.link">
            <span class="pager__dir">{{ 'pager.next' | t }} <tng-icon name="chevron-right" /></span>
            <span class="pager__name">{{ label(x.link) }}</span>
          </a>
        }
      </nav>
    }
  `,
  styles: `
    .pager {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem;
      margin-top: 3.5rem;
      padding-top: 1.5rem;
      border-top: 1px solid var(--tng-border);
    }
    .pager__link {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
      padding: 0.9rem 1.1rem;
      border: 1px solid var(--tng-border);
      border-radius: 14px;
      background: var(--tng-surface);
      color: var(--tng-text);
      text-decoration: none;
      transition: border-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
    }
    .pager__link--next {
      grid-column: 2;
      text-align: right;
      align-items: flex-end;
    }
    .pager__link:hover {
      border-color: var(--tng-primary);
      transform: translateY(-2px);
      box-shadow: 0 12px 24px -18px var(--tng-primary);
    }
    .pager__dir {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      color: var(--tng-text-muted);
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    .pager__dir .tng-icon {
      width: 0.85rem;
      height: 0.85rem;
    }
    .pager__name {
      color: var(--tng-primary);
      font-weight: 600;
    }
    @media (max-width: 560px) {
      .pager {
        grid-template-columns: minmax(0, 1fr);
      }
      .pager__link--next {
        grid-column: auto;
      }
    }
  `,
})
export class Pager {
  private readonly router = inject(Router);
  private readonly site = inject(SiteI18n);
  private readonly url = signal(this.router.url.split(/[?#]/)[0]);

  private readonly pages = NAV.filter((n) => n.link && n.link !== '/');
  private readonly index = computed(() => this.pages.findIndex((n) => n.link === this.url()));
  protected readonly prev = computed(() => (this.index() > 0 ? this.pages[this.index() - 1] : null));
  protected readonly next = computed(() => (this.index() >= 0 ? (this.pages[this.index() + 1] ?? null) : null));

  protected label(link: string | undefined): string {
    return link ? this.site.t(navLabelKey(link)) : '';
  }

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.url.set(this.router.url.split(/[?#]/)[0]));
  }
}
