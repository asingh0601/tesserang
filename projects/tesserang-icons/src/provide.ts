import { DOCUMENT } from '@angular/common';
import { EnvironmentProviders, inject, makeEnvironmentProviders, provideEnvironmentInitializer } from '@angular/core';
import { provideTngIcons, TngIconRegistry, TngIconSet, tngIconSetFromPaths } from 'tesserang';
import { TESSERA_ICON_PATHS } from './tessera-icons';

/**
 * The TesseraNG icon pack as an icon set under the prefix `tng`. It contains the small set the components ship with, so
 * registering it replaces that set with a larger one and every existing `<tng-icon name="...">` keeps working.
 */
export const TESSERA_ICON_SET: TngIconSet = tngIconSetFromPaths(TESSERA_ICON_PATHS, {
  name: 'TesseraNG',
  license: { title: 'MIT', spdx: 'MIT', url: 'https://github.com/asingh0601/tesserang/blob/main/LICENSE' },
  author: { name: 'Abhishek Singh', url: 'https://tesserang.dev' },
});

/** The other icon sets that come with the package, in the order a bare name is looked up in them. */
export const TESSERA_ICON_SET_PREFIXES = [
  'lucide', 'tabler', 'heroicons', 'bi', 'ph', 'ri', 'ion', 'feather', 'carbon', 'mdi', 'material-symbols', 'fa6-solid', 'fa6-regular',
  'fa6-brands', 'simple-icons',
] as const;

/** Options of `provideTesseraIcons()`. */
export interface TesseraIconsOptions {
  /**
   * Where the package's `sets/` folder is served from (`ng add tesserang --icons` serves it at `/tng-icons`). A relative path is
   * made absolute on the server with the origin of the request; pass an absolute URL when the files live on another host.
   */
  baseUrl?: string;
}

/**
 * Registers the TesseraNG icon pack and makes every icon of the other major sets usable by its plain name, as if all of them
 * were TesseraNG's own: `<tng-icon name="home" />` finds the TesseraNG `home` first and, when the pack has no such icon, the
 * same name in Lucide, Tabler, Heroicons, Bootstrap Icons and the rest. Write `lucide:home` to pick a set. The big sets are
 * plain JSON files fetched the first time one of their icons is drawn, so they are not in your bundle.
 * `ng add tesserang --icons` does all of this.
 *
 * @example
 * ```ts
 * import { provideTesseraIcons } from 'tesserang-icons';
 * export const appConfig = { providers: [provideTesserang(), provideTesseraIcons()] };
 * ```
 */
export function provideTesseraIcons(options: TesseraIconsOptions = {}): EnvironmentProviders {
  const base = (options.baseUrl ?? '/tng-icons').replace(/\/+$/, '');
  return makeEnvironmentProviders([
    provideTngIcons({ sets: [TESSERA_ICON_SET] }),
    provideEnvironmentInitializer(() => {
      const registry = inject(TngIconRegistry);
      // Node's fetch rejects a relative URL, so on a server the address is made absolute with the origin of the request being rendered
      // (read per application, so concurrent requests never share it). An absolute `baseUrl` is used as given.
      const origin = /^[a-z][a-z0-9+.-]*:|^\/\//i.test(base) ? '' : (inject(DOCUMENT).location?.origin ?? '');
      const get = <T>(file: string) =>
        fetch(`${origin}${base}/${file}`).then((r) => (r.ok ? (r.json() as Promise<T>) : Promise.reject(new Error(`${file}: ${r.status}`))));
      for (const p of TESSERA_ICON_SET_PREFIXES) registry.addLoader(p, () => get<TngIconSet>(`${p}.json`));
      registry.setNameIndex(() => get<Record<string, string[]>>('index.json'));
    }),
  ]);
}
