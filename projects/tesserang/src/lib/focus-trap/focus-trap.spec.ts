import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngFocusTrap } from './focus-trap';

// jsdom has no layout, so every element reports no client rects; pretend everything is shown unless it says display:none
const original = HTMLElement.prototype.getClientRects;

@Component({
  imports: [TngFocusTrap],
  template: `
    <button id="ft-opener" type="button">Opener</button>
    <button id="ft-outside" type="button">Outside</button>
    @if (open()) {
      <div id="ft-outer" tngFocusTrap [restoreFocus]="restore" [captureFocus]="capture">
        <button id="ft-a" type="button">A</button>
        <button id="ft-skip" type="button" tabindex="-1">Skipped</button>
        <a id="ft-link" href="/x" tabindex="-1">Link out of order</a>
        <button id="ft-off" type="button" disabled>Disabled</button>
        <div hidden><button id="ft-hidden" type="button">Hidden</button></div>
        <div inert><button id="ft-inert" type="button">Inert</button></div>
        @if (nested()) {
          <div id="ft-inner" tngFocusTrap>
            <button id="ft-i1" type="button">I1</button>
            <button id="ft-i2" type="button">I2</button>
          </div>
        }
        <div id="ft-editable" contenteditable="true">Edit</div>
        <button id="ft-z" type="button">Z</button>
      </div>
    }
  `,
})
class Host {
  open = signal(true);
  nested = signal(false);
  restore = true;
  capture = true;
}

describe('TngFocusTrap', () => {
  beforeEach(() => {
    HTMLElement.prototype.getClientRects = function (this: HTMLElement) {
      return (this.closest('[hidden]') ? [] : [{}]) as unknown as DOMRectList;
    };
  });
  afterEach(() => {
    HTMLElement.prototype.getClientRects = original;
    document.body.querySelectorAll('.ft-host').forEach((n) => n.remove());
  });

  async function render(setup: (h: Host) => void = () => undefined, focusOpener = true) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.nativeElement.classList.add('ft-host');
    document.body.appendChild(f.nativeElement);
    setup(f.componentInstance);
    // the opener exists before the trap does, as with a real dialog: render without the trap first
    const wanted = f.componentInstance.open();
    f.componentInstance.open.set(false);
    f.detectChanges();
    if (focusOpener) document.getElementById('ft-opener')!.focus();
    f.componentInstance.open.set(wanted);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const tab = (shift = false) => {
    const e = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: shift, bubbles: true, cancelable: true });
    (document.activeElement ?? document.body).dispatchEvent(e);
    return e;
  };
  const id = () => document.activeElement?.id;

  it('moves focus into the trap when it appears', async () => {
    await render();
    expect(id()).toBe('ft-a');
  });

  it('does not capture focus when captureFocus is off', async () => {
    await render((h) => (h.capture = false));
    expect(id()).toBe('ft-opener');
  });

  it('wraps Tab from the last tabbable to the first and Shift+Tab the other way', async () => {
    await render();
    document.getElementById('ft-z')!.focus();
    const e = tab();
    expect(e.defaultPrevented).toBe(true);
    expect(id()).toBe('ft-a');
    const back = tab(true);
    expect(back.defaultPrevented).toBe(true);
    expect(id()).toBe('ft-z');
  });

  it('leaves Tab alone in the middle of the trap', async () => {
    await render();
    document.getElementById('ft-editable')!.focus();
    expect(tab().defaultPrevented).toBe(false);
    expect(tab(true).defaultPrevented).toBe(false);
  });

  it('ignores tabindex -1 links and buttons, disabled, hidden and inert controls when finding the ends', async () => {
    await render();
    document.getElementById('ft-a')!.focus();
    expect(tab(true).defaultPrevented).toBe(true);
    expect(id()).toBe('ft-z');
    // the link with tabindex -1 sits between A and the editable region and must not count as an end
    document.getElementById('ft-link')!.focus();
    expect(tab().defaultPrevented).toBe(false);
  });

  it('counts a contenteditable region as the last stop', async () => {
    @Component({
      imports: [TngFocusTrap],
      template: `<div tngFocusTrap [captureFocus]="false"><button id="ce-first">F</button><div id="ce-last" contenteditable="true">E</div></div>`,
    })
    class Editable {}
    const f = TestBed.createComponent(Editable);
    f.nativeElement.classList.add('ft-host');
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
    document.getElementById('ce-last')!.focus();
    expect(tab().defaultPrevented).toBe(true);
    expect(id()).toBe('ce-first');
  });

  it('with a nested trap, one Tab at the end of the inner trap wraps only the inner trap', async () => {
    await render((h) => h.nested.set(true));
    document.getElementById('ft-i2')!.focus();
    const e = tab();
    expect(e.defaultPrevented).toBe(true);
    expect(id()).toBe('ft-i1');
    tab(true);
    expect(id()).toBe('ft-i2');
  });

  it('wraps the outer trap normally from its own last control', async () => {
    await render((h) => h.nested.set(true));
    document.getElementById('ft-z')!.focus();
    tab();
    expect(id()).toBe('ft-a');
  });

  it('returns focus to the opener when the trap is removed', async () => {
    const f = await render();
    expect(id()).toBe('ft-a');
    f.componentInstance.open.set(false);
    f.detectChanges();
    await f.whenStable();
    expect(id()).toBe('ft-opener');
  });

  it('does not return focus when restoreFocus is off', async () => {
    const f = await render((h) => (h.restore = false));
    f.componentInstance.open.set(false);
    f.detectChanges();
    await f.whenStable();
    expect(id()).not.toBe('ft-opener');
  });

  it('does not steal focus back when the user already moved it outside before the trap closed', async () => {
    const f = await render();
    document.getElementById('ft-outside')!.focus();
    f.componentInstance.open.set(false);
    f.detectChanges();
    await f.whenStable();
    expect(id()).toBe('ft-outside');
  });

  it('can be suspended', async () => {
    @Component({
      imports: [TngFocusTrap],
      template: `<div tngFocusTrap [tngFocusTrapDisabled]="true"><button id="ft-only">Only</button></div>`,
    })
    class Off {}
    const f = TestBed.createComponent(Off);
    f.nativeElement.classList.add('ft-host');
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
    document.getElementById('ft-only')!.focus();
    expect(tab().defaultPrevented).toBe(false);
  });

  it('keeps focus inside a trap with no tabbable control', async () => {
    @Component({ imports: [TngFocusTrap], template: `<div id="ft-empty" tngFocusTrap><p>Nothing to press</p></div>` })
    class Empty {}
    const f = TestBed.createComponent(Empty);
    f.nativeElement.classList.add('ft-host');
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
    await f.whenStable();
    expect(id()).toBe('ft-empty');
    expect(tab().defaultPrevented).toBe(true);
  });

  it('only the checked radio of a group is an end of the trap', async () => {
    @Component({
      imports: [TngFocusTrap],
      template: `
        <div tngFocusTrap [captureFocus]="false">
          <input id="r-first" type="radio" name="g" />
          <input id="r-second" type="radio" name="g" checked />
          <input id="r-third" type="radio" name="g" />
        </div>
      `,
    })
    class Radios {}
    const f = TestBed.createComponent(Radios);
    f.nativeElement.classList.add('ft-host');
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
    document.getElementById('r-second')!.focus();
    // the checked radio is both the first and the last stop, so Tab wraps onto itself
    expect(tab().defaultPrevented).toBe(true);
    expect(id()).toBe('r-second');
  });
});
