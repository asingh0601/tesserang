# File preview

> Preview images, PDFs, text and video from a URL or a File.

- Docs page: https://tesserang.dev/file-preview
- Category: Media
- Selectors: `tng-file-preview`
- Classes: `TngFilePreview`
- Import from: `tesserang/editors`

## Overview

Shows a file from an address, a `Blob` or a `File`: pictures, PDFs in the browser's own viewer, text and code, JSON (pretty-printed), CSV as a table, audio and video, and a download card for everything else. The type comes from the MIME type, then from the file extension. Content is only ever shown as text, never run or inserted as HTML.

## When to use

Use file preview when you need this: preview images, PDFs, text and video from a URL or a File.

## When not to use

If this is not quite what you need, look at: [Lightbox](https://tesserang.dev/components/lightbox.md) (open images full screen with zoom, swipe, thumbnails and captions); [Image, carousel, galleria](https://tesserang.dev/components/media.md) (image preview, before and after compare, carousels and galleries); [Media player](https://tesserang.dev/components/media-player.md) (audio and video with captions, speed control and a waveform).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngFilePreview } from 'tesserang/editors';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-file-preview [source]="file" (loaded)="ready($event)" (failed)="problem($event)" />
<tng-file-preview source="/reports/summary.pdf" height="40rem" />
```

```ts
import { Component } from '@angular/core';
import { TngFilePreview } from 'tesserang/editors';

@Component({
  selector: 'app-example',
  imports: [TngFilePreview],
  template: `
    <tng-file-preview [source]="file" (loaded)="ready($event)" (failed)="problem($event)" />
    <tng-file-preview source="/reports/summary.pdf" height="40rem" />
  `,
})
export class Example {
  protected readonly file = []; // your data
  protected ready(): void {
    // your code
  }
  protected problem(): void {
    // your code
  }
}
```

## More examples

### One component, many kinds of file

```html
<tng-file-preview [source]="sample.source" [name]="sample.name" height="22rem"
  (loaded)="onLoaded($event)" (failed)="onFailed($event)" />
```

```ts
import { TngFilePreview, TngFilePreviewError, TngFilePreviewInfo } from 'tesserang/editors';

export class Viewer {
  sample = { source: new Blob(['{"a":1}'], { type: 'application/json' }), name: 'data.json' };

  onLoaded(i: TngFilePreviewInfo) { console.log(i.kind, i.name, i.size); }
  // reason: 'invalid-url' | 'too-large' | 'empty' | 'binary' | 'unsupported' | 'network' | 'media'
  onFailed(e: TngFilePreviewError) { console.warn(e.reason, e.message); }
}
```

### Preview a file from the user's computer

```html
<input type="file" (change)="pick($event)" />
<tng-file-preview [source]="file()" height="20rem" />
```

```ts
file = signal<File | null>(null);

pick(e: Event) {
  this.file.set((e.target as HTMLInputElement).files?.[0] ?? null);
}
```

### From an address, including a missing file and an unsafe address

```html
<tng-file-preview source="/reports/summary.pdf" height="40rem" />
<tng-file-preview [source]="address" name="landscape.png" (failed)="problem($event)" />
```

```ts
// Pictures, audio, video and PDFs are given to the browser as they are. Text, JSON and CSV are read with fetch
// (the server needs CORS headers on another origin). javascript:, file: and similar addresses are refused.
address = '/assets/does-not-exist.txt';
```

### Size limits: maxSize and maxTextSize

```html
<tng-file-preview [source]="blob" name="server.log" [maxTextSize]="600" [maxSize]="2048" />
```

```ts
// maxSize: bytes above which the file is refused (default 50 MB).
// maxTextSize: bytes of text that are read and shown (default 1 MB); the rest is cut with a note.
// maxRows: CSV rows shown (default 500).
```

### Translated texts and no header

```html
<tng-file-preview [source]="null" [showHeader]="false"
  [labels]="{ empty: 'Elija un archivo para ver una vista previa.' }" />
```

```ts
// TngFilePreviewLabels: region, loading, empty, emptyFile, tooLarge, unsupported, error, invalidUrl, binary,
// download, truncated, rowsTruncated, jsonInvalid, pdfFallback, textArea. {size}, {max} and {n} are filled in.
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngFilePreview (`tng-file-preview`)

Import: `import { TngFilePreview } from 'tesserang/editors';`

Shows a file from an address, a `Blob` or a `File`: pictures, PDFs (in the browser's own viewer), plain text and code (size-capped and always shown as text), JSON (pretty-printed), CSV and TSV (as a table), audio and video, and a download card for everything else. The type is taken from the MIME type, then from the file extension. Nothing from the file is ever run or inserted as HTML, object addresses are revoked when the file changes or the component is destroyed, and files over `maxSize` are refused with a message.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `source` | `string \| Blob \| File` | `null` | What to preview: an address (string), a `Blob` or a `File`. Empty shows a note. |
| `name` | `string` | `''` | File name used for the header, the extension check and the download; defaults to the name of a `File` or the end of the address. |
| `type` | `string` | `''` | MIME type that overrides the one of the `Blob` or the address. |
| `maxSize` | `number` | `52_428_800` | Files larger than this many bytes are not previewed (a `Blob` is checked at once, an address needs a text file or a Content-Length header). |
| `maxTextSize` | `number` | `1_048_576` | How many bytes of a text, code, JSON or CSV file are read and shown; the rest is cut with a note. |
| `maxRows` | `number` | `500` | How many CSV rows are shown. |
| `csvHeader` | `boolean` | `true` | Treat the first CSV row as column headings. |
| `wrap` | `boolean` | `false` | Wrap long lines of text instead of scrolling sideways. |
| `showHeader` | `boolean` | `true` | Show the bar with the file name, type, size and download link. |
| `showDownload` | `boolean` | `true` | Show the download link. |
| `height` | `string` | `'32rem'` | Height of the preview area (any CSS length); text and tables scroll inside it. |
| `highlight` | `boolean` | `true` | Colours JSON and code by syntax. |
| `formatTools` | `boolean` | `true` | Shows the format menu (indent, minify, sort keys) above JSON and code. |
| `labels` | `Partial<TngFilePreviewLabels>` | `{}` | Replaces some or all of the English texts, for translation. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(loaded)` | `TngFilePreviewInfo` | Emits when the file is shown (a picture or media file has loaded, or text has been read). |
| `(failed)` | `TngFilePreviewError` | Emits when the file cannot be shown, with the reason. |

## Accessibility and keyboard

- The component is a `region` named after the file. The scrolling text and table areas are focusable regions, so the arrow keys, Page Up and Page Down scroll them from the keyboard.
- CSV uses a real `table` with column headers. Loading is announced with `role="status"`, errors with `role="alert"`; audio and video use the browser's own controls.
- Every text is replaceable through `labels`. Colours come from the `--tng-*` tokens, so dark mode follows the theme.

## Related

- [Lightbox](https://tesserang.dev/components/lightbox.md): Open images full screen with zoom, swipe, thumbnails and captions.
- [Image, carousel, galleria](https://tesserang.dev/components/media.md): Image preview, before and after compare, carousels and galleries.
- [Media player](https://tesserang.dev/components/media-player.md): Audio and video with captions, speed control and a waveform.

---

Source of truth: https://tesserang.dev/file-preview (this file is generated by `tools/gen-llm.mjs`).
