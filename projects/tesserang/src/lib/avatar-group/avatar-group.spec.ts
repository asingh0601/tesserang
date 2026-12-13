import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngAvatarGroup, TngAvatarGroupItem } from './avatar-group';

const PEOPLE: TngAvatarGroupItem[] = [
  { label: 'Asha Rao' },
  { label: 'Ben Cho', image: '/ben.png' },
  { label: 'Cleo Diaz' },
  { label: 'Dev Eng' },
  { label: 'Eli Fox' },
  { label: 'Fay Gu' },
];

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngAvatarGroup],
  template: `<tng-avatar-group [items]="items()" [max]="max()" [size]="size()" [ariaLabel]="aria()" />`,
})
class Host {
  items = signal<TngAvatarGroupItem[]>(PEOPLE);
  max = signal<number | string>(4);
  size = signal<'sm' | 'md' | 'lg'>('md');
  aria = signal('');
}

describe('TngAvatarGroup', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const root = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('tng-avatar-group') as HTMLElement;
  const avatars = (fx: { nativeElement: HTMLElement }) => Array.from(root(fx).querySelectorAll('tng-avatar'));
  const more = (fx: { nativeElement: HTMLElement }) => root(fx).querySelector('.tng-avatar-group__more') as HTMLElement | null;
  async function update(fx: Awaited<ReturnType<typeof render>>, fn: (h: Host) => void) {
    fn(fx.componentInstance);
    fx.detectChanges();
    await fx.whenStable();
  }

  it('shows max avatars and a +n counter for the rest', async () => {
    const fx = await render();
    expect(avatars(fx).length).toBe(4);
    expect(more(fx)!.textContent!.trim()).toBe('+2');
    expect(more(fx)!.getAttribute('aria-label')).toBe('2 more');
  });

  it('renders initials, the title tooltip and the image of each avatar', async () => {
    const fx = await render();
    expect(avatars(fx)[0].textContent!.trim()).toBe('AR');
    expect(avatars(fx)[0].getAttribute('title')).toBe('Asha Rao');
    expect(avatars(fx)[1].querySelector('img')!.getAttribute('src')).toBe('/ben.png');
  });

  it('has role group and uses the joined labels as the default name, ariaLabel overrides it', async () => {
    const fx = await render();
    expect(root(fx).getAttribute('role')).toBe('group');
    expect(root(fx).getAttribute('aria-label')).toBe(PEOPLE.map((p) => p.label).join(', '));
    await update(fx, (h) => h.aria.set('Team'));
    expect(root(fx).getAttribute('aria-label')).toBe('Team');
  });

  it('no counter when everything fits, including exactly max items', async () => {
    const fx = await render();
    await update(fx, (h) => h.items.set(PEOPLE.slice(0, 4)));
    expect(avatars(fx).length).toBe(4);
    expect(more(fx)).toBeNull();
    await update(fx, (h) => h.items.set(PEOPLE.slice(0, 5)));
    expect(more(fx)!.textContent!.trim()).toBe('+1');
  });

  it('max 0 shows every avatar with no counter', async () => {
    const fx = await render();
    await update(fx, (h) => h.max.set(0));
    expect(avatars(fx).length).toBe(6);
    expect(more(fx)).toBeNull();
  });

  it('a negative or non-numeric max falls back to showing all', async () => {
    const fx = await render();
    await update(fx, (h) => h.max.set(-3));
    expect(avatars(fx).length).toBe(6);
    await update(fx, (h) => h.max.set('abc'));
    expect(avatars(fx).length).toBe(6);
    expect(more(fx)).toBeNull();
  });

  it('a numeric string max works (attribute form)', async () => {
    const fx = await render();
    await update(fx, (h) => h.max.set('2'));
    expect(avatars(fx).length).toBe(2);
    expect(more(fx)!.textContent!.trim()).toBe('+4');
  });

  it('an empty list renders nothing and an empty accessible name', async () => {
    const fx = await render();
    await update(fx, (h) => h.items.set([]));
    expect(avatars(fx).length).toBe(0);
    expect(more(fx)).toBeNull();
    expect(root(fx).getAttribute('aria-label')).toBe('');
  });

  it('size reaches the avatars and the counter', async () => {
    const fx = await render();
    await update(fx, (h) => h.size.set('lg'));
    expect(avatars(fx).every((a) => a.className.includes('tng-avatar--lg'))).toBe(true);
    expect(more(fx)!.className).toContain('tng-avatar--lg');
  });

  it('duplicate labels are still all rendered', async () => {
    const fx = await render();
    await update(fx, (h) => h.items.set([{ label: 'Same' }, { label: 'Same' }, { label: 'Same' }]));
    expect(avatars(fx).length).toBe(3);
  });

  it('a huge list renders only max avatars', async () => {
    const fx = await render();
    await update(fx, (h) => h.items.set(Array.from({ length: 3000 }, (_, i) => ({ label: `P${i}` }))));
    expect(avatars(fx).length).toBe(4);
    expect(more(fx)!.textContent!.trim()).toBe('+2996');
  });

  it('a null image on an item shows initials', async () => {
    const fx = await render();
    await update(fx, (h) => h.items.set([{ label: 'Zed Yu', image: null }]));
    expect(avatars(fx)[0].querySelector('img')).toBeNull();
    expect(avatars(fx)[0].textContent!.trim()).toBe('ZY');
  });
});
