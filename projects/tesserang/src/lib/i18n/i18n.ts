import { DOCUMENT, isPlatformServer } from '@angular/common';
import {
  computed,
  EnvironmentProviders,
  inject,
  Injectable,
  InjectionToken,
  Injector,
  makeEnvironmentProviders,
  makeStateKey,
  Pipe,
  PipeTransform,
  PLATFORM_ID,
  runInInjectionContext,
  signal,
  TransferState,
} from '@angular/core';
import type { Observable } from 'rxjs';

/** One language of the app: a code, a label for the switcher and an optional short text for its button. */
export interface TngLanguage {
  key: string;
  label: string;
  /** Short text shown on the button, defaults to the upper case key. */
  short?: string;
  /** Address of a flag picture shown beside the name (for example `/tng-icons/flags/us.svg`, see `tesseraFlagUrl`). */
  flag?: string;
  /** A `tng-icon` name shown beside the name when there is no `flag`. */
  icon?: string;
}

/** A tree of texts. Nested objects become dotted keys: `{ nav: { home: 'Home' } }` is `nav.home`. */
export interface TngMessages {
  [key: string]: string | TngMessages;
}

/** What a placeholder accepts: text, numbers, booleans and dates; null and undefined keep the placeholder as written, as ngx-translate does. Nested objects can be reached with dotted names, `{{user.name}}`. */
export type TngI18nParams = object;
/** What a key and params argument may be: text and an object, or nothing (an empty key gives an empty string). */
export type TngI18nKey = string | null | undefined;

export interface TngI18nConfig {
  /** Languages offered by the language switcher. */
  languages: TngLanguage[];
  /** Language used on first visit and as the fallback for missing texts. Defaults to the first language. The fallback is always loaded. */
  defaultLanguage?: string;
  /** Texts you already have in code, by language. On the server they are the texts of the request. */
  messages?: Record<string, TngMessages>;
  /**
   * Where to fetch a language file on demand, for example `lang => '/assets/i18n/' + lang + '.json?v=' + build`.
   * The file is loaded the first time that language is chosen. Ignored when `loader` is set.
   */
  url?: (language: string) => string;
  /** Loads the texts of a language yourself (custom fetch, timeout, bundled import, HttpClient): return a promise or an observable. Wins over `url`. */
  loader?: (language: string) => Promise<TngMessages> | Observable<TngMessages>;
  /**
   * The language to start in, as a code or as a function run in the injection context (so it can `inject()` the request and read a cookie or `?lang=`).
   * A valid result wins over the remembered choice, which fixes a stale stored value painting the wrong language first.
   */
  initialLanguage?: string | (() => string | null | undefined);
  /** Key under which the chosen language is remembered in localStorage. `null` turns remembering off. Default `'tng-language'`. */
  storageKey?: string | null;
  /** Writes the language to `<html lang>` when true (default). */
  setHtmlLang?: boolean;
  /** Hands texts loaded on the server to the browser through TransferState so it does not fetch them again. Default true. */
  transferState?: boolean;
  /** What `t()` returns for a missing text: the key itself (default) or an empty string. */
  missingKey?: 'key' | 'empty';
  /** Called once per language and key when `t()` finds no text, for logging. */
  onMissingKey?: (key: string, language: string) => void;
  /** Called when a language file could not be loaded (network error, bad JSON). */
  onLoadError?: (language: string, error: unknown) => void;
}

export const TNG_I18N_CONFIG_DEFAULT: TngI18nConfig = { languages: [] };

export const TNG_I18N_CONFIG = new InjectionToken<TngI18nConfig>('TNG_I18N_CONFIG');

/** Provide the translation layer: `provideTngI18n({ languages, messages })` in the app config. */
export function provideTngI18n(config: TngI18nConfig): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: TNG_I18N_CONFIG, useValue: config }]);
}

const DEFAULT_STORAGE_KEY = 'tng-language';
const isObject = (v: unknown): v is TngMessages => !!v && typeof v === 'object' && !Array.isArray(v);

/** One lookup table per message tree, flattened once so a lookup is a single map read. Trees are replaced, never edited, so the cache cannot go stale. */
const FLAT = new WeakMap<TngMessages, Map<string, string>>();
function flat(tree: TngMessages | undefined): Map<string, string> | undefined {
  if (!tree) return undefined;
  let m = FLAT.get(tree);
  if (!m) {
    m = new Map();
    const walk = (node: TngMessages, prefix: string): void => {
      for (const k of Object.keys(node)) {
        const v = node[k];
        if (typeof v === 'string') m!.set(prefix + k, v);
        else if (isObject(v)) walk(v, prefix + k + '.');
      }
    };
    walk(tree, '');
    FLAT.set(tree, m);
  }
  return m;
}

/** Reads a dotted key from a tree. Only own keys are in the table, so `__proto__` and friends never resolve. */
function lookup(tree: TngMessages | undefined, key: string): string | undefined {
  return flat(tree)?.get(key);
}

/** Merges `extra` into `base` level by level (a partial branch adds to the branch instead of replacing it). Returns new objects. */
function deepMerge(base: TngMessages | undefined, extra: TngMessages): TngMessages {
  const out: TngMessages = { ...(base ?? {}) };
  for (const k of Object.keys(extra)) {
    if (k === '__proto__') continue;
    const a = out[k];
    const b = extra[k];
    out[k] = isObject(a) && isObject(b) ? deepMerge(a, b) : b;
  }
  return out;
}

/** Reads the first value of an observable as a promise (the same as rxjs `firstValueFrom`, without importing rxjs at run time). */
function firstValue<T>(source: Observable<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let done = false;
    let sub: { unsubscribe(): void } | undefined;
    sub = source.subscribe({
      next: (v) => {
        if (done) return;
        done = true;
        resolve(v);
        sub?.unsubscribe();
      },
      error: reject,
      complete: () => {
        if (!done) reject(new Error('The loader completed without a value'));
      },
    });
    if (done) sub.unsubscribe();
  });
}

function show(v: unknown, language: string): string {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? '' : v.toLocaleString(language);
  return String(v);
}

/** Fills `{{name}}` (and the single brace form `{name}`) from `params`; dotted names reach into objects; unknown names stay as written. */
function interpolate(text: string, given: TngI18nParams | null | undefined, language: string): string {
  if (!given || !text.includes('{')) return text;
  const params = given as Record<string, unknown>;
  return text.replace(/\{\{?\s*([\w.]+)\s*\}?\}/g, (m, name: string) => {
    if (Object.hasOwn(params, name)) return params[name] === null || params[name] === undefined ? m : show(params[name], language);
    if (name.includes('.')) {
      let node: unknown = params;
      for (const part of name.split('.')) {
        if (node === null || typeof node !== 'object' || !Object.hasOwn(node, part)) return m;
        node = (node as Record<string, unknown>)[part];
      }
      return show(node, language);
    }
    return m;
  });
}

/**
 * A small translation layer with no extra packages. It holds the current language, the texts of each
 * language (given in code, fetched from JSON or produced by your own loader) and a `t()` that reads signals,
 * so views update when the language or the texts change.
 *
 * - `t()`, `tr()` and the `tngT` pipe never throw: an empty or missing key gives `''`.
 * - `use(language)` returns a promise and switches only once the texts are in (watch `switching` and `loading`); a failed load keeps the
 *   current language and is reported in `loadError` and `onLoadError`.
 * - The default language is always loaded and is the fallback of `t()` and `has()`.
 * - On the server the loaded texts reach the browser through TransferState; `initialLanguage` can read a cookie or `?lang=`.
 * - Placeholders are written `{{name}}` (the single brace `{name}` works too, so texts with literal braces need care) and accept
 *   text, numbers, booleans, dates and dotted names; null and undefined keep the placeholder as written (like ngx-translate).
 *
 * ```ts
 * provideTngI18n({ languages: [{ key: 'en', label: 'English' }, { key: 'es', label: 'Español' }],
 *   messages: { en: { hello: 'Hello {{name}}' }, es: { hello: 'Hola {{name}}' } } });
 * ```
 * ```html
 * {{ 'hello' | tngT: { name: 'Asha' } }}
 * ```
 */
@Injectable({ providedIn: 'root' })
export class TngI18n {
  private readonly config = inject(TNG_I18N_CONFIG, { optional: true }) ?? TNG_I18N_CONFIG_DEFAULT;
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly transfer = inject(TransferState);
  private readonly server = isPlatformServer(inject(PLATFORM_ID));

  /** Languages offered to the language switcher. */
  readonly languages = signal<TngLanguage[]>(this.config.languages);
  /** The default language: the fallback of missing texts, always loaded. */
  readonly defaultLanguage: string = this.config.defaultLanguage ?? this.config.languages[0]?.key ?? 'en';
  /** The language key currently shown. */
  readonly language = signal<string>(this.initial());
  private readonly store = signal<Record<string, TngMessages>>({ ...(this.config.messages ?? {}) });
  private readonly inflight = new Map<string, Promise<void>>();
  private readonly reported = new Set<string>();

  /** True while a language is being fetched. */
  readonly loading = signal(false);
  /** The language being switched to while its texts load (the old one stays on screen meanwhile), else null. */
  readonly switching = signal<string | null>(null);
  /** The last load or switch problem: the language and the error; null after the next success. */
  readonly loadError = signal<{ language: string; error: unknown } | null>(null);

  /** The texts of the current language. */
  readonly messages = computed(() => this.store()[this.language()]);
  /** All loaded texts by language; a new object whenever anything changes, handy for caching. */
  readonly catalog = this.store.asReadonly();

  constructor() {
    if (this.config.transferState !== false && !this.server) {
      for (const l of this.config.languages) {
        const key = makeStateKey<TngMessages>('tng-i18n:' + l.key);
        const got = this.transfer.get(key, null);
        if (got) this.addMessages(l.key, got);
      }
    }
    this.apply(this.language());
    void this.ensure(this.language());
    void this.ensure(this.defaultLanguage);
  }

  /**
   * Switches the language (if it is one of `languages`), remembers it and loads its texts first when needed.
   * The promise resolves once the switch is done; it never rejects. An unknown code or a failed load leaves the language as it was
   * and is reported in `loadError`.
   */
  use(language: string): Promise<void> {
    if (!this.languages().some((l) => l.key === language)) {
      this.loadError.set({ language, error: new Error(`Unknown language "${language}"`) });
      return Promise.resolve();
    }
    if (this.isReady(language)) {
      this.commit(language);
      return Promise.resolve();
    }
    this.switching.set(language);
    return this.ensure(language).then(() => {
      if (this.switching() !== language) return; // a newer switch took over
      this.switching.set(null);
      if (this.isReady(language)) this.commit(language);
    });
  }

  /** Resolves when the texts of a language (default: the current one) and of the default language are loaded or have failed to load. */
  async whenLoaded(language: string = this.language()): Promise<void> {
    await Promise.all([this.ensure(language), this.ensure(this.defaultLanguage)]);
  }

  /** Adds texts for a language. They are merged into what exists level by level; pass `{ replace: true }` to replace that language's texts instead. */
  addMessages(language: string, messages: TngMessages, options?: { replace?: boolean }): void {
    this.store.update((s) => ({ ...s, [language]: options?.replace ? { ...messages } : deepMerge(s[language], messages) }));
  }

  /** Translates a key. Falls back to the default language, then to the key itself (or `''` with `missingKey: 'empty'`). An empty or non-text key gives `''`. */
  t(key: TngI18nKey, params?: TngI18nParams | null): string {
    if (typeof key !== 'string' || !key) return '';
    const all = this.store();
    const lang = this.language();
    const text = lookup(all[lang], key) ?? lookup(all[this.defaultLanguage], key);
    if (text === undefined) {
      this.report(key, lang);
      return this.config.missingKey === 'empty' ? '' : key;
    }
    return interpolate(text, params, lang);
  }

  /**
   * Like `t()` for the texts a component shows by default: the translation of `key` in the current language, else in the default language,
   * else `fallback` (the English written in the component). It never returns the key, so an app that has no translation layer sees the
   * built-in English.
   */
  tr(key: TngI18nKey, fallback: string, params?: TngI18nParams | null): string {
    const all = this.store();
    const lang = this.language();
    const text = (typeof key === 'string' && key ? (lookup(all[lang], key) ?? lookup(all[this.defaultLanguage], key)) : undefined) ?? fallback ?? '';
    return interpolate(text, params, lang);
  }

  /** True when a text exists for the key in the current language or, failing that, in the default language. */
  has(key: TngI18nKey): boolean {
    if (typeof key !== 'string' || !key) return false;
    const all = this.store();
    return lookup(all[this.language()], key) !== undefined || lookup(all[this.defaultLanguage], key) !== undefined;
  }

  private report(key: string, language: string): void {
    const cb = this.config.onMissingKey;
    if (!cb) return;
    const id = language + '\u0000' + key;
    if (this.reported.has(id)) return;
    this.reported.add(id);
    cb(key, language);
  }

  private commit(language: string): void {
    this.language.set(language);
    this.apply(language);
    const k = this.config.storageKey === undefined ? DEFAULT_STORAGE_KEY : this.config.storageKey;
    if (k) {
      try {
        this.doc.defaultView?.localStorage.setItem(k, language);
      } catch {
        // storage is not available; the choice just is not remembered
      }
    }
  }

  /** A language needs no loading when its texts are there, or when there is nowhere to load them from. */
  private isReady(language: string): boolean {
    return !!this.store()[language] || (!this.config.loader && !this.config.url);
  }

  private initial(): string {
    const keys = this.config.languages.map((l) => l.key);
    const want = this.config.initialLanguage;
    let given: string | null | undefined;
    try {
      given = typeof want === 'function' ? runInInjectionContext(this.injector, want) : want;
    } catch {
      given = null;
    }
    if (given && keys.includes(given)) return given;
    const k = this.config.storageKey === undefined ? DEFAULT_STORAGE_KEY : this.config.storageKey;
    let stored: string | null = null;
    if (k) {
      try {
        stored = this.doc.defaultView?.localStorage.getItem(k) ?? null;
      } catch {
        stored = null;
      }
    }
    if (stored && keys.includes(stored)) return stored;
    return this.config.defaultLanguage && keys.includes(this.config.defaultLanguage) ? this.config.defaultLanguage : (keys[0] ?? 'en');
  }

  private apply(language: string): void {
    // lets CSS and screen readers know the page language
    if (this.config.setHtmlLang !== false) this.doc.documentElement?.setAttribute('lang', language);
  }

  private ensure(language: string): Promise<void> {
    const loader = this.config.loader;
    const url = this.config.url;
    if ((!loader && !url) || this.store()[language]) return Promise.resolve();
    const running = this.inflight.get(language);
    if (running) return running;
    const job = (async () => {
      this.loading.set(true);
      try {
        let json: unknown;
        if (loader) {
          const r = loader(language);
          // an observable is read once (its first value) without importing rxjs at run time
          json = r instanceof Promise ? await r : await firstValue(r);
        } else {
          const res = await fetch(url!(language));
          if (!res.ok) throw new Error(`Could not load "${language}" (${res.status})`);
          json = await res.json();
        }
        if (!isObject(json)) throw new Error(`The texts of "${language}" are not an object`);
        this.addMessages(language, json);
        if (this.server && this.config.transferState !== false) this.transfer.set(makeStateKey<TngMessages>('tng-i18n:' + language), json);
        this.loadError.set(null);
      } catch (error) {
        this.loadError.set({ language, error });
        this.config.onLoadError?.(language, error);
      } finally {
        this.inflight.delete(language);
        this.loading.set(this.inflight.size > 0);
      }
    })();
    this.inflight.set(language, job);
    return job;
  }
}

function sameParams(a: TngI18nParams | null | undefined, b: TngI18nParams | null | undefined): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const x = a as Record<string, unknown>;
  const y = b as Record<string, unknown>;
  const ka = Object.keys(x);
  if (ka.length !== Object.keys(y).length) return false;
  return ka.every((k) => Object.hasOwn(y, k) && Object.is(x[k], y[k]));
}

/**
 * `{{ 'nav.home' | tngT }}` or `{{ 'hello' | tngT: { name } }}`. Re-evaluates when the language or texts change.
 *
 * @example
 * ```html
 * {{ 'demo.title' | tngT }}
 * ```
 */
@Pipe({ name: 'tngT', pure: false })
export class TngTranslatePipe implements PipeTransform {
  private readonly i18n = inject(TngI18n);
  private lastKey: unknown;
  private lastParams: TngI18nParams | null | undefined;
  private lastLang = '';
  private lastCatalog: unknown;
  private last = '';

  /** Remembers the last answer: with the same key, the same params, the same language and the same texts it returns it without a lookup. */
  transform(key: TngI18nKey, params?: TngI18nParams | null): string {
    const lang = this.i18n.language();
    const catalog = this.i18n.catalog();
    if (key === this.lastKey && lang === this.lastLang && catalog === this.lastCatalog && sameParams(params, this.lastParams)) return this.last;
    this.lastKey = key;
    this.lastLang = lang;
    this.lastCatalog = catalog;
    this.lastParams = params ? { ...params } : undefined;
    return (this.last = this.i18n.t(key, params));
  }
}

/**
 * The text a component shows for one of its labels: what the app passed to the input, or the built-in text. The built-in text is looked up
 * under `tng.<component>.<input>` in the translation layer and falls back to the English written in the component, so it is English
 * unless the app provides translations. A value equal to the English default counts as not passed, so it is translated too.
 *
 * In a class: `tngText(this.i18n, 'tng.copyButton.copiedLabel', this.copiedLabel(), 'Copied')` (reads signals, so use it inside `computed`).
 */
export function tngText(i18n: TngI18n, key: TngI18nKey, value: string | null | undefined, fallback: string, params?: TngI18nParams | null): string {
  if (value != null && value !== fallback) return interpolate(value, params, i18n.language());
  return i18n.tr(key, fallback, params);
}

/**
 * The same in a template: `{{ label() | tngText: 'tng.copyButton.label' : 'Copy' }}`. Re-evaluates when the language or the texts change.
 */
@Pipe({ name: 'tngText', pure: false })
export class TngTextPipe implements PipeTransform {
  private readonly i18n = inject(TngI18n);

  transform(value: string | null | undefined, key: TngI18nKey, fallback: string, params?: TngI18nParams | null): string {
    return tngText(this.i18n, key, value, fallback, params);
  }
}
