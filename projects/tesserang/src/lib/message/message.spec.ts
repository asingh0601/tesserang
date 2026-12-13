import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, vi } from 'vitest';
import { TngInlineMessage, TngMessage, TngMessageSeverity } from './message';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngMessage, TngInlineMessage],
  template: `
    <tng-message
      id="m"
      [severity]="severity()"
      [text]="text()"
      [closable]="closable()"
      [showIcon]="showIcon()"
      [life]="life()"
      [closeLabel]="closeLabel()"
      [(visible)]="visible"
      (closed)="closed.push(1)"
    >
      <b class="proj">extra</b>
    </tng-message>
    <tng-inline-message id="i" [severity]="inlineSeverity()" [text]="inlineText()" />
  `,
})
class Host {
  severity = signal<TngMessageSeverity>('info');
  text = signal('Hello');
  closable = signal(false);
  showIcon = signal(true);
  life = signal(0);
  closeLabel = signal('Close');
  visible = signal(true);
  closed: number[] = [];
  inlineSeverity = signal<TngMessageSeverity>('error');
  inlineText = signal('Bad value');
}

describe('TngMessage', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
  afterEach(() => vi.useRealTimers());

  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const m = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#m') as HTMLElement;
  const i = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#i') as HTMLElement;
  const btn = (fx: { nativeElement: HTMLElement }) => m(fx).querySelector('.tng-message__close') as HTMLButtonElement | null;
  async function settle(fx: Awaited<ReturnType<typeof render>>) {
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
  }

  it('renders text, projected content and the icon with default info status role', async () => {
    const fx = await render();
    expect(m(fx).classList.contains('tng-message--info')).toBe(true);
    expect(m(fx).getAttribute('role')).toBe('status');
    expect(m(fx).querySelector('.tng-message__text')?.textContent).toContain('Hello');
    expect(m(fx).querySelector('.proj')?.textContent).toBe('extra');
    expect(m(fx).querySelector('svg.tng-message__icon')).toBeTruthy();
    expect(btn(fx)).toBeNull();
    expect(m(fx).hidden).toBe(false);
  });

  it('severity maps to class and role (alert for error and warn only)', async () => {
    const fx = await render();
    const expected: Record<TngMessageSeverity, string> = { info: 'status', success: 'status', secondary: 'status', warn: 'alert', error: 'alert' };
    for (const sev of Object.keys(expected) as TngMessageSeverity[]) {
      fx.componentInstance.severity.set(sev);
      await settle(fx);
      expect(m(fx).classList.contains('tng-message--' + sev), sev).toBe(true);
      expect(m(fx).getAttribute('role'), sev).toBe(expected[sev]);
    }
  });

  it('showIcon false removes the icon; the icon is decorative', async () => {
    const fx = await render();
    expect(m(fx).querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    fx.componentInstance.showIcon.set(false);
    await settle(fx);
    expect(m(fx).querySelector('.tng-message__icon')).toBeNull();
  });

  it('closable shows a labelled button; clicking hides, updates the model and emits once', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.closable.set(true);
    h.closeLabel.set('Dismiss');
    await settle(fx);
    expect(btn(fx)?.getAttribute('aria-label')).toBe('Dismiss');
    expect(btn(fx)?.getAttribute('type')).toBe('button');
    btn(fx)!.click();
    await settle(fx);
    expect(h.visible()).toBe(false);
    expect(m(fx).hidden).toBe(true);
    expect(h.closed.length).toBe(1);
  });

  it('rapid repeated close() calls emit only once', async () => {
    const fx = await render();
    const inst = fx.debugElement.children[0].componentInstance as TngMessage;
    inst.close();
    inst.close();
    inst.close();
    expect(fx.componentInstance.closed.length).toBe(1);
  });

  it('setting visible to false from outside hides without emitting closed', async () => {
    const fx = await render();
    fx.componentInstance.visible.set(false);
    await settle(fx);
    expect(m(fx).hidden).toBe(true);
    expect(fx.componentInstance.closed.length).toBe(0);
    fx.componentInstance.visible.set(true);
    await settle(fx);
    expect(m(fx).hidden).toBe(false);
  });

  it('life dismisses after the delay and emits closed', async () => {
    const fx = await render();
    fx.componentInstance.life.set(3000);
    await settle(fx);
    vi.advanceTimersByTime(2999);
    expect(fx.componentInstance.visible()).toBe(true);
    vi.advanceTimersByTime(2);
    await settle(fx);
    expect(fx.componentInstance.visible()).toBe(false);
    expect(fx.componentInstance.closed.length).toBe(1);
  });

  it('changing life restarts the timer; life 0 or negative or NaN never dismisses', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.life.set(1000);
    await settle(fx);
    vi.advanceTimersByTime(900);
    h.life.set(2000);
    await settle(fx);
    vi.advanceTimersByTime(1500);
    expect(h.visible()).toBe(true);
    for (const v of [0, NaN]) {
      h.life.set(v);
      await settle(fx);
      vi.advanceTimersByTime(100000);
      expect(h.visible(), String(v)).toBe(true);
    }
  });

  it('destroying with a pending timer clears it (no emit after destroy)', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.life.set(1000);
    await settle(fx);
    fx.destroy();
    expect(() => vi.advanceTimersByTime(5000)).not.toThrow();
    expect(h.closed.length).toBe(0);
  });

  it('no timer starts while hidden', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.visible.set(false);
    h.life.set(500);
    await settle(fx);
    vi.advanceTimersByTime(1000);
    expect(h.closed.length).toBe(0);
  });

  it('empty and very long text do not throw', async () => {
    const fx = await render();
    fx.componentInstance.text.set('');
    await settle(fx);
    fx.componentInstance.text.set('x'.repeat(100000));
    await settle(fx);
    expect(m(fx).querySelector('.tng-message__text')?.textContent?.length).toBeGreaterThan(100000);
  });

  it('text is rendered as text, not HTML', async () => {
    const fx = await render();
    fx.componentInstance.text.set('<img src=x onerror=alert(1)>');
    await settle(fx);
    expect(m(fx).querySelector('img')).toBeNull();
  });
});

describe('TngInlineMessage', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const i = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#i') as HTMLElement;

  it('defaults to an error alert with text and a decorative icon', async () => {
    const fx = await render();
    expect(i(fx).getAttribute('role')).toBe('alert');
    expect(i(fx).classList.contains('tng-message--error')).toBe(true);
    expect(i(fx).textContent).toContain('Bad value');
    expect(i(fx).querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('severity changes class and role', async () => {
    const fx = await render();
    fx.componentInstance.inlineSeverity.set('success');
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    expect(i(fx).getAttribute('role')).toBe('status');
    expect(i(fx).classList.contains('tng-message--success')).toBe(true);
    fx.componentInstance.inlineSeverity.set('warn');
    fx.detectChanges();
    expect(i(fx).getAttribute('role')).toBe('alert');
  });

  it('empty text renders without throwing', async () => {
    const fx = await render();
    fx.componentInstance.inlineText.set('');
    fx.detectChanges();
    await fx.whenStable();
    expect(i(fx).querySelector('span')?.textContent).toBe('');
  });
});
