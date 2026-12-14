import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { TngKeyFilter } from './key-filter';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngKeyFilter, FormsModule],
  template: `<input id="i" tngKeyFilter="digits" [tngKeyFilterMax]="max()" [tngKeyFilterSanitize]="sanitize()" [(ngModel)]="model" />`,
})
class Host {
  readonly max = signal<number | string | null>(9);
  readonly sanitize = signal(true);
  model = '';
}

describe('TngKeyFilter sanitise and max', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const input = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#i') as HTMLInputElement;
  function typed(el: HTMLElement, data: string) {
    const e = new InputEvent('beforeinput', { data, inputType: 'insertText', cancelable: true, bubbles: true });
    el.dispatchEvent(e);
    return e;
  }
  function paste(el: HTMLElement, text: string) {
    const e = new Event('paste', { cancelable: true, bubbles: true });
    Object.defineProperty(e, 'clipboardData', { value: { getData: () => text } });
    el.dispatchEvent(e);
  }
  function autofill(el: HTMLInputElement, text: string) {
    el.value = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }

  it('digits preset has no minus sign', async () => {
    const fx = await render();
    expect(typed(input(fx), '-').defaultPrevented).toBe(true);
    expect(typed(input(fx), '7').defaultPrevented).toBe(false);
  });

  it('typing into a full field is blocked', async () => {
    const fx = await render();
    const el = input(fx);
    el.value = '123456789';
    expect(typed(el, '1').defaultPrevented).toBe(true);
    el.value = '12345678';
    expect(typed(el, '1').defaultPrevented).toBe(false);
  });

  it('paste keeps the digits that fit', async () => {
    const fx = await render();
    const el = input(fx);
    paste(el, '123-45-6789 0');
    fx.detectChanges();
    expect(el.value).toBe('123456789');
    expect(fx.componentInstance.model).toBe('123456789');
  });

  it('paste adds only the room that is left', async () => {
    const fx = await render();
    const el = input(fx);
    el.value = '1234567';
    el.setSelectionRange(7, 7);
    paste(el, '8899');
    expect(el.value).toBe('123456788');
  });

  it('sanitise cleans autofill that writes dashes, and tells the form', async () => {
    const fx = await render();
    const el = input(fx);
    autofill(el, '123-45-6789');
    fx.detectChanges();
    await fx.whenStable();
    expect(el.value).toBe('123456789');
    expect(fx.componentInstance.model).toBe('123456789');
  });

  it('sanitise also caps a value that is too long', async () => {
    const fx = await render();
    const el = input(fx);
    autofill(el, '12345678901234');
    expect(el.value).toBe('123456789');
  });

  it('without sanitise an autofilled value is left alone', async () => {
    const fx = await render();
    fx.componentInstance.sanitize.set(false);
    fx.detectChanges();
    const el = input(fx);
    autofill(el, '12-34');
    expect(el.value).toBe('12-34');
  });

  it('max accepts a string number and empty means no cap', async () => {
    const fx = await render();
    fx.componentInstance.max.set('3');
    fx.detectChanges();
    const el = input(fx);
    autofill(el, '12345');
    expect(el.value).toBe('123');
    fx.componentInstance.max.set(null);
    fx.detectChanges();
    autofill(el, '12345');
    expect(el.value).toBe('12345');
  });
});
