import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngStep, TngStepper } from './stepper';

interface S {
  value: string | number;
  label: string;
  description?: string;
  disabled?: boolean;
  invalid?: boolean;
}

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngStepper, TngStep],
  template: `
    <tng-stepper [(value)]="active" [orientation]="orientation()" [linear]="linear()" (changed)="changes.push($event)">
      @for (s of steps(); track s.value) {
        <tng-step [value]="s.value" [label]="s.label" [description]="s.description ?? ''" [disabled]="!!s.disabled" [invalid]="!!s.invalid">
          <p class="body">body {{ s.value }}</p>
        </tng-step>
      }
    </tng-stepper>
  `,
})
class Host {
  stepper = viewChild.required(TngStepper);
  active = signal<string | number | undefined>(undefined);
  orientation = signal<'horizontal' | 'vertical'>('horizontal');
  linear = signal(false);
  changes: (string | number)[] = [];
  steps = signal<S[]>([
    { value: 'a', label: 'Account', description: 'Your details' },
    { value: 'b', label: 'Address' },
    { value: 'c', label: 'Skipped', disabled: true },
    { value: 'd', label: 'Review' },
  ]);
}

describe('TngStepper', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const root = (fx: Fx) => fx.nativeElement as HTMLElement;
  const heads = (fx: Fx) => Array.from(root(fx).querySelectorAll<HTMLButtonElement>('.tng-stepper__head'));
  const items = (fx: Fx) => Array.from(root(fx).querySelectorAll<HTMLElement>('.tng-stepper__item'));
  const panels = (fx: Fx) => Array.from(root(fx).querySelectorAll<HTMLElement>('.tng-stepper__panel'));
  const flush = async (fx: Fx) => {
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
  };

  it('renders an ordered list of steps with labels, numbers and descriptions', async () => {
    const fx = await render();
    expect(root(fx).querySelector('ol')).not.toBeNull();
    expect(heads(fx).length).toBe(4);
    expect(heads(fx)[0].querySelector('.tng-stepper__label')!.textContent).toBe('Account');
    expect(heads(fx)[0].querySelector('.tng-stepper__desc')!.textContent).toBe('Your details');
    expect(heads(fx)[1].querySelector('.tng-stepper__desc')).toBeNull();
    expect(heads(fx)[1].querySelector('.tng-stepper__marker')!.textContent!.trim()).toBe('2');
  });

  it('first step is active by default, with aria-current and a single region', async () => {
    const fx = await render();
    expect(heads(fx)[0].getAttribute('aria-current')).toBe('step');
    expect(heads(fx)[1].getAttribute('aria-current')).toBeNull();
    expect(items(fx)[0].className).toContain('tng-stepper__item--active');
    expect(panels(fx).length).toBe(1);
    expect(panels(fx)[0].getAttribute('role')).toBe('region');
    expect(panels(fx)[0].textContent).toContain('body a');
  });

  it('connector line after every step but the last', async () => {
    const fx = await render();
    expect(root(fx).querySelectorAll('.tng-stepper__line').length).toBe(3);
  });

  it('clicking a header changes the step, marks previous ones done and emits', async () => {
    const fx = await render();
    heads(fx)[3].click();
    await flush(fx);
    expect(fx.componentInstance.active()).toBe('d');
    expect(fx.componentInstance.changes).toEqual(['d']);
    expect(items(fx)[0].className).toContain('--done');
    expect(items(fx)[0].querySelector('svg')).not.toBeNull();
    expect(panels(fx)[0].textContent).toContain('body d');
  });

  it('clicking the active step does not emit', async () => {
    const fx = await render();
    heads(fx)[0].click();
    await flush(fx);
    expect(fx.componentInstance.changes).toEqual([]);
  });

  it('a disabled step cannot be reached by header or next()/prev(); they skip it', async () => {
    const fx = await render();
    expect(heads(fx)[2].disabled).toBe(true);
    const s = fx.componentInstance.stepper();
    s.next();
    await flush(fx);
    expect(fx.componentInstance.active()).toBe('b');
    s.next();
    await flush(fx);
    expect(fx.componentInstance.active()).toBe('d');
    s.prev();
    await flush(fx);
    expect(fx.componentInstance.active()).toBe('b');
    expect(fx.componentInstance.changes).toEqual(['b', 'd', 'b']);
  });

  it('next() on the last step and prev() on the first are no-ops', async () => {
    const fx = await render();
    const s = fx.componentInstance.stepper();
    s.prev();
    await flush(fx);
    expect(fx.componentInstance.changes).toEqual([]);
    fx.componentInstance.active.set('d');
    await flush(fx);
    s.next();
    await flush(fx);
    expect(fx.componentInstance.changes).toEqual([]);
    expect(fx.componentInstance.active()).toBe('d');
  });

  it('linear mode: header buttons ahead of the active step are disabled, going back works, next() still moves on', async () => {
    const fx = await render();
    fx.componentInstance.linear.set(true);
    await flush(fx);
    expect(heads(fx)[1].disabled).toBe(true);
    expect(heads(fx)[3].disabled).toBe(true);
    fx.componentInstance.stepper().next();
    await flush(fx);
    expect(fx.componentInstance.active()).toBe('b');
    expect(heads(fx)[0].disabled).toBe(false);
    heads(fx)[0].click();
    await flush(fx);
    expect(fx.componentInstance.active()).toBe('a');
  });

  it('invalid step shows the error marker and class', async () => {
    const fx = await render();
    fx.componentInstance.steps.update((s) => s.map((x) => (x.value === 'b' ? { ...x, invalid: true } : x)));
    await flush(fx);
    expect(items(fx)[1].className).toContain('--invalid');
    expect(items(fx)[1].querySelector('.tng-stepper__marker svg')).not.toBeNull();
  });

  it('vertical orientation puts the panel inside the active item and adds the modifier class', async () => {
    const fx = await render();
    fx.componentInstance.orientation.set('vertical');
    await flush(fx);
    expect(root(fx).querySelector('tng-stepper')!.className).toContain('tng-stepper--vertical');
    expect(panels(fx).length).toBe(1);
    expect(items(fx)[0].querySelector('.tng-stepper__panel')).not.toBeNull();
    heads(fx)[1].click();
    await flush(fx);
    expect(items(fx)[1].querySelector('.tng-stepper__panel')!.textContent).toContain('body b');
  });

  describe('negative cases', () => {
    it('zero steps renders nothing and next/prev do not throw', async () => {
      const fx = await render();
      fx.componentInstance.steps.set([]);
      await flush(fx);
      expect(heads(fx).length).toBe(0);
      expect(panels(fx).length).toBe(0);
      fx.componentInstance.stepper().next();
      fx.componentInstance.stepper().prev();
    });

    it('an unknown value falls back to the first step', async () => {
      const fx = await render();
      fx.componentInstance.active.set('zzz');
      await flush(fx);
      expect(heads(fx)[0].getAttribute('aria-current')).toBe('step');
    });

    it('all steps disabled: no header reachable, next() does nothing', async () => {
      const fx = await render();
      fx.componentInstance.steps.set([
        { value: 'a', label: 'A', disabled: true },
        { value: 'b', label: 'B', disabled: true },
      ]);
      await flush(fx);
      expect(heads(fx).every((h) => h.disabled)).toBe(true);
      fx.componentInstance.stepper().next();
      await flush(fx);
      expect(fx.componentInstance.changes).toEqual([]);
    });

    it('removing the active step falls back to another and does not throw', async () => {
      const fx = await render();
      fx.componentInstance.stepper().next();
      await flush(fx);
      fx.componentInstance.steps.update((s) => s.filter((x) => x.value !== 'b'));
      await flush(fx);
      expect(panels(fx).length).toBe(1);
    });

    it('rapid next() calls walk to the end and stop', async () => {
      const fx = await render();
      const s = fx.componentInstance.stepper();
      for (let i = 0; i < 50; i++) {
        s.next();
        await flush(fx);
      }
      expect(fx.componentInstance.active()).toBe('d');
      expect(fx.componentInstance.changes).toEqual(['b', 'd']);
    });

    it('numeric value 0 is valid', async () => {
      const fx = await render();
      fx.componentInstance.steps.set([
        { value: 0, label: 'Zero' },
        { value: 1, label: 'One' },
      ]);
      fx.componentInstance.active.set(1);
      await flush(fx);
      expect(heads(fx)[1].getAttribute('aria-current')).toBe('step');
      fx.componentInstance.active.set(0);
      await flush(fx);
      expect(heads(fx)[0].getAttribute('aria-current')).toBe('step');
    });
  });

  describe('step states', () => {
    @Component({
      changeDetection: ChangeDetectionStrategy.Default,
      imports: [TngStepper, TngStep],
      template: `
        <tng-stepper [value]="'a'">
          <tng-step value="a" label="A" [done]="true">x</tng-step>
          <tng-step value="b" label="B" [error]="true">y</tng-step>
          <tng-step value="c" label="C" [disabled]="true">z</tng-step>
        </tng-stepper>
      `,
    })
    class States {}

    it('done forces the done look, error marks it failed, disabled locks the header', async () => {
      TestBed.configureTestingModule({ imports: [States] });
      const fx = TestBed.createComponent(States);
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
      const li = Array.from((fx.nativeElement as HTMLElement).querySelectorAll('.tng-stepper__item'));
      expect(li[0].className).toContain('--done');
      expect(li[0].textContent).toContain('completed');
      expect(li[1].className).toContain('--invalid');
      expect(li[1].textContent).toContain('has an error');
      expect((li[2].querySelector('button') as HTMLButtonElement).disabled).toBe(true);
    });
  });
});
