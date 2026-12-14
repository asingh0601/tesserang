import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { TngTab, TngTabs } from './tabs';

@Component({ template: '' })
class Page {}

@Component({
  imports: [TngTabs, TngTab],
  template: `
    <tng-tabs [(value)]="active" [variant]="variant()" [orientation]="orientation()">
      <tng-tab value="a" label="Inbox" [badge]="badge()" icon="mail"><p class="pa">A</p></tng-tab>
      <tng-tab value="b" label="Sent" badge="New"><p class="pb">B</p></tng-tab>
      <tng-tab value="c" label="Drafts"><p class="pc">C</p></tng-tab>
    </tng-tabs>
  `,
})
class Host {
  active = signal<string | number | undefined>(undefined);
  badge = signal<string | number | null>(3);
  variant = signal<'underline' | 'pill'>('underline');
  orientation = signal<'horizontal' | 'vertical'>('horizontal');
}

@Component({
  imports: [TngTabs, TngTab],
  template: `
    <tng-tabs>
      <tng-tab value="a" label="One" [link]="['/one']" />
      <tng-tab value="b" label="Two" link="/two" />
      <tng-tab value="c" label="Off" link="/off" [disabled]="true" />
    </tng-tabs>
  `,
})
class LinkHost {}

async function render<T>(type: new () => T) {
  TestBed.configureTestingModule({
    imports: [type],
    providers: [provideRouter([{ path: 'one', component: Page }, { path: 'two', component: Page }])],
  });
  const fx = TestBed.createComponent(type);
  fx.detectChanges();
  await fx.whenStable();
  fx.detectChanges();
  return fx;
}
const all = (fx: { nativeElement: HTMLElement }, sel: string) => Array.from(fx.nativeElement.querySelectorAll(sel)) as HTMLElement[];

describe('tabs extras', () => {
  it('badge shows text and numbers, 0 is shown, null hides it', async () => {
    const fx = await render(Host);
    const badges = () => all(fx, '.tng-tabs__badge').map((b) => b.textContent);
    expect(badges()).toEqual(['3', 'New']);
    fx.componentInstance.badge.set(0);
    fx.detectChanges();
    expect(badges()).toEqual(['0', 'New']);
    fx.componentInstance.badge.set(null);
    fx.detectChanges();
    expect(badges()).toEqual(['New']);
  });

  it('icon draws before the label', async () => {
    const fx = await render(Host);
    expect(all(fx, '.tng-tabs__tab')[0].querySelector('.tng-tabs__icon')).toBeTruthy();
    expect(all(fx, '.tng-tabs__tab')[1].querySelector('.tng-tabs__icon')).toBeNull();
  });

  it('pill variant and vertical orientation set classes and aria-orientation', async () => {
    const fx = await render(Host);
    const root = fx.nativeElement.querySelector('tng-tabs') as HTMLElement;
    expect(root.classList.contains('tng-tabs--pill')).toBe(false);
    fx.componentInstance.variant.set('pill');
    fx.componentInstance.orientation.set('vertical');
    fx.detectChanges();
    expect(root.classList.contains('tng-tabs--pill')).toBe(true);
    expect(root.classList.contains('tng-tabs--vertical')).toBe(true);
    expect(all(fx, '[role=tablist]')[0].getAttribute('aria-orientation')).toBe('vertical');
  });

  it('vertical tabs move with ArrowDown and ArrowUp, not with Left and Right', async () => {
    const fx = await render(Host);
    fx.componentInstance.orientation.set('vertical');
    fx.detectChanges();
    const list = all(fx, '[role=tablist]')[0];
    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fx.detectChanges();
    expect(fx.componentInstance.active()).toBeUndefined();
    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    fx.detectChanges();
    expect(fx.componentInstance.active()).toBe('b');
    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    fx.detectChanges();
    expect(fx.componentInstance.active()).toBe('a');
  });

  it('link tabs are anchors with hrefs, disabled ones stay buttons, and no panel is drawn', async () => {
    const fx = await render(LinkHost);
    const tabs = all(fx, '[role=tab]');
    expect(tabs.map((t) => t.tagName)).toEqual(['A', 'A', 'BUTTON']);
    expect(tabs[0].getAttribute('href')).toBe('/one');
    expect(tabs[1].getAttribute('href')).toBe('/two');
    expect((tabs[2] as HTMLButtonElement).disabled).toBe(true);
    expect(fx.nativeElement.querySelector('[role=tabpanel]')).toBeNull();
  });

  it('the active link tab follows the router', async () => {
    const fx = await render(LinkHost);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/two');
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    const tabs = all(fx, '[role=tab]');
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(tabs[1].getAttribute('aria-current')).toBe('page');
    expect(tabs[0].getAttribute('aria-selected')).toBe('false');
    await router.navigateByUrl('/one');
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    expect(all(fx, '[role=tab]')[0].getAttribute('aria-selected')).toBe('true');
  });

  it('keeps plain tabs working: panel, no link, no badge by default', async () => {
    const fx = await render(Host);
    fx.componentInstance.badge.set(null);
    fx.detectChanges();
    expect(fx.nativeElement.querySelector('.pa')).toBeTruthy();
    (all(fx, '.tng-tabs__tab')[2] as HTMLButtonElement).click();
    fx.detectChanges();
    expect(fx.nativeElement.querySelector('.pc')).toBeTruthy();
  });
});
