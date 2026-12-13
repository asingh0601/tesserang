import { EnvironmentProviders, inject, Injectable, makeEnvironmentProviders, provideEnvironmentInitializer, signal } from '@angular/core';
import { TNG_CORE_ICON_PATHS } from './core-icons';

/** One icon in an icon set, in the Iconify JSON format that nearly every icon provider publishes. */
export interface TngIconData {
  /** The SVG markup inside the `<svg>` element (paths, circles, groups). Scripts and event handlers are never drawn. */
  body: string;
  /** Width of the drawing area; defaults to the width of the set. */
  width?: number;
  /** Height of the drawing area; defaults to the height of the set. */
  height?: number;
  /** Left edge of the drawing area. Default 0. */
  left?: number;
  /** Top edge of the drawing area. Default 0. */
  top?: number;
}

/** A named icon that points at another icon of the same set, optionally with its own size. */
export interface TngIconAlias extends Partial<TngIconData> {
  /** Name of the icon this one is an alias of. */
  parent: string;
}

/** Where an icon set comes from. Shown on pages that list icons; fill it in for sets you ship, and keep the licence terms. */
export interface TngIconSetInfo {
  /** Display name, for example `Lucide`. */
  name?: string;
  /** The licence of the icons. */
  license?: { title?: string; spdx?: string; url?: string };
  /** Who made the icons. */
  author?: { name?: string; url?: string };
}

/**
 * A set of icons in the Iconify JSON format (`{ prefix, icons: { name: { body } }, width, height }`). The packages
 * `@iconify-json/lucide`, `@iconify-json/tabler`, `@iconify-json/heroicons`, `@iconify-json/bi` (Bootstrap), `@iconify-json/mdi`,
 * `@iconify-json/material-symbols`, `@iconify-json/ph` (Phosphor), `@iconify-json/ri` (Remix), `@iconify-json/ion`,
 * `@iconify-json/fa6-solid` (Font Awesome), `@iconify-json/feather`, `@iconify-json/carbon` and about 150 more all export one
 * as `icons.json`, so any of them can be registered as it is.
 */
export interface TngIconSet {
  /** Short name used in front of an icon name: with prefix `lucide`, the icon `home` is `lucide:home`. */
  prefix: string;
  /** The icons by name. */
  icons: Record<string, TngIconData>;
  /** Names that point at another icon of the set. */
  aliases?: Record<string, TngIconAlias>;
  /** Default width of the drawing area. Default 16 (as Iconify does when a set says nothing). */
  width?: number;
  /** Default height of the drawing area. Default 16. */
  height?: number;
  /** Where the set comes from. */
  info?: TngIconSetInfo;
}

/** A loader for a set that is fetched when its first icon is needed (for example a dynamic `import()` or a `fetch`). */
export type TngIconSetLoader = () => Promise<TngIconSet | { default: TngIconSet }>;

/** One drawable element of an icon. */
export interface TngIconNode {
  /** Element name, from a short allow-list (`path`, `circle`, `rect`, `g`, ...). */
  tag: string;
  /** Attributes that passed the allow-list. */
  attrs: Record<string, string>;
  /** Child elements. */
  children: TngIconNode[];
}

/** An icon ready to draw. */
export interface TngResolvedIcon {
  /** The `viewBox` attribute for the `<svg>`. */
  viewBox: string;
  /** The elements to draw inside it. */
  nodes: TngIconNode[];
}

const TAGS = new Set([
  'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon', 'defs', 'clippath', 'mask', 'lineargradient',
  'radialgradient', 'stop', 'use',
]);
const CANON: Record<string, string> = { clippath: 'clipPath', lineargradient: 'linearGradient', radialgradient: 'radialGradient' };
const ATTR_NAME = /^[a-zA-Z][a-zA-Z0-9:-]*$/;
const TOKEN = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^\s=/>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'))?)*)\s*(\/?)>/g;
const ATTR = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g;

function safeAttr(name: string, value: string): boolean {
  if (!ATTR_NAME.test(name) || /^on/i.test(name) || name === 'style') return false;
  if (/(^|:)href$/i.test(name)) return value.startsWith('#');
  const v = value.toLowerCase();
  if (v.includes('javascript:') || v.includes('data:') || v.includes('<')) return false;
  // url(...) may only point at an id inside the icon itself
  for (const m of v.matchAll(/url\(\s*([^)]*)\)/g)) if (!/^['"]?#/.test(m[1].trim())) return false;
  return true;
}

/**
 * Turns the markup of an icon into a list of nodes, keeping only drawing elements and plain presentation attributes. Anything
 * else (script, style, foreignObject, event handlers, external links) is dropped, so a set from an untrusted source cannot
 * run code or load anything.
 */
export function tngParseIconBody(body: string): TngIconNode[] {
  const root: TngIconNode = { tag: '', attrs: {}, children: [] };
  const stack: TngIconNode[] = [root];
  let skip = 0; // inside an element that is not allowed: drop everything until it closes
  TOKEN.lastIndex = 0;
  for (let m = TOKEN.exec(body); m; m = TOKEN.exec(body)) {
    const closing = m[1] === '/';
    const tag = m[2].toLowerCase();
    const selfClosing = m[4] === '/';
    if (skip) {
      if (!closing && !selfClosing) skip++;
      else if (closing) skip--;
      continue;
    }
    if (closing) {
      if (stack.length > 1 && stack[stack.length - 1].tag.toLowerCase() === tag) stack.pop();
      continue;
    }
    if (!TAGS.has(tag)) {
      if (!selfClosing) skip = 1;
      continue;
    }
    const attrs: Record<string, string> = {};
    ATTR.lastIndex = 0;
    for (let a = ATTR.exec(m[3]); a; a = ATTR.exec(m[3])) {
      const value = a[2] ?? a[3] ?? '';
      if (safeAttr(a[1], value)) attrs[a[1]] = value;
    }
    const node: TngIconNode = { tag: CANON[tag] ?? tag, attrs, children: [] };
    stack[stack.length - 1].children.push(node);
    if (!selfClosing) stack.push(node);
  }
  return root.children;
}

/** Wraps a path in the group that gives the TesseraNG icons their look (no fill, 2 px round strokes). */
function lineIcon(d: string): TngIconData {
  return { body: `<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></g>` };
}

/**
 * Builds an icon set under the prefix `tng` from a list of SVG path strings drawn on a 24 by 24 grid (name to `d` attribute).
 * Used for the built-in icons and by the `tesserang-icons` package; use it for your own line icons too.
 */
export function tngIconSetFromPaths(paths: Readonly<Record<string, string>>, info?: TngIconSetInfo, prefix = 'tng'): TngIconSet {
  return {
    prefix,
    width: 24,
    height: 24,
    icons: Object.fromEntries(Object.entries(paths).map(([name, d]) => [name, lineIcon(d)])),
    info,
  };
}

/**
 * The small set of icons the components use for themselves (prefix `tng`). It is always registered. The full TesseraNG icon
 * pack comes in the separate `tesserang-icons` package, which replaces this set with a larger one under the same prefix.
 */
export const TNG_ICON_SET: TngIconSet = tngIconSetFromPaths(TNG_CORE_ICON_PATHS, {
  name: 'TesseraNG',
  license: { title: 'MIT', spdx: 'MIT' },
  author: { name: 'TesseraNG' },
});

/** The prefix used when an icon name has none. */
const DEFAULT_PREFIX = 'tng';

/**
 * Keeps the icon sets of the app. The TesseraNG pack (`tng`) is always there; register others with `provideTngIcons()`
 * or at run time with `add()` and `addLoader()`. `<tng-icon name="lucide:home" />` finds the icon here; a set that is
 * registered with a loader is fetched the first time one of its icons is asked for.
 */
@Injectable({ providedIn: 'root' })
export class TngIconRegistry {
  private readonly sets = new Map<string, TngIconSet>();
  private readonly loaders = new Map<string, TngIconSetLoader>();
  private readonly pending = new Map<string, Promise<void>>();
  private readonly cache = new Map<string, TngResolvedIcon | null>();
  private readonly failed = new Set<string>();
  private indexLoader?: () => Promise<Record<string, readonly string[]>>;
  private nameIndex?: Map<string, string>;
  private indexPending = false;
  /** Changes whenever a set is added or loaded, so components that read `resolve()` redraw. */
  private readonly version = signal(0);

  constructor() {
    this.add(TNG_ICON_SET);
  }

  /** Registers an icon set, replacing one with the same prefix. */
  add(set: TngIconSet, prefix?: string): void {
    const p = prefix ?? set.prefix;
    this.sets.set(p, prefix ? { ...set, prefix } : set);
    this.failed.delete(p);
    this.evict(p);
  }

  /** Registers a set that is fetched when its first icon is needed. */
  addLoader(prefix: string, loader: TngIconSetLoader): void {
    this.loaders.set(prefix, loader);
    this.failed.delete(prefix);
  }

  /**
   * Lets a bare name that the TesseraNG pack does not have (`home`, `arrow-left`) be found in the other registered sets: the
   * loader returns, for each set prefix, the names that set provides (first set wins a name). The index is fetched the first
   * time such a name is asked for, then the set that has the icon is loaded. Used by `tesserang-icons`.
   */
  setNameIndex(loader: () => Promise<Record<string, readonly string[]>>): void {
    this.indexLoader = loader;
    this.nameIndex = undefined;
  }

  /** Fetches a set registered with `addLoader()`. Resolves when it is ready (or when it failed; check `has()`). */
  load(prefix: string): Promise<void> {
    if (this.sets.has(prefix)) return Promise.resolve();
    const hit = this.pending.get(prefix);
    if (hit) return hit;
    const loader = this.loaders.get(prefix);
    if (!loader) return Promise.resolve();
    const run = loader().then(
      (mod) => {
        const set = 'icons' in mod ? mod : mod.default;
        this.add(set, prefix);
        this.pending.delete(prefix);
      },
      () => {
        this.failed.add(prefix);
        this.pending.delete(prefix);
        this.version.update((v) => v + 1);
      },
    );
    this.pending.set(prefix, run);
    return run;
  }

  /** Prefixes of every set that is loaded or can be loaded. */
  prefixes(): string[] {
    this.version();
    return [...new Set([...this.sets.keys(), ...this.loaders.keys()])];
  }

  /** The set with this prefix, when it is loaded. */
  set(prefix: string): TngIconSet | undefined {
    this.version();
    return this.sets.get(prefix);
  }

  /** Icon names of a loaded set, aliases included. */
  names(prefix: string): string[] {
    const s = this.set(prefix);
    return s ? [...Object.keys(s.icons), ...Object.keys(s.aliases ?? {})] : [];
  }

  /** True when the set is loaded, or being fetched, or failed to load. */
  status(prefix: string): 'ready' | 'loading' | 'failed' | 'unknown' {
    this.version();
    if (this.sets.has(prefix)) return 'ready';
    if (this.pending.has(prefix)) return 'loading';
    if (this.failed.has(prefix)) return 'failed';
    return this.loaders.has(prefix) ? 'loading' : 'unknown';
  }

  /** True when the icon can be drawn now. */
  has(name: string): boolean {
    return this.resolve(name) !== null;
  }

  /**
   * Finds an icon by name: `prefix:name`, or just `name` for the TesseraNG pack. Returns null when the set or the icon is
   * not there (a set with a loader starts loading, and the next call finds it).
   */
  resolve(name: string): TngResolvedIcon | null {
    this.version(); // reading it makes a component that calls this redraw when a set arrives
    const colon = name.indexOf(':');
    const prefix = colon > 0 ? name.slice(0, colon) : DEFAULT_PREFIX;
    const icon = colon > 0 ? name.slice(colon + 1) : name;
    const found = this.resolveIn(prefix, icon);
    if (found || colon > 0 || !this.indexLoader) return found;
    return this.resolveByName(icon);
  }

  private resolveIn(prefix: string, icon: string): TngResolvedIcon | null {
    const key = `${prefix}:${icon}`;
    const hit = this.cache.get(key);
    if (hit !== undefined) return hit;
    const set = this.sets.get(prefix);
    if (!set) {
      if (this.loaders.has(prefix) && !this.failed.has(prefix)) void this.load(prefix);
      return null; // not cached: the set may arrive
    }
    const out = this.build(set, icon);
    this.cache.set(key, out);
    return out;
  }

  /** A bare name the built-in pack lacks: look up which registered set provides it (loads the index, then the set). */
  private resolveByName(icon: string): TngResolvedIcon | null {
    if (!this.nameIndex) {
      if (!this.indexPending && this.indexLoader) {
        this.indexPending = true;
        this.indexLoader().then(
          (idx) => {
            const map = new Map<string, string>();
            for (const [p, names] of Object.entries(idx)) for (const n of names) if (!map.has(n)) map.set(n, p);
            this.nameIndex = map;
            this.indexPending = false;
            this.version.update((v) => v + 1);
          },
          () => {
            this.nameIndex = new Map();
            this.indexPending = false;
          },
        );
      }
      return null;
    }
    const p = this.nameIndex.get(icon);
    return p && p !== DEFAULT_PREFIX ? this.resolveIn(p, icon) : null;
  }

  private build(set: TngIconSet, name: string): TngResolvedIcon | null {
    // own properties only: a name like `constructor` or `__proto__` must never find something inherited from Object
    const own = <T>(table: Record<string, T> | undefined, key: string): T | undefined =>
      table && Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined;
    let data: TngIconData | undefined = own(set.icons, name);
    let extra: Partial<TngIconData> = {};
    if (!data) {
      let alias = own(set.aliases, name);
      for (let depth = 0; alias && !data && depth < 5; depth++) {
        extra = { ...alias, ...extra };
        data = own(set.icons, alias.parent);
        alias = data ? undefined : own(set.aliases, alias.parent);
      }
    }
    if (!data) return null;
    const merged = { ...data, ...extra };
    const w = merged.width ?? set.width ?? set.height ?? 16;
    const h = merged.height ?? set.height ?? set.width ?? 16;
    return { viewBox: `${merged.left ?? 0} ${merged.top ?? 0} ${w} ${h}`, nodes: tngParseIconBody(merged.body) };
  }

  private evict(prefix: string): void {
    for (const k of [...this.cache.keys()]) if (k.startsWith(`${prefix}:`)) this.cache.delete(k);
    this.version.update((v) => v + 1);
  }
}

/** What `provideTngIcons()` accepts. */
export interface TngIconsConfig {
  /** Icon sets to register at start-up. */
  sets?: TngIconSet[];
  /** Sets fetched when their first icon is needed, by prefix. */
  lazy?: Record<string, TngIconSetLoader>;
}

/**
 * Registers icon sets for the app.
 *
 * @example
 * ```ts
 * import lucide from '@iconify-json/lucide/icons.json';
 * provideTngIcons({
 *   sets: [lucide],                                                     // <tng-icon name="lucide:home" />
 *   lazy: { tabler: () => import('@iconify-json/tabler/icons.json') }, // loaded on first use
 * });
 * ```
 */
export function provideTngIcons(config: TngIconsConfig): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideEnvironmentInitializer(() => {
      const registry = inject(TngIconRegistry);
      for (const s of config.sets ?? []) registry.add(s);
      for (const [prefix, loader] of Object.entries(config.lazy ?? {})) registry.addLoader(prefix, loader);
    }),
  ]);
}
