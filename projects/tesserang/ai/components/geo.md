# Map and location picker

> A coloured region map and a latitude and longitude picker.

- Docs page: https://tesserang.dev/geo
- Category: Data
- Selectors: `tng-choropleth`, `tng-location-picker`
- Classes: `TngChoropleth`, `TngLocationPicker`
- Import from: `tesserang/geo`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use map and location picker when you need this: a coloured region map and a latitude and longitude picker.

## When not to use

If this is not quite what you need, look at: [Calendar heatmap](https://tesserang.dev/components/calendar-heatmap.md) (a year of daily values as a grid of coloured squares); [Import wizard](https://tesserang.dev/components/import-wizard.md) (import a CSV file in steps: upload, map columns, preview errors, confirm); [Mind map](https://tesserang.dev/components/mind-map.md) (a branching map of ideas you can expand, collapse and edit); [Scheduler, slot picker, lightbox and comments: extras](https://tesserang.dev/components/scheduler-extras.md) (#event template, resources, range-driven slot loading, embeds and comment extras).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngChoropleth, TngLocationPicker } from 'tesserang/geo';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-choropleth />
```

```ts
import { Component } from '@angular/core';
import { TngChoropleth } from 'tesserang/geo';

@Component({
  selector: 'app-example',
  imports: [TngChoropleth],
  template: `
    <tng-choropleth />
  `,
})
export class Example {}
```

## More examples

### geo.choropleth.tiles.title

```html
<div class="row">
  <button tng-button size="sm" [variant]="tileKind() === 'us' ? 'solid' : 'outline'" (click)="tileKind.set('us')">{{ 'geo.choropleth.tiles.us' | t }}</button>
  <button tng-button size="sm" [variant]="tileKind() === 'world' ? 'solid' : 'outline'" (click)="tileKind.set('world')">{{ 'geo.choropleth.tiles.world' | t }}</button>
  <button tng-button size="sm" [variant]="tileKind() === 'all' ? 'solid' : 'outline'" (click)="tileKind.set('all')">{{ 'geo.choropleth.tiles.all' | t }}</button>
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
  {{ 'geo.choropleth.tiles.selected' | t }} <code>{{ picked().join(', ') || ('geo.choropleth.tiles.none' | t) }}</code>
  @if (last(); as l) {
    {{ 'geo.choropleth.tiles.lastClick' | t }} <code>{{ l.name }} = {{ l.formatted || ('geo.choropleth.tiles.noData' | t) }}</code>
  }
</p>
```

### geo.choropleth.custom.title

```html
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
<p class="muted">{{ 'geo.choropleth.custom.status' | t: { count: multi().length } }}</p>
```

### geo.choropleth.islands.title

```html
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
<p class="muted">{{ 'geo.choropleth.islands.note' | t: { features: islands.features.length, vertices: vertices } }}</p>
```

### geo.picker.form.title

```html
<form [formGroup]="form" class="stack">
  <tng-location-picker formControlName="place" />
  <p class="muted">{{ 'geo.picker.form.value' | t }} <code>{{ form.value | json }}</code> {{ 'geo.picker.form.valid' | t }} <code>{{ form.valid }}</code></p>
  <div class="row">
    <button tng-button size="sm" variant="outline" type="button" (click)="form.controls.place.setValue({ lat: 48.8584, lng: 2.2945 })">{{ 'geo.picker.form.set' | t }}</button>
    <button tng-button size="sm" variant="outline" type="button" (click)="form.controls.place.setValue(null)">{{ 'geo.picker.form.clear' | t }}</button>
    <button tng-button size="sm" variant="outline" type="button" (click)="toggleDisabled()">{{ 'geo.picker.form.toggleDisabled' | t }}</button>
  </div>
</form>
```

### geo.picker.island.title

```html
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
<p class="muted">{{ 'geo.picker.island.value' | t }} <code>{{ islandPoint() ? islandPoint()?.lat + ', ' + islandPoint()?.lng : ('geo.picker.island.none' | t) }}</code></p>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngChoropleth (`tng-choropleth`)

Import: `import { TngChoropleth } from 'tesserang/geo';`

A region-coloured map. Give it GeoJSON polygons (`features`) or a tile-grid layout (`tiles`, for example `TNG_US_TILE_MAP`) and a `values` map from region id to number. Zoom with the buttons, Ctrl+wheel, a pinch or the + and - keys; drag to pan. Keyboard: Tab to the map, arrows move to the nearest region in that direction, Home and End jump, Enter or Space selects.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `features` | `TngGeoFeatureCollection` | `null` | GeoJSON polygons (a FeatureCollection of Polygon and MultiPolygon features), each with an id. |
| `tiles` | `ReadonlyArray<TngTile>` | `null` | A tile-grid layout (for example `TNG_US_TILE_MAP`); used when `features` is not set. |
| `values` | `Record<string, number> \| ReadonlyMap<string, number>` | `null` | Map from region id to value; a `Map` or a plain object. Regions missing from it show the no-data pattern. |
| `idProperty` | `string` | `'id'` | Feature property that holds the region id when a feature has no `id` of its own. |
| `nameProperty` | `string` | `'name'` | Feature property that holds the region name. |
| `projection` | `TngProjectionName` | `'equirectangular'` | Projection used for GeoJSON: `equirectangular`, `mercator` (latitude clamped to 85.05) or `albers` (conic, US view). |
| `albers` | `TngAlbersOptions` | `null` | Options of the `albers` projection (central meridian, origin latitude, standard parallels). |
| `fit` | `boolean` | `true` | Fits the map to the shapes given (true) or to the whole projected world (false). |
| `colors` | `ReadonlyArray<string>` | `null` | Colours from lowest to highest value; overrides the default theme-based steps and sets the step count. |
| `steps` | `number` | `5` | Number of colour steps when `colors` is not set. |
| `domain` | `[number, number]` | `null` | Lowest and highest value of the colour scale; defaults to the data range. |
| `legend` | `boolean` | `true` | Shows the colour legend below the map. |
| `legendTitle` | `string` | `'Legend'` | Title shown before the legend entries (also its accessible name). |
| `formatValue` | `(v: number) => string` | `(v) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(v)` | Formats a value for the legend, tooltip and accessible names. |
| `zoomable` | `boolean` | `true` | Enables zoom and pan. |
| `showControls` | `boolean` | `true` | Shows the zoom in, zoom out and reset buttons. |
| `maxZoom` | `number` | `8` | Highest zoom factor. |
| `wheelZoom` | `'ctrl' \| 'always' \| 'off'` | `'ctrl'` | What the mouse wheel does: zoom only with Ctrl or Cmd held (keeps page scrolling), always zoom, or never. |
| `simplify` | `number` | `0.6` | Largest allowed gap, in screen units at zoom 1, between a simplified outline and the original (Douglas-Peucker); 0 turns simplification off. |
| `selectable` | `boolean` | `true` | Lets regions be selected by click, Enter or Space. |
| `multiple` | `boolean` | `false` | Allows more than one selected region. |
| `ariaLabel` | `string` | `'Map'` | Accessible name of the map. |
| `noDataLabel` | `string` | `'No data'` | Text for a region without data. |
| `zoomLabel` | `string` | `'Map zoom'` | Accessible name of the zoom button group. |
| `zoomInLabel` | `string` | `'Zoom in'` | Accessible name of the zoom in button. |
| `zoomOutLabel` | `string` | `'Zoom out'` | Accessible name of the zoom out button. |
| `resetLabel` | `string` | `'Reset view'` | Accessible name of the reset view button. |
| `selectedLabel` | `string` | `'selected'` | Spoken after a region is selected. |
| `deselectedLabel` | `string` | `'not selected'` | Spoken after a region is deselected. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(selected)]` | `string[]` | `[]` | The ids of the selected regions (two-way). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(regionClick)` | `TngChoroplethClick` | Emits when a region is clicked or chosen with Enter or Space. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#tooltip` | `ng-template` | Template for the tooltip content; receives the region as `$implicit`. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `zoomBy` | `(factor: number): void` | Zooms by a factor around the centre of the map. |
| `resetView` | `(): void` | Returns to the full view (zoom 1, no pan). |

### TngLocationPicker (`tng-location-picker`)

Import: `import { TngLocationPicker } from 'tesserang/geo';`

Chooses a latitude and longitude on a flat, graticule-gridded plane (no map tiles, no data). Click or drag to place the pin, use the arrow keys to nudge it (Shift for the fine step, PageUp and PageDown for ten steps), or type numbers (decimal or degrees-minutes-seconds). Works with ngModel, reactive forms and Signal Forms; the value is `{ lat, lng }` or `null`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `projection` | `TngProjectionName` | `'equirectangular'` | Projection of the plane: `equirectangular`, `mercator` (latitude clamped to 85.05) or `albers` (conic, best with a US `extent`). |
| `albers` | `TngAlbersOptions` | `null` | Options of the `albers` projection. |
| `extent` | `[number, number, number, number]` | `[-180, -90, 180, 90]` | The part of the Earth shown, `[minLng, minLat, maxLng, maxLat]` in degrees; defaults to the whole world. |
| `features` | `TngGeoFeatureCollection` | `null` | Optional GeoJSON polygons drawn as an outline (for example a country or the island map of your app). |
| `graticuleStep` | `number` | `30` | Degrees between graticule lines. |
| `step` | `number` | `1` | Degrees moved by one arrow key press. |
| `fineStep` | `number` | `0.01` | Degrees moved by one arrow key press with Shift held. |
| `disabled` | `boolean` | `false` | Disables the control when true. |
| `readonly` | `boolean` | `false` | Shows the value without allowing changes when true. |
| `invalid` | `boolean` | `false` | Marks the control as invalid when true. |
| `showFields` | `boolean` | `true` | Shows the latitude and longitude number fields. |
| `showLocate` | `boolean` | `true` | Shows the "use my location" button. |
| `showCopy` | `boolean` | `true` | Shows the copy button. |
| `planeLabel` | `string` | `'Location map. Click or drag to place the pin, or use the arrow keys; hold Shift for small steps.'` | Accessible name of the plane (explains the keys). |
| `latLabel` | `string` | `'Latitude'` | Label of the latitude field. |
| `lngLabel` | `string` | `'Longitude'` | Label of the longitude field. |
| `locateLabel` | `string` | `'Use my location'` | Text of the "use my location" button. |
| `copyLabel` | `string` | `'Copy coordinates'` | Text of the copy button. |
| `copiedLabel` | `string` | `'Coordinates copied'` | Status text after a successful copy. |
| `copyFailedLabel` | `string` | `'Could not copy'` | Status text when copying failed. |
| `formatLabel` | `string` | `'Coordinate format'` | Accessible name of the format switch. |
| `decimalLabel` | `string` | `'Decimal'` | Text of the decimal format button. |
| `dmsLabel` | `string` | `'DMS'` | Text of the degrees-minutes-seconds format button. |
| `emptyLabel` | `string` | `'No location chosen'` | Readout text when no location is chosen. |
| `readoutPrefix` | `string` | `'Selected location'` | Prefix of the readout, spoken before the coordinates. |
| `latRangeLabel` | `string` | `'Latitude must be between -90 and 90'` | Error text for a latitude outside -90..90. |
| `lngRangeLabel` | `string` | `'Longitude must be between -180 and 180'` | Error text for a longitude outside -180..180. |
| `formatErrorLabel` | `string` | `'Enter a number such as 40.7128 or 40°42′46″ N'` | Error text for text that is not a number or degrees-minutes-seconds value. |
| `locatingLabel` | `string` | `'Finding your location…'` | Status text while the location is being read. |
| `deniedLabel` | `string` | `'Location access was denied. Allow it in the browser settings or enter the coordinates.'` | Status text when the person refused location access. |
| `unavailableLabel` | `string` | `'Your location is not available right now.'` | Status text when the position could not be found. |
| `unsupportedLabel` | `string` | `'This browser cannot find your location.'` | Status text when the browser has no geolocation. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `TngLatLng` | `null` | The chosen point as `{ lat, lng }`, or `null` when nothing is chosen (two-way). |
| `[(format)]` | `'decimal' \| 'dms'` | `'decimal'` | How the coordinates are read out and copied: `decimal` or `dms` (degrees, minutes, seconds); two-way. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(locateError)` | `TngLocateError` | Emits when "use my location" fails, with the reason. |
| `(copied)` | `string` | Emits the copied text after the copy button succeeds. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `locate` | `(): void` | Asks the browser for the current position and uses it; refusal and failure are reported through `locateError` and the status text. |
| `copy` | `(): Promise<void>` | Copies the coordinates, in the current format, to the clipboard. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-location-picker [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-location-picker formControlName="field" />` or `<tng-location-picker [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-location-picker [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Accessibility and keyboard

- TngChoropleth: Keyboard: Tab to the map, arrows move to the nearest region in that direction, Home and End jump, Enter or Space selects.
- TngLocationPicker: Click or drag to place the pin, use the arrow keys to nudge it (Shift for the fine step, PageUp and PageDown for ten steps), or type numbers (decimal or degrees-minutes-seconds).

## Related

- [Calendar heatmap](https://tesserang.dev/components/calendar-heatmap.md): A year of daily values as a grid of coloured squares.
- [Import wizard](https://tesserang.dev/components/import-wizard.md): Import a CSV file in steps: upload, map columns, preview errors, confirm.
- [Mind map](https://tesserang.dev/components/mind-map.md): A branching map of ideas you can expand, collapse and edit.
- [Scheduler, slot picker, lightbox and comments: extras](https://tesserang.dev/components/scheduler-extras.md): #event template, resources, range-driven slot loading, embeds and comment extras.

---

Source of truth: https://tesserang.dev/geo (this file is generated by `tools/gen-llm.mjs`).
