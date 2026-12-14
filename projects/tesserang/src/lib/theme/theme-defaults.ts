import { InjectionToken } from '@angular/core';
import type { TngI18nConfig } from '../i18n/i18n';

export type TngDefaultMode = 'light' | 'dark' | 'system';

/** Token overrides for one colour scheme: names without the `--tng-` prefix, for example `{ bg: '#0e1415', surface: '#151d1f' }`. */
export type TngPaletteTokens = Record<string, string>;

/** Token overrides per colour scheme (see `TesserangOptions.palette`). */
export interface TngPalette {
  /** Applied in light mode (and as a base for every mode). */
  light?: TngPaletteTokens;
  /** Applied in dark mode, and in `system` mode while the operating system is dark. */
  dark?: TngPaletteTokens;
}

/** Options of `provideTesserang`. */
export interface TesserangOptions {
  /** Colour mode used until the visitor picks one (default `system`). A saved choice always wins. */
  mode?: TngDefaultMode;
  /** Brand colour as a plain hex value, e.g. `#7c3aed`. A colour the visitor saved with the theme changer wins. */
  brand?: string;
  /** Value for `--tng-font`, e.g. `"'Inter Variable', system-ui, sans-serif"`. */
  font?: string;
  /** localStorage keys of the saved colour mode and brand colour (defaults `tng-mode` and `tng-brand`). Use them to keep an existing app's saved choices. */
  storageKeys?: { mode?: string; brand?: string };
  /**
   * One place to set the colours of light and dark mode, for example a neutral dark palette instead of the default blue-navy one.
   * Names are token names without the `--tng-` prefix. The values are written into an adopted stylesheet (no inline style, safe under a strict CSP)
   * that follows the mode switch, so the app needs no `[data-tng-mode]` CSS of its own.
   * @example `provideTesserang({ palette: { dark: { bg: '#0e1415', surface: '#151d1f', text: '#e3e9ea' } } })`
   */
  palette?: TngPalette;
  /** Translation settings. Leave out when the app does not use `TngI18n`. */
  i18n?: TngI18nConfig;
}

/** What `provideTesserang` hands to `TngTheme`. @internal */
export const TNG_THEME_DEFAULTS = new InjectionToken<TesserangOptions>('TNG_THEME_DEFAULTS');

