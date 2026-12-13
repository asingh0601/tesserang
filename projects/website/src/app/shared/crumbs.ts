import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { TngIcon } from 'tesserang';
import { filter } from 'rxjs';
import { NAV } from '../nav';

/** Category / page name above each docs page. */
@Component({
  selector: 'web-crumbs',
  imports: [TngIcon],
  template: `
    @if (current(); as c) {
      <nav class="crumbs" aria-label="Breadcrumb">
        <span>{{ c.category }}</span>
        <tng-icon name="chevron-right" />
        <span class="crumbs__here">{{ c.label }}</span>
      </nav>
    }
  `,
  styles: `
    .crumbs {
      display: flex;
      align-items: center;
      gap: 0.35rem;
      margin-bottom: 0.75rem;
      color: var(--tng-text-muted);
      font-size: 0.8125rem;
    }
    .crumbs .tng-icon {
      width: 0.85rem;
      height: 0.85rem;
    }
    .crumbs__here {
      color: var(--tng-primary);
      font-weight: 600;
    }
  `,
})
export class Crumbs {
  private readonly router = inject(Router);
  private readonly url = signal(this.router.url.split(/[?#]/)[0]);

  protected readonly current = computed(() => NAV.find((n) => n.link === this.url()) ?? null);

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.url.set(this.router.url.split(/[?#]/)[0]));
  }
}
