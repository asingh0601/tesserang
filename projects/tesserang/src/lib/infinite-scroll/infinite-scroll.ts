import {
  afterNextRender,
  booleanAttribute,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  numberAttribute,
  output,
  PLATFORM_ID,
  untracked,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';

export type TngInfiniteDirection = 'down' | 'up';
export type TngInfiniteTarget = 'self' | 'window';

/** How far a scroll area is scrolled: what `tngNearEnd` needs. */
export interface TngScrollMetrics {
  /** Distance scrolled from the top. */
  scrollTop: number;
  /** Visible height. */
  clientHeight: number;
  /** Total content height. */
  scrollHeight: number;
}

/**
 * Whether the visible area is within `threshold` px of the end of the content. Going `down` the end is the bottom;
 * going `up` (chat style) it is the top.
 */
export function tngNearEnd(m: TngScrollMetrics, threshold: number, direction: TngInfiniteDirection = 'down'): boolean {
  if (direction === 'up') return m.scrollTop <= threshold;
  return m.scrollHeight - m.scrollTop - m.clientHeight <= threshold;
}

/**
 * The scroll position to set after items were added above the viewport, so the content the user was reading stays put.
 * When the browser already moved the scroll position itself (scroll anchoring) its position is kept.
 */
export function tngRestoreScrollTop(before: { top: number; height: number }, afterTop: number, afterHeight: number): number {
  if (afterTop !== before.top) return afterTop;
  return before.top + Math.max(0, afterHeight - before.height);
}

/**
 * Emits `loadMore` when the user scrolls within `threshold` px of the end of a scroll container (or of the page with
 * `target="window"`). It watches a 1px sentinel with an `IntersectionObserver` and falls back to scroll events where that
 * is missing. Bind `loading` while your request runs: no second event is sent until it ends. Set `disabled` when there is
 * nothing more to load. With `direction="up"` (chat style) the scroll position is kept when older items are added above.
 *
 * @example
 * ```html
 * <div tngInfiniteScroll style="height: 320px; overflow: auto" [loading]="loading()" [disabled]="done()" (loadMore)="loadNext()">...rows...</div>
 * ```
 */
@Directive({ selector: '[tngInfiniteScroll]', exportAs: 'tngInfiniteScroll' })
export class TngInfiniteScroll {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Distance in px from the end at which `loadMore` fires. */
  readonly threshold = input(200, { transform: numberAttribute });
  /** Set while the next page loads; no event is sent until it is false again. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Stops all events, for example when the last page has loaded. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** `down` loads when the bottom is near; `up` when the top is near and keeps the scroll position when items are prepended. */
  readonly direction = input<TngInfiniteDirection>('down');
  /** `self` watches the element as a scroll container; `window` watches the page scroll with this element as the list. */
  readonly target = input<TngInfiniteTarget>('self');

  /** Emits when the end is near and nothing is loading. */
  readonly loadMore = output<void>();

  private locked = false;
  private sawLoading = false;
  private lockHeight = 0;
  private snapshot: { top: number; height: number } | null = null;
  private refresh: (() => void) | null = null;

  constructor() {
    const destroy = inject(DestroyRef);
    effect((onCleanup) => {
      const target = this.target();
      const direction = this.direction();
      const off = this.disabled();
      if (!this.browser || off) return;
      const stop = untracked(() => this.attach(target, direction));
      onCleanup(stop);
    });
    effect(() => {
      const loading = this.loading();
      untracked(() => {
        if (loading) this.sawLoading = true;
        else if (this.sawLoading) {
          this.sawLoading = false;
          this.locked = false;
          afterNextRender(() => this.afterLoad(), { injector: this.injector });
        }
      });
    });
    destroy.onDestroy(() => (this.refresh = null));
  }

  private scroller(): HTMLElement {
    return this.target() === 'window' ? ((this.doc.scrollingElement as HTMLElement) ?? this.doc.documentElement) : this.host;
  }

  /** The metrics used to decide; for the page the host's own box counts, so a footer below the list does not matter. */
  private metrics(): TngScrollMetrics {
    if (this.target() === 'window') {
      const view = this.doc.defaultView;
      const rect = this.host.getBoundingClientRect();
      return { scrollTop: -rect.top, clientHeight: view?.innerHeight ?? 0, scrollHeight: rect.height };
    }
    const h = this.host;
    return { scrollTop: h.scrollTop, clientHeight: h.clientHeight, scrollHeight: h.scrollHeight };
  }

  private attach(target: TngInfiniteTarget, direction: TngInfiniteDirection): () => void {
    const host = this.host;
    const view = this.doc.defaultView;
    this.locked = false;
    this.sawLoading = false;

    const sentinel = this.doc.createElement('div');
    sentinel.setAttribute('aria-hidden', 'true');
    sentinel.setAttribute('data-tng-sentinel', '');
    sentinel.style.cssText = 'height:1px;width:1px;flex:none;grid-column:1/-1;pointer-events:none;visibility:hidden;';
    const place = () => {
      if (direction === 'up') host.insertBefore(sentinel, host.firstChild);
      else host.appendChild(sentinel);
    };
    place();

    const cleanups: (() => void)[] = [() => sentinel.remove()];
    const check = () => {
      if (tngNearEnd(this.metrics(), this.threshold(), direction)) this.maybeLoad(direction);
    };

    const IO = view?.IntersectionObserver;
    if (IO) {
      const t = Math.max(0, this.threshold());
      const io = new IO(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) this.maybeLoad(direction);
        },
        {
          root: target === 'window' ? null : host,
          rootMargin: direction === 'up' ? `${t}px 0px 0px 0px` : `0px 0px ${t}px 0px`,
        },
      );
      io.observe(sentinel);
      cleanups.push(() => io.disconnect());
      this.refresh = () => {
        place();
        io.unobserve(sentinel);
        io.observe(sentinel);
      };
    } else {
      const source: EventTarget = target === 'window' && view ? view : host;
      source.addEventListener('scroll', check, { passive: true });
      view?.addEventListener('resize', check, { passive: true });
      cleanups.push(() => {
        source.removeEventListener('scroll', check);
        view?.removeEventListener('resize', check);
      });
      this.refresh = () => {
        place();
        check();
      };
      check();
    }
    return () => {
      for (const c of cleanups) c();
      this.refresh = null;
    };
  }

  private maybeLoad(direction: TngInfiniteDirection): void {
    if (this.loading() || this.disabled()) return;
    if (this.locked) {
      // a consumer that does not bind `loading`: unlock once the content has grown
      if (this.metrics().scrollHeight === this.lockHeight) return;
      this.locked = false;
    }
    this.locked = true;
    this.lockHeight = this.metrics().scrollHeight;
    if (direction === 'up') {
      const s = this.scroller();
      this.snapshot = { top: s.scrollTop, height: s.scrollHeight };
    }
    this.loadMore.emit();
  }

  private afterLoad(): void {
    const snap = this.snapshot;
    this.snapshot = null;
    if (snap && this.direction() === 'up') {
      const s = this.scroller();
      const next = tngRestoreScrollTop(snap, s.scrollTop, s.scrollHeight);
      if (next !== s.scrollTop) s.scrollTop = next;
    }
    this.refresh?.();
  }
}
