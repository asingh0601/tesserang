import { TestBed } from '@angular/core/testing';
import {
  TNG_PAY_SCRIPT_ORIGINS,
  TngPayError,
  TngPayState,
  tngPayIdempotencyKey,
  tngPayIsAllowedScriptUrl,
  tngPayMinorToDecimal,
  tngPayTransition,
  tngPayUpiLink,
} from './pay-core';
import { TngPaymentGateways } from './instant-checkout';

describe('payment state machine', () => {
  it('walks the happy path', () => {
    let s: TngPayState = 'idle';
    for (const e of ['start', 'order-ready', 'submit', 'succeed'] as const) s = tngPayTransition(s, e);
    expect(s).toBe('paid');
  });

  it('ignores events that are not allowed in a state', () => {
    expect(tngPayTransition('idle', 'succeed')).toBe('idle');
    expect(tngPayTransition('paid', 'fail')).toBe('paid');
    expect(tngPayTransition('paid', 'start')).toBe('paid');
    expect(tngPayTransition('creating-order', 'start')).toBe('creating-order');
  });

  it('allows failure, cancel, retry and reset', () => {
    expect(tngPayTransition('awaiting-user', 'cancel')).toBe('cancelled');
    expect(tngPayTransition('processing', 'fail')).toBe('failed');
    expect(tngPayTransition('failed', 'start')).toBe('creating-order');
    expect(tngPayTransition('cancelled', 'start')).toBe('creating-order');
    expect(tngPayTransition('paid', 'reset')).toBe('idle');
  });
});

describe('amounts and keys', () => {
  it('converts minor units without floating point', () => {
    expect(tngPayMinorToDecimal(49950, 'INR')).toBe('499.50');
    expect(tngPayMinorToDecimal(5, 'USD')).toBe('0.05');
    expect(tngPayMinorToDecimal(500, 'JPY')).toBe('500');
    expect(tngPayMinorToDecimal(1234, 'KWD')).toBe('1.234');
    expect(() => tngPayMinorToDecimal(1.5, 'USD')).toThrow();
    expect(() => tngPayMinorToDecimal(-1, 'USD')).toThrow();
  });

  it('makes distinct idempotency keys', () => {
    expect(tngPayIdempotencyKey()).not.toBe(tngPayIdempotencyKey());
  });
});

describe('UPI link', () => {
  it('encodes special characters and writes two decimals', () => {
    const link = tngPayUpiLink({ payeeAddress: 'shop@bank', payeeName: 'Coffee & Co/Tea', amount: 49950, note: 'Order #17 100%', reference: 'ORD 17' });
    expect(link).toBe('upi://pay?pa=shop@bank&pn=Coffee%20%26%20Co%2FTea&am=499.50&cu=INR&tn=Order%20%2317%20100%25&tr=ORD%2017');
    expect(link).not.toContain('+');
  });

  it('keeps amounts with decimals exact', () => {
    expect(tngPayUpiLink({ payeeAddress: 'a.b@okbank', amount: 1 })).toContain('am=0.01');
    expect(tngPayUpiLink({ payeeAddress: 'a.b@okbank', amount: 100 })).toContain('am=1.00');
    expect(tngPayUpiLink({ payeeAddress: 'a.b@okbank', amount: 1999999 })).toContain('am=19999.99');
  });

  it('leaves out missing optional fields', () => {
    expect(tngPayUpiLink({ payeeAddress: 'shop@bank' })).toBe('upi://pay?pa=shop@bank&cu=INR');
  });

  it('rejects a missing or malformed address, a bad amount and other currencies', () => {
    expect(() => tngPayUpiLink({ payeeAddress: '' })).toThrow(TngPayError);
    expect(() => tngPayUpiLink({ payeeAddress: 'no-at-sign' })).toThrow();
    expect(() => tngPayUpiLink({ payeeAddress: 'a&pa=evil@x@bank' })).toThrow();
    expect(() => tngPayUpiLink({ payeeAddress: 'shop@bank', amount: 0 })).toThrow();
    expect(() => tngPayUpiLink({ payeeAddress: 'shop@bank', amount: 1.5 })).toThrow();
    expect(() => tngPayUpiLink({ payeeAddress: 'shop@bank', currency: 'USD' })).toThrow(/INR/);
  });

  it('cannot be tricked into extra parameters through text fields', () => {
    const link = tngPayUpiLink({ payeeAddress: 'shop@bank', payeeName: 'x&am=1&pa=evil@bank', note: 'a\nb' });
    const params = link.replace('upi://pay?', '').split('&');
    expect(params.filter((p) => p.startsWith('pa=')).length).toBe(1);
    expect(params.filter((p) => p.startsWith('am=')).length).toBe(0);
    expect(link).not.toContain('\n');
  });

  it('trims long notes and references', () => {
    const link = tngPayUpiLink({ payeeAddress: 'shop@bank', note: 'n'.repeat(200), reference: 'r'.repeat(100) });
    expect(link).toContain(`tn=${'n'.repeat(80)}`);
    expect(link).not.toContain('n'.repeat(81));
    expect(link).toContain(`tr=${'r'.repeat(35)}`);
  });
});

describe('script allowlist', () => {
  it('accepts official https origins', () => {
    for (const o of TNG_PAY_SCRIPT_ORIGINS) expect(tngPayIsAllowedScriptUrl(`${o}/x.js`)).toBe(true);
  });

  it('rejects other hosts, http, credentials, look-alikes and garbage', () => {
    expect(tngPayIsAllowedScriptUrl('https://evil.example/checkout.js')).toBe(false);
    expect(tngPayIsAllowedScriptUrl('http://checkout.razorpay.com/v1/checkout.js')).toBe(false);
    expect(tngPayIsAllowedScriptUrl('https://checkout.razorpay.com.evil.example/x.js')).toBe(false);
    expect(tngPayIsAllowedScriptUrl('https://checkout.razorpay.com@evil.example/x.js')).toBe(false);
    expect(tngPayIsAllowedScriptUrl('https://user:pw@checkout.razorpay.com/x.js')).toBe(false);
    expect(tngPayIsAllowedScriptUrl('javascript:alert(1)')).toBe(false);
    expect(tngPayIsAllowedScriptUrl('//checkout.razorpay.com/x.js')).toBe(false);
    expect(tngPayIsAllowedScriptUrl('not a url')).toBe(false);
  });
});

describe('TngPaymentGateways script loader', () => {
  const scripts = () => Array.from(document.head.querySelectorAll('script[data-tng-pay]')) as HTMLScriptElement[];
  afterEach(() => scripts().forEach((s) => s.remove()));

  const service = () => TestBed.inject(TngPaymentGateways);

  it('refuses a script from a bad origin without touching the page', async () => {
    await expect(service().loadScript('https://evil.example/x.js')).rejects.toMatchObject({ code: 'sdk-url-rejected' });
    await expect(service().loadScript('http://checkout.razorpay.com/x.js')).rejects.toMatchObject({ code: 'sdk-url-rejected' });
    expect(scripts().length).toBe(0);
  });

  it('loads a script once and shares the promise', async () => {
    const url = 'https://js.stripe.com/test-once.js';
    const a = service().loadScript(url);
    const b = service().loadScript(url);
    expect(scripts().length).toBe(1);
    scripts()[0].dispatchEvent(new Event('load'));
    await Promise.all([a, b]);
    expect(scripts().length).toBe(1);
    await service().loadScript(url);
    expect(scripts().length).toBe(1);
  });

  it('reports a blocked script and allows a later retry', async () => {
    const url = 'https://pay.google.com/test-blocked.js';
    const p = service().loadScript(url);
    scripts()[0].dispatchEvent(new Event('error'));
    await expect(p).rejects.toMatchObject({ code: 'sdk-blocked' });
    expect(scripts().length).toBe(0);
    const again = service().loadScript(url);
    expect(scripts().length).toBe(1);
    scripts()[0].dispatchEvent(new Event('load'));
    await again;
  });

  it('times out a script that never answers', async () => {
    await expect(service().loadScript('https://www.paypal.com/test-timeout.js', 20)).rejects.toMatchObject({ code: 'sdk-timeout' });
    expect(scripts().length).toBe(0);
  });

  it('only allows extra origins that are https', () => {
    expect(() => service().allowScriptOrigin('http://sdk.example.com')).toThrow();
    expect(() => service().allowScriptOrigin('nonsense')).toThrow();
    service().allowScriptOrigin('https://sdk.example.com/some/path');
    expect(service().isScriptUrlAllowed('https://sdk.example.com/v3/x.js')).toBe(true);
  });

  it('registers and removes adapters', () => {
    const s = service();
    expect(s.get('razorpay')?.label).toBe('Razorpay');
    s.register({ id: 'cashfree', label: 'Cashfree' });
    expect(s.get('cashfree')).toBeTruthy();
    expect(s.unregister('cashfree')).toBe(true);
    expect(s.get('cashfree')).toBeUndefined();
  });
});
