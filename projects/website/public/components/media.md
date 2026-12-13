# Image, carousel, galleria

> Image preview, before and after compare, carousels and galleries.

- Docs page: https://tesserang.dev/media
- Category: Media
- Selectors: `tng-image`, `tng-image-compare`, `tng-carousel`, `tng-galleria`
- Classes: `TngImage`, `TngImageCompare`, `TngCarousel`, `TngGalleria`
- Import from: `tesserang`

## Overview

Four ways to show pictures. All are keyboard operable and touch friendly: swipe the carousel and galleria, drag the comparison handle. The demo photographs are real pictures served from the site.

## When to use

Use image, carousel, galleria when you need this: image preview, before and after compare, carousels and galleries.

## When not to use

If this is not quite what you need, look at: [Image cropper](https://tesserang.dev/components/image-cropper.md) (crop, rotate and zoom an image before upload); [File preview](https://tesserang.dev/components/file-preview.md) (preview images, PDFs, text and video from a URL or a File); [Lightbox](https://tesserang.dev/components/lightbox.md) (open images full screen with zoom, swipe, thumbnails and captions).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngImage, TngImageCompare, TngCarousel, TngGalleria } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-image [src]="thumb" alt="Snowy peaks" width="240px" [preview]="true" [previewSrc]="large" />
```

```ts
import { Component } from '@angular/core';
import { TngImage } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngImage],
  template: `
    <tng-image [src]="thumb" alt="Snowy peaks" width="240px" [preview]="true" [previewSrc]="large" />
  `,
})
export class Example {
  protected readonly thumb = []; // your data
  protected readonly large = []; // your data
}
```

## More examples

### Before and after

```html
<tng-image-compare [before]="beforeUrl" [after]="afterUrl" [(position)]="pos" />
```

### Responsive items per view

```html
<tng-carousel [value]="products" [numVisible]="3" [numScroll]="1" [responsiveOptions]="breakpoints" [circular]="true">
  <ng-template #item let-p>
    <img [src]="p.image" [alt]="p.name" />
    <strong>{{ p.name }}</strong>
  </ng-template>
</tng-carousel>

breakpoints: TngCarouselBreakpoint[] = [
  { maxWidth: 560, numVisible: 1 },
  { maxWidth: 900, numVisible: 2 },
];
```

### Autoplay, one item

```html
<tng-carousel [value]="items" [autoplayInterval]="3500" [circular]="true" [showNavigators]="false">
  <ng-template #item let-p>...</ng-template>
</tng-carousel>
```

### Thumbnails, captions and full screen

```html
<tng-galleria [value]="images" [showIndicators]="true" [circular]="true" />

images: TngGalleriaImage[] = [
  { src: 'big-1.jpg', thumb: 'small-1.jpg', alt: 'Harbour', title: 'Harbour', description: 'Picture 1 of 6' },
];
```

### Thumbnails on the side

```html
<tng-galleria [value]="images" thumbnailsPosition="left" [showFullscreenButton]="false" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngImage (`tng-image`)

Import: `import { TngImage } from 'tesserang';`

An image with an optional click-to-preview overlay: full-screen view with zoom (buttons, wheel, keys + and -), rotate (buttons, R), drag to pan and Escape to close.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `src` (required) | `string` |  | URL of the image. |
| `previewSrc` | `string` | `''` | A larger image to show in the preview. Defaults to `src`. |
| `alt` | `string` | `''` | Alternative text of the image. |
| `width` | `string` | `''` | CSS width of the image. |
| `height` | `string` | `''` | CSS height of the image. |
| `preview` | `boolean` | `false` | Lets the user open a full-size preview by clicking the image. |
| `lazy` | `boolean` | `true` | Loads the image only when it is about to enter the viewport. |
| `minScale` | `number` | `0.5` | Smallest zoom factor in the preview. |
| `maxScale` | `number` | `4` | Largest zoom factor in the preview. |
| `previewLabel` | `string` | `'Preview'` | Accessible label of the preview trigger. |
| `closeLabel` | `string` | `'Close'` | Accessible label of the close button. |
| `zoomInLabel` | `string` | `'Zoom in'` | Accessible label of the zoom in button. |
| `zoomOutLabel` | `string` | `'Zoom out'` | Accessible label of the zoom out button. |
| `rotateLeftLabel` | `string` | `'Rotate left'` | Accessible label of the rotate left button. |
| `rotateRightLabel` | `string` | `'Rotate right'` | Accessible label of the rotate right button. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(opened)]` | `boolean` | `false` | Two-way flag that is true while the preview is open. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(previewClosed)` | `void` | Emits when the preview is closed. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `open` | `(): void` |  |
| `close` | `(): void` |  |

### TngImageCompare (`tng-image-compare`)

Import: `import { TngImageCompare } from 'tesserang';`

A before / after comparison: drag the handle (or use the arrow keys) to reveal more of either image.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `before` (required) | `string` |  | The image shown on the left (or top). |
| `after` (required) | `string` |  | URL of the image shown on the right or bottom of the slider. |
| `beforeAlt` | `string` | `'Before'` | Alternative text of the before image. |
| `afterAlt` | `string` | `'After'` | Alternative text of the after image. |
| `label` | `string` | `'Comparison position'` | Accessible name of the slider handle. |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Direction of the split: horizontal (default) or vertical. |
| `step` | `number` | `2` | Percentage the handle moves per arrow key press. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(position)]` | `number` | `50` | The divider position, 0 to 100. |

### TngCarousel (`tng-carousel`)

Import: `import { TngCarousel } from 'tesserang';`

A horizontally sliding set of items. Several items per view (optionally responsive to its own width), previous / next buttons, page indicators, looping, autoplay (paused on hover and focus, off with reduced motion) and touch swipe or mouse drag. Supply `<ng-template #item let-item let-index="index">`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `unknown[]` | `[]` | The items to show as slides. |
| `numVisible` | `number` | `1` | Number of items visible at once. |
| `numScroll` | `number` | `1` | Number of items to move on each step. |
| `responsiveOptions` | `TngCarouselBreakpoint[]` | `[]` | Overrides `numVisible` / `numScroll` by the carousel's own width. |
| `circular` | `boolean` | `false` | Wrap from the last page back to the first (and the other way round). |
| `autoplayInterval` | `number` | `0` | Milliseconds between automatic slides. 0 turns autoplay off. |
| `showNavigators` | `boolean` | `true` | Shows the previous and next buttons. |
| `showIndicators` | `boolean` | `true` | Shows the page indicators below the slides. |
| `ariaLabel` | `string` | `''` | Accessible name of the carousel. |
| `prevLabel` | `string` | `'Previous'` | Accessible text of the previous button. |
| `nextLabel` | `string` | `'Next'` | Accessible text of the next button. |
| `pagesLabel` | `string` | `'Slides'` | Accessible name of the indicator group. |
| `pageLabel` | `string` | `'Go to slide'` | Accessible text prefix of each indicator button. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(index)]` | `number` | `0` | The index of the first visible item. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#item` | `ng-template` | Template for each slide. Context: `$implicit` is the item, `index` its position. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `next` | `(): void` |  |
| `prev` | `(): void` |  |
| `goToPage` | `(p: number): void` |  |

### TngGalleria (`tng-galleria`)

Import: `import { TngGalleria } from 'tesserang';`

An image gallery: a large stage, a thumbnail strip (bottom, top, left or right), previous / next, indicators, captions, autoplay and a full-screen mode. Arrow keys, Home, End and F work on the stage; swipe on touch. Templates: `#item` (the stage content) and `#thumbnail`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `TngGalleriaImage[], TngGalleriaImage[]` | `[]` | Images to display. |
| `showThumbnails` | `boolean` | `true` | Shows the thumbnail strip. |
| `thumbnailsPosition` | `'bottom' \| 'top' \| 'left' \| 'right'` | `'bottom'` | Side of the main image where the thumbnails sit: bottom (default), top, left or right. |
| `showIndicators` | `boolean` | `false` | Shows dot indicators below the image. |
| `showNavigators` | `boolean` | `true` | Shows the previous and next buttons. |
| `showCaption` | `boolean` | `true` | Shows the caption of the current image. |
| `showFullscreenButton` | `boolean` | `true` | Shows the button that toggles full screen. |
| `circular` | `boolean` | `false` | Wraps from the last image to the first and back. |
| `autoplayInterval` | `number` | `0` | Milliseconds between automatic slides. 0 turns autoplay off. |
| `ariaLabel` | `string` | `'Image gallery'` | Accessible name announced by screen readers. |
| `prevLabel` | `string` | `'Previous image'` | Accessible label of the previous button. |
| `nextLabel` | `string` | `'Next image'` | Accessible label of the next button. |
| `fullscreenLabel` | `string` | `'Full screen'` | Accessible label of the enter full screen button. |
| `exitFullscreenLabel` | `string` | `'Exit full screen'` | Accessible label of the exit full screen button. |
| `thumbnailsLabel` | `string` | `'Thumbnails'` | Accessible label of the thumbnail strip. |
| `slidesLabel` | `string` | `'Images'` | Accessible label of the group of images. |
| `slideLabel` | `string` | `'Image'` | Accessible label prefix of each image. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(activeIndex)]` | `number` | `0` | Two-way index of the image currently shown. |
| `[(fullscreen)]` | `boolean` | `false` | Two-way flag that is true while the gallery is shown full screen. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#item` | `ng-template` | Template for the large picture. Context: `$implicit` is the image, `index` the active position. |
| `#thumbnail` | `ng-template` | Template for each thumbnail. Context: `$implicit` is the image, `index` its position. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `next` | `(): void` |  |
| `prev` | `(): void` |  |
| `toggleFullscreen` | `(): void` |  |

## Accessibility and keyboard

- TngImage: An image with an optional click-to-preview overlay: full-screen view with zoom (buttons, wheel, keys + and -), rotate (buttons, R), drag to pan and Escape to close.
- TngImageCompare: A before / after comparison: drag the handle (or use the arrow keys) to reveal more of either image.
- TngGalleria: Arrow keys, Home, End and F work on the stage; swipe on touch.

## Gotchas

- `TngImage` has required inputs: `src`.
- `TngImageCompare` has required inputs: `before`, `after`.

## Related

- [Image cropper](https://tesserang.dev/components/image-cropper.md): Crop, rotate and zoom an image before upload.
- [File preview](https://tesserang.dev/components/file-preview.md): Preview images, PDFs, text and video from a URL or a File.
- [Lightbox](https://tesserang.dev/components/lightbox.md): Open images full screen with zoom, swipe, thumbnails and captions.

---

Source of truth: https://tesserang.dev/media (this file is generated by `tools/gen-llm.mjs`).
