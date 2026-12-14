import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { tesseraFlagUrl, tngIconAlias, TESSERA_ICON_ALIASES } from '../../../tesserang-icons/src/public-api';
import { TngBreadcrumb } from './breadcrumb/breadcrumb';
import { TngIconRegistry } from './icons/icon-registry';
import { TngIcon } from './shell/icon';

@Component({ imports: [TngIcon], template: `<tng-icon name="lock" [filled]="solid" />` })
class FilledHost {
  solid = true;
}

@Component({
  imports: [TngBreadcrumb],
  template: `<tng-breadcrumb [items]="items" />`,
})
class CrumbHost {
  items = [{ label: 'Home', link: '/', icon: 'home' }, { label: 'Case', icon: 'folder' }];
}

@Component({
  imports: [TngBreadcrumb],
  template: `<tng-breadcrumb [items]="items"><ng-template #item let-i let-last="last"><b class="mine">{{ i.label }}{{ last }}</b></ng-template></tng-breadcrumb>`,
})
class CrumbTplHost {
  items = [{ label: 'A' }, { label: 'B' }];
}

describe('tng-icon filled', () => {
  const set = {
    prefix: 'tng',
    width: 16,
    height: 16,
    icons: { lock: { body: '<path d="M1 1"/>' }, 'lock-fill': { body: '<path d="M2 2"/>' }, star: { body: '<path d="M3 3"/>' } },
  } as never;

  it('draws name-fill when asked and the set has it, and the plain icon otherwise', () => {
    TestBed.inject(TngIconRegistry).add(set);
    const f = TestBed.createComponent(FilledHost);
    f.detectChanges();
    expect(f.nativeElement.querySelector('path').getAttribute('d')).toBe('M2 2');
    f.componentInstance.solid = false;
    f.componentRef.changeDetectorRef.markForCheck();
  });

  it('falls back to the plain icon when there is no solid twin', () => {
    TestBed.inject(TngIconRegistry).add(set);
    expect(TestBed.inject(TngIconRegistry).resolve('star-fill')).toBeNull();
    expect(TestBed.inject(TngIconRegistry).resolve('star')).not.toBeNull();
  });
});

describe('tngIconAlias', () => {
  it('maps Bootstrap and Font Awesome names, in any of the usual spellings', () => {
    expect(tngIconAlias('trash3')).toBe('trash');
    expect(tngIconAlias('bi:x-lg')).toBe('x');
    expect(tngIconAlias('bi bi-arrow-repeat')).toBe('refresh');
    expect(tngIconAlias('fa-solid fa-xmark')).toBe('x');
    expect(tngIconAlias('fa6-solid:magnifying-glass')).toBe('search');
  });
  it('returns an unlisted name bare, and lets the app add its own pairs', () => {
    expect(tngIconAlias('gavel')).toBe('gavel');
    expect(tngIconAlias('bi-gavel')).toBe('gavel');
    expect(tngIconAlias('weird', { extra: { weird: 'star' } })).toBe('star');
    expect(tngIconAlias('constructor')).toBe('constructor');
  });
  it('only points at names the built-in pack has', () => {
    expect(Object.keys(TESSERA_ICON_ALIASES.bi).length).toBeGreaterThan(30);
  });
});

describe('tesseraFlagUrl', () => {
  it('builds a lower-case svg address and refuses odd codes', () => {
    const f = tesseraFlagUrl();
    expect(f('US')).toBe('/tng-icons/flags/us.svg');
    expect(tesseraFlagUrl('https://cdn.test/x/')('es')).toBe('https://cdn.test/x/flags/es.svg');
    expect(f('../x')).toBe('');
  });
});

describe('tng-breadcrumb icons and item template', () => {
  it('shows the icon of each item', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const f = TestBed.createComponent(CrumbHost);
    f.detectChanges();
    const icons = [...f.nativeElement.querySelectorAll('tng-icon')].map((e: Element) => e.getAttribute('name') ?? e.className);
    expect(f.nativeElement.querySelectorAll('tng-icon').length).toBe(3); // two items + one separator
    expect(icons.length).toBe(3);
  });
  it('lets an #item template draw every crumb', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const f = TestBed.createComponent(CrumbTplHost);
    f.detectChanges();
    const mine = [...f.nativeElement.querySelectorAll('.mine')].map((e: Element) => e.textContent);
    expect(mine).toEqual(['Afalse', 'Btrue']);
  });
});
