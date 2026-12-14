import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TngAppShell } from './app-shell';
import { TngBody } from './body';
import { TngFullscreenToggle } from './fullscreen-toggle';
import { TngHeader } from './header';
import { TngNavItem, TngSidebar } from './sidebar';
import { TngSearch } from './search';
import { TngLanguageSwitcher } from './language-switcher';

@Component({ template: '' })
class Page {}

const NAV: TngNavItem[] = [
  { label: 'Home', link: '/', icon: 'home', id: 'home' },
  { label: 'Bin', link: '/bin', icon: 'trash', badge: '99+', badgeTone: 'primary', badgeLabel: 'More than 99 items' },
  { label: 'Docs', href: 'https://example.com', target: '_blank', icon: 'book' },
];

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngAppShell, TngHeader, TngSidebar, TngBody],
  template: `
    <tng-app-shell [layout]="layout" [drawerBreakpoint]="bp" [fullHeight]="full" (compactChange)="seen.push($event)">
      <tng-header><span start>Brand</span></tng-header>
      <tng-sidebar [items]="nav" [collapsed]="collapsed" [expandOnHover]="true">
        <div brand id="brand">Logo</div>
        <div footer id="foot">Footer</div>
      </tng-sidebar>
      <tng-body [bare]="full">page</tng-body>
    </tng-app-shell>
  `,
})
class Host {
  layout: 'header-first' | 'sidebar-first' = 'header-first';
  bp = 900;
  full = false;
  collapsed = false;
  nav = NAV;
  seen: boolean[] = [];
}

describe('shell stage one', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: Page }])] }));

  const make = async (setup?: (h: Host) => void) => {
    const f = TestBed.createComponent(Host);
    setup?.(f.componentInstance);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  };

  it('puts the header inside the content column in sidebar-first layout', async () => {
    const f = await make((h) => (h.layout = 'sidebar-first'));
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.tng-shell--sidebar-first')).not.toBeNull();
    expect(el.querySelector('.tng-shell__col > .tng-header')).not.toBeNull();
    expect(el.querySelector('.tng-shell > .tng-header')).toBeNull();
  });

  it('keeps the header on top in header-first layout', async () => {
    const f = await make();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.tng-shell > .tng-header')).not.toBeNull();
  });

  it('shows brand and footer slots in the sidebar', async () => {
    const f = await make();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.tng-sidebar__brand #brand')).not.toBeNull();
    expect(el.querySelector('.tng-sidebar__footer #foot')).not.toBeNull();
  });

  it('compact follows drawerBreakpoint', async () => {
    const wide = await make((h) => (h.bp = 1)); // narrower than any window: never compact
    expect((wide.debugElement.children[0].componentInstance as TngAppShell).compact()).toBe(false);
    expect((wide.nativeElement as HTMLElement).querySelector('.tng-shell--compact')).toBeNull();
    const narrow = await make((h) => (h.bp = 100000)); // wider than any window: always compact
    const shell = narrow.debugElement.children[0].componentInstance as TngAppShell;
    expect(shell.compact()).toBe(true);
    expect((narrow.nativeElement as HTMLElement).querySelector('.tng-shell--compact')).not.toBeNull();
    expect((narrow.nativeElement as HTMLElement).querySelector('.tng-sidebar--drawer')).not.toBeNull();
  });

  it('fullHeight and bare add their classes', async () => {
    const f = await make((h) => (h.full = true));
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.tng-shell--full-height')).not.toBeNull();
    expect(el.querySelector('.tng-body--bare')).not.toBeNull();
  });

  it('nav entries get a badge tone and label, an id hook and the external mark', async () => {
    const f = await make();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('[data-nav-id="home"]')).not.toBeNull();
    const badge = el.querySelector('.tng-nav__badge--primary') as HTMLElement;
    expect(badge.getAttribute('aria-label')).toBe('More than 99 items');
    expect(el.querySelectorAll('.tng-nav__ext').length).toBe(1);
  });

  it('a collapsed sidebar opens over the content on hover when expandOnHover is on', async () => {
    const f = await make((h) => (h.collapsed = true));
    const el = f.nativeElement as HTMLElement;
    const sb = el.querySelector('.tng-sidebar') as HTMLElement;
    expect(sb.classList.contains('tng-sidebar--collapsed')).toBe(true);
    sb.dispatchEvent(new MouseEvent('mouseenter'));
    f.detectChanges();
    expect(sb.classList.contains('tng-sidebar--peek')).toBe(true);
    expect(sb.classList.contains('tng-sidebar--collapsed')).toBe(false);
    sb.dispatchEvent(new MouseEvent('mouseleave'));
    f.detectChanges();
    expect(sb.classList.contains('tng-sidebar--collapsed')).toBe(true);
  });

  it('the fullscreen toggle renders a button', () => {
    const f = TestBed.createComponent(TngFullscreenToggle);
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('button')).not.toBeNull();
  });

  it('search expandable rests as an icon and reports opened and closed', () => {
    const f = TestBed.createComponent(TngSearch);
    f.componentRef.setInput('expandable', true);
    const seen: string[] = [];
    f.componentInstance.opened.subscribe(() => seen.push('o'));
    f.componentInstance.closed.subscribe(() => seen.push('c'));
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.classList.contains('tng-search--rest')).toBe(true);
    const input = el.querySelector('input') as HTMLInputElement;
    input.dispatchEvent(new Event('focus'));
    f.detectChanges();
    TestBed.tick();
    expect(el.classList.contains('tng-search--rest')).toBe(false);
    document.body.click();
    f.detectChanges();
    TestBed.tick();
    expect(seen).toEqual(['o', 'c']);
  });

  it('language switcher storageKey and hrefFor', () => {
    localStorage.removeItem('my-lang');
    const f = TestBed.createComponent(TngLanguageSwitcher);
    f.componentRef.setInput('languages', [{ key: 'en', label: 'English' }, { key: 'es', label: 'Español' }]);
    f.componentRef.setInput('storageKey', 'my-lang');
    f.componentRef.setInput('hrefFor', (k: string) => '/' + k + '/');
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    (el.querySelector('button') as HTMLElement).click();
    f.detectChanges();
    const links = el.querySelectorAll('a.tng-menu__item');
    expect(links.length).toBe(2);
    expect(links[1].getAttribute('href')).toBe('/es/');
    (links[1] as HTMLElement).click();
    expect(localStorage.getItem('my-lang')).toBe('es');
    localStorage.removeItem('my-lang');
  });
});
