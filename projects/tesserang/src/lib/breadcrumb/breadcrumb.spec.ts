import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { TngBreadcrumb, TngBreadcrumbItem } from './breadcrumb';

const TRAIL: TngBreadcrumbItem[] = [
  { label: 'Home', link: '/' },
  { label: 'Components', link: '/components' },
  { label: 'Data', link: '/data' },
  { label: 'Grids', link: '/grids' },
  { label: 'Data grid' },
];

@Component({
  imports: [TngBreadcrumb],
  template: `<tng-breadcrumb [items]="items" [maxItems]="max" moreLabel="Show more" />`,
})
class Host {
  items = TRAIL;
  max: number | undefined = undefined;
}

async function render(max?: number) {
  TestBed.configureTestingModule({ imports: [Host], providers: [provideRouter([])] });
  const f = TestBed.createComponent(Host);
  f.componentInstance.max = max;
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  return f;
}
const labels = (f: { nativeElement: unknown }) =>
  Array.from((f.nativeElement as HTMLElement).querySelectorAll('a, span.is-current, .tng-breadcrumb__more')).map((e) => e.textContent!.trim());

describe('TngBreadcrumb maxItems', () => {
  afterEach(() => document.body.querySelectorAll('.tng-menu--popup').forEach((n) => n.closest('div[class*=overlay], div')?.remove()));

  it('shows every item by default', async () => {
    const f = await render();
    expect(labels(f)).toEqual(['Home', 'Components', 'Data', 'Grids', 'Data grid']);
    expect((f.nativeElement as HTMLElement).querySelector('.tng-breadcrumb__more')).toBeNull();
    expect((f.nativeElement as HTMLElement).querySelector('[aria-current=page]')!.textContent).toContain('Data grid');
  });

  it('collapses the middle into an ellipsis, keeping the first and the last items', async () => {
    const f = await render(3);
    expect(labels(f)).toEqual(['Home', '…', 'Grids', 'Data grid']);
    expect((f.nativeElement as HTMLElement).querySelector('.tng-breadcrumb__more')!.getAttribute('aria-label')).toBe('Show more');
  });

  it('does not collapse when the trail fits', async () => {
    const f = await render(5);
    expect((f.nativeElement as HTMLElement).querySelector('.tng-breadcrumb__more')).toBeNull();
  });

  it('opens a menu of the hidden items from the keyboard and navigates', async () => {
    const f = await render(3);
    const router = TestBed.inject(Router);
    const nav = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const btn = (f.nativeElement as HTMLElement).querySelector('.tng-breadcrumb__more') as HTMLButtonElement;
    btn.focus();
    btn.click();
    f.detectChanges();
    await f.whenStable();
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    const items = Array.from(document.body.querySelectorAll<HTMLElement>('[role=menuitem]'));
    expect(items.map((i) => i.textContent!.trim())).toEqual(['Components', 'Data']);
    expect(document.activeElement).toBe(items[0]);
    items[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(items[1]);
    items[1].click();
    expect(nav).toHaveBeenCalledWith('/data');
  });
});
