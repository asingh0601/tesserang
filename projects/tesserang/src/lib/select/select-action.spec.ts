import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TngSelect } from './select';

@Component({
  imports: [TngSelect, ReactiveFormsModule],
  template: `
    <tng-select id="a" editable [options]="options" optionLabel="name" optionValue="id" autocomplete="address-level1" showClear emptyValue="" [formControl]="text" />
    <tng-select id="b" [options]="options" optionLabel="name" optionValue="id" resetAfterSelect [formControl]="action" (changed)="picked.push($event.value)" />
  `,
})
class Host {
  options = [
    { id: 1, name: 'One' },
    { id: 2, name: 'Two' },
  ];
  text = new FormControl<unknown>(1);
  action = new FormControl<unknown>(null);
  picked: unknown[] = [];
}

async function settle(f: ComponentFixture<unknown>) {
  f.detectChanges();
  await f.whenStable();
  await new Promise((r) => setTimeout(r));
  f.detectChanges();
}

describe('TngSelect autocomplete, emptyValue and resetAfterSelect', () => {
  let f: ComponentFixture<Host>;
  let root: HTMLElement;
  beforeEach(async () => {
    f = TestBed.createComponent(Host);
    root = f.nativeElement;
    await settle(f);
  });

  it('passes the autocomplete attribute to the field', () => {
    expect(root.querySelector('#a [role=combobox]')!.getAttribute('autocomplete')).toBe('address-level1');
  });

  it('clearing writes the emptyValue', async () => {
    const clear = root.querySelector<HTMLElement>('#a .tng-select__clear');
    expect(clear).not.toBeNull();
    clear!.click();
    await settle(f);
    expect(f.componentInstance.text.value).toBe('');
  });

  it('resetAfterSelect announces the pick and shows nothing again', async () => {
    (root.querySelector('#b [role=combobox]') as HTMLElement).click();
    await settle(f);
    const opt = document.querySelectorAll<HTMLElement>('[role=option]')[1];
    opt.click();
    await settle(f);
    expect(f.componentInstance.picked).toEqual([2]);
    expect(f.componentInstance.action.value).toBeNull();
    expect(root.querySelector('#b')!.classList.contains('tng-filled')).toBe(false);
  });
});
