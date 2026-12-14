import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngConsent, TngConsentRecord, TngCookieConsent, tngPlainConsentStorage } from './cookie-consent';

@Component({
  imports: [TngCookieConsent],
  template: `<tng-cookie-consent
    inline
    [storageKey]="key"
    [version]="version"
    [cookieName]="cookie"
    [policyUrl]="policy"
    (consentChange)="last = $event"
  />`,
})
class Host {
  key = 'spec-consent';
  version: string | number = 1;
  cookie = '';
  policy = '';
  last: TngConsentRecord | null = null;
}

async function render(setup?: (h: Host) => void) {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  setup?.(f.componentInstance);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}
const actions = (f: { nativeElement: unknown }) => Array.from((f.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.tng-consent__actions button'));
const btn = (f: { nativeElement: unknown }, text: string) => actions(f).find((b) => b.textContent!.includes(text)) ?? null;
const q = (f: { nativeElement: unknown }, s: string) => (f.nativeElement as HTMLElement).querySelector(s) as HTMLElement | null;
const click = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }, el: HTMLElement | null) => {
  el!.click();
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
};

describe('TngCookieConsent', () => {
  beforeEach(() => {
    localStorage.clear();
    document.cookie = 'spec_cookie=; Max-Age=0; Path=/';
  });
  afterEach(() => {
    document.body.querySelectorAll('.tng-dialog__mask').forEach((n) => n.remove());
  });

  it('asks until a choice is made, then saves it and exposes it through the service', async () => {
    const f = await render();
    expect(q(f, '.tng-consent')).not.toBeNull();
    const svc = TestBed.inject(TngConsent);
    const analytics = svc.has('analytics');
    expect(analytics()).toBe(false);
    await click(f, btn(f, 'Accept all'));
    expect(q(f, '.tng-consent')).toBeNull();
    expect(analytics()).toBe(true);
    expect(f.componentInstance.last?.categories['marketing']).toBe(true);
    expect(JSON.parse(localStorage.getItem('spec-consent')!).categories.analytics).toBe(true);
  });

  it('reject keeps only the required categories', async () => {
    const f = await render();
    await click(f, btn(f, 'Reject'));
    expect(f.componentInstance.last?.categories).toEqual({ necessary: true, preferences: false, analytics: false, marketing: false });
  });

  it('gives Reject and Accept the same look (no dark pattern)', async () => {
    const f = await render();
    const [reject, accept] = actions(f);
    expect(reject.className).toBe(accept.className);
  });

  it('stays closed on a later visit with the same version and asks again for a new one', async () => {
    localStorage.setItem('spec-consent', JSON.stringify({ categories: { necessary: true, analytics: true }, version: 1, date: '2026-01-01T00:00:00Z' }));
    const f = await render();
    expect(q(f, '.tng-consent')).toBeNull();
    expect(TestBed.inject(TngConsent).has('analytics')()).toBe(true);
    TestBed.resetTestingModule();
    const g = await render((h) => (h.version = 2));
    expect(q(g, '.tng-consent')).not.toBeNull();
    expect(TestBed.inject(TngConsent).has('analytics')()).toBe(false);
  });

  it('reset() forgets the choice and shows the banner again', async () => {
    const f = await render();
    const accept = btn(f, 'Accept');
    await click(f, accept!);
    TestBed.inject(TngConsent).reset();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(q(f, '.tng-consent')).not.toBeNull();
    expect(localStorage.getItem('spec-consent')).toBeNull();
  });

  it('also writes a cookie when cookieName is set', async () => {
    const f = await render((h) => (h.cookie = 'spec_cookie'));
    const accept = btn(f, 'Accept');
    await click(f, accept!);
    expect(document.cookie).toContain('spec_cookie=');
  });

  it('customise opens a modal dialog whose switches are saved', async () => {
    const f = await render();
    const custom = btn(f, 'Customise');
    await click(f, custom!);
    const dialog = document.body.querySelector('[role=dialog]') as HTMLElement;
    expect(dialog).not.toBeNull();
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    const switches = Array.from(dialog.querySelectorAll<HTMLInputElement>('input[role=switch]'));
    expect(switches.length).toBe(4);
    expect(switches[0].disabled).toBe(true);
    expect(switches[0].checked).toBe(true);
    switches[2].click(); // analytics
    f.detectChanges();
    const save = Array.from(dialog.querySelectorAll<HTMLElement>('button')).find((b) => b.textContent!.includes('Save choices'));
    await click(f, save!);
    expect(f.componentInstance.last?.categories).toEqual({ necessary: true, preferences: false, analytics: true, marketing: false });
    expect(document.body.querySelector('[role=dialog]')).toBeNull();
  });

  it('closing the dialog without saving is not a choice', async () => {
    const f = await render();
    const custom = btn(f, 'Customise');
    await click(f, custom!);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.last).toBeNull();
    expect(localStorage.getItem('spec-consent')).toBeNull();
    expect(q(f, '.tng-consent')).not.toBeNull();
  });

  it('only renders a safe policy link', async () => {
    const f = await render((h) => (h.policy = 'javascript:alert(1)'));
    expect(q(f, '.tng-consent__link')).toBeNull();
    const g = await (async () => {
      TestBed.resetTestingModule();
      return render((h) => (h.policy = '/privacy'));
    })();
    expect(q(g, '.tng-consent__link')?.getAttribute('href')).toBe('/privacy');
  });
});

describe('tngPlainConsentStorage', () => {
  it('reads and writes the plain accepted / declined word', () => {
    localStorage.removeItem('plain-consent');
    const st = tngPlainConsentStorage({ key: 'plain-consent' });
    expect(st.read()).toBeNull();
    st.write({ categories: { necessary: true, analytics: true }, version: 1, date: '' });
    expect(localStorage.getItem('plain-consent')).toBe('accepted');
    expect(st.read()!.categories['analytics']).toBe(true);
    st.write({ categories: { necessary: true, analytics: false, marketing: false, preferences: false }, version: 1, date: '' });
    expect(localStorage.getItem('plain-consent')).toBe('declined');
    expect(st.read()!.categories['analytics']).toBe(false);
    st.clear();
    expect(localStorage.getItem('plain-consent')).toBeNull();
  });

  it('the banner uses the storage instead of its own record', async () => {
    localStorage.setItem('plain-consent', 'declined');
    @Component({ imports: [TngCookieConsent], template: `<tng-cookie-consent inline [storage]="st" />` })
    class H {
      st = tngPlainConsentStorage({ key: 'plain-consent' });
    }
    TestBed.configureTestingModule({ imports: [H] });
    const f = TestBed.createComponent(H);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(TestBed.inject(TngConsent).decided()).toBe(true);
    expect(TestBed.inject(TngConsent).has('analytics')()).toBe(false);
    localStorage.removeItem('plain-consent');
  });
});

@Component({
  imports: [TngCookieConsent],
  template: `<tng-cookie-consent
    inline
    storageKey="spec-consent2"
    [showDeclinedNotice]="notice"
    [renderOnServer]="ssr"
    (accepted)="events.push('accepted')"
    (declined)="events.push('declined')"
  />`,
})
class Host2 {
  notice = true;
  ssr = false;
  events: string[] = [];
}

describe('TngCookieConsent declined notice and outputs', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-tng-consent-answered');
    TestBed.resetTestingModule();
  });
  async function r2(setup?: (h: Host2) => void) {
    TestBed.configureTestingModule({ imports: [Host2] });
    const f = TestBed.createComponent(Host2);
    setup?.(f.componentInstance);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }

  it('emits declined, keeps a notice with an Accept button, and accepted then removes it', async () => {
    const f = await r2();
    await click(f, btn(f, 'Reject non-essential'));
    expect(f.componentInstance.events).toEqual(['declined']);
    expect(q(f, '.tng-consent--declined')).not.toBeNull();
    expect(document.documentElement.hasAttribute('data-tng-consent-answered')).toBe(true);
    await click(f, q(f, '.tng-consent--declined button'));
    expect(f.componentInstance.events).toEqual(['declined', 'accepted']);
    expect(q(f, '.tng-consent--declined')).toBeNull();
  });

  it('shows no notice when the option is off', async () => {
    const f = await r2((h) => (h.notice = false));
    await click(f, btn(f, 'Reject non-essential'));
    expect(q(f, '.tng-consent--declined')).toBeNull();
  });

  it('draws the bar with the server marker when renderOnServer is on and closes it when a choice is stored', async () => {
    const f = await r2((h) => (h.ssr = true));
    expect(q(f, '.tng-consent--ssr')).not.toBeNull();
    TestBed.resetTestingModule();
    localStorage.setItem('spec-consent2', JSON.stringify({ categories: { necessary: true }, version: 1, date: '' }));
    const g = await r2((h) => (h.ssr = true));
    expect(q(g, '.tng-consent--ssr')).toBeNull();
  });
});
