import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngFieldset } from './fieldset';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngFieldset],
  template: `
    <tng-fieldset id="a" [legend]="legend()" [toggleable]="toggleable()" [(collapsed)]="collapsed" (toggled)="events.push($event.collapsed)">
      <span class="inner">Body text</span>
    </tng-fieldset>
    <tng-fieldset id="b" legend="Plain"><span legend class="custom">Extra</span>Content</tng-fieldset>
    <tng-fieldset id="c" legend="Second" [toggleable]="true">x</tng-fieldset>
    <tng-fieldset id="d" legend="Tog" [toggleable]="true"><span legend class="custom">ExtraT</span>Content</tng-fieldset>
  `,
})
class Host {
  legend = signal('Advanced');
  toggleable = signal(true);
  collapsed = signal(false);
  events: boolean[] = [];
}

describe('TngFieldset', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    const q = (sel: string) => fx.nativeElement.querySelector(sel) as HTMLElement | null;
    return { fx, q };
  }

  it('renders a native fieldset with the legend and projected body', async () => {
    const { q } = await render();
    expect(q('#a fieldset')).not.toBeNull();
    expect(q('#a legend')?.textContent).toContain('Advanced');
    expect(q('#a .inner')?.textContent).toBe('Body text');
  });

  it('toggleable renders a button with aria-expanded and aria-controls pointing at the body', async () => {
    const { q } = await render();
    const btn = q('#a button')!;
    expect(btn.getAttribute('type')).toBe('button');
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    const body = q('#a .tng-fieldset__body')!;
    expect(btn.getAttribute('aria-controls')).toBe(body.id);
    expect(body.id).toBeTruthy();
    expect(body.hasAttribute('hidden')).toBe(false);
  });

  it('two fieldsets get different body ids', async () => {
    const { q } = await render();
    expect(q('#a .tng-fieldset__body')!.id).not.toBe(q('#c .tng-fieldset__body')!.id);
  });

  it('clicking the legend collapses, updates the model, hides the body and fires toggled', async () => {
    const { fx, q } = await render();
    q('#a button')!.click();
    fx.detectChanges();
    expect(fx.componentInstance.collapsed()).toBe(true);
    expect(fx.componentInstance.events).toEqual([true]);
    expect(q('#a button')!.getAttribute('aria-expanded')).toBe('false');
    expect(q('#a .tng-fieldset__body')!.hasAttribute('hidden')).toBe(true);
    expect(q('#a')!.classList.contains('tng-fieldset--collapsed')).toBe(true);
    q('#a button')!.click();
    fx.detectChanges();
    expect(fx.componentInstance.collapsed()).toBe(false);
    expect(fx.componentInstance.events).toEqual([true, false]);
    expect(q('#a .tng-fieldset__body')!.hasAttribute('hidden')).toBe(false);
  });

  it('is a real button, so Enter and Space come from the browser (type=button, not a submit)', async () => {
    const { q } = await render();
    expect((q('#a button') as HTMLButtonElement).type).toBe('button');
  });

  it('an initial collapsed value hides the body from the start', async () => {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.componentInstance.collapsed.set(true);
    fx.detectChanges();
    await fx.whenStable();
    expect(fx.nativeElement.querySelector('#a .tng-fieldset__body').hasAttribute('hidden')).toBe(true);
  });

  it('setting the model from outside collapses without firing toggled', async () => {
    const { fx, q } = await render();
    fx.componentInstance.collapsed.set(true);
    fx.detectChanges();
    expect(q('#a .tng-fieldset__body')!.hasAttribute('hidden')).toBe(true);
    expect(fx.componentInstance.events).toEqual([]);
  });

  it('without toggleable there is no button and the title is plain text', async () => {
    const { fx, q } = await render();
    fx.componentInstance.toggleable.set(false);
    fx.detectChanges();
    expect(q('#a button')).toBeNull();
    expect(q('#a .tng-fieldset__title')?.textContent).toContain('Advanced');
  });

  it('a non-toggleable fieldset still honours collapsed set from code', async () => {
    const { fx, q } = await render();
    fx.componentInstance.toggleable.set(false);
    fx.componentInstance.collapsed.set(true);
    fx.detectChanges();
    expect(q('#a .tng-fieldset__body')!.hasAttribute('hidden')).toBe(true);
  });

  it('projects a custom legend next to the text', async () => {
    const { q } = await render();
    expect(q('#b legend')?.textContent).toContain('Plain');
    expect(q('#d legend')?.textContent).toContain('ExtraT');
    expect(q('#b legend')?.textContent).toContain('Extra');
  });

  it('an empty or changed legend renders without throwing', async () => {
    const { fx, q } = await render();
    fx.componentInstance.legend.set('');
    expect(() => fx.detectChanges()).not.toThrow();
    expect(q('#a button span')?.textContent).toBe('');
    fx.componentInstance.legend.set(null as never);
    expect(() => fx.detectChanges()).not.toThrow();
  });

  it('rapid repeated clicks end in the right state with one event per click', async () => {
    const { fx, q } = await render();
    for (let i = 0; i < 9; i++) q('#a button')!.click();
    fx.detectChanges();
    expect(fx.componentInstance.collapsed()).toBe(true);
    expect(fx.componentInstance.events.length).toBe(9);
  });

  it('the toggled event carries the original event', async () => {
    TestBed.configureTestingModule({ imports: [TngFieldset] });
    const fx = TestBed.createComponent(TngFieldset);
    fx.componentRef.setInput('toggleable', true);
    let got: { originalEvent: Event; collapsed: boolean } | null = null;
    fx.componentInstance.toggled.subscribe((e) => (got = e));
    fx.detectChanges();
    (fx.nativeElement.querySelector('button') as HTMLElement).click();
    expect(got!.originalEvent.type).toBe('click');
    expect(got!.collapsed).toBe(true);
  });
});
