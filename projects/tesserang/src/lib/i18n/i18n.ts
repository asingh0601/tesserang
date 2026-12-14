import { DOCUMENT } from '@angular/common';
import {
  computed,
  EnvironmentProviders,
  inject,
  Injectable,
  InjectionToken,
  makeEnvironmentProviders,
  Pipe,
  PipeTransform,
  signal,
} from '@angular/core';

/** One language of the app: a code, a label for the switcher and an optional short text for its button. */
export interface TngLanguage {
  key: string;
  label: string;
  /** Short text shown on the button, defaults to the upper case key. */
  short?: string;
}

/** A tree of texts. Nested objects become dotted keys: `{ nav: { home: 'Home' } }` is `nav.home`. */
export interface TngMessages {
  [key: string]: string | TngMessages;
}

export interface TngI18nConfig {
  /** Languages offered by the language switcher. */
  languages: TngLanguage[];
  /** Language used on first visit and as the fallback for missing texts. Defaults to the first language. */
  defaultLanguage?: string;
  /** Texts you already have in code, by language. */
  messages?: Record<string, TngMessages>;
  /**
   * Where to fetch a language file on demand, for example `lang => '/assets/i18n/' + lang + '.json'`.
   * The file is loaded the first time that language is chosen.
   */
  url?: (language: string) => string;
}

export const TNG_I18N_CONFIG_DEFAULT: TngI18nConfig = { languages: [] };

export const TNG_I18N_CONFIG = new InjectionToken<TngI18nConfig>('TNG_I18N_CONFIG');

/** Provide the translation layer: `provideTngI18n({ languages, messages })` in the app config. */
export function provideTngI18n(config: TngI18nConfig): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: TNG_I18N_CONFIG, useValue: config }]);
}

const STORAGE_KEY = 'tng-language';

/** Reads a dotted key from a tree, following own properties only so `__proto__` and friends never resolve. */
function lookup(tree: TngMessages | undefined, key: string): string | undefined {
  let node: string | TngMessages | undefined = tree;
  for (const part of key.split('.')) {
    if (node === undefined || typeof node === 'string' || !Object.hasOwn(node, part)) return undefined;
    node = node[part];
  }
  return typeof node === 'string' ? node : undefined;
}

/**
 * A small translation layer with no extra packages. It holds the current language, the texts of each
 * language (given in code or fetched from JSON) and a `t()` that reads signals, so views update when the
 * language or the texts change.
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

  /** Languages offered to the language switcher. */
  readonly languages = signal<TngLanguage[]>(this.config.languages);
  /** The language key currently shown. */
  readonly language = signal<string>(this.initial());
  private readonly fallback = this.config.defaultLanguage ?? this.config.languages[0]?.key ?? 'en';
  private readonly store = signal<Record<string, TngMessages>>({ ...(this.config.messages ?? {}) });
  private readonly pending = new Set<string>();

  /** True while the current language is being fetched. */
  readonly loading = signal(false);

  readonly messages = computed(() => this.store()[this.language()]);

  constructor() {
    this.apply(this.language());
    void this.ensure(this.language());
  }

  /** Switches the language (if it is one of `languages`), remembers it and loads its texts when needed. */
  use(language: string): void {
    if (!this.languages().some((l) => l.key === language)) return;
    this.language.set(language);
    this.apply(language);
    try {
      this.doc.defaultView?.localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // storage is not available; the choice just is not remembered
    }
    void this.ensure(language);
  }

  /** Adds or merges texts for a language, for example after loading a JSON file yourself. */
  addMessages(language: string, messages: TngMessages): void {
    this.store.update((s) => ({ ...s, [language]: { ...(s[language] ?? {}), ...messages } }));
  }

  /** Translates a key. Falls back to the default language, then to the key itself. Reads signals, so it is reactive. */
  t(key: string, params?: Record<string, string | number>): string {
    const all = this.store();
    const text = lookup(all[this.language()], key) ?? lookup(all[this.fallback], key) ?? key;
    if (!params) return text;
    return text.replace(/\{\{?\s*(\w+)\s*\}?\}/g, (m, name: string) => (Object.hasOwn(params, name) ? String(params[name]) : m));
  }

  /**
   * Like `t()` for the texts a component shows by default: the translation of `key` in the current language, else in the default language,
   * else `fallback` (the English written in the component). It never returns the key, so an app that has no translation layer sees the
   * built-in English.
   */
  tr(key: string, fallback: string, params?: Record<string, string | number>): string {
    const all = this.store();
    const text = lookup(all[this.language()], key) ?? lookup(all[this.fallback], key) ?? fallback;
    if (!params) return text;
    return text.replace(/\{\{?\s*(\w+)\s*\}?\}/g, (m, name: string) => (Object.hasOwn(params, name) ? String(params[name]) : m));
  }

  /** True when a text exists for the key in the current language. */
  has(key: string): boolean {
    return lookup(this.store()[this.language()], key) !== undefined;
  }

  private initial(): string {
    const keys = this.config.languages.map((l) => l.key);
    let stored: string | null = null;
    try {
      stored = this.doc.defaultView?.localStorage.getItem(STORAGE_KEY) ?? null;
    } catch {
      stored = null;
    }
    if (stored && keys.includes(stored)) return stored;
    return this.config.defaultLanguage && keys.includes(this.config.defaultLanguage) ? this.config.defaultLanguage : (keys[0] ?? 'en');
  }

  private apply(language: string): void {
    // lets CSS and screen readers know the page language
    this.doc.documentElement?.setAttribute('lang', language);
  }

  private async ensure(language: string): Promise<void> {
    const url = this.config.url;
    if (!url || this.store()[language] || this.pending.has(language)) return;
    this.pending.add(language);
    this.loading.set(true);
    try {
      const res = await fetch(url(language));
      if (res.ok) {
        const json = (await res.json()) as unknown;
        if (json && typeof json === 'object' && !Array.isArray(json)) this.addMessages(language, json as TngMessages);
      }
    } catch {
      // a missing or invalid file leaves the keys showing; nothing to recover
    } finally {
      this.pending.delete(language);
      this.loading.set(this.pending.size > 0);
    }
  }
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

  transform(key: string, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }
}

/**
 * The text a component shows for one of its labels: what the app passed to the input, or the built-in text. The built-in text is looked up
 * under `tng.<component>.<input>` in the translation layer and falls back to the English written in the component, so it is English
 * unless the app provides translations. A value equal to the English default counts as not passed, so it is translated too.
 *
 * In a class: `tngText(this.i18n, 'tng.copyButton.copiedLabel', this.copiedLabel(), 'Copied')` (reads signals, so use it inside `computed`).
 */
export function tngText(i18n: TngI18n, key: string, value: string | null | undefined, fallback: string, params?: Record<string, string | number>): string {
  if (value != null && value !== fallback) return params ? value.replace(/\{\{?\s*(\w+)\s*\}?\}/g, (m, name: string) => (Object.hasOwn(params, name) ? String(params[name]) : m)) : value;
  return i18n.tr(key, fallback, params);
}

/**
 * The same in a template: `{{ label() | tngText: 'tng.copyButton.label' : 'Copy' }}`. Re-evaluates when the language or the texts change.
 */
@Pipe({ name: 'tngText', pure: false })
export class TngTextPipe implements PipeTransform {
  private readonly i18n = inject(TngI18n);

  transform(value: string | null | undefined, key: string, fallback: string, params?: Record<string, string | number>): string {
    return tngText(this.i18n, key, value, fallback, params);
  }
}
