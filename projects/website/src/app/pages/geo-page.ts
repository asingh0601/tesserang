import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TngButton } from 'tesserang';
import { TNG_US_TILE_MAP, TNG_WORLD_TILE_MAP, TNG_WORLD_TILE_MAP_FULL, TngChoropleth, TngChoroplethClick, TngGeoFeatureCollection, TngLatLng, TngLocationPicker, TngProjectionName } from 'tesserang/geo';
import { DemoBlock } from '../shared/demo-block';

const lines = (...l: string[]) => l.join('\n');

/** A wobbly closed ring around a centre; the wobble is deterministic so the demo looks the same every time. */
function blob(cx: number, cy: number, rx: number, ry: number, n: number, seed: number, flip = false): number[][] {
  const pts: number[][] = [];
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n;
    const r = 1 + 0.18 * Math.sin(3 * a + seed) + 0.1 * Math.sin(7 * a + seed * 2) + 0.05 * Math.sin(17 * a + seed * 3) + 0.02 * Math.sin(41 * a + seed * 5);
    pts.push([Math.round((cx + rx * r * Math.cos(a)) * 1000) / 1000, Math.round((cy + ry * r * Math.sin(a)) * 1000) / 1000]);
  }
  if (flip) pts.reverse();
  pts.push(pts[0]);
  return pts;
}

/** A made-up archipelago (Aldmere, Brindle, Corvane, Dunmoor, Eskerry and Fenwick); it is not a real place. */
const ISLANDS: TngGeoFeatureCollection = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', id: 'ALD', properties: { name: 'Aldmere' }, geometry: { type: 'Polygon', coordinates: [blob(0, 10, 7, 5, 600, 1), blob(0.5, 10, 1.6, 1.1, 24, 4, true)] } },
    { type: 'Feature', id: 'BRI', properties: { name: 'Brindle' }, geometry: { type: 'Polygon', coordinates: [blob(15, 15, 5.5, 4, 400, 2)] } },
    { type: 'Feature', id: 'COR', properties: { name: 'Corvane' }, geometry: { type: 'Polygon', coordinates: [blob(29, 9, 6, 5.5, 500, 3)] } },
    { type: 'Feature', id: 'DUN', properties: { name: 'Dunmoor' }, geometry: { type: 'Polygon', coordinates: [blob(6, -6, 6.5, 4.5, 450, 5)] } },
    { type: 'Feature', id: 'ESK', properties: { name: 'Eskerry' }, geometry: { type: 'Polygon', coordinates: [blob(21, -3, 4.5, 3.5, 300, 6)] } },
    {
      type: 'Feature',
      id: 'FEN',
      properties: { name: 'Fenwick and the Skerries' },
      geometry: { type: 'MultiPolygon', coordinates: [[blob(34, -12, 5, 3.5, 350, 7)], [blob(27, -14, 1.6, 1.2, 40, 8)], [blob(40, -6, 1.2, 1, 30, 9)]] },
    },
  ],
};

function countVertices(fc: TngGeoFeatureCollection): number {
  let n = 0;
  for (const f of fc.features) {
    const g = f.geometry;
    if (!g) continue;
    const polys = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates) as number[][][][];
    for (const poly of polys) for (const ring of poly) n += ring.length;
  }
  return n;
}

/** A repeatable stand-in metric per region (not real data). */
function demoValue(id: string, offset: number): number {
  let h = offset;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 1009;
  return Math.round((h / 1009) * 1000) / 10;
}

@Component({
  imports: [TngChoropleth, TngLocationPicker, TngButton, FormsModule, ReactiveFormsModule, JsonPipe, DemoBlock],
  template: `
    <h1>Map and location picker</h1>
    <p class="lead">
      Two map components that need no map service, no tiles and no data package. <code>tng-choropleth</code> colours regions by a number, either on a built-in abstract tile map
      (one square per US state, about fifty major countries, or all 206 countries and territories) or on GeoJSON polygons your app provides. <code>tng-location-picker</code> chooses a latitude and longitude on a plain
      gridded plane. The projections (equirectangular, Mercator and an Albers-style conic) are written in the library.
    </p>

    <h2 id="choropleth">Region map</h2>

    <web-demo title="Tile map with values" [code]="tileCode">
      <div class="row">
        <button tng-button size="sm" [variant]="tileKind() === 'us' ? 'solid' : 'outline'" (click)="tileKind.set('us')">US states</button>
        <button tng-button size="sm" [variant]="tileKind() === 'world' ? 'solid' : 'outline'" (click)="tileKind.set('world')">World</button>
        <button tng-button size="sm" [variant]="tileKind() === 'all' ? 'solid' : 'outline'" (click)="tileKind.set('all')">All countries</button>
      </div>
      <tng-choropleth
        [tiles]="tileKind() === 'us' ? usTiles : tileKind() === 'all' ? allTiles : worldTiles"
        [values]="tileKind() === 'us' ? usValues : tileKind() === 'all' ? allValues : worldValues"
        [(selected)]="picked"
        (regionClick)="last.set($event)"
        [legendTitle]="tileKind() === 'us' ? 'Orders per 10,000 residents' : 'Index (0 to 100)'"
        [ariaLabel]="tileKind() === 'us' ? 'Orders per 10,000 residents by US state' : 'Index by country'"
      />
      <p class="muted">
        Selected: <code>{{ picked().join(', ') || 'none' }}</code>
        @if (last(); as l) {
          · last click: <code>{{ l.name }} = {{ l.formatted || 'no data' }}</code>
        }
      </p>
    </web-demo>

    <web-demo title="Custom colours, domain, multiple selection and tooltip" [code]="customCode">
      <tng-choropleth
        [tiles]="usTiles"
        [values]="usValues"
        [colors]="warm"
        [domain]="[0, 100]"
        [multiple]="true"
        [formatValue]="percent"
        legendTitle="Share of orders shipped late"
        ariaLabel="Late shipments by US state"
        wheelZoom="always"
        [(selected)]="multi"
      >
        <ng-template #tooltip let-r>
          <strong>{{ r.name }}</strong>
          <span>{{ r.value === null ? 'No orders yet' : r.formatted + ' late' }}</span>
        </ng-template>
      </tng-choropleth>
      <p class="muted">{{ multi().length }} states selected. The wheel zooms here without Ctrl.</p>
    </web-demo>

    <web-demo title="GeoJSON islands with a choice of projection" [code]="geoCode">
      <div class="row">
        @for (p of projections; track p) {
          <button tng-button size="sm" [variant]="projection() === p ? 'solid' : 'outline'" (click)="projection.set(p)">{{ p }}</button>
        }
      </div>
      <tng-choropleth
        [features]="islands"
        [values]="islandValues"
        [projection]="projection()"
        [albers]="{ centerLng: 20, centerLat: 0, parallels: [-5, 15] }"
        legendTitle="Residents per square kilometre"
        ariaLabel="Population density of the fictional archipelago"
        [steps]="4"
      />
      <p class="muted">
        An invented archipelago of {{ islands.features.length }} features and {{ vertices }} vertices. Fenwick has no value, so it shows the no-data pattern. Zoom in with the buttons, a
        pinch or Ctrl plus the wheel: outlines are re-simplified for the zoom level (Douglas-Peucker) and cached. Drag to pan.
      </p>
    </web-demo>

    <h2 id="picker">Location picker</h2>

    <web-demo title="Location picker in a form" [code]="formCode">
      <form [formGroup]="form" class="stack">
        <tng-location-picker formControlName="place" />
        <p class="muted">Form value: <code>{{ form.value | json }}</code> · valid: <code>{{ form.valid }}</code></p>
        <div class="row">
          <button tng-button size="sm" variant="outline" type="button" (click)="form.controls.place.setValue({ lat: 48.8584, lng: 2.2945 })">Set 48.8584, 2.2945</button>
          <button tng-button size="sm" variant="outline" type="button" (click)="form.controls.place.setValue(null)">Clear</button>
          <button tng-button size="sm" variant="outline" type="button" (click)="toggleDisabled()">Toggle disabled</button>
        </div>
      </form>
    </web-demo>

    <web-demo title="Island outline, Mercator and two-way value" [code]="islandPickerCode">
      <tng-location-picker
        [(value)]="islandPoint"
        projection="mercator"
        [extent]="[-10, -25, 50, 30]"
        [graticuleStep]="10"
        [features]="islands"
        [step]="0.5"
        [fineStep]="0.05"
        [showLocate]="false"
        format="dms"
      />
      <p class="muted">Value: <code>{{ islandPoint() ? islandPoint()?.lat + ', ' + islandPoint()?.lng : 'none' }}</code></p>
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>
        Region map: <kbd>Tab</kbd> enters the map on one region (only one region is in the tab order). <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> move to the nearest region in that
        direction, <kbd>Home</kbd> and <kbd>End</kbd> jump to the first and last, <kbd>Enter</kbd> or <kbd>Space</kbd> selects, <kbd>+</kbd> <kbd>-</kbd> <kbd>0</kbd> zoom in, out and reset.
        Every region has an accessible name such as "California: 10", a region with no value reads "No data", and selection changes are announced.
      </li>
      <li>
        By default the wheel zooms only with <kbd>Ctrl</kbd> or <kbd>Cmd</kbd> so that the page still scrolls (set <code>wheelZoom</code> to <code>always</code> to change that). On a touch
        screen a one-finger drag scrolls the page until the map is zoomed in; pinch with two fingers or use the buttons.
      </li>
      <li>
        Location picker: the plane is focusable. <kbd>←</kbd> <kbd>→</kbd> change the longitude and <kbd>↑</kbd> <kbd>↓</kbd> the latitude by <code>step</code> degrees,
        <kbd>Shift</kbd> with an arrow uses <code>fineStep</code>, <kbd>PageUp</kbd> and <kbd>PageDown</kbd> move ten steps, <kbd>Delete</kbd> clears. The number fields accept decimals or
        degrees-minutes-seconds (<code>40°42′46″ N</code>), mark an invalid entry with <code>aria-invalid</code> and an error message, and only change the value when both are valid.
      </li>
      <li>
        "Use my location" asks the browser; a refusal or failure is shown in a live status line and emitted as <code>locateError</code> (<code>denied</code>, <code>unavailable</code>,
        <code>unsupported</code>). All visible text is an input with an English default, so it can be translated.
      </li>
      <li>Both components follow the light and dark theme, respect reduced motion, and use no inline HTML from your data (shapes are drawn as SVG paths).</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    h2 { margin: 2rem 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; max-width: 70ch; }
    .row { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.75rem; }
    .stack { display: flex; flex-direction: column; gap: 0.75rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.9rem; margin: 0.6rem 0 0; }
  `,
})
export class GeoPage {
  protected readonly usTiles = TNG_US_TILE_MAP;
  protected readonly worldTiles = TNG_WORLD_TILE_MAP;
  protected readonly allTiles = TNG_WORLD_TILE_MAP_FULL;
  protected readonly allValues = Object.fromEntries(TNG_WORLD_TILE_MAP_FULL.filter((t) => demoValue(t.id, 5) > 8).map((t) => [t.id, demoValue(t.id, 5)]));
  protected readonly usValues = Object.fromEntries(TNG_US_TILE_MAP.filter((t) => !['WY', 'DC', 'AK'].includes(t.id)).map((t) => [t.id, demoValue(t.id, 7)]));
  protected readonly worldValues = Object.fromEntries(TNG_WORLD_TILE_MAP.filter((t) => !['GL', 'LY'].includes(t.id)).map((t) => [t.id, demoValue(t.id, 3)]));
  protected readonly tileKind = signal<'us' | 'world' | 'all'>('us');
  protected readonly picked = signal<string[]>(['NY']);
  protected readonly multi = signal<string[]>([]);
  protected readonly last = signal<TngChoroplethClick | null>(null);
  protected readonly warm = ['#fef3c7', '#fcd34d', '#f59e0b', '#c2410c', '#7c2d12'];
  protected readonly percent = (v: number) => `${v}%`;

  protected readonly islands = ISLANDS;
  protected readonly vertices = countVertices(ISLANDS);
  protected readonly islandValues = { ALD: 12, BRI: 48, COR: 31, DUN: 77, ESK: 64 };
  protected readonly projections: TngProjectionName[] = ['equirectangular', 'mercator', 'albers'];
  protected readonly projection = signal<TngProjectionName>('equirectangular');

  protected readonly form = new FormGroup({
    place: new FormControl<TngLatLng | null>({ lat: 40.7128, lng: -74.006 }, Validators.required),
  });
  protected readonly islandPoint = signal<TngLatLng | null>({ lat: 10, lng: 0 });

  protected toggleDisabled(): void {
    const c = this.form.controls.place;
    if (c.disabled) c.enable();
    else c.disable();
  }

  protected readonly tileCode = lines(
    `<tng-choropleth`,
    `  [tiles]="usTiles"            <!-- TNG_US_TILE_MAP, TNG_WORLD_TILE_MAP or TNG_WORLD_TILE_MAP_FULL -->`,
    `  [values]="values"            <!-- { CA: 12.5, TX: 31, ... } or a Map -->`,
    `  [(selected)]="picked"`,
    `  (regionClick)="onClick($event)"`,
    `  legendTitle="Orders per 10,000 residents" />`,
  );
  protected readonly customCode = lines(
    `<tng-choropleth [tiles]="usTiles" [values]="values"`,
    `  [colors]="['#fef3c7', '#fcd34d', '#f59e0b', '#c2410c', '#7c2d12']"`,
    `  [domain]="[0, 100]" [multiple]="true" [formatValue]="percent"`,
    `  wheelZoom="always" [(selected)]="picked">`,
    `  <ng-template #tooltip let-r>`,
    `    <strong>{{ r.name }}</strong>`,
    `    <span>{{ r.value === null ? 'No orders yet' : r.formatted + ' late' }}</span>`,
    `  </ng-template>`,
    `</tng-choropleth>`,
  );
  protected readonly geoCode = lines(
    `<!-- features: a GeoJSON FeatureCollection of Polygon / MultiPolygon, each with an id -->`,
    `<tng-choropleth`,
    `  [features]="islands"`,
    `  [values]="{ ALD: 12, BRI: 48, COR: 31 }"`,
    `  projection="mercator"          <!-- equirectangular | mercator | albers -->`,
    `  [steps]="4"`,
    `  idProperty="code"              <!-- used when a feature has no id -->`,
    `  nameProperty="name" />`,
  );
  protected readonly formCode = lines(
    `<form [formGroup]="form">`,
    `  <tng-location-picker formControlName="place" />`,
    `</form>`,
  );
  protected readonly islandPickerCode = lines(
    `<tng-location-picker`,
    `  [(value)]="point"`,
    `  projection="mercator"`,
    `  [extent]="[-10, -25, 50, 30]"   <!-- minLng, minLat, maxLng, maxLat -->`,
    `  [features]="islands"`,
    `  [step]="0.5" [fineStep]="0.05"`,
    `  [showLocate]="false"`,
    `  format="dms" />`,
  );
}
