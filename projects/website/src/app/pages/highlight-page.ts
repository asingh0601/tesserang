import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngHighlight, TngHighlightText, TngInputText, tngHighlightParts } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './highlight-page.en.json';

registerEn('highlight', en);

interface City {
  name: string;
  country: string;
}

const CITIES: City[] = [
  { name: 'Zürich', country: 'Switzerland' },
  { name: 'São Paulo', country: 'Brazil' },
  { name: 'Montréal', country: 'Canada' },
  { name: 'Kraków', country: 'Poland' },
  { name: 'Málaga', country: 'Spain' },
  { name: 'Reykjavík', country: 'Iceland' },
  { name: 'Bogotá', country: 'Colombia' },
  { name: 'Gothenburg', country: 'Sweden' },
  { name: 'Copenhagen', country: 'Denmark' },
  { name: 'San Francisco', country: 'United States' },
  { name: 'Santiago', country: 'Chile' },
  { name: 'Sydney', country: 'Australia' },
  { name: 'Salzburg', country: 'Austria' },
  { name: 'Tallinn', country: 'Estonia' },
];

@Component({
  imports: [TngHighlight, TngHighlightText, TngInputText, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'highlight.title' | t }}</h1>
    <p class="lead" [tHtml]="'highlight.lead'"></p>

    <h2>{{ 'highlight.list.heading' | t }}</h2>
    <web-demo [title]="'highlight.list.title' | t" [code]="listCode" [ts]="listTs">
      <div class="box">
        <input tngInputText [placeholder]="'highlight.list.placeholder' | t" [attr.aria-label]="'highlight.list.ariaLabel' | t" [ngModel]="query()" (ngModelChange)="query.set($event)" />
        <ul class="list" aria-live="polite">
          @for (c of filtered(); track c.name) {
            <li>
              <tng-highlight-text [text]="c.name" [query]="query()" />
              <small><tng-highlight-text [text]="c.country" [query]="query()" /></small>
            </li>
          } @empty {
            <li class="none">{{ 'highlight.list.none' | t: { query: query() } }}</li>
          }
        </ul>
        <span class="result">{{ 'highlight.list.count' | t: { shown: filtered().length, total: cities.length } }}</span>
      </div>
    </web-demo>

    <h2>{{ 'highlight.pipe.heading' | t }}</h2>
    <p [tHtml]="'highlight.pipe.intro'"></p>
    <web-demo [title]="'highlight.pipe.title' | t" [code]="pipeCode" [ts]="pipeTs">
      <div class="box">
        <input tngInputText [placeholder]="'highlight.pipe.placeholder' | t" [attr.aria-label]="'highlight.pipe.ariaLabel' | t" [ngModel]="terms()" (ngModelChange)="terms.set($event)" />
        <div class="opts">
          <label><input type="checkbox" [checked]="caseSensitive()" (change)="caseSensitive.set(!caseSensitive())" /> {{ 'highlight.pipe.matchCase' | t }}</label>
          <label><input type="checkbox" [checked]="accents()" (change)="accents.set(!accents())" /> {{ 'highlight.pipe.matchAccents' | t }}</label>
        </div>
        <p class="sample">
          @for (p of sample | tngHighlight: terms() : options(); track $index) {
            @if (p.match) {
              <mark>{{ p.text }}</mark>
            } @else {
              <ng-container>{{ p.text }}</ng-container>
            }
          }
        </p>
      </div>
    </web-demo>

    <h2>{{ 'highlight.safe.heading' | t }}</h2>
    <web-demo [title]="'highlight.safe.title' | t" [code]="safeCode" [ts]="safeTs">
      <p class="sample"><tng-highlight-text text="Use &lt;b&gt;bold&lt;/b&gt; &amp; &lt;script&gt;alert(1)&lt;/script&gt; carefully" query="bold script" /></p>
    </web-demo>

    <h2>{{ 'highlight.styling.heading' | t }}</h2>
    <p [tHtml]="'highlight.styling.text'"></p>

    <h2>{{ 'highlight.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'highlight.a11y.mark'"></li>
      <li [tHtml]="'highlight.a11y.announce'"></li>
      <li>{{ 'highlight.a11y.contrast' | t }}</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .result { color: var(--tng-text-muted); font-size: 0.8125rem; }
    .box { display: flex; flex-direction: column; gap: 0.7rem; width: min(100%, 30rem); }
    .list { margin: 0; padding: 0; list-style: none; border: 1px solid var(--tng-border); border-radius: 10px; background: var(--tng-surface); }
    .list li { display: flex; justify-content: space-between; gap: 1rem; padding: 0.5rem 0.8rem; border-bottom: 1px solid var(--tng-border); }
    .list li:last-child { border-bottom: 0; }
    .list small { color: var(--tng-text-muted); }
    .none { color: var(--tng-text-muted); }
    .opts { display: flex; gap: 1.25rem; flex-wrap: wrap; font-size: 0.875rem; }
    .opts label { display: inline-flex; align-items: center; gap: 0.4rem; cursor: pointer; }
    .sample { margin: 0; padding: 0.7rem 0.9rem; border: 1px solid var(--tng-border); border-radius: 10px; background: var(--tng-surface); line-height: 1.6; }
    mark { padding: 0 0.1em; margin: 0 -0.1em; border-radius: 3px; background: color-mix(in srgb, var(--tng-warning) 38%, transparent); color: inherit; }
  `,
})
export class HighlightPage {
  protected readonly cities = CITIES;
  protected readonly query = signal('');
  protected readonly filtered = computed(() => {
    const q = this.query();
    if (!q.trim()) return CITIES;
    return CITIES.filter((c) => tngHighlightParts(c.name + ' ' + c.country, q).some((p) => p.match));
  });

  protected readonly terms = signal('red 2 .net');
  protected readonly caseSensitive = signal(false);
  protected readonly accents = signal(false);
  protected readonly options = computed(() => ({ caseSensitive: this.caseSensitive(), diacriticSensitive: this.accents() }));
  protected readonly sample = 'Red Hat (2 seats), a réd wine and the .NET SDK. Café cafe CAFÉ: Red vs red.';

  protected readonly listCode = `<input tngInputText placeholder="Search cities" [ngModel]="query()" (ngModelChange)="query.set($event)" />
<ul aria-live="polite">
  @for (c of filtered(); track c.name) {
    <li>
      <tng-highlight-text [text]="c.name" [query]="query()" />
      <small><tng-highlight-text [text]="c.country" [query]="query()" /></small>
    </li>
  } @empty {
    <li>No city matches "{{ query() }}".</li>
  }
</ul>`;
  protected readonly listTs = `query = signal('');
filtered = computed(() => {
  const q = this.query();
  if (!q.trim()) return CITIES;
  // the same function the pipe uses
  return CITIES.filter((c) => tngHighlightParts(c.name + ' ' + c.country, q).some((p) => p.match));
});`;

  protected readonly pipeCode = `<p>
  @for (p of text | tngHighlight: terms() : { caseSensitive: false, diacriticSensitive: false }; track $index) {
    @if (p.match) {
      <mark>{{ p.text }}</mark>
    } @else {
      <ng-container>{{ p.text }}</ng-container>
    }
  }
</p>`;
  protected readonly pipeTs = `// imports: [TngHighlight]
text = 'Red Hat (2 seats), a réd wine and the .NET SDK.';
terms = signal('red 2 .net');            // or an array: ['red', '2', '.net']
// the parts: [{ text: 'Red', match: true }, { text: ' Hat (', match: false }, ...]`;

  protected readonly safeCode = `<tng-highlight-text text="Use <b>bold</b> & <script>alert(1)</script> carefully" query="bold script" />`;
  protected readonly safeTs = `// The text is rendered as text nodes and <mark> elements only; no innerHTML is used.`;
}
