import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngChoropleth, TngChoroplethClick } from './choropleth';
import { TngGeoFeatureCollection, TngLatLng } from './geo-utils';
import { TngLocationPicker } from './location-picker';
import { TNG_US_TILE_MAP } from './tile-maps';

const ISLANDS: TngGeoFeatureCollection = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', id: 'N', properties: { name: 'North Isle' }, geometry: { type: 'Polygon', coordinates: [[[0, 10], [10, 10], [10, 20], [0, 20], [0, 10]]] } },
    { type: 'Feature', id: 'S', properties: { name: 'South Isle' }, geometry: { type: 'Polygon', coordinates: [[[0, -20], [10, -20], [10, -10], [0, -10], [0, -20]]] } },
    { type: 'Feature', properties: { code: 'E', name: 'East Isles' }, geometry: { type: 'MultiPolygon', coordinates: [[[[20, 0], [25, 0], [25, 5], [20, 5], [20, 0]]], [[[30, 0], [35, 0], [35, 5], [30, 5], [30, 0]]]] } },
  ],
};

@Component({
  imports: [TngChoropleth, TngLocationPicker, FormsModule, ReactiveFormsModule],
  template: `
    <tng-choropleth id="tiles" [tiles]="us" [values]="values" [(selected)]="selected" (regionClick)="clicks.push($event)" ariaLabel="US map" />
    <tng-choropleth id="geo" [features]="islands" idProperty="code" [values]="{ N: 5, S: 15 }" />
    <tng-location-picker id="lp" [(ngModel)]="point" />
    <tng-location-picker id="rf" [formControl]="control" />
  `,
})
class Host {
  us = TNG_US_TILE_MAP;
  islands = ISLANDS;
  values = { CA: 10, TX: 40, NY: 25 };
  selected = signal<string[]>([]);
  clicks: TngChoroplethClick[] = [];
  point: TngLatLng | null = null;
  control = new FormControl<TngLatLng | null>({ lat: 10, lng: 20 });
}

async function render() {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  return f;
}

const key = (el: Element, k: string, init: KeyboardEventInit = {}) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }));

describe('tng-choropleth', () => {
  it('draws one region per tile with value labels and a no-data pattern', async () => {
    const f = await render();
    const root = f.nativeElement.querySelector('#tiles') as HTMLElement;
    expect(root.querySelectorAll('.tng-choropleth__region').length).toBe(51);
    expect(root.querySelector('[aria-label^="California"]')?.getAttribute('aria-label')).toBe('California: 10');
    const none = root.querySelector('[aria-label^="Ohio"]') as HTMLElement;
    expect(none.getAttribute('aria-label')).toBe('Ohio: No data');
    expect((none.querySelector('.tng-choropleth__shape') as SVGElement).style.fill).toContain('tng-cc-nodata');
    expect(root.querySelector('.tng-choropleth__legend')?.textContent).toContain('No data');
  });

  it('selects a region by click and reports it', async () => {
    const f = await render();
    const ca = f.nativeElement.querySelector('#tiles [aria-label^="California"]') as HTMLElement;
    ca.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    f.detectChanges();
    expect(f.componentInstance.selected()).toEqual(['CA']);
    expect(f.componentInstance.clicks[0]).toEqual(jasmineLike({ id: 'CA', name: 'California', value: 10 }));
    expect(ca.getAttribute('aria-pressed')).toBe('true');
    ca.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    f.detectChanges();
    expect(f.componentInstance.selected()).toEqual([]);
  });

  it('moves between regions with the arrow keys and selects with Enter', async () => {
    const f = await render();
    const root = f.nativeElement.querySelector('#tiles') as HTMLElement;
    const ca = root.querySelector('[aria-label^="California"]') as HTMLElement;
    key(ca, 'ArrowRight');
    f.detectChanges();
    const ut = root.querySelector('[aria-label^="Utah"]') as HTMLElement;
    expect(ut.getAttribute('tabindex')).toBe('0');
    expect(ca.getAttribute('tabindex')).toBe('-1');
    key(ut, 'ArrowDown');
    f.detectChanges();
    expect((root.querySelector('[aria-label^="Arizona"]') as HTMLElement).getAttribute('tabindex')).toBe('0');
    key(root.querySelector('[aria-label^="Arizona"]') as Element, 'Enter');
    f.detectChanges();
    expect(f.componentInstance.selected()).toEqual(['AZ']);
    key(root.querySelector('[aria-label^="Arizona"]') as Element, 'Home');
    f.detectChanges();
    expect(root.querySelector('[data-idx="0"]')?.getAttribute('tabindex')).toBe('0');
    // exactly one region is in the tab order
    expect(root.querySelectorAll('.tng-choropleth__region[tabindex="0"]').length).toBe(1);
  });

  it('draws GeoJSON polygons, taking ids from a property and names from properties', async () => {
    const f = await render();
    const root = f.nativeElement.querySelector('#geo') as HTMLElement;
    const regions = root.querySelectorAll('.tng-choropleth__region');
    expect(regions.length).toBe(3);
    expect(root.querySelector('[aria-label="North Isle: 5"]')).toBeTruthy();
    expect(root.querySelector('[aria-label="East Isles: No data"]')).toBeTruthy();
    const d = (regions[2].querySelector('path') as SVGPathElement).getAttribute('d') ?? '';
    expect((d.match(/M/g) ?? []).length).toBe(2);
  });

  it('simplifies outlines more at low zoom than at high zoom', async () => {
    TestBed.resetTestingModule();
    const ring: number[][] = [];
    for (let i = 0; i <= 720; i++) ring.push([10 * Math.cos((i * Math.PI) / 360), 10 * Math.sin((i * Math.PI) / 360)]);
    const fc: TngGeoFeatureCollection = { type: 'FeatureCollection', features: [{ type: 'Feature', id: 'C', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }] };
    const fx = TestBed.createComponent(TngChoropleth);
    fx.componentRef.setInput('features', fc);
    fx.componentRef.setInput('simplify', 3);
    fx.detectChanges();
    const points = () => ((fx.nativeElement.querySelector('path.tng-choropleth__shape') as SVGPathElement).getAttribute('d') ?? '').split('L').length;
    const coarse = points();
    expect(coarse).toBeLessThan(721);
    fx.componentInstance.zoomBy(6);
    fx.detectChanges();
    expect(points()).toBeGreaterThan(coarse);
    fx.componentInstance.resetView();
    fx.detectChanges();
    expect(points()).toBe(coarse);
  });

  it('zoom buttons change the transform and reset restores it', async () => {
    const f = await render();
    const root = f.nativeElement.querySelector('#tiles') as HTMLElement;
    const g = () => root.querySelector('svg > g')?.getAttribute('transform') ?? '';
    expect(g()).toContain('scale(1)');
    (root.querySelector('[aria-label="Zoom in"]') as HTMLElement).click();
    f.detectChanges();
    expect(g()).toContain('scale(1.6)');
    (root.querySelector('[aria-label="Reset view"]') as HTMLElement).click();
    f.detectChanges();
    expect(g()).toContain('scale(1)');
  });
});

describe('tng-location-picker', () => {
  const plane = (f: { nativeElement: HTMLElement }, id: string) => f.nativeElement.querySelector(`#${id} .tng-location-picker__plane`) as HTMLElement;
  const fields = (f: { nativeElement: HTMLElement }, id: string) => Array.from(f.nativeElement.querySelectorAll(`#${id} input`)) as HTMLInputElement[];

  it('nudges with the arrows, finer with Shift, and writes to ngModel', async () => {
    const f = await render();
    const p = plane(f, 'lp');
    key(p, 'ArrowUp');
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.point).toEqual({ lat: 1, lng: 0 });
    key(p, 'ArrowRight', { shiftKey: true });
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.point).toEqual({ lat: 1, lng: 0.01 });
    key(p, 'PageDown');
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.point?.lat).toBe(-9);
    expect(fields(f, 'lp')[0].value).toBe('-9');
    expect(f.nativeElement.querySelector('#lp .tng-location-picker__pin')).toBeTruthy();
    key(p, 'Delete');
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.point).toBeNull();
  });

  it('never leaves the valid range', async () => {
    const f = await render();
    f.componentInstance.control.setValue({ lat: 89.5, lng: 179.9 });
    f.detectChanges();
    const p = plane(f, 'rf');
    key(p, 'ArrowUp');
    key(p, 'ArrowRight');
    f.detectChanges();
    expect(f.componentInstance.control.value).toEqual({ lat: 90, lng: 180 });
  });

  it('shows the model value in the fields and the readout in both formats', async () => {
    const f = await render();
    await f.whenStable();
    f.detectChanges();
    const [lat, lng] = fields(f, 'rf');
    expect(lat.value).toBe('10');
    expect(lng.value).toBe('20');
    const readout = () => (f.nativeElement.querySelector('#rf .tng-location-picker__readout') as HTMLElement).textContent;
    expect(readout()).toContain('10, 20');
    (f.nativeElement.querySelectorAll('#rf .tng-location-picker__seg button')[1] as HTMLElement).click();
    f.detectChanges();
    expect(readout()).toContain('10°0′0.0″ N, 20°0′0.0″ E');
  });

  it('validates typed numbers and only commits a valid pair', async () => {
    const f = await render();
    const [lat, lng] = fields(f, 'lp');
    const type = (el: HTMLInputElement, text: string) => {
      el.value = text;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      f.detectChanges();
    };
    type(lat, '91');
    type(lng, '20');
    expect(lat.getAttribute('aria-invalid')).toBe('true');
    expect(f.nativeElement.querySelector('#lp .tng-location-picker__error')?.textContent).toContain('between -90 and 90');
    expect(f.componentInstance.point).toBeNull();
    type(lat, `40°42′46″N`);
    expect(lat.getAttribute('aria-invalid')).toBeNull();
    await f.whenStable();
    expect(f.componentInstance.point?.lat).toBeCloseTo(40.712778, 5);
    expect(f.componentInstance.point?.lng).toBe(20);
    type(lng, '200');
    expect(lng.getAttribute('aria-invalid')).toBe('true');
    expect(f.componentInstance.point?.lng).toBe(20);
    type(lat, '');
    type(lng, '');
    await f.whenStable();
    expect(f.componentInstance.point).toBeNull();
  });

  it('honours a disabled reactive control', async () => {
    const f = await render();
    f.componentInstance.control.disable();
    f.detectChanges();
    expect(plane(f, 'rf').getAttribute('tabindex')).toBe('-1');
    key(plane(f, 'rf'), 'ArrowUp');
    expect(f.componentInstance.control.value).toEqual({ lat: 10, lng: 20 });
    expect(fields(f, 'rf')[0].disabled).toBe(true);
  });

  it('reports a refused location request', async () => {
    const f = await render();
    const original = Object.getOwnPropertyDescriptor(Navigator.prototype, 'geolocation');
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: (_ok: unknown, err: (e: { code: number }) => void) => err({ code: 1 }) },
    });
    try {
      const btn = Array.from(f.nativeElement.querySelectorAll('#lp .tng-location-picker__btn')).find((b) => (b as HTMLElement).textContent?.includes('Use my location')) as HTMLElement;
      btn.click();
      f.detectChanges();
      expect(f.nativeElement.querySelector('#lp .tng-location-picker__status')?.textContent).toContain('denied');
      expect(f.componentInstance.point).toBeNull();
    } finally {
      delete (navigator as unknown as Record<string, unknown>)['geolocation'];
      if (original) Object.defineProperty(Navigator.prototype, 'geolocation', original);
    }
  });
});

/** A partial-object matcher that works without the jasmine global. */
function jasmineLike(partial: Record<string, unknown>) {
  return expect.objectContaining(partial);
}
