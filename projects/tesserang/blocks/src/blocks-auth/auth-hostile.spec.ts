/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngApiKeyList } from './api-key-list';
import { tngAbsoluteTime, tngIsoTime } from './auth-utils';
import { TngLoginCard } from './login-card';
import { TngOtpVerify } from './otp-verify';
import { TngProfileMenu } from './profile-menu';
import { TngSessionList, tngRevocableSessions } from './session-list';

const XSS = '<img src=x onerror=alert(1)>';

@Component({
  imports: [TngLoginCard, TngOtpVerify, TngProfileMenu, TngSessionList, TngApiKeyList],
  template: `
    <tng-login-card [mode]="mode" [passwordRules]="rules" [fields]="fields" [error]="xss" [info]="xss" [labels]="labels" [initialEmail]="xss" />
    <tng-otp-verify [length]="len" [resendSeconds]="secs" [attemptsLeft]="attempts" [error]="xss" />
    <tng-profile-menu [user]="user" [items]="items" [notifications]="notes" />
    <tng-session-list [sessions]="sessions" locale="not a locale!!" />
    <tng-api-key-list [keys]="keys" [scopes]="scopes" [expiryOptions]="expiry" [newKey]="newKey" locale="not a locale!!" />
  `,
})
class HostileHost {
  mode: any = 'bogus';
  rules: any = null;
  fields: any = 'nope';
  xss = XSS;
  labels: any = { signinTitle: XSS };
  len: any = NaN;
  secs: any = NaN;
  attempts: any = NaN;
  user: any = null;
  items: any = [null, 'x', { id: 'a', label: XSS }, { id: 'a', label: 'dup', href: 'javascript:alert(1)' }, { separator: true }];
  notes: any = NaN;
  sessions: any = [null, { id: 's', browser: XSS, os: XSS, lastActive: 1e300 }, { id: 's', browser: 'B', os: 'O', lastActive: 'junk', ip: 5 }];
  keys: any = [null, { id: 'k', name: XSS, prefix: XSS, createdAt: 1e300, expiresAt: 'junk' }, { id: 'k', name: 'dup', createdAt: 0 }];
  scopes: any = null;
  expiry: any = null;
  newKey: any = { name: XSS, secret: XSS };
}

describe('account blocks with hostile input', () => {
  it('survive null lists, duplicate ids, junk modes, huge dates and markup in every text', async () => {
    TestBed.configureTestingModule({ imports: [HostileHost] });
    const f = TestBed.createComponent(HostileHost);
    expect(() => f.detectChanges()).not.toThrow();
    await f.whenStable();
    expect(() => f.detectChanges()).not.toThrow();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('img').length).toBe(0);
    expect(el.querySelector('a[href^="javascript"]')).toBeNull();
    el.remove();
  });

  it('keeps date helpers safe for finite numbers beyond the Date range', () => {
    expect(tngIsoTime(1e300)).toBeNull();
    expect(tngAbsoluteTime(1e300)).toBe('');
    expect(tngRevocableSessions(null as any)).toEqual([]);
  });
});
