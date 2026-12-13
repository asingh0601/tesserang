import { Component, computed, signal } from '@angular/core';
import { TngSavedView, TngSavedViews, TngSavedViewsStore } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './saved-views-page.en.json';

registerEn('saved-views', en);

interface Product {
  name: string;
  category: string;
  price: number;
}

interface ListState {
  search: string;
  category: string;
  sort: 'name' | 'price';
}

const PRODUCTS: Product[] = [
  { name: 'Desk lamp', category: 'Home', price: 34 },
  { name: 'Notebook', category: 'Office', price: 6 },
  { name: 'Backpack', category: 'Travel', price: 58 },
  { name: 'Water bottle', category: 'Outdoor', price: 18 },
  { name: 'Headphones', category: 'Audio', price: 89 },
  { name: 'Keyboard', category: 'Office', price: 72 },
  { name: 'Tent', category: 'Outdoor', price: 140 },
  { name: 'Speaker', category: 'Audio', price: 64 },
  { name: 'Suitcase', category: 'Travel', price: 120 },
  { name: 'Plant pot', category: 'Home', price: 12 },
];

const CATEGORIES = ['All', 'Home', 'Office', 'Travel', 'Outdoor', 'Audio'];

@Component({
  imports: [TngSavedViews, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'saved-views.title' | t }}</h1>
    <p class="lead" [tHtml]="'saved-views.lead'"></p>

    <web-demo [title]="'saved-views.demos.list.title' | t"[code]="listCode" [ts]="listTs">
      <div class="wide">
        <div class="bar">
          <tng-saved-views [state]="state()" [defaultState]="defaultState" storageKey="tng-demo-product-views" allowShared (viewApplied)="apply($event)" (viewReset)="set($any($event))" />
          <input class="search" type="search" aria-label="Search products" placeholder="Search products" [value]="search()" (input)="search.set($any($event.target).value)" />
        </div>
        <div class="bar" role="group" aria-label="Category">
          @for (c of categories; track c) {
            <button type="button" class="chip" [class.is-on]="category() === c" [attr.aria-pressed]="category() === c" (click)="category.set(c)">{{ c }}</button>
          }
          <button type="button" class="chip chip--sort" (click)="sort.set(sort() === 'name' ? 'price' : 'name')">Sort by {{ sort() }}</button>
        </div>
        <ul class="list">
          @for (p of shown(); track p.name) {
            <li><span>{{ p.name }}</span><span class="muted">{{ p.category }} · {{ '$' + p.price }}</span></li>
          } @empty {
            <li class="muted">No products match.</li>
          }
        </ul>
        <p class="muted">{{ 'saved-views.demos.list.note' | t }}</p>
      </div>
    </web-demo>

    <web-demo [title]="'saved-views.demos.server.title' | t"[code]="storeCode" [ts]="storeTs">
      <div class="wide">
        <tng-saved-views [state]="state()" [defaultState]="defaultState" [store]="fakeServer" [labels]="{ views: 'Team views', menu: 'Team views' }" allowShared (viewApplied)="apply($event)" (viewReset)="set($any($event))" />
        <p class="muted" aria-live="polite">{{ 'saved-views.demos.server.pretend' | t }} {{ serverLog() }}</p>
      </div>
    </web-demo>

    <h2>{{ 'saved-views.persistence.heading' | t }}</h2>
    <p class="lead" [tHtml]="'saved-views.persistence.text'"></p>

    <h2>{{ 'saved-views.a11y.heading' | t }}</h2>
    <ul class="notes">
      <li [tHtml]="'saved-views.a11y.menu'"></li>
      <li>{{ 'saved-views.a11y.keys' | t }}</li>
      <li [tHtml]="'saved-views.a11y.dialog'"></li>
      <li>{{ 'saved-views.a11y.live' | t }}</li>
      <li [tHtml]="'saved-views.a11y.labels'"></li>
    </ul>
  `,
  styles: `
    .wide { width: 100%; min-width: 0; }
    .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin-bottom: 0.75rem; }
    .search { flex: 1 1 10rem; min-width: 0; min-height: var(--tng-control-height); padding: 0 0.7rem; border: 1px solid var(--tng-border-strong); border-radius: var(--tng-radius); background: var(--tng-surface); color: var(--tng-text); font: inherit; }
    .search:focus { outline: none; border-color: var(--tng-primary); box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    .chip { padding: 0.3rem 0.8rem; border: 1px solid var(--tng-border); border-radius: 999px; background: var(--tng-surface); color: var(--tng-text); font: inherit; font-size: 0.85rem; cursor: pointer; }
    .chip.is-on { border-color: var(--tng-primary); background: color-mix(in srgb, var(--tng-primary) 14%, var(--tng-surface)); font-weight: 600; }
    .chip--sort { margin-inline-start: auto; text-transform: capitalize; }
    .chip:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    .list { list-style: none; margin: 0; padding: 0; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface); }
    .list li { display: flex; justify-content: space-between; gap: 1rem; padding: 0.55rem 0.8rem; border-bottom: 1px solid var(--tng-border); }
    .list li:last-child { border-bottom: 0; }
    .lead, .muted { color: var(--tng-text-muted); }
    .muted { font-size: 0.85rem; }
    p.muted { margin: 0.6rem 0 0; }
    .notes { color: var(--tng-text-muted); line-height: 1.6; }
  `,
})
export class SavedViewsPage {
  protected readonly categories = CATEGORIES;
  protected readonly search = signal('');
  protected readonly category = signal('All');
  protected readonly sort = signal<'name' | 'price'>('name');
  protected readonly defaultState: ListState = { search: '', category: 'All', sort: 'name' };

  protected readonly state = computed<ListState>(() => ({ search: this.search(), category: this.category(), sort: this.sort() }));
  protected readonly shown = computed(() => {
    const q = this.search().trim().toLowerCase();
    const c = this.category();
    const list = PRODUCTS.filter((p) => (c === 'All' || p.category === c) && (!q || p.name.toLowerCase().includes(q)));
    return [...list].sort((a, b) => (this.sort() === 'price' ? a.price - b.price : a.name.localeCompare(b.name)));
  });

  protected apply(view: TngSavedView): void {
    this.set(view.state as ListState);
  }
  protected set(s: ListState): void {
    this.search.set(s.search ?? '');
    this.category.set(s.category ?? 'All');
    this.sort.set(s.sort ?? 'name');
  }

  // a pretend server with a 400 ms round trip
  private serverViews: TngSavedView[] = [
    { id: 'srv-1', name: 'Cheap first', state: { search: '', category: 'All', sort: 'price' }, shared: true, isDefault: false },
    { id: 'srv-2', name: 'Audio gear', state: { search: '', category: 'Audio', sort: 'name' }, shared: true },
  ];
  protected readonly serverLog = signal('nothing requested yet');
  protected readonly fakeServer: TngSavedViewsStore = {
    get: () =>
      new Promise((resolve) =>
        setTimeout(() => {
          this.serverLog.set(`loaded ${this.serverViews.length} views`);
          resolve(this.serverViews);
        }, 400),
      ),
    set: (views) =>
      new Promise<void>((resolve) =>
        setTimeout(() => {
          this.serverViews = views;
          this.serverLog.set(`saved ${views.length} views`);
          resolve();
        }, 400),
      ),
  };

  protected readonly listCode = `<tng-saved-views
  [state]="state()"
  [defaultState]="defaultState"
  storageKey="product-views"
  allowShared
  (viewApplied)="apply($event)"
  (viewReset)="set($event)" />`;
  protected readonly listTs = `interface ListState { search: string; category: string; sort: 'name' | 'price' }

state = computed<ListState>(() => ({ search: this.search(), category: this.category(), sort: this.sort() }));
defaultState: ListState = { search: '', category: 'All', sort: 'name' };

apply(view: TngSavedView) {
  const s = view.state as ListState;
  this.search.set(s.search);
  this.category.set(s.category);
  this.sort.set(s.sort);
}`;
  protected readonly storeCode = `<tng-saved-views [state]="state()" [store]="store" allowShared (viewApplied)="apply($event)" />`;
  protected readonly storeTs = `store: TngSavedViewsStore = {
  get: () => fetch('/api/views').then((r) => r.json()),
  set: (views) =>
    fetch('/api/views', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(views) })
      .then(() => undefined),
};`;
}
