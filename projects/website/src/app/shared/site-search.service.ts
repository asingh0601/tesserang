import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { COMPONENTS, EXTRA_API_TAGS, categoryKey, keywordsFor, navDescKey, navLabelKey } from '../nav';
import { SiteI18n, registerEn } from './site-i18n';
import en from './site-search.en.json';
import type { SearchHeading } from './search-index.generated';
import { SELECTOR_CLASSES } from './selectors.generated';
import { buildMembers, headingId, rankSearch, SearchComponent, SearchLabels, SearchMember } from './site-search';

registerEn('siteSearch', en);

/** Guide pages that are not component cards but should be found by name (texts under `siteSearch.guide.<id>`). */
const GUIDE_PAGES: (Omit<SearchComponent, 'label' | 'desc' | 'badge'> & { id: string })[] = [
  { id: 'components', link: '/components', tags: [], keywords: keywordsFor('/components') },
  { id: 'variants', link: '/variants', tags: [], keywords: 'variants states tag message card avatar tabs lazy select button badge table bare sticky choice cards clearable checkbox switch' },
  { id: 'layout', link: '/layout', tags: [], keywords: 'layout grid container row col stack cluster spacing utilities bootstrap migrate tone tokens shadow' },
  { id: 'theming', link: '/theming', tags: ['TngTheme'], keywords: 'theme theming brand colour color tokens design tokens figma tailwind export dark mode css variables' },
  { id: 'shell', link: '/shell', tags: ['tng-app-shell', 'tng-header', 'tng-sidebar'], keywords: keywordsFor('/shell') },
  { id: 'installation', link: '/installation', tags: [], keywords: 'install installation ng add schematic setup getting started npm provideTesserang' },
  { id: 'playground', link: '/playground', tags: [], keywords: keywordsFor('/playground') },
];

/** Full-site search: pages, headings inside pages and API members, ranked in that order. */
@Injectable({ providedIn: 'root' })
export class SiteSearch {
  private readonly router = inject(Router);
  private readonly site = inject(SiteI18n);

  /** The text in the header search box. */
  readonly query = signal('');

  private readonly headings = signal<readonly SearchHeading[]>([]);
  /** API members come from the large generated API data, loaded with the heading index on the first search. */
  private readonly membersSignal = signal<readonly SearchMember[]>([]);
  private indexRequested = false;

  /** Pages in the active language; the English name and category stay in the keywords so English queries keep matching. */
  private readonly components = computed<SearchComponent[]>(() => {
    const t = (k: string) => this.site.t(k);
    return [
      ...GUIDE_PAGES.map((g) => ({
        label: t(`siteSearch.guide.${g.id}.label`),
        link: g.link,
        desc: t(`siteSearch.guide.${g.id}.desc`),
        tags: g.tags,
        keywords: `${g.keywords ?? ''} ${(en.guide as unknown as Record<string, { label: string }>)[g.id].label}`.trim(),
        badge: t('siteSearch.guide.badge'),
      })),
      ...COMPONENTS.map((c) => ({
        label: t(navLabelKey(c.link)),
        link: c.link,
        desc: t(navDescKey(c.link)),
        tags: c.tags,
        keywords: `${keywordsFor(c.link, c)} ${c.label} ${c.category}`,
        badge: t(categoryKey(c.category)),
      })),
    ];
  });

  private readonly labels = computed<SearchLabels>(() => {
    const t = (k: string) => this.site.t(`siteSearch.${k}`);
    return {
      demo: t('demo'),
      section: t('section'),
      api: t('api'),
      kinds: { input: t('kinds.input'), model: t('kinds.model'), output: t('kinds.output'), slot: t('kinds.slot'), method: t('kinds.method') },
    };
  });

  /** The ranked results for the current query. */
  readonly results = computed(() => {
    const q = this.query().trim();
    if (!q) return [];
    return rankSearch(q, { components: this.components(), headings: this.headings(), members: this.membersSignal() as SearchMember[], labels: this.labels() });
  });

  constructor() {
    // the heading index is a separate chunk, fetched the first time somebody searches
    effect(() => {
      if (this.query().trim() && !this.indexRequested) {
        this.indexRequested = true;
        void import('./search-index.generated').then((m) => this.headings.set(m.SEARCH_INDEX));
        void import('./api.generated').then((m) => this.membersSignal.set(buildMembers(m.API, COMPONENTS, SELECTOR_CLASSES, EXTRA_API_TAGS)));
      }
    });
    this.router.events.subscribe((e) => {
      if (e instanceof NavigationEnd) this.scrollToFragment(this.router.parseUrl(e.urlAfterRedirects).fragment);
    });
  }

  /** Scrolls to a heading, demo or API member named by the URL fragment; lazy pages render a moment late, so it retries. */
  scrollToFragment(fragment: string | null | undefined): void {
    if (!fragment || fragment.startsWith('code=') || typeof document === 'undefined') return; // a shared playground link is not a heading
    let tries = 0;
    const attempt = () => {
      if (this.reveal(fragment) || ++tries > 12) return;
      setTimeout(attempt, 150);
    };
    setTimeout(attempt, 60);
  }

  private reveal(fragment: string): boolean {
    const doc = document;
    let target: HTMLElement | null = null;
    const member = /^api-(.+?)--(.+)$/.exec(fragment);
    if (member) {
      const box = doc.getElementById(`api-${member[1]}`);
      if (!box) return false;
      if (box instanceof HTMLDetailsElement) box.open = true;
      const wanted = member[2].toLowerCase();
      target =
        Array.from(box.querySelectorAll<HTMLElement>('tbody tr')).find((tr) => {
          const name = (tr.querySelector('td code')?.textContent ?? '').replace(/[[\]()]/g, '').trim().toLowerCase();
          return name === wanted;
        }) ?? box;
    } else {
      target =
        doc.getElementById(fragment) ??
        Array.from(doc.querySelectorAll<HTMLElement>('.doc h1, .doc h2, .doc h3, .doc [data-toc]')).find((h) => headingId((h.firstChild?.textContent ?? h.textContent ?? '').trim()) === fragment || headingId((h.textContent ?? '').trim()) === fragment) ??
        null;
    }
    if (!target) return false;
    target.style.scrollMarginTop = '5rem';
    target.scrollIntoView({ block: 'start', behavior: 'auto' });
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && typeof target.animate === 'function') {
      target.animate([{ backgroundColor: 'color-mix(in srgb, var(--tng-primary) 22%, transparent)' }, { backgroundColor: 'transparent' }], { duration: 1600, easing: 'ease-out' });
    }
    return true;
  }
}
