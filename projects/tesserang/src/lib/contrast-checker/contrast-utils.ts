/** A colour as red, green and blue (0 to 255, whole numbers) and alpha (0 to 1). */
export interface TngRgba {
  /** Red, 0 to 255. */
  r: number;
  /** Green, 0 to 255. */
  g: number;
  /** Blue, 0 to 255. */
  b: number;
  /** Opacity, 0 (transparent) to 1 (opaque). */
  a: number;
}

/** A colour as hue (0 to 360), saturation and lightness (0 to 100) and alpha (0 to 1). */
export interface TngHsla {
  /** Hue in degrees, 0 to 360. */
  h: number;
  /** Saturation, 0 to 100. */
  s: number;
  /** Lightness, 0 to 100. */
  l: number;
  /** Opacity, 0 to 1. */
  a: number;
}

/** The WCAG 2.x results for one contrast ratio. */
export interface TngContrastLevels {
  /** Normal text, AA: at least 4.5. */
  aaNormal: boolean;
  /** Normal text, AAA: at least 7. */
  aaaNormal: boolean;
  /** Large text (18pt or 14pt bold and up), AA: at least 3. */
  aaLarge: boolean;
  /** Large text, AAA: at least 4.5. */
  aaaLarge: boolean;
  /** User interface components and graphics, AA: at least 3. */
  ui: boolean;
}

/** A colour that would pass, as returned by {@link tngSuggestPassing}. */
export interface TngContrastSuggestion {
  /** The suggested colour as `#rrggbb` (or `#rrggbbaa` when it is not opaque). */
  color: string;
  /** Contrast ratio of the pair when the suggestion is used. */
  ratio: number;
  /** Which of the two colours was changed. */
  changed: 'foreground' | 'background';
  /** How far the lightness moved, in percentage points (positive: lighter, negative: darker). */
  lightnessDelta: number;
}

/** Options of {@link tngSuggestPassing}. */
export interface TngSuggestOptions {
  /** The ratio to reach. Default 4.5 (AA, normal text). */
  target?: number;
  /** What to adjust: only the text colour, only the background, or both. Default `foreground`. */
  adjust?: 'foreground' | 'background' | 'both';
  /** Colour that transparent colours are composited on. Default white. */
  backdrop?: string | TngRgba;
}

/** WCAG 2.x thresholds. */
export const TNG_CONTRAST_AA = 4.5;
/** WCAG 2.x AAA threshold for normal text. */
export const TNG_CONTRAST_AAA = 7;
/** WCAG 2.x AA threshold for large text and user interface components. */
export const TNG_CONTRAST_LARGE = 3;

const NAMED = (
  'aliceblue:f0f8ff,antiquewhite:faebd7,aqua:00ffff,aquamarine:7fffd4,azure:f0ffff,beige:f5f5dc,bisque:ffe4c4,black:000000,' +
  'blanchedalmond:ffebcd,blue:0000ff,blueviolet:8a2be2,brown:a52a2a,burlywood:deb887,cadetblue:5f9ea0,chartreuse:7fff00,' +
  'chocolate:d2691e,coral:ff7f50,cornflowerblue:6495ed,cornsilk:fff8dc,crimson:dc143c,cyan:00ffff,darkblue:00008b,' +
  'darkcyan:008b8b,darkgoldenrod:b8860b,darkgray:a9a9a9,darkgreen:006400,darkgrey:a9a9a9,darkkhaki:bdb76b,darkmagenta:8b008b,' +
  'darkolivegreen:556b2f,darkorange:ff8c00,darkorchid:9932cc,darkred:8b0000,darksalmon:e9967a,darkseagreen:8fbc8f,' +
  'darkslateblue:483d8b,darkslategray:2f4f4f,darkslategrey:2f4f4f,darkturquoise:00ced1,darkviolet:9400d3,deeppink:ff1493,' +
  'deepskyblue:00bfff,dimgray:696969,dimgrey:696969,dodgerblue:1e90ff,firebrick:b22222,floralwhite:fffaf0,forestgreen:228b22,' +
  'fuchsia:ff00ff,gainsboro:dcdcdc,ghostwhite:f8f8ff,gold:ffd700,goldenrod:daa520,gray:808080,green:008000,greenyellow:adff2f,' +
  'grey:808080,honeydew:f0fff0,hotpink:ff69b4,indianred:cd5c5c,indigo:4b0082,ivory:fffff0,khaki:f0e68c,lavender:e6e6fa,' +
  'lavenderblush:fff0f5,lawngreen:7cfc00,lemonchiffon:fffacd,lightblue:add8e6,lightcoral:f08080,lightcyan:e0ffff,' +
  'lightgoldenrodyellow:fafad2,lightgray:d3d3d3,lightgreen:90ee90,lightgrey:d3d3d3,lightpink:ffb6c1,lightsalmon:ffa07a,' +
  'lightseagreen:20b2aa,lightskyblue:87cefa,lightslategray:778899,lightslategrey:778899,lightsteelblue:b0c4de,lightyellow:ffffe0,' +
  'lime:00ff00,limegreen:32cd32,linen:faf0e6,magenta:ff00ff,maroon:800000,mediumaquamarine:66cdaa,mediumblue:0000cd,' +
  'mediumorchid:ba55d3,mediumpurple:9370db,mediumseagreen:3cb371,mediumslateblue:7b68ee,mediumspringgreen:00fa9a,' +
  'mediumturquoise:48d1cc,mediumvioletred:c71585,midnightblue:191970,mintcream:f5fffa,mistyrose:ffe4e1,moccasin:ffe4b5,' +
  'navajowhite:ffdead,navy:000080,oldlace:fdf5e6,olive:808000,olivedrab:6b8e23,orange:ffa500,orangered:ff4500,orchid:da70d6,' +
  'palegoldenrod:eee8aa,palegreen:98fb98,paleturquoise:afeeee,palevioletred:db7093,papayawhip:ffefd5,peachpuff:ffdab9,peru:cd853f,' +
  'pink:ffc0cb,plum:dda0dd,powderblue:b0e0e6,purple:800080,rebeccapurple:663399,red:ff0000,rosybrown:bc8f8f,royalblue:4169e1,' +
  'saddlebrown:8b4513,salmon:fa8072,sandybrown:f4a460,seagreen:2e8b57,seashell:fff5ee,sienna:a0522d,silver:c0c0c0,skyblue:87ceeb,' +
  'slateblue:6a5acd,slategray:708090,slategrey:708090,snow:fffafa,springgreen:00ff7f,steelblue:4682b4,tan:d2b48c,teal:008080,' +
  'thistle:d8bfd8,tomato:ff6347,turquoise:40e0d0,violet:ee82ee,wheat:f5deb3,white:ffffff,whitesmoke:f5f5f5,yellow:ffff00,' +
  'yellowgreen:9acd32'
)
  .split(',')
  .reduce<Record<string, string>>((m, p) => {
    const [k, v] = p.split(':');
    m[k] = v;
    return m;
  }, {});

/** The CSS colour names the parser knows (lower case), for autocomplete lists. */
export const TNG_NAMED_COLORS: readonly string[] = Object.keys(NAMED);

const NUM = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Reads one number or percentage: `128`, `50%`. Returns null when it is neither. `scale` is what 100% means. */
function readNumber(token: string, scale: number): number | null {
  if (token.endsWith('%')) {
    const body = token.slice(0, -1);
    return NUM.test(body) ? (parseFloat(body) / 100) * scale : null;
  }
  return NUM.test(token) ? parseFloat(token) : null;
}

/** Reads a hue: a plain number is degrees, or `deg`, `grad`, `rad` and `turn`. */
function readHue(token: string): number | null {
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(deg|grad|rad|turn)?$/.exec(token);
  if (!m) return null;
  const n = parseFloat(m[1]);
  const deg = m[2] === 'grad' ? n * 0.9 : m[2] === 'rad' ? (n * 180) / Math.PI : m[2] === 'turn' ? n * 360 : n;
  return ((deg % 360) + 360) % 360;
}

function readAlpha(token: string | undefined): number | null {
  if (token === undefined) return 1;
  const v = readNumber(token, 1);
  return v === null ? null : clamp(v, 0, 1);
}

/**
 * Reads a CSS colour: `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa` (the `#` is optional), `rgb()` and `rgba()` (commas or spaces, numbers or percentages,
 * alpha after a comma or a slash), `hsl()` and `hsla()` (hue in deg, grad, rad or turn), `transparent` and the 148 CSS colour names.
 * Returns null when the text is not a colour.
 */
export function tngParseColor(input: string): TngRgba | null {
  if (typeof input !== 'string') return null;
  const v = input.trim().toLowerCase();
  if (!v) return null;
  if (v === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  if (NAMED[v]) return fromHex(NAMED[v]);
  const hex = /^#?([0-9a-f]+)$/.exec(v);
  if (hex && [3, 4, 6, 8].includes(hex[1].length) && (v.startsWith('#') || hex[1].length === 3 || hex[1].length === 6)) {
    let h = hex[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join('');
    return fromHex(h);
  }
  const fn = /^(rgba?|hsla?)\(\s*([^()]*?)\s*\)$/.exec(v);
  if (!fn) return null;
  const parts = fn[2].split(/\s*[,/]\s*|\s+/).filter((p) => p !== '');
  if (parts.length !== 3 && parts.length !== 4) return null;
  const a = readAlpha(parts[3]);
  if (a === null) return null;
  if (fn[1].startsWith('rgb')) {
    const c = parts.slice(0, 3).map((p) => readNumber(p, 255));
    if (c.some((n) => n === null)) return null;
    const [r, g, b] = c.map((n) => Math.round(clamp(n as number, 0, 255)));
    return { r, g, b, a };
  }
  const h = readHue(parts[0]);
  const s = readNumber(parts[1], 100);
  const l = readNumber(parts[2], 100);
  if (h === null || s === null || l === null) return null;
  return tngHslToRgb({ h, s: clamp(s, 0, 100), l: clamp(l, 0, 100), a });
}

function fromHex(h: string): TngRgba {
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
    a: h.length === 8 ? Math.round((parseInt(h.slice(6, 8), 16) / 255) * 1000) / 1000 : 1,
  };
}

/** Converts HSL to RGB. */
export function tngHslToRgb(c: TngHsla): TngRgba {
  const h = (((c.h % 360) + 360) % 360) / 360;
  const s = clamp(c.s, 0, 100) / 100;
  const l = clamp(c.l, 0, 100) / 100;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t: number) => {
    const u = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (u < 1 / 6) return p + (q - p) * 6 * u;
    if (u < 1 / 2) return q;
    if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6;
    return p;
  };
  const to = (n: number) => Math.round(clamp(n, 0, 1) * 255);
  return s === 0 ? { r: to(l), g: to(l), b: to(l), a: c.a } : { r: to(f(h + 1 / 3)), g: to(f(h)), b: to(f(h - 1 / 3)), a: c.a };
}

/** Converts RGB to HSL. */
export function tngRgbToHsl(c: TngRgba): TngHsla {
  const r = c.r / 255;
  const g = c.g / 255;
  const b = c.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l: l * 100, a: c.a };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: ((h * 60) % 360 + 360) % 360, s: s * 100, l: l * 100, a: c.a };
}

/** Formats a colour as `#rrggbb`, or `#rrggbbaa` when it is not fully opaque. */
export function tngColorToHex(c: TngRgba): string {
  const h = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');
  return '#' + h(c.r) + h(c.g) + h(c.b) + (c.a < 1 ? h(c.a * 255) : '');
}

/** Puts `top` over `bottom` (normal alpha blending). The result is opaque when `bottom` is. */
export function tngCompositeColor(top: TngRgba, bottom: TngRgba): TngRgba {
  const a = top.a + bottom.a * (1 - top.a);
  if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  const mix = (t: number, b2: number) => (t * top.a + b2 * bottom.a * (1 - top.a)) / a;
  return { r: Math.round(mix(top.r, bottom.r)), g: Math.round(mix(top.g, bottom.g)), b: Math.round(mix(top.b, bottom.b)), a };
}

/** WCAG relative luminance of a colour, 0 (black) to 1 (white). Alpha is ignored. */
export function tngRelativeLuminance(c: Pick<TngRgba, 'r' | 'g' | 'b'>): number {
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}

function toRgba(c: string | TngRgba): TngRgba | null {
  return typeof c === 'string' ? tngParseColor(c) : c;
}

/** Contrast of two opaque colours. */
function ratioOpaque(a: TngRgba, b: TngRgba): number {
  const l1 = tngRelativeLuminance(a);
  const l2 = tngRelativeLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/**
 * The two colours of a pair as they really look: the background over the `backdrop`, then the text over that.
 * Returns null when a colour cannot be read.
 */
export function tngResolveColors(
  foreground: string | TngRgba,
  background: string | TngRgba,
  backdrop: string | TngRgba = '#ffffff',
): { foreground: TngRgba; background: TngRgba } | null {
  const fg = toRgba(foreground);
  const bg = toRgba(background);
  const back = toRgba(backdrop) ?? { r: 255, g: 255, b: 255, a: 1 };
  if (!fg || !bg) return null;
  const base = tngCompositeColor(bg, tngCompositeColor(back, { r: 255, g: 255, b: 255, a: 1 }));
  return { foreground: tngCompositeColor(fg, base), background: base };
}

/**
 * The WCAG 2.x contrast ratio of two colours, 1 to 21 (black on white is 21). Colours may be text or `TngRgba`. A colour with alpha is
 * composited: the background over `backdrop` (white unless given), then the text over that. Returns NaN when a colour cannot be read.
 */
export function tngContrastRatio(foreground: string | TngRgba, background: string | TngRgba, backdrop: string | TngRgba = '#ffffff'): number {
  const r = tngResolveColors(foreground, background, backdrop);
  return r ? ratioOpaque(r.foreground, r.background) : NaN;
}

/** Which WCAG 2.x levels a contrast ratio reaches. The ratio is compared as it is, never rounded up. */
export function tngContrastLevels(ratio: number): TngContrastLevels {
  const ok = Number.isFinite(ratio);
  return {
    aaNormal: ok && ratio >= TNG_CONTRAST_AA,
    aaaNormal: ok && ratio >= TNG_CONTRAST_AAA,
    aaLarge: ok && ratio >= TNG_CONTRAST_LARGE,
    aaaLarge: ok && ratio >= TNG_CONTRAST_AA,
    ui: ok && ratio >= TNG_CONTRAST_LARGE,
  };
}

/** Formats a ratio for display with two decimals, cut and not rounded (4.499 shows 4.49, so it never looks like a pass). */
export function tngFormatContrast(ratio: number): string {
  if (!Number.isFinite(ratio)) return '-';
  return (Math.floor(ratio * 100 + 1e-9) / 100).toFixed(2);
}

/**
 * Colours that would reach the target ratio, closest first. The hue and saturation stay, only the lightness moves, in the smallest step
 * (about 0.25 points) that passes after rounding to 8-bit colour. Each adjustable colour gives up to two candidates: lighter and darker.
 * Returns an empty array when the pair already passes or a colour cannot be read.
 *
 * @example
 * ```ts
 * tngSuggestPassing('#999999', '#ffffff')[0].color; // a darker grey, about #767676
 * ```
 */
export function tngSuggestPassing(foreground: string | TngRgba, background: string | TngRgba, options: TngSuggestOptions = {}): TngContrastSuggestion[] {
  const target = options.target ?? TNG_CONTRAST_AA;
  const adjust = options.adjust ?? 'foreground';
  const backdrop = options.backdrop ?? '#ffffff';
  const fg = toRgba(foreground);
  const bg = toRgba(background);
  if (!fg || !bg || !Number.isFinite(target)) return [];
  const ratioOf = (f: TngRgba, b: TngRgba) => tngContrastRatio(f, b, backdrop);
  if (ratioOf(fg, bg) >= target) return [];
  const out: TngContrastSuggestion[] = [];
  const probe = (which: 'foreground' | 'background') => {
    const base = which === 'foreground' ? fg : bg;
    const hsl = tngRgbToHsl(base);
    for (const dir of [-1, 1]) {
      for (let step = 1; step <= 400; step++) {
        const l = hsl.l + dir * step * 0.25;
        if (l < 0 || l > 100) break;
        const cand = tngHslToRgb({ ...hsl, l });
        const ratio = which === 'foreground' ? ratioOf(cand, bg) : ratioOf(fg, cand);
        if (ratio >= target) {
          out.push({ color: tngColorToHex(cand), ratio, changed: which, lightnessDelta: dir * step * 0.25 });
          break;
        }
      }
    }
  };
  if (adjust !== 'background') probe('foreground');
  if (adjust !== 'foreground') probe('background');
  const seen = new Set<string>();
  return out
    .sort((x, y) => Math.abs(x.lightnessDelta) - Math.abs(y.lightnessDelta))
    .filter((s) => {
      const k = s.changed + s.color;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
}
