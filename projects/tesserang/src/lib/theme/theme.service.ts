import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { TNG_THEME_DEFAULTS } from './theme-defaults';
import { tngBrandTokens, tngExportTokens, TngTokenExportOptions, TngTokenFormat } from './tokens-export';

export type TngMode = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'tng-mode';
const BRAND_KEY = 'tng-brand';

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
  readonly mode = signal<TngMode>(this.read());
  /** The brand colour chosen at runtime, or null while the stylesheet default is in use. */
  readonly brand = signal<string | null>(null);

  constructor() {
    this.apply(this.mode());
    let saved: string | null = null;
    try {
      saved = this.doc.defaultView?.localStorage.getItem(BRAND_KEY) ?? null;
    } catch {
      // ignore
    }
    if (saved) this.setBrand(saved);
    else if (this.defaults?.brand) this.showBrand(this.defaults.brand); // shown but not stored, so changing the config later takes effect
  }

  set(mode: TngMode): void {
    this.mode.set(mode);
    this.apply(mode);
    try {
      this.doc.defaultView?.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // storage can be blocked; the mode still applies for this visit
    }
  }

  /** Overrides any --tng-* token at runtime, e.g. { 'brand-600': '#7c3aed' }. */
  tokens(overrides: Record<string, string>): void {
    for (const [name, value] of Object.entries(overrides)) {
      if (!/^[a-z0-9][a-z0-9-]*$/i.test(name) || typeof value !== 'string' || /[;{}<>\\]/.test(value)) continue; // plain token names and values only
      this.doc.documentElement.style.setProperty(`--tng-${name}`, value);
      this.overridden.add(name);
    }
  }

  /** Removes every runtime override and returns to the stylesheet tokens. */
  resetTokens(): void {
    for (const name of this.overridden) {
      this.doc.documentElement.style.removeProperty(`--tng-${name}`);
    }
    this.overridden.clear();
    this.brand.set(null);
    try {
      this.doc.defaultView?.localStorage.removeItem(BRAND_KEY);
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
      this.doc.defaultView?.localStorage.setItem(BRAND_KEY, color);
    } catch {
      // ignore
    }
  }

  /** The design tokens as text (W3C JSON, Tokens Studio, CSS, SCSS or Tailwind) with the brand chosen at runtime applied. */
  exportTokens(format: TngTokenFormat, options: TngTokenExportOptions = {}): string {
    return tngExportTokens(format, { brand: this.brand(), ...options });
  }

  private showBrand(color: string): void {
    if (!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color)) return;
    this.brand.set(color);
    this.tokens(tngBrandTokens(color));
  }

  private read(): TngMode {
    try {
      const v = this.doc.defaultView?.localStorage.getItem(STORAGE_KEY);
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
