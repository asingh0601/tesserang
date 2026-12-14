import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { TngChoiceCards } from './choice-card/choice-card';
import { TngClearable } from './clearable/clearable';
import { TngInputText } from './input-text/input-text';

@Component({
  imports: [TngChoiceCards, TngClearable, TngInputText, FormsModule],
  template: `
    <tng-choice-cards id="c" [(ngModel)]="plan" [options]="plans" ariaLabel="Plan" />
    <tng-choice-cards id="m" [(ngModel)]="many" [options]="plans" multiple />
    <tng-clearable id="cl"><input id="in" tngInputText [(ngModel)]="q" /></tng-clearable>
  `,
})
class Host {
  plan: string | null = 'a';
  many: string[] = [];
  q = 'hello';
  plans = [{ value: 'a', label: 'Free', meta: '$0' }, { value: 'b', label: 'Pro', description: 'More', icon: 'check' }, { value: 'c', label: 'Off', disabled: true }];
}

describe('choice cards and clearable', () => {
  async function make() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }
  it('radio mode selects one and writes the model', async () => {
    const f = await make();
    const inputs = f.nativeElement.querySelectorAll('#c input') as NodeListOf<HTMLInputElement>;
    expect(inputs[0].checked).toBe(true);
    inputs[1].checked = true;
    inputs[1].dispatchEvent(new Event('change'));
    f.detectChanges();
    expect(f.componentInstance.plan).toBe('b');
    expect(f.nativeElement.querySelectorAll('#c .tng-choice--on').length).toBe(1);
    expect(inputs[2].disabled).toBe(true);
    expect(f.nativeElement.querySelector('#c').getAttribute('role')).toBe('radiogroup');
  });
  it('multiple mode collects an array', async () => {
    const f = await make();
    for (const i of [0, 1]) {
      const el = f.nativeElement.querySelectorAll('#m input')[i] as HTMLInputElement;
      el.checked = true;
      el.dispatchEvent(new Event('change'));
    }
    expect(f.componentInstance.many).toEqual(['a', 'b']);
  });
  it('clearable shows a button that empties the model', async () => {
    const f = await make();
    await new Promise((r) => setTimeout(r, 20));
    f.detectChanges();
    const btn = f.nativeElement.querySelector('#cl .tng-clearable__btn') as HTMLButtonElement | null;
    expect(btn).not.toBeNull();
    btn!.click();
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.q).toBe('');
    expect(f.nativeElement.querySelector('#cl .tng-clearable__btn')).toBeNull();
  });
});
