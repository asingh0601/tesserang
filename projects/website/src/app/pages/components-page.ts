import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TngIcon } from 'tesserang';
import { CATEGORIES, COMPONENTS, CATEGORY_HUE, categoryKey, navDescKey, navLabelKey } from '../nav';
import { SiteI18n, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './components-page.en.json';

registerEn('components', en);

@Component({
  imports: [RouterLink, TngIcon, SiteTranslatePipe],
  template: `
    <h1>{{ 'components.title' | t }}</h1>
    <p class="lead">{{ 'components.lead' | t: { total: total } }}</p>

    <label class="find">
      <tng-icon name="search" />
      <input
        type="search"
        [placeholder]="'components.search.placeholder' | t"
        [attr.aria-label]="'components.search.label' | t"
        [value]="query()"
        (input)="query.set($any($event.target).value)"
      />
      @if (query()) {
        <span class="find__count">{{ 'components.search.found' | t: { count: count() } }}</span>
      }
    </label>

    @for (g of groups(); track g.name) {
      <h2>{{ categoryKey(g.name) | t }} <span class="count">{{ g.items.length }}</span></h2>
      <div class="cards">
        @for (c of g.items; track c.link) {
          <a class="card" [routerLink]="c.link" [style.--hue]="hue(g.name)">
            <span class="card__title">{{ labelKey(c.link) | t }}</span>
            <span class="card__desc">{{ descKey(c.link) | t }}</span>
            <span class="card__tags">
              @for (t of c.tags; track t) {
                <code>{{ t }}</code>
              }
            </span>
          </a>
        }
      </div>
    } @empty {
      <p class="muted empty">{{ 'components.search.none' | t: { query: query() } }}</p>
    }
  `,
  styles: `
    .find {
      display: flex; align-items: center; gap: 0.6rem; max-width: 32rem; margin: 1.25rem 0 0.5rem; padding: 0 0.9rem; height: 2.9rem;
      background: var(--tng-surface); border: 1px solid var(--tng-border-strong); border-radius: 12px; color: var(--tng-text-muted);
      transition: border-color 140ms, box-shadow 140ms;
    }
    .find:focus-within { border-color: var(--tng-primary); box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    .find input { flex: 1; min-width: 0; border: 0; outline: none; background: none; color: var(--tng-text); font: inherit; }
    .find input::placeholder { color: var(--tng-text-muted); }
    .find__count { font-size: 0.8rem; white-space: nowrap; }
    .empty { padding: 2rem 0; }
    .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(15.5rem, 1fr)); gap: 0.9rem; margin: 1rem 0 2rem; }
    .card {
      display: flex; flex-direction: column; gap: 0.45rem; padding: 1.1rem 1.15rem; text-decoration: none; color: var(--tng-text);
      background: var(--tng-surface); border: 1px solid var(--tng-border); border-radius: 14px;
      transition: border-color 140ms, box-shadow 140ms, transform 140ms;
    }
    .card { position: relative; overflow: hidden; }
    .card::before { content: ''; position: absolute; inset: 0 0 auto; height: 3px; background: var(--hue); opacity: 0.85; }
    .count { margin-left: 0.15rem; padding: 0.05rem 0.55rem; border-radius: 999px; background: var(--tng-surface-raised); color: var(--tng-text-muted); font-size: 0.75rem; font-weight: 600; }
    .card:hover { border-color: color-mix(in srgb, var(--tng-primary) 55%, var(--tng-border)); box-shadow: 0 10px 28px -14px color-mix(in srgb, var(--tng-primary) 45%, transparent); transform: translateY(-2px); }
    .card:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    .card__title { font-weight: 600; font-size: 1rem; letter-spacing: -0.01em; }
    .card__desc { color: var(--tng-text-muted); font-size: 0.925rem; line-height: 1.5; flex: 1; }
    .card__tags { display: flex; flex-wrap: wrap; gap: 0.3rem; margin-top: 0.25rem; }
    .card__tags code { font-size: 0.775rem; padding: 0.1rem 0.4rem; }
    @media (prefers-reduced-motion: reduce) { .card { transition: none; transform: none !important; } }
  `,
})
export class ComponentsPage {
  private readonly site = inject(SiteI18n);
  protected readonly categoryKey = categoryKey;
  protected readonly labelKey = navLabelKey;
  protected readonly descKey = navDescKey;
  protected readonly total = COMPONENTS.length;
  protected hue(name: string): string {
    return CATEGORY_HUE[name] ?? '#0369a1';
  }
  protected readonly query = signal('');

  protected readonly groups = computed(() => {
    const q = this.query().trim().toLowerCase();
    const match = (c: (typeof COMPONENTS)[number]) =>
      !q ||
      [c.label, c.desc, c.category, this.site.t(navLabelKey(c.link)), this.site.t(navDescKey(c.link)), this.site.t(categoryKey(c.category)), ...c.tags].some((s) =>
        s.toLowerCase().includes(q),
      );
    return CATEGORIES.map((name) => ({ name, items: COMPONENTS.filter((c) => c.category === name && match(c)) })).filter((g) => g.items.length);
  });
  protected readonly count = computed(() => this.groups().reduce((n, g) => n + g.items.length, 0));
}
