import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngCheckoutStep, TngCheckoutStepper, TngCheckoutSummary } from './checkout-stepper';

@Component({
  imports: [TngCheckoutStepper, TngCheckoutStep, TngCheckoutSummary],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <tng-checkout-stepper [(step)]="step" summaryTotal="$42.00" (stepChange)="log($event)" (complete)="done = done + 1">
      <ng-template tngCheckoutStep="cart" label="Cart"><p id="p-cart">cart body</p></ng-template>
      <ng-template tngCheckoutStep="address" label="Address" [valid]="addressOk()"><p id="p-address">address body</p></ng-template>
      <ng-template tngCheckoutStep="review" label="Review"><p id="p-review">review body</p></ng-template>
      <ng-template tngCheckoutSummary><p id="p-sum">summary body</p></ng-template>
    </tng-checkout-stepper>
  `,
})
class Host {
  step = signal<string | undefined>(undefined);
  addressOk = signal(false);
  changes: string[] = [];
  done = 0;
  log(s: string | undefined) {
    this.changes.push(s ?? "");
  }
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const heads = () => Array.from(el.querySelectorAll<HTMLButtonElement>('.tng-co__head'));
  const btn = (c: string) => el.querySelector<HTMLButtonElement>(`.tng-co__btn--${c}`)!;
  return { f, el, heads, btn };
}

describe('tng-checkout-stepper', () => {
  it('starts on the first step, shows only its panel and the summary', () => {
    const { f, el, heads } = setup();
    expect(heads().length).toBe(3);
    expect(heads()[0].getAttribute('aria-current')).toBe('step');
    expect(el.querySelector('#p-cart')).not.toBeNull();
    expect(el.querySelector('#p-address')).toBeNull();
    expect(el.querySelector('#p-sum')).not.toBeNull();
    expect(el.textContent).toContain('$42.00');
    expect(f.componentInstance.step()).toBeUndefined();
  });

  it('goes next and back and emits stepChange', () => {
    const { f, el, btn } = setup();
    btn('primary').click();
    f.detectChanges();
    expect(f.componentInstance.step()).toBe('address');
    expect(f.componentInstance.changes).toEqual(['address']);
    expect((el.querySelector('#p-cart')!.closest('section') as HTMLElement).hidden).toBe(true);
    expect(btn('back').hidden).toBe(false);
    btn('back').click();
    f.detectChanges();
    expect(f.componentInstance.step()).toBe('cart');
  });

  it('blocks next and later steps while a step is invalid, and unblocks when valid', () => {
    const { f, el, heads, btn } = setup();
    btn('primary').click();
    f.detectChanges();
    expect(btn('primary').disabled).toBe(true);
    expect(el.textContent).toContain('Complete this step to continue.');
    expect(heads()[2].disabled).toBe(true);
    btn('primary').click();
    expect(f.componentInstance.step()).toBe('address');
    f.componentInstance.addressOk.set(true);
    f.detectChanges();
    expect(btn('primary').disabled).toBe(false);
    expect(heads()[2].disabled).toBe(false);
    btn('primary').click();
    f.detectChanges();
    expect(f.componentInstance.step()).toBe('review');
  });

  it('shows done and invalid status icons for steps already left', () => {
    const { f, el, heads, btn } = setup();
    f.componentInstance.addressOk.set(true);
    f.detectChanges();
    btn('primary').click();
    f.detectChanges();
    btn('primary').click();
    f.detectChanges();
    expect(el.querySelectorAll('.tng-co__step--done').length).toBe(2);
    f.componentInstance.addressOk.set(false);
    f.detectChanges();
    expect(el.querySelectorAll('.tng-co__step--invalid').length).toBe(1);
    expect(heads()[1].textContent).toContain('needs attention');
  });

  it('keeps visited panels in the DOM so their state survives', () => {
    const { f, el, btn } = setup();
    f.componentInstance.addressOk.set(true);
    f.detectChanges();
    btn('primary').click();
    f.detectChanges();
    btn('back').click();
    f.detectChanges();
    expect(el.querySelector('#p-address')).not.toBeNull();
    expect((el.querySelector('#p-address')!.closest('section') as HTMLElement).hidden).toBe(true);
  });

  it('completes only from the last step when every step is valid', () => {
    const { f, btn } = setup();
    f.componentInstance.addressOk.set(true);
    f.detectChanges();
    btn('primary').click();
    f.detectChanges();
    btn('primary').click();
    f.detectChanges();
    expect(btn('primary').textContent!.trim()).toBe('Place order');
    btn('primary').click();
    expect(f.componentInstance.done).toBe(1);
    f.componentInstance.addressOk.set(false);
    f.detectChanges();
    expect(btn('primary').disabled).toBe(true);
    btn('primary').click();
    expect(f.componentInstance.done).toBe(1);
  });

  it('moves between step headers with the arrow keys', () => {
    const { f, heads } = setup();
    heads()[0].focus();
    heads()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    f.detectChanges();
    expect(document.activeElement).toBe(heads()[1]);
    heads()[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(heads()[0]);
  });

  it('toggles the phone summary with aria-expanded', () => {
    const { f, el } = setup();
    const t = el.querySelector<HTMLButtonElement>('.tng-co__summary-toggle')!;
    expect(t.getAttribute('aria-expanded')).toBe('false');
    t.click();
    f.detectChanges();
    expect(t.getAttribute('aria-expanded')).toBe('true');
  });
});
