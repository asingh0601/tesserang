# QR code

> A QR code generated in the browser, no image service.

- Docs page: https://tesserang.dev/qr-code
- Category: Display
- Selectors: `tng-qr-code`
- Classes: `TngQrCode`
- Import from: `tesserang`

## When to use

Use qR code when you need this: a QR code generated in the browser, no image service.

## When not to use

If this is not quite what you need, look at: [Account blocks](https://tesserang.dev/components/auth-blocks.md) (login card, code verification, profile menu, API keys and sessions); [Copy button](https://tesserang.dev/components/copy-button.md) (copy text to the clipboard with feedback); [Tag, avatar, card, stat](https://tesserang.dev/components/display.md) (labels, avatars, cards, stat tiles, segmented controls, breadcrumbs and code blocks); [Flags](https://tesserang.dev/components/flags.md) (country flags as inline SVG, with a searchable gallery).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngQrCode } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-qr-code [value]="text()" (encoded)="info.set($event)" ariaLabel="QR code for the invoice link" />
```

```ts
import { Component } from '@angular/core';
import { TngQrCode } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngQrCode],
  template: `
    <tng-qr-code [value]="text()" (encoded)="info.set($event)" ariaLabel="QR code for the invoice link" />
  `,
})
export class Example {}
```

## More examples

### qr-code.demos.levels

```html
@for (l of ['L', 'M', 'Q', 'H']; track l) {
  <tng-qr-code [value]="text()" [errorCorrection]="l" [size]="132" />
}
```

```ts
import { TngQrCode, TngQrEncoded } from 'tesserang';

@Component({ imports: [TngQrCode], /* ... */ })
export class Demo {
  text = signal('https://example.com/invoices/10442?pay=1');
  info = signal<TngQrEncoded | null>(null);
}
```

### qr-code.demos.colors

```html
<tng-qr-code value="https://tesserang.dev" foreground="#0b3a5b" background="#fff7e6" [size]="140" />
<tng-qr-code value="https://tesserang.dev" [margin]="1" [size]="140" />
```

### qr-code.demos.logo

```html
<tng-qr-code value="https://tesserang.dev/docs/qr-code" [logo]="logoUrl" [size]="180" />
```

```ts
import { TngQrCode } from 'tesserang';

@Component({ imports: [TngQrCode], /* ... */ })
export class Demo {
  logoUrl = '/assets/brand-mark.svg'; // or a data URL; the level becomes H automatically
}
```

### qr-code.demos.download

```html
<tng-qr-code #qr value="WIFI:T:WPA;S:Office guest;P:correct-horse-battery;;" [size]="160" />
<button tng-button (click)="qr.download('guest-wifi', 'svg')">Download SVG</button>
<button tng-button (click)="qr.download('guest-wifi', 'png')">Download PNG</button>
```

```ts
import { TngButton, TngQrCode } from 'tesserang';

@Component({ imports: [TngQrCode, TngButton], /* ... */ })
export class Demo {
  qr = viewChild.required<TngQrCode>('qr');

  async asDataUrl() {
    const svg = this.qr().toSvg();                 // string, for print or e-mail templates
    const png = await this.qr().toDataUrl('png');  // data:image/png;base64,...
  }
}
```

### qr-code.demos.tooLong

```html
<tng-qr-code [value]="value" errorText="This text is too long to fit in a QR code." (failed)="onFailed($event)" />
```

```ts
import { TngQrCode, TngQrError } from 'tesserang';

onFailed(e: TngQrError) {
  console.warn(e.code, e.message); // 'too-long'
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngQrCode (`tng-qr-code`)

Import: `import { TngQrCode } from 'tesserang';`

A QR code generated in the browser by a built-in encoder (versions 1 to 40, levels L/M/Q/H, numeric, alphanumeric and UTF-8 byte modes), drawn as one SVG path so it stays crisp at any size. The default colours are dark on light in both themes on purpose: scanners need dark modules on a light background, so the code is never inverted. A centre `logo` upgrades the level to H automatically.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | `''` | The text or URL to encode. An empty value renders nothing. |
| `size` | `number` | `192` | Rendered width and height in pixels (shrinks on narrow containers). |
| `errorCorrection` | `TngQrErrorCorrection` | `'M'` | Error correction level: L 7%, M 15%, Q 25%, H 30% of the codewords can be recovered. |
| `margin` | `number` | `4` | Quiet zone around the code in modules. The standard asks for 4. |
| `foreground` | `string` | `'#0f172a'` | Colour of the dark modules. Keep it dark: scanners need contrast against the background. |
| `background` | `string` | `'#ffffff'` | Colour behind the code, quiet zone included. Stays light in dark mode on purpose. |
| `logo` | `string` | `null` | Optional URL or data URL of an image drawn in the centre; the level is raised to H. |
| `logoSize` | `number` | `0.2` | Share of the symbol width the logo area may cover (0.1 to 0.3). |
| `ariaLabel` | `string` | `'QR code'` | Assistive text read for the code. |
| `minVersion` | `number` | `1` | Smallest symbol version to use (1 to 40), for codes that must keep one size. |
| `errorText` | `string` | `'This value is too long for a QR code.'` | Text shown in place of the code when the value is too long for version 40 at the level. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(encoded)` | `TngQrEncoded` | Emits the version, level and mask after each successful encode. |
| `(failed)` | `TngQrError` | Emits the error when the value cannot be encoded (for example too long for version 40). |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `toSvg` | `(): string` | The code as a standalone SVG document string (empty string when there is nothing to draw). |
| `toDataUrl` | `(format: TngQrFormat = 'png', pixels?: number): Promise<string>` | The code as a data URL. `svg` resolves at once; `png` draws on a canvas (browser only) at `pixels` wide, default twice `size`. |
| `download` | `(fileName = 'qr-code', format: TngQrFormat = 'png'): Promise<void>` | Saves the code as an SVG or PNG file through a temporary link (browser only). |

## Related

- [Account blocks](https://tesserang.dev/components/auth-blocks.md): Login card, code verification, profile menu, API keys and sessions.
- [Copy button](https://tesserang.dev/components/copy-button.md): Copy text to the clipboard with feedback.
- [Tag, avatar, card, stat](https://tesserang.dev/components/display.md): Labels, avatars, cards, stat tiles, segmented controls, breadcrumbs and code blocks.
- [Flags](https://tesserang.dev/components/flags.md): Country flags as inline SVG, with a searchable gallery.

---

Source of truth: https://tesserang.dev/qr-code (this file is generated by `tools/gen-llm.mjs`).
