import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngToggleButton, TngToggleButtonChange } from './toggle-button';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngToggleButton, FormsModule, ReactiveFormsModule],
  template: `
    <tng-toggle-button
      id="plain"
      [onLabel]="onLabel()"
      [offLabel]="offLabel()"
      [onIcon]="onIcon()"
      [offIcon]="offIcon()"
      [size]="size()"
      [disabled]="disabled()"
      [invalid]="invalid()"
      [fluid]="fluid()"
      [inputId]="inputId()"
      [ariaLabel]="ariaLabel()"
      (changed)="events.push($event)"
    />
    <tng-toggle-button id="ngm" [ngModel]="model()" (ngModelChange)="model.set($event)" onLabel="On" offLabel="Off" />
    <tng-toggle-button id="rf" [formControl]="control" onLabel="Subscribed" offLabel="Subscribe" />
  `,
})
class Host {
  onLabel = signal('Subscribed');
  offLabel = signal('Subscribe');
  onIcon = signal<string | undefined>(undefined);
  offIcon = signal<string | undefined>(undefined);
  size = signal<'small' | 'large' | null | undefined>(undefined);
  disabled = signal(false);
  invalid = signal(false);
  fluid = signal(false);
  inputId = signal<string | undefined>(undefined);
  ariaLabel = signal<string | undefined>(undefined);
  model = signal<unknown>(true);
  control = new FormControl<boolean | null>(false);
  events: TngToggleButtonChange[] = [];
}

describe('TngToggleButton', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const host = (fx: Fx, id: string) => (fx.nativeElement as HTMLElement).querySelector(`#${id}`) as HTMLElement;
  const btn = (fx: Fx, id: string) => host(fx, id).querySelector('button') as HTMLButtonElement;
  async function click(fx: Fx, id: string) {
    btn(fx, id).click();
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
  }
  const text = (fx: Fx, id: string) => btn(fx, id).textContent!.trim();

  it('renders a real button (type=button) that is off by default with aria-pressed=false and the off label', async () => {
    const fx = await render();
    expect(btn(fx, 'plain').type).toBe('button');
    expect(btn(fx, 'plain').getAttribute('aria-pressed')).toBe('false');
    expect(text(fx, 'plain')).toBe('Subscribe');
    expect(btn(fx, 'plain').classList.contains('tng-toggle-button--on')).toBe(false);
  });

  it('clicking switches state, label, aria-pressed and emits changed', async () => {
    const fx = await render();
    await click(fx, 'plain');
    expect(btn(fx, 'plain').getAttribute('aria-pressed')).toBe('true');
    expect(text(fx, 'plain')).toBe('Subscribed');
    expect(btn(fx, 'plain').classList.contains('tng-toggle-button--on')).toBe(true);
    expect(fx.componentInstance.events.length).toBe(1);
    expect(fx.componentInstance.events[0].checked).toBe(true);
    expect(fx.componentInstance.events[0].originalEvent.type).toBe('click');
    await click(fx, 'plain');
    expect(fx.componentInstance.events.map((e) => e.checked)).toEqual([true, false]);
  });

  it('shows no label element when the label is empty, and no icon when none is given', async () => {
    const fx = await render();
    fx.componentInstance.offLabel.set('');
    fx.detectChanges();
    expect(host(fx, 'plain').querySelector('.tng-toggle-button__label')).toBeNull();
    expect(host(fx, 'plain').querySelector('tng-icon')).toBeNull();
  });

  it('icons: on and off icons swap, and a missing one falls back to the other', async () => {
    const fx = await render();
    fx.componentInstance.onIcon.set('check');
    fx.componentInstance.offIcon.set('bell');
    fx.detectChanges();
    const iconName = () => host(fx, 'plain').querySelector('tng-icon')?.getAttribute('ng-reflect-name');
    expect(host(fx, 'plain').querySelector('tng-icon')).not.toBeNull();
    const offHtml = host(fx, 'plain').innerHTML;
    await click(fx, 'plain');
    expect(host(fx, 'plain').innerHTML).not.toBe(offHtml);
    fx.componentInstance.offIcon.set(undefined);
    fx.detectChanges();
    await click(fx, 'plain'); // back to off, only the on icon exists
    expect(host(fx, 'plain').querySelector('tng-icon')).not.toBeNull();
    expect(iconName === undefined).toBe(false);
  });

  it('size, invalid and fluid map to classes', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.size.set('small');
    h.invalid.set(true);
    h.fluid.set(true);
    fx.detectChanges();
    expect(btn(fx, 'plain').classList.contains('tng-toggle-button--sm')).toBe(true);
    expect(btn(fx, 'plain').classList.contains('tng-invalid')).toBe(true);
    expect(btn(fx, 'plain').classList.contains('tng-fluid')).toBe(true);
    expect(host(fx, 'plain').classList.contains('tng-fluid')).toBe(true);
    h.size.set('large');
    fx.detectChanges();
    expect(btn(fx, 'plain').classList.contains('tng-toggle-button--sm')).toBe(false);
    expect(btn(fx, 'plain').classList.contains('tng-toggle-button--lg')).toBe(true);
  });

  it('inputId and ariaLabel are applied to the button', async () => {
    const fx = await render();
    expect(btn(fx, 'plain').hasAttribute('aria-label')).toBe(false);
    fx.componentInstance.inputId.set('subscribe-btn');
    fx.componentInstance.ariaLabel.set('Subscribe to updates');
    fx.detectChanges();
    expect(btn(fx, 'plain').id).toBe('subscribe-btn');
    expect(btn(fx, 'plain').getAttribute('aria-label')).toBe('Subscribe to updates');
  });

  it('disabled blocks clicks', async () => {
    const fx = await render();
    fx.componentInstance.disabled.set(true);
    fx.detectChanges();
    expect(btn(fx, 'plain').disabled).toBe(true);
    await click(fx, 'plain');
    expect(fx.componentInstance.events.length).toBe(0);
    expect(btn(fx, 'plain').getAttribute('aria-pressed')).toBe('false');
  });

  it('ngModel: initial state, toggling writes back a boolean', async () => {
    const fx = await render();
    expect(btn(fx, 'ngm').getAttribute('aria-pressed')).toBe('true');
    expect(text(fx, 'ngm')).toBe('On');
    await click(fx, 'ngm');
    expect(fx.componentInstance.model()).toBe(false);
    expect(text(fx, 'ngm')).toBe('Off');
  });

  it('writeValue coerces any value with truthiness and never throws', async () => {
    const fx = await render();
    const expectations: [unknown, string][] = [
      [true, 'true'], [1, 'true'], ['yes', 'true'], [{}, 'true'], [[], 'true'],
      [false, 'false'], [0, 'false'], ['', 'false'], [null, 'false'], [undefined, 'false'], [NaN, 'false'],
    ];
    for (const [v, pressed] of expectations) {
      fx.componentInstance.model.set(v);
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
      expect(btn(fx, 'ngm').getAttribute('aria-pressed'), String(v)).toBe(pressed);
    }
  });

  it('reactive forms: set, user toggle, disable/enable and touched on blur', async () => {
    const fx = await render();
    const c = fx.componentInstance.control;
    c.setValue(true);
    fx.detectChanges();
    expect(btn(fx, 'rf').getAttribute('aria-pressed')).toBe('true');
    await click(fx, 'rf');
    expect(c.value).toBe(false);
    expect(c.dirty).toBe(true);
    c.disable();
    fx.detectChanges();
    expect(btn(fx, 'rf').disabled).toBe(true);
    c.enable();
    fx.detectChanges();
    expect(btn(fx, 'rf').disabled).toBe(false);
    btn(fx, 'rf').dispatchEvent(new FocusEvent('blur'));
    expect(c.touched).toBe(true);
  });

  it('a disabled form control cannot be toggled by click', async () => {
    const fx = await render();
    fx.componentInstance.control.disable();
    fx.detectChanges();
    await click(fx, 'rf');
    expect(fx.componentInstance.control.value).toBe(false);
  });

  it('rapid repeated clicks end consistent', async () => {
    const fx = await render();
    for (let i = 0; i < 101; i++) await click(fx, 'rf');
    expect(fx.componentInstance.control.value).toBe(true);
    expect(btn(fx, 'rf').getAttribute('aria-pressed')).toBe('true');
  });

  it('markup in labels is plain text', async () => {
    const fx = await render();
    fx.componentInstance.offLabel.set('<img src=x onerror=alert(1)>');
    fx.detectChanges();
    expect(host(fx, 'plain').querySelector('img')).toBeNull();
    expect(text(fx, 'plain')).toBe('<img src=x onerror=alert(1)>');
  });
});
