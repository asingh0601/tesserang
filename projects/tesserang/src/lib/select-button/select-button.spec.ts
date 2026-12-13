import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { TngSelectButton, TngSelectButtonChange, TngSelectButtonOptionClick } from './select-button';

interface View {
  name: string;
  code: number;
  locked?: boolean;
}
const VIEWS: View[] = [
  { name: 'List', code: 1 },
  { name: 'Grid', code: 2 },
  { name: 'Board', code: 3, locked: true },
  { name: 'Map', code: 4 },
];

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngSelectButton, FormsModule, ReactiveFormsModule, FormField],
  template: `
    <tng-select-button
      id="single"
      [options]="views()"
      optionLabel="name"
      optionValue="code"
      optionDisabled="locked"
      [(ngModel)]="single"
      [allowEmpty]="allowEmpty()"
      [disabled]="off()"
      [invalid]="bad()"
      ariaLabel="View"
      (changed)="changes.push($event)"
      (optionClicked)="clicks.push($event)"
    />
    <tng-select-button id="multi" [options]="['a', 'b', 'c']" [multiple]="true" [allowEmpty]="multiAllowEmpty()" [(ngModel)]="multi" ariaLabelledBy="lbl" />
    <tng-select-button id="objs" [options]="views()" optionLabel="name" dataKey="code" [(ngModel)]="whole" />
    <tng-select-button id="tpl" [options]="['x', 'y']" [(ngModel)]="plain">
      <ng-template #item let-o let-i="index"><b class="custom">{{ i }}:{{ o }}</b></ng-template>
    </tng-select-button>
    <tng-select-button id="rf" [options]="['a', 'b']" [formControl]="control" />
    <tng-select-button id="sf" [options]="['a', 'b']" [formField]="f.pick" />
    <tng-select-button id="none" />
  `,
})
class Host {
  readonly views = signal<View[]>(VIEWS);
  readonly single = signal<number | null>(2);
  readonly multi = signal<string[]>(['a']);
  readonly whole = signal<View | null>({ name: 'Grid', code: 2 });
  readonly plain = signal<string | null>(null);
  readonly allowEmpty = signal(true);
  readonly multiAllowEmpty = signal(true);
  readonly off = signal(false);
  readonly bad = signal(false);
  changes: TngSelectButtonChange[] = [];
  clicks: TngSelectButtonOptionClick[] = [];
  control = new FormControl<string | null>('a');
  readonly model = signal({ pick: 'b' });
  readonly f = form(this.model);
}

describe('TngSelectButton', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    const host = fx.componentInstance;
    const root = (id: string) => fx.nativeElement.querySelector('#' + id) as HTMLElement;
    const btns = (id: string) => Array.from(root(id).querySelectorAll('button')) as HTMLButtonElement[];
    const sync = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    const pressed = (id: string) => btns(id).map((b) => b.getAttribute('aria-pressed'));
    const key = async (el: Element, k: string) => {
      const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
      el.dispatchEvent(e);
      await sync();
      return e;
    };
    return { fx, host, root, btns, sync, pressed, key };
  }

  afterEach(() => document.body.querySelectorAll('tng-select-button').forEach((n) => n.parentElement?.remove()));

  describe('rendering', () => {
    it('is a labelled group of toggle buttons with their labels', async () => {
      const { root, btns } = await render();
      expect(root('single').getAttribute('role')).toBe('group');
      expect(root('single').getAttribute('aria-label')).toBe('View');
      expect(btns('single').map((b) => b.textContent!.trim())).toEqual(['List', 'Grid', 'Board', 'Map']);
      expect(btns('single').every((b) => b.type === 'button')).toBe(true);
    });

    it('ariaLabelledBy is set and ariaLabel is absent when unused', async () => {
      const { root } = await render();
      expect(root('multi').getAttribute('aria-labelledby')).toBe('lbl');
      expect(root('multi').hasAttribute('aria-label')).toBe(false);
    });

    it('plain string options use the value as the label', async () => {
      const { btns } = await render();
      expect(btns('multi').map((b) => b.textContent!.trim())).toEqual(['a', 'b', 'c']);
    });

    it('marks the selected option with aria-pressed and the on class', async () => {
      const { btns, pressed } = await render();
      expect(pressed('single')).toEqual(['false', 'true', 'false', 'false']);
      expect(btns('single')[1].classList.contains('tng-select-button__item--on')).toBe(true);
    });

    it('optionDisabled disables that button, disabled/invalid set host classes', async () => {
      const { host, root, btns, sync } = await render();
      expect(btns('single')[2].disabled).toBe(true);
      host.off.set(true);
      host.bad.set(true);
      await sync();
      expect(btns('single').every((b) => b.disabled)).toBe(true);
      expect(root('single').classList.contains('tng-disabled')).toBe(true);
      expect(root('single').classList.contains('tng-invalid')).toBe(true);
    });

    it('item template draws each button with option and index', async () => {
      const { root } = await render();
      expect(Array.from(root('tpl').querySelectorAll('.custom')).map((e) => e.textContent)).toEqual(['0:x', '1:y']);
    });

    it('with no options it renders an empty group', async () => {
      const { btns } = await render();
      expect(btns('none').length).toBe(0);
    });

    it('roving tabindex: checked (or first) is the tab stop in single mode, all are in multiple mode', async () => {
      const { btns } = await render();
      expect(btns('single').map((b) => b.tabIndex)).toEqual([-1, 0, -1, -1]);
      expect(btns('multi').every((b) => b.tabIndex === 0)).toBe(true);
      expect(btns('tpl').map((b) => b.tabIndex)).toEqual([0, -1]);
    });
  });

  describe('selection', () => {
    it('clicking an option selects it, writes the model value and emits both outputs', async () => {
      const { host, btns, pressed, sync } = await render();
      btns('single')[3].click();
      await sync();
      expect(host.single()).toBe(4);
      expect(pressed('single')).toEqual(['false', 'false', 'false', 'true']);
      expect(host.changes.map((c) => c.value)).toEqual([4]);
      expect(host.changes[0].originalEvent).toBeInstanceOf(Event);
      expect(host.clicks.length).toBe(1);
      expect(host.clicks[0].index).toBe(3);
      expect(host.clicks[0].option).toBe(VIEWS[3]);
    });

    it('clicking the selected option clears it when empty is allowed', async () => {
      const { host, btns, sync } = await render();
      btns('single')[1].click();
      await sync();
      expect(host.single()).toBeNull();
      expect(host.changes.map((c) => c.value)).toEqual([null]);
    });

    it('allowEmpty false keeps the last selection but still reports the click', async () => {
      const { host, btns, sync } = await render();
      host.allowEmpty.set(false);
      await sync();
      btns('single')[1].click();
      await sync();
      expect(host.single()).toBe(2);
      expect(host.changes.length).toBe(0);
      expect(host.clicks.length).toBe(1);
    });

    it('a disabled option and a disabled control ignore clicks', async () => {
      const { host, btns, sync } = await render();
      btns('single')[2].click();
      await sync();
      expect(host.single()).toBe(2);
      host.off.set(true);
      await sync();
      btns('single')[0].click();
      await sync();
      expect(host.single()).toBe(2);
      expect(host.clicks.length).toBe(0);
    });

    it('multiple adds and removes values and keeps the order of picking', async () => {
      const { host, btns, pressed, sync } = await render();
      btns('multi')[2].click();
      await sync();
      expect(host.multi()).toEqual(['a', 'c']);
      btns('multi')[0].click();
      await sync();
      expect(host.multi()).toEqual(['c']);
      expect(pressed('multi')).toEqual(['false', 'false', 'true']);
    });

    it('multiple with allowEmpty false keeps the last one', async () => {
      const { host, btns, sync } = await render();
      host.multiAllowEmpty.set(false);
      await sync();
      btns('multi')[0].click();
      await sync();
      expect(host.multi()).toEqual(['a']);
    });

    it('dataKey compares object values by key, not identity', async () => {
      const { host, btns, pressed, sync } = await render();
      expect(pressed('objs')).toEqual(['false', 'true', 'false', 'false']);
      btns('objs')[0].click();
      await sync();
      expect(host.whole()).toBe(VIEWS[0]);
    });

    it('an external model change updates the pressed state', async () => {
      const { host, pressed, sync } = await render();
      host.single.set(1);
      await sync();
      expect(pressed('single')).toEqual(['true', 'false', 'false', 'false']);
    });
  });

  describe('keyboard', () => {
    it('arrow keys move focus to the next enabled button without selecting it', async () => {
      const { host, btns, key } = await render();
      btns('single')[1].focus();
      const e = await key(btns('single')[1], 'ArrowRight');
      expect(e.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(btns('single')[3]); // skips the disabled Board
      expect(host.single()).toBe(2);
      await key(btns('single')[3], 'ArrowLeft');
      expect(document.activeElement).toBe(btns('single')[1]);
    });

    it('ArrowDown and ArrowUp work like right and left and the ends do not wrap', async () => {
      const { btns, key } = await render();
      btns('single')[3].focus();
      await key(btns('single')[3], 'ArrowDown');
      expect(document.activeElement).toBe(btns('single')[3]);
      await key(btns('single')[3], 'ArrowUp');
      expect(document.activeElement).toBe(btns('single')[1]);
    });

    it('other keys are not intercepted (Enter and Space click natively)', async () => {
      const { btns, key } = await render();
      for (const k of ['Enter', ' ', 'Home', 'a']) expect((await key(btns('single')[1], k)).defaultPrevented, k).toBe(false);
    });
  });

  describe('forms', () => {
    it('reactive forms: value in, value out, touched on blur, disabled', async () => {
      const { host, btns, pressed, sync } = await render();
      expect(pressed('rf')).toEqual(['true', 'false']);
      btns('rf')[1].click();
      await sync();
      expect(host.control.value).toBe('b');
      expect(host.control.touched).toBe(false);
      btns('rf')[1].dispatchEvent(new FocusEvent('blur'));
      expect(host.control.touched).toBe(true);
      host.control.setValue('a');
      await sync();
      expect(pressed('rf')).toEqual(['true', 'false']);
      host.control.disable();
      await sync();
      expect(btns('rf').every((b) => b.disabled)).toBe(true);
      host.control.enable();
      await sync();
      expect(btns('rf').every((b) => !b.disabled)).toBe(true);
    });

    it('reactive forms: null, undefined and reset clear the selection', async () => {
      const { host, pressed, sync } = await render();
      for (const v of [null, undefined]) {
        host.control.setValue('b');
        await sync();
        host.control.setValue(v as null);
        await sync();
        expect(pressed('rf'), String(v)).toEqual(['false', 'false']);
      }
      host.control.reset();
      await sync();
      expect(pressed('rf')).toEqual(['false', 'false']);
    });

    it('signal forms: reads and writes the model', async () => {
      const { host, btns, pressed, sync } = await render();
      expect(pressed('sf')).toEqual(['false', 'true']);
      btns('sf')[0].click();
      await sync();
      expect(host.model().pick).toBe('a');
      host.model.set({ pick: 'b' });
      await sync();
      expect(pressed('sf')).toEqual(['false', 'true']);
    });
  });

  describe('negative cases', () => {
    it('multiple mode with a non-array model value does not throw and starts from empty', async () => {
      const { host, btns, pressed, sync } = await render();
      host.multi.set('zzz' as unknown as string[]);
      await sync();
      expect(pressed('multi')).toEqual(['false', 'false', 'false']);
      btns('multi')[1].click();
      await sync();
      expect(host.multi()).toEqual(['b']);
    });

    it('options with null entries or empty objects do not throw', async () => {
      const { host, btns, sync } = await render();
      host.views.set([null as unknown as View, {} as View, { name: 'Ok', code: 9 }]);
      await expect(sync()).resolves.toBeUndefined();
      expect(btns('single').length).toBe(3);
      expect(btns('single')[2].textContent!.trim()).toBe('Ok');
    });

    it('a value with no matching option selects nothing and leaves the first as tab stop', async () => {
      const { host, btns, pressed, sync } = await render();
      host.single.set(99);
      await sync();
      expect(pressed('single')).toEqual(['false', 'false', 'false', 'false']);
      expect(btns('single')[0].tabIndex).toBe(0);
    });

    it('when every option is disabled arrows do nothing and do not throw', async () => {
      const { host, btns, sync, key } = await render();
      host.views.set([{ name: 'A', code: 1, locked: true }]);
      await sync();
      await expect(key(btns('single')[0], 'ArrowRight')).resolves.toBeDefined();
    });

    it('rapid repeated clicks toggle consistently', async () => {
      const { host, btns, sync } = await render();
      for (let i = 0; i < 9; i++) btns('single')[0].click();
      await sync();
      expect(host.single()).toBe(1); // odd number of clicks: selected
      expect(host.changes.length).toBe(9);
    });

    it('destroys without throwing', async () => {
      const { fx } = await render();
      expect(() => fx.destroy()).not.toThrow();
    });
  });
});
