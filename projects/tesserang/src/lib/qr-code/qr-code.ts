import { ChangeDetectionStrategy, Component, computed, effect, inject, input, numberAttribute, output, untracked, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngQrError, TngQrErrorCorrection, TngQrMatrix, tngEncodeQr } from './qr-encoder';

/** Summary emitted by `encoded` after a successful render. */
export interface TngQrEncoded {
  /** Symbol version 1 to 40. */
  version: number;
  /** Error correction level actually used (H when a logo is set). */
  errorCorrection: TngQrErrorCorrection;
  /** Mask pattern chosen. */
  mask: number;
  /** Modules per side, without the quiet zone. */
  modules: number;
}

/** Export format of {@link TngQrCode.toDataUrl} and {@link TngQrCode.download}. */
export type TngQrFormat = 'svg' | 'png';

const NS = 'http://www.w3.org/2000/svg';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * A QR code generated in the browser by a built-in encoder (versions 1 to 40, levels L/M/Q/H, numeric, alphanumeric
 * and UTF-8 byte modes), drawn as one SVG path so it stays crisp at any size. The default colours are dark on light in
 * both themes on purpose: scanners need dark modules on a light background, so the code is never inverted.
 * A centre `logo` upgrades the level to H automatically.
 *
 * @example
 * ```html
 * <tng-qr-code [value]="text()" (encoded)="info.set($event)" ariaLabel="QR code for the invoice link" />
 * ```
 */
@Component({
  selector: 'tng-qr-code',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './qr-code.scss',
  host: {
    class: 'tng-qr-code',
    '[class.tng-qr-code--error]': '!!errorMessage()',
    '[attr.role]': 'view() ? "img" : null',
    '[attr.aria-label]': 'view() ? labelText() : null',
    '[style.width.px]': 'size()',
  },
  template: `
    @if (view(); as v) {
      <svg [attr.viewBox]="v.viewBox" [attr.width]="size()" [attr.height]="size()" shape-rendering="crispEdges" aria-hidden="true" focusable="false">
        <rect width="100%" height="100%" [attr.fill]="background()" />
        <path [attr.d]="v.path" [attr.fill]="foreground()" />
        @if (v.logo; as l) {
          <rect [attr.x]="l.x" [attr.y]="l.y" [attr.width]="l.w" [attr.height]="l.w" [attr.fill]="background()" />
          <image [attr.href]="logo()" [attr.x]="l.ix" [attr.y]="l.iy" [attr.width]="l.iw" [attr.height]="l.iw" preserveAspectRatio="xMidYMid meet" />
        }
      </svg>
    } @else if (errorMessage()) {
      <span class="tng-qr-code__error" role="alert">{{ errorMessage() }}</span>
    }
  `,
})
export class TngQrCode {
  private readonly i18n = inject(TngI18n);

  /** The text or URL to encode. An empty value renders nothing. */
  readonly value = input('');
  /** Rendered width and height in pixels (shrinks on narrow containers). */
  readonly size = input(192, { transform: numberAttribute });
  /** Error correction level: L 7%, M 15%, Q 25%, H 30% of the codewords can be recovered. */
  readonly errorCorrection = input<TngQrErrorCorrection>('M');
  /** Quiet zone around the code in modules. The standard asks for 4. */
  readonly margin = input(4, { transform: numberAttribute });
  /** Colour of the dark modules. Keep it dark: scanners need contrast against the background. */
  readonly foreground = input('#0f172a');
  /** Colour behind the code, quiet zone included. Stays light in dark mode on purpose. */
  readonly background = input('#ffffff');
  /** Optional URL or data URL of an image drawn in the centre; the level is raised to H. */
  readonly logo = input<string | null>(null);
  /** Share of the symbol width the logo area may cover (0.1 to 0.3). */
  readonly logoSize = input(0.2, { transform: numberAttribute });
  /** Assistive text read for the code. */
  readonly ariaLabel = input('QR code');
  /** Smallest symbol version to use (1 to 40), for codes that must keep one size. */
  readonly minVersion = input(1, { transform: numberAttribute });
  /** Text shown in place of the code when the value is too long for version 40 at the level. */
  readonly errorText = input('This value is too long for a QR code.');

  /** Emits the version, level and mask after each successful encode. */
  readonly encoded = output<TngQrEncoded>();
  /** Emits the error when the value cannot be encoded (for example too long for version 40). */
  readonly failed = output<TngQrError>();

  /** Level really used: H whenever a logo is shown. */
  readonly effectiveLevel = computed<TngQrErrorCorrection>(() => (this.logo() ? 'H' : this.errorCorrection()));

  private readonly result = computed<{ matrix: TngQrMatrix | null; error: TngQrError | null }>(() => {
    const text = this.value();
    if (!text) return { matrix: null, error: null };
    try {
      const minVersion = Math.min(40, Math.max(1, Math.floor(this.minVersion()) || 1));
      return { matrix: tngEncodeQr(text, this.effectiveLevel(), { minVersion }), error: null };
    } catch (e) {
      return { matrix: null, error: e instanceof TngQrError ? e : new TngQrError(String(e), 'invalid-option') };
    }
  });

  /** The encoded symbol, or null when the value is empty or could not be encoded. */
  readonly matrix = computed(() => this.result().matrix);
  /** The message shown in place of the code when encoding failed, otherwise null. */
  readonly errorMessage = computed(() =>
    this.result().error ? tngText(this.i18n, 'tng.qrCode.errorText', this.errorText(), 'This value is too long for a QR code.') : null,
  );
  /** The accessible name of the code. */
  protected readonly labelText = computed(() => tngText(this.i18n, 'tng.qrCode.ariaLabel', this.ariaLabel(), 'QR code'));

  protected readonly view = computed(() => this.makeView());

  constructor() {
    effect(() => {
      const { matrix, error } = this.result();
      untracked(() => {
        if (matrix) this.encoded.emit({ version: matrix.version, errorCorrection: matrix.errorCorrection, mask: matrix.mask, modules: matrix.size });
        else if (error) this.failed.emit(error);
      });
    });
  }

  private makeView(): QrView | null {
    const m = this.matrix();
    if (!m) return null;
    return buildView(m, Math.max(0, Math.floor(this.margin()) || 0), this.logo() ? clamp(this.logoSize(), 0.1, 0.3) : 0);
  }

  /** The code as a standalone SVG document string (empty string when there is nothing to draw). */
  toSvg(): string {
    const v = this.makeView();
    if (!v) return '';
    const bg = esc(this.background());
    const fg = esc(this.foreground());
    let body = `<rect width="${v.total}" height="${v.total}" fill="${bg}"/><path d="${v.path}" fill="${fg}"/>`;
    const logo = this.logo();
    if (v.logo && logo) {
      const l = v.logo;
      body += `<rect x="${l.x}" y="${l.y}" width="${l.w}" height="${l.w}" fill="${bg}"/><image href="${esc(logo)}" x="${l.ix}" y="${l.iy}" width="${l.iw}" height="${l.iw}" preserveAspectRatio="xMidYMid meet"/>`;
    }
    const px = this.size();
    return `<svg xmlns="${NS}" viewBox="${v.viewBox}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="${esc(this.labelText())}">${body}</svg>`;
  }

  /**
   * The code as a data URL. `svg` resolves at once; `png` draws on a canvas (browser only) at `pixels` wide, default twice `size`.
   */
  async toDataUrl(format: TngQrFormat = 'png', pixels?: number): Promise<string> {
    const v = this.makeView();
    if (!v) return '';
    if (format === 'svg') return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(this.toSvg());
    if (typeof document === 'undefined') throw new Error('PNG export needs a browser');
    const px = Math.round(pixels ?? this.size() * 2);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = px;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available');
    const k = px / v.total;
    ctx.fillStyle = this.background();
    ctx.fillRect(0, 0, px, px);
    ctx.save();
    ctx.scale(k, k);
    ctx.fillStyle = this.foreground();
    ctx.fill(new Path2D(v.path));
    ctx.restore();
    const logoUrl = this.logo();
    if (v.logo && logoUrl) {
      const l = v.logo;
      ctx.fillStyle = this.background();
      ctx.fillRect(l.x * k, l.y * k, l.w * k, l.w * k);
      const img = await loadImage(logoUrl);
      ctx.drawImage(img, l.ix * k, l.iy * k, l.iw * k, l.iw * k);
    }
    return canvas.toDataURL('image/png');
  }

  /** Saves the code as an SVG or PNG file through a temporary link (browser only). */
  async download(fileName = 'qr-code', format: TngQrFormat = 'png'): Promise<void> {
    if (typeof document === 'undefined') return;
    const url = await this.toDataUrl(format);
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName}.${format}`;
    a.click();
  }
}

interface QrView {
  viewBox: string;
  total: number;
  path: string;
  logo: { x: number; y: number; w: number; ix: number; iy: number; iw: number } | null;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
}

function buildView(m: TngQrMatrix, margin: number, logoShare: number): QrView {
  const n = m.size;
  const total = n + margin * 2;
  let x0 = 0;
  let x1 = -1;
  if (logoShare > 0) {
    const side = Math.max(3, Math.floor(n * logoShare));
    x0 = Math.floor((n - side) / 2);
    x1 = x0 + side - 1;
  }
  const lit = (x: number, y: number): boolean => m.modules[y * n + x] === 1 && !(x >= x0 && x <= x1 && y >= x0 && y <= x1 && !m.functionModules[y * n + x]);
  let path = '';
  for (let y = 0; y < n; y++) {
    let x = 0;
    while (x < n) {
      if (!lit(x, y)) {
        x++;
        continue;
      }
      let end = x;
      while (end < n && lit(end, y)) end++;
      path += `M${x + margin} ${y + margin}h${end - x}v1h-${end - x}z`;
      x = end;
    }
  }
  const logo = logoShare > 0 ? { x: x0 + margin, y: x0 + margin, w: x1 - x0 + 1, ix: x0 + margin + 1, iy: x0 + margin + 1, iw: x1 - x0 - 1 } : null;
  return { viewBox: `0 0 ${total} ${total}`, total, path, logo };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('The logo image could not be loaded'));
    img.src = src;
  });
}

/** Options of {@link tngQrSvg} and {@link tngQrDataUrl}. */
export interface TngQrExportOptions {
  /** Width and height in pixels. Default 192 for SVG; PNG defaults to twice that for sharp printing. */
  size?: number;
  /** Quiet zone in modules; the standard asks for 4 (default). */
  margin?: number;
  /** Error correction level, default `M`. */
  errorCorrection?: TngQrErrorCorrection;
  /** Colour of the dark modules, default black. */
  foreground?: string;
  /** Background colour, default white. */
  background?: string;
  /** Output of {@link tngQrDataUrl}: `png` (default, needs a browser) or `svg`. */
  format?: TngQrFormat;
}

/**
 * The QR code for `text` as a standalone SVG string, without any component. Returns `''` for an empty text and throws
 * `TngQrError` when the text is too long for a QR code.
 *
 * @example
 * ```ts
 * const svg = tngQrSvg('https://example.com/pay/1042', { size: 240 });
 * ```
 */
export function tngQrSvg(text: string, options: TngQrExportOptions = {}): string {
  if (!text) return '';
  const m = tngEncodeQr(text, options.errorCorrection ?? 'M');
  const v = buildView(m, Math.max(0, Math.floor(options.margin ?? 4)), 0);
  const px = Math.round(options.size ?? 192);
  return `<svg xmlns="${NS}" viewBox="${v.viewBox}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img"><rect width="${v.total}" height="${v.total}" fill="${esc(options.background ?? '#ffffff')}"/><path d="${v.path}" fill="${esc(options.foreground ?? '#000000')}"/></svg>`;
}

/**
 * The QR code for `text` as a data URL, ready for an `<img src>`, a download link or a print page, with no component and no
 * canvas code in your app. PNG (the default) is drawn on a canvas in the browser; `format: 'svg'` works anywhere, also on the server.
 *
 * @example
 * ```ts
 * img.src = await tngQrDataUrl(link, { size: 300 });
 * ```
 */
export async function tngQrDataUrl(text: string, options: TngQrExportOptions = {}): Promise<string> {
  if (!text) return '';
  if (options.format === 'svg') return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(tngQrSvg(text, options));
  if (typeof document === 'undefined') throw new Error('PNG export needs a browser; use format "svg" on the server');
  const m = tngEncodeQr(text, options.errorCorrection ?? 'M');
  const v = buildView(m, Math.max(0, Math.floor(options.margin ?? 4)), 0);
  const px = Math.round(options.size ?? 384);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  const k = px / v.total;
  ctx.fillStyle = options.background ?? '#ffffff';
  ctx.fillRect(0, 0, px, px);
  ctx.scale(k, k);
  ctx.fillStyle = options.foreground ?? '#000000';
  ctx.fill(new Path2D(v.path));
  return canvas.toDataURL('image/png');
}
