import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngConfirm, TngConfirmDialog, TngConfirmOutcome } from './confirmdialog';

describe('TngConfirm service', () => {
  it('confirm stores the request and accept calls accept only', () => {
    const s = TestBed.inject(TngConfirm);
    const log: string[] = [];
    s.confirm({ message: 'Sure?', accept: () => log.push('accept'), reject: (o) => log.push('reject:' + o) });
    expect(s.request()?.message).toBe('Sure?');
    s.resolve('accept');
    expect(log).toEqual(['accept']);
    expect(s.request()).toBeNull();
  });

  it('reject and cancel call reject with the outcome', () => {
    const s = TestBed.inject(TngConfirm);
    const log: TngConfirmOutcome[] = [];
    s.confirm({ message: 'a', reject: (o) => log.push(o) });
    s.resolve('reject');
    s.confirm({ message: 'b', reject: (o) => log.push(o) });
    s.close();
    expect(log).toEqual(['reject', 'cancel']);
  });

  it('resolve with nothing pending is a no-op and a second resolve does not call twice', () => {
    const s = TestBed.inject(TngConfirm);
    expect(() => s.resolve('accept')).not.toThrow();
    let n = 0;
    s.confirm({ message: 'x', accept: () => n++ });
    s.resolve('accept');
    s.resolve('accept');
    expect(n).toBe(1);
  });

  it('a replaced request is answered as cancelled and never left hanging', () => {
    const s = TestBed.inject(TngConfirm);
    const log: string[] = [];
    s.confirm({ message: 'first', reject: (o) => log.push('first:' + o) });
    s.confirm({ message: 'second', reject: (o) => log.push('second:' + o) });
    expect(log).toEqual(['first:cancel']);
    expect(s.request()?.message).toBe('second');
    s.close();
  });

  it('works without accept and reject callbacks', () => {
    const s = TestBed.inject(TngConfirm);
    s.confirm({ message: 'x' });
    expect(() => s.resolve('accept')).not.toThrow();
    s.confirm({ message: 'y' });
    expect(() => s.resolve('reject')).not.toThrow();
  });

  it('ask resolves true on accept and false on reject or cancel', async () => {
    const s = TestBed.inject(TngConfirm);
    const a = s.ask({ message: 'a' });
    s.resolve('accept');
    expect(await a).toBe(true);
    const b = s.ask({ message: 'b' });
    s.resolve('reject');
    expect(await b).toBe(false);
    const c = s.ask({ message: 'c' });
    s.close();
    expect(await c).toBe(false);
  });

  it('asking twice resolves the first as false', async () => {
    const s = TestBed.inject(TngConfirm);
    const first = s.ask({ message: '1' });
    const second = s.ask({ message: '2' });
    expect(await first).toBe(false);
    s.resolve('accept');
    expect(await second).toBe(true);
  });

  it('an exception in accept propagates to the caller of resolve but the request is already cleared', () => {
    const s = TestBed.inject(TngConfirm);
    s.confirm({
      message: 'x',
      accept: () => {
        throw new Error('boom');
      },
    });
    expect(() => s.resolve('accept')).toThrow('boom');
    expect(s.request()).toBeNull();
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngConfirmDialog],
  template: `<tng-confirm-dialog defaultHeader="Heads up" acceptLabel="Okay" rejectLabel="Nope" closeLabel="Shut" />`,
})
class Host {}

describe('TngConfirmDialog', () => {
  let rects: { mockRestore(): void; mockReturnValue(v: any): unknown };
  beforeEach(() => {
    rects = vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
  });
  afterEach(() => {
    rects.mockRestore();
    document.body.querySelectorAll('.tng-dialog__mask').forEach((e) => e.remove());
    document.body.removeAttribute('style');
  });

  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    const service = TestBed.inject(TngConfirm);
    const flush = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    const q = <T extends HTMLElement = HTMLElement>(s: string) => document.body.querySelector(s) as T | null;
    const buttons = () => Array.from(document.body.querySelectorAll<HTMLElement>('.tng-dialog__footer button'));
    const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    return { fx, service, flush, q, buttons, esc };
  }

  it('shows nothing until a request is made', async () => {
    const { q } = await render();
    expect(q('.tng-dialog')).toBeNull();
  });

  it('shows the message, default header and default labels', async () => {
    const { service, flush, q, buttons } = await render();
    service.confirm({ message: 'Delete the file?' });
    await flush();
    expect(q('.tng-confirm__message')!.textContent).toBe('Delete the file?');
    expect(q('.tng-dialog__title')!.textContent).toContain('Heads up');
    expect(buttons().map((b) => b.textContent!.trim())).toEqual(['Nope', 'Okay']);
    expect(q('.tng-dialog')!.getAttribute('role')).toBe('dialog');
    expect(q('.tng-dialog__close')!.getAttribute('aria-label')).toBe('Shut');
  });

  it('request options override header, labels and width and can hide the reject button', async () => {
    const { service, flush, q, buttons } = await render();
    service.confirm({ message: 'm', header: 'Custom', acceptLabel: 'Remove', rejectLabel: 'Keep', width: '40rem' });
    await flush();
    expect(q('.tng-dialog__title')!.textContent).toContain('Custom');
    expect(buttons().map((b) => b.textContent!.trim())).toEqual(['Keep', 'Remove']);
    expect(q('.tng-dialog')!.style.width).toBe('40rem');
    service.confirm({ message: 'm2', hideReject: true });
    await flush();
    expect(buttons().map((b) => b.textContent!.trim())).toEqual(['Okay']);
  });

  it('the default width is 26rem', async () => {
    const { service, flush, q } = await render();
    service.confirm({ message: 'm' });
    await flush();
    expect(q('.tng-dialog')!.style.width).toBe('26rem');
  });

  it('the accept button gets the focus', async () => {
    const { service, flush, buttons } = await render();
    service.confirm({ message: 'm' });
    await flush();
    expect(document.activeElement).toBe(buttons()[1]);
  });

  it('clicking accept calls accept and closes', async () => {
    const { service, flush, buttons, q } = await render();
    let accepted = 0;
    service.confirm({ message: 'm', accept: () => accepted++ });
    await flush();
    buttons()[1].click();
    await flush();
    expect(accepted).toBe(1);
    expect(q('.tng-dialog')).toBeNull();
    expect(service.request()).toBeNull();
  });

  it('clicking reject reports "reject"', async () => {
    const { service, flush, buttons } = await render();
    const out: string[] = [];
    service.confirm({ message: 'm', reject: (o) => out.push(o) });
    await flush();
    buttons()[0].click();
    await flush();
    expect(out).toEqual(['reject']);
  });

  it('Escape, the close button and the backdrop report "cancel"', async () => {
    const { service, flush, q, esc } = await render();
    const out: string[] = [];
    service.confirm({ message: 'm', reject: (o) => out.push(o) });
    await flush();
    esc();
    await flush();
    service.confirm({ message: 'm', reject: (o) => out.push(o) });
    await flush();
    q('.tng-dialog__close')!.click();
    await flush();
    service.confirm({ message: 'm', reject: (o) => out.push(o) });
    await flush();
    q('.tng-dialog__mask')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await flush();
    expect(out).toEqual(['cancel', 'cancel', 'cancel']);
  });

  it('dismissable false: no close button and Escape and the backdrop do nothing', async () => {
    const { service, flush, q, esc } = await render();
    const out: string[] = [];
    service.confirm({ message: 'm', dismissable: false, reject: (o) => out.push(o) });
    await flush();
    expect(q('.tng-dialog__close')).toBeNull();
    esc();
    q('.tng-dialog__mask')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await flush();
    expect(out).toEqual([]);
    expect(q('.tng-dialog')).not.toBeNull();
    service.close();
    await flush();
  });

  it('a second request replaces the first, which is cancelled', async () => {
    const { service, flush, q } = await render();
    const out: string[] = [];
    service.confirm({ message: 'one', reject: (o) => out.push('one:' + o) });
    await flush();
    service.confirm({ message: 'two', reject: (o) => out.push('two:' + o) });
    await flush();
    expect(out).toEqual(['one:cancel']);
    expect(q('.tng-confirm__message')!.textContent).toBe('two');
    expect(document.querySelectorAll('.tng-dialog').length).toBe(1);
  });

  it('a very long unbroken message still renders as text', async () => {
    const { service, flush, q } = await render();
    const long = 'x'.repeat(5000);
    service.confirm({ message: long });
    await flush();
    expect(q('.tng-confirm__message')!.textContent!.length).toBe(5000);
  });

  it('the message is text, not HTML', async () => {
    const { service, flush, q } = await render();
    service.confirm({ message: '<img src=x onerror=alert(1)>' });
    await flush();
    expect(q('.tng-confirm__message img')).toBeNull();
    expect(q('.tng-confirm__message')!.textContent).toBe('<img src=x onerror=alert(1)>');
  });

  it('an empty message renders an empty paragraph without throwing', async () => {
    const { service, flush, q } = await render();
    service.confirm({ message: '' });
    await flush();
    expect(q('.tng-confirm__message')!.textContent).toBe('');
  });

  it('accept variant danger is passed to the accept button', async () => {
    const { service, flush, buttons } = await render();
    service.confirm({ message: 'm', acceptVariant: 'danger' });
    await flush();
    expect(buttons()[1].className).toContain('danger');
  });

  it('destroying the host while a request is open removes the dialog and unlocks scroll', async () => {
    const { fx, service, flush } = await render();
    service.confirm({ message: 'm' });
    await flush();
    fx.destroy();
    expect(document.querySelectorAll('.tng-dialog__mask').length).toBe(0);
    expect(document.body.style.overflow).toBe('');
    service.close();
  });

  it('shows the icon, applies the reject variant and reports the key', async () => {
    const { service, flush, q, buttons } = await render();
    service.confirm({ message: 'Go?', icon: 'search', rejectVariant: 'danger', key: 'k1' });
    await flush();
    expect(q('.tng-confirm__icon')).not.toBeNull();
    expect(buttons()[0].className).toContain('tng-button--danger');
    buttons()[1].click();
    expect(service.answered()).toEqual({ key: 'k1', outcome: 'accept' });
  });

  it('no icon by default and the reject button stays outline', async () => {
    const { service, flush, q, buttons } = await render();
    service.confirm({ message: 'Go?' });
    await flush();
    expect(q('.tng-confirm__icon')).toBeNull();
    expect(buttons()[0].className).toContain('tng-button--outline');
  });
});
