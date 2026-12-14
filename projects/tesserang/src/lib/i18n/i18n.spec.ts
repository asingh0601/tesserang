import { TestBed } from '@angular/core/testing';
import { provideTngI18n, TngI18n, TngTextPipe } from './i18n';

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
    expect(i18n.has('only')).toBe(false);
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
