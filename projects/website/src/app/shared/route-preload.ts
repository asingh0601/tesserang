import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { routes } from '../app.routes';

/**
 * Downloads a docs page's code as soon as the visitor shows interest in its link (pointer over, keyboard focus or a touch), so the click
 * itself finds the chunk already in the browser. Without this every first visit to a page waits for its chunks on the click, which on a slow
 * connection feels like a page load from a server. The browser keeps the loaded module, so Angular's own lazy load resolves at once.
 */
@Injectable({ providedIn: 'root' })
export class RoutePreload {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly loaders = new Map<string, () => Promise<unknown>>();
  private readonly started = new Set<string>();

  constructor() {
    for (const r of routes) {
      if (r.loadComponent && typeof r.path === 'string' && r.path !== '**') this.loaders.set(r.path, r.loadComponent as () => Promise<unknown>);
    }
  }

  start(): void {
    if (!this.browser) return;
    const handler = (e: Event) => this.onEvent(e);
    for (const type of ['pointerover', 'focusin', 'touchstart']) document.addEventListener(type, handler, { passive: true, capture: true });
  }

  private onEvent(e: Event): void {
    const el = e.target instanceof Element ? e.target.closest('a[href]') : null;
    if (!el) return;
    const href = el.getAttribute('href') ?? '';
    if (!href.startsWith('/') || href.startsWith('//')) return;
    // the first path segment names the page: /grid, /theming, /components
    const path = href.slice(1).split(/[?#]/)[0].replace(/\/+$/, '');
    this.preload(path);
  }

  preload(path: string): void {
    if (this.started.has(path)) return;
    const load = this.loaders.get(path);
    if (!load) return;
    this.started.add(path);
    load().catch(() => this.started.delete(path));
  }
}
