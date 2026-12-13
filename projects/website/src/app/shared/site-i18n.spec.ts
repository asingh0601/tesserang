import { TestBed } from '@angular/core/testing';
import { provideTngI18n, TngI18n } from 'tesserang';
import { SiteI18n, registerEn } from './site-i18n';

registerEn('spec', { title: 'Hello', rows: '{{count}} rows', nested: { deep: 'Deep text' } });

describe('SiteI18n', () => {
  let site: SiteI18n;
  let i18n: TngI18n;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideTngI18n({
          languages: [
            { key: 'en', label: 'English' },
            { key: 'es', label: 'Español' },
          ],
          defaultLanguage: 'en',
          messages: { es: { spec: { title: 'Hola', rows: '{{count}} filas' } } },
        }),
      ],
    });
    site = TestBed.inject(SiteI18n);
    i18n = TestBed.inject(TngI18n);
  });

  it('reads English from the registered file, with dotted nesting and placeholders', () => {
    expect(site.t('spec.title')).toBe('Hello');
    expect(site.t('spec.nested.deep')).toBe('Deep text');
    expect(site.t('spec.rows', { count: 3 })).toBe('3 rows');
  });

  it('shows the key when nothing is registered, and leaves an unknown placeholder as written', () => {
    expect(site.t('spec.missing')).toBe('spec.missing');
    expect(site.t('spec.rows', {})).toBe('{{count}} rows');
    expect(site.t('spec.rows', { count: null })).toBe(' rows');
  });

  it('uses the language file for another language and falls back to English per key', () => {
    i18n.use('es');
    expect(site.t('spec.title')).toBe('Hola');
    expect(site.t('spec.rows', { count: 2 })).toBe('2 filas');
    expect(site.t('spec.nested.deep')).toBe('Deep text');
  });

  it('tOr returns the English given by the caller until a translation exists', () => {
    expect(site.tOr('English description', 'api-X.inputs.y')).toBe('English description');
    i18n.use('es');
    expect(site.tOr('English description', 'api-X.inputs.y')).toBe('English description');
    i18n.addMessages('es', { 'api-X': { inputs: { y: 'Descripción' } } });
    expect(site.tOr('English description', 'api-X.inputs.y')).toBe('Descripción');
  });
});
