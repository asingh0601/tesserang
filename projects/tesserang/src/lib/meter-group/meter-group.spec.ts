import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngMeterGroup, TngMeterItem } from './meter-group';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngMeterGroup],
  template: `
    <tng-meter-group
      [value]="value()"
      [max]="max()"
      [orientation]="orientation()"
      [showLegend]="showLegend()"
      [legendPosition]="legendPosition()"
      [showPercent]="showPercent()"
      [ariaLabel]="label()"
    />
  `,
})
class Host {
  value = signal<TngMeterItem[]>([
    { label: 'Apps', value: 30 },
    { label: 'Media', value: 20, color: 'rgb(1, 2, 3)' },
    { label: 'Docs', value: 10 },
  ]);
  max = signal<number | string>(100);
  orientation = signal<'horizontal' | 'vertical'>('horizontal');
  showLegend = signal(true);
  legendPosition = signal<'start' | 'end'>('end');
  showPercent = signal(false);
  label = signal('Storage');
}

describe('TngMeterGroup', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  async function settle(fx: Awaited<ReturnType<typeof render>>) {
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
  }
  const root = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('tng-meter-group') as HTMLElement;
  const bar = (fx: { nativeElement: HTMLElement }) => root(fx).querySelector('.tng-meter__bar') as HTMLElement;
  const segs = (fx: { nativeElement: HTMLElement }) => Array.from(root(fx).querySelectorAll<HTMLElement>('.tng-meter__seg'));
  const items = (fx: { nativeElement: HTMLElement }) => Array.from(root(fx).querySelectorAll('.tng-meter__item')).map((e) => e.textContent!.replace(/\s+/g, ' ').trim());

  it('renders a meter role with aria range, total and a text summary', async () => {
    const fx = await render();
    const b = bar(fx);
    expect(b.getAttribute('role')).toBe('meter');
    expect(b.getAttribute('aria-valuemin')).toBe('0');
    expect(b.getAttribute('aria-valuemax')).toBe('100');
    expect(b.getAttribute('aria-valuenow')).toBe('60');
    expect(b.getAttribute('aria-valuetext')).toBe('Apps 30, Media 20, Docs 10');
    expect(b.getAttribute('aria-label')).toBe('Storage');
  });

  it('segments get proportional flex-basis, titles and colours (custom wins, defaults rotate)', async () => {
    const fx = await render();
    const s = segs(fx);
    expect(s.length).toBe(3);
    expect(s.map((e) => e.style.flexBasis)).toEqual(['30%', '20%', '10%']);
    expect(s[1].style.background).toContain('rgb(1, 2, 3)');
    expect(s[0].style.background).toContain('var(--tng-primary)');
    expect(s[2].style.background).toContain('var(--tng-warning)');
    expect(s[0].title).toBe('Apps: 30');
  });

  it('legend lists labels and values; showPercent adds rounded percentages', async () => {
    const fx = await render();
    expect(items(fx)).toEqual(['Apps30', 'Media20', 'Docs10']);
    fx.componentInstance.showPercent.set(true);
    await settle(fx);
    expect(items(fx)).toEqual(['Apps30 (30%)', 'Media20 (20%)', 'Docs10 (10%)']);
  });

  it('showLegend false removes the legend', async () => {
    const fx = await render();
    fx.componentInstance.showLegend.set(false);
    await settle(fx);
    expect(root(fx).querySelector('.tng-meter__legend')).toBeNull();
  });

  it('orientation and legendPosition toggle host classes', async () => {
    const fx = await render();
    fx.componentInstance.orientation.set('vertical');
    fx.componentInstance.legendPosition.set('start');
    await settle(fx);
    expect(root(fx).classList.contains('tng-meter--vertical')).toBe(true);
    expect(root(fx).classList.contains('tng-meter--legend-start')).toBe(true);
    fx.componentInstance.orientation.set('horizontal');
    fx.componentInstance.legendPosition.set('end');
    await settle(fx);
    expect(root(fx).classList.contains('tng-meter--vertical')).toBe(false);
    expect(root(fx).classList.contains('tng-meter--legend-start')).toBe(false);
  });

  it('max scales the segments', async () => {
    const fx = await render();
    fx.componentInstance.max.set(200);
    await settle(fx);
    expect(segs(fx).map((e) => e.style.flexBasis)).toEqual(['15%', '10%', '5%']);
    expect(bar(fx).getAttribute('aria-valuemax')).toBe('200');
  });

  it('empty and undefined-ish values render an empty bar', async () => {
    const fx = await render();
    fx.componentInstance.value.set([]);
    await settle(fx);
    expect(segs(fx).length).toBe(0);
    expect(bar(fx).getAttribute('aria-valuenow')).toBe('0');
    expect(bar(fx).getAttribute('aria-valuetext')).toBe('');
  });

  it('negative values count as zero', async () => {
    const fx = await render();
    fx.componentInstance.value.set([{ label: 'A', value: -50 }, { label: 'B', value: 25 }]);
    await settle(fx);
    expect(segs(fx).map((e) => e.style.flexBasis)).toEqual(['0%', '25%']);
    expect(bar(fx).getAttribute('aria-valuenow')).toBe('25');
  });

  it('a segment above max is capped at 100 percent', async () => {
    const fx = await render();
    fx.componentInstance.value.set([{ label: 'Huge', value: 1e12 }]);
    fx.componentInstance.showPercent.set(true);
    await settle(fx);
    expect(segs(fx)[0].style.flexBasis).toBe('100%');
    expect(items(fx)[0]).toContain('(100%)');
  });

  it('max of 0 falls back to 1 instead of dividing by zero', async () => {
    const fx = await render();
    fx.componentInstance.max.set(0);
    fx.componentInstance.value.set([{ label: 'A', value: 0.5 }]);
    await settle(fx);
    expect(segs(fx)[0].style.flexBasis).toBe('50%');
  });

  it('NaN item values and NaN max do not throw', async () => {
    const fx = await render();
    fx.componentInstance.value.set([{ label: 'A', value: NaN }]);
    fx.componentInstance.max.set('abc');
    await expect(settle(fx)).resolves.toBeUndefined();
    expect(segs(fx).length).toBe(1);
  });

  it('duplicate labels and many segments render one segment each', async () => {
    const fx = await render();
    fx.componentInstance.value.set(Array.from({ length: 300 }, () => ({ label: 'Same', value: 0.1 })));
    await settle(fx);
    expect(segs(fx).length).toBe(300);
    expect(root(fx).querySelectorAll('.tng-meter__item').length).toBe(300);
  });

  it('an item with an icon renders tng-icon instead of the swatch', async () => {
    const fx = await render();
    fx.componentInstance.value.set([{ label: 'A', value: 10, icon: 'check' }, { label: 'B', value: 10 }]);
    await settle(fx);
    const li = root(fx).querySelectorAll('.tng-meter__item');
    expect(li[0].querySelector('tng-icon')).toBeTruthy();
    expect(li[0].querySelector('.tng-meter__swatch')).toBeNull();
    expect(li[1].querySelector('.tng-meter__swatch')).toBeTruthy();
  });

  it('labels are rendered as text, not HTML', async () => {
    const fx = await render();
    fx.componentInstance.value.set([{ label: '<img src=x onerror=alert(1)>', value: 10 }]);
    await settle(fx);
    expect(root(fx).querySelector('img')).toBeNull();
  });
});
