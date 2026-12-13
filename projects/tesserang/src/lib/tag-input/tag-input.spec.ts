import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { TngTagInput, TngTagRejection, tngIsEmail, tngSplitTags, tngTagsValidator } from './tag-input';

describe('tngSplitTags', () => {
  it('splits on separators, line breaks and tabs, trims and drops empty pieces', () => {
    expect(tngSplitTags('a, b;c\nd\te,, ', [',', ';'])).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
  it('uses only the comma by default and keeps spaces inside a piece', () => {
    expect(tngSplitTags('new york, paris')).toEqual(['new york', 'paris']);
    expect(tngSplitTags('a;b')).toEqual(['a;b']);
  });
});

describe('tngIsEmail', () => {
  it('accepts normal addresses', () => {
    for (const a of ['ann@example.com', 'a.b+tag@sub.example.co.uk', "o'neil@example.org", 'ünal@bücher.de']) expect(tngIsEmail(a), a).toBe(true);
  });
  it('rejects broken addresses', () => {
    for (const a of ['', 'ann', 'ann@', '@example.com', 'ann@example', 'ann@@example.com', 'a..b@example.com', 'ann@.com', 'an n@example.com', '.ann@example.com'])
      expect(tngIsEmail(a), a).toBe(false);
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngTagInput, FormsModule, ReactiveFormsModule, FormField],
  template: `
    <tng-tag-input id="ngm" [(ngModel)]="tags" type="email" [max]="4" (tagAdded)="added.push($event)" (tagRemoved)="removed.push($event)" (tagRejected)="rejected.push($event)" ariaLabel="Recipients" />
    <tng-tag-input id="rf" [formControl]="control" />
    <tng-tag-input id="sf" [formField]="f.tags" />
    <tng-tag-input id="strict" [(ngModel)]="strict" type="email" [keepInvalid]="false" (tagRejected)="rejected.push($event)" />
  `,
})
class Host {
  tags: string[] = [];
  strict: string[] = [];
  added: string[] = [];
  removed: string[] = [];
  rejected: TngTagRejection[] = [];
  control = new FormControl<string[]>(['x'], { nonNullable: true, validators: [tngTagsValidator({ type: 'email' })] });
  readonly model = signal({ tags: ['one'] });
  readonly f = form(this.model);
}

describe('TngTagInput', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const box = (fx: { nativeElement: HTMLElement }, id: string) => fx.nativeElement.querySelector(`#${id} input`) as HTMLInputElement;
  const chips = (fx: { nativeElement: HTMLElement }, id: string) => Array.from(fx.nativeElement.querySelectorAll(`#${id} .tng-tag-input__text`)).map((e) => e.textContent);
  async function type(fx: Awaited<ReturnType<typeof render>>, id: string, text: string) {
    const el = box(fx, id);
    el.value = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    fx.detectChanges();
    await fx.whenStable();
  }
  async function key(fx: Awaited<ReturnType<typeof render>>, el: HTMLElement, k: string) {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    fx.detectChanges();
    await fx.whenStable();
  }

  it('Enter turns the typed text into a chip and writes the ngModel', async () => {
    const fx = await render();
    await type(fx, 'ngm', 'ann@example.com');
    await key(fx, box(fx, 'ngm'), 'Enter');
    expect(chips(fx, 'ngm')).toEqual(['ann@example.com']);
    expect(fx.componentInstance.tags).toEqual(['ann@example.com']);
    expect(fx.componentInstance.added).toEqual(['ann@example.com']);
    expect(box(fx, 'ngm').value).toBe('');
  });

  it('a typed comma ends the chip, and several pieces in one go all become chips', async () => {
    const fx = await render();
    await type(fx, 'ngm', 'a@example.com,');
    expect(chips(fx, 'ngm')).toEqual(['a@example.com']);
    await type(fx, 'ngm', 'b@example.com, c@example.com;d@exam');
    expect(chips(fx, 'ngm')).toEqual(['a@example.com', 'b@example.com', 'c@example.com']);
    expect(box(fx, 'ngm').value).toBe('d@exam');
  });

  it('paste splits on separators and line breaks and removes duplicates', async () => {
    const fx = await render();
    const ev = new Event('paste', { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown };
    ev.clipboardData = { getData: () => 'a@example.com\nb@example.com, A@example.com\nc@example.com' };
    box(fx, 'ngm').dispatchEvent(ev);
    fx.detectChanges();
    await fx.whenStable();
    expect(ev.defaultPrevented).toBe(true);
    expect(chips(fx, 'ngm')).toEqual(['a@example.com', 'b@example.com', 'c@example.com']);
    expect(fx.componentInstance.rejected.map((r) => r.reason)).toEqual(['duplicate']);
  });

  it('a single pasted piece is left to the browser', async () => {
    const fx = await render();
    const ev = new Event('paste', { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown };
    ev.clipboardData = { getData: () => 'single' };
    box(fx, 'ngm').dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(false);
  });

  it('marks an invalid email chip with its reason and keeps it in the value', async () => {
    const fx = await render();
    await type(fx, 'ngm', 'not-an-email');
    await key(fx, box(fx, 'ngm'), 'Enter');
    const chip = fx.nativeElement.querySelector('#ngm .tng-tag-input__chip') as HTMLElement;
    expect(chip.classList.contains('tng-tag-input__chip--bad')).toBe(true);
    const reasonId = chip.getAttribute('aria-describedby')!;
    expect(fx.nativeElement.querySelector(`#${reasonId}`)?.textContent).toContain('valid email');
    expect(fx.componentInstance.tags).toEqual(['not-an-email']);
    expect((fx.nativeElement.querySelector('#ngm') as HTMLElement).classList.contains('tng-invalid')).toBe(true);
  });

  it('keepInvalid off refuses the text and reports it through tagRejected', async () => {
    const fx = await render();
    await type(fx, 'strict', 'nope');
    await key(fx, box(fx, 'strict'), 'Enter');
    expect(fx.componentInstance.strict).toEqual([]);
    expect(fx.componentInstance.rejected[0]).toMatchObject({ text: 'nope', reason: 'invalid' });
    expect(box(fx, 'strict').value).toBe('nope');
  });

  it('stops at max and reports the rest', async () => {
    const fx = await render();
    await type(fx, 'ngm', 'a@x.io, b@x.io, c@x.io, d@x.io, e@x.io,');
    expect(chips(fx, 'ngm').length).toBe(4);
    expect(fx.componentInstance.rejected.some((r) => r.reason === 'max')).toBe(true);
  });

  it('Backspace on an empty box focuses the last chip, a second Backspace removes it', async () => {
    const fx = await render();
    fx.nativeElement.appendChild(document.createElement('span'));
    document.body.appendChild(fx.nativeElement);
    await type(fx, 'ngm', 'a@example.com,');
    await type(fx, 'ngm', 'b@example.com,');
    await key(fx, box(fx, 'ngm'), 'Backspace');
    const last = fx.nativeElement.querySelectorAll('#ngm .tng-tag-input__chip')[1] as HTMLElement;
    expect(document.activeElement).toBe(last);
    await key(fx, last, 'Backspace');
    expect(chips(fx, 'ngm')).toEqual(['a@example.com']);
    expect(fx.componentInstance.removed).toEqual(['b@example.com']);
    fx.nativeElement.remove();
  });

  it('the remove button removes a chip', async () => {
    const fx = await render();
    await type(fx, 'ngm', 'a@example.com,');
    (fx.nativeElement.querySelector('#ngm .tng-tag-input__remove') as HTMLElement).click();
    fx.detectChanges();
    await fx.whenStable();
    expect(chips(fx, 'ngm')).toEqual([]);
  });

  it('follows a reactive control, its validator and disabled state', async () => {
    const fx = await render();
    const c = fx.componentInstance.control;
    expect(chips(fx, 'rf')).toEqual(['x']);
    expect(c.errors).toEqual({ tngTags: { invalid: ['x'] } });
    c.setValue(['a@example.com', 'b@example.com']);
    fx.detectChanges();
    await fx.whenStable();
    expect(chips(fx, 'rf')).toEqual(['a@example.com', 'b@example.com']);
    expect(c.errors).toBeNull();
    c.disable();
    fx.detectChanges();
    expect(box(fx, 'rf').disabled).toBe(true);
    expect(fx.nativeElement.querySelector('#rf .tng-tag-input__remove')).toBeNull();
  });

  it('works with Signal Forms', async () => {
    const fx = await render();
    expect(chips(fx, 'sf')).toEqual(['one']);
    await type(fx, 'sf', 'two');
    await key(fx, box(fx, 'sf'), 'Enter');
    expect(fx.componentInstance.model().tags).toEqual(['one', 'two']);
    fx.componentInstance.model.set({ tags: ['z'] });
    fx.detectChanges();
    await fx.whenStable();
    expect(chips(fx, 'sf')).toEqual(['z']);
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngTagInput, FormField],
  template: `<tng-tag-input id="bad" [formField]="f.tags" [pattern]="['(']" [validate]="boom" />`,
})
class BadHost {
  readonly model = signal({ tags: ['<img src=x onerror=alert(1)>', '__proto__'] });
  readonly f = form(this.model);
  boom = () => {
    throw new Error('x');
  };
}

describe('TngTagInput hostile configuration', () => {
  it('renders hostile text as text and survives an unusable pattern and a throwing validator', async () => {
    TestBed.configureTestingModule({ imports: [BadHost] });
    const fx = TestBed.createComponent(BadHost);
    fx.detectChanges();
    await fx.whenStable();
    const el = fx.nativeElement as HTMLElement;
    expect(el.querySelectorAll('img').length).toBe(0);
    expect(el.querySelectorAll('.tng-tag-input__text').length).toBe(2);
  });
});
