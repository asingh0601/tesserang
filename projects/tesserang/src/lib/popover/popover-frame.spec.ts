import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { TngPopover } from './popover';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TngPopover],
  template: `
    <button id="a" type="button">anchor</button>
    <tng-popover [trigger]="trigger()" [appearance]="appearance()" [sheet]="sheet()" [openDelay]="0" [closeDelay]="0">card</tng-popover>
  `,
})
class Host {
  readonly pop = viewChild.required(TngPopover);
  readonly trigger = signal<'click' | 'hover' | 'focus' | 'tap' | 'manual'>('click');
  readonly appearance = signal<'framed' | 'bare'>('framed');
  readonly sheet = signal<'never' | 'phone' | 'inset'>('never');
}

describe('TngPopover bare frame, inset and trigger', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    const a = fx.nativeElement.querySelector('#a') as HTMLElement;
    const pane = () => document.body.querySelector('.tng-overlay-pane') as HTMLElement | null;
    return { fx, a, pane, host: fx.componentInstance };
  }

  afterEach(() => {
    document.body.querySelectorAll('.tng-overlay-pane').forEach((n) => n.remove());
  });

  it('trigger click toggles the panel from the previous element', async () => {
    const { a, pane } = await render();
    a.click();
    expect(pane()).not.toBeNull();
    a.click();
    expect(pane()).toBeNull();
  });

  it('trigger focus opens on focusin and closes on focusout', async () => {
    const { fx, a, pane, host } = await render();
    host.trigger.set('focus');
    fx.detectChanges();
    host.pop().wireTrigger();
    a.dispatchEvent(new FocusEvent('focusin'));
    expect(pane()).not.toBeNull();
    a.dispatchEvent(new FocusEvent('focusout'));
    expect(pane()).toBeNull();
  });

  it('trigger hover opens on pointerenter and closes on pointerleave', async () => {
    const { fx, a, pane, host } = await render();
    host.trigger.set('hover');
    fx.detectChanges();
    host.pop().wireTrigger();
    a.dispatchEvent(new Event('pointerenter'));
    expect(pane()).not.toBeNull();
    a.dispatchEvent(new Event('pointerleave'));
    await new Promise((r) => setTimeout(r, 10));
    expect(pane()).toBeNull();
  });

  it('trigger manual does nothing on click', async () => {
    const { fx, a, pane, host } = await render();
    host.trigger.set('manual');
    fx.detectChanges();
    host.pop().wireTrigger();
    a.click();
    expect(pane()).toBeNull();
  });

  it('appearance bare and sheet inset add pane classes', async () => {
    const { fx, a, pane, host } = await render();
    host.appearance.set('bare');
    host.sheet.set('inset');
    fx.detectChanges();
    a.click();
    expect(pane()!.classList.contains('tng-overlay-pane--bare')).toBe(true);
    expect(pane()!.classList.contains('tng-overlay-pane--inset')).toBe(true);
  });

  it('framed panel has neither class', async () => {
    const { a, pane } = await render();
    a.click();
    expect(pane()!.classList.contains('tng-overlay-pane--bare')).toBe(false);
  });
});
