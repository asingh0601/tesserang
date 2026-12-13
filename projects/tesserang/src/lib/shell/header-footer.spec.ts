import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { TngAppShell } from './app-shell';
import { TngFooter } from './footer';
import { TngHeader } from './header';
import { TngIcon } from './icon';

@Component({ template: '' })
class Page {}

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngHeader, TngFooter],
  template: `
    <tng-header [menuLabel]="menu()">
      <a start id="brand" href="/">Brand</a>
      <span id="mid">middle</span>
      <button end id="tool" type="button">Tool</button>
    </tng-header>
    <tng-footer><span id="copy">(c) 2026 Acme</span><nav links id="links"><a href="/terms">Terms</a></nav></tng-footer>
  `,
})
class Standalone {
  readonly menu = signal('Menu');
}

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngAppShell, TngHeader, TngFooter],
  template: `
    <tng-app-shell [(menuOpen)]="open">
      <tng-header [menuLabel]="'Open menu'"><span start>Brand</span></tng-header>
      <aside id="side">side</aside>
      <p id="body">Body</p>
      <tng-footer>Foot</tng-footer>
    </tng-app-shell>
  `,
})
class Shelled {
  readonly open = signal(false);
}

describe('TngHeader', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Standalone] });
    const fx = TestBed.createComponent(Standalone);
    fx.detectChanges();
    await fx.whenStable();
    return { fx, el: (s: string) => fx.nativeElement.querySelector(s) as HTMLElement | null };
  }

  it('projects start, middle and end content into their own slots', async () => {
    const { el } = await render();
    expect(el('.tng-header__start #brand')).not.toBeNull();
    expect(el('.tng-header__middle #mid')).not.toBeNull();
    expect(el('.tng-header__end #tool')).not.toBeNull();
    expect(el('tng-header')!.classList.contains('tng-header')).toBe(true);
  });

  it('shows no menu button outside an app shell', async () => {
    const { el } = await render();
    expect(el('.tng-header__burger')).toBeNull();
  });

  it('is not a landmark of its own and keeps no stray focusable elements besides the projected ones', async () => {
    const { fx } = await render();
    const tabbables = fx.nativeElement.querySelectorAll('tng-header button, tng-header a');
    expect(tabbables.length).toBe(2);
  });

  it('destroys cleanly', async () => {
    const { fx } = await render();
    expect(() => fx.destroy()).not.toThrow();
  });
});

describe('TngHeader inside TngAppShell', () => {
  async function render() {
    TestBed.configureTestingModule({
      imports: [Shelled],
      providers: [provideRouter([{ path: 'next', component: Page }, { path: '', component: Page }])],
    });
    const fx = TestBed.createComponent(Shelled);
    fx.detectChanges();
    await fx.whenStable();
    const el = (s: string) => fx.nativeElement.querySelector(s) as HTMLElement | null;
    const sync = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    return { fx, el, sync, router: TestBed.inject(Router) };
  }

  it('shows a labelled menu button that toggles the drawer state', async () => {
    const { fx, el, sync } = await render();
    const burger = el('.tng-header__burger') as HTMLButtonElement;
    expect(burger.getAttribute('aria-label')).toBe('Open menu');
    expect(burger.type).toBe('button');
    expect(el('.tng-shell--menu-open')).toBeNull();
    burger.click();
    await sync();
    expect(fx.componentInstance.open()).toBe(true);
    expect(el('.tng-shell--menu-open')).not.toBeNull();
    expect(el('.tng-shell__scrim')).not.toBeNull();
    burger.click();
    await sync();
    expect(fx.componentInstance.open()).toBe(false);
    expect(el('.tng-shell__scrim')).toBeNull();
  });

  it('the scrim, Escape and a navigation each close the open menu', async () => {
    const { fx, el, sync, router } = await render();
    const burger = el('.tng-header__burger') as HTMLButtonElement;
    burger.click();
    await sync();
    el('.tng-shell__scrim')!.click();
    await sync();
    expect(fx.componentInstance.open()).toBe(false);
    burger.click();
    await sync();
    el('tng-app-shell')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sync();
    expect(fx.componentInstance.open()).toBe(false);
    burger.click();
    await sync();
    await router.navigateByUrl('/next');
    await sync();
    expect(fx.componentInstance.open()).toBe(false);
  });

  it('places the footer under the body and projects the page content in main', async () => {
    const { el } = await render();
    expect(el('main.tng-shell__main #body')).not.toBeNull();
    expect(el('.tng-shell__col tng-footer')).not.toBeNull();
    expect(el('.tng-shell__row #side')).not.toBeNull();
  });

  it('rapid toggling ends in the parity state', async () => {
    const { fx, el, sync } = await render();
    const burger = el('.tng-header__burger') as HTMLButtonElement;
    for (let i = 0; i < 7; i++) burger.click();
    await sync();
    expect(fx.componentInstance.open()).toBe(true);
  });
});

describe('TngFooter', () => {
  it('projects the main text and the links into separate areas', async () => {
    TestBed.configureTestingModule({ imports: [Standalone] });
    const fx = TestBed.createComponent(Standalone);
    fx.detectChanges();
    const root = fx.nativeElement as HTMLElement;
    expect(root.querySelector('tng-footer')!.classList.contains('tng-footer')).toBe(true);
    expect(root.querySelector('.tng-footer__text #copy')?.textContent).toBe('(c) 2026 Acme');
    expect(root.querySelector('.tng-footer__links #links a')?.getAttribute('href')).toBe('/terms');
    expect(root.querySelector('.tng-footer__text #links')).toBeNull();
  });

  it('renders empty without throwing', () => {
    TestBed.configureTestingModule({});
    const fx = TestBed.createComponent(TngFooter);
    expect(() => fx.detectChanges()).not.toThrow();
    expect(fx.nativeElement.querySelector('.tng-footer__text').textContent).toBe('');
  });
});

describe('TngIcon', () => {
  function icon(name: string | undefined | null) {
    const fx = TestBed.createComponent(TngIcon);
    fx.componentRef.setInput('name', name);
    fx.detectChanges();
    return fx.nativeElement as HTMLElement;
  }

  it('draws a built-in name as an svg path and hides it from assistive technology', () => {
    const el = icon('search');
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('svg path')?.getAttribute('d')).toMatch(/^M/);
    expect(el.querySelector('i')).toBeNull();
  });

  it('an unknown name is used as an icon font class', () => {
    const el = icon('bi bi-gear');
    expect(el.querySelector('svg')).toBeNull();
    expect(el.querySelector('i')?.className).toBe('bi bi-gear');
  });

  it('no name, null and empty draw nothing', () => {
    for (const n of [undefined, null, '']) {
      const el = icon(n as string);
      expect(el.querySelector('svg, i'), String(n)).toBeNull();
    }
  });

  it('names that exist on Object.prototype are not mistaken for built-in icons', () => {
    for (const n of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
      const el = icon(n);
      expect(el.querySelector('svg'), n).toBeNull();
    }
  });
});
