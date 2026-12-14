import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { TngFilterBar, TngFilterGroup } from './filter-bar';

@Component({ template: '' })
class Page {}

@Component({
  imports: [TngFilterBar, TngFilterGroup],
  template: `
    <tng-filter-bar [(value)]="value" [queryParams]="sync()">
      <tng-filter-group label="Status" name="status"><input /></tng-filter-group>
      <tng-filter-group label="Agency" name="agency"><input /></tng-filter-group>
    </tng-filter-bar>
  `,
})
class Host {
  value = signal<Record<string, unknown>>({});
  sync = signal<boolean | string>(true);
}

@Component({
  imports: [TngFilterBar, TngFilterGroup],
  template: `<tng-filter-bar [(value)]="value"><tng-filter-group name="status"><input /></tng-filter-group></tng-filter-bar>`,
})
class NoRouterHost {
  value = signal<Record<string, unknown>>({ status: 'open' });
}

async function settle(f: { detectChanges(): void; whenStable(): Promise<unknown> }) {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  await f.whenStable();
}

describe('TngFilterBar query params', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: Page }])] }));

  it('restores the filters from the address on start', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/cases?status=open&other=1');
    const f = TestBed.createComponent(Host);
    await settle(f);
    expect(f.componentInstance.value()).toEqual({ status: 'open' });
  });

  it('writes changes back, keeps other parameters and removes emptied filters', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/cases?other=1');
    const f = TestBed.createComponent(Host);
    await settle(f);
    f.componentInstance.value.set({ status: 'open', agency: ['7', '9'] });
    await settle(f);
    await new Promise((r) => setTimeout(r));
    expect(router.url).toContain('other=1');
    expect(router.url).toContain('status=open');
    expect(router.url).toContain('agency=7&agency=9');
    f.componentInstance.value.set({ status: '' });
    await settle(f);
    await new Promise((r) => setTimeout(r));
    expect(router.url).not.toContain('status=');
    expect(router.url).not.toContain('agency=');
    expect(router.url).toContain('other=1');
  });

  it('uses a string as a prefix', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/cases?f_status=closed');
    const f = TestBed.createComponent(Host);
    f.componentInstance.sync.set('f_');
    await settle(f);
    expect(f.componentInstance.value()).toEqual({ status: 'closed' });
    f.componentInstance.value.set({ status: 'open' });
    await settle(f);
    await new Promise((r) => setTimeout(r));
    expect(router.url).toContain('f_status=open');
  });

  it('does nothing when the sync is off', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/cases?status=open');
    const f = TestBed.createComponent(Host);
    f.componentInstance.sync.set(false);
    await settle(f);
    expect(f.componentInstance.value()).toEqual({});
    f.componentInstance.value.set({ status: 'x' });
    await settle(f);
    await new Promise((r) => setTimeout(r));
    expect(router.url).toBe('/cases?status=open');
  });
});

describe('TngFilterBar without a router', () => {
  it('works as before', async () => {
    TestBed.configureTestingModule({});
    const f = TestBed.createComponent(NoRouterHost);
    await settle(f);
    expect(f.componentInstance.value()).toEqual({ status: 'open' });
  });
});
