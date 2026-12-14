import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { TngI18n } from '../i18n/i18n';
import { TngInputText } from '../input-text/input-text';
import { TngMultiSelect } from '../multiselect/multiselect';
import { TngSelect } from './select';

@Component({
  imports: [TngSelect, TngMultiSelect, FormsModule],
  template: `
    <tng-select
      id="a"
      [options]="options"
      [optionLabelFn]="labelFn"
      [selectedLabelFn]="selFn"
      optionValue="code"
      [ngModel]="value()"
      (ngModelChange)="value.set($event)"
    />
    <tng-select id="b" [options]="codes" [optionLabelPrefix]="prefix()" [ngModel]="'draft'" />
    <tng-multi-select id="c" [options]="options" [optionLabelFn]="labelFn" optionValue="code" [ngModel]="['us']" />
  `,
})
class Host {
  options = [
    { code: 'us', dial: '+1', name: 'United States' },
    { code: 'in', dial: '+91', name: 'India' },
  ];
  codes = ['draft', 'sent'];
  prefix = signal('status.');
  value = signal<unknown>('us');
  labelFn = (o: unknown) => `${(o as { dial: string }).dial} (${(o as { name: string }).name})`;
  selFn = (o: unknown) => (o as { dial: string }).dial;
}

async function settle(f: ComponentFixture<unknown>) {
  f.detectChanges();
  await f.whenStable();
  await new Promise((r) => setTimeout(r));
  f.detectChanges();
}

describe('select family option labels', () => {
  let f: ComponentFixture<Host>;
  let root: HTMLElement;
  beforeEach(async () => {
    f = TestBed.createComponent(Host);
    root = f.nativeElement;
    TestBed.inject(TngI18n).addMessages('en', { status: { draft: 'Draft copy' } });
    await settle(f);
  });

  it('shows selectedLabelFn in the closed field and optionLabelFn in the list', async () => {
    const field = root.querySelector('#a [role=combobox]') as HTMLElement;
    expect(field.textContent!.trim()).toBe('+1');
    field.click();
    await settle(f);
    const opts = Array.from(document.querySelectorAll('.tng-list-panel__option')).map((o) => o.textContent!.trim());
    expect(opts).toEqual(['+1 (United States)', '+91 (India)']);
  });

  it('looks the label up with optionLabelPrefix and falls back to the plain label', async () => {
    expect((root.querySelector('#b [role=combobox]') as HTMLElement).textContent!.trim()).toBe('Draft copy');
    (root.querySelector('#b [role=combobox]') as HTMLElement).click();
    await settle(f);
    const opts = Array.from(document.querySelectorAll('.tng-list-panel__option')).map((o) => o.textContent!.trim());
    expect(opts).toEqual(['Draft copy', 'sent']);
  });

  it('applies optionLabelFn to the multi select chips', () => {
    expect(root.querySelector('#c')!.textContent).toContain('+1 (United States)');
  });
});

@Component({
  imports: [TngSelect, TngMultiSelect, TngInputText],
  template: `
    <input tngInputText id="i" [valid]="ok()" [invalid]="bad()" />
    <tng-select id="s" [options]="[]" [valid]="ok()" [invalid]="bad()" />
    <tng-multi-select id="m" [options]="[]" [valid]="ok()" />
  `,
})
class ValidHost {
  ok = signal(true);
  bad = signal(false);
}

describe('valid state', () => {
  it('adds tng-valid, and invalid wins', async () => {
    const f = TestBed.createComponent(ValidHost);
    await settle(f);
    const el: HTMLElement = f.nativeElement;
    for (const id of ['i', 's', 'm']) expect(el.querySelector('#' + id)!.classList.contains('tng-valid')).toBe(true);
    f.componentInstance.bad.set(true);
    await settle(f);
    for (const id of ['i', 's']) {
      expect(el.querySelector('#' + id)!.classList.contains('tng-valid')).toBe(false);
      expect(el.querySelector('#' + id)!.classList.contains('tng-invalid')).toBe(true);
    }
  });
});
