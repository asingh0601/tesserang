import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
  ElementRef,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, tngText } from 'tesserang';
import {
  featureRings,
  formatDecimal,
  formatLatLng,
  isValidLatLng,
  parseCoordinate,
  projectRings,
  ringsToPath,
  simplifyRing,
  TngCoordinateParse,
  TngGeoFeatureCollection,
  TngLatLng,
} from './geo-utils';
import { clampNumber, createProjection, fitTransform, projectedExtent, TNG_MERCATOR_MAX_LAT, TngAlbersOptions, TngProjectionName } from './projections';

/** Why "use my location" failed. */
export type TngLocateError = 'denied' | 'unavailable' | 'unsupported';

const VIEW_W = 1000;
let nextUid = 0;

/**
 * Chooses a latitude and longitude on a flat, graticule-gridded plane (no map tiles, no data). Click or drag to place the pin,
 * use the arrow keys to nudge it (Shift for the fine step, PageUp and PageDown for ten steps), or type numbers (decimal or
 * degrees-minutes-seconds). Works with ngModel, reactive forms and Signal Forms; the value is `{ lat, lng }` or `null`.
 *
 * @example
 * ```html
 * <tng-location-picker />
 * ```
 */
@Component({
  selector: 'tng-location-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './location-picker.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngLocationPicker), multi: true }],
  host: {
    class: 'tng-location-picker',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
  },
  template: `
    <div
      #plane
      class="tng-location-picker__plane"
      role="group"
      [attr.tabindex]="isDisabled() ? -1 : 0"
      [attr.aria-label]="T().planeLabel"
      [attr.aria-describedby]="readoutId"
      [attr.aria-disabled]="isDisabled() || null"
      [attr.aria-readonly]="readonly() || null"
      [class.is-dragging]="dragging()"
      (pointerdown)="onPointerDown($event)"
      (pointermove)="onPointerMove($event)"
      (pointerup)="onPointerUp($event)"
      (pointercancel)="onPointerUp($event)"
      (keydown)="onKey($event)"
      (blur)="onTouched()"
    >
      <svg class="tng-location-picker__svg" [attr.viewBox]="'0 0 ' + geometry().w + ' ' + geometry().h" preserveAspectRatio="none" aria-hidden="true">
        <rect class="tng-location-picker__bg" x="0" y="0" [attr.width]="geometry().w" [attr.height]="geometry().h" />
        @for (g of graticule(); track g.key) {
          <path class="tng-location-picker__line" [class.is-axis]="g.axis" [attr.d]="g.d" />
        }
        @if (outline()) {
          <path class="tng-location-picker__outline" fill-rule="evenodd" [attr.d]="outline()" />
        }
      </svg>
      @if (pin(); as p) {
        <span class="tng-location-picker__pin" [style.left.%]="p.x" [style.top.%]="p.y" aria-hidden="true">
          <svg viewBox="0 0 24 32" width="24" height="32">
            <path d="M12 31C12 31 2 19.5 2 12a10 10 0 0 1 20 0c0 7.500-10 19-10 19z" />
            <circle cx="12" cy="12" r="3.600" />
          </svg>
        </span>
      }
    </div>

    @if (showFields()) {
      <div class="tng-location-picker__fields">
        <label class="tng-location-picker__field">
          <span class="tng-location-picker__label">{{ T().latLabel }}</span>
          <input
            type="text"
            inputmode="text"
            autocomplete="off"
            spellcheck="false"
            class="tng-location-picker__input"
            [value]="latText()"
            [disabled]="isDisabled()"
            [readOnly]="readonly()"
            [attr.aria-invalid]="latError() ? 'true' : null"
            [attr.aria-describedby]="latError() ? latErrId : null"
            (input)="onField('lat', $any($event.target).value)"
            (change)="normalise()"
            (blur)="onTouched()"
          />
          @if (latError(); as m) {
            <span class="tng-location-picker__error" [attr.id]="latErrId">{{ m }}</span>
          }
        </label>
        <label class="tng-location-picker__field">
          <span class="tng-location-picker__label">{{ T().lngLabel }}</span>
          <input
            type="text"
            inputmode="text"
            autocomplete="off"
            spellcheck="false"
            class="tng-location-picker__input"
            [value]="lngText()"
            [disabled]="isDisabled()"
            [readOnly]="readonly()"
            [attr.aria-invalid]="lngError() ? 'true' : null"
            [attr.aria-describedby]="lngError() ? lngErrId : null"
            (input)="onField('lng', $any($event.target).value)"
            (change)="normalise()"
            (blur)="onTouched()"
          />
          @if (lngError(); as m) {
            <span class="tng-location-picker__error" [attr.id]="lngErrId">{{ m }}</span>
          }
        </label>
      </div>
    }

    <div class="tng-location-picker__bar">
      <span class="tng-location-picker__readout" [attr.id]="readoutId">{{ readout() }}</span>
      <span class="tng-location-picker__actions">
        <span class="tng-location-picker__seg" role="group" [attr.aria-label]="T().formatLabel">
          <button type="button" [attr.aria-pressed]="format() === 'decimal'" (click)="format.set('decimal')">{{ T().decimalLabel }}</button>
          <button type="button" [attr.aria-pressed]="format() === 'dms'" (click)="format.set('dms')">{{ T().dmsLabel }}</button>
        </span>
        @if (showCopy()) {
          <button type="button" class="tng-location-picker__btn" [disabled]="!value()" (click)="copy()">
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="5.500" y="5.500" width="8" height="8" rx="1.500" fill="none" stroke="currentColor" stroke-width="1.500" /><path d="M10.500 3.500v-.5a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h.5" fill="none" stroke="currentColor" stroke-width="1.500" /></svg>
            {{ T().copyLabel }}
          </button>
        }
        @if (showLocate()) {
          <button type="button" class="tng-location-picker__btn" [disabled]="isDisabled() || readonly() || locating()" (click)="locate()">
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="1.500" /><path d="M8 1v3M8 12v3M1 8h3M12 8h3" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" /></svg>
            {{ T().locateLabel }}
          </button>
        }
      </span>
    </div>
    <span class="tng-location-picker__status" [class.is-error]="statusError()" role="status" aria-live="polite">{{ status() }}</span>
  `,
})
export class TngLocationPicker implements ControlValueAccessor {
  /** The chosen point as `{ lat, lng }`, or `null` when nothing is chosen (two-way). */
  readonly value = model<TngLatLng | null>(null);
  /** Projection of the plane: `equirectangular`, `mercator` (latitude clamped to 85.05) or `albers` (conic, best with a US `extent`). */
  readonly projection = input<TngProjectionName>('equirectangular');
  /** Options of the `albers` projection. */
  readonly albers = input<TngAlbersOptions | null>(null);
  /** The part of the Earth shown, `[minLng, minLat, maxLng, maxLat]` in degrees; defaults to the whole world. */
  readonly extent = input<[number, number, number, number]>([-180, -90, 180, 90]);
  /** Optional GeoJSON polygons drawn as an outline (for example a country or the island map of your app). */
  readonly features = input<TngGeoFeatureCollection | null>(null);
  /** Degrees between graticule lines. */
  readonly graticuleStep = input(30, { transform: numberAttribute });
  /** Degrees moved by one arrow key press. */
  readonly step = input(1, { transform: numberAttribute });
  /** Degrees moved by one arrow key press with Shift held. */
  readonly fineStep = input(0.01, { transform: numberAttribute });
  /** How the coordinates are read out and copied: `decimal` or `dms` (degrees, minutes, seconds); two-way. */
  readonly format = model<'decimal' | 'dms'>('decimal');
  /** Disables the control when true. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows the value without allowing changes when true. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid when true. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Shows the latitude and longitude number fields. */
  readonly showFields = input(true, { transform: booleanAttribute });
  /** Shows the "use my location" button. */
  readonly showLocate = input(true, { transform: booleanAttribute });
  /** Shows the copy button. */
  readonly showCopy = input(true, { transform: booleanAttribute });
  /** Accessible name of the plane (explains the keys). */
  readonly planeLabel = input('Location map. Click or drag to place the pin, or use the arrow keys; hold Shift for small steps.');
  /** Label of the latitude field. */
  readonly latLabel = input('Latitude');
  /** Label of the longitude field. */
  readonly lngLabel = input('Longitude');
  /** Text of the "use my location" button. */
  readonly locateLabel = input('Use my location');
  /** Text of the copy button. */
  readonly copyLabel = input('Copy coordinates');
  /** Status text after a successful copy. */
  readonly copiedLabel = input('Coordinates copied');
  /** Status text when copying failed. */
  readonly copyFailedLabel = input('Could not copy');
  /** Accessible name of the format switch. */
  readonly formatLabel = input('Coordinate format');
  /** Text of the decimal format button. */
  readonly decimalLabel = input('Decimal');
  /** Text of the degrees-minutes-seconds format button. */
  readonly dmsLabel = input('DMS');
  /** Readout text when no location is chosen. */
  readonly emptyLabel = input('No location chosen');
  /** Prefix of the readout, spoken before the coordinates. */
  readonly readoutPrefix = input('Selected location');
  /** Error text for a latitude outside -90..90. */
  readonly latRangeLabel = input('Latitude must be between -90 and 90');
  /** Error text for a longitude outside -180..180. */
  readonly lngRangeLabel = input('Longitude must be between -180 and 180');
  /** Error text for text that is not a number or degrees-minutes-seconds value. */
  readonly formatErrorLabel = input('Enter a number such as 40.7128 or 40°42′46″ N');
  /** Status text while the location is being read. */
  readonly locatingLabel = input('Finding your location…');
  /** Status text when the person refused location access. */
  readonly deniedLabel = input('Location access was denied. Allow it in the browser settings or enter the coordinates.');
  /** Status text when the position could not be found. */
  readonly unavailableLabel = input('Your location is not available right now.');
  /** Status text when the browser has no geolocation. */
  readonly unsupportedLabel = input('This browser cannot find your location.');

  /** Emits when "use my location" fails, with the reason. */
  readonly locateError = output<TngLocateError>();
  /** Emits the copied text after the copy button succeeds. */
  readonly copied = output<string>();

  private readonly i18n = inject(TngI18n);
  /** Every built-in text, resolved through the translation layer (an input that differs from the English default wins). */
  protected readonly T = computed(() => {
    const t = (k: string, v: string, f: string) => tngText(this.i18n, 'tng.locationPicker.' + k, v, f);
    return {
      planeLabel: t('planeLabel', this.planeLabel(), 'Location map. Click or drag to place the pin, or use the arrow keys; hold Shift for small steps.'),
      latLabel: t('latLabel', this.latLabel(), 'Latitude'),
      lngLabel: t('lngLabel', this.lngLabel(), 'Longitude'),
      locateLabel: t('locateLabel', this.locateLabel(), 'Use my location'),
      copyLabel: t('copyLabel', this.copyLabel(), 'Copy coordinates'),
      copiedLabel: t('copiedLabel', this.copiedLabel(), 'Coordinates copied'),
      copyFailedLabel: t('copyFailedLabel', this.copyFailedLabel(), 'Could not copy'),
      formatLabel: t('formatLabel', this.formatLabel(), 'Coordinate format'),
      decimalLabel: t('decimalLabel', this.decimalLabel(), 'Decimal'),
      dmsLabel: t('dmsLabel', this.dmsLabel(), 'DMS'),
      emptyLabel: t('emptyLabel', this.emptyLabel(), 'No location chosen'),
      readoutPrefix: t('readoutPrefix', this.readoutPrefix(), 'Selected location'),
      latRangeLabel: t('latRangeLabel', this.latRangeLabel(), 'Latitude must be between -90 and 90'),
      lngRangeLabel: t('lngRangeLabel', this.lngRangeLabel(), 'Longitude must be between -180 and 180'),
      formatErrorLabel: t('formatErrorLabel', this.formatErrorLabel(), 'Enter a number such as 40.7128 or 40°42′46″ N'),
      locatingLabel: t('locatingLabel', this.locatingLabel(), 'Finding your location…'),
      deniedLabel: t('deniedLabel', this.deniedLabel(), 'Location access was denied. Allow it in the browser settings or enter the coordinates.'),
      unavailableLabel: t('unavailableLabel', this.unavailableLabel(), 'Your location is not available right now.'),
      unsupportedLabel: t('unsupportedLabel', this.unsupportedLabel(), 'This browser cannot find your location.'),
    };
  });
  private readonly planeEl = viewChild.required<ElementRef<HTMLElement>>('plane');
  private readonly destroyRef = inject(DestroyRef);
  private readonly uid = ++nextUid;
  protected readonly readoutId = `tng-lp-readout-${this.uid}`;
  protected readonly latErrId = `tng-lp-lat-err-${this.uid}`;
  protected readonly lngErrId = `tng-lp-lng-err-${this.uid}`;

  protected readonly latText = signal('');
  protected readonly lngText = signal('');
  protected readonly dragging = signal(false);
  protected readonly locating = signal(false);
  protected readonly status = signal('');
  protected readonly statusError = signal(false);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  private onModelChange: (v: TngLatLng | null) => void = () => {};
  protected onTouched: () => void = () => {};
  private statusTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.statusTimer) clearTimeout(this.statusTimer);
    });
    // Keep the number fields in step with the value, without rewriting text that already means the same thing.
    effect(() => {
      const v = this.value();
      untracked(() => this.syncTexts(v));
    });
  }

  private syncTexts(v: TngLatLng | null): void {
    if (!v || !isValidLatLng(v)) {
      if (v === null && (this.latText() || this.lngText())) {
        // Clearing the model clears the fields, but a half typed pair stays so typing is not wiped.
        const a = parseCoordinate(this.latText(), 'lat').value;
        const b = parseCoordinate(this.lngText(), 'lng').value;
        if (a !== null && b !== null) {
          this.latText.set('');
          this.lngText.set('');
        }
      }
      return;
    }
    if (parseCoordinate(this.latText(), 'lat').value !== v.lat) this.latText.set(formatDecimal(v.lat));
    if (parseCoordinate(this.lngText(), 'lng').value !== v.lng) this.lngText.set(formatDecimal(v.lng));
  }

  /* ------------------------------------------------------------ geometry */

  /** Longitude and latitude box shown, clamped to valid values (and to the Mercator limit). */
  private readonly ext = computed(() => {
    const [a, b, c, d] = this.extent();
    const lim = this.projection() === 'mercator' ? TNG_MERCATOR_MAX_LAT : 90;
    const minLng = clampNumber(Math.min(a, c), -180, 180);
    const maxLng = clampNumber(Math.max(a, c), -180, 180);
    const minLat = clampNumber(Math.min(b, d), -lim, lim);
    const maxLat = clampNumber(Math.max(b, d), -lim, lim);
    return { minLng, minLat, maxLng: Math.max(maxLng, minLng + 1e-6), maxLat: Math.max(maxLat, minLat + 1e-6) };
  });

  private readonly proj = computed(() => createProjection(this.projection(), this.albers() ?? undefined));

  protected readonly geometry = computed(() => {
    const e = this.ext();
    const p = this.proj();
    const b = projectedExtent(p, e.minLng, e.minLat, e.maxLng, e.maxLat);
    const h = Math.round(clampNumber((VIEW_W * (b.maxY - b.minY)) / Math.max(b.maxX - b.minX, 1e-9), 200, 800));
    const ft = fitTransform(b, VIEW_W, h, 0);
    return { w: VIEW_W, h, ...ft };
  });

  private toPlane(lng: number, lat: number): [number, number] {
    const g = this.geometry();
    const [x, y] = this.proj().forward(lng, lat);
    return [x * g.scale + g.tx, y * g.scale + g.ty];
  }

  protected readonly graticule = computed(() => {
    const e = this.ext();
    const s = Math.max(0.5, this.graticuleStep());
    const out: { key: string; d: string; axis: boolean }[] = [];
    const seg = 24;
    const line = (pts: [number, number][]) => 'M' + pts.map((p) => `${Math.round(p[0] * 10) / 10} ${Math.round(p[1] * 10) / 10}`).join('L');
    for (let lng = Math.ceil(e.minLng / s) * s; lng <= e.maxLng + 1e-9; lng += s) {
      const pts = Array.from({ length: seg + 1 }, (_, i) => this.toPlane(lng, e.minLat + ((e.maxLat - e.minLat) * i) / seg));
      out.push({ key: `lng${lng}`, d: line(pts), axis: Math.abs(lng) < 1e-9 });
    }
    for (let lat = Math.ceil(e.minLat / s) * s; lat <= e.maxLat + 1e-9; lat += s) {
      const pts = Array.from({ length: seg + 1 }, (_, i) => this.toPlane(e.minLng + ((e.maxLng - e.minLng) * i) / seg, lat));
      out.push({ key: `lat${lat}`, d: line(pts), axis: Math.abs(lat) < 1e-9 });
    }
    return out;
  });

  protected readonly outline = computed(() => {
    const fc = this.features();
    if (!fc?.features?.length) return '';
    const g = this.geometry();
    const rings = fc.features.flatMap((f) => projectRings(featureRings(f), this.proj(), g.scale, g.tx, g.ty));
    return ringsToPath(rings.map((r) => simplifyRing(r, 0.5)));
  });

  /** Pin position in percent of the plane; `null` when there is no value or it lies outside the shown extent. */
  protected readonly pin = computed(() => {
    const v = this.value();
    if (!v || !isValidLatLng(v)) return null;
    const g = this.geometry();
    const [x, y] = this.toPlane(v.lng, v.lat);
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < -0.5 || y < -0.5 || x > g.w + 0.5 || y > g.h + 0.5) return null;
    return { x: (x / g.w) * 100, y: (y / g.h) * 100 };
  });

  protected readonly readout = computed(() => {
    const v = this.value();
    return v && isValidLatLng(v) ? `${this.T().readoutPrefix}: ${formatLatLng(v, this.format())}` : this.T().emptyLabel;
  });

  /* ------------------------------------------------------------ number fields */

  private parseOf(text: string, kind: 'lat' | 'lng'): TngCoordinateParse {
    return parseCoordinate(text, kind);
  }

  protected readonly latError = computed(() => this.errorText(this.parseOf(this.latText(), 'lat'), 'lat'));
  protected readonly lngError = computed(() => this.errorText(this.parseOf(this.lngText(), 'lng'), 'lng'));

  private errorText(p: TngCoordinateParse, kind: 'lat' | 'lng'): string {
    if (!p.error || p.error === 'empty') return '';
    if (p.error === 'range') return kind === 'lat' ? this.T().latRangeLabel : this.T().lngRangeLabel;
    return this.T().formatErrorLabel;
  }

  protected onField(kind: 'lat' | 'lng', text: string): void {
    if (kind === 'lat') this.latText.set(text);
    else this.lngText.set(text);
    const a = parseCoordinate(this.latText(), 'lat');
    const b = parseCoordinate(this.lngText(), 'lng');
    if (a.error === 'empty' && b.error === 'empty') {
      if (this.value() !== null) this.commit(null);
    } else if (a.value !== null && b.value !== null) {
      const cur = this.value();
      if (!cur || cur.lat !== a.value || cur.lng !== b.value) this.commit({ lat: a.value, lng: b.value });
    }
  }

  /** Rewrites valid typed text (for example degrees-minutes-seconds) as decimal when the field is left. */
  protected normalise(): void {
    const a = parseCoordinate(this.latText(), 'lat').value;
    const b = parseCoordinate(this.lngText(), 'lng').value;
    if (a !== null) this.latText.set(formatDecimal(a));
    if (b !== null) this.lngText.set(formatDecimal(b));
  }

  private commit(v: TngLatLng | null): void {
    this.value.set(v);
    this.onModelChange(v);
  }

  /* ------------------------------------------------------------ plane interaction */

  private interactive(): boolean {
    return !this.isDisabled() && !this.readonly();
  }

  private fromPointer(e: PointerEvent): void {
    const r = this.planeEl().nativeElement.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const g = this.geometry();
    const x = clampNumber((e.clientX - r.left) / r.width, 0, 1) * g.w;
    const y = clampNumber((e.clientY - r.top) / r.height, 0, 1) * g.h;
    const [lng, lat] = this.proj().inverse((x - g.tx) / g.scale, (y - g.ty) / g.scale);
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return;
    const ex = this.ext();
    this.setPoint(clampNumber(lat, ex.minLat, ex.maxLat), clampNumber(lng, ex.minLng, ex.maxLng));
  }

  private setPoint(lat: number, lng: number): void {
    const next = { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 };
    const cur = this.value();
    if (!cur || cur.lat !== next.lat || cur.lng !== next.lng) this.commit(next);
  }

  protected onPointerDown(e: PointerEvent): void {
    if (!this.interactive() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    this.dragging.set(true);
    try {
      this.planeEl().nativeElement.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    this.fromPointer(e);
  }

  protected onPointerMove(e: PointerEvent): void {
    if (this.dragging()) this.fromPointer(e);
  }

  protected onPointerUp(e: PointerEvent): void {
    if (!this.dragging()) return;
    this.dragging.set(false);
    try {
      this.planeEl().nativeElement.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  }

  protected onKey(e: KeyboardEvent): void {
    if (!this.interactive() || e.altKey || e.ctrlKey || e.metaKey) return;
    let dLat = 0;
    let dLng = 0;
    const unit = (e.shiftKey ? this.fineStep() : this.step()) * (e.key === 'PageUp' || e.key === 'PageDown' ? 10 : 1);
    switch (e.key) {
      case 'ArrowUp':
      case 'PageUp':
        dLat = unit;
        break;
      case 'ArrowDown':
      case 'PageDown':
        dLat = -unit;
        break;
      case 'ArrowLeft':
        dLng = -unit;
        break;
      case 'ArrowRight':
        dLng = unit;
        break;
      case 'Delete':
      case 'Backspace':
        e.preventDefault();
        if (this.value()) this.commit(null);
        return;
      default:
        return;
    }
    e.preventDefault();
    const ex = this.ext();
    const cur = this.value() ?? { lat: (ex.minLat + ex.maxLat) / 2, lng: (ex.minLng + ex.maxLng) / 2 };
    this.setPoint(clampNumber(cur.lat + dLat, ex.minLat, ex.maxLat), clampNumber(cur.lng + dLng, ex.minLng, ex.maxLng));
  }

  /* ------------------------------------------------------------ buttons */

  /** Asks the browser for the current position and uses it; refusal and failure are reported through `locateError` and the status text. */
  locate(): void {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.fail('unsupported');
      return;
    }
    this.locating.set(true);
    this.setStatus(this.T().locatingLabel, false, 0);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.locating.set(false);
        const lat = clampNumber(pos.coords.latitude, -90, 90);
        const lng = clampNumber(pos.coords.longitude, -180, 180);
        this.setPoint(lat, lng);
        this.setStatus('', false, 0);
        this.onTouched();
      },
      (err) => {
        this.locating.set(false);
        this.fail(err.code === 1 ? 'denied' : 'unavailable');
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  }

  private fail(reason: TngLocateError): void {
    const t = this.T();
    const text = reason === 'denied' ? t.deniedLabel : reason === 'unsupported' ? t.unsupportedLabel : t.unavailableLabel;
    this.setStatus(text, true, 8000);
    this.locateError.emit(reason);
  }

  /** Copies the coordinates, in the current format, to the clipboard. */
  async copy(): Promise<void> {
    const v = this.value();
    if (!v || !isValidLatLng(v)) return;
    const text = formatLatLng(v, this.format());
    try {
      await navigator.clipboard.writeText(text);
      this.setStatus(this.T().copiedLabel, false, 3000);
      this.copied.emit(text);
    } catch {
      this.setStatus(this.T().copyFailedLabel, true, 4000);
    }
  }

  private setStatus(text: string, error: boolean, clearAfter: number): void {
    if (this.statusTimer) clearTimeout(this.statusTimer);
    this.status.set(text);
    this.statusError.set(error);
    if (text && clearAfter > 0) {
      this.statusTimer = setTimeout(() => {
        this.status.set('');
        this.statusError.set(false);
      }, clearAfter);
    }
  }

  /* ------------------------------------------------------------ ControlValueAccessor */

  writeValue(v: unknown): void {
    this.value.set(isValidLatLng(v) ? { lat: v.lat, lng: v.lng } : null);
    if (v === null || v === undefined) {
      this.latText.set('');
      this.lngText.set('');
    }
  }
  registerOnChange(fn: (v: TngLatLng | null) => void): void {
    this.onModelChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }
}
