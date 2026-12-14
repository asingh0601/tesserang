import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { TngTab, TngTabContent, TngTabs } from './tabs/tabs';
import { TngSelectButton } from './select-button/select-button';
import { TngCheckbox } from './checkbox/checkbox';
import { TngToggleSwitch } from './toggle-switch/toggle-switch';
import { TngInputText } from './input-text/input-text';

let built = 0;
@Component({ selector: 'probe-b', template: 'probe' })
class Probe {
  constructor() {
    built++;
  }
}

type View = 'a' | 'b' | 'c';
@Component({
  imports: [TngTabs, TngTab, TngTabContent, Probe, FormsModule, TngSelectButton, TngCheckbox, TngToggleSwitch, TngInputText],
  template: `
    <tng-tabs id="lazy" [(value)]="v">
      <tng-tab value="a" label="A">A body</tng-tab>
      <tng-tab value="b" label="B"><ng-template tngTabContent><probe-b /></ng-template></tng-tab>
    </tng-tabs>
    <tng-tabs id="keep" [(value)]="k" keepAlive>
      <tng-tab value="x" label="X"><input id="kx" /></tng-tab>
      <tng-tab value="y" label="Y">Y body</tng-tab>
    </tng-tabs>
    <tng-tabs id="strip" [(value)]="v" hidePanels>
      <tng-tab value="a" label="A">hidden</tng-tab>
      <tng-tab value="b" label="B">hidden</tng-tab>
    </tng-tabs>
    <tng-select-button id="sb" [options]="opts" optionLabel="label" optionValue="v" optionBadge="n" optionIcon="i" overflow="wrap" />
    <tng-select-button id="sb2" [options]="opts" optionLabel="label" optionValue="v" overflow="scroll" />
    <tng-checkbox id="cb" [binary]="true" size="lg" tone="success" />
    <tng-toggle-switch id="ts" label="Alerts" hint="Send e-mails" />
    <textarea id="ta" tngInputText></textarea>
  `,
})
class Host {
  v = signal<View | undefined>('a');
  k = signal<'x' | 'y' | undefined>('x');
  opts = [{ label: 'Open', v: 1, n: 3, i: 'check' }, { label: 'Closed', v: 2 }];
}

describe('B5 batch 2', () => {
  function make() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    return f;
  }
  const q = (f: ReturnType<typeof make>, s: string) => f.nativeElement.querySelector(s) as HTMLElement | null;
  const tab = (f: ReturnType<typeof make>, id: string, i: number) => f.nativeElement.querySelectorAll(`#${id} [role=tab]`)[i] as HTMLElement;

  it('lazy tab content is built only when the tab opens', () => {
    built = 0;
    const f = make();
    expect(built).toBe(0);
    tab(f, 'lazy', 1).click();
    f.detectChanges();
    expect(built).toBe(1);
    expect(q(f, '#lazy [role=tabpanel]')?.textContent).toContain('probe');
  });
  it('keepAlive keeps typed input in a hidden panel', () => {
    const f = make();
    const input = q(f, '#kx') as HTMLInputElement;
    input.value = 'typed';
    tab(f, 'keep', 1).click();
    f.detectChanges();
    const panels = f.nativeElement.querySelectorAll('#keep [role=tabpanel]');
    expect(panels.length).toBe(2);
    expect((panels[0] as HTMLElement).hidden).toBe(true);
    expect((q(f, '#kx') as HTMLInputElement).value).toBe('typed');
  });
  it('hidePanels draws only the strip and still sets the value', () => {
    const f = make();
    expect(q(f, '#strip [role=tabpanel]')).toBeNull();
    tab(f, 'strip', 1).click();
    f.detectChanges();
    expect(f.componentInstance.v()).toBe('b');
  });
  it('select button: badge, icon, name with count, wrap and scroll', () => {
    const f = make();
    const btn = q(f, '#sb button') as HTMLElement;
    expect(btn.querySelector('.tng-select-button__badge')?.textContent).toBe('3');
    expect(btn.getAttribute('aria-label')).toBe('Open, 3');
    expect(btn.querySelector('.tng-icon, tng-icon')).not.toBeNull();
    expect(q(f, '#sb')!.className).toContain('tng-select-button--wrap');
    expect(q(f, '#sb2')!.className).toContain('tng-select-button--scroll');
  });
  it('checkbox size and tone, switch label and hint, textarea directive', () => {
    const f = make();
    expect(q(f, '#cb')!.className).toContain('tng-checkbox--lg');
    expect(q(f, '#cb')!.className).toContain('tng-checkbox--tone-success');
    expect(q(f, '#ts .tng-switch__label')!.textContent).toBe('Alerts');
    expect(q(f, '#ts .tng-switch__hint')!.textContent).toBe('Send e-mails');
    expect(q(f, '#ts input')!.getAttribute('aria-label')).toBe('Alerts');
    expect(q(f, '#ta')!.className).toContain('tng-inputtext');
    expect(q(f, '#ta')!.className).toContain('tng-textarea');
  });
});
