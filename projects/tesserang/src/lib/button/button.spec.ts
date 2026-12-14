import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngButton } from './button';

@Component({
  imports: [TngButton],
  template: `
    <button id="b" tng-button [disabled]="disabled()" [loading]="loading()" (click)="clicks.set(clicks() + 1)">Save</button>
    <a id="a" tng-button href="#x" [loading]="loading()" (click)="clicks.set(clicks() + 1)">Go</a>
  `,
})
class Host {
  disabled = signal(true);
  loading = signal(false);
  clicks = signal(0);
}

async function setup(disabled = true) {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.componentInstance.disabled.set(disabled);
  f.detectChanges();
  await f.whenStable();
  const btn = f.nativeElement.querySelector('#b') as HTMLButtonElement;
  const a = f.nativeElement.querySelector('#a') as HTMLAnchorElement;
  const flush = async () => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  return { f, btn, a, flush };
}

describe('TngButton', () => {
  it('keeps [disabled]="true" from the first render', async () => {
    const { btn } = await setup(true);
    expect(btn.disabled).toBe(true);
    expect(btn.hasAttribute('disabled')).toBe(true);
  });

  it('toggles disabled -> enabled -> disabled', async () => {
    const { f, btn, flush } = await setup(true);
    f.componentInstance.disabled.set(false);
    await flush();
    expect(btn.disabled).toBe(false);
    f.componentInstance.disabled.set(true);
    await flush();
    expect(btn.disabled).toBe(true);
  });

  it('shows a spinner and aria-busy while loading, and removes them after', async () => {
    const { f, btn, flush } = await setup(false);
    expect(btn.querySelector('.tng-button__spinner')).toBeNull();
    expect(btn.hasAttribute('aria-busy')).toBe(false);
    f.componentInstance.loading.set(true);
    await flush();
    expect(btn.querySelector('.tng-button__spinner')).not.toBeNull();
    expect(btn.getAttribute('aria-busy')).toBe('true');
    f.componentInstance.loading.set(false);
    await flush();
    expect(btn.querySelector('.tng-button__spinner')).toBeNull();
    expect(btn.hasAttribute('aria-busy')).toBe(false);
  });

  it('blocks clicks while loading (button and anchor) and allows them after', async () => {
    const { f, btn, a, flush } = await setup(false);
    btn.click();
    expect(f.componentInstance.clicks()).toBe(1);
    f.componentInstance.loading.set(true);
    await flush();
    btn.click();
    a.click();
    expect(f.componentInstance.clicks()).toBe(1);
    f.componentInstance.loading.set(false);
    await flush();
    btn.click();
    expect(f.componentInstance.clicks()).toBe(2);
  });

  it('does not override a template [disabled] when loading starts and ends', async () => {
    const { f, btn, flush } = await setup(true);
    f.componentInstance.loading.set(true);
    await flush();
    expect(btn.disabled).toBe(true);
    f.componentInstance.loading.set(false);
    await flush();
    expect(btn.disabled).toBe(true);
  });

  it('a disabled-by-template button that is enabled while loading stays enabled, then ends enabled', async () => {
    const { f, btn, flush } = await setup(false);
    f.componentInstance.loading.set(true);
    await flush();
    f.componentInstance.disabled.set(true);
    await flush();
    f.componentInstance.loading.set(false);
    await flush();
    expect(btn.disabled).toBe(true);
  });

  it('works on an anchor: classes applied, no disabled attribute added', async () => {
    const { f, a, flush } = await setup(false);
    expect(a.classList.contains('tng-button--solid')).toBe(true);
    f.componentInstance.loading.set(true);
    await flush();
    expect(a.hasAttribute('disabled')).toBe(false);
    expect(a.getAttribute('aria-disabled')).toBe('true');
  });
});

@Component({
  imports: [TngButton],
  template: `
    <button id="s" tng-button severity="success" variant="outline" rounded raised>Ok</button>
    <button id="i" tng-button iconOnly aria-label="Close">x</button>
    <button id="n" tng-button>Plain</button>
  `,
})
class OptInHost {}

describe('TngButton opt-in looks', () => {
  it('adds severity, rounded, raised and icon classes only when asked', () => {
    TestBed.configureTestingModule({ imports: [OptInHost] });
    const f = TestBed.createComponent(OptInHost);
    f.detectChanges();
    const s = f.nativeElement.querySelector('#s') as HTMLElement;
    expect(['tng-button--sev-success', 'tng-button--outline', 'tng-button--rounded', 'tng-button--raised'].every((c) => s.classList.contains(c))).toBe(true);
    expect((f.nativeElement.querySelector('#i') as HTMLElement).classList.contains('tng-button--icon')).toBe(true);
    const n = f.nativeElement.querySelector('#n') as HTMLElement;
    expect(n.className).toBe('tng-button tng-button--md tng-button--solid');
  });
});
