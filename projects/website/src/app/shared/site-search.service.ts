import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { COMPONENTS, EXTRA_API_TAGS, keywordsFor } from '../nav';
import type { SearchHeading } from './search-index.generated';
import { SELECTOR_CLASSES } from './selectors.generated';
import { buildMembers, headingId, rankSearch, SearchComponent, SearchMember } from './site-search';

/** Guide pages that are not component cards but should be found by name. */
const GUIDE_PAGES: SearchComponent[] = [
  { label: 'All components', link: '/components', desc: 'Every component with search and categories.', tags: [], keywords: keywordsFor('/components'), badge: 'Guide' },
  { label: 'Theme designer', link: '/theming', desc: 'Change colours and radius, export tokens for Figma, Tailwind and more.', tags: ['TngTheme'], keywords: 'theme theming brand colour color tokens design tokens figma tailwind export dark mode css variables', badge: 'Guide' },
  { label: 'App shell', link: '/shell', desc: 'Header, sidebar, body, footer and search.', tags: ['tng-app-shell', 'tng-header', 'tng-sidebar'], keywords: keywordsFor('/shell'), badge: 'Guide' },
  { label: 'Installation', link: '/installation', desc: 'npm install and ng add tesserang.', tags: [], keywords: 'install installation ng add schematic setup getting started npm provideTesserang', badge: 'Guide' },
  { label: 'Playground', link: '/playground', desc: 'Edit a template and class and see the result live.', tags: [], keywords: keywordsFor('/playground'), badge: 'Guide' },
];

/** Full-site search: pages, headings inside pages and API members, ranked in that order. */
@Injectable({ providedIn: 'root' })
export class SiteSearch {
  private readonly router = inject(Router);

  /** The text in the header search box. */
  readonly query = signal('');

  private readonly headings = signal<readonly SearchHeading[]>([]);
  /** API members come from the large generated API data, loaded with the heading index on the first search. */
  private readonly membersSignal = signal<readonly SearchMember[]>([]);
  private indexRequested = false;

  private readonly components: SearchComponent[] = [
    ...GUIDE_PAGES,
    ...COMPONENTS.map((c) => ({ label: c.label, link: c.link, desc: c.desc, tags: c.tags, keywords: keywordsFor(c.link, c), badge: c.category })),
  ];

  /** The ranked results for the current query. */
  readonly results = computed(() => {
    const q = this.query().trim();
    if (!q) return [];
    return rankSearch(q, { components: this.components, headings: this.headings(), members: this.membersSignal() as SearchMember[] });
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
