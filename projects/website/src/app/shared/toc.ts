import { isPlatformBrowser } from '@angular/common';
import { DestroyRef, Component, PLATFORM_ID, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { SiteTranslatePipe, registerEn } from './site-i18n';
import en from './toc.en.json';

registerEn('toc', en);

interface Heading {
  id: string;
  text: string;
  level: number;
}

/** "On this page": the headings of the current docs page, with the one in view highlighted. */
@Component({
  selector: 'web-toc',
  imports: [SiteTranslatePipe],
  template: `
    @if (items().length > 1) {
      <nav class="toc" [attr.aria-label]="'toc.title' | t">
        <p class="toc__title">{{ 'toc.title' | t }}</p>
        <ul>
          @for (h of items(); track h.id) {
            <li [class.is-sub]="h.level === 3">
              <a [href]="'#' + h.id" [class.is-active]="active() === h.id" (click)="go($event, h.id)">{{ h.text }}</a>
            </li>
          }
        </ul>
      </nav>
    }
  `,
  styles: `
    .toc {
      position: sticky;
      top: calc(var(--tng-header-height) + 1.5rem);
      padding-left: 1rem;
      border-left: 1px solid var(--tng-border);
      font-size: 0.8125rem;
    }
    .toc__title {
      margin: 0 0 0.6rem;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--tng-text-muted);
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      margin: 0.1rem 0;
    }
    li.is-sub {
      padding-left: 0.8rem;
    }
    a {
      display: block;
      padding: 0.2rem 0;
      color: var(--tng-text-muted);
      text-decoration: none;
    }
    a:hover {
      color: var(--tng-text);
    }
    a.is-active {
      color: var(--tng-primary);
      font-weight: 600;
    }
  `,
})
export class Toc {
  protected readonly items = signal<Heading[]>([]);
  protected readonly active = signal('');
  private observer?: IntersectionObserver;

  constructor() {
    const destroy = inject(DestroyRef);
    // headings are read from the rendered page, so this only runs in a browser (a prerendered page has no table of contents until it loads)
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.items.set([]);
        // lazy pages render a moment after the navigation ends
        [150, 600].forEach((ms) => setTimeout(() => this.scan(), ms));
      });
    setTimeout(() => this.scan(), 300);
    destroy.onDestroy(() => this.observer?.disconnect());
  }

  protected go(e: Event, id: string): void {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    this.active.set(id);
  }

  private scan(): void {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('.doc h2, .doc [data-toc]'));
    const list: Heading[] = nodes.map((n) => {
      if (!n.id) n.id = (n.firstChild?.textContent ?? n.textContent ?? '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      n.style.scrollMarginTop = '5rem';
      const clone = n.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('.count').forEach((c) => c.remove());
      return { id: n.id, text: (clone.textContent ?? '').trim(), level: n.tagName === 'H2' ? 2 : 3 };
    });
    this.items.set(list);
    this.observer?.disconnect();
    this.observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) this.active.set(visible[0].target.id);
      },
      { rootMargin: '-80px 0px -65% 0px' },
    );
    nodes.forEach((n) => this.observer!.observe(n));
    if (list[0]) this.active.set(list[0].id);
  }
}
