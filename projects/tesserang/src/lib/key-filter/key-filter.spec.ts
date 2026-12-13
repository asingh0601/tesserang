import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { TngKeyFilter, TngKeyFilterPreset } from './key-filter';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngKeyFilter, FormsModule],
  template: `
    <input id="i" [tngKeyFilter]="filter()" [(ngModel)]="model" />
    <textarea id="t" tngKeyFilter="hex"></textarea>
  `,
})
class Host {
  readonly filter = signal<TngKeyFilterPreset | RegExp | ''>('int');
  model = '';
}

describe('TngKeyFilter', () => {
  async function render(filter?: TngKeyFilterPreset | RegExp | '') {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    if (filter !== undefined) fx.componentInstance.filter.set(filter);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const input = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#i') as HTMLInputElement;
  function typed(el: HTMLElement, data: string | null, inputType = 'insertText') {
    const e = new InputEvent('beforeinput', { data, inputType, cancelable: true, bubbles: true });
    el.dispatchEvent(e);
    return e;
  }
  function paste(el: HTMLElement, text: string | undefined) {
    const e = new Event('paste', { cancelable: true, bubbles: true });
    Object.defineProperty(e, 'clipboardData', { value: text === undefined ? null : { getData: () => text } });
    el.dispatchEvent(e);
    return e;
  }
  function drop(el: HTMLElement, text: string | undefined) {
    const e = new Event('drop', { cancelable: true, bubbles: true });
    Object.defineProperty(e, 'dataTransfer', { value: text === undefined ? null : { getData: () => text } });
    el.dispatchEvent(e);
    return e;
  }

  it('int preset blocks letters and allows digits and minus', async () => {
    const fx = await render();
    const el = input(fx);
    expect(typed(el, '5').defaultPrevented).toBe(false);
    expect(typed(el, '-').defaultPrevented).toBe(false);
    expect(typed(el, 'a').defaultPrevented).toBe(true);
    expect(typed(el, '.').defaultPrevented).toBe(true);
  });

  it('each preset accepts and rejects the right characters', async () => {
    const cases: [TngKeyFilterPreset, string, string][] = [
      ['num', '3', 'x'],
      ['alpha', 'Q', '1'],
      ['alphanum', '9', '-'],
      ['hex', 'f', 'g'],
    ];
    for (const [p, ok, bad] of cases) {
      TestBed.resetTestingModule();
      const fx = await render(p);
      expect(typed(input(fx), ok).defaultPrevented, p + ' ok').toBe(false);
      expect(typed(input(fx), bad).defaultPrevented, p + ' bad').toBe(true);
    }
  });

  it('num allows the decimal point, alpha allows underscore', async () => {
    let fx = await render('num');
    expect(typed(input(fx), '.').defaultPrevented).toBe(false);
    TestBed.resetTestingModule();
    fx = await render('alpha');
    expect(typed(input(fx), '_').defaultPrevented).toBe(false);
  });

  it('accepts a RegExp and tolerates the g and y flags (no lastIndex statefulness)', async () => {
    const fx = await render(/[a-c]/g);
    const el = input(fx);
    for (let n = 0; n < 5; n++) expect(typed(el, 'a').defaultPrevented, 'iteration ' + n).toBe(false);
    expect(typed(el, 'z').defaultPrevented).toBe(true);
    fx.componentInstance.filter.set(/[a-c]/y);
    fx.detectChanges();
    for (let n = 0; n < 3; n++) expect(typed(el, 'b').defaultPrevented).toBe(false);
  });

  it('blocks a multi-character insert when any character is not allowed', async () => {
    const el = input(await render());
    expect(typed(el, '12').defaultPrevented).toBe(false);
    expect(typed(el, '1a').defaultPrevented).toBe(true);
  });

  it('empty filter allows everything', async () => {
    const fx = await render('');
    expect(typed(input(fx), 'anything !').defaultPrevented).toBe(false);
    const p = paste(input(fx), 'xyz');
    expect(p.defaultPrevented).toBe(true);
    expect(input(fx).value).toBe('xyz');
  });

  it('ignores null data, deletions and non-insert input types', async () => {
    const el = input(await render());
    expect(typed(el, null).defaultPrevented).toBe(false);
    expect(typed(el, 'a', 'deleteContentBackward').defaultPrevented).toBe(false);
    expect(typed(el, 'a', 'historyUndo').defaultPrevented).toBe(false);
    expect(typed(el, '', 'insertText').defaultPrevented).toBe(false);
  });

  it('leaves paste and drop to their own handlers in beforeinput', async () => {
    const el = input(await render());
    expect(typed(el, 'abc', 'insertFromPaste').defaultPrevented).toBe(false);
    expect(typed(el, 'abc', 'insertFromDrop').defaultPrevented).toBe(false);
  });

  it('paste keeps only the allowed characters, updates the model and fires input', async () => {
    const fx = await render();
    const el = input(fx);
    const seen: string[] = [];
    el.addEventListener('input', () => seen.push(el.value));
    const e = paste(el, 'a1b2-c3');
    expect(e.defaultPrevented).toBe(true);
    expect(el.value).toBe('12-3');
    expect(seen).toEqual(['12-3']);
    await fx.whenStable();
    expect(fx.componentInstance.model).toBe('12-3');
 }, 20_000);

  it('paste of only garbage inserts nothing and fires no input event', async () => {
    const fx = await render();
    const el = input(fx);
    el.value = '7';
    let fired = 0;
    el.addEventListener('input', () => fired++);
    const e = paste(el, 'abc!?');
    expect(e.defaultPrevented).toBe(true);
    expect(el.value).toBe('7');
    expect(fired).toBe(0);
  });

  it('paste replaces the selection and inserts at the caret', async () => {
    const fx = await render();
    const el = input(fx);
    el.value = '1234';
    el.setSelectionRange(1, 3);
    paste(el, '9x9');
    expect(el.value).toBe('1994');
    el.setSelectionRange(0, 0);
    paste(el, '5');
    expect(el.value).toBe('51994');
  });

  it('paste without clipboard data is left to the browser', async () => {
    const el = input(await render());
    const e = paste(el, undefined);
    expect(e.defaultPrevented).toBe(false);
  });

  it('paste of an empty string is swallowed without change', async () => {
    const el = input(await render());
    el.value = '3';
    const e = paste(el, '');
    expect(e.defaultPrevented).toBe(true);
    expect(el.value).toBe('3');
  });

  it('astral characters (emoji) are filtered as single characters', async () => {
    const el = input(await render());
    paste(el, '1\u{1F600}2');
    expect(el.value).toBe('12');
  });

  it('huge pasted text is cleaned without throwing', async () => {
    const el = input(await render());
    paste(el, 'a1'.repeat(50000));
    expect(el.value.length).toBe(50000);
    expect(/^1+$/.test(el.value)).toBe(true);
  });

  it('drop filters the dropped text; no data leaves the default alone', async () => {
    const fx = await render();
    const el = input(fx);
    expect(drop(el, 'x4y5').defaultPrevented).toBe(true);
    expect(el.value).toBe('45');
    expect(drop(el, undefined).defaultPrevented).toBe(false);
    expect(drop(el, '').defaultPrevented).toBe(false);
  });

  it('works on a textarea', async () => {
    const fx = await render();
    const t = fx.nativeElement.querySelector('#t') as HTMLTextAreaElement;
    expect(typed(t, 'g').defaultPrevented).toBe(true);
    expect(typed(t, 'A').defaultPrevented).toBe(false);
    paste(t, 'zz1fq');
    expect(t.value).toBe('1f');
  });

  it('switching the filter at runtime takes effect', async () => {
    const fx = await render();
    const el = input(fx);
    expect(typed(el, 'a').defaultPrevented).toBe(true);
    fx.componentInstance.filter.set('alpha');
    fx.detectChanges();
    expect(typed(el, 'a').defaultPrevented).toBe(false);
    expect(typed(el, '1').defaultPrevented).toBe(true);
  });

  it('an unknown preset name filters nothing and does not throw', async () => {
    const fx = await render('bogus' as never);
    const el = input(fx);
    expect(() => typed(el, 'a')).not.toThrow();
  });
});
