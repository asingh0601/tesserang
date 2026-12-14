import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTngI18n, TngI18n, TngTextPipe, TngTranslatePipe } from './i18n';

function setup() {
  localStorage.clear();
  TestBed.configureTestingModule({
    providers: [
      provideTngI18n({
        languages: [
          { key: 'en', label: 'English' },
          { key: 'es', label: 'Español' },
        ],
        defaultLanguage: 'en',
        messages: {
          en: { hello: 'Hello {{name}}', nested: { deep: 'Deep' }, only: 'Only English' },
          es: { hello: 'Hola {{name}}', nested: { deep: 'Profundo' } },
        },
      }),
    ],
  });
  return TestBed.inject(TngI18n);
}

describe('TngI18n', () => {
  it('translates with placeholders and dotted keys', () => {
    const i18n = setup();
    expect(i18n.t('hello', { name: 'Asha' })).toBe('Hello Asha');
    expect(i18n.t('nested.deep')).toBe('Deep');
  });

  it('switches language, persists it and sets <html lang>', () => {
    const i18n = setup();
    i18n.use('es');
    expect(i18n.t('hello', { name: 'Asha' })).toBe('Hola Asha');
    expect(localStorage.getItem('tng-language')).toBe('es');
    expect(document.documentElement.getAttribute('lang')).toBe('es');
  });

  it('ignores an unknown language', () => {
    const i18n = setup();
    i18n.use('xx');
    expect(i18n.language()).toBe('en');
  });

  it('falls back to the default language, then to the key', () => {
    const i18n = setup();
    i18n.use('es');
    expect(i18n.t('only')).toBe('Only English');
    expect(i18n.t('missing.key')).toBe('missing.key');
    expect(i18n.has('only')).toBe(true); // through the default language
    expect(i18n.has('nope')).toBe(false);
  });

  it('keeps an unknown placeholder as written', () => {
    const i18n = setup();
    expect(i18n.t('hello', {})).toBe('Hello {{name}}');
  });

  it('is not fooled by prototype keys', () => {
    const i18n = setup();
    expect(i18n.t('__proto__')).toBe('__proto__');
    expect(i18n.t('constructor')).toBe('constructor');
    expect(i18n.t('hello', { name: 'x' }).includes('[object')).toBe(false);
  });

  it('merges added messages', () => {
    const i18n = setup();
    i18n.addMessages('en', { bye: 'Bye' });
    expect(i18n.t('bye')).toBe('Bye');
    expect(i18n.t('hello', { name: 'A' })).toBe('Hello A');
  });
});

describe('TngI18n.tr and tngText', () => {
  it('falls back to the English given by the component and never returns the key', () => {
    const i18n = setup();
    expect(i18n.tr('tng.copy.label', 'Copy')).toBe('Copy');
    expect(i18n.tr('tng.copy.label', 'Copy {n}', { n: 2 })).toBe('Copy 2');
  });

  it('uses a translation when one exists for the current language', () => {
    const i18n = setup();
    i18n.addMessages('es', { tng: { copy: { label: 'Copiar' } } });
    i18n.use('es');
    expect(i18n.tr('tng.copy.label', 'Copy')).toBe('Copiar');
  });

  it('tngText keeps what the app passed and translates the built-in text', () => {
    const i18n = setup();
    const pipe = TestBed.runInInjectionContext(() => new TngTextPipe());
    expect(pipe.transform('Copy', 'tng.copy.label', 'Copy')).toBe('Copy');
    expect(pipe.transform(undefined, 'tng.copy.label', 'Copy')).toBe('Copy');
    i18n.addMessages('es', { tng: { copy: { label: 'Copiar' } } });
    i18n.use('es');
    expect(pipe.transform('Copy', 'tng.copy.label', 'Copy')).toBe('Copiar');
    expect(pipe.transform('Mine', 'tng.copy.label', 'Copy')).toBe('Mine');
  });
});

describe('TngI18n robustness and loading', () => {
  function make(cfg: Record<string, unknown>) {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideTngI18n({ languages: [{ key: 'en', label: 'English' }, { key: 'es', label: 'Español' }], defaultLanguage: 'en', ...cfg } as never)],
    });
    return TestBed.inject(TngI18n);
  }

  it('never throws on empty, null or undefined keys', () => {
    const i = make({ messages: { en: { a: 'A' } } });
    for (const k of ['', null, undefined, 5] as unknown[]) {
      expect(i.t(k as string, null)).toBe('');
      expect(i.tr(k as string, 'fb', null)).toBe('fb');
      expect(i.has(k as string)).toBe(false);
    }
  });

  it('use() waits for the texts, then switches; a failed load keeps the language and reports it', async () => {
    const errors: string[] = [];
    let release!: (m: object) => void;
    const i = make({
      messages: { en: { a: 'A' } },
      loader: (l: string) => (l === 'es' ? new Promise((r) => (release = r)) : Promise.resolve({ a: 'A' })),
      onLoadError: (l: string) => errors.push(l),
    });
    await i.whenLoaded();
    const p = i.use('es');
    expect(i.language()).toBe('en');
    expect(i.switching()).toBe('es');
    release({ a: 'Hola' });
    await p;
    expect(i.language()).toBe('es');
    expect(i.t('a')).toBe('Hola');
    expect(i.switching()).toBeNull();

    const j = (TestBed.resetTestingModule(), make({ messages: { en: { a: 'A' } }, loader: (l: string) => (l === 'es' ? Promise.reject(new Error('down')) : Promise.resolve({})), onLoadError: (l: string) => errors.push(l) }));
    await j.use('es');
    expect(j.language()).toBe('en');
    expect(j.loadError()?.language).toBe('es');
    expect(errors).toEqual(['es']);
  });

  it('accepts an observable loader and always loads the default language', async () => {
    const { of } = await import('rxjs');
    const calls: string[] = [];
    const i = make({ defaultLanguage: 'en', initialLanguage: 'es', loader: (l: string) => (calls.push(l), of({ a: l })) });
    await i.whenLoaded();
    expect(i.language()).toBe('es');
    expect(calls.sort()).toEqual(['en', 'es']);
    expect(i.t('a')).toBe('es');
  });

  it('initialLanguage as a function wins over a stored choice; storage and <html lang> can be switched off', async () => {
    localStorage.setItem('tng-language', 'es');
    TestBed.configureTestingModule({
      providers: [provideTngI18n({ languages: [{ key: 'en', label: 'E' }, { key: 'es', label: 'S' }], initialLanguage: () => 'en', storageKey: null, setHtmlLang: false })],
    });
    document.documentElement.setAttribute('lang', 'zz');
    const i = TestBed.inject(TngI18n);
    expect(i.language()).toBe('en');
    await i.use('es');
    expect(localStorage.getItem('tng-language')).toBe('es'); // the old value, untouched
    expect(document.documentElement.getAttribute('lang')).toBe('zz');
  });

  it('deep merges added messages, or replaces on request', () => {
    const i = make({ messages: { en: { nav: { home: 'Home', about: 'About' } } } });
    i.addMessages('en', { nav: { contact: 'Contact' } });
    expect(i.t('nav.home')).toBe('Home');
    expect(i.t('nav.contact')).toBe('Contact');
    i.addMessages('en', { nav: { only: 'x' } }, { replace: true });
    expect(i.t('nav.home')).toBe('nav.home');
  });

  it('formats booleans, dates, null and dotted params; missing-key policy and hook', () => {
    const missing: string[] = [];
    const i = make({ messages: { en: { m: '{{ok}}|{{n}}|{{u.name}}|{when}' } }, missingKey: 'empty', onMissingKey: (k: string) => missing.push(k) });
    const out = i.t('m', { ok: true, n: null, u: { name: 'Ana' }, when: new Date(2026, 0, 2) });
    expect(out.startsWith('true|{{n}}|Ana|')).toBe(true); // null keeps the placeholder
    expect(out).toContain('2026');
    expect(i.t('nope')).toBe('');
    i.t('nope');
    expect(missing).toEqual(['nope']);
  });
});

describe('tngT pipe', () => {
  it('returns an empty string for an empty key and caches the last answer', () => {
    const i18n = setup();
    const pipe = TestBed.runInInjectionContext(() => new TngTranslatePipe());
    expect(pipe.transform('')).toBe('');
    expect(pipe.transform(undefined)).toBe('');
    expect(pipe.transform(null, null)).toBe('');
    const spy = vi.spyOn(i18n, 't');
    expect(pipe.transform('hello', { name: 'A' })).toBe('Hello A');
    expect(pipe.transform('hello', { name: 'A' })).toBe('Hello A');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(pipe.transform('hello', { name: 'B' })).toBe('Hello B');
    expect(spy).toHaveBeenCalledTimes(2);
  });
});

describe('tngT typing and templates', () => {
  it('accepts optional keys and params in a strict template', () => {
    setup();
    @Component({ imports: [TngTranslatePipe], template: `{{ key | tngT: params }}|{{ nothing | tngT }}|{{ null | tngT: null }}` })
    class Host {
      key: string | undefined = 'hello';
      params: { name: string } | null | undefined = { name: 'Asha' };
      nothing: string | null | undefined;
    }
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    expect(f.nativeElement.textContent).toBe('Hello Asha||');
  });
});

describe('params typing', () => {
  it('accepts an interface or DTO as params', () => {
    const i = setup();
    interface Who { name: string }
    const who: Who = { name: 'Ana' };
    expect(i.t('hello', who)).toBe('Hello Ana');
  });
});
