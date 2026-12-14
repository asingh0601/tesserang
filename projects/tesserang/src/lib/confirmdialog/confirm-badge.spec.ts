import { ChangeDetectionStrategy, Component, TemplateRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TngConfirm, TngConfirmDialog } from './confirmdialog';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngConfirmDialog],
  template: `
    <tng-confirm-dialog />
    <ng-template #msg let-req><b class="name">Ada</b> will be removed</ng-template>
  `,
})
class Host {
  readonly msg = viewChild.required<TemplateRef<unknown>>('msg');
}

describe('TngConfirm badge appearance and template message', () => {
  let rects: { mockRestore(): void };
  beforeEach(() => {
    rects = vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
  });
  afterEach(() => {
    rects.mockRestore();
    document.body.querySelectorAll('.tng-dialog__mask').forEach((e) => e.remove());
    document.body.removeAttribute('style');
  });

  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    const flush = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    return { fx, flush, service: TestBed.inject(TngConfirm) };
  }
  const panel = () => document.body.querySelector('.tng-dialog') as HTMLElement | null;

  it('badge appearance adds the badge and stack classes with the severity', async () => {
    const { service, flush } = await render();
    service.confirm({ message: 'Delete?', severity: 'danger', appearance: 'badge' });
    await flush();
    const c = panel()!.classList;
    expect(c.contains('tng-confirm--badge')).toBe(true);
    expect(c.contains('tng-confirm--stack')).toBe(true);
    expect(c.contains('tng-confirm--danger')).toBe(true);
    service.close();
  });

  it('plain appearance has no badge class and no phone stacking', async () => {
    const { service, flush } = await render();
    service.confirm({ message: 'Sure?', severity: 'info' });
    await flush();
    expect(panel()!.classList.contains('tng-confirm--badge')).toBe(false);
    expect(panel()!.classList.contains('tng-confirm--stack')).toBe(false);
    service.close();
  });

  it('stackButtonsOnPhone can be turned on for plain and off for badge', async () => {
    const { service, flush } = await render();
    service.confirm({ message: 'a', stackButtonsOnPhone: true });
    await flush();
    expect(panel()!.classList.contains('tng-confirm--stack')).toBe(true);
    service.confirm({ message: 'b', appearance: 'badge', stackButtonsOnPhone: false });
    await flush();
    expect(panel()!.classList.contains('tng-confirm--stack')).toBe(false);
    service.close();
  });

  it('a template message renders its markup', async () => {
    const { fx, service, flush } = await render();
    service.confirm({ message: fx.componentInstance.msg() });
    await flush();
    expect(document.body.querySelector('.tng-confirm__message .name')?.textContent).toBe('Ada');
    service.close();
  });

  it('a string message still renders as text', async () => {
    const { service, flush } = await render();
    service.confirm({ message: 'Plain text' });
    await flush();
    expect(document.body.querySelector('.tng-confirm__message')?.textContent?.trim()).toBe('Plain text');
    service.close();
  });
});
