import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, NgModel, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { TngChips, TngChipsChange } from './chips';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngChips, FormsModule, ReactiveFormsModule, FormField],
  template: `
    <tng-chips
      id="ngm"
      [(ngModel)]="tags"
      [max]="max()"
      [separator]="sep()"
      [allowDuplicate]="dup()"
      [addOnBlur]="blur()"
      [showClear]="clear()"
      [readonly]="ro()"
      [disabled]="dis()"
      [invalid]="inv()"
      [fluid]="fluid()"
      placeholder="Add a tag"
      ariaLabel="Tags"
      inputId="tagbox"
      (changed)="changes.push($event)"
      (added)="added.push($event)"
      (removed)="removed.push($event)"
    />
    <tng-chips id="rf" [formControl]="control" />
    <tng-chips id="sf" [formField]="f.tags" />
  `,
})
class Host {
  tags: string[] = [];
  max = signal<unknown>(null);
  sep = signal(',');
  dup = signal(false);
  blur = signal(false);
  clear = signal(false);
  ro = signal(false);
  dis = signal(false);
  inv = signal(false);
  fluid = signal(false);
  changes: TngChipsChange[] = [];
  added: string[] = [];
  removed: string[] = [];
  control = new FormControl<string[]>(['x', 'y'], { nonNullable: true });
  readonly model = signal({ tags: ['one'] });
  readonly f = form(this.model);
}

describe('TngChips', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const root = (fx: Fx, id = 'ngm') => fx.nativeElement.querySelector(`#${id}`) as HTMLElement;
  const box = (fx: Fx, id = 'ngm') => root(fx, id).querySelector('input') as HTMLInputElement;
  const texts = (fx: Fx, id = 'ngm') => Array.from(root(fx, id).querySelectorAll('.tng-chips__text')).map((e) => e.textContent);
  async function settle(fx: Fx) {
    fx.detectChanges();
    await fx.whenStable();
  }
  async function type(fx: Fx, text: string, id = 'ngm') {
    const el = box(fx, id);
    el.value = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await settle(fx);
  }
  async function key(fx: Fx, k: string, id = 'ngm') {
    const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    box(fx, id).dispatchEvent(ev);
    await settle(fx);
    return ev;
  }
  async function paste(fx: Fx, text: string | null) {
    const ev = new Event('paste', { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown };
    ev.clipboardData = text === null ? null : { getData: () => text };
    box(fx).dispatchEvent(ev);
    await settle(fx);
    return ev;
  }
  async function set(fx: Fx, fn: (h: Host) => void) {
    fn(fx.componentInstance);
    await settle(fx);
  }
  async function add(fx: Fx, text: string) {
    await type(fx, text);
    await key(fx, 'Enter');
  }

  it('renders an empty control with a list, an input and the placeholder', async () => {
    const fx = await render();
    expect(texts(fx)).toEqual([]);
    expect(box(fx).getAttribute('placeholder')).toBe('Add a tag');
    expect(box(fx).id).toBe('tagbox');
    expect(root(fx).classList.contains('tng-filled')).toBe(false);
  });

  it('a11y: the list is labelled and each chip is a list item with a labelled remove button', async () => {
    const fx = await render();
    await add(fx, 'red');
    const list = root(fx).querySelector('ul')!;
    expect(list.getAttribute('aria-label')).toBe('Tags');
    expect(box(fx).getAttribute('aria-label')).toBe('Tags');
    expect(root(fx).querySelectorAll('li[role="listitem"]').length).toBe(1);
    expect(root(fx).querySelector('.tng-chips__remove')!.getAttribute('aria-label')).toBe('Remove red');
  });

  it('Enter adds a trimmed chip, clears the box and writes ngModel, changed and added', async () => {
    const fx = await render();
    await add(fx, '  red  ');
    expect(texts(fx)).toEqual(['red']);
    expect(box(fx).value).toBe('');
    expect(fx.componentInstance.tags).toEqual(['red']);
    expect(fx.componentInstance.added).toEqual(['red']);
    expect(fx.componentInstance.changes.length).toBe(1);
    expect(fx.componentInstance.changes[0].value).toEqual(['red']);
    expect(fx.componentInstance.changes[0].originalEvent).not.toBeNull();
    expect(root(fx).classList.contains('tng-filled')).toBe(true);
    expect(box(fx).getAttribute('placeholder')).toBeNull();
  });

  it('Enter prevents the default (so a surrounding form is not submitted)', async () => {
    const fx = await render();
    await type(fx, 'a');
    expect((await key(fx, 'Enter')).defaultPrevented).toBe(true);
  });

  it('empty or whitespace-only input adds nothing and emits nothing', async () => {
    const fx = await render();
    await add(fx, '   ');
    await add(fx, '');
    expect(texts(fx)).toEqual([]);
    expect(fx.componentInstance.changes).toEqual([]);
  });

  it('the separator key adds a chip and is swallowed', async () => {
    const fx = await render();
    await type(fx, 'one');
    const ev = await key(fx, ',');
    expect(ev.defaultPrevented).toBe(true);
    expect(texts(fx)).toEqual(['one']);
  });

  it('a custom separator works and the comma then types normally', async () => {
    const fx = await render();
    await set(fx, (h) => h.sep.set(';'));
    await type(fx, 'a');
    await key(fx, ';');
    await type(fx, 'b');
    expect((await key(fx, ',')).defaultPrevented).toBe(false);
    expect(texts(fx)).toEqual(['a']);
  });

  it('an empty separator means Enter only', async () => {
    const fx = await render();
    await set(fx, (h) => h.sep.set(''));
    await type(fx, 'a');
    expect((await key(fx, ',')).defaultPrevented).toBe(false);
    await key(fx, 'Enter');
    expect(texts(fx)).toEqual(['a']);
  });

  it('duplicates are rejected by default and allowed with allowDuplicate', async () => {
    const fx = await render();
    await add(fx, 'a');
    await add(fx, 'a');
    expect(texts(fx)).toEqual(['a']);
    expect(fx.componentInstance.added).toEqual(['a']);
    expect(box(fx).value).toBe('a');
    await set(fx, (h) => h.dup.set(true));
    await key(fx, 'Enter');
    expect(texts(fx)).toEqual(['a', 'a']);
  });

  it('a rejected duplicate keeps the text in the box (not cleared)', async () => {
    const fx = await render();
    await add(fx, 'a');
    await type(fx, 'a');
    await key(fx, 'Enter');
    expect(box(fx).value).toBe('a');
  });

  it('max stops entry, makes the box read-only and ignores further adds', async () => {
    const fx = await render();
    await set(fx, (h) => h.max.set(2));
    await add(fx, 'a');
    await add(fx, 'b');
    await add(fx, 'c');
    expect(texts(fx)).toEqual(['a', 'b']);
    expect(box(fx).readOnly).toBe(true);
  });

  it('max accepts a numeric string and ignores garbage, null and empty', async () => {
    const fx = await render();
    await set(fx, (h) => h.max.set('1'));
    await add(fx, 'a');
    await add(fx, 'b');
    expect(texts(fx)).toEqual(['a']);
    await set(fx, (h) => h.max.set(''));
    expect(box(fx).readOnly).toBe(false);
    await set(fx, (h) => h.max.set(undefined));
    expect(box(fx).readOnly).toBe(false);
  });

  it('max of 0 allows nothing', async () => {
    const fx = await render();
    await set(fx, (h) => h.max.set(0));
    await add(fx, 'a');
    expect(texts(fx)).toEqual([]);
  });

  it('Backspace on an empty box removes the last chip; on a non-empty box it does not', async () => {
    const fx = await render();
    await add(fx, 'a');
    await add(fx, 'b');
    await type(fx, 'x');
    await key(fx, 'Backspace');
    expect(texts(fx)).toEqual(['a', 'b']);
    await type(fx, '');
    await key(fx, 'Backspace');
    expect(texts(fx)).toEqual(['a']);
    expect(fx.componentInstance.removed).toEqual(['b']);
    expect(fx.componentInstance.tags).toEqual(['a']);
  });

  it('Backspace with no chips is harmless', async () => {
    const fx = await render();
    await key(fx, 'Backspace');
    expect(fx.componentInstance.changes).toEqual([]);
  });

  it('the remove button removes that chip, emits removed and returns focus to the box', async () => {
    const fx = await render();
    await add(fx, 'a');
    await add(fx, 'b');
    (root(fx).querySelectorAll('.tng-chips__remove')[0] as HTMLButtonElement).click();
    await settle(fx);
    expect(texts(fx)).toEqual(['b']);
    expect(fx.componentInstance.removed).toEqual(['a']);
    expect(document.activeElement).toBe(box(fx));
  });

  it('paste with several pieces splits on the separator and line breaks, de-duplicates and prevents default', async () => {
    const fx = await render();
    const ev = await paste(fx, 'a, b\nc\t d,a');
    expect(ev.defaultPrevented).toBe(true);
    expect(texts(fx)).toEqual(['a', 'b', 'c', 'd']);
    expect(fx.componentInstance.changes.length).toBe(1);
    expect(fx.componentInstance.added).toEqual(['a', 'b', 'c', 'd']);
  });

  it('paste respects max', async () => {
    const fx = await render();
    await set(fx, (h) => h.max.set(2));
    await paste(fx, 'a,b,c,d');
    expect(texts(fx)).toEqual(['a', 'b']);
  });

  it('paste of a single piece is left to the browser; null clipboard data and empty text do not throw', async () => {
    const fx = await render();
    expect((await paste(fx, 'single')).defaultPrevented).toBe(false);
    expect((await paste(fx, null)).defaultPrevented).toBe(false);
    expect((await paste(fx, '')).defaultPrevented).toBe(false);
    expect(texts(fx)).toEqual([]);
  });

  it('paste of only separators adds nothing but is still swallowed', async () => {
    const fx = await render();
    const ev = await paste(fx, ',,,\n,');
    expect(ev.defaultPrevented).toBe(true);
    expect(texts(fx)).toEqual([]);
  });

  it('regex-special separators are escaped for paste', async () => {
    const fx = await render();
    for (const s of ['|', '.', '^', ']', '\\', '-']) {
      await set(fx, (h) => {
        h.sep.set(s);
        h.tags = [];
      });
      await settle(fx);
      await paste(fx, `x${s}y${s}z`);
      expect(texts(fx), `separator ${s}`).toEqual(['x', 'y', 'z']);
    }
  });

  it('addOnBlur turns the pending text into a chip; off by default', async () => {
    const fx = await render();
    await type(fx, 'pending');
    box(fx).dispatchEvent(new Event('blur'));
    await settle(fx);
    expect(texts(fx)).toEqual([]);
    await set(fx, (h) => h.blur.set(true));
    box(fx).dispatchEvent(new Event('blur'));
    await settle(fx);
    expect(texts(fx)).toEqual(['pending']);
    expect(box(fx).value).toBe('');
  });

  it('focus and blur toggle the focus class', async () => {
    const fx = await render();
    box(fx).dispatchEvent(new Event('focus'));
    await settle(fx);
    expect(root(fx).classList.contains('tng-focus')).toBe(true);
    box(fx).dispatchEvent(new Event('blur'));
    await settle(fx);
    expect(root(fx).classList.contains('tng-focus')).toBe(false);
  });

  it('clicking the host focuses the input', async () => {
    const fx = await render();
    root(fx).click();
    expect(document.activeElement).toBe(box(fx));
  });

  it('showClear shows a labelled button only while there are chips, and clears them', async () => {
    const fx = await render();
    await set(fx, (h) => h.clear.set(true));
    expect(root(fx).querySelector('.tng-chips__clear')).toBeNull();
    await add(fx, 'a');
    const btn = root(fx).querySelector('.tng-chips__clear') as HTMLButtonElement;
    expect(btn.getAttribute('aria-label')).toBe('Clear all');
    btn.click();
    await settle(fx);
    expect(texts(fx)).toEqual([]);
    expect(fx.componentInstance.tags).toEqual([]);
    expect(root(fx).querySelector('.tng-chips__clear')).toBeNull();
  });

  it('readonly shows chips but hides remove buttons and ignores typing, paste and Backspace', async () => {
    const fx = await render();
    await add(fx, 'a');
    await set(fx, (h) => {
      h.ro.set(true);
      h.clear.set(true);
    });
    expect(root(fx).querySelector('.tng-chips__remove')).toBeNull();
    expect(root(fx).querySelector('.tng-chips__clear')).toBeNull();
    expect(box(fx).readOnly).toBe(true);
    await type(fx, 'b');
    await key(fx, 'Enter');
    await paste(fx, 'x,y');
    await type(fx, '');
    await key(fx, 'Backspace');
    expect(texts(fx)).toEqual(['a']);
  });

  it('disabled disables the input, hides remove buttons, ignores keys and adds the class', async () => {
    const fx = await render();
    await add(fx, 'a');
    await set(fx, (h) => h.dis.set(true));
    expect(box(fx).disabled).toBe(true);
    expect(root(fx).classList.contains('tng-disabled')).toBe(true);
    expect(root(fx).querySelector('.tng-chips__remove')).toBeNull();
    await key(fx, 'Backspace');
    expect(texts(fx)).toEqual(['a']);
  });

  it('invalid and fluid map to classes', async () => {
    const fx = await render();
    await set(fx, (h) => {
      h.inv.set(true);
      h.fluid.set(true);
    });
    expect(root(fx).classList.contains('tng-invalid')).toBe(true);
    expect(root(fx).classList.contains('tng-fluid')).toBe(true);
  });

  it('blur marks the control touched (ngModel)', async () => {
    const fx = await render();
    const model = fx.debugElement.children[0].injector.get(NgModel);
    expect(model.touched).toBe(false);
    box(fx).dispatchEvent(new Event('blur'));
    await settle(fx);
    expect(model.touched).toBe(true);
  });

  describe('ControlValueAccessor: reactive forms', () => {
    it('writeValue shows the initial array and setValue replaces it', async () => {
      const fx = await render();
      expect(texts(fx, 'rf')).toEqual(['x', 'y']);
      fx.componentInstance.control.setValue(['p']);
      await settle(fx);
      expect(texts(fx, 'rf')).toEqual(['p']);
    });

    it('user changes flow into the control and mark it dirty', async () => {
      const fx = await render();
      await type(fx, 'z', 'rf');
      await key(fx, 'Enter', 'rf');
      expect(fx.componentInstance.control.value).toEqual(['x', 'y', 'z']);
      expect(fx.componentInstance.control.dirty).toBe(true);
    });

    it('blur marks touched', async () => {
      const fx = await render();
      expect(fx.componentInstance.control.touched).toBe(false);
      box(fx, 'rf').dispatchEvent(new Event('blur'));
      expect(fx.componentInstance.control.touched).toBe(true);
    });

    it('disable() and enable() reach the input', async () => {
      const fx = await render();
      fx.componentInstance.control.disable();
      await settle(fx);
      expect(box(fx, 'rf').disabled).toBe(true);
      expect(root(fx, 'rf').classList.contains('tng-disabled')).toBe(true);
      fx.componentInstance.control.enable();
      await settle(fx);
      expect(box(fx, 'rf').disabled).toBe(false);
    });

    it('writeValue tolerates null, undefined, a string and non-string items', async () => {
      const fx = await render();
      const c = fx.componentInstance.control as FormControl<unknown>;
      c.setValue(null);
      await settle(fx);
      expect(texts(fx, 'rf')).toEqual([]);
      c.setValue(undefined);
      await settle(fx);
      expect(texts(fx, 'rf')).toEqual([]);
      c.setValue('oops');
      await settle(fx);
      expect(texts(fx, 'rf')).toEqual([]);
      c.setValue([1, 2.5, true]);
      await settle(fx);
      expect(texts(fx, 'rf')).toEqual(['1', '2.5', 'true']);
    });

    it('reset() restores the non-nullable default', async () => {
      const fx = await render();
      fx.componentInstance.control.reset();
      await settle(fx);
      expect(texts(fx, 'rf')).toEqual(['x', 'y']);
    });
  });

  describe('ngModel and Signal Forms', () => {
    it('ngModel writes initial and later values', async () => {
      const fx = await render();
      fx.componentInstance.tags = ['q', 'r'];
      await settle(fx);
      await settle(fx);
      expect(texts(fx)).toEqual(['q', 'r']);
    });

    it('a Signal Forms field shows its value and receives edits', async () => {
      const fx = await render();
      expect(texts(fx, 'sf')).toEqual(['one']);
      await type(fx, 'two', 'sf');
      await key(fx, 'Enter', 'sf');
      expect(fx.componentInstance.f.tags().value()).toEqual(['one', 'two']);
    });
  });

  it('many chips rapidly added then removed leave a consistent model', async () => {
    const fx = await render();
    for (let i = 0; i < 40; i++) {
      await type(fx, `t${i}`);
      await key(fx, 'Enter');
    }
    expect(fx.componentInstance.tags.length).toBe(40);
    for (let i = 0; i < 40; i++) await key(fx, 'Backspace');
    expect(fx.componentInstance.tags).toEqual([]);
    expect(fx.componentInstance.removed.length).toBe(40);
  });

  it('chip text with markup is escaped', async () => {
    const fx = await render();
    await add(fx, '<img src=x onerror=alert(1)>');
    expect(root(fx).querySelector('img')).toBeNull();
    expect(texts(fx)[0]).toBe('<img src=x onerror=alert(1)>');
  });

  it('destroying the control does not throw', async () => {
    const fx = await render();
    expect(() => fx.destroy()).not.toThrow();
  });
});
