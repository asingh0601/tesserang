import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngQrCode } from './qr-code';

@Component({
  imports: [TngQrCode],
  template: `<tng-qr-code #qr [value]="value()" [errorCorrection]="level()" [logo]="logo()" [size]="160" (failed)="failures = failures + 1" />`,
})
class Host {
  value = signal('https://example.com/invoice/10442');
  level = signal<'L' | 'M' | 'Q' | 'H'>('M');
  logo = signal<string | null>(null);
  failures = 0;
}

async function setup() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  return f;
}

describe('qr code component', () => {
  it('renders one path with a quiet zone and an accessible name', async () => {
    const f = await setup();
    const host = f.nativeElement.querySelector('tng-qr-code') as HTMLElement;
    expect(host.getAttribute('role')).toBe('img');
    expect(host.getAttribute('aria-label')).toBe('QR code');
    expect(host.querySelectorAll('svg path').length).toBe(1);
    const vb = (host.querySelector('svg') as SVGElement).getAttribute('viewBox') as string;
    const total = Number(vb.split(' ')[2]);
    expect((total - 8 - 17) % 4).toBe(0);
    expect(host.querySelector('rect')?.getAttribute('fill')).toBe('#ffffff');
  });

  it('exports an SVG string and data URL', async () => {
    const f = await setup();
    const qr = f.debugElement.children[0].componentInstance as TngQrCode;
    const svg = qr.toSvg();
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('<path d="M');
    expect((await qr.toDataUrl('svg')).startsWith('data:image/svg+xml')).toBe(true);
    // PNG export needs a real canvas (jsdom has none); it is checked in the browser.
  });

  it('upgrades to level H with a logo', async () => {
    const f = await setup();
    const qr = f.debugElement.children[0].componentInstance as TngQrCode;
    expect(qr.matrix()?.errorCorrection).toBe('M');
    f.componentInstance.logo.set('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22/%3E');
    f.detectChanges();
    expect(qr.matrix()?.errorCorrection).toBe('H');
    expect(f.nativeElement.querySelector('image')).not.toBeNull();
  });

  it('reports an error when the value is too long, and renders nothing when empty', async () => {
    const f = await setup();
    f.componentInstance.value.set('x'.repeat(3000));
    f.detectChanges();
    await f.whenStable();
    expect(f.nativeElement.querySelector('[role=alert]')?.textContent).toContain('too long');
    expect(f.componentInstance.failures).toBe(1);
    f.componentInstance.value.set('');
    f.detectChanges();
    expect(f.nativeElement.querySelector('svg')).toBeNull();
    expect(f.nativeElement.querySelector('[role=alert]')).toBeNull();
  });
});
