import { tngPayPaypalAdapter, tngPayRazorpayAdapter } from './pay-adapters';
import type { TngGatewayContext } from './pay-core';

/** A minimal gateway context: records what the adapters hand to the gateway scripts. */
function ctx(config: Record<string, unknown>, order: unknown, win: Record<string, unknown>): TngGatewayContext {
  return {
    request: { gateway: 'x', amount: 1999, currency: 'USD', idempotencyKey: 'k', description: 'Order 1', customer: {} },
    config,
    window: win,
    requestOrder: async () => order,
    processing: () => undefined,
    finish: () => undefined,
  } as unknown as TngGatewayContext;
}

describe('Razorpay clientOrder (test mode only)', () => {
  function fakeRazorpay() {
    const seen: { options?: Record<string, unknown> } = {};
    class Fake {
      constructor(o: Record<string, unknown>) {
        seen.options = o;
      }
      on() {}
      open() {
        (seen.options?.['modal'] as { ondismiss: () => void }).ondismiss();
      }
    }
    return { seen, win: { Razorpay: Fake } };
  }

  it('without clientOrder an order id from the server is required', async () => {
    const { win } = fakeRazorpay();
    await expect(tngPayRazorpayAdapter().open!(ctx({ key: 'rzp_test_abc' }, {}, win))).rejects.toMatchObject({ code: 'order-invalid' });
  });

  it('with clientOrder and a test key it opens with the amount shown and no order id', async () => {
    const { seen, win } = fakeRazorpay();
    const out = await tngPayRazorpayAdapter().open!(ctx({ key: 'rzp_test_abc', clientOrder: true }, {}, win));
    expect(out.status).toBe('cancelled');
    expect(seen.options?.['order_id']).toBeUndefined();
    expect(seen.options?.['amount']).toBe(1999);
    expect(seen.options?.['currency']).toBe('USD');
  });

  it('refuses clientOrder with a live key, before any gateway script is touched', async () => {
    const { seen, win } = fakeRazorpay();
    await expect(tngPayRazorpayAdapter().open!(ctx({ key: 'rzp_live_abc', clientOrder: true }, {}, win))).rejects.toMatchObject({ code: 'config-invalid' });
    expect(seen.options).toBeUndefined();
  });

  it('clientOrder must be exactly true, so a truthy string does not switch it on', async () => {
    const { win } = fakeRazorpay();
    await expect(tngPayRazorpayAdapter().open!(ctx({ key: 'rzp_live_abc', clientOrder: 'yes' }, {}, win))).rejects.toMatchObject({ code: 'order-invalid' });
  });
});

describe('PayPal clientOrder (sandbox demos only)', () => {
  function fakePaypal() {
    const seen: { createOrder?: (d: unknown, a: unknown) => Promise<unknown> } = {};
    const win = {
      paypal: {
        Buttons: (o: { createOrder: (d: unknown, a: unknown) => Promise<unknown> }) => {
          seen.createOrder = o.createOrder;
          return { render: async () => undefined, isEligible: () => true };
        },
      },
    };
    return { seen, win };
  }

  it('creates the order in the browser from the amount shown', async () => {
    const { seen, win } = fakePaypal();
    tngPayPaypalAdapter().render!(document.createElement('div'), ctx({ clientId: 'x', clientOrder: true }, {}, win));
    let created: unknown;
    const id = await seen.createOrder!({}, { order: { create: async (o: unknown) => ((created = o), 'ORDER-1') } });
    expect(id).toBe('ORDER-1');
    expect(JSON.stringify(created)).toContain('"value":"19.99"');
    expect(JSON.stringify(created)).toContain('"currency_code":"USD"');
  });

  it('without clientOrder it uses the id the server returned and never creates one in the page', async () => {
    const { seen, win } = fakePaypal();
    tngPayPaypalAdapter().render!(document.createElement('div'), ctx({ clientId: 'x' }, { id: 'SERVER-9' }, win));
    let called = false;
    const id = await seen.createOrder!({}, { order: { create: async () => ((called = true), 'NOPE') } });
    expect(id).toBe('SERVER-9');
    expect(called).toBe(false);
  });
});
