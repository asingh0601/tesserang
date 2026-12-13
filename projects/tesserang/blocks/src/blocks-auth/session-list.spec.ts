import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TngSession, TngSessionList, tngRevocableSessions } from './session-list';

const NOW = Date.parse('2026-06-15T12:00:00Z');

const SESSIONS: TngSession[] = [
  { id: 's1', device: 'laptop', browser: 'Firefox 131', os: 'Windows 11', ip: '203.0.113.42', location: 'Austin, United States', lastActive: NOW - 20_000, current: true },
  { id: 's2', device: 'phone', browser: 'Safari 18', os: 'iOS 18', ip: '198.51.100.7', location: 'Dallas, United States', lastActive: NOW - 3 * 3600_000 },
  { id: 's3', device: 'tablet', browser: 'Chrome 130', os: 'Android 15', ip: '2001:db8:85a3::1', lastActive: NOW - 5 * 86400_000 },
];

@Component({
  imports: [TngSessionList],
  template: `
    <tng-session-list
      [sessions]="sessions()"
      [maskIp]="mask()"
      [now]="1781524800000"
      (revoke)="revoked.push($event.id)"
      (revokeOthers)="others.push($event)"
    />
  `,
})
class Host {
  sessions = signal<TngSession[]>(SESSIONS);
  mask = signal(true);
  revoked: string[] = [];
  others: string[][] = [];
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

function dialogButton(label: string): HTMLElement {
  return Array.from(document.querySelectorAll('.tng-dialog button')).find((b) => b.textContent?.includes(label)) as HTMLElement;
}

describe('tng-session-list', () => {
  it('never counts the current session as revocable', () => {
    expect(tngRevocableSessions(SESSIONS).map((s) => s.id)).toEqual(['s2', 's3']);
    expect(tngRevocableSessions([{ ...SESSIONS[0] }, { ...SESSIONS[1], current: true }])).toEqual([]);
  });

  it('marks the current session and gives it no sign out button', async () => {
    const f = await render();
    const items = Array.from(f.nativeElement.querySelectorAll('.tng-sessions__item')) as HTMLElement[];
    expect(items.length).toBe(3);
    expect(items[0].textContent).toContain('This device');
    expect(items[0].querySelector('.tng-sessions__revoke')).toBeNull();
    expect(items[1].querySelector('.tng-sessions__revoke')).toBeTruthy();
    expect(items[0].textContent).toContain('just now');
    expect(items[1].textContent).toContain('3 hours ago');
  });

  it('masks IP addresses unless turned off', async () => {
    const f = await render();
    expect(f.nativeElement.textContent).toContain('203.0.•.•');
    expect(f.nativeElement.textContent).not.toContain('203.0.113.42');
    f.componentInstance.mask.set(false);
    await settle(f);
    expect(f.nativeElement.textContent).toContain('203.0.113.42');
  });

  it('confirms before revoking one session', async () => {
    const f = await render();
    (f.nativeElement.querySelectorAll('.tng-sessions__revoke')[0] as HTMLElement).click();
    await settle(f);
    expect(f.componentInstance.revoked).toEqual([]);
    dialogButton('Sign out session').click();
    await settle(f);
    expect(f.componentInstance.revoked).toEqual(['s2']);
  });

  it('cancelling the confirmation emits nothing', async () => {
    const f = await render();
    (f.nativeElement.querySelectorAll('.tng-sessions__revoke')[0] as HTMLElement).click();
    await settle(f);
    dialogButton('Cancel').click();
    await settle(f);
    expect(f.componentInstance.revoked).toEqual([]);
  });

  it('signs out all others after confirmation, without the current session', async () => {
    const f = await render();
    (f.nativeElement.querySelector('.tng-sessions__head button') as HTMLElement).click();
    await settle(f);
    expect(f.componentInstance.others).toEqual([]);
    dialogButton('Sign out 2 sessions').click();
    await settle(f);
    expect(f.componentInstance.others).toEqual([['s2', 's3']]);
  });

  it('hides sign out all others when only the current session exists', async () => {
    const f = await render();
    f.componentInstance.sessions.set([SESSIONS[0]]);
    await settle(f);
    expect(f.nativeElement.querySelector('.tng-sessions__head button')).toBeNull();
  });
});
