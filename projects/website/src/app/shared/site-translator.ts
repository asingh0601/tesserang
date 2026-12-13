import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable } from '@angular/core';
import { TngI18n } from 'tesserang';

/** Languages written right to left. */
const RTL = new Set(['ar', 'ur']);

interface Seen {
  original: string;
  translated: string;
}

/**
 * Translates the whole docs site in the browser. It swaps the visible text (and placeholder, title, aria-label
 * and alt attributes) with the entries of /i18n/site/<language>.json, which map an exact English string to its
 * translation. Code, <pre> and anything marked translate="no" are left alone. Nothing is indexed by search
 * engines: the served HTML stays English.
 */
@Injectable({ providedIn: 'root' })
export class SiteTranslator {
  private readonly doc = inject(DOCUMENT);
  private readonly i18n = inject(TngI18n);
  private readonly cache = new Map<string, Record<string, string>>();
  private dictionary: Record<string, string> | null = null;
  /** Translated text back to English, for text that was copied from translated content (the page outline). */
  private reverse: Map<string, string> | null = null;
  private observer?: MutationObserver;
  private frame = 0;
  private readonly text = new WeakMap<Node, Seen>();
  private readonly attrs = new WeakMap<Element, Map<string, Seen>>();
  private static readonly ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  private static readonly SKIP = new Set(['PRE', 'CODE', 'SCRIPT', 'STYLE', 'SVG', 'TEXTAREA', 'NOSCRIPT']);

  constructor() {
    effect(() => {
      const lang = this.i18n.language();
      void this.apply(lang);
    });
  }

  private async apply(lang: string): Promise<void> {
    if (this.dictionary) this.reverse = new Map(Object.entries(this.dictionary).map(([en, tr]) => [tr, en]));
    this.doc.documentElement.setAttribute('dir', RTL.has(lang) ? 'rtl' : 'ltr');
    if (lang === 'en') {
      this.dictionary = null;
      this.stop();
      this.walk(this.doc.body);
      return;
    }
    let dict = this.cache.get(lang);
    if (!dict) {
      try {
        const res = await fetch(`/i18n/site/${lang}.json`);
        dict = res.ok ? ((await res.json()) as Record<string, string>) : {};
      } catch {
        dict = {};
      }
      this.cache.set(lang, dict);
    }
    if (this.i18n.language() !== lang) return; // the user moved on while it loaded
    this.dictionary = dict;
    this.walk(this.doc.body);
    this.start();
  }

  private start(): void {
    this.stop();
    this.observer = new MutationObserver(() => {
      if (this.frame) return;
      this.frame = requestAnimationFrame(() => {
        this.frame = 0;
        this.observer?.disconnect();
        this.walk(this.doc.body);
        this.observe();
      });
    });
    this.observe();
  }

  private observe(): void {
    this.observer?.observe(this.doc.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: SiteTranslator.ATTRS });
  }

  private stop(): void {
    this.observer?.disconnect();
    this.observer = undefined;
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private walk(node: Node): void {
    if (node.nodeType === 3) {
      this.translateText(node);
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as Element;
    if (SiteTranslator.SKIP.has(el.tagName.toUpperCase()) || el.getAttribute('translate') === 'no') return;
    for (const a of SiteTranslator.ATTRS) if (el.hasAttribute(a)) this.translateAttr(el, a);
    for (const c of Array.from(el.childNodes)) this.walk(c);
  }

  /** Looks the text up; remembers the English original so switching back restores it. */
  private convert(current: string, seen: Seen | undefined): { value: string; seen?: Seen } {
    // the app changed the text after we translated it: that is a new original
    const lead0 = /^\s*/.exec(current)![0];
    const trail0 = /\s*$/.exec(current)![0];
    const back = seen ? undefined : this.reverse?.get(current.replace(/\s+/g, ' ').trim());
    const original = seen && current === seen.translated ? seen.original : back !== undefined ? lead0 + back + trail0 : current;
    const key = original.replace(/\s+/g, ' ').trim();
    const hit = this.dictionary?.[key];
    if (!hit) return { value: original, seen: undefined };
    const lead = /^\s*/.exec(original)![0];
    const trail = /\s*$/.exec(original)![0];
    const translated = lead + hit + trail;
    return { value: translated, seen: { original, translated } };
  }

  private translateText(node: Node): void {
    const current = node.nodeValue ?? '';
    const prev = this.text.get(node);
    if (!this.dictionary && !prev && !this.reverse) return;
    const r = this.convert(current, prev);
    if (r.seen) this.text.set(node, r.seen);
    else this.text.delete(node);
    if (r.value !== current) node.nodeValue = r.value;
  }

  private translateAttr(el: Element, name: string): void {
    const current = el.getAttribute(name) ?? '';
    const map = this.attrs.get(el);
    const prev = map?.get(name);
    if (!this.dictionary && !prev && !this.reverse) return;
    const r = this.convert(current, prev);
    const m = map ?? new Map<string, Seen>();
    if (r.seen) m.set(name, r.seen);
    else m.delete(name);
    this.attrs.set(el, m);
    if (r.value !== current) el.setAttribute(name, r.value);
  }
}
