import { afterNextRender, Component, DestroyRef, inject, signal } from '@angular/core';
import { TngButton } from 'tesserang';
import { TngLightbox, TngLightboxItem, TngLightboxTrigger } from 'tesserang/media';
import { DemoBlock } from '../shared/demo-block';
import { makeDemoPhotos } from '../shared/demo-gallery';
import { makeVideo } from '../shared/demo-media';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './lightbox-page.en.json';

registerEn('lightbox', en);

@Component({
  imports: [TngLightbox, TngLightboxTrigger, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'lightbox.title' | t }}</h1>
    <p class="lead" [tHtml]="'lightbox.lead'"></p>

    <web-demo [title]="'lightbox.demos.grid.title' | t" [code]="gridCode" [ts]="gridTs">
      <tng-lightbox #lb [items]="photos()" />
      <div class="lb-grid">
        @for (p of photos(); track p.src; let i = $index) {
          <img class="lb-grid__img" [src]="p.thumb" [alt]="p.alt" [tngLightboxTrigger]="lb" [tngLightboxIndex]="i" />
        }
      </div>
    </web-demo>

    <web-demo [title]="'lightbox.demos.model.title' | t" [code]="modelCode" [ts]="modelTs">
      <p class="row">
        <button tng-button (click)="open2.set(true)">{{ 'lightbox.demos.model.openViewer' | t }}</button>
        <button tng-button variant="outline" (click)="start(3)">{{ 'lightbox.demos.model.openAt' | t }}</button>
        <span class="muted">{{ 'lightbox.demos.model.open' | t }} {{ open2() }}, {{ 'lightbox.demos.model.index' | t }} {{ index2() }}</span>
      </p>
      <tng-lightbox [items]="photos()" [(open)]="open2" [(index)]="index2" [loop]="true" [showDownload]="true" [showOpenOriginal]="true" [maxZoom]="6" />
    </web-demo>

    <web-demo [title]="'lightbox.demos.video.title' | t" [code]="videoCode" [ts]="videoTs">
      <p class="row">
        <button tng-button [disabled]="recording()" (click)="record()">{{ recording() ? ('lightbox.demos.video.recording' | t) : clip() ? ('lightbox.demos.video.openMixed' | t) : ('lightbox.demos.video.record' | t) }}</button>
        <span class="muted">{{ 'lightbox.demos.video.note' | t }}</span>
      </p>
      <tng-lightbox [items]="mixed()" [(open)]="open3" />
    </web-demo>

    <web-demo [title]="'lightbox.demos.edge.title' | t" [code]="edgeCode" [ts]="edgeTs">
      <p class="row">
        <button tng-button variant="outline" (click)="open4.set(true)">{{ 'lightbox.demos.edge.broken' | t }}</button>
        <button tng-button variant="outline" (click)="open5.set(true)">{{ 'lightbox.demos.edge.single' | t }}</button>
        <button tng-button variant="outline" (click)="open6.set(true)">{{ 'lightbox.demos.edge.empty' | t }}</button>
      </p>
      <tng-lightbox [items]="broken()" [(open)]="open4" />
      <tng-lightbox [items]="single()" [(open)]="open5" />
      <tng-lightbox [items]="[]" [(open)]="open6" />
    </web-demo>

    <web-demo [title]="'lightbox.demos.labels.title' | t" [code]="labelsCode" [ts]="labelsTs">
      <button tng-button variant="outline" (click)="open7.set(true)">Abrir visor</button>
      <tng-lightbox [items]="photos().slice(0, 3)" [(open)]="open7" [showThumbnails]="false" [zoomable]="false" [labels]="es" />
    </web-demo>

    <h2>{{ 'lightbox.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'lightbox.a11y.dialog'"></li>
      <li [tHtml]="'lightbox.a11y.keys'"></li>
      <li [tHtml]="'lightbox.a11y.live'"></li>
      <li [tHtml]="'lightbox.a11y.pointer'"></li>
      <li [tHtml]="'lightbox.a11y.preload'"></li>
      <li [tHtml]="'lightbox.a11y.theme'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; margin: 0; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; }
    .lb-grid { width: 100%; display: grid; grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr)); gap: 0.6rem; }
    .lb-grid__img { display: block; width: 100%; aspect-ratio: 3 / 2; object-fit: cover; border-radius: var(--tng-radius); cursor: zoom-in; border: 1px solid var(--tng-border); }
    .lb-grid__img:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; box-shadow: 0 0 0 4px var(--tng-focus-ring); }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class LightboxPage {
  protected readonly photos = signal<ReturnType<typeof makeDemoPhotos>>([]);
  protected readonly open2 = signal(false);
  protected readonly index2 = signal(0);
  protected readonly open3 = signal(false);
  protected readonly open4 = signal(false);
  protected readonly open5 = signal(false);
  protected readonly open6 = signal(false);
  protected readonly open7 = signal(false);
  protected readonly recording = signal(false);
  protected readonly clip = signal<string | null>(null);
  protected readonly mixed = signal<TngLightboxItem[]>([]);
  protected readonly broken = signal<TngLightboxItem[]>([]);
  protected readonly single = signal<TngLightboxItem[]>([]);
  private clipUrl: string | null = null;

  protected readonly es = {
    dialog: 'Visor de imagenes',
    close: 'Cerrar',
    previous: 'Imagen anterior',
    next: 'Imagen siguiente',
    counter: 'Imagen {n} de {total}',
  };

  constructor() {
    afterNextRender(() => {
      const list = makeDemoPhotos(8);
      this.photos.set(list);
      this.mixed.set(list.slice(0, 3).map((p) => ({ src: p.src, thumb: p.thumb, caption: p.caption, alt: p.alt })));
      this.broken.set([list[0], { src: 'https://example.invalid/missing-photo.jpg', caption: 'This address does not exist' }, list[1]]);
      this.single.set([list[2]]);
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.clipUrl) URL.revokeObjectURL(this.clipUrl);
    });
  }

  protected start(i: number): void {
    this.index2.set(i);
    this.open2.set(true);
  }

  protected async record(): Promise<void> {
    if (this.clip()) {
      this.open3.set(true);
      return;
    }
    this.recording.set(true);
    const blob = await makeVideo(4);
    this.recording.set(false);
    if (!blob) return;
    this.clipUrl = URL.createObjectURL(blob);
    this.clip.set(this.clipUrl);
    this.mixed.update((m) => [...m, { src: this.clipUrl!, type: 'video', caption: 'A canvas animation recorded in the browser' }]);
    this.open3.set(true);
  }

  protected readonly gridCode = `<tng-lightbox #lb [items]="photos" />

<div class="lb-grid">
  @for (p of photos; track p.src; let i = $index) {
    <img [src]="p.thumb" [alt]="p.alt" [tngLightboxTrigger]="lb" [tngLightboxIndex]="i" />
  }
</div>`;
  protected readonly gridTs = `import { Component } from '@angular/core';
import { TngLightbox, TngLightboxItem, TngLightboxTrigger } from 'tesserang/media';

@Component({
  imports: [TngLightbox, TngLightboxTrigger],
  template: \`<!-- the HTML tab -->\`,
})
export class Gallery {
  photos: (TngLightboxItem & { alt: string })[] = [
    { src: '/img/harbour.jpg', thumb: '/img/harbour-sm.jpg', caption: 'Harbour at dusk', alt: 'Boats at a harbour' },
    { src: '/img/ridge.jpg', thumb: '/img/ridge-sm.jpg', caption: 'Pine ridge', alt: 'A pine ridge at sunrise' },
  ];
}`;

  protected readonly modelCode = `<button tng-button (click)="open.set(true)">Open the viewer</button>
<button tng-button variant="outline" (click)="start(3)">Open at picture 4</button>

<tng-lightbox [items]="photos" [(open)]="open" [(index)]="index"
  [loop]="true" [showDownload]="true" [showOpenOriginal]="true" [maxZoom]="6" />`;
  protected readonly modelTs = `export class Gallery {
  open = signal(false);
  index = signal(0);

  start(i: number) {
    this.index.set(i);   // an index outside the list moves to the nearest valid one
    this.open.set(true);
  }
}
// Or call the methods on a template reference: lb.show(3), lb.hide(), lb.next(), lb.goTo(0), lb.zoomBy(1.4)`;

  protected readonly videoCode = `<tng-lightbox [items]="mixed" [(open)]="open" />`;
  protected readonly videoTs = `mixed: TngLightboxItem[] = [
  { src: '/img/harbour.jpg', caption: 'Harbour at dusk' },
  // a file ending in mp4, webm, ogv, m4v or mov is a video; use type: 'video' for any other address
  { src: '/clips/harbour.mp4', poster: '/img/harbour.jpg', caption: 'The harbour clip' },
];`;

  protected readonly edgeCode = `<tng-lightbox [items]="withBrokenPicture" [(open)]="open" />   <!-- error state, other pictures still work -->
<tng-lightbox [items]="[onePicture]" [(open)]="open" />        <!-- no arrows, counter or thumbnails -->
<tng-lightbox [items]="[]" [(open)]="open" />                  <!-- stays closed, no scroll lock -->`;
  protected readonly edgeTs = `// itemError reports the pictures that could not be loaded.
<tng-lightbox [items]="photos" [(open)]="open" (itemError)="log($event.index)" />`;

  protected readonly labelsCode = `<tng-lightbox [items]="photos" [(open)]="open" [showThumbnails]="false" [zoomable]="false"
  [labels]="{ dialog: 'Visor de imagenes', close: 'Cerrar', previous: 'Imagen anterior',
              next: 'Imagen siguiente', counter: 'Imagen {n} de {total}' }" />`;
  protected readonly labelsTs = `// Every text of the viewer is in TngLightboxLabels: dialog, close, previous, next, zoomIn, zoomOut,
// resetZoom, download, openOriginal, loading, error, counter, thumbnails and thumbnail.`;
}
