import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngToolbar } from './toolbar';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngToolbar],
  template: `
    <tng-toolbar [ariaLabel]="label()">
      <button id="b1" tngToolbarStart>New</button>
      <button id="b2" tngToolbarStart [disabled]="b2Disabled()">Open</button>
      <input id="in" tngToolbarStart />
      <strong id="title" tngToolbarCenter>Report</strong>
      <a id="lnk" href="#x" tngToolbarEnd>Help</a>
      <button id="b3" tngToolbarEnd>Save</button>
      <span id="loose">loose</span>
    </tng-toolbar>
  `,
})
class Host {
  label = signal<string | undefined>('Document actions');
  b2Disabled = signal(false);
}

@Component({ changeDetection: ChangeDetectionStrategy.Default, imports: [TngToolbar], template: `<tng-toolbar><span>nothing focusable</span></tng-toolbar>` })
class EmptyHost {}

describe('TngToolbar', () => {
  function render() {
    TestBed.configureTestingModule({ imports: [Host, EmptyHost] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    return fx;
  }
  const $ = (fx: { nativeElement: HTMLElement }, id: string) => fx.nativeElement.querySelector(`#${id}`) as HTMLElement;
  function press(el: HTMLElement, key: string) {
    const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    el.dispatchEvent(ev);
    return ev;
  }
  afterEach(() => document.body.replaceChildren());

  it('has role=toolbar and an accessible name', () => {
    const fx = render();
    const tb = fx.nativeElement.querySelector('tng-toolbar')!;
    expect(tb.getAttribute('role')).toBe('toolbar');
    expect(tb.getAttribute('aria-label')).toBe('Document actions');
    fx.componentInstance.label.set(undefined);
    fx.detectChanges();
    expect(tb.hasAttribute('aria-label')).toBe(false);
  });

  it('projects content into start, center and end slots', () => {
    const fx = render();
    expect($(fx, 'b1').closest('.tng-toolbar__start')).not.toBeNull();
    expect($(fx, 'loose').closest('.tng-toolbar__start')).not.toBeNull();
    expect($(fx, 'title').closest('.tng-toolbar__center')).not.toBeNull();
    expect($(fx, 'b3').closest('.tng-toolbar__end')).not.toBeNull();
  });

  it('ArrowRight and ArrowLeft move focus, wrapping around, preventing default', () => {
    const fx = render();
    $(fx, 'b1').focus();
    const ev = press($(fx, 'b1'), 'ArrowRight');
    expect(ev.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe($(fx, 'b2'));
    press($(fx, 'b2'), 'ArrowRight');
    expect(document.activeElement).toBe($(fx, 'lnk'));
    press($(fx, 'lnk'), 'ArrowRight');
    press($(fx, 'b3'), 'ArrowRight');
    expect(document.activeElement).toBe($(fx, 'b1'));
    press($(fx, 'b1'), 'ArrowLeft');
    expect(document.activeElement).toBe($(fx, 'b3'));
  });

  it('Home and End jump to first and last', () => {
    const fx = render();
    press($(fx, 'lnk'), 'End');
    expect(document.activeElement).toBe($(fx, 'b3'));
    press($(fx, 'b3'), 'Home');
    expect(document.activeElement).toBe($(fx, 'b1'));
  });

  it('disabled buttons are skipped', () => {
    const fx = render();
    fx.componentInstance.b2Disabled.set(true);
    fx.detectChanges();
    press($(fx, 'b1'), 'ArrowRight');
    expect(document.activeElement).toBe($(fx, 'lnk'));
  });

  it('leaves text inputs alone (caret keys are theirs)', () => {
    const fx = render();
    $(fx, 'in').focus();
    const ev = press($(fx, 'in'), 'ArrowRight');
    expect(ev.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe($(fx, 'in'));
  });

  it('ignores other keys and non-focusable targets', () => {
    const fx = render();
    expect(press($(fx, 'b1'), 'Enter').defaultPrevented).toBe(false);
    expect(press($(fx, 'b1'), 'a').defaultPrevented).toBe(false);
    expect(press($(fx, 'loose'), 'ArrowRight').defaultPrevented).toBe(false);
    expect(press($(fx, 'title'), 'Home').defaultPrevented).toBe(false);
  });

  it('a toolbar without any focusable child does not throw', () => {
    const fx = TestBed.createComponent(EmptyHost);
    fx.detectChanges();
    const span = fx.nativeElement.querySelector('span') as HTMLElement;
    expect(() => press(span, 'ArrowRight')).not.toThrow();
  });

  it('a single button wraps to itself', () => {
    const fx = render();
    for (const id of ['b2', 'b3']) $(fx, id).remove();
    $(fx, 'lnk').remove();
    $(fx, 'b1').focus();
    press($(fx, 'b1'), 'ArrowRight');
    expect(document.activeElement).toBe($(fx, 'b1'));
    press($(fx, 'b1'), 'ArrowLeft');
    expect(document.activeElement).toBe($(fx, 'b1'));
  });
});
