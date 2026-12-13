import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { TngPassword } from './password';

@Component({
  imports: [TngPassword, FormsModule],
  template: `<tng-password [(ngModel)]="pw" [toggleMask]="true" />`,
})
class Host {
  pw = signal('');
}

async function setup() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  const toggle = f.nativeElement.querySelector('.tng-password__toggle') as HTMLButtonElement;
  const input = f.nativeElement.querySelector('input') as HTMLInputElement;
  return { f, toggle, input };
}

describe('TngPassword toggle', () => {
  it('is a normal tab stop (no negative tabindex)', async () => {
    const { toggle } = await setup();
    expect(toggle.getAttribute('tabindex')).toBeNull();
    expect(toggle.tabIndex).toBe(0);
  });

  it('switches type, aria-pressed and the label', async () => {
    const { f, toggle, input } = await setup();
    expect(input.type).toBe('password');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(toggle.getAttribute('aria-label')).toBe('Show password');
    toggle.click();
    f.detectChanges();
    expect(input.type).toBe('text');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(toggle.getAttribute('aria-label')).toBe('Hide password');
  });

  it('keeps focus in the input on a mouse press', async () => {
    const { toggle } = await setup();
    const ev = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    toggle.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
  });
});
