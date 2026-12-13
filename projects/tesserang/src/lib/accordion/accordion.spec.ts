import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngAccordion, TngAccordionKey, TngAccordionPanel } from './accordion';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngAccordion, TngAccordionPanel],
  template: `
    <tng-accordion [(value)]="open" [multiple]="multiple()" (toggled)="events.push($event)">
      <tng-accordion-panel value="a" header="Alpha"><p id="pa">A body</p></tng-accordion-panel>
      <tng-accordion-panel [value]="2" header="Beta"><span tngAccordionHeader id="extra">!</span>B body</tng-accordion-panel>
      <tng-accordion-panel value="c" header="Gamma" [disabled]="true">C body</tng-accordion-panel>
      <tng-accordion-panel value="a" header="Dup of alpha">dup</tng-accordion-panel>
    </tng-accordion>
  `,
})
class Host {
  open = signal<TngAccordionKey[]>([]);
  multiple = signal(false);
  events: { value: TngAccordionKey; open: boolean }[] = [];
}

describe('TngAccordion', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const buttons = (fx: { nativeElement: HTMLElement }) => Array.from(fx.nativeElement.querySelectorAll<HTMLButtonElement>('.tng-accordion-panel__header'));
  const panels = (fx: { nativeElement: HTMLElement }) => Array.from(fx.nativeElement.querySelectorAll<HTMLElement>('tng-accordion-panel'));
  async function click(fx: Awaited<ReturnType<typeof render>>, i: number) {
    buttons(fx)[i].click();
    fx.detectChanges();
    await fx.whenStable();
  }

  it('renders all panels closed by default with header text and the host classes', async () => {
    const fx = await render();
    expect(fx.nativeElement.querySelector('tng-accordion')!.classList.contains('tng-accordion')).toBe(true);
    expect(buttons(fx).map((b) => b.textContent!.trim().replace(/\s+/g, ' '))).toEqual(['Alpha', 'Beta!', 'Gamma', 'Dup of alpha']);
    expect(buttons(fx).every((b) => b.getAttribute('aria-expanded') === 'false')).toBe(true);
    expect(panels(fx).some((p) => p.classList.contains('tng-accordion-panel--open'))).toBe(false);
  });

  it('wires header and body with ids, aria-controls, aria-labelledby and a region role', async () => {
    const fx = await render();
    const b = buttons(fx)[0];
    const body = (fx.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${b.getAttribute('aria-controls')}`)!;
    expect(body.getAttribute('role')).toBe('region');
    expect(body.getAttribute('aria-labelledby')).toBe(b.id);
    expect(b.closest('h3')).not.toBeNull();
    const ids = buttons(fx).map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('single mode: opening one panel closes the previous one and emits toggled', async () => {
    const fx = await render();
    await click(fx, 0);
    expect(fx.componentInstance.open()).toEqual(['a']);
    expect(buttons(fx)[0].getAttribute('aria-expanded')).toBe('true');
    expect(panels(fx)[0].classList.contains('tng-accordion-panel--open')).toBe(true);
    await click(fx, 1);
    expect(fx.componentInstance.open()).toEqual([2]);
    expect(buttons(fx)[0].getAttribute('aria-expanded')).toBe('false');
    expect(buttons(fx)[1].getAttribute('aria-expanded')).toBe('true');
    expect(fx.componentInstance.events).toEqual([
      { value: 'a', open: true },
      { value: 2, open: true },
    ]);
  });

  it('clicking an open panel closes it', async () => {
    const fx = await render();
    await click(fx, 0);
    await click(fx, 0);
    expect(fx.componentInstance.open()).toEqual([]);
    expect(fx.componentInstance.events.at(-1)).toEqual({ value: 'a', open: false });
  });

  it('multiple mode keeps several panels open', async () => {
    const fx = await render();
    fx.componentInstance.multiple.set(true);
    fx.detectChanges();
    await click(fx, 0);
    await click(fx, 1);
    expect(fx.componentInstance.open()).toEqual(['a', 2]);
    await click(fx, 0);
    expect(fx.componentInstance.open()).toEqual([2]);
  });

  it('a disabled panel has a disabled button, the disabled class and cannot be toggled', async () => {
    const fx = await render();
    expect(buttons(fx)[2].disabled).toBe(true);
    expect(panels(fx)[2].classList.contains('tng-disabled')).toBe(true);
    await click(fx, 2);
    expect(fx.componentInstance.open()).toEqual([]);
    expect(fx.componentInstance.events).toEqual([]);
  });

  it('the value can be driven from outside, including unknown keys and an initial value', async () => {
    const fx = await render();
    fx.componentInstance.open.set(['zzz', 2]);
    fx.detectChanges();
    await fx.whenStable();
    expect(buttons(fx).map((b) => b.getAttribute('aria-expanded'))).toEqual(['false', 'true', 'false', 'false']);
  });

  it('duplicate panel keys open together (the key is the identity)', async () => {
    const fx = await render();
    await click(fx, 3);
    expect(buttons(fx)[0].getAttribute('aria-expanded')).toBe('true');
    expect(buttons(fx)[3].getAttribute('aria-expanded')).toBe('true');
  });

  it('numeric and string keys are distinct', async () => {
    const fx = await render();
    fx.componentInstance.open.set(['2']);
    fx.detectChanges();
    await fx.whenStable();
    expect(buttons(fx)[1].getAttribute('aria-expanded')).toBe('false');
  });

  it('rapid repeated clicks end in a consistent state and emit once per click', async () => {
    const fx = await render();
    for (let i = 0; i < 7; i++) buttons(fx)[0].click();
    fx.detectChanges();
    await fx.whenStable();
    expect(fx.componentInstance.events.length).toBe(7);
    expect(fx.componentInstance.open()).toEqual(['a']);
  });

  it('the toggle works without a bound value (uncontrolled)', async () => {
    @Component({
      changeDetection: ChangeDetectionStrategy.Default,
      imports: [TngAccordion, TngAccordionPanel],
      template: `<tng-accordion><tng-accordion-panel value="x" header="X">body</tng-accordion-panel></tng-accordion>`,
    })
    class Plain {}
    TestBed.configureTestingModule({ imports: [Plain] });
    const fx = TestBed.createComponent(Plain);
    fx.detectChanges();
    const btn = fx.nativeElement.querySelector('button') as HTMLButtonElement;
    btn.click();
    fx.detectChanges();
    await fx.whenStable();
    expect(btn.getAttribute('aria-expanded')).toBe('true');
  });

  it('an empty header renders an empty but valid button', async () => {
    @Component({
      changeDetection: ChangeDetectionStrategy.Default,
      imports: [TngAccordion, TngAccordionPanel],
      template: `<tng-accordion><tng-accordion-panel value="x">body</tng-accordion-panel></tng-accordion>`,
    })
    class NoHeader {}
    TestBed.configureTestingModule({ imports: [NoHeader] });
    const fx = TestBed.createComponent(NoHeader);
    fx.detectChanges();
    expect(fx.nativeElement.querySelector('button').textContent.trim()).toBe('');
  });

  it('isOpen and toggle are usable directly and survive destroy', async () => {
    const fx = await render();
    const acc = fx.debugElement.children[0].componentInstance as TngAccordion;
    acc.toggle('q');
    expect(acc.isOpen('q')).toBe(true);
    fx.destroy();
    expect(() => acc.toggle('q')).not.toThrow();
  });
});
