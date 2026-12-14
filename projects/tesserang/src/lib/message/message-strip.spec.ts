import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngMessage } from './message';

@Component({
  imports: [TngMessage],
  template: `<tng-message [layout]="layout()" severity="warn" title="Test site" text="Changes are not saved." [closable]="true"><button actions>Reset</button></tng-message>`,
})
class Host {
  layout = signal<'card' | 'strip'>('card');
}

describe('tng-message layout', () => {
  it('is a card by default and a strip with layout="strip"', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el = f.nativeElement.querySelector('tng-message') as HTMLElement;
    expect(el.classList.contains('tng-message--strip')).toBe(false);
    expect(el.classList.contains('tng-message--warn')).toBe(true);
    f.componentInstance.layout.set('strip');
    f.detectChanges();
    expect(el.classList.contains('tng-message--strip')).toBe(true);
    expect(el.classList.contains('tng-message--warn')).toBe(true);
    expect(el.querySelector('.tng-message__actions button')).not.toBeNull();
    expect(el.querySelector('.tng-message__close')).not.toBeNull();
  });
});
