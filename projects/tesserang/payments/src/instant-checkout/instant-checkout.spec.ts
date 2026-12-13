import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TngInstantCheckout, TngPayFailed, TngPayPaid } from './instant-checkout';
import { TngGatewayAdapter, TngPayError, TngPayMockBehavior, TngPayOrderRequest, TngPayState, tngPayMockAdapter } from './pay-core';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

@Component({
  imports: [TngInstantCheckout],
  template: `
    <tng-instant-checkout
      [gateways]="gateways()"
      [amount]="amount()"
      currency="INR"
      [createOrder]="create"
      [adapters]="adapters()"
      [orderTimeout]="orderTimeout()"
      (paid)="paid.push($event)"
      (failed)="failed.push($event)"
      (cancelled)="cancelled.push($event.gateway)"
      (stateChange)="states.push($event.state)"
    />
  `,
})
class Host {
  gateways = signal(['mock']);
  amount = signal(49950);
  behavior: TngPayMockBehavior = 'success';
  orderTimeout = signal(15000);
  requests: TngPayOrderRequest[] = [];
  createImpl: (r: TngPayOrderRequest) => Promise<unknown> = async (r) => ({ id: `ord_${r.gateway}` });
  adapters = signal<TngGatewayAdapter[]>([tngPayMockAdapter({ behavior: () => this.behavior, delayMs: 1 })]);
  paid: TngPayPaid[] = [];
  failed: TngPayFailed[] = [];
  cancelled: string[] = [];
  states: TngPayState[] = [];
  create = (r: TngPayOrderRequest) => {
    this.requests.push(r);
    return this.createImpl(r);
  };
}

async function setup(): Promise<{ f: ComponentFixture<Host>; host: Host; el: HTMLElement; cmp: TngInstantCheckout }> {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await sleep(5);
  f.detectChanges();
  const cmp = f.debugElement.children[0].componentInstance as TngInstantCheckout;
  return { f, host: f.componentInstance, el: f.nativeElement as HTMLElement, cmp };
}

const btn = (el: HTMLElement) => el.querySelector('button[data-gateway="mock"]') as HTMLButtonElement;
const status = (el: HTMLElement) => (el.querySelector('.tng-instant-checkout__status') as HTMLElement).textContent!.trim();

async function settle(f: ComponentFixture<Host>, ms = 40) {
  await sleep(ms);
  f.detectChanges();
}

describe('tng-instant-checkout', () => {
  it('shows a button per ready gateway with a role-less group name', async () => {
    const { el } = await setup();
    expect(btn(el).textContent).toContain('Pay with Mock');
    expect(el.querySelector('tng-instant-checkout')?.getAttribute('role') ?? el.querySelector('[role="group"]')).toBeTruthy();
  });

  it('runs the full flow to paid and emits once', async () => {
    const { f, host, el } = await setup();
    btn(el).click();
    f.detectChanges();
    expect(status(el)).toContain('Preparing');
    await settle(f, 60);
    expect(host.states).toEqual(['creating-order', 'awaiting-user', 'processing', 'paid']);
    expect(host.paid.length).toBe(1);
    expect(host.paid[0].gateway).toBe('mock');
    expect(host.paid[0].reference).toBe('mock_ord_mock');
    expect(status(el)).toContain('Payment submitted');
    expect(btn(el).getAttribute('aria-disabled')).toBe('true');
    // after paid, a click does nothing
    btn(el).click();
    await settle(f);
    expect(host.requests.length).toBe(1);
  });

  it('passes gateway, amount, currency and an idempotency key to createOrder', async () => {
    const { f, host, el } = await setup();
    btn(el).click();
    await settle(f);
    expect(host.requests[0]).toMatchObject({ gateway: 'mock', amount: 49950, currency: 'INR' });
    expect(host.requests[0].idempotencyKey).toMatch(/^tng_/);
  });

  it('ignores a second click while busy and creates the order once', async () => {
    const { f, host, el } = await setup();
    btn(el).click();
    btn(el).click();
    btn(el).click();
    f.detectChanges();
    expect(el.querySelector('tng-instant-checkout, .tng-instant-checkout')).toBeDefined();
    await settle(f, 80);
    expect(host.requests.length).toBe(1);
    expect(host.paid.length).toBe(1);
    expect(host.states.filter((s) => s === 'creating-order').length).toBe(1);
  });

  it('reports a decline as failed and offers a retry that keeps the idempotency key', async () => {
    const { f, host, el } = await setup();
    host.behavior = 'decline';
    btn(el).click();
    await settle(f, 60);
    expect(host.failed).toEqual([{ gateway: 'mock', code: 'card-declined', message: 'The card was declined.' }]);
    expect(status(el)).toContain('Payment failed');
    const retry = el.querySelector('.tng-instant-checkout__btn--retry') as HTMLButtonElement;
    expect(retry).toBeTruthy();
    host.behavior = 'success';
    retry.click();
    await settle(f, 60);
    expect(host.paid.length).toBe(1);
    expect(host.requests.length).toBe(2);
    expect(host.requests[1].idempotencyKey).toBe(host.requests[0].idempotencyKey);
  });

  it('uses a new idempotency key when the amount changes', async () => {
    const { f, host, el } = await setup();
    host.behavior = 'decline';
    btn(el).click();
    await settle(f, 60);
    host.amount.set(60000);
    f.detectChanges();
    (el.querySelector('.tng-instant-checkout__btn--retry') as HTMLButtonElement).click();
    await settle(f, 60);
    expect(host.requests[1].amount).toBe(60000);
    expect(host.requests[1].idempotencyKey).not.toBe(host.requests[0].idempotencyKey);
  });

  it('reports cancel and lets the customer start again without creating a second order', async () => {
    const { f, host, el } = await setup();
    host.behavior = 'cancel';
    btn(el).click();
    await settle(f, 60);
    expect(host.cancelled).toEqual(['mock']);
    expect(host.states.at(-1)).toBe('cancelled');
    expect(status(el)).toContain('cancelled');
    host.behavior = 'success';
    btn(el).click();
    await settle(f, 60);
    expect(host.paid.length).toBe(1);
    expect(host.requests.length).toBe(1);
  });

  it('turns a thrown adapter error into a failed event without leaking its message', async () => {
    const { f, host, el } = await setup();
    host.behavior = 'error';
    btn(el).click();
    await settle(f, 60);
    expect(host.failed[0].code).toBe('gateway-error');
    expect(host.failed[0].message).not.toContain('Network down');
    expect(status(el)).toContain('could not be completed');
  });

  it('fails with order-failed when createOrder rejects and does not cache the failure', async () => {
    const { f, host, el } = await setup();
    host.createImpl = async () => {
      throw new Error('500 secret internal detail');
    };
    btn(el).click();
    await settle(f);
    expect(host.failed[0].code).toBe('order-failed');
    expect(host.failed[0].message).not.toContain('secret');
    expect(host.states).toEqual(['creating-order', 'failed']);
    host.createImpl = async () => ({ id: 'ok' });
    (el.querySelector('.tng-instant-checkout__btn--retry') as HTMLButtonElement).click();
    await settle(f, 60);
    expect(host.requests.length).toBe(2);
    expect(host.paid.length).toBe(1);
  });

  it('fails with order-timeout when the server is too slow', async () => {
    const { f, host, el } = await setup();
    host.orderTimeout.set(20);
    host.createImpl = () => new Promise(() => undefined);
    f.detectChanges();
    btn(el).click();
    await settle(f, 80);
    expect(host.failed[0].code).toBe('order-timeout');
  });

  it('fails with adapter-missing when pay() names an unknown gateway, and shows a note for a listed one', async () => {
    const { f, host, el, cmp } = await setup();
    await cmp.pay('nope');
    expect(host.failed[0]).toMatchObject({ gateway: 'nope', code: 'adapter-missing' });
    cmp.reset();
    host.gateways.set(['mock', 'unknownpay']);
    f.detectChanges();
    expect(el.querySelector('.tng-instant-checkout__note')?.textContent).toContain('"unknownpay" is not set up');
  });

  it('shows a blocked message with a retry link when the SDK fails to load, then recovers', async () => {
    const { f, host, el } = await setup();
    let calls = 0;
    host.adapters.set([
      {
        id: 'sdkpay',
        label: 'SdkPay',
        loadSdk: async () => {
          if (calls++ === 0) throw new TngPayError('sdk-blocked', 'blocked');
        },
        open: async () => ({ status: 'cancelled' }),
      },
    ]);
    host.gateways.set(['sdkpay']);
    f.detectChanges();
    await settle(f, 10);
    const note = el.querySelector('.tng-instant-checkout__note')!;
    expect(note.textContent).toContain('SdkPay could not be loaded');
    expect(note.textContent).toContain('ad blocker');
    (note.querySelector('button') as HTMLButtonElement).click();
    await settle(f, 10);
    expect(el.querySelector('button[data-gateway="sdkpay"]')?.textContent).toContain('Pay with SdkPay');
  });

  it('hides a gateway that reports it is not available', async () => {
    const { f, host, el } = await setup();
    host.adapters.set([{ id: 'applepay', label: 'Apple Pay', isAvailable: () => false, open: async () => ({ status: 'cancelled' }) }]);
    host.gateways.set(['applepay']);
    f.detectChanges();
    await settle(f, 10);
    expect(el.querySelector('button[data-gateway="applepay"]')).toBeNull();
    expect(el.textContent).toContain('No payment method is available');
  });

  it('ignores callbacks that arrive after the component is destroyed', async () => {
    const { f, host, el } = await setup();
    host.behavior = 'slow';
    host.adapters.set([tngPayMockAdapter({ behavior: () => 'success', delayMs: 15 })]);
    f.detectChanges();
    await settle(f, 10);
    btn(el).click();
    await sleep(5);
    const seen = host.states.length;
    f.destroy();
    await sleep(60);
    expect(host.paid.length).toBe(0);
    expect(host.failed.length).toBe(0);
    expect(host.states.length).toBe(seen);
  });

  it('ignores clicks when disabled input is set through an invalid amount', async () => {
    const { f, host, el } = await setup();
    host.amount.set(0);
    f.detectChanges();
    expect(btn(el).getAttribute('aria-disabled')).toBe('true');
    btn(el).click();
    await settle(f);
    expect(host.requests.length).toBe(0);
  });
});

describe('render-mode adapters', () => {
  it('lets the adapter draw its own button and report through the context', async () => {
    const { f, host, el } = await setup();
    let ctxRef: any;
    host.adapters.set([
      {
        id: 'widget',
        label: 'Widget',
        render(h, ctx) {
          ctxRef = ctx;
          const b = document.createElement('button');
          b.className = 'widget-btn';
          b.onclick = async () => {
            await ctx.requestOrder();
            ctx.processing();
            ctx.finish({ status: 'paid', reference: 'w1' });
          };
          h.appendChild(b);
          return () => b.remove();
        },
      },
    ]);
    host.gateways.set(['widget']);
    f.detectChanges();
    await settle(f, 10);
    const b = el.querySelector('.widget-btn') as HTMLButtonElement;
    expect(b).toBeTruthy();
    b.click();
    b.click();
    await settle(f, 40);
    expect(host.requests.length).toBe(1);
    expect(host.paid[0].reference).toBe('w1');
    // late finish after settle is ignored
    ctxRef.finish({ status: 'failed', code: 'late', message: 'late' });
    expect(host.failed.length).toBe(0);
    f.destroy();
  });
});
