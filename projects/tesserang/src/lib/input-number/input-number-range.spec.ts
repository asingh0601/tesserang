import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TngInputNumber } from './input-number';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngInputNumber, ReactiveFormsModule],
  template: `<tng-input-number [formControl]="ctl" [min]="0" [max]="100" [outOfRange]="mode" [keepDecimals]="keep" [format]="true" />`,
})
class Host {
  ctl = new FormControl<number | null>(null);
  mode: 'clamp' | 'invalid' = 'invalid';
  keep = false;
}

function type(el: HTMLInputElement, text: string) {
  el.focus();
  el.value = text;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.blur();
}

describe('tng-input-number outOfRange and keepDecimals', () => {
  const make = (setup?: (h: Host) => void) => {
    const f = TestBed.createComponent(Host);
    setup?.(f.componentInstance);
    f.detectChanges();
    return f;
  };

  it('invalid mode keeps the typed value, sets the max error and aria-invalid', () => {
    const f = make();
    const el = (f.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
    type(el, '150');
    f.detectChanges();
    expect(f.componentInstance.ctl.value).toBe(150);
    expect(f.componentInstance.ctl.errors?.['max']).toBeTruthy();
    expect(el.getAttribute('aria-invalid')).toBe('true');
    type(el, '40');
    f.detectChanges();
    expect(f.componentInstance.ctl.errors).toBeNull();
    expect(el.getAttribute('aria-invalid')).toBeNull();
  });

  it('invalid mode reports the min error', () => {
    const f = make();
    const el = (f.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
    type(el, '-5');
    f.detectChanges();
    expect(f.componentInstance.ctl.errors?.['min']).toBeTruthy();
  });

  it('clamp mode still clamps and adds no error', () => {
    const f = make((h) => (h.mode = 'clamp'));
    const el = (f.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
    type(el, '150');
    f.detectChanges();
    expect(f.componentInstance.ctl.value).toBe(100);
    expect(f.componentInstance.ctl.errors).toBeNull();
  });

  it('keepDecimals does not round to the locale default', () => {
    const f = make((h) => (h.keep = true));
    const el = (f.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
    type(el, '12.34567');
    f.detectChanges();
    expect(f.componentInstance.ctl.value).toBe(12.34567);
  });

  it('without keepDecimals the locale default rounds to 3 digits', () => {
    const f = make();
    const el = (f.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
    type(el, '12.34567');
    f.detectChanges();
    expect(f.componentInstance.ctl.value).toBe(12.346);
  });
});
