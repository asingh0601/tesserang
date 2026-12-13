import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngContrastChecker, TngContrastResult } from './contrast-checker';

@Component({
  imports: [TngContrastChecker],
  template: `<tng-contrast-checker [(foreground)]="fg" [(background)]="bg" [suggestLevel]="level()" (changed)="events.push($event)" />`,
})
class Host {
  fg = signal('#000000');
  bg = signal('#ffffff');
  level = signal<'aa' | 'aaa' | 'aa-large' | 'ui'>('aa');
  events: TngContrastResult[] = [];
}

describe('TngContrastChecker', () => {
  async function render() {
    const f = TestBed.configureTestingModule({ imports: [Host] }).createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const settle = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  const type = async (f: any, id: string, value: string) => {
    const input = f.nativeElement.querySelector(`input[id$="-${id}"]`) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle(f);
  };
  const text = (f: any, sel: string) => (f.nativeElement.querySelector(sel) as HTMLElement | null)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  it('shows 21:1 and every level passing for black on white', async () => {
    const f = await render();
    expect(text(f, '.tng-contrast__ratio')).toBe('21.00:1');
    expect(f.nativeElement.querySelectorAll('.tng-contrast__badge--pass').length).toBe(5);
    expect(f.nativeElement.querySelectorAll('.tng-contrast__badge--fail').length).toBe(0);
    expect(text(f, '.tng-contrast__verdict')).toContain('passes AAA');
    expect(text(f, '.tng-contrast__suggest')).toContain('already reaches');
  });

  it('updates live when a colour is typed, with named and hsl colours', async () => {
    const f = await render();
    await type(f, 'fg', 'hsl(0 0% 46.3%)');
    expect(f.componentInstance.fg()).toBe('hsl(0 0% 46.3%)');
    expect(text(f, '.tng-contrast__ratio')).toBe('4.54:1');
    await type(f, 'bg', 'white');
    expect(text(f, '.tng-contrast__ratio')).toBe('4.54:1');
    expect(f.nativeElement.querySelectorAll('.tng-contrast__badge--fail').length).toBe(1);
  });

  it('shows an invalid message and no ratio for text that is not a colour, then recovers', async () => {
    const f = await render();
    await type(f, 'fg', 'nonsense');
    expect(text(f, '.tng-contrast__error')).toContain('Not a colour');
    expect(text(f, '.tng-contrast__ratio')).toBe('-');
    const input = f.nativeElement.querySelector('input[id$="-fg"]') as HTMLInputElement;
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBeTruthy();
    expect(f.nativeElement.querySelector('.tng-contrast__suggest')).toBeNull();
    await type(f, 'fg', '#333');
    expect(f.nativeElement.querySelector('.tng-contrast__error')).toBeNull();
    expect(text(f, '.tng-contrast__ratio')).not.toBe('-');
  });

  it('offers suggestions that pass when the pair fails, and applies one on click', async () => {
    const f = await render();
    await type(f, 'fg', '#999999');
    expect(text(f, '.tng-contrast__ratio')).toBe('2.84:1');
    const buttons = f.nativeElement.querySelectorAll('.tng-contrast__suggestion') as NodeListOf<HTMLButtonElement>;
    expect(buttons.length).toBeGreaterThan(0);
    buttons[0].click();
    await settle(f);
    expect(f.componentInstance.fg() === '#999999' && f.componentInstance.bg() === '#ffffff').toBe(false);
    expect(parseFloat(text(f, '.tng-contrast__ratio'))).toBeGreaterThanOrEqual(4.5);
  });

  it('aims suggestions at the chosen level', async () => {
    const f = await render();
    await type(f, 'fg', '#767676');
    expect(f.nativeElement.querySelectorAll('.tng-contrast__suggestion').length).toBe(0);
    f.componentInstance.level.set('aaa');
    await settle(f);
    expect(f.nativeElement.querySelectorAll('.tng-contrast__suggestion').length).toBeGreaterThan(0);
    expect(text(f, '.tng-contrast__suggest .tng-contrast__heading')).toContain('7:1');
  });

  it('swaps the colours', async () => {
    const f = await render();
    (f.nativeElement.querySelector('.tng-contrast__swap') as HTMLButtonElement).click();
    await settle(f);
    expect(f.componentInstance.fg()).toBe('#ffffff');
    expect(f.componentInstance.bg()).toBe('#000000');
  });

  it('shows the backdrop field and a note when a colour is transparent, and composites on it', async () => {
    const f = await render();
    expect(f.nativeElement.querySelector('input[id$="-bd"]')).toBeNull();
    await type(f, 'fg', 'rgba(0,0,0,0.5)');
    expect(f.nativeElement.querySelector('input[id$="-bd"]')).not.toBeNull();
    expect(text(f, '.tng-contrast__preview-wrap .tng-contrast__hint')).toContain('transparent');
    expect(text(f, '.tng-contrast__ratio')).toBe('3.94:1');
  });

  it('emits changed with the ratio and levels, but not for the first render', async () => {
    const f = await render();
    expect(f.componentInstance.events.length).toBe(0);
    await type(f, 'fg', '#767676');
    const last = f.componentInstance.events.at(-1)!;
    expect(last.foreground).toBe('#767676');
    expect(last.ratio).toBeCloseTo(4.54, 2);
    expect(last.levels.aaNormal).toBe(true);
    expect(last.levels.aaaNormal).toBe(false);
  });

  it('labels can be replaced', async () => {
    const f = TestBed.configureTestingModule({ imports: [TngContrastChecker] }).createComponent(TngContrastChecker);
    f.componentRef.setInput('labels', { foreground: 'Couleur du texte', pass: 'Reussi' });
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).textContent).toContain('Couleur du texte');
    expect((f.nativeElement as HTMLElement).textContent).toContain('Reussi');
    expect((f.nativeElement as HTMLElement).textContent).toContain('Background colour');
  });
});
