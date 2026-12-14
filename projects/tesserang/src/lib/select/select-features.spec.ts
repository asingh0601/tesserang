import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { TngSelect } from './select';

@Component({
  imports: [TngSelect, FormsModule],
  template: `
    <tng-select
      [options]="options"
      optionLabel="name"
      optionValue="id"
      [loading]="loading()"
      [editable]="editable()"
      [checkmark]="checkmark()"
      ariaLabelledBy="lbl"
      [ngModel]="value()" (ngModelChange)="value.set($event)"
      (changed)="changes.push($event.value)"
    />
  `,
})
class Host {
  options = [
    { id: 1, name: 'One' },
    { id: 2, name: 'Two' },
  ];
  loading = signal(false);
  editable = signal(false);
  checkmark = signal(true);
  value = signal<unknown>(null);
  changes: unknown[] = [];
}

async function settle(f: ComponentFixture<unknown>) {
  f.detectChanges();
  await f.whenStable();
  await new Promise((r) => setTimeout(r));
  f.detectChanges();
}

describe('TngSelect extra features', () => {
  let f: ComponentFixture<Host>;
  let el: HTMLElement;
  beforeEach(async () => {
    f = TestBed.createComponent(Host);
    el = f.nativeElement.querySelector('tng-select');
    await settle(f);
  });

  it('shows a spinner and aria-busy while loading', async () => {
    expect(el.querySelector('.tng-select__spinner')).toBeNull();
    f.componentInstance.loading.set(true);
    await settle(f);
    expect(el.querySelector('.tng-select__spinner')).not.toBeNull();
    expect(el.querySelector('[role=combobox]')!.getAttribute('aria-busy')).toBe('true');
  });

  it('sets aria-labelledby', () => {
    expect(el.querySelector('[role=combobox]')!.getAttribute('aria-labelledby')).toBe('lbl');
  });

  it('adds tng-filled when it has a value', async () => {
    expect(el.classList.contains('tng-filled')).toBe(false);
    f.componentInstance.value.set(2);
    await settle(f);
    await settle(f);
    expect(el.classList.contains('tng-filled')).toBe(true);
  });

  it('hides the check mark when checkmark is off', async () => {
    f.componentInstance.value.set(1);
    f.componentInstance.checkmark.set(false);
    await settle(f);
    await settle(f);
    (el.querySelector('[role=combobox]') as HTMLElement).click();
    await settle(f);
    expect(document.querySelector('.tng-list-panel__option--selected')).not.toBeNull();
    expect(document.querySelector('.tng-list-panel__check')).toBeNull();
  });

  it('accepts a custom typed value when editable', async () => {
    f.componentInstance.editable.set(true);
    await settle(f);
    const input = el.querySelector('input.tng-select__label') as HTMLInputElement;
    expect(input).not.toBeNull();
    input.value = 'Custom';
    input.dispatchEvent(new Event('input'));
    await settle(f);
    expect(f.componentInstance.value()).toBe('Custom');
    input.value = 'two';
    input.dispatchEvent(new Event('input'));
    await settle(f);
    expect(f.componentInstance.value()).toBe(2);
    expect(f.componentInstance.changes).toEqual(['Custom', 2]);
  });
});
