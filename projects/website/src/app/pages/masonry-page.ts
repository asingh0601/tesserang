import { Component, computed, signal } from '@angular/core';
import { TngButton, TngMasonry } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './masonry-page.en.json';

registerEn('masonry', en);

interface Tile {
  id: number;
  title: string;
  body: string;
  tone: number;
}

interface Photo {
  id: number;
  src: string;
  label: string;
}

const WORDS =
  'Designing for the keyboard first makes everything else easier. Keep the first line short. Cards of different lengths pack tightly when each one is placed under the shortest column. Reading order follows the code, not the picture.'.split(
    ' ',
  );

function tiles(count: number, from = 1): Tile[] {
  return Array.from({ length: count }, (_, i) => {
    const id = from + i;
    const n = 6 + ((id * 7) % 34);
    return {
      id,
      title: 'Note ' + id,
      body: Array.from({ length: n }, (_, k) => WORDS[(id + k) % WORDS.length]).join(' '),
      tone: id % 5,
    };
  });
}

/** An SVG picture of a given proportion, encoded as a data URI so the demo needs no network. */
function photo(id: number): Photo {
  const heights = [300, 420, 360, 520, 280, 460, 340, 400];
  const h = heights[id % heights.length];
  const hue = (id * 47) % 360;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="hsl(${hue} 70% 62%)"/><stop offset="1" stop-color="hsl(${(hue + 50) % 360} 70% 42%)"/></linearGradient></defs>` +
    `<rect width="300" height="${h}" fill="url(#g)"/><circle cx="${60 + (id * 37) % 180}" cy="${h / 3}" r="${28 + (id * 11) % 40}" fill="rgba(255,255,255,.35)"/></svg>`;
  return { id, src: 'data:image/svg+xml;utf8,' + encodeURIComponent(svg), label: 'Photo ' + id };
}

@Component({
  imports: [TngMasonry, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'masonry.title' | t }}</h1>
    <p class="lead" [tHtml]="'masonry.lead'"></p>

    <h2>{{ 'masonry.columns.heading' | t }}</h2>
    <web-demo [title]="'masonry.columns.fixed.title' | t" [code]="fixedCode" [ts]="fixedTs">
      <div class="wide">
        <div class="bar">
          @for (n of [1, 2, 3, 4]; track n) {
            <button tng-button size="sm" [variant]="cols() === n ? 'solid' : 'outline'" (click)="cols.set(n)">{{ (n === 1 ? 'masonry.columns.fixed.column' : 'masonry.columns.fixed.columns') | t: { n: n } }}</button>
          }
          <button tng-button size="sm" variant="outline" (click)="addTiles()">{{ 'masonry.columns.fixed.add' | t }}</button>
        </div>
        <tng-masonry [columns]="cols()" [gap]="gap()">
          @for (t of items(); track t.id) {
            <article class="tile" [attr.data-tone]="t.tone">
              <h3>{{ t.title }}</h3>
              <p>{{ t.body }}</p>
            </article>
          }
        </tng-masonry>
      </div>
    </web-demo>

    <web-demo [title]="'masonry.columns.responsive.title' | t" [code]="responsiveCode" [ts]="responsiveTs">
      <div class="wide">
        <p class="result">{{ 'masonry.columns.responsive.result' | t }}</p>
        <tng-masonry [columns]="responsive" [gap]="12">
          @for (t of small(); track t.id) {
            <article class="tile" [attr.data-tone]="t.tone">
              <h3>{{ t.title }}</h3>
              <p>{{ t.body }}</p>
            </article>
          }
        </tng-masonry>
      </div>
    </web-demo>

    <h2>{{ 'masonry.images.heading' | t }}</h2>
    <p>{{ 'masonry.images.intro' | t }}</p>
    <web-demo [title]="'masonry.images.demo' | t" [code]="imageCode" [ts]="imageTs">
      <div class="wide">
        <tng-masonry [columns]="photoCols" [gap]="10">
          @for (p of photos; track p.id) {
            <figure class="pic">
              <img [src]="p.src" [alt]="p.label" />
              <figcaption>{{ p.label }}</figcaption>
            </figure>
          }
        </tng-masonry>
      </div>
    </web-demo>

    <h2>{{ 'masonry.order.heading' | t }}</h2>
    <p [tHtml]="'masonry.order.text'"></p>

    <h2>{{ 'masonry.notes.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'masonry.notes.absolute'"></li>
      <li [tHtml]="'masonry.notes.columns'"></li>
      <li>{{ 'masonry.notes.resizes' | t }}</li>
      <li [tHtml]="'masonry.notes.server'"></li>
      <li [tHtml]="'masonry.notes.mutations'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .result { color: var(--tng-text-muted); font-size: 0.8125rem; margin: 0; }
    .wide { width: 100%; min-width: 0; display: flex; flex-direction: column; gap: 0.75rem; }
    .bar { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .tile { padding: 0.8rem 0.95rem; border: 1px solid var(--tng-border); border-radius: 12px; background: var(--tng-surface); }
    .tile h3 { margin: 0 0 0.3rem; font-size: 0.95rem; }
    .tile p { margin: 0; color: var(--tng-text-muted); font-size: 0.85rem; line-height: 1.5; }
    .tile[data-tone='0'] { border-top: 3px solid var(--tng-primary); }
    .tile[data-tone='1'] { border-top: 3px solid var(--tng-success); }
    .tile[data-tone='2'] { border-top: 3px solid var(--tng-warning); }
    .tile[data-tone='3'] { border-top: 3px solid var(--tng-danger); }
    .tile[data-tone='4'] { border-top: 3px solid var(--tng-border-strong); }
    .pic { margin: 0; overflow: hidden; border-radius: 12px; border: 1px solid var(--tng-border); background: var(--tng-surface); }
    .pic img { display: block; width: 100%; height: auto; }
    .pic figcaption { padding: 0.4rem 0.6rem; font-size: 0.78rem; color: var(--tng-text-muted); }
  `,
})
export class MasonryPage {
  protected readonly responsive = { 0: 1, 480: 2, 800: 3 };
  protected readonly photoCols = { 0: 2, 700: 4 };
  protected readonly cols = signal(3);
  protected readonly gap = signal(14);
  protected readonly items = signal<Tile[]>(tiles(10));
  protected readonly small = computed(() => tiles(9, 40));
  protected readonly photos = Array.from({ length: 12 }, (_, i) => photo(i + 1));

  protected addTiles(): void {
    this.items.update((l) => [...l, ...tiles(3, l.length + 1)]);
  }

  protected readonly fixedCode = `<tng-masonry [columns]="3" [gap]="14">
  @for (t of items(); track t.id) {
    <article class="tile">
      <h3>{{ t.title }}</h3>
      <p>{{ t.body }}</p>
    </article>
  }
</tng-masonry>`;
  protected readonly fixedTs = `items = signal<Note[]>(notes);
// no margins on the items; the gap input spaces both rows and columns`;

  protected readonly responsiveCode = `<tng-masonry [columns]="responsive" [gap]="12">
  @for (t of items(); track t.id) { <article class="tile">...</article> }
</tng-masonry>`;
  protected readonly responsiveTs = `// keys are the minimum width of the masonry element itself, in px`;

  protected readonly imageCode = `<tng-masonry [columns]="photoCols" [gap]="10">
  @for (p of photos; track p.id) {
    <figure>
      <img [src]="p.src" [alt]="p.label" />   <!-- no width or height needed -->
      <figcaption>{{ p.label }}</figcaption>
    </figure>
  }
</tng-masonry>`;
  protected readonly imageTs = `// img { display: block; width: 100%; height: auto; }`;
}
