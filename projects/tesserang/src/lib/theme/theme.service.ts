import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

export type TngMode = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'tng-mode';
const BRAND_KEY = 'tng-brand';

/** Switches light, dark or system mode and remembers the choice. */
@Injectable({ providedIn: 'root' })
export class TngTheme {
  private readonly doc = inject(DOCUMENT);
  private readonly overridden = new Set<string>();
  readonly mode = signal<TngMode>(this.read());
  /** The brand colour chosen at runtime, or null while the stylesheet default is in use. */
  readonly brand = signal<string | null>(null);

  constructor() {
    this.apply(this.mode());
    try {
      const saved = this.doc.defaultView?.localStorage.getItem(BRAND_KEY);
      if (saved) this.setBrand(saved);
    } catch {
      // ignore
    }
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
    this.brand.set(color);
    this.tokens({
      'brand-300': `color-mix(in srgb, ${color} 40%, white)`,
      'brand-500': color,
      'brand-600': color,
      'brand-700': `color-mix(in srgb, ${color} 80%, black)`,
    });
    try {
      this.doc.defaultView?.localStorage.setItem(BRAND_KEY, color);
    } catch {
      // ignore
    }
  }

  private read(): TngMode {
    try {
      const v = this.doc.defaultView?.localStorage.getItem(STORAGE_KEY);
      if (v === 'light' || v === 'dark' || v === 'system') return v;
    } catch {
      // ignore
    }
    return 'system';
  }

  private apply(mode: TngMode): void {
    this.doc.documentElement.setAttribute('data-tng-mode', mode);
  }
}
