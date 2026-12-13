import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
  Provider,
} from '@angular/core';
import { provideTngI18n, TngI18nConfig } from '../i18n/i18n';
import { TNG_THEME_DEFAULTS, TesserangOptions } from './theme-defaults';
import { TngTheme } from './theme.service';

/**
 * One call that sets Tesserang up: the default colour mode and brand, an optional font and optional translations.
 *
 * ```ts
 * export const appConfig: ApplicationConfig = {
 *   providers: [provideTesserang({ brand: '#7c3aed', mode: 'dark', i18n: { languages: [{ key: 'en', label: 'English' }] } })],
 * };
 * ```
 * `ng add tesserang` writes this line for you. Without it the library still works with the stylesheet defaults.
 */
export function provideTesserang(options: TesserangOptions = {}): EnvironmentProviders {
  const providers: (Provider | EnvironmentProviders)[] = [
    { provide: TNG_THEME_DEFAULTS, useValue: options },
    // reading the theme at start-up applies the mode before the first view is drawn
    provideEnvironmentInitializer(() => {
      const theme = inject(TngTheme);
      if (options.font) theme.tokens({ font: options.font });
    }),
  ];
  if (options.i18n) providers.push(provideTngI18n(options.i18n));
  return makeEnvironmentProviders(providers);
}
