import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngTag } from './tag/tag';
import { TngMessage } from './message/message';
import { TngCard } from './card/card';
import { TngAvatar } from './avatar/avatar';
import { TngButton } from './button/button';

@Component({
  imports: [TngTag, TngMessage, TngCard, TngAvatar, TngButton],
  template: `
    <tng-tag id="t1" severity="info" size="sm" dot icon="check" color="#7c3aed">Hi</tng-tag>
    <tng-message id="m1" title="Heads up" icon="check" text="body"><button actions id="act">Fix</button></tng-message>
    <tng-message id="m2" [showIcon]="false" text="plain" />
    <tng-card id="c1" title="Card" icon="check" tone="danger" interactive (activated)="n = n + 1">x</tng-card>
    <tng-avatar id="a1" label="Ravi Kumar Singh" [size]="48" tone="success" status="online" initialsMode="first-last" />
    <tng-avatar id="a2" label="Acme" icon="check" shape="square" size="xl" />
    <tng-avatar id="a3" label="Acme" initialsMode="first-last" />
    <button tng-button id="b1" block>Wide</button>
  `,
})
class Host {
  n = 0;
}

describe('B5 variants', () => {
  function make() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    return f;
  }
  const q = (f: ReturnType<typeof make>, s: string) => f.nativeElement.querySelector(s) as HTMLElement;

  it('tag: size, dot, icon, colour and info severity', () => {
    const t = q(make(), '#t1');
    expect(t.className).toContain('tng-tag--sm');
    expect(t.className).toContain('tng-tag--info');
    expect(t.className).toContain('tng-tag--custom');
    expect(t.style.getPropertyValue('--t')).toBe('#7c3aed');
    expect(t.querySelector('.tng-tag__dot')).not.toBeNull();
  });
  it('message: title, custom icon, action row, no icon', () => {
    const f = make();
    expect(q(f, '#m1 .tng-message__title').textContent).toBe('Heads up');
    expect(q(f, '#m1 .tng-message__icon--custom')).not.toBeNull();
    expect(q(f, '#m1 .tng-message__actions #act')).not.toBeNull();
    expect(q(f, '#m2 .tng-message__icon')).toBeNull();
  });
  it('card: tone, icon and keyboard activation', () => {
    const f = make();
    const c = q(f, '#c1');
    expect(c.className).toContain('tng-card--danger');
    expect(c.className).toContain('tng-card--interactive');
    expect(c.getAttribute('role')).toBe('button');
    expect(c.querySelector('.tng-card__icon')).not.toBeNull();
    c.click();
    c.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(f.componentInstance.n).toBe(2);
  });
  it('avatar: pixel size, tone, status, initials mode, icon, square', () => {
    const f = make();
    const a = q(f, '#a1');
    expect(a.style.getPropertyValue('--tng-avatar-size')).toBe('48px');
    expect(a.className).toContain('tng-avatar--tone-success');
    expect(a.textContent?.trim()).toBe('RS');
    expect(a.getAttribute('aria-label')).toBe('Ravi Kumar Singh, online');
    expect(a.querySelector('.tng-avatar__status--online')).not.toBeNull();
    expect(q(f, '#a2').className).toContain('tng-avatar--square');
    expect(q(f, '#a2 tng-icon, #a2 .tng-icon')).not.toBeNull();
    expect(q(f, '#a3').textContent?.trim()).toBe('AC');
  });
  it('button: block', () => {
    expect(q(make(), '#b1').className).toContain('tng-button--block');
  });
});
