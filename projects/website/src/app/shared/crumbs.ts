import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { TngIcon } from 'tesserang';
import { filter } from 'rxjs';
import { CATEGORY_HUE, NAV } from '../nav';

/** Category / page name above each docs page. */
@Component({
  selector: 'web-crumbs',
  imports: [TngIcon],
  template: `
    @if (current(); as c) {
      <nav class="crumbs" aria-label="Breadcrumb">
        <span class="crumbs__cat" [style.--hue]="hue()">{{ c.category }}</span>
        <tng-icon name="chevron-right" />
        <span class="crumbs__here">{{ c.label }}</span>
      </nav>
    }
  `,
  styles: `
    .crumbs {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 1rem;
      color: var(--tng-text-muted);
      font-size: 0.8125rem;
    }
    .crumbs__cat {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.15rem 0.65rem 0.15rem 0.5rem;
      border-radius: 999px;
      background: color-mix(in srgb, var(--hue) 12%, var(--tng-surface));
      color: color-mix(in srgb, var(--hue) 85%, var(--tng-text));
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    .crumbs__cat::before {
      content: '';
      width: 0.45rem;
      height: 0.45rem;
      border-radius: 2px;
      background: var(--hue);
    }
    .crumbs .tng-icon {
      width: 0.85rem;
      height: 0.85rem;
    }
    .crumbs__here {
      color: var(--tng-text);
      font-weight: 600;
    }
  `,
})
export class Crumbs {
  private readonly router = inject(Router);
  private readonly url = signal(this.router.url.split(/[?#]/)[0]);

  protected readonly current = computed(() => NAV.find((n) => n.link === this.url()) ?? null);
  protected readonly hue = computed(() => CATEGORY_HUE[this.current()?.category ?? ''] ?? '#0369a1');

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.url.set(this.router.url.split(/[?#]/)[0]));
  }
}
