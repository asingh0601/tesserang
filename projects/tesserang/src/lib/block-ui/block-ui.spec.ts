import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngBlockUi } from './block-ui';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngBlockUi],
  template: `
    <tng-block-ui [blocked]="blocked()" [message]="message()" [label]="label()" [spinner]="spinner()" [fullScreen]="full()">
      <button id="inner" (click)="clicks = clicks + 1">go</button>
    </tng-block-ui>
  `,
})
class Host {
  blocked = signal(false);
  message = signal('');
  label = signal('Loading');
  spinner = signal(true);
  full = signal(false);
  clicks = 0;
}

describe('TngBlockUi', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const root = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('tng-block-ui') as HTMLElement;
  const cover = (fx: { nativeElement: HTMLElement }) => root(fx).querySelector('.tng-block-ui__cover') as HTMLElement | null;
  const content = (fx: { nativeElement: HTMLElement }) => root(fx).querySelector('.tng-block-ui__content') as HTMLElement;
  async function update(fx: Awaited<ReturnType<typeof render>>, fn: (h: Host) => void) {
    fn(fx.componentInstance);
    fx.detectChanges();
    await fx.whenStable();
  }

  it('renders the projected content, no cover and no busy state when not blocked', async () => {
    const fx = await render();
    expect(root(fx).querySelector('#inner')).not.toBeNull();
    expect(cover(fx)).toBeNull();
    expect(root(fx).hasAttribute('aria-busy')).toBe(false);
    expect(content(fx).hasAttribute('inert')).toBe(false);
    expect(root(fx).classList.contains('tng-block-ui--blocked')).toBe(false);
  });

  it('blocking shows a status cover, makes the content inert and sets aria-busy', async () => {
    const fx = await render();
    await update(fx, (h) => h.blocked.set(true));
    expect(cover(fx)!.getAttribute('role')).toBe('status');
    expect(content(fx).hasAttribute('inert')).toBe(true);
    expect(root(fx).getAttribute('aria-busy')).toBe('true');
    expect(root(fx).classList.contains('tng-block-ui--blocked')).toBe(true);
    expect(cover(fx)!.querySelector('.tng-block-ui__spinner')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('unblocking removes the cover and the inert state again', async () => {
    const fx = await render();
    await update(fx, (h) => h.blocked.set(true));
    await update(fx, (h) => h.blocked.set(false));
    expect(cover(fx)).toBeNull();
    expect(content(fx).hasAttribute('inert')).toBe(false);
    expect(root(fx).hasAttribute('aria-busy')).toBe(false);
  });

  it('shows the message when given, otherwise a screen-reader label', async () => {
    const fx = await render();
    await update(fx, (h) => h.blocked.set(true));
    expect(cover(fx)!.querySelector('.tng-block-ui__sr')!.textContent).toBe('Loading');
    expect(cover(fx)!.querySelector('.tng-block-ui__message')).toBeNull();
    await update(fx, (h) => h.message.set('Saving...'));
    expect(cover(fx)!.querySelector('.tng-block-ui__message')!.textContent).toBe('Saving...');
    expect(cover(fx)!.querySelector('.tng-block-ui__sr')).toBeNull();
  });

  it('the label input is translatable', async () => {
    const fx = await render();
    await update(fx, (h) => {
      h.blocked.set(true);
      h.label.set('Cargando');
    });
    expect(cover(fx)!.textContent).toContain('Cargando');
  });

  it('spinner can be switched off', async () => {
    const fx = await render();
    await update(fx, (h) => {
      h.blocked.set(true);
      h.spinner.set(false);
    });
    expect(cover(fx)!.querySelector('.tng-block-ui__spinner')).toBeNull();
  });

  it('fullScreen uses the fixed cover class and does not make the content inert', async () => {
    const fx = await render();
    await update(fx, (h) => {
      h.blocked.set(true);
      h.full.set(true);
    });
    expect(cover(fx)!.classList.contains('tng-block-ui__cover--full')).toBe(true);
    expect(content(fx).hasAttribute('inert')).toBe(false);
  });

  it('toggling blocked rapidly ends in the final state with a single cover', async () => {
    const fx = await render();
    for (let i = 0; i < 25; i++) {
      fx.componentInstance.blocked.set(i % 2 === 0);
      fx.detectChanges();
    }
    await fx.whenStable();
    expect(root(fx).querySelectorAll('.tng-block-ui__cover').length).toBe(1);
    fx.componentInstance.blocked.set(false);
    fx.detectChanges();
    expect(root(fx).querySelectorAll('.tng-block-ui__cover').length).toBe(0);
  });

  it('content events still work while not blocked', async () => {
    const fx = await render();
    (root(fx).querySelector('#inner') as HTMLButtonElement).click();
    expect(fx.componentInstance.clicks).toBe(1);
  });

  it('destroying while blocked does not throw', async () => {
    const fx = await render();
    await update(fx, (h) => h.blocked.set(true));
    expect(() => fx.destroy()).not.toThrow();
  });
});
