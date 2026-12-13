import { Directive, Injectable, Pipe, PipeTransform, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { TngI18n, TngMessages } from 'tesserang';

/**
 * English texts of the docs site by namespace. Each page (and shared piece) imports its own `<name>.en.json` and registers it with
 * `registerEn('<namespace>', json)` at module level, so the English is bundled with the page's lazy chunk, prerendered, and available
 * with no network request. The namespace is the first segment of every key (`badge.title` belongs to `badge`).
 */
/** Values for `{{name}}` placeholders; anything is shown as text (empty for null or undefined). */
export type TParams = Record<string, unknown>;

const EN: Record<string, TngMessages> = {};

export function registerEn(namespace: string, messages: TngMessages): void {
  EN[namespace] = messages;
}

function lookup(tree: TngMessages | string | undefined, parts: string[]): string | undefined {
  let node: TngMessages | string | undefined = tree;
  for (const part of parts) {
    if (node === undefined || typeof node === 'string' || !Object.hasOwn(node, part)) return undefined;
    node = node[part];
  }
  return typeof node === 'string' ? node : undefined;
}

/**
 * Looks docs texts up by key. English comes from the registered `.en.json` files; any other language is fetched per namespace from
 * `/i18n/site/<language>/<namespace>.json` the first time a page of that namespace is shown. While a file loads, the English text shows.
 * Editing an English text never breaks another language: the key stays, and `tools/check-site-i18n.mjs` lists translations to review.
 */
@Injectable({ providedIn: 'root' })
export class SiteI18n {
  private readonly i18n = inject(TngI18n);
  private readonly requested = new Set<string>();

  t(key: string, params?: TParams): string {
    const parts = key.split('.');
    const lang = this.i18n.language();
    let text: string | undefined;
    if (lang !== 'en') {
      this.ensure(lang, parts[0]);
      text = lookup(this.i18n.messages() as TngMessages | undefined, parts);
    }
    text ??= lookup(EN[parts[0]], parts.slice(1));
    if (text === undefined) return key;
    return params ? text.replace(/\{\{?\s*(\w+)\s*\}?\}/g, (m, name: string) => (Object.hasOwn(params, name) ? String(params[name] ?? '') : m)) : text;
  }

  /**
   * For texts whose English lives in generated data (the API reference descriptions): the translation of `key` in the current language,
   * or `fallback` (the English) when there is none yet.
   */
  tOr(fallback: string, key: string): string {
    const lang = this.i18n.language();
    if (lang === 'en') return fallback;
    const parts = key.split('.');
    this.ensure(lang, parts[0]);
    return lookup(this.i18n.messages() as TngMessages | undefined, parts) ?? fallback;
  }

  private ensure(lang: string, ns: string): void {
    const id = `${lang}/${ns}`;
    if (this.requested.has(id) || typeof fetch === 'undefined') return;
    this.requested.add(id);
    fetch(`/i18n/site/${lang}/${ns}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<TngMessages>) : undefined))
      .then((json) => {
        if (json) this.i18n.addMessages(lang, { [ns]: json });
      })
      .catch(() => this.requested.delete(id));
  }
}

/** `{{ 'badge.title' | t }}` or `{{ 'grid.rows' | t: { count: n } }}`. Re-evaluates when the language or the loaded texts change. */
@Pipe({ name: 't', pure: false })
export class SiteTranslatePipe implements PipeTransform {
  private readonly site = inject(SiteI18n);
  transform(key: string, params?: TParams): string {
    return this.site.t(key, params);
  }
}

/** `{{ row.description | tOr: 'api-TngBadge.inputs.value' }}`: the translation under the key, else the English text it is applied to. */
@Pipe({ name: 'tOr', pure: false })
export class SiteTranslateOrPipe implements PipeTransform {
  private readonly site = inject(SiteI18n);
  transform(fallback: string, key: string): string {
    return this.site.tOr(fallback, key);
  }
}

/**
 * For a text that contains inline markup (`<code>`, `<strong>`, `<a href>`): `<p [tHtml]="'grid.intro'"></p>`. The text is sanitised by Angular,
 * and a click on an in-site link (`<a href="/theming">`) is routed without a page load.
 */
@Directive({
  selector: '[tHtml]',
  host: { '[innerHTML]': 'html()', '(click)': 'onClick($event)' },
})
export class SiteHtml {
  private readonly site = inject(SiteI18n);
  private readonly router = inject(Router);
  readonly tHtml = input.required<string>();
  readonly tHtmlParams = input<TParams>();
  protected readonly html = computed(() => this.site.t(this.tHtml(), this.tHtmlParams()));

  protected onClick(e: MouseEvent): void {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
    const href = a?.getAttribute('href') ?? '';
    if (!a || !href.startsWith('/') || href.startsWith('//') || a.getAttribute('target') === '_blank') return;
    e.preventDefault();
    void this.router.navigateByUrl(href);
  }
}
