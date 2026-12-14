import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  input,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TngI18n, tngText, tngUid } from 'tesserang';
import { TngNavItem, TngSidebar } from 'tesserang';

/** One entry of the "On this page" outline. */
export interface TngOutlineItem {
  /** Id of the heading element the entry points to. */
  id: string;
  /** Text of the heading. */
  text: string;
  /** Heading level, 1 to 6. */
  level: number;
}

/** A previous or next page link below the content. */
export interface TngDocsLink {
  /** Title of the page. */
  label: string;
  /** Router link of the page. */
  href: string;
  /** Optional small text, for example the section name. */
  hint?: string;
}

/** Lower case, accent free, dash separated slug of a heading text. */
export function tngSlugify(text: string): string {
  return (
    text
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  );
}

/**
 * Lists the headings of `root` that match `selector` (default `h2, h3`) in document order. A heading without an
 * id gets a unique one made from its text, so the outline can link to it.
 */
export function tngBuildOutline(root: ParentNode, selector = 'h2, h3'): TngOutlineItem[] {
  const items: TngOutlineItem[] = [];
  const used = new Set<string>();
  const doc = (root as Node).ownerDocument ?? (root as Document);
  root.querySelectorAll<HTMLElement>('[id]').forEach((e) => used.add(e.id));
  root.querySelectorAll<HTMLElement>(selector).forEach((h) => {
    const text = (h.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (!text) return;
    if (!h.id) {
      const base = tngSlugify(text);
      let id = base;
      let n = 2;
      while (used.has(id) || (doc?.getElementById?.(id) && doc.getElementById(id) !== h)) id = `${base}-${n++}`;
      h.id = id;
      used.add(id);
    }
    const m = /^H([1-6])$/i.exec(h.tagName);
    items.push({ id: h.id, text, level: m ? Number(m[1]) : 2 });
  });
  return items;
}

/**
 * Picks the heading that is current: the last one whose top edge has passed `offset` pixels from the top of the viewport,
 * or the first one when none has. Returns null for an empty list.
 */
export function tngActiveHeading(tops: readonly { id: string; top: number }[], offset: number): string | null {
  if (!tops.length) return null;
  let active = tops[0].id;
  for (const t of tops) {
    if (t.top <= offset + 1) active = t.id;
    else break;
  }
  return active;
}

/**
 * Three pane documentation shell: navigation on the left (the library's sidebar), the page in the middle and an
 * "On this page" outline with scroll spy on the right. Below 80rem the outline and below 64rem the navigation move
 * into drawers. Project the page into the default slot. Use it inside an app that has no other `main` element,
 * or set `landmark="article"`.
 *
 *     <tng-docs-layout [nav]="nav" [prev]="prev" [next]="next"><nav tngBreadcrumb>...</nav><h1>Title</h1>...</tng-docs-layout>
 *
 * @example
 * ```html
 * <tng-docs-layout [nav]="nav" [prev]="prev" [next]="next" outlineSelector="h2, h3">
 *   <tng-breadcrumb tngBreadcrumb [items]="crumbs" />
 *   <h1>Getting started</h1>
 *   <h2>Installation</h2> ...
 *   <h2>Configuration</h2> ...
 * </tng-docs-layout>
 * ```
 */
@Component({
  selector: 'tng-docs-layout',
  imports: [TngSidebar, RouterLink, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './docs-layout.scss',
  host: { class: 'tng-docs' },
  template: `
    <a class="tng-docs__skip" [attr.href]="'#' + uid + '-content'" (click)="skip($event)">{{ txt().skipLabel }}</a>

    <div class="tng-docs__bar">
      <button #navBtn type="button" class="tng-docs__bar-btn tng-docs__bar-btn--nav" aria-haspopup="dialog" [attr.aria-expanded]="drawer() === 'nav'" (click)="openDrawer('nav', navBtn)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>{{ txt().menuLabel }}
      </button>
      <button #outBtn type="button" class="tng-docs__bar-btn tng-docs__bar-btn--outline" aria-haspopup="dialog" [attr.aria-expanded]="drawer() === 'outline'" (click)="openDrawer('outline', outBtn)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M8 12h12M12 18h8" /></svg>{{ txt().outlineTitle }}
      </button>
    </div>

    @if (drawer()) {
      <div class="tng-docs__backdrop" (click)="closeDrawer()"></div>
    }

    <div class="tng-docs__grid">
      <aside
        #navPane
        class="tng-docs__nav"
        [class.is-open]="drawer() === 'nav'"
        [attr.role]="navIsDrawer() ? 'dialog' : null"
        [attr.aria-modal]="navIsDrawer() && drawer() === 'nav' ? 'true' : null"
        [attr.aria-label]="navIsDrawer() ? txt().menuLabel : null"
        [attr.tabindex]="navIsDrawer() ? -1 : null"
        (keydown)="paneKey($event, 'nav')"
      >
        <button type="button" class="tng-docs__close" [attr.aria-label]="txt().closeLabel" (click)="closeDrawer()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        @if (nav().length) {
          <tng-sidebar [items]="nav()" [label]="txt().navLabel" />
        }
        <ng-content select="[tngNav]" />
      </aside>

      <div class="tng-docs__main">
        <div class="tng-docs__crumbs"><ng-content select="[tngBreadcrumb]" /></div>
        <ng-template #body><ng-content /></ng-template>
        @if (landmark() === 'article') {
          <article #content class="tng-docs__content" [attr.id]="uid + '-content'" tabindex="-1"><ng-container *ngTemplateOutlet="body" /></article>
        } @else {
          <main #content class="tng-docs__content" [attr.id]="uid + '-content'" tabindex="-1"><ng-container *ngTemplateOutlet="body" /></main>
        }
        @if (prev() || next()) {
          <nav class="tng-docs__pager" [attr.aria-label]="txt().pagerLabel">
            @if (prev(); as p) {
              <a class="tng-docs__page tng-docs__page--prev" [routerLink]="p.href" rel="prev">
                <span class="tng-docs__page-dir">{{ txt().prevLabel }}</span>
                <span class="tng-docs__page-title">{{ p.label }}</span>
                @if (p.hint) {
                  <span class="tng-docs__page-hint">{{ p.hint }}</span>
                }
              </a>
            } @else {
              <span></span>
            }
            @if (next(); as n) {
              <a class="tng-docs__page tng-docs__page--next" [routerLink]="n.href" rel="next">
                <span class="tng-docs__page-dir">{{ txt().nextLabel }}</span>
                <span class="tng-docs__page-title">{{ n.label }}</span>
                @if (n.hint) {
                  <span class="tng-docs__page-hint">{{ n.hint }}</span>
                }
              </a>
            }
          </nav>
        }
      </div>

      <aside
        #outPane
        class="tng-docs__outline"
        [class.is-open]="drawer() === 'outline'"
        [class.is-empty]="!outline().length"
        [attr.role]="outlineIsDrawer() ? 'dialog' : null"
        [attr.aria-modal]="outlineIsDrawer() && drawer() === 'outline' ? 'true' : null"
        [attr.aria-label]="outlineIsDrawer() ? txt().outlineTitle : null"
        [attr.tabindex]="outlineIsDrawer() ? -1 : null"
        (keydown)="paneKey($event, 'outline')"
      >
        <button type="button" class="tng-docs__close" [attr.aria-label]="txt().closeLabel" (click)="closeDrawer()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        @if (outline().length) {
          <nav class="tng-docs__toc" [attr.aria-labelledby]="uid + '-toc'">
            <h2 class="tng-docs__toc-title" [attr.id]="uid + '-toc'">{{ txt().outlineTitle }}</h2>
            <ul>
              @for (o of outline(); track o.id) {
                <li [class]="'tng-docs__toc-item tng-docs__toc-item--l' + o.level">
                  <a [attr.href]="'#' + o.id" [class.is-active]="o.id === active()" [attr.aria-current]="o.id === active() ? 'location' : null" (click)="goTo($event, o.id)">{{ o.text }}</a>
                </li>
              }
            </ul>
          </nav>
        }
      </aside>
    </div>
  `,
})
export class TngDocsLayout {
  protected readonly uid = tngUid('tng-docs');
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  /** Entries of the left navigation (the library's sidebar). Leave empty and use `[tngNav]` for your own. */
  readonly nav = input<TngNavItem[]>([]);
  /** Accessible name of the navigation. */
  readonly navLabel = input('Documentation');
  /** CSS selector of the headings that make up the outline. */
  readonly outlineSelector = input('h2, h3');
  /** Title of the outline, also the label of its drawer button. */
  readonly outlineTitle = input('On this page');
  /** Pixels kept free above a heading after scrolling to it, for a sticky header. */
  readonly scrollOffset = input(80);
  /** The previous page. */
  readonly prev = input<TngDocsLink | null>(null);
  /** The next page. */
  readonly next = input<TngDocsLink | null>(null);
  /** Small text above the previous page title. */
  readonly prevLabel = input('Previous');
  /** Small text above the next page title. */
  readonly nextLabel = input('Next');
  /** Accessible name of the previous and next links. */
  readonly pagerLabel = input('Pagination');
  /** Text of the skip link. */
  readonly skipLabel = input('Skip to content');
  /** Label of the navigation drawer button. */
  readonly menuLabel = input('Menu');
  /** Label of the drawer close buttons. */
  readonly closeLabel = input('Close');
  /** Element that wraps the page: `main` or, when the app already has a main, `article`. */
  readonly landmark = input<'main' | 'article'>('main');

  private readonly i18n = inject(TngI18n);

  /** The texts shown, each from its input or the translation layer. */
  protected readonly txt = computed(() => {
    const i = this.i18n;
    return {
      navLabel: tngText(i, 'tng.docsLayout.navLabel', this.navLabel(), 'Documentation'),
      outlineTitle: tngText(i, 'tng.docsLayout.outlineTitle', this.outlineTitle(), 'On this page'),
      prevLabel: tngText(i, 'tng.docsLayout.prevLabel', this.prevLabel(), 'Previous'),
      nextLabel: tngText(i, 'tng.docsLayout.nextLabel', this.nextLabel(), 'Next'),
      pagerLabel: tngText(i, 'tng.docsLayout.pagerLabel', this.pagerLabel(), 'Pagination'),
      skipLabel: tngText(i, 'tng.docsLayout.skipLabel', this.skipLabel(), 'Skip to content'),
      menuLabel: tngText(i, 'tng.docsLayout.menuLabel', this.menuLabel(), 'Menu'),
      closeLabel: tngText(i, 'tng.docsLayout.closeLabel', this.closeLabel(), 'Close'),
    };
  });
  private readonly contentRef = viewChild<ElementRef<HTMLElement>>('content');
  private readonly navPane = viewChild<ElementRef<HTMLElement>>('navPane');
  private readonly outPane = viewChild<ElementRef<HTMLElement>>('outPane');

  /** The headings of the page. */
  protected readonly outline = signal<TngOutlineItem[]>([]);
  /** Id of the heading being read. */
  protected readonly active = signal<string | null>(null);
  /** Which drawer is open. */
  protected readonly drawer = signal<'nav' | 'outline' | null>(null);
  private readonly width = signal(Infinity);
  protected readonly navIsDrawer = computed(() => this.width() < 1024);
  protected readonly outlineIsDrawer = computed(() => this.width() < 1280);

  private readonly reduced = signal(false);
  private opener: HTMLElement | null = null;
  private observer: IntersectionObserver | null = null;

  constructor() {
    afterNextRender(() => {
      const win = this.doc.defaultView;
      if (!win) return;
      const onResize = () => {
        this.width.set(win.innerWidth);
        if (this.drawer() === 'nav' && !this.navIsDrawer()) this.drawer.set(null);
        if (this.drawer() === 'outline' && !this.outlineIsDrawer()) this.drawer.set(null);
      };
      onResize();
      win.addEventListener('resize', onResize);
      this.destroyRef.onDestroy(() => win.removeEventListener('resize', onResize));

      const mq = win.matchMedia?.('(prefers-reduced-motion: reduce)');
      if (mq) {
        this.reduced.set(mq.matches);
        const fn = () => this.reduced.set(mq.matches);
        mq.addEventListener('change', fn);
        this.destroyRef.onDestroy(() => mq.removeEventListener('change', fn));
      }

      let raf = 0;
      const schedule = () => {
        win.cancelAnimationFrame(raf);
        raf = win.requestAnimationFrame(() => this.refresh());
      };
      const content = this.contentRef()?.nativeElement;
      if (content && typeof win.MutationObserver === 'function') {
        const mo = new win.MutationObserver(schedule);
        mo.observe(content, { childList: true, subtree: true, characterData: true });
        this.destroyRef.onDestroy(() => mo.disconnect());
      }
      const onScroll = () => this.updateActive();
      win.addEventListener('scroll', onScroll, { passive: true });
      this.destroyRef.onDestroy(() => {
        win.removeEventListener('scroll', onScroll);
        win.cancelAnimationFrame(raf);
        this.observer?.disconnect();
      });
      this.refresh();
      // a hash in the address points at a heading whose id exists only now
      const id = decodeURIComponent(win.location.hash.replace(/^#/, ''));
      if (id) win.setTimeout(() => this.doc.getElementById(id)?.scrollIntoView({ block: 'start' }), 0);
    });
  }

  /** Rebuilds the outline from the current page and restarts the scroll spy. */
  refresh(): void {
    const content = this.contentRef()?.nativeElement;
    if (!content) return;
    const next = tngBuildOutline(content, this.outlineSelector());
    const cur = this.outline();
    if (next.length !== cur.length || next.some((n, i) => n.id !== cur[i].id || n.text !== cur[i].text)) this.outline.set(next);
    this.observe(content);
    this.updateActive();
  }

  private observe(content: HTMLElement): void {
    const win = this.doc.defaultView;
    this.observer?.disconnect();
    this.observer = null;
    if (!win || typeof win.IntersectionObserver !== 'function') return;
    this.observer = new win.IntersectionObserver(() => this.updateActive(), {
      rootMargin: `-${this.scrollOffset()}px 0px -55% 0px`,
      threshold: [0, 1],
    });
    for (const o of this.outline()) {
      const el = this.doc.getElementById(o.id);
      if (el && content.contains(el)) this.observer.observe(el);
    }
  }

  private updateActive(): void {
    const win = this.doc.defaultView;
    const list = this.outline();
    if (!win || !list.length) {
      this.active.set(null);
      return;
    }
    const tops = list.flatMap((o) => {
      const el = this.doc.getElementById(o.id);
      return el ? [{ id: o.id, top: el.getBoundingClientRect().top }] : [];
    });
    const atBottom = win.innerHeight + win.scrollY >= this.doc.documentElement.scrollHeight - 2 && win.scrollY > 0;
    const id = atBottom && tops.length ? tops[tops.length - 1].id : tngActiveHeading(tops, this.scrollOffset() + 8);
    if (id !== this.active()) this.active.set(id);
  }

  /** Scrolls to a heading, moves focus to it and puts it into the address hash. */
  protected goTo(e: Event, id: string): void {
    e.preventDefault();
    const win = this.doc.defaultView;
    const el = this.doc.getElementById(id);
    this.drawer.set(null);
    if (!win || !el) return;
    const top = el.getBoundingClientRect().top + win.scrollY - this.scrollOffset();
    win.scrollTo({ top: Math.max(0, top), behavior: this.reduced() ? 'auto' : 'smooth' });
    win.history.replaceState(win.history.state, '', win.location.pathname + win.location.search + '#' + id);
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
    this.active.set(id);
  }

  protected skip(e: Event): void {
    e.preventDefault();
    this.contentRef()?.nativeElement.focus();
    this.contentRef()?.nativeElement.scrollIntoView({ block: 'start' });
  }

  protected openDrawer(which: 'nav' | 'outline', opener: HTMLElement): void {
    this.opener = opener;
    this.drawer.set(which);
    const pane = which === 'nav' ? this.navPane() : this.outPane();
    // focus moves into the drawer once it is visible
    this.doc.defaultView?.setTimeout(() => pane?.nativeElement.querySelector<HTMLElement>('.tng-docs__close')?.focus(), 30);
  }

  /** Closes an open drawer and returns focus to the button that opened it. */
  closeDrawer(): void {
    if (!this.drawer()) return;
    this.drawer.set(null);
    this.opener?.focus();
  }

  protected paneKey(e: KeyboardEvent, which: 'nav' | 'outline'): void {
    if (this.drawer() !== which) return;
    if (e.key === 'Escape') {
      e.stopPropagation();
      this.closeDrawer();
      return;
    }
    if (e.key !== 'Tab') return;
    const pane = (which === 'nav' ? this.navPane() : this.outPane())?.nativeElement;
    if (!pane) return;
    const f = [...pane.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    const cur = this.doc.activeElement;
    if (e.shiftKey && (cur === first || cur === pane)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && cur === last) {
      e.preventDefault();
      first.focus();
    }
  }
}
