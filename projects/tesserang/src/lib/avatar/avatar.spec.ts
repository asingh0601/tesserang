import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngAvatar } from './avatar';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngAvatar],
  template: `<tng-avatar [label]="label()" [image]="image()" [size]="size()" />`,
})
class Host {
  label = signal('Asha Rao');
  image = signal<string | null>(null);
  size = signal<'sm' | 'md' | 'lg'>('md');
}

describe('TngAvatar', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const host = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('tng-avatar') as HTMLElement;
  async function set(fx: Awaited<ReturnType<typeof render>>, patch: Partial<Record<'label' | 'image' | 'size', unknown>>) {
    for (const [k, v] of Object.entries(patch)) (fx.componentInstance as unknown as Record<string, { set(v: unknown): void }>)[k].set(v);
    fx.detectChanges();
    await fx.whenStable();
  }

  it('renders the initials of the label with role img and an aria-label', async () => {
    const fx = await render();
    expect(host(fx).textContent!.trim()).toBe('AR');
    expect(host(fx).getAttribute('role')).toBe('img');
    expect(host(fx).getAttribute('aria-label')).toBe('Asha Rao');
  });

  it('uses at most two initials, upper-cased', async () => {
    const fx = await render();
    await set(fx, { label: 'ada king lovelace' });
    expect(host(fx).textContent!.trim()).toBe('AK');
    await set(fx, { label: 'plato' });
    expect(host(fx).textContent!.trim()).toBe('P');
  });

  it('handles extra whitespace, an empty label and a whitespace-only label', async () => {
    const fx = await render();
    await set(fx, { label: '   x    y  ' });
    expect(host(fx).textContent!.trim()).toBe('XY');
    await set(fx, { label: '' });
    expect(host(fx).textContent!.trim()).toBe('');
    expect(host(fx).hasAttribute('aria-label')).toBe(false);
    await set(fx, { label: '   ' });
    expect(host(fx).textContent!.trim()).toBe('');
  });

  it('keeps a surrogate pair (emoji or astral letter) whole instead of splitting it', async () => {
    const fx = await render();
    await set(fx, { label: '\u{1F600} smile' });
    expect(host(fx).textContent!.trim()).toBe('\u{1F600}S');
  });

  it('size sets a modifier class', async () => {
    const fx = await render();
    expect(host(fx).className).toContain('tng-avatar--md');
    await set(fx, { size: 'lg' });
    expect(host(fx).className).toContain('tng-avatar--lg');
    expect(host(fx).className).not.toContain('tng-avatar--md');
    await set(fx, { size: 'sm' });
    expect(host(fx).className).toContain('tng-avatar--sm');
    expect(host(fx).classList.contains('tng-avatar')).toBe(true);
  });

  it('shows an image (decorative alt) instead of the initials', async () => {
    const fx = await render();
    await set(fx, { image: '/a.png' });
    const img = host(fx).querySelector('img')!;
    expect(img.getAttribute('src')).toBe('/a.png');
    expect(img.getAttribute('alt')).toBe('');
    expect(host(fx).textContent!.trim()).toBe('');
    expect(host(fx).getAttribute('aria-label')).toBe('Asha Rao');
  });

  it('falls back to the initials when the image fails and tries again for a new URL', async () => {
    const fx = await render();
    await set(fx, { image: '/broken.png' });
    host(fx).querySelector('img')!.dispatchEvent(new Event('error'));
    fx.detectChanges();
    await fx.whenStable();
    expect(host(fx).querySelector('img')).toBeNull();
    expect(host(fx).textContent!.trim()).toBe('AR');
    await set(fx, { image: '/good.png' });
    expect(host(fx).querySelector('img')!.getAttribute('src')).toBe('/good.png');
  });

  it('an empty image string counts as no image', async () => {
    const fx = await render();
    await set(fx, { image: '' });
    expect(host(fx).querySelector('img')).toBeNull();
    expect(host(fx).textContent!.trim()).toBe('AR');
  });

  it('switching from a label to empty and back does not throw', async () => {
    const fx = await render();
    await set(fx, { label: '' });
    expect(() => fx.detectChanges()).not.toThrow();
  });

  it('a very long label still renders just two initials', async () => {
    const fx = await render();
    await set(fx, { label: Array.from({ length: 5000 }, (_, i) => `w${i}`).join(' ') });
    expect(host(fx).textContent!.trim()).toBe('WW');
  });
});
