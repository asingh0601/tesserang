# Image cropper

> Crop, rotate and zoom an image before upload.

- Docs page: https://tesserang.dev/image-cropper
- Category: Media
- Selectors: `tng-image-cropper`
- Classes: `TngImageCropper`
- Import from: `tesserang/media`

## Overview

Crop, rotate, flip and zoom a picture before it is uploaded. The crop box always stays inside the picture, the result comes back as a `Blob` from `crop()`, and the EXIF orientation of photos is honoured. The demo picture is drawn in your browser; choose your own file to try a photo.

## When to use

Use image cropper when you need this: crop, rotate and zoom an image before upload.

## When not to use

If this is not quite what you need, look at: [Image, carousel, galleria](https://tesserang.dev/components/media.md) (image preview, before and after compare, carousels and galleries); [Lightbox](https://tesserang.dev/components/lightbox.md) (open images full screen with zoom, swipe, thumbnails and captions).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngImageCropper } from 'tesserang/media';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-image-cropper />
```

```ts
import { Component } from '@angular/core';
import { TngImageCropper } from 'tesserang/media';

@Component({
  selector: 'app-example',
  imports: [TngImageCropper],
  template: `
    <tng-image-cropper />
  `,
})
export class Example {}
```

## More examples

### Crop to a rectangle

```html
<tng-image-cropper
  #cropper
  [src]="file"
  (loaded)="info.set($event)"
  (cropChange)="size.set($event)"
  (failed)="problem.set($event)" />

<button (click)="save()">Crop</button>
```

```ts
private cropper = viewChild.required<TngImageCropper>('cropper');

async save() {
  const blob = await this.cropper().crop({ type: 'image/jpeg', quality: 0.9, maxWidth: 1200 });
  const body = new FormData();
  body.append('picture', blob, 'crop.jpg');
  await fetch('/api/avatar', { method: 'POST', body });
}
```

### Round avatar

```html
<tng-image-cropper
  #round
  [src]="file"
  shape="circle"
  [maxOutputWidth]="256"
  [maxOutputHeight]="256"
  [maskOutput]="true" />
```

```ts
const png = await this.round().crop({ type: 'image/png' }); // 256 x 256, transparent outside the circle
```

### Fixed ratio with your own presets

```html
<tng-image-cropper
  [src]="file"
  [aspectRatio]="2"
  [aspectPresets]="presets"
  [minOutputWidth]="200"
  [labels]="{ rotateLeft: 'Girar a la izquierda', reset: 'Restablecer' }" />
```

```ts
presets = [{ label: '2:1', value: 2 }, { label: '3:1', value: 3 }, { label: '1:1', value: 1 }];
// aspectRatio is two-way: [(aspectRatio)]="ratio"; null is free
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngImageCropper (`tng-image-cropper`)

Import: `import { TngImageCropper } from 'tesserang/media';`

An image cropper: drag the box or its eight handles, zoom with the wheel, pinch or slider, rotate by 90 degrees or freely, flip, lock an aspect ratio and pick a rectangle or circle mask. The crop box always stays inside the picture. EXIF orientation is applied, and pictures larger than `maxSourceSize` are scaled down on load. Call `crop()` to get the result as a Blob. Keyboard (focus the crop area): arrows move the box (Shift: 10 px), Alt+arrows resize it, plus and minus zoom, `[` and `]` rotate.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `string \| File \| Blob` | `null` | The picture: an address (URL or data URL), a File or a Blob. |
| `shape` | `'rect' \| 'circle'` | `'rect'` | `rect` for a rectangular box or `circle` for a round one (the aspect is then 1; the exported pixels stay square unless `maskOutput` is set). |
| `aspectPresets` | `TngAspectPreset[]` | `[ { label: 'Free', value: null }, { label: '1:1', value: 1 }, { label: '4:3', value: 4 / 3 }, { label: '16:9', value: 16 / 9 }, ]` | The buttons of the aspect row; an empty list hides the row. |
| `showToolbar` | `boolean` | `true` | Shows the toolbar; hide it to build your own and use the public methods. |
| `showGrid` | `boolean` | `true` | Shows the rule-of-thirds lines inside the box. |
| `height` | `string` | `'22rem'` | The height of the crop area, as a CSS length. |
| `maxZoom` | `number` | `8` | The largest zoom, as a multiple of the zoom that fits the picture. |
| `minOutputWidth` | `number` | `0` | The smallest result width in image pixels; the box cannot be made smaller than this (0 is no limit). |
| `minOutputHeight` | `number` | `0` | The smallest result height in image pixels (0 is no limit). |
| `maxOutputWidth` | `number` | `0` | The largest result width in pixels; a bigger crop is scaled down on export (0 is no limit). |
| `maxOutputHeight` | `number` | `0` | The largest result height in pixels (0 is no limit). |
| `maxSourceSize` | `number` | `8192` | Pictures with a side longer than this are scaled down when loaded (default 8192). |
| `background` | `string` | `'#ffffff'` | The colour behind the picture in a JPEG result, where the picture does not cover the box. |
| `maskOutput` | `boolean` | `false` | With the circle shape, makes the area outside the circle transparent in the result (it is square pixels otherwise). |
| `labels` | `Partial<TngImageCropperLabels>` | `{}` | Replaces any of the texts of the cropper (for translation). |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(aspectRatio)]` | `number` | `null` | Width divided by height of the box; `null` is free (two-way). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(loaded)` | `TngCropLoaded` | Emits when the picture has been loaded and decoded. |
| `(cropChange)` | `{ width: number; height: number }` | Emits the size in pixels the result would have, whenever the box, zoom or limits change. |
| `(failed)` | `TngCropFailure` | Emits when the picture cannot be read or the crop cannot be exported (for example a CORS tainted canvas). |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `crop` | `(options: TngCropOptions = {}): Promise<Blob>` | Renders the cropped area to a Blob. Rejects (and emits `failed`) when there is no picture or the canvas is tainted. |
| `rotate` | `(direction: 1 \| -1): void` | Rotates by 90 degrees (1 is clockwise, -1 counter-clockwise) and resets the box and zoom. |
| `setFineRotation` | `(degrees: number): void` | Sets the fine rotation in degrees (kept between -45 and 45); the picture zooms in as far as needed to cover the box. |
| `flip` | `(axis: 'horizontal' \| 'vertical'): void` | Mirrors the picture horizontally or vertically. |
| `zoomBy` | `(factor: number): void` | Multiplies the zoom by `factor` around the middle of the box. |
| `setZoom` | `(zoom: number): void` | Sets the zoom as a multiple of the zoom that fits the picture (1 is fit). |
| `reset` | `(): void` | Puts the picture, zoom, rotation and box back to the start. |

## Accessibility and keyboard

- Focus the crop area with `Tab`. Arrow keys move the box by 1 px (`Shift`: 10 px); with `Alt` they resize it.
- `+` and `-` zoom; `[` and `]` rotate by 90 degrees. The toolbar has the same actions plus a fine rotation slider.
- Mouse: drag the box to move it, the eight handles to resize it, the area around it to move the picture, the wheel to zoom.
- Touch: drag the same way, and pinch with two fingers to zoom. The handles grow on touch screens.
- TngImageCropper: Keyboard (focus the crop area): arrows move the box (Shift: 10 px), Alt+arrows resize it, plus and minus zoom, `[` and `]` rotate.

## Related

- [Image, carousel, galleria](https://tesserang.dev/components/media.md): Image preview, before and after compare, carousels and galleries.
- [Lightbox](https://tesserang.dev/components/lightbox.md): Open images full screen with zoom, swipe, thumbnails and captions.

---

Source of truth: https://tesserang.dev/image-cropper (this file is generated by `tools/gen-llm.mjs`).
