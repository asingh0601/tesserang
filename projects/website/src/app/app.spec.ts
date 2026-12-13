import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideTngI18n } from 'tesserang';
import { App } from './app';
import { routes } from './app.routes';
import { COMPONENTS } from './nav';
import { SiteSearch } from './shared/site-search.service';

async function bootstrap() {
  await TestBed.configureTestingModule({
    imports: [App],
    providers: [
      provideRouter(routes),
      provideTngI18n({ languages: [{ key: 'en', label: 'English' }], defaultLanguage: 'en', url: (l) => `/i18n/${l}.json` }),
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture;
}

describe('docs shell', () => {
  // the test DOM has no IntersectionObserver (the table of contents uses one)
  beforeAll(() => {
    class IO {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
      takeRecords(): never[] {
        return [];
      }
    }
    (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver ??= IO;
  });

  it('creates the app and renders the header, search, outlet and footer', async () => {
    const f = await bootstrap();
    const el = f.nativeElement as HTMLElement;
    expect(f.componentInstance).toBeTruthy();
    expect(el.querySelector('tng-header')).not.toBeNull();
    expect(el.querySelector('.brand')?.textContent).toContain('Tessera');
    expect(el.querySelector('tng-search')).not.toBeNull();
    expect(el.querySelector('router-outlet')).not.toBeNull();
    expect(el.querySelector('#main-content')).not.toBeNull();
    expect(el.querySelector('tng-footer')).not.toBeNull();
  });

  it('resolves a handful of lazy routes and shows the sidebar off the landing page', async () => {
    const f = await bootstrap();
    const router = TestBed.inject(Router);
    const el = f.nativeElement as HTMLElement;
    for (const url of ['/', '/components', '/theming', '/input-number', '/select', '/grid']) {
      expect(await router.navigateByUrl(url), url).toBe(true);
      await f.whenStable();
      f.detectChanges();
      expect(router.url).toBe(url);
      // the routed page is rendered as the sibling right after the outlet
      expect(el.querySelector('router-outlet')?.nextElementSibling, url).not.toBeNull();
    }
    expect(el.querySelector('tng-sidebar')).not.toBeNull();
  });

  it('has search items for pages and finds a component by name', async () => {
    await bootstrap();
    const search = TestBed.inject(SiteSearch);
    expect(COMPONENTS.length).toBeGreaterThan(50);
    search.query.set('checkbox');
    expect(search.results().length).toBeGreaterThan(0);
  });
});
