# Lightbox

> Open images full screen with zoom, swipe, thumbnails and captions.

- Docs page: https://tesserang.dev/lightbox
- Category: Media
- Selectors: `tng-lightbox`
- Classes: `TngLightbox`
- Import from: `tesserang/media`

## When to use

Use lightbox when you need this: open images full screen with zoom, swipe, thumbnails and captions.

## When not to use

If this is not quite what you need, look at: [File preview](https://tesserang.dev/components/file-preview.md) (preview images, PDFs, text and video from a URL or a File); [Image cropper](https://tesserang.dev/components/image-cropper.md) (crop, rotate and zoom an image before upload); [Image, carousel, galleria](https://tesserang.dev/components/media.md) (image preview, before and after compare, carousels and galleries); [Media player](https://tesserang.dev/components/media-player.md) (audio and video with captions, speed control and a waveform).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngLightbox } from 'tesserang/media';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-lightbox [items]="photos" [(open)]="isOpen" [(index)]="current" [showDownload]="true" />
<button tng-button (click)="isOpen = true">View photos</button>
```

```ts
import { Component, signal } from '@angular/core';
import { TngButton } from 'tesserang';
import { TngLightbox } from 'tesserang/media';

@Component({
  selector: 'app-example',
  imports: [TngButton, TngLightbox],
  template: `
    <tng-lightbox [items]="photos" [(open)]="isOpen" [(index)]="current" [showDownload]="true" />
    <button tng-button (click)="isOpen = true">View photos</button>
  `,
})
export class Example {
  protected readonly isOpen = signal<any>(null); // set the initial value
  protected readonly current = signal<any>(null); // set the initial value
  protected readonly photos = []; // your data
}
```

## More examples

### lightbox.demos.grid.title

```html
<tng-lightbox #lb [items]="photos" />

<div class="lb-grid">
  @for (p of photos; track p.src; let i = $index) {
    <img [src]="p.thumb" [alt]="p.alt" [tngLightboxTrigger]="lb" [tngLightboxIndex]="i" />
  }
</div>
```

```ts
import { Component } from '@angular/core';
import { TngLightbox, TngLightboxItem, TngLightboxTrigger } from 'tesserang/media';

@Component({
  imports: [TngLightbox, TngLightboxTrigger],
  template: `<!-- the HTML tab -->`,
})
export class Gallery {
  photos: (TngLightboxItem & { alt: string })[] = [
    { src: '/img/harbour.jpg', thumb: '/img/harbour-sm.jpg', caption: 'Harbour at dusk', alt: 'Boats at a harbour' },
    { src: '/img/ridge.jpg', thumb: '/img/ridge-sm.jpg', caption: 'Pine ridge', alt: 'A pine ridge at sunrise' },
  ];
}
```

### lightbox.demos.model.title

```html
<button tng-button (click)="open.set(true)">Open the viewer</button>
<button tng-button variant="outline" (click)="start(3)">Open at picture 4</button>

<tng-lightbox [items]="photos" [(open)]="open" [(index)]="index"
  [loop]="true" [showDownload]="true" [showOpenOriginal]="true" [maxZoom]="6" />
```

```ts
export class Gallery {
  open = signal(false);
  index = signal(0);

  start(i: number) {
    this.index.set(i);   // an index outside the list moves to the nearest valid one
    this.open.set(true);
  }
}
// Or call the methods on a template reference: lb.show(3), lb.hide(), lb.next(), lb.goTo(0), lb.zoomBy(1.4)
```

### lightbox.demos.video.title

```html
<tng-lightbox [items]="mixed" [(open)]="open" />
```

```ts
mixed: TngLightboxItem[] = [
  { src: '/img/harbour.jpg', caption: 'Harbour at dusk' },
  // a file ending in mp4, webm, ogv, m4v or mov is a video; use type: 'video' for any other address
  { src: '/clips/harbour.mp4', poster: '/img/harbour.jpg', caption: 'The harbour clip' },
];
```

### lightbox.demos.edge.title

```html
<tng-lightbox [items]="withBrokenPicture" [(open)]="open" />   <!-- error state, other pictures still work -->
<tng-lightbox [items]="[onePicture]" [(open)]="open" />        <!-- no arrows, counter or thumbnails -->
<tng-lightbox [items]="[]" [(open)]="open" />                  <!-- stays closed, no scroll lock -->
```

```ts
// itemError reports the pictures that could not be loaded.
<tng-lightbox [items]="photos" [(open)]="open" (itemError)="log($event.index)" />
```

### lightbox.demos.labels.title

```html
<tng-lightbox [items]="photos" [(open)]="open" [showThumbnails]="false" [zoomable]="false"
  [labels]="{ dialog: 'Visor de imagenes', close: 'Cerrar', previous: 'Imagen anterior',
              next: 'Imagen siguiente', counter: 'Imagen {n} de {total}' }" />
```

```ts
// Every text of the viewer is in TngLightboxLabels: dialog, close, previous, next, zoomIn, zoomOut,
// resetZoom, download, openOriginal, loading, error, counter, thumbnails and thumbnail.
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngLightbox (`tng-lightbox`)

Import: `import { TngLightbox } from 'tesserang/media';`

A full-screen viewer for a list of pictures (and optionally videos): open it at any index, step with the buttons, the keys or a swipe, zoom with the wheel (Ctrl), a double tap or a pinch, drag to pan when zoomed, and follow along in the thumbnail strip. It locks page scroll, traps focus, returns focus to the trigger on close and announces "Image 2 of 8" to screen readers.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `TngLightboxItem[]` | `[]` | The pictures (and videos) to show. |
| `showThumbnails` | `boolean` | `true` | Show the strip of thumbnails under the picture. |
| `loop` | `boolean` | `false` | Wrap round from the last item to the first and back. |
| `zoomable` | `boolean` | `true` | Allow zoom (wheel with Ctrl, double tap, pinch, buttons, keys) and panning. |
| `maxZoom` | `number` | `4` | The largest zoom factor. |
| `preload` | `number` | `1` | How many items on each side of the shown one to load in advance. |
| `closeOnBackdrop` | `boolean` | `true` | Close when the empty area around the picture is clicked or tapped. |
| `showDownload` | `boolean` | `false` | Show a download button for the shown item. |
| `showOpenOriginal` | `boolean` | `false` | Show an "open original in a new tab" button for the shown item. |
| `allowedEmbedHosts` | `readonly string[]` | `tngLightboxDefaultEmbedHosts` | Hosts an `embed` item may be loaded from (an entry also allows its sub-domains). Default: YouTube and Vimeo. Your Content-Security-Policy `frame-src` must allow the host that is loaded. |
| `embedPrivacy` | `boolean` | `true` | Privacy mode for embeds (default on): YouTube loads from `youtube-nocookie.com` and Vimeo gets `dnt=1`, so no tracking cookies are set until the viewer plays the video. |
| `labels` | `Partial<TngLightboxLabels>` | `{}` | Replaces some or all of the English texts, for translation. |
| `tngLightboxTrigger` (required) | `TngLightbox` |  | The lightbox to open (a template reference such as `#lb`). |
| `tngLightboxIndex` | `number` | `0` | The index to open it at. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(open)]` | `boolean` | `false` | Whether the viewer is open; two-way bindable. |
| `[(index)]` | `number` | `0` | Index of the shown item; two-way bindable. An index outside the list is moved to the nearest valid one. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(itemLoad)` | `{ index: number; item: TngLightboxItem }` | Emits when the picture of an item has loaded. |
| `(itemError)` | `{ index: number; item: TngLightboxItem }` | Emits when the picture of an item could not be loaded. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `show` | `(index = 0): void` | Opens the viewer at an index (the first item by default). |
| `hide` | `(): void` | Closes the viewer. |
| `next` | `(): void` | Shows the next item (the first one after the last when `loop` is set). |
| `previous` | `(): void` | Shows the previous item (the last one before the first when `loop` is set). |
| `goTo` | `(index: number): void` | Shows the item at an index; an index outside the list is moved to the nearest valid one. |
| `zoomBy` | `(factor: number, px = 0, py = 0): void` | Multiplies the zoom by a factor around the middle of the picture; 1 or less goes back toward the fitted size. |
| `resetZoom` | `(): void` | Goes back to the fitted size. |

## Accessibility and keyboard

- TngLightbox: It locks page scroll, traps focus, returns focus to the trigger on close and announces "Image 2 of 8" to screen readers.

## Gotchas

- `TngLightbox` has required inputs: `tngLightboxTrigger`.

## Related

- [File preview](https://tesserang.dev/components/file-preview.md): Preview images, PDFs, text and video from a URL or a File.
- [Image cropper](https://tesserang.dev/components/image-cropper.md): Crop, rotate and zoom an image before upload.
- [Image, carousel, galleria](https://tesserang.dev/components/media.md): Image preview, before and after compare, carousels and galleries.
- [Media player](https://tesserang.dev/components/media-player.md): Audio and video with captions, speed control and a waveform.

---

Source of truth: https://tesserang.dev/lightbox (this file is generated by `tools/gen-llm.mjs`).
