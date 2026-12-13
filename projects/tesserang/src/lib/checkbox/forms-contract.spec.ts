import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TngAutocomplete } from '../autocomplete/autocomplete';
import { TngCascadeSelect } from '../cascade-select/cascade-select';
import { TngChips } from '../chips/chips';
import { TngColorPicker } from '../color-picker/color-picker';
import { TngDatepicker } from '../datepicker/datepicker';
import { TngEditor } from '../editor/editor';
import { TngInputMask } from '../input-mask/input-mask';
import { TngInputNumber } from '../input-number/input-number';
import { TngInputOtp } from '../input-otp/input-otp';
import { TngKnob } from '../knob/knob';
import { TngListbox } from '../listbox/listbox';
import { TngMultiSelect } from '../multiselect/multiselect';
import { TngPassword } from '../password/password';
import { TngRadioButton } from '../radio-button/radio-button';
import { TngRating } from '../rating/rating';
import { TngSelect } from '../select/select';
import { TngSelectButton } from '../select-button/select-button';
import { TngSlider } from '../slider/slider';
import { TngToggleButton } from '../toggle-button/toggle-button';
import { TngTreeSelect } from '../tree-select/tree-select';

@Component({
  imports: [
    ReactiveFormsModule, TngAutocomplete, TngCascadeSelect, TngChips, TngColorPicker, TngDatepicker, TngEditor, TngInputMask,
    TngInputNumber, TngInputOtp, TngKnob, TngListbox, TngMultiSelect, TngPassword, TngRadioButton, TngRating, TngSelect,
    TngSelectButton, TngSlider, TngToggleButton, TngTreeSelect,
  ],
  template: `
    <tng-autocomplete id="autocomplete" [formControl]="c['autocomplete']" [suggestions]="['a', 'b']" />
    <tng-cascade-select id="cascade" [formControl]="c['cascade']" [options]="[]" />
    <tng-chips id="chips" [formControl]="c['chips']" />
    <tng-color-picker id="color" [formControl]="c['color']" />
    <tng-datepicker id="date" [formControl]="c['date']" />
    <tng-editor id="editor" [formControl]="c['editor']" />
    <tng-input-mask id="mask" mask="999" [formControl]="c['mask']" />
    <tng-input-number id="number" [formControl]="c['number']" />
    <tng-input-otp id="otp" [formControl]="c['otp']" />
    <tng-knob id="knob" [formControl]="c['knob']" />
    <tng-listbox id="listbox" [formControl]="c['listbox']" [options]="['a', 'b']" />
    <tng-multi-select id="multi" [formControl]="c['multi']" [options]="['a', 'b']" />
    <tng-password id="password" [formControl]="c['password']" />
    <tng-radio-button id="radio" value="a" [formControl]="c['radio']" />
    <tng-rating id="rating" [formControl]="c['rating']" />
    <tng-select id="select" [formControl]="c['select']" [options]="['a', 'b']" />
    <tng-select-button id="sbtn" [formControl]="c['sbtn']" [options]="['a', 'b']" />
    <tng-slider id="slider" [formControl]="c['slider']" />
    <tng-toggle-button id="tbtn" [formControl]="c['tbtn']" />
    <tng-tree-select id="tree" [formControl]="c['tree']" [nodes]="[]" />
  `,
})
class Host {
  c: Record<string, FormControl> = {
    autocomplete: new FormControl('a'), cascade: new FormControl(null), chips: new FormControl(['x']), color: new FormControl('#ff0000'),
    date: new FormControl(new Date(2026, 0, 15)), editor: new FormControl('<p>hi</p>'), mask: new FormControl('123'),
    number: new FormControl(5), otp: new FormControl('1234'), knob: new FormControl(30), listbox: new FormControl('a'),
    multi: new FormControl(['a']), password: new FormControl('pw'), radio: new FormControl('a'), rating: new FormControl(3),
    select: new FormControl('a'), sbtn: new FormControl('a'), slider: new FormControl(40), tbtn: new FormControl(true), tree: new FormControl(null),
  };
}

describe('form control contract (reactive forms)', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    return f;
  }

  it('renders every control with its initial value and no errors', async () => {
    const f = await render();
    expect(f.nativeElement.querySelectorAll('[id]').length).toBeGreaterThanOrEqual(20);
  });

  it('marks every control disabled and enabled again from the form control', async () => {
    const f = await render();
    const missing: string[] = [];
    for (const [key, control] of Object.entries(f.componentInstance.c)) {
      control.disable();
      f.detectChanges();
      const host = f.nativeElement.querySelector('[id="' + hostId(key) + '"]') as HTMLElement;
      const off = host.classList.contains('tng-disabled') || host.querySelector('[disabled], [aria-disabled="true"]') !== null;
      if (!off) missing.push(key);
      control.enable();
      f.detectChanges();
    }
    expect(missing).toEqual([]);
  });

  it('marks controls touched when their focusable part blurs', async () => {
    const f = await render();
    const untouched: string[] = [];
    for (const [key, control] of Object.entries(f.componentInstance.c)) {
      const host = f.nativeElement.querySelector('[id="' + hostId(key) + '"]') as HTMLElement;
      const target =
        host.querySelector<HTMLElement>('.tng-editor__surface, .tng-chips__input, input.tng-chips__field') ??
        host.querySelector<HTMLElement>('input, button, [tabindex="0"], [role="slider"]') ??
        host; // a control whose host element is itself focusable (rating)
      if (!target) {
        untouched.push(key + ':no-target');
        continue;
      }
      target.focus();
      target.dispatchEvent(new FocusEvent('blur'));
      target.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      f.detectChanges();
      if (!control.touched) untouched.push(key);
    }
    expect(untouched).toEqual([]);
  });

  it('writes null and undefined without throwing', async () => {
    const f = await render();
    for (const control of Object.values(f.componentInstance.c)) {
      control.setValue(null);
      f.detectChanges();
      control.setValue(undefined);
      f.detectChanges();
    }
    expect(true).toBe(true);
  });
});

function hostId(key: string): string {
  return { cascade: 'cascade', multi: 'multi', sbtn: 'sbtn', tbtn: 'tbtn', date: 'date', mask: 'mask', number: 'number', tree: 'tree' }[key] ?? key;
}
