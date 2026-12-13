import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngIconField, TngInputIcon } from './icon-field';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngIconField, TngInputIcon],
  template: `
    <tng-icon-field id="f">
      <tng-input-icon id="i" [name]="name()" [position]="pos()" />
      <input id="in" />
    </tng-icon-field>
    <tng-input-icon id="slot"><b id="custom">X</b></tng-input-icon>
    <tng-input-icon id="none" />
  `,
})
class Host {
  readonly name = signal<string | undefined>('search');
  readonly pos = signal<'start' | 'end'>('start');
}

describe('TngIconField / TngInputIcon', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const q = (fx: { nativeElement: HTMLElement }, s: string) => fx.nativeElement.querySelector(s) as HTMLElement;

  it('field wraps projected content with its host class', async () => {
    const fx = await render();
    const f = q(fx, '#f');
    expect(f.classList.contains('tng-icon-field')).toBe(true);
    expect(f.querySelector('#in')).toBeTruthy();
    expect(f.querySelector('#i')).toBeTruthy();
  });

  it('renders a tng-icon when name is set and none when it is not', async () => {
    const fx = await render();
    expect(q(fx, '#i').querySelector('tng-icon')).toBeTruthy();
    expect(q(fx, '#none').querySelector('tng-icon')).toBeNull();
    fx.componentInstance.name.set(undefined);
    fx.detectChanges();
    expect(q(fx, '#i').querySelector('tng-icon')).toBeNull();
    fx.componentInstance.name.set('');
    fx.detectChanges();
    expect(q(fx, '#i').querySelector('tng-icon')).toBeNull();
  });

  it('projects custom content', async () => {
    const fx = await render();
    expect(q(fx, '#slot').querySelector('#custom')?.textContent).toBe('X');
  });

  it('position toggles start/end classes', async () => {
    const fx = await render();
    const i = q(fx, '#i');
    expect(i.classList.contains('tng-input-icon--start')).toBe(true);
    expect(i.classList.contains('tng-input-icon--end')).toBe(false);
    fx.componentInstance.pos.set('end');
    fx.detectChanges();
    expect(i.classList.contains('tng-input-icon--end')).toBe(true);
    expect(i.classList.contains('tng-input-icon--start')).toBe(false);
  });

  it('an unknown position adds neither class and does not throw', async () => {
    const fx = await render();
    fx.componentInstance.pos.set('middle' as never);
    expect(() => fx.detectChanges()).not.toThrow();
    const i = q(fx, '#i');
    expect(i.classList.contains('tng-input-icon--end') || i.classList.contains('tng-input-icon--start')).toBe(false);
  });
});
