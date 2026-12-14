import { DOCUMENT } from '@angular/common';
import { CSP_NONCE, DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { TNG_THEME_DEFAULTS, TngPalette, TngPaletteTokens } from './theme-defaults';
import { tngBrandTokens, tngExportTokens, TngTokenExportOptions, TngTokenFormat } from './tokens-export';

export type TngMode = 'light' | 'dark' | 'system';

const DEFAULT_MODE_KEY = 'tng-mode';
const DEFAULT_BRAND_KEY = 'tng-brand';

/**
 * Switches light, dark or system mode and remembers the choice.
 *
 * @example
 * ```ts
 * const css = inject(TngTheme).exportTokens('css');
 * ```
 */
@Injectable({ providedIn: 'root' })
export class TngTheme {
  private readonly doc = inject(DOCUMENT);
  private readonly defaults = inject(TNG_THEME_DEFAULTS, { optional: true });
  private readonly overridden = new Set<string>();
  private readonly nonce = inject(CSP_NONCE, { optional: true });
  private readonly paletteTokens: { light: TngPaletteTokens; dark: TngPaletteTokens } = { light: {}, dark: {} };
  private paletteSheet: CSSStyleSheet | null = null;
  private paletteStyle: HTMLStyleElement | null = null;
  private get modeKey(): string {
    return this.defaults?.storageKeys?.mode ?? DEFAULT_MODE_KEY;
  }
  private get brandKey(): string {
    return this.defaults?.storageKeys?.brand ?? DEFAULT_BRAND_KEY;
  }
  readonly mode = signal<TngMode>(this.read());
  private readonly systemDark = signal(false);
  /**
   * The mode that is showing right now: `light` or `dark`. `system` is resolved through the operating system setting and follows
   * it live. Use it for colours that are set in code (chart options, canvas, inline styles) which a stylesheet cannot reach.
   */
  readonly resolved = computed<'light' | 'dark'>(() => (this.mode() === 'system' ? (this.systemDark() ? 'dark' : 'light') : (this.mode() as 'light' | 'dark')));
  /** The brand colour chosen at runtime, or null while the stylesheet default is in use. */
  readonly brand = signal<string | null>(null);

  constructor() {
    this.apply(this.mode());
    const mq = this.doc.defaultView?.matchMedia?.('(prefers-color-scheme: dark)');
    if (mq) {
      this.systemDark.set(mq.matches);
      const on = (e: MediaQueryListEvent): void => this.systemDark.set(e.matches);
      mq.addEventListener('change', on);
      inject(DestroyRef).onDestroy(() => mq.removeEventListener('change', on));
    }
    let saved: string | null = null;
    try {
      saved = this.doc.defaultView?.localStorage.getItem(this.brandKey) ?? null;
    } catch {
      // ignore
    }
    if (this.defaults?.palette) this.palette(this.defaults.palette);
    if (saved) this.setBrand(saved);
    else if (this.defaults?.brand) this.showBrand(this.defaults.brand); // shown but not stored, so changing the config later takes effect
  }

  set(mode: TngMode): void {
    this.mode.set(mode);
    this.apply(mode);
    try {
      this.doc.defaultView?.localStorage.setItem(this.modeKey, mode);
    } catch {
      // storage can be blocked; the mode still applies for this visit
    }
  }

  /**
   * Overrides any --tng-* token at runtime, e.g. { 'brand-600': '#7c3aed' }. Without `mode` the value is set inline on the root and
   * applies to every mode; with `mode` `'light'` or `'dark'` it goes into the palette stylesheet and applies to that scheme only
   * (`dark` also covers `system` while the operating system is dark).
   */
  tokens(overrides: Record<string, string>, mode?: 'light' | 'dark'): void {
    if (mode) {
      this.palette({ [mode]: overrides });
      return;
    }
    for (const [name, value] of Object.entries(overrides)) {
      if (!/^[a-z0-9][a-z0-9-]*$/i.test(name) || typeof value !== 'string' || /[;{}<>\\]/.test(value)) continue; // plain token names and values only
      this.doc.documentElement.style.setProperty(`--tng-${name}`, value);
      this.overridden.add(name);
    }
  }

  /**
   * Sets token overrides per colour scheme in one call (the same object as `provideTesserang({ palette })`). Calls add to earlier ones.
   * Only plain token names and values are accepted. The overrides live in a constructed stylesheet, so no inline style is needed.
   */
  palette(palette: TngPalette): void {
    for (const mode of ['light', 'dark'] as const) {
      for (const [name, value] of Object.entries(palette[mode] ?? {})) {
        if (!/^[a-z0-9][a-z0-9-]*$/i.test(name) || typeof value !== 'string' || /[;{}<>\\]/.test(value)) continue;
        this.paletteTokens[mode][name] = value;
      }
    }
    this.writePalette();
  }

  /** Removes every runtime override and returns to the stylesheet tokens. */
  resetTokens(): void {
    this.paletteTokens.light = {};
    this.paletteTokens.dark = {};
    this.writePalette();
    for (const name of this.overridden) {
      this.doc.documentElement.style.removeProperty(`--tng-${name}`);
    }
    this.overridden.clear();
    this.brand.set(null);
    try {
      this.doc.defaultView?.localStorage.removeItem(this.brandKey);
    } catch {
      // ignore
    }
  }

  /** Re-brands every component from one colour and remembers it. Pass null to go back to the default. */
  setBrand(color: string | null): void {
    if (!color) {
      this.resetTokens();
      return;
    }
    if (!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color)) return; // only plain hex colours, so a stored value cannot inject CSS
    this.showBrand(color);
    try {
      this.doc.defaultView?.localStorage.setItem(this.brandKey, color);
    } catch {
      // ignore
    }
  }

  /** The design tokens as text (W3C JSON, Tokens Studio, CSS, SCSS or Tailwind) with the brand chosen at runtime applied. */
  exportTokens(format: TngTokenFormat, options: TngTokenExportOptions = {}): string {
    return tngExportTokens(format, { brand: this.brand(), ...options });
  }

  private writePalette(): void {
    const decl = (t: TngPaletteTokens): string =>
      Object.entries(t)
        .map(([n, v]) => `--tng-${n}:${v};`)
        .join('');
    const l = decl(this.paletteTokens.light);
    const d = decl(this.paletteTokens.dark);
    let css = '';
    if (l) css += `:root{${l}}`;
    if (d) css += `:root[data-tng-mode='dark']{${d}}@media (prefers-color-scheme: dark){:root[data-tng-mode='system']{${d}}}`;
    const win = this.doc.defaultView;
    const adopt = win && 'adoptedStyleSheets' in this.doc && typeof win.CSSStyleSheet?.prototype?.replaceSync === 'function';
    if (adopt) {
      const sheets = this.doc.adoptedStyleSheets;
      if (!this.paletteSheet) {
        if (!css) return;
        this.paletteSheet = new win.CSSStyleSheet();
        this.doc.adoptedStyleSheets = [...sheets, this.paletteSheet];
      }
      this.paletteSheet.replaceSync(css);
      return;
    }
    if (!this.paletteStyle) {
      if (!css) return;
      const el = this.doc.createElement('style');
      if (this.nonce) el.setAttribute('nonce', this.nonce);
      this.doc.head.appendChild(el);
      this.paletteStyle = el;
    }
    this.paletteStyle.textContent = css;
  }

  private showBrand(color: string): void {
    if (!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color)) return;
    this.brand.set(color);
    const hex = color.length === 4 ? [...color.slice(1)].map((c) => c + c).join('') : color.slice(1);
    const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');
    this.tokens({ ...tngBrandTokens(color), 'primary-rgb': rgb });
  }

  private read(): TngMode {
    try {
      const v = this.doc.defaultView?.localStorage.getItem(this.modeKey);
      if (v === 'light' || v === 'dark' || v === 'system') return v;
    } catch {
      // ignore
    }
    return this.defaults?.mode ?? 'system';
  }

  private apply(mode: TngMode): void {
    this.doc.documentElement.setAttribute('data-tng-mode', mode);
  }
}
