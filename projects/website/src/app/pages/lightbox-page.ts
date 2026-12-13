import { afterNextRender, Component, DestroyRef, inject, signal } from '@angular/core';
import { TngButton } from 'tesserang';
import { TngLightbox, TngLightboxItem, TngLightboxTrigger } from 'tesserang/media';
import { DemoBlock } from '../shared/demo-block';
import { makeDemoPhotos } from '../shared/demo-gallery';
import { makeVideo } from '../shared/demo-media';

@Component({
  imports: [TngLightbox, TngLightboxTrigger, TngButton, DemoBlock],
  template: `
    <h1>Lightbox</h1>
    <p class="lead">
      A full-screen viewer for a list of pictures, and optionally videos. Open it at any index, step with buttons, keys or a swipe, zoom with
      Ctrl and the wheel, a double tap or a pinch, drag to pan, and jump with the thumbnail strip. Add the <code>tngLightboxTrigger</code>
      directive to any thumbnail or link to open it at that picture.
    </p>

    <web-demo title="A thumbnail grid that opens the lightbox" [code]="gridCode" [ts]="gridTs">
      <tng-lightbox #lb [items]="photos()" />
      <div class="lb-grid">
        @for (p of photos(); track p.src; let i = $index) {
          <img class="lb-grid__img" [src]="p.thumb" [alt]="p.alt" [tngLightboxTrigger]="lb" [tngLightboxIndex]="i" />
        }
      </div>
    </web-demo>

    <web-demo title="Open from code with two-way open and index, looping, download and open original" [code]="modelCode" [ts]="modelTs">
      <p class="row">
        <button tng-button (click)="open2.set(true)">Open the viewer</button>
        <button tng-button variant="outline" (click)="start(3)">Open at picture 4</button>
        <span class="muted">open: {{ open2() }}, index: {{ index2() }}</span>
      </p>
      <tng-lightbox [items]="photos()" [(open)]="open2" [(index)]="index2" [loop]="true" [showDownload]="true" [showOpenOriginal]="true" [maxZoom]="6" />
    </web-demo>

    <web-demo title="Pictures and a video in the same list" [code]="videoCode" [ts]="videoTs">
      <p class="row">
        <button tng-button [disabled]="recording()" (click)="record()">{{ recording() ? 'Recording a 4 second clip...' : clip() ? 'Open the mixed list' : 'Record a demo clip and open' }}</button>
        <span class="muted">The clip is drawn on a canvas in your browser, nothing is downloaded.</span>
      </p>
      <tng-lightbox [items]="mixed()" [(open)]="open3" />
    </web-demo>

    <web-demo title="A broken picture, a single picture and an empty list" [code]="edgeCode" [ts]="edgeTs">
      <p class="row">
        <button tng-button variant="outline" (click)="open4.set(true)">Broken picture in a list</button>
        <button tng-button variant="outline" (click)="open5.set(true)">One picture only</button>
        <button tng-button variant="outline" (click)="open6.set(true)">Empty list (nothing opens)</button>
      </p>
      <tng-lightbox [items]="broken()" [(open)]="open4" />
      <tng-lightbox [items]="single()" [(open)]="open5" />
      <tng-lightbox [items]="[]" [(open)]="open6" />
    </web-demo>

    <web-demo title="Translated texts, no thumbnails, no zoom" [code]="labelsCode" [ts]="labelsTs">
      <button tng-button variant="outline" (click)="open7.set(true)">Abrir visor</button>
      <tng-lightbox [items]="photos().slice(0, 3)" [(open)]="open7" [showThumbnails]="false" [zoomable]="false" [labels]="es" />
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The viewer is a modal <code>role="dialog"</code> named "Image viewer". Focus moves into it, Tab and Shift+Tab stay inside, and on close focus returns to the element that opened it. Page scroll is locked while it is open.</li>
      <li>Left and Right arrows step, Home and End jump to the first and last picture, Escape closes, <kbd>+</kbd> and <kbd>-</kbd> zoom, <kbd>0</kbd> resets. With a video playing, the arrow keys stay with the player.</li>
      <li>A polite live region announces "Image 3 of 8" and the caption on every change. The thumbnail strip is one tab stop; the current thumbnail has <code>aria-current</code>.</li>
      <li>Mouse: Ctrl and the wheel zoom around the pointer, a double click zooms to 2x and back, drag pans a zoomed picture. Touch: swipe left or right to step, double tap to zoom, pinch to zoom and pan with one finger. Tapping the empty area around the picture closes the viewer (switch off with <code>closeOnBackdrop</code>).</li>
      <li>The next and previous pictures are loaded in advance (<code>preload</code>). Each picture has its own loading spinner and error message. With <code>prefers-reduced-motion</code> the fade, zoom easing and smooth thumbnail scrolling are switched off.</li>
      <li>The overlay is dark in both modes; in dark mode it follows the <code>--tng-text</code> tokens. Every text is replaceable through <code>labels</code>.</li>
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
