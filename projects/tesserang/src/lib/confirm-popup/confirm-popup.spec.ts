import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngConfirmPopup, TngConfirmPopupOptions } from './confirm-popup';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngConfirmPopup],
  template: `
    <button id="trigger" (click)="onClick($event)">Delete</button>
    <button id="other">Other</button>
    <tng-confirm-popup acceptLabel="Delete it" rejectLabel="Keep it" />
  `,
})
class Host {
  popup = viewChild.required(TngConfirmPopup);
  answers: boolean[] = [];
  options: TngConfirmPopupOptions = { message: 'Really delete?' };
  onClick(e: Event) {
    void this.popup()
      .ask(e, this.options)
      .then((a) => this.answers.push(a));
  }
}

describe('TngConfirmPopup', () => {
  afterEach(() => document.body.querySelectorAll('.tng-overlay-pane').forEach((e) => e.remove()));

  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    const flush = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    const q = (s: string) => document.body.querySelector(s) as HTMLElement | null;
    const trigger = () => document.getElementById('trigger') as HTMLButtonElement;
    const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    const buttons = () => Array.from(document.body.querySelectorAll<HTMLElement>('.tng-confirm-popup button'));
    return { fx, host: fx.componentInstance, flush, q, trigger, esc, buttons };
  }

  it('renders nothing until asked', async () => {
    const { q, host } = await render();
    expect(q('.tng-confirm-popup')).toBeNull();
    expect(host.popup().isOpen()).toBe(false);
  });

  it('opens an alertdialog labelled by its message with the default labels', async () => {
    const { q, trigger, flush, buttons, host } = await render();
    trigger().click();
    await flush();
    const p = q('.tng-confirm-popup')!;
    expect(p.getAttribute('role')).toBe('alertdialog');
    expect(p.getAttribute('aria-modal')).toBe('false');
    const msg = q('.tng-confirm-popup__message')!;
    expect(msg.textContent).toBe('Really delete?');
    expect(p.getAttribute('aria-labelledby')).toBe(msg.id);
    expect(buttons().map((b) => b.textContent!.trim())).toEqual(['Keep it', 'Delete it']);
    expect(host.popup().isOpen()).toBe(true);
    expect(p.closest('.tng-overlay-pane')!.parentElement).toBe(document.body);
  });

  it('focuses the accept button', async () => {
    const { trigger, flush } = await render();
    trigger().click();
    await flush();
    expect(document.activeElement?.classList.contains('tng-confirm-popup__accept')).toBe(true);
  });

  it('accept resolves true and closes', async () => {
    const { trigger, flush, q, buttons, host } = await render();
    trigger().click();
    await flush();
    buttons()[1].click();
    await flush();
    expect(host.answers).toEqual([true]);
    expect(q('.tng-confirm-popup')).toBeNull();
    expect(host.popup().isOpen()).toBe(false);
  });

  it('reject resolves false', async () => {
    const { trigger, flush, buttons, host } = await render();
    trigger().click();
    await flush();
    buttons()[0].click();
    await flush();
    expect(host.answers).toEqual([false]);
  });

  it('Escape answers false and returns focus to the trigger', async () => {
    const { trigger, flush, esc, host, q } = await render();
    trigger().focus();
    trigger().click();
    await flush();
    esc();
    await flush();
    expect(host.answers).toEqual([false]);
    expect(q('.tng-confirm-popup')).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('Escape with nothing open does nothing', async () => {
    const { esc, host, flush } = await render();
    esc();
    await flush();
    expect(host.answers).toEqual([]);
  });

  it('a press outside answers false, a press inside does not', async () => {
    const { trigger, flush, q, host } = await render();
    trigger().click();
    await flush();
    q('.tng-confirm-popup__message')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await flush();
    expect(host.answers).toEqual([]);
    document.getElementById('other')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await flush();
    expect(host.answers).toEqual([false]);
    expect(q('.tng-confirm-popup')).toBeNull();
  });

  it('a press on the trigger itself is not treated as outside', async () => {
    const { trigger, flush, host } = await render();
    trigger().click();
    await flush();
    trigger().dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await flush();
    expect(host.answers).toEqual([]);
  });

  it('options override labels, hide reject and set the accept variant', async () => {
    const { trigger, flush, buttons, host } = await render();
    host.options = { message: 'Sure?', acceptLabel: 'Go', rejectLabel: 'Stop', acceptVariant: 'danger' };
    trigger().click();
    await flush();
    expect(buttons().map((b) => b.textContent!.trim())).toEqual(['Stop', 'Go']);
    expect(buttons()[1].className).toContain('danger');
    host.popup().hide();
    await flush();
    host.options = { message: 'Alert', hideReject: true };
    trigger().click();
    await flush();
    expect(buttons().length).toBe(1);
  });

  it('hide() resolves false', async () => {
    const { trigger, flush, host } = await render();
    trigger().click();
    await flush();
    host.popup().hide();
    await flush();
    expect(host.answers).toEqual([false]);
    expect(host.popup().isOpen()).toBe(false);
  });

  it('hide() with nothing open is harmless', async () => {
    const { host, flush } = await render();
    expect(() => host.popup().hide()).not.toThrow();
    await flush();
    expect(host.answers).toEqual([]);
  });

  it('accepts an HTMLElement target instead of an event', async () => {
    const { host, flush, q } = await render();
    const answer = host.popup().ask(document.getElementById('other')!, { message: 'El?' });
    await flush();
    expect(q('.tng-confirm-popup__message')!.textContent).toBe('El?');
    host.popup().hide();
    expect(await answer).toBe(false);
  });

  it('asking again while open answers the first as false and shows only one popup', async () => {
    const { host, flush } = await render();
    const first = host.popup().ask(document.getElementById('trigger')!, { message: 'one' });
    await flush();
    const second = host.popup().ask(document.getElementById('other')!, { message: 'two' });
    await flush();
    expect(await first).toBe(false);
    expect(document.body.querySelectorAll('.tng-confirm-popup').length).toBe(1);
    expect(document.body.querySelector('.tng-confirm-popup__message')!.textContent).toBe('two');
    host.popup().hide();
    expect(await second).toBe(false);
  });

  it('rapid accept clicks resolve once', async () => {
    const { trigger, flush, buttons, host } = await render();
    trigger().click();
    await flush();
    const accept = buttons()[1];
    accept.click();
    accept.click();
    await flush();
    expect(host.answers).toEqual([true]);
  });

  it('the message is rendered as text, never HTML', async () => {
    const { trigger, flush, q, host } = await render();
    host.options = { message: '<b>bold</b>' };
    trigger().click();
    await flush();
    expect(q('.tng-confirm-popup__message b')).toBeNull();
    expect(q('.tng-confirm-popup__message')!.textContent).toBe('<b>bold</b>');
  });

  it('destroying while open resolves false and removes the panel', async () => {
    const { fx, trigger, flush, host } = await render();
    trigger().click();
    await flush();
    const answers = host.answers;
    fx.destroy();
    await Promise.resolve();
    await Promise.resolve();
    expect(answers).toEqual([false]);
    expect(document.body.querySelector('.tng-confirm-popup')).toBeNull();
  });

  it('resizing the window width closes the popup with false', async () => {
    const { trigger, flush, host, q } = await render();
    trigger().click();
    await flush();
    const prev = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { value: prev + 200, configurable: true });
    window.dispatchEvent(new Event('resize'));
    await flush();
    expect(host.answers).toEqual([false]);
    expect(q('.tng-confirm-popup')).toBeNull();
    Object.defineProperty(window, 'innerWidth', { value: prev, configurable: true });
  });
});
