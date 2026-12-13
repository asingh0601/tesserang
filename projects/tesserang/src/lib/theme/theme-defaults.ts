import { InjectionToken } from '@angular/core';
import type { TngI18nConfig } from '../i18n/i18n';

export type TngDefaultMode = 'light' | 'dark' | 'system';

/** Options of `provideTesserang`. */
export interface TesserangOptions {
  /** Colour mode used until the visitor picks one (default `system`). A saved choice always wins. */
  mode?: TngDefaultMode;
  /** Brand colour as a plain hex value, e.g. `#7c3aed`. A colour the visitor saved with the theme changer wins. */
  brand?: string;
  /** Value for `--tng-font`, e.g. `"'Inter Variable', system-ui, sans-serif"`. */
  font?: string;
  /** Translation settings. Leave out when the app does not use `TngI18n`. */
  i18n?: TngI18nConfig;
}

/** What `provideTesserang` hands to `TngTheme`. @internal */
export const TNG_THEME_DEFAULTS = new InjectionToken<TesserangOptions>('TNG_THEME_DEFAULTS');

