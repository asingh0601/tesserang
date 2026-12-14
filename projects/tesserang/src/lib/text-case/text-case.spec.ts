import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { tngApplyTextCase, TngTextCase, TngTextCaseMode, TngTextCaseTrigger } from './text-case';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngTextCase, FormsModule],
  template: `<input id="i" [tngTextCase]="mode()" [tngTextCaseOn]="on()" [(ngModel)]="model" />`,
})
class Host {
  readonly mode = signal<TngTextCaseMode | ''>('title');
  readonly on = signal<TngTextCaseTrigger>('blur');
  model = '';
}

describe('TngTextCase', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const input = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#i') as HTMLInputElement;
  function type(el: HTMLInputElement, text: string) {
    el.value = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }

  it('title case rules', () => {
    expect(tngApplyTextCase('john smith', 'title')).toBe('John Smith');
    expect(tngApplyTextCase('JOHN SMITH', 'title')).toBe('John Smith');
    expect(tngApplyTextCase("mary-jane o'neil", 'title')).toBe("Mary-Jane O'Neil");
    expect(tngApplyTextCase("john's car", 'title')).toBe("John's Car");
    expect(tngApplyTextCase('McDonald iPhone', 'title')).toBe('McDonald iPhone');
    expect(tngApplyTextCase('josé álvarez', 'title')).toBe('José Álvarez');
    expect(tngApplyTextCase('', 'title')).toBe('');
  });

  it('upper, lower and sentence', () => {
    expect(tngApplyTextCase('ab-12 cd', 'upper')).toBe('AB-12 CD');
    expect(tngApplyTextCase('AB CD', 'lower')).toBe('ab cd');
    expect(tngApplyTextCase('hello there. HOW are you? fine', 'sentence')).toBe('Hello there. How are you? Fine');
  });

  it('rewrites on blur by default and tells the form', async () => {
    const fx = await render();
    const el = input(fx);
    type(el, 'ana  de armas');
    expect(el.value).toBe('ana  de armas');
    el.dispatchEvent(new Event('blur'));
    fx.detectChanges();
    expect(el.value).toBe('Ana  De Armas');
    expect(fx.componentInstance.model).toBe('Ana  De Armas');
  });

  it('input mode rewrites while typing and keeps the caret', async () => {
    const fx = await render();
    fx.componentInstance.mode.set('upper');
    fx.componentInstance.on.set('input');
    fx.detectChanges();
    const el = input(fx);
    el.value = 'abc';
    el.setSelectionRange(1, 1);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    expect(el.value).toBe('ABC');
    expect(el.selectionStart).toBe(1);
    expect(fx.componentInstance.model).toBe('ABC');
  });

  it('an empty mode does nothing and blur mode ignores input events', async () => {
    const fx = await render();
    const el = input(fx);
    type(el, 'abc');
    expect(el.value).toBe('abc');
    fx.componentInstance.mode.set('');
    fx.detectChanges();
    el.dispatchEvent(new Event('blur'));
    expect(el.value).toBe('abc');
  });
});
