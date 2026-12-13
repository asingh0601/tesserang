import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngIftaLabel } from './ifta-label';
import { TngInputText } from '../input-text/input-text';
import { TngSelect } from '../select/select';

@Component({
  imports: [TngIftaLabel, TngInputText, TngSelect],
  template: `
    <tng-ifta-label id="a" label="Email"><input tngInputText type="email" /></tng-ifta-label>
    <tng-ifta-label id="b" label="Country"><tng-select [options]="['India', 'Spain']" /></tng-ifta-label>
    <tng-ifta-label id="c"><textarea id="bio"></textarea><label>Bio</label></tng-ifta-label>
  `,
})
class Host {}

describe('TngIftaLabel', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    await new Promise((r) => setTimeout(r));
    f.detectChanges();
    return f;
  }

  it('renders the label and points it at a native control', async () => {
    const f = await render();
    const root = f.nativeElement.querySelector('#a') as HTMLElement;
    const label = root.querySelector('label') as HTMLLabelElement;
    const input = root.querySelector('input') as HTMLInputElement;
    expect(label.textContent?.trim()).toBe('Email');
    expect(input.id).toBeTruthy();
    expect(label.htmlFor).toBe(input.id);
    expect(input.labels?.[0]).toBe(label);
  });

  it('names a custom control through aria-labelledby', async () => {
    const f = await render();
    const root = f.nativeElement.querySelector('#b') as HTMLElement;
    const label = root.querySelector('label') as HTMLLabelElement;
    const combo = root.querySelector('[role=combobox]') as HTMLElement;
    expect(label.id).toBeTruthy();
    expect(combo.getAttribute('aria-labelledby')).toContain(label.id);
  });

  it('wires a projected label to its control', async () => {
    const f = await render();
    const root = f.nativeElement.querySelector('#c') as HTMLElement;
    const label = root.querySelector('label') as HTMLLabelElement;
    expect(label.htmlFor).toBe('bio');
  });
});
