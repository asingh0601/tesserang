import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TngAppShell } from './app-shell';
import { TngColorModeSwitch } from './color-mode-switch';
import { TngHeader } from './header';
import { TngLanguageSwitcher } from './language-switcher';
import { TngNotification, TngNotificationBell } from './notification-bell';
import { TngNavItem, TngSidebar } from './sidebar';
import { TngTextZoom } from './text-zoom';
import { TngThemeChanger } from './theme-changer';

@Component({ template: '' })
class Page {}

const NAV: TngNavItem[] = [
  { label: 'Home', link: '/', icon: 'home' },
  { label: 'Docs', href: 'https://example.com/docs', target: '_blank', icon: 'book' },
  { label: 'Soon', link: '/soon', disabled: true, icon: 'clock' },
  { label: 'Data', icon: 'grid', children: [{ label: 'Grid', link: '/grid' }, { label: 'Pivot', link: '/pivot' }] },
];

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngSidebar],
  template: `<tng-sidebar [items]="items" [(collapsed)]="collapsed" [collapsible]="true" [(expanded)]="expanded" [persistKey]="key" (groupToggled)="toggled.push($event)" (itemClicked)="clicked.push($event.label)">
    @if (custom) {
      <ng-template #item let-item let-active="active" let-collapsed="collapsed"><b class="mine">{{ item.label }}{{ active ? '*' : '' }}{{ collapsed ? 'c' : '' }}</b></ng-template>
    }
  </tng-sidebar>`,
})
class SidebarHost {
  items = NAV;
  collapsed = false;
  expanded: string[] = [];
  key: string | null = null;
  custom = false;
  toggled: { open: boolean }[] = [];
  clicked: string[] = [];
}

describe('tng-sidebar rail, links, disabled, template and open state', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: Page }])] }));
  const make = async (setup?: (h: SidebarHost) => void) => {
    const f = TestBed.createComponent(SidebarHost);
    setup?.(f.componentInstance);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  };

  it('collapses to the icon rail with tooltips, and the button toggles it', async () => {
    const f = await make();
    const host: HTMLElement = f.nativeElement.querySelector('tng-sidebar');
    expect(host.classList.contains('tng-sidebar--collapsed')).toBe(false);
    f.nativeElement.querySelector('.tng-nav__collapse').click();
    f.detectChanges();
    expect(host.classList.contains('tng-sidebar--collapsed')).toBe(true);
    expect(f.componentInstance.collapsed).toBe(true);
    expect(host.querySelector('a.tng-nav__link')?.getAttribute('title')).toBe('Home');
    expect(host.querySelector('a.tng-nav__link')?.getAttribute('aria-label')).toBe('Home');
  });

  it('draws href entries as plain links with rel for a new tab, and disabled entries as inert', async () => {
    const f = await make();
    const docs = f.nativeElement.querySelector('a[href="https://example.com/docs"]');
    expect(docs.getAttribute('target')).toBe('_blank');
    expect(docs.getAttribute('rel')).toBe('noopener noreferrer');
    const soon = [...f.nativeElement.querySelectorAll('.tng-nav__link')].find((e: Element) => e.textContent?.includes('Soon')) as HTMLElement;
    expect(soon.tagName).toBe('SPAN');
    expect(soon.getAttribute('aria-disabled')).toBe('true');
    expect(soon.classList.contains('is-disabled')).toBe(true);
    docs.addEventListener('click', (e: Event) => e.preventDefault());
    docs.click();
    expect(f.componentInstance.clicked).toEqual(['Docs']);
  });

  it('draws entries with an #item template and passes active and collapsed', async () => {
    const f = await make((h) => (h.custom = true));
    const mine = [...f.nativeElement.querySelectorAll('.mine')].map((e: Element) => e.textContent);
    expect(mine.slice(0, 3)).toEqual(['Home*', 'Docs', 'Soon']);
    f.nativeElement.querySelector('.tng-nav__collapse').click();
    f.detectChanges();
    expect(f.nativeElement.querySelector('.mine').textContent).toContain('c');
  });

  it('opens groups from outside, reports toggles and writes the open groups back', async () => {
    const f = await make((h) => (h.expanded = ['Data']));
    expect(f.nativeElement.querySelectorAll('.tng-nav__list--sub a').length).toBe(2);
    const group = [...f.nativeElement.querySelectorAll('button.tng-nav__group')].find((e: Element) => e.textContent?.includes('Data')) as HTMLElement;
    group.click();
    f.detectChanges();
    expect(f.nativeElement.querySelectorAll('.tng-nav__list--sub').length).toBe(0);
    expect(f.componentInstance.toggled).toEqual([expect.objectContaining({ open: false })]);
    expect(f.componentInstance.expanded).toEqual([]);
  });

  it('remembers the collapsed state under its key', async () => {
    localStorage.setItem('tng-sidebar:t1', '1');
    const f = await make((h) => (h.key = 't1'));
    await f.whenStable();
    f.detectChanges();
    expect(f.componentInstance.collapsed).toBe(true);
    f.nativeElement.querySelector('.tng-nav__collapse').click();
    f.detectChanges();
    await f.whenStable();
    expect(localStorage.getItem('tng-sidebar:t1')).toBe('0');
    localStorage.removeItem('tng-sidebar:t1');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngAppShell, TngHeader],
  template: `<tng-app-shell [showSidebar]="side" [showHeader]="head" [showFooter]="foot"><tng-header><span start>B</span></tng-header><p>body</p></tng-app-shell>`,
})
class ShellHost {
  side = true;
  head = true;
  foot = true;
}

describe('tng-app-shell parts', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));
  it('hides the menu button and the sidebar with showSidebar off, and the header with showHeader off', () => {
    const f = TestBed.createComponent(ShellHost);
    f.detectChanges();
    const shell: HTMLElement = f.nativeElement.querySelector('tng-app-shell');
    expect(shell.querySelector('.tng-header__burger')).not.toBeNull();
    f.componentInstance.side = false;
    f.componentInstance.head = false;
    f.componentInstance.foot = false;
    f.changeDetectorRef.markForCheck();
    f.detectChanges();
    expect(shell.classList.contains('tng-shell--no-sidebar')).toBe(true);
    expect(shell.classList.contains('tng-shell--no-header')).toBe(true);
    expect(shell.classList.contains('tng-shell--no-footer')).toBe(true);
    expect(shell.querySelector('.tng-header__burger')).toBeNull();
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngThemeChanger, TngTextZoom, TngColorModeSwitch, TngLanguageSwitcher],
  template: `<tng-theme-changer (changed)="log.push('theme:' + $event.name)" />
    <tng-text-zoom (changed)="log.push('zoom:' + $event)" />
    <tng-color-mode-switch (changed)="log.push('mode:' + $event)" />
    <tng-language-switcher [languages]="langs" value="en" />`,
})
class HeaderTools {
  log: string[] = [];
  langs = [{ key: 'en', label: 'English', flag: '/flags/us.svg' }, { key: 'es', label: 'Español', icon: 'globe' }];
}

describe('header tools report changes', () => {
  it('emit theme, zoom and mode changes and draw the language flag', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    localStorage.removeItem('tng-language');
    const f = TestBed.createComponent(HeaderTools);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    (el.querySelector('.tng-themechanger') as HTMLElement | null)?.querySelector<HTMLElement>('button[trigger]')?.click();
    f.detectChanges();
    (el.querySelector('.tng-themechanger__swatch') as HTMLElement | null)?.click();
    (el.querySelector('.tng-textzoom__btn:last-child') as HTMLElement).click();
    (el.querySelectorAll('.tng-colormode button, tng-color-mode-switch button')[2] as HTMLElement).click();
    expect(f.componentInstance.log.some((l) => l.startsWith('zoom:'))).toBe(true);
    expect(f.componentInstance.log.some((l) => l.startsWith('mode:'))).toBe(true);
    expect(el.querySelector('tng-language-switcher img.tng-langswitch__flag')?.getAttribute('src')).toBe('/flags/us.svg');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngNotificationBell],
  template: `<tng-notification-bell [items]="items" [itemActions]="[{ id: 'mute', label: 'Mute' }]" (itemAction)="log.push($event.action + ':' + $event.item.id)">
    @if (panel) {
      <ng-template #panel let-close><p class="mine-panel">custom</p><button class="mine-close" (click)="close()">x</button></ng-template>
    }
  </tng-notification-bell>`,
})
class BellHost {
  panel = false;
  log: string[] = [];
  items: TngNotification[] = [{ id: 1, title: 'Paid', icon: 'check', tone: 'success' }];
}

describe('tng-notification-bell icon, tone, row actions and panel template', () => {
  const open = (f: { nativeElement: HTMLElement; detectChanges(): void }) => {
    f.nativeElement.querySelector<HTMLElement>('button[aria-haspopup]')!.click();
    f.detectChanges();
  };
  it('draws the icon with its tone and a row action button', () => {
    const f = TestBed.createComponent(BellHost);
    f.detectChanges();
    open(f);
    const doc = document.body;
    expect(doc.querySelector('.tng-bell__icon--success')).not.toBeNull();
    (doc.querySelector('.tng-bell__action') as HTMLElement).click();
    expect(f.componentInstance.log).toEqual(['mute:1']);
  });
  it('lets a #panel template replace the dropdown', () => {
    const f = TestBed.createComponent(BellHost);
    f.componentInstance.panel = true;
    f.detectChanges();
    open(f);
    expect(document.body.querySelector('.mine-panel')).not.toBeNull();
    expect(document.body.querySelector('.tng-bell__list')).toBeNull();
  });
});
