import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngEmptyIllustration, TngEmptyState, TngResult, TngResultStatus } from './empty-state';

@Component({
  imports: [TngEmptyState, TngResult],
  template: `
    <tng-empty-state id="e" title="No invoices" description="Create one to get started." [illustration]="art()" [size]="size()">
      <button tngActions type="button">Create invoice</button>
    </tng-empty-state>
    <tng-empty-state id="lvl" title="Level" [headingLevel]="2" icon="search" />
    <tng-result id="rc" status="404" icon="home" [headingLevel]="1" />
    <tng-result id="rs" status="error"><span tngIcon id="mineR">x</span></tng-result>
    <tng-empty-state id="custom" title="Custom"><span tngIllustration id="mine">pic</span></tng-empty-state>
    <tng-result id="r" [status]="status()" [title]="rtitle()" subtitle="Sub">
      <button tngActions type="button">Back home</button>
    </tng-result>
  `,
})
class Host {
  art = signal<TngEmptyIllustration | null>('no-data');
  size = signal<'sm' | 'md' | 'lg'>('md');
  status = signal<TngResultStatus>('success');
  rtitle = signal('Payment received');
}

describe('TngEmptyState and TngResult', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const q = (f: { nativeElement: HTMLElement }, sel: string) => f.nativeElement.querySelector(sel) as HTMLElement | null;

  it('empty state shows title, description, illustration and the actions slot', async () => {
    const f = await render();
    expect(q(f, '#e .tng-empty__title')?.textContent).toBe('No invoices');
    expect(q(f, '#e .tng-empty__desc')?.textContent).toBe('Create one to get started.');
    expect(q(f, '#e .tng-empty__art svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(q(f, '#e .tng-empty__actions button')?.textContent).toBe('Create invoice');
    expect(q(f, '#e')?.hasAttribute('title')).toBe(false);
  });

  it('empty state switches illustrations, hides the art without one and applies sizes', async () => {
    const f = await render();
    const before = q(f, '#e svg')!.innerHTML;
    f.componentInstance.art.set('offline');
    f.detectChanges();
    expect(q(f, '#e svg')!.innerHTML).not.toBe(before);
    f.componentInstance.art.set(null);
    f.componentInstance.size.set('sm');
    f.detectChanges();
    expect(q(f, '#e svg')).toBeNull();
    expect(q(f, '#e')!.classList.contains('tng-empty--sm')).toBe(true);
  });

  it('empty state projects a custom illustration', async () => {
    const f = await render();
    expect(q(f, '#custom .tng-empty__art #mine')?.textContent).toBe('pic');
  });

  it('result shows an icon for status and its title, subtitle and actions', async () => {
    const f = await render();
    expect(q(f, '#r')?.getAttribute('data-status')).toBe('success');
    expect(q(f, '#r')?.getAttribute('role')).toBe('status');
    expect(q(f, '#r .tng-result__art svg')).not.toBeNull();
    expect(q(f, '#r .tng-result__title')?.textContent).toBe('Payment received');
    expect(q(f, '#r .tng-result__sub')?.textContent).toBe('Sub');
    expect(q(f, '#r .tng-result__actions button')?.textContent).toBe('Back home');
  });

  it('result shows the code and default text for HTTP statuses, and alerts on errors', async () => {
    const f = await render();
    f.componentInstance.status.set('404');
    f.componentInstance.rtitle.set('');
    f.detectChanges();
    expect(q(f, '#r .tng-result__code')?.textContent).toBe('404');
    expect(q(f, '#r .tng-result__title')?.textContent).toBe('Page not found');
    expect(q(f, '#r')?.hasAttribute('role')).toBe(false);
    f.componentInstance.status.set('error');
    f.detectChanges();
    expect(q(f, '#r')?.getAttribute('role')).toBe('alert');
    expect(q(f, '#r .tng-result__code')).toBeNull();
  });

  it('headingLevel makes the title a heading, otherwise it stays plain', async () => {
    const f = await render();
    expect(q(f, '#lvl .tng-empty__title')?.getAttribute('role')).toBe('heading');
    expect(q(f, '#lvl .tng-empty__title')?.getAttribute('aria-level')).toBe('2');
    expect(q(f, '#rc .tng-result__title')?.getAttribute('aria-level')).toBe('1');
    expect(q(f, '#e .tng-empty__title')?.hasAttribute('role')).toBe(false);
    expect(q(f, '#r .tng-result__title')?.hasAttribute('aria-level')).toBe(false);
  });

  it('icon replaces the illustration, the status graphic and the code', async () => {
    const f = await render();
    expect(q(f, '#lvl tng-icon.tng-empty__icon')).not.toBeNull();
    expect(q(f, '#lvl .tng-empty__art > svg')).toBeNull();
    expect(q(f, '#rc tng-icon.tng-result__icon')).not.toBeNull();
    expect(q(f, '#rc .tng-result__code')).toBeNull();
  });

  it('result projects a custom icon in tngIcon', async () => {
    const f = await render();
    expect(q(f, '#rs .tng-result__art #mineR')?.textContent).toBe('x');
  });
});
