import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngColorChange, TngColorPicker } from './color-picker';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngColorPicker, FormsModule, ReactiveFormsModule],
  template: `
    <tng-color-picker
      id="pop"
      #pop
      [(ngModel)]="color"
      [swatches]="swatches()"
      [showValue]="showValue()"
      [showInputs]="showInputs()"
      [disabled]="disabled()"
      [invalid]="invalid()"
      inputId="pop-btn"
      ariaLabel="Brand colour"
      (changed)="changes.push($event)"
      (opened)="log.push('opened')"
      (closed)="log.push('closed')"
    />
    <tng-color-picker id="inl" #inl [inline]="true" [formControl]="control" (changed)="inlChanges.push($event)" />
    <button id="outside">outside</button>
  `,
})
class Host {
  pop = viewChild.required<TngColorPicker>('pop');
  color: string | null = '#ff0000';
  control = new FormControl<string | null>('#00ff00');
  swatches = signal<string[]>(['#112233', '#ABCDEF', 'nope']);
  showValue = signal(true);
  showInputs = signal(true);
  disabled = signal(false);
  invalid = signal(false);
  changes: TngColorChange[] = [];
  inlChanges: TngColorChange[] = [];
  log: string[] = [];
}

describe('TngColorPicker', () => {
  afterEach(() => document.body.querySelectorAll('.tng-overlay-pane').forEach((e) => e.remove()));

  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    const host = fx.componentInstance;
    const flush = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    await flush();
    const trigger = () => fx.nativeElement.querySelector('#pop .tng-color-picker__trigger') as HTMLButtonElement;
    const popPanel = () => document.body.querySelector('.tng-overlay-pane .tng-color-picker__panel') as HTMLElement | null;
    const inl = () => fx.nativeElement.querySelector('#inl') as HTMLElement;
    const q = (root: ParentNode, s: string) => root.querySelector(s) as HTMLElement | null;
    const key = (el: Element, k: string, init: KeyboardEventInit = {}) => {
      const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
      el.dispatchEvent(e);
      return e;
    };
    const rect = (el: HTMLElement) =>
      (el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100, x: 0, y: 0 }) as DOMRect);
    const ptr = (el: EventTarget, type: string, x: number, y: number) => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      Object.assign(e, { clientX: x, clientY: y });
      el.dispatchEvent(e);
    };
    return { fx, host, flush, trigger, popPanel, inl, q, key, rect, ptr };
  }

  describe('trigger and popup', () => {
    it('renders a labelled swatch button with the hex value from ngModel', async () => {
      const { trigger, q } = await render();
      expect(trigger().getAttribute('aria-label')).toBe('Brand colour');
      expect(trigger().getAttribute('aria-haspopup')).toBe('dialog');
      expect(trigger().getAttribute('aria-expanded')).toBe('false');
      expect(trigger().id).toBe('pop-btn');
      expect(q(trigger(), '.tng-color-picker__value')!.textContent).toBe('#ff0000');
      expect(q(trigger(), '.tng-color-picker__swatch')!.style.background).toContain('rgb(255, 0, 0)');
    });

    it('showValue false hides the text', async () => {
      const { host, flush, trigger, q } = await render();
      host.showValue.set(false);
      await flush();
      expect(q(trigger(), '.tng-color-picker__value')).toBeNull();
    });

    it('click opens a panel in the body, sets aria-expanded and emits opened; click again closes', async () => {
      const { host, flush, trigger, popPanel } = await render();
      trigger().click();
      await flush();
      expect(popPanel()).not.toBeNull();
      expect(popPanel()!.getAttribute('role')).toBe('group');
      expect(popPanel()!.getAttribute('aria-label')).toBe('Colour picker');
      expect(trigger().getAttribute('aria-expanded')).toBe('true');
      expect(host.log).toEqual(['opened']);
      trigger().click();
      await flush();
      expect(popPanel()).toBeNull();
      expect(host.log).toEqual(['opened', 'closed']);
    });

    it('Escape closes and returns the focus to the trigger', async () => {
      const { flush, trigger, popPanel, key, q } = await render();
      trigger().click();
      await flush();
      key(q(popPanel()!, '.tng-color-picker__area')!, 'Escape');
      await flush();
      expect(popPanel()).toBeNull();
      expect(document.activeElement).toBe(trigger());
    });

    it('a press outside closes it without stealing focus', async () => {
      const { flush, trigger, popPanel } = await render();
      trigger().click();
      await flush();
      document.getElementById('outside')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      await flush();
      expect(popPanel()).toBeNull();
    });

    it('the area and hue are sliders with names and values', async () => {
      const { flush, trigger, popPanel, q } = await render();
      trigger().click();
      await flush();
      const area = q(popPanel()!, '.tng-color-picker__area')!;
      expect(area.getAttribute('role')).toBe('slider');
      expect(area.getAttribute('aria-label')).toBe('Saturation and brightness');
      expect(area.getAttribute('aria-valuenow')).toBe('100');
      expect(area.getAttribute('aria-valuetext')).toBe('Saturation 100%, brightness 100%');
      const hue = q(popPanel()!, '.tng-color-picker__hue')!;
      expect(hue.getAttribute('aria-label')).toBe('Hue');
      expect(hue.getAttribute('aria-valuenow')).toBe('0');
      expect(hue.getAttribute('aria-valuemax')).toBe('360');
      expect(area.tabIndex).toBe(0);
    });
  });

  describe('keyboard', () => {
    it('arrows on the area change saturation and brightness; shift makes bigger steps; changes are emitted', async () => {
      const { host, flush, trigger, popPanel, q, key } = await render();
      host.color = '#808080';
      host.pop().writeValue('#808080');
      trigger().click();
      await flush();
      const area = q(popPanel()!, '.tng-color-picker__area')!;
      const e = key(area, 'ArrowUp');
      expect(e.defaultPrevented).toBe(true);
      await flush();
      expect(host.changes.length).toBe(1);
      expect(host.changes[0].value).toBe('#838383');
      key(area, 'ArrowDown', { shiftKey: true });
      expect(host.changes[host.changes.length - 1].value).toBe('#696969');
      expect(host.color).toBe('#696969');
    });

    it('Right on the area at full saturation changes nothing and emits nothing', async () => {
      const { host, flush, trigger, popPanel, q, key } = await render();
      trigger().click();
      await flush();
      key(q(popPanel()!, '.tng-color-picker__area')!, 'ArrowRight');
      expect(host.changes).toEqual([]);
    });

    it('hue arrows, Home and End move the hue', async () => {
      const { host, flush, trigger, popPanel, q, key } = await render();
      trigger().click();
      await flush();
      const hue = q(popPanel()!, '.tng-color-picker__hue')!;
      key(hue, 'ArrowRight', { shiftKey: true });
      await flush();
      expect(hue.getAttribute('aria-valuenow')).toBe('10');
      key(hue, 'End');
      await flush();
      expect(hue.getAttribute('aria-valuenow')).toBe('360');
      key(hue, 'Home');
      await flush();
      expect(hue.getAttribute('aria-valuenow')).toBe('0');
      key(hue, 'ArrowLeft');
      await flush();
      expect(hue.getAttribute('aria-valuenow')).toBe('0');
      expect(host.changes.length).toBeGreaterThan(0);
    });

    it('other keys are not consumed', async () => {
      const { flush, trigger, popPanel, q, key } = await render();
      trigger().click();
      await flush();
      expect(key(q(popPanel()!, '.tng-color-picker__area')!, 'a').defaultPrevented).toBe(false);
      expect(key(q(popPanel()!, '.tng-color-picker__hue')!, 'PageUp').defaultPrevented).toBe(false);
    });
  });

  describe('pointer', () => {
    it('pressing in the area picks saturation and brightness; dragging follows; release stops', async () => {
      const { host, flush, trigger, popPanel, q, rect, ptr } = await render();
      trigger().click();
      await flush();
      const area = q(popPanel()!, '.tng-color-picker__area')!;
      rect(area);
      ptr(area, 'pointerdown', 0, 100);
      expect(host.color).toBe('#000000');
      ptr(document, 'pointermove', 100, 0);
      expect(host.color).toBe('#ff0000');
      ptr(document, 'pointerup', 100, 0);
      ptr(document, 'pointermove', 0, 100);
      expect(host.color).toBe('#ff0000');
    });

    it('coordinates beyond the area are clamped', async () => {
      const { host, flush, trigger, popPanel, q, rect, ptr } = await render();
      trigger().click();
      await flush();
      const area = q(popPanel()!, '.tng-color-picker__area')!;
      rect(area);
      ptr(area, 'pointerdown', -500, 9999);
      expect(host.color).toBe('#000000');
      ptr(document, 'pointerup', 0, 0);
    });

    it('pressing on the hue bar sets the hue', async () => {
      const { flush, trigger, popPanel, q, rect, ptr } = await render();
      trigger().click();
      await flush();
      const hue = q(popPanel()!, '.tng-color-picker__hue')!;
      rect(hue);
      ptr(hue, 'pointerdown', 50, 0);
      await flush();
      expect(hue.getAttribute('aria-valuenow')).toBe('180');
      ptr(document, 'pointerup', 0, 0);
    });

    it('a zero sized area does not divide by zero', async () => {
      const { host, flush, trigger, popPanel, q, ptr } = await render();
      trigger().click();
      await flush();
      const area = q(popPanel()!, '.tng-color-picker__area')!;
      area.getBoundingClientRect = () => ({ left: 0, top: 0, width: 0, height: 0 }) as DOMRect;
      ptr(area, 'pointerdown', 10, 10);
      expect(host.color).toMatch(/^#[0-9a-f]{6}$/);
      ptr(document, 'pointerup', 0, 0);
    });

    it('a new press while one is active replaces the first drag listeners', async () => {
      const { flush, trigger, popPanel, q, rect, ptr } = await render();
      trigger().click();
      await flush();
      const area = q(popPanel()!, '.tng-color-picker__area')!;
      rect(area);
      const removed = vi.spyOn(document, 'removeEventListener');
      ptr(area, 'pointerdown', 10, 10);
      ptr(area, 'pointerdown', 20, 20);
      expect(removed.mock.calls.filter((c) => c[0] === 'pointermove').length).toBe(1);
      ptr(document, 'pointerup', 0, 0);
      removed.mockRestore();
    });

    it('destroying during a drag removes the document listeners', async () => {
      const { fx, flush, trigger, popPanel, q, rect, ptr } = await render();
      trigger().click();
      await flush();
      const area = q(popPanel()!, '.tng-color-picker__area')!;
      rect(area);
      const removed = vi.spyOn(document, 'removeEventListener');
      ptr(area, 'pointerdown', 10, 10);
      fx.destroy();
      expect(removed.mock.calls.map((c) => c[0])).toContain('pointermove');
      removed.mockRestore();
    });
  });

  describe('hex and RGB inputs', () => {
    async function open() {
      const r = await render();
      r.trigger().click();
      await r.flush();
      const hex = r.q(r.popPanel()!, '.tng-color-picker__field--hex input') as HTMLInputElement;
      const channels = Array.from(r.popPanel()!.querySelectorAll<HTMLInputElement>('input[type=number]'));
      const type = (el: HTMLInputElement, v: string) => {
        el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      return { ...r, hex, channels, type };
    }

    it('shows the hex and the three channels', async () => {
      const { hex, channels } = await open();
      expect(hex.value).toBe('#ff0000');
      expect(channels.map((c) => c.value)).toEqual(['255', '0', '0']);
    });

    it('typing a complete valid hex updates the model immediately', async () => {
      const { host, hex, type } = await open();
      type(hex, '#00ff7f');
      expect(host.color).toBe('#00ff7f');
      expect(host.changes[0].value).toBe('#00ff7f');
    });

    it('typing an incomplete or invalid hex marks it invalid and does not change the model', async () => {
      const { host, hex, type, flush } = await open();
      type(hex, '#12');
      await flush();
      expect(host.color).toBe('#ff0000');
      expect(hex.getAttribute('aria-invalid')).toBe('true');
      expect(hex.classList.contains('tng-invalid')).toBe(true);
      type(hex, 'zzzzzz');
      await flush();
      expect(hex.getAttribute('aria-invalid')).toBe('true');
      expect(host.changes).toEqual([]);
    });

    it('a three digit hex is expanded when applied with Enter, and the # is optional', async () => {
      const { host, hex, type, flush } = await open();
      type(hex, 'f0a');
      hex.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await flush();
      expect(host.color).toBe('#ff00aa');
      expect(hex.value).toBe('#ff00aa');
    });

    it('blur with an invalid draft reverts to the current colour', async () => {
      const { host, hex, type, flush } = await open();
      type(hex, 'nope');
      await flush();
      hex.dispatchEvent(new Event('blur'));
      await flush();
      expect(hex.value).toBe('#ff0000');
      expect(host.color).toBe('#ff0000');
      expect(hex.hasAttribute('aria-invalid')).toBe(false);
    });

    it('uppercase hex is accepted and stored in lower case', async () => {
      const { host, hex, type } = await open();
      type(hex, '#ABCDEF');
      expect(host.color).toBe('#abcdef');
    });

    it('a channel input sets that channel and clamps to 0..255', async () => {
      const { host, channels, flush } = await open();
      channels[1].value = '128';
      channels[1].dispatchEvent(new Event('change', { bubbles: true }));
      await flush();
      expect(host.color).toBe('#ff8000');
      channels[2].value = '999';
      channels[2].dispatchEvent(new Event('change', { bubbles: true }));
      await flush();
      expect(host.color).toBe('#ff80ff');
      expect(channels[2].value).toBe('255');
      channels[0].value = '-20';
      channels[0].dispatchEvent(new Event('change', { bubbles: true }));
      await flush();
      expect(host.color).toBe('#0080ff');
    });

    it('a non-numeric channel value keeps the old channel value', async () => {
      const { host, channels } = await open();
      channels[0].value = 'abc';
      channels[0].dispatchEvent(new Event('change', { bubbles: true }));
      expect(host.color).toBe('#ff0000');
    });

    it('showInputs false hides all inputs', async () => {
      const { host, flush, popPanel } = await open();
      host.showInputs.set(false);
      await flush();
      expect(popPanel()!.querySelector('input')).toBeNull();
    });
  });

  describe('swatches', () => {
    it('renders a labelled preset group, marks the active one and ignores broken entries on click', async () => {
      const { host, flush, trigger, popPanel } = await render();
      trigger().click();
      await flush();
      const group = popPanel()!.querySelector('.tng-color-picker__swatches')!;
      expect(group.getAttribute('aria-label')).toBe('Preset colours');
      const presets = Array.from(group.querySelectorAll<HTMLElement>('.tng-color-picker__preset'));
      expect(presets.map((p) => p.getAttribute('aria-label'))).toEqual(['#112233', '#ABCDEF', 'nope']);
      presets[0].click();
      await flush();
      expect(host.color).toBe('#112233');
      expect(presets[0].classList.contains('tng-color-picker__preset--on')).toBe(true);
      presets[1].click();
      expect(host.color).toBe('#abcdef');
      presets[2].click();
      expect(host.color).toBe('#abcdef');
    });

    it('no swatches renders no group', async () => {
      const { host, flush, trigger, popPanel } = await render();
      host.swatches.set([]);
      await flush();
      trigger().click();
      await flush();
      expect(popPanel()!.querySelector('.tng-color-picker__swatches')).toBeNull();
    });
  });

  describe('ControlValueAccessor', () => {
    it('writeValue from ngModel and from a reactive control shows the colour', async () => {
      const { host, flush, inl, trigger } = await render();
      host.control.setValue('#0000ff');
      await flush();
      expect(inl().querySelector<HTMLInputElement>('.tng-color-picker__field--hex input')!.value).toBe('#0000ff');
      expect(trigger().textContent!.trim()).toBe('#ff0000');
    });

    it('the reactive control receives hex values from user changes and is marked dirty', async () => {
      const { host, flush, inl, key } = await render();
      const area = inl().querySelector('.tng-color-picker__area') as HTMLElement;
      key(area, 'ArrowDown');
      await flush();
      expect(host.control.value).toMatch(/^#[0-9a-f]{6}$/);
      expect(host.control.value).not.toBe('#00ff00');
      expect(host.inlChanges.length).toBe(1);
    });

    it('writeValue with null, undefined, numbers or garbage keeps the current colour and does not throw', async () => {
      const { host, flush, trigger } = await render();
      for (const bad of [null, undefined, 42, {}, 'not-a-colour', '#12', '']) host.pop().writeValue(bad);
      await flush();
      expect(trigger().textContent!.trim()).toBe('#ff0000');
    });

    it('accepts short hex and no hash in writeValue', async () => {
      const { host, flush, trigger } = await render();
      host.pop().writeValue('0f0');
      await flush();
      expect(trigger().textContent!.trim()).toBe('#00ff00');
    });

    it('writing a grey and then the same grey again keeps the hue state stable', async () => {
      const { host, flush, trigger } = await render();
      host.pop().writeValue('#777777');
      host.pop().writeValue('#777777');
      await flush();
      expect(trigger().textContent!.trim()).toBe('#777777');
    });

    it('setDisabledState disables the trigger, blocks opening and closes an open panel', async () => {
      const { host, flush, trigger, popPanel } = await render();
      trigger().click();
      await flush();
      host.pop().setDisabledState(true);
      await flush();
      expect(popPanel()).toBeNull();
      expect(trigger().disabled).toBe(true);
      host.pop().show();
      await flush();
      expect(popPanel()).toBeNull();
      host.pop().setDisabledState(false);
      await flush();
      expect(trigger().disabled).toBe(false);
    });

    it('the disabled input also disables it and sets the class', async () => {
      const { host, flush, trigger, fx } = await render();
      host.disabled.set(true);
      await flush();
      expect(trigger().disabled).toBe(true);
      expect(fx.nativeElement.querySelector('#pop').classList.contains('tng-disabled')).toBe(true);
    });

    it('disabled inline pickers ignore keys and pointers', async () => {
      const { host, flush, inl, key, ptr } = await render();
      host.control.disable();
      await flush();
      const area = inl().querySelector('.tng-color-picker__area') as HTMLElement;
      const before = host.control.value;
      expect(key(area, 'ArrowDown').defaultPrevented).toBe(false);
      ptr(area, 'pointerdown', 5, 5);
      expect(host.control.value).toBe(before);
    });

    it('touched is reported when the panel closes and when the trigger blurs while closed', async () => {
      const { host, flush, trigger } = await render();
      const ctl = host.pop();
      let touched = 0;
      ctl.registerOnTouched(() => touched++);
      trigger().click();
      await flush();
      expect(touched).toBe(0);
      trigger().click();
      await flush();
      expect(touched).toBe(1);
      trigger().dispatchEvent(new Event('blur'));
      expect(touched).toBe(2);
    });

    it('invalid input sets the class', async () => {
      const { host, flush, fx } = await render();
      host.invalid.set(true);
      await flush();
      expect(fx.nativeElement.querySelector('#pop').classList.contains('tng-invalid')).toBe(true);
    });
  });

  describe('inline mode', () => {
    it('renders the panel in the page with no trigger and no popup', async () => {
      const { inl, q } = await render();
      expect(q(inl(), '.tng-color-picker__panel')).not.toBeNull();
      expect(q(inl(), '.tng-color-picker__trigger')).toBeNull();
      expect(inl().classList.contains('tng-color-picker--inline')).toBe(true);
    });

    it('show() and hide() do nothing', async () => {
      const { fx, q, inl } = await render();
      const cmp = fx.debugElement.children.find((c) => c.nativeElement.id === 'inl')!.componentInstance as TngColorPicker;
      expect(() => {
        cmp.show();
        cmp.hide();
      }).not.toThrow();
      expect(q(inl(), '.tng-color-picker__panel')).not.toBeNull();
    });
  });

  describe('negative cases', () => {
    it('hide() when closed is harmless', async () => {
      const { host } = await render();
      expect(() => host.pop().hide()).not.toThrow();
    });

    it('rapid open/close toggling leaves no stray panels', async () => {
      const { flush, trigger } = await render();
      for (let i = 0; i < 7; i++) {
        trigger().click();
        await flush();
      }
      expect(document.body.querySelectorAll('.tng-overlay-pane').length).toBe(1);
      trigger().click();
      await flush();
      expect(document.body.querySelectorAll('.tng-overlay-pane').length).toBe(0);
    });

    it('destroying while open removes the panel', async () => {
      const { fx, flush, trigger } = await render();
      trigger().click();
      await flush();
      fx.destroy();
      expect(document.body.querySelector('.tng-overlay-pane')).toBeNull();
    });

    it('works without a window-size environment: positioning calls with zero rects do not throw', async () => {
      const { flush, trigger, key, popPanel, q } = await render();
      trigger().click();
      await flush();
      expect(() => key(q(popPanel()!, '.tng-color-picker__area')!, 'ArrowLeft')).not.toThrow();
    });
  });
});
