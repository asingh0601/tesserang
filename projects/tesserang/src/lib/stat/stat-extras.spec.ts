import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TngStat } from './stat';

@Component({
  imports: [TngStat],
  template: `
    <tng-stat id="t" label="Unpaid" [value]="12" [icon]="icon()" [size]="size()" [interactive]="interactive()" [pressed]="pressed()" [href]="href()" [routerLink]="link()" (activated)="count = count + 1" />
  `,
})
class Host {
  icon = signal('');
  size = signal<'sm' | 'md'>('md');
  interactive = signal(false);
  pressed = signal<boolean | null>(null);
  href = signal<string | null>(null);
  link = signal<string | null>(null);
  count = 0;
}

function setup() {
  TestBed.configureTestingModule({ imports: [Host], providers: [provideRouter([])] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  return f;
}
const q = (f: { nativeElement: HTMLElement }, sel: string) => f.nativeElement.querySelector(sel) as HTMLElement | null;

describe('stat extras', () => {
  it('plain tile keeps the bare label and has no role or link', () => {
    const f = setup();
    expect(q(f, '.tng-stat__label')?.textContent).toBe('Unpaid');
    expect(q(f, '#t')?.getAttribute('role')).toBeNull();
    expect(q(f, '.tng-stat__hit')).toBeNull();
    expect(q(f, '.tng-stat__icon')).toBeNull();
  });

  it('icon draws before the label', () => {
    const f = setup();
    f.componentInstance.icon.set('clock');
    f.detectChanges();
    expect(q(f, '.tng-stat__icon')).toBeTruthy();
    expect(q(f, '.tng-stat__label-text')?.textContent).toBe('Unpaid');
  });

  it('size sm adds its class', () => {
    const f = setup();
    f.componentInstance.size.set('sm');
    f.detectChanges();
    expect(q(f, '#t')!.classList.contains('tng-stat--sm')).toBe(true);
  });

  it('interactive is a button that emits on click, Enter and Space and shows aria-pressed', () => {
    const f = setup();
    f.componentInstance.interactive.set(true);
    f.componentInstance.pressed.set(true);
    f.detectChanges();
    const el = q(f, '#t')!;
    expect(el.getAttribute('role')).toBe('button');
    expect(el.getAttribute('tabindex')).toBe('0');
    expect(el.getAttribute('aria-pressed')).toBe('true');
    el.click();
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    el.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(f.componentInstance.count).toBe(3);
  });

  it('an href makes the tile a link, drops button semantics and ignores unsafe schemes', () => {
    const f = setup();
    f.componentInstance.interactive.set(true);
    f.componentInstance.href.set('javascript:alert(1)');
    f.detectChanges();
    expect(q(f, '.tng-stat__hit')).toBeNull();
    expect(q(f, '#t')!.getAttribute('role')).toBe('button');
    f.componentInstance.href.set('/account');
    f.detectChanges();
    const a = q(f, 'a.tng-stat__hit') as HTMLAnchorElement;
    expect(a.getAttribute('href')).toBe('/account');
    expect(a.getAttribute('aria-label')).toBe('Unpaid: 12');
    expect(q(f, '#t')!.getAttribute('role')).toBeNull();
    expect(q(f, '.tng-stat__arrow')).toBeTruthy();
    q(f, '#t')!.click();
    expect(f.componentInstance.count).toBe(0);
  });

  it('a routerLink renders a router anchor', () => {
    const f = setup();
    f.componentInstance.link.set('/cases');
    f.detectChanges();
    const a = q(f, 'a.tng-stat__hit') as HTMLAnchorElement;
    expect(a.getAttribute('href')).toBe('/cases');
  });
});
