import { TestBed } from '@angular/core/testing';
import { provideTesserang } from './provide';
import { TngTheme } from './theme.service';
import { TngI18n } from '../i18n/i18n';

describe('provideTesserang', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-tng-mode');
    document.documentElement.removeAttribute('style');
  });

  it('applies the default mode, brand and font at start-up', () => {
    TestBed.configureTestingModule({ providers: [provideTesserang({ mode: 'dark', brand: '#7c3aed', font: "'Inter Variable', sans-serif" })] });
    TestBed.inject(TngTheme);
    const root = document.documentElement;
    expect(root.getAttribute('data-tng-mode')).toBe('dark');
    expect(root.style.getPropertyValue('--tng-brand-600')).toBe('#7c3aed');
    expect(root.style.getPropertyValue('--tng-font')).toContain('Inter Variable');
    expect(localStorage.getItem('tng-brand')).toBeNull(); // a configured brand is not stored
  });

  it('lets a saved choice win over the configured default', () => {
    localStorage.setItem('tng-mode', 'light');
    TestBed.configureTestingModule({ providers: [provideTesserang({ mode: 'dark' })] });
    expect(TestBed.inject(TngTheme).mode()).toBe('light');
  });

  it('keeps the old defaults without options', () => {
    TestBed.configureTestingModule({ providers: [provideTesserang()] });
    expect(TestBed.inject(TngTheme).mode()).toBe('system');
  });

  it('sets up translations when i18n is given', () => {
    TestBed.configureTestingModule({
      providers: [provideTesserang({ i18n: { languages: [{ key: 'en', label: 'English' }], messages: { en: { hi: 'Hello' } } } })],
    });
    expect(TestBed.inject(TngI18n).t('hi')).toBe('Hello');
  });

  it('exportTokens on the theme uses the active brand', () => {
    TestBed.configureTestingModule({ providers: [provideTesserang({ brand: '#7c3aed' })] });
    expect(TestBed.inject(TngTheme).exportTokens('css')).toContain('--tng-brand-600: #7c3aed;');
  });
});

describe('palette overrides', () => {
  const css = () =>
    document.adoptedStyleSheets
      .map((s) => Array.from(s.cssRules).map((r) => r.cssText).join(' '))
      .join(' ');
  beforeEach(() => {
    localStorage.clear();
    document.adoptedStyleSheets = [];
    document.documentElement.removeAttribute('style');
  });

  it('writes light and dark tokens into a stylesheet that follows the mode', () => {
    TestBed.configureTestingModule({ providers: [provideTesserang({ palette: { light: { bg: '#fafafa' }, dark: { bg: '#0e1415', surface: '#151d1f' } } })] });
    TestBed.inject(TngTheme);
    const text = css();
    expect(text).toContain('--tng-bg: #fafafa');
    expect(text).toContain("data-tng-mode=\"dark\"");
    expect(text).toContain('--tng-surface: #151d1f');
    expect(text).toContain("data-tng-mode=\"system\"");
    expect(document.documentElement.style.getPropertyValue('--tng-bg')).toBe(''); // no inline style
  });

  it('tokens(overrides, mode) adds to the palette, ignores unsafe values and resetTokens clears it', () => {
    TestBed.configureTestingModule({ providers: [provideTesserang()] });
    const theme = TestBed.inject(TngTheme);
    theme.tokens({ text: '#e3e9ea' }, 'dark');
    theme.tokens({ muted: 'red; } body { x: y' }, 'dark');
    expect(css()).toContain('--tng-text: #e3e9ea');
    expect(css()).not.toContain('body');
    theme.resetTokens();
    expect(css()).not.toContain('--tng-text');
  });
});
