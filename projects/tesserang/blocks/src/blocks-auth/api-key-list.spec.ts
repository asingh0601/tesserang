import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TngApiKey, TngApiKeyCreate, TngApiKeyList, TngNewApiKey, tngApiKeyStatus } from './api-key-list';

const NOW = Date.parse('2026-06-15T12:00:00Z');
const DAY = 86400_000;

const KEYS: TngApiKey[] = [
  { id: 'k1', name: 'Billing export', prefix: 'tng_live_a1b2c3d4e5f6g7h8i9j0', createdAt: NOW - 40 * DAY, lastUsedAt: NOW - 2 * 3600_000, scopes: ['invoices:read'], expiresAt: NOW + 50 * DAY },
  { id: 'k2', name: 'Old script', prefix: 'tng_live_zz', createdAt: NOW - 400 * DAY, lastUsedAt: null, scopes: [], expiresAt: NOW - 3 * DAY },
  { id: 'k3', name: 'Retired', prefix: 'tng_live_rr', createdAt: NOW - 100 * DAY, scopes: ['invoices:read'], revoked: true },
];

@Component({
  imports: [TngApiKeyList],
  template: `
    <tng-api-key-list
      [keys]="keys()"
      [scopes]="['invoices:read', 'invoices:write']"
      [newKey]="newKey()"
      [now]="1781524800000"
      (create)="created.push($event)"
      (revoke)="revoked.push($event.id)"
      (newKeyDismissed)="dismissed = dismissed + 1"
    />
  `,
})
class Host {
  keys = signal<TngApiKey[]>(KEYS);
  newKey = signal<TngNewApiKey | null>(null);
  created: TngApiKeyCreate[] = [];
  revoked: string[] = [];
  dismissed = 0;
}

async function render() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}

async function settle(f: ComponentFixture<Host>) {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
}

describe('tng-api-key-list', () => {
  it('works out the status of a key', () => {
    expect(tngApiKeyStatus({ expiresAt: NOW + DAY }, NOW)).toBe('active');
    expect(tngApiKeyStatus({}, NOW)).toBe('active');
    expect(tngApiKeyStatus({ expiresAt: NOW - 1 }, NOW)).toBe('expired');
    expect(tngApiKeyStatus({ revoked: true, expiresAt: NOW - 1 }, NOW)).toBe('revoked');
  });

  it('shows only a cut prefix, status chips and relative times, never a secret', async () => {
    const f = await render();
    const text = f.nativeElement.textContent as string;
    expect(text).toContain('tng_live••••••••');
    expect(text).not.toContain('a1b2c3d4e5f6g7h8i9j0');
    const chips = Array.from(f.nativeElement.querySelectorAll('.tng-keys__chip') as NodeListOf<HTMLElement>).map((c) => c.textContent?.trim());
    expect(chips).toEqual(['Active', 'Expired', 'Revoked']);
    expect(text).toContain('2 hours ago');
    expect(text).toContain('Never used');
    expect(text).toContain('Never expires');
  });

  it('offers revoke only for active keys', async () => {
    const f = await render();
    expect(f.nativeElement.querySelectorAll('.tng-keys__revoke').length).toBe(1);
  });

  it('shows the empty state', async () => {
    const f = await render();
    f.componentInstance.keys.set([]);
    await settle(f);
    expect(f.nativeElement.querySelector('.tng-keys__empty')).toBeTruthy();
  });

  it('shows a new key once, masked by default, with a reveal toggle', async () => {
    const f = await render();
    f.componentInstance.newKey.set({ name: 'CI', secret: 'tng_live_SECRETSECRETSECRET' });
    await settle(f);
    const code = () => f.nativeElement.querySelector('.tng-keys__code') as HTMLElement;
    expect(code().textContent).not.toContain('SECRET');
    expect(f.nativeElement.querySelector('.tng-keys__warn').textContent).toContain('will not see it again');
    expect(f.nativeElement.querySelector('.tng-keys__warn').getAttribute('role')).toBe('alert');
    const toggle = f.nativeElement.querySelector('.tng-keys__icon') as HTMLButtonElement;
    toggle.click();
    await settle(f);
    expect(code().textContent).toContain('SECRETSECRETSECRET');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    toggle.click();
    await settle(f);
    expect(code().textContent).not.toContain('SECRET');
  });

  it('removes the secret from the page when dismissed and emits once', async () => {
    const f = await render();
    f.componentInstance.newKey.set({ name: 'CI', secret: 'tng_live_SECRETSECRETSECRET' });
    await settle(f);
    (f.nativeElement.querySelector('.tng-keys__new > button') as HTMLElement).click();
    await settle(f);
    expect(f.componentInstance.dismissed).toBe(1);
    expect(f.nativeElement.textContent).not.toContain('SECRETSECRET');
    expect(f.nativeElement.querySelector('.tng-keys__new')).toBeNull();
  });

  it('asks before revoking and emits only after confirmation', async () => {
    const f = await render();
    (f.nativeElement.querySelector('.tng-keys__revoke') as HTMLElement).click();
    await settle(f);
    expect(f.componentInstance.revoked).toEqual([]);
    expect(document.querySelector('.tng-dialog')?.textContent).toContain('Billing export');
    const danger = Array.from(document.querySelectorAll('.tng-dialog button')).find((b) => b.textContent?.includes('Revoke key')) as HTMLElement;
    danger.click();
    await settle(f);
    expect(f.componentInstance.revoked).toEqual(['k1']);
  });

  it('validates the create dialog and emits the request', async () => {
    const f = await render();
    (f.nativeElement.querySelector('.tng-keys__head button') as HTMLElement).click();
    await settle(f);
    const form = document.querySelector('.tng-keys__form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle(f);
    expect(f.componentInstance.created).toEqual([]);
    expect(document.querySelectorAll('.tng-keys__error').length).toBe(2);
    const name = form.querySelector('input[type=text]') as HTMLInputElement;
    name.value = ' CI pipeline ';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    (form.querySelector('.tng-checkbox input') as HTMLInputElement).click();
    await settle(f);
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle(f);
    expect(f.componentInstance.created).toEqual([{ name: 'CI pipeline', scopes: ['invoices:read'], expiresInDays: 90 }]);
  });
});
