import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngInplace } from './inplace';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngInplace],
  template: `
    <tng-inplace
      id="p"
      [(active)]="active"
      [disabled]="disabled()"
      [closable]="closable()"
      [closeLabel]="closeLabel()"
      [ariaLabel]="label()"
      (activated)="log.push('activated')"
      (deactivated)="log.push('deactivated')"
    >
      <span display id="disp">Click to edit</span>
      <input content id="field" value="hello" />
    </tng-inplace>
    <tng-inplace id="plain">
      <span display>Only display</span>
      <span content id="nofocus">Only content</span>
    </tng-inplace>
    <button id="outside">x</button>
  `,
})
class Host {
  readonly active = signal(false);
  readonly disabled = signal(false);
  readonly closable = signal(false);
  readonly closeLabel = signal('Close');
  readonly label = signal<string | undefined>(undefined);
  log: string[] = [];
}

describe('TngInplace', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const display = (fx: Fx, id = 'p') => fx.nativeElement.querySelector(`#${id} .tng-inplace__display`) as HTMLElement | null;
  const content = (fx: Fx, id = 'p') => fx.nativeElement.querySelector(`#${id} .tng-inplace__content`) as HTMLElement | null;
  const key = (el: HTMLElement, k: string) => {
    const e = new KeyboardEvent('keydown', { key: k, cancelable: true, bubbles: true });
    el.dispatchEvent(e);
    return e;
  };
  async function settle(fx: Fx) {
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
  }

  it('smoke: shows the display content as a button', async () => {
    const fx = await render();
    const d = display(fx)!;
    expect(d.textContent).toContain('Click to edit');
    expect(d.getAttribute('role')).toBe('button');
    expect(d.getAttribute('tabindex')).toBe('0');
    expect(d.hasAttribute('aria-label')).toBe(false);
    expect(content(fx)).toBeNull();
    expect(fx.nativeElement.querySelector('#field')).toBeNull();
  });

  it('ariaLabel names the trigger', async () => {
    const fx = await render();
    fx.componentInstance.label.set('Edit title');
    fx.detectChanges();
    expect(display(fx)!.getAttribute('aria-label')).toBe('Edit title');
  });

  it('click activates, swaps content, emits, updates the model and focuses the editable control', async () => {
    const fx = await render();
    display(fx)!.click();
    await settle(fx);
    expect(fx.componentInstance.active()).toBe(true);
    expect(fx.componentInstance.log).toEqual(['activated']);
    expect(display(fx)).toBeNull();
    expect(fx.nativeElement.querySelector('#field')).toBeTruthy();
    expect(document.activeElement).toBe(fx.nativeElement.querySelector('#field'));
  });

  it('Enter and Space activate and are prevented from scrolling', async () => {
    const fx = await render();
    expect(key(display(fx)!, 'Enter').defaultPrevented).toBe(true);
    await settle(fx);
    expect(fx.componentInstance.active()).toBe(true);
    fx.componentInstance.active.set(false);
    await settle(fx);
    expect(key(display(fx)!, ' ').defaultPrevented).toBe(true);
    await settle(fx);
    expect(fx.componentInstance.active()).toBe(true);
  });

  it('other keys do nothing', async () => {
    const fx = await render();
    key(display(fx)!, 'a');
    key(display(fx)!, 'Escape');
    expect(fx.componentInstance.active()).toBe(false);
  });

  it('Escape in the content deactivates, emits and returns focus to the display', async () => {
    const fx = await render();
    display(fx)!.click();
    await settle(fx);
    key(fx.nativeElement.querySelector('#field'), 'Escape');
    await settle(fx);
    expect(fx.componentInstance.active()).toBe(false);
    expect(fx.componentInstance.log).toEqual(['activated', 'deactivated']);
    expect(document.activeElement).toBe(display(fx));
  });

  it('closable shows a labelled close button that deactivates', async () => {
    const fx = await render();
    fx.componentInstance.closable.set(true);
    fx.componentInstance.closeLabel.set('Done');
    fx.detectChanges();
    display(fx)!.click();
    await settle(fx);
    const b = fx.nativeElement.querySelector('.tng-inplace__close') as HTMLButtonElement;
    expect(b.getAttribute('aria-label')).toBe('Done');
    expect(b.type).toBe('button');
    b.click();
    await settle(fx);
    expect(fx.componentInstance.active()).toBe(false);
    expect(fx.componentInstance.log).toEqual(['activated', 'deactivated']);
  });

  it('without closable there is no close button', async () => {
    const fx = await render();
    display(fx)!.click();
    await settle(fx);
    expect(fx.nativeElement.querySelector('.tng-inplace__close')).toBeNull();
  });

  it('disabled: no button role, no tab stop, ignores click and keys', async () => {
    const fx = await render();
    fx.componentInstance.disabled.set(true);
    fx.detectChanges();
    const d = display(fx)!;
    expect(d.hasAttribute('role')).toBe(false);
    expect(d.hasAttribute('tabindex')).toBe(false);
    expect(d.classList.contains('tng-disabled')).toBe(true);
    d.click();
    key(d, 'Enter');
    key(d, ' ');
    await settle(fx);
    expect(fx.componentInstance.active()).toBe(false);
    expect(fx.componentInstance.log).toEqual([]);
  });

  it('active can be driven from outside and activation by model does not emit', async () => {
    const fx = await render();
    fx.componentInstance.active.set(true);
    await settle(fx);
    expect(fx.nativeElement.querySelector('#field')).toBeTruthy();
    expect(fx.componentInstance.log).toEqual([]);
    fx.componentInstance.active.set(false);
    await settle(fx);
    expect(display(fx)).toBeTruthy();
  });

  it('starting active shows content straight away', async () => {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.componentInstance.active.set(true);
    fx.detectChanges();
    await fx.whenStable();
    expect(fx.nativeElement.querySelector('#field')).toBeTruthy();
  });

  it('rapid repeated clicks activate only once', async () => {
    const fx = await render();
    const d = display(fx)!;
    d.click();
    d.click();
    d.click();
    await settle(fx);
    expect(fx.componentInstance.log).toEqual(['activated']);
  });

  it('content with nothing focusable activates without throwing', async () => {
    const fx = await render();
    display(fx, 'plain')!.click();
    await settle(fx);
    expect(content(fx, 'plain')).toBeTruthy();
    expect(fx.nativeElement.querySelector('#nofocus')).toBeTruthy();
  });

  it('destroy right after activation (focus work pending) does not throw', async () => {
    const fx = await render();
    display(fx)!.click();
    expect(() => fx.destroy()).not.toThrow();
  });

  it('Escape while already inactive does nothing', async () => {
    const fx = await render();
    expect(() => key(display(fx)!, 'Escape')).not.toThrow();
    expect(fx.componentInstance.log).toEqual([]);
  });
});
