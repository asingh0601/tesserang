import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  OnDestroy,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewContainerRef,
  ViewEncapsulation,
  DestroyRef,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, TngTextPipe } from '../i18n/i18n';
import { TngOverlayPanel, tngUid } from '../overlay/overlay';

export interface TngColorChange {
  originalEvent: Event | null;
  /** Lower case `#rrggbb`. */
  value: string;
}

interface Hsv {
  h: number; // 0..360
  s: number; // 0..1
  v: number; // 0..1
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

function hsvToRgb({ h, s, v }: Hsv): [number, number, number] {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [Math.round(f(5) * 255), Math.round(f(3) * 255), Math.round(f(1) * 255)];
}

function rgbToHsv(r: number, g: number, b: number): Hsv {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const d = max - Math.min(R, G, B);
  let h = 0;
  if (d) {
    if (max === R) h = ((G - B) / d) % 6;
    else if (max === G) h = (B - R) / d + 2;
    else h = (R - G) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}

const toHex = (r: number, g: number, b: number) => '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('');

/** Parses `#rgb` or `#rrggbb` (the `#` is optional); returns null if invalid. */
function parseHex(text: string): [number, number, number] | null {
  let t = text.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(t)) t = t.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(t)) return null;
  return [parseInt(t.slice(0, 2), 16), parseInt(t.slice(2, 4), 16), parseInt(t.slice(4, 6), 16)];
}

/**
 * A colour picker with a saturation and brightness area, a hue slider and hex / RGB inputs. The model is a hex
 * string such as `#0369a1`. Use `inline` to show the picker in the page, otherwise a swatch button opens a popup.
 *
 * @example
 * ```html
 * <tng-color-picker [(ngModel)]="color" [swatches]="presets" ariaLabel="Brand colour" />
 * ```
 */
@Component({
  selector: 'tng-color-picker',
  imports: [NgTemplateOutlet, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './color-picker.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngColorPicker), multi: true }],
  host: {
    class: 'tng-color-picker',
    '[class.tng-color-picker--inline]': 'inline()',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
  },
  template: `
    @if (inline()) {
      <ng-container [ngTemplateOutlet]="pickerTpl" />
    } @else {
      <button
        #trigger
        type="button"
        class="tng-color-picker__trigger"
        aria-haspopup="dialog"
        [class.tng-color-picker__trigger--open]="open()"
        [attr.id]="inputId() || null"
        [attr.aria-expanded]="open()"
        [attr.aria-label]="ariaLabel() || null"
        [disabled]="isDisabled()"
        (click)="toggle()"
        (keydown.escape)="hide(true)"
        (blur)="onTriggerBlur()"
      >
        <span class="tng-color-picker__swatch" [style.background]="hex()"></span>
        @if (showValue()) {
          <span class="tng-color-picker__value">{{ hex() }}</span>
        }
      </button>
    }

    <ng-template #pickerTpl>
      <div class="tng-color-picker__panel" [class.tng-color-picker__panel--inline]="inline()" role="group" [attr.aria-label]="panelLabel() | tngText: 'tng.colorPicker.panelLabel' : 'Colour picker'" (keydown.escape)="hide(true)">
        <div
          class="tng-color-picker__area"
          role="slider"
          tabindex="0"
          [style.background-color]="hueColor()"
          [attr.aria-label]="areaLabel() | tngText: 'tng.colorPicker.areaLabel' : 'Saturation and brightness'"
          aria-valuemin="0"
          aria-valuemax="100"
          [attr.aria-valuenow]="pct(hsv().v)"
          [attr.aria-valuetext]="areaValueText()"
          (pointerdown)="onAreaDown($event)"
          (keydown)="onAreaKey($event)"
        >
          <span class="tng-color-picker__thumb" [style.left.%]="hsv().s * 100" [style.top.%]="(1 - hsv().v) * 100" [style.background]="hex()"></span>
        </div>
        <div
          class="tng-color-picker__hue"
          role="slider"
          tabindex="0"
          [attr.aria-label]="hueLabel() | tngText: 'tng.colorPicker.hueLabel' : 'Hue'"
          aria-valuemin="0"
          aria-valuemax="360"
          [attr.aria-valuenow]="round(hsv().h)"
          (pointerdown)="onHueDown($event)"
          (keydown)="onHueKey($event)"
        >
          <span class="tng-color-picker__thumb tng-color-picker__thumb--hue" [style.left.%]="(hsv().h / 360) * 100" [style.background]="hueColor()"></span>
        </div>
        @if (showInputs()) {
          <div class="tng-color-picker__fields">
            <label class="tng-color-picker__field tng-color-picker__field--hex">
              <span>{{ undefined | tngText: 'tng.colorPicker.hexLabel' : 'Hex' }}</span>
              <input
                type="text"
                class="tng-color-picker__input"
                spellcheck="false"
                maxlength="7"
                [class.tng-invalid]="hexInvalid()"
                [attr.aria-invalid]="hexInvalid() || null"
                [value]="hexDraft() ?? hex()"
                (input)="onHexInput($event)"
                (keydown.enter)="applyHex($event)"
                (blur)="applyHex($event)"
              />
            </label>
            @for (ch of channels(); track ch.label) {
              <label class="tng-color-picker__field">
                <span>{{ ch.label }}</span>
                <input
                  type="number"
                  min="0"
                  max="255"
                  class="tng-color-picker__input"
                  [value]="ch.value"
                  (change)="onChannel($event, ch.index)"
                />
              </label>
            }
          </div>
        }
        @if (swatches().length) {
          <div class="tng-color-picker__swatches" role="group" [attr.aria-label]="swatchesLabel() | tngText: 'tng.colorPicker.swatchesLabel' : 'Preset colours'">
            @for (s of swatches(); track s) {
              <button type="button" class="tng-color-picker__preset" [style.background]="s" [attr.aria-label]="s" [class.tng-color-picker__preset--on]="s.toLowerCase() === hex()" (click)="setHex(s, $event)"></button>
            }
          </div>
        }
      </div>
    </ng-template>
  `,
})
export class TngColorPicker implements ControlValueAccessor, OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private dragOff: (() => void) | null = null;
  private readonly dragCleanup = inject(DestroyRef).onDestroy(() => this.dragOff?.());
  private readonly trigger = viewChild<ElementRef<HTMLElement>>('trigger');
  private readonly pickerTpl = viewChild<TemplateRef<unknown>>('pickerTpl');
  protected readonly uid = tngUid('tng-color');

  /** Show the picker in the page instead of a popup. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** Show the hex text beside the swatch on the trigger. */
  readonly showValue = input(true, { transform: booleanAttribute });
  /** Show the hex and RGB inputs. */
  readonly showInputs = input(true, { transform: booleanAttribute });
  /** Preset colours as hex strings. */
  readonly swatches = input<readonly string[]>([]);
  /** Disables the control so the user cannot interact with it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** The id set on the inner input, so an external label can point at it. */
  readonly inputId = input<string>();
  /** Accessible name for assistive technology when there is no visible label. */
  readonly ariaLabel = input<string>();
  /** Accessible name of the picker panel. */
  readonly panelLabel = input('Colour picker');
  /** Accessible name of the saturation and brightness area. */
  readonly areaLabel = input('Saturation and brightness');
  /** Accessible name of the hue slider. */
  readonly hueLabel = input('Hue');
  /** Accessible name of the preset colour group. */
  readonly swatchesLabel = input('Preset colours');

  /** Emits the new colour when the user picks one. */
  readonly changed = output<TngColorChange>();
  /** Emits when the overlay panel opens. */
  readonly opened = output<void>();
  /** Emits when the overlay panel closes. */
  readonly closed = output<void>();

  protected readonly hsv = signal<Hsv>({ h: 200, s: 0.9, v: 0.63 });
  protected readonly open = signal(false);
  protected readonly hexDraft = signal<string | null>(null);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  protected readonly rgb = computed(() => hsvToRgb(this.hsv()));
  protected readonly hex = computed(() => toHex(...this.rgb()));
  protected readonly hueColor = computed(() => toHex(...hsvToRgb({ h: this.hsv().h, s: 1, v: 1 })));
  protected readonly channels = computed(() => this.rgb().map((value, index) => ({ index, value, label: 'RGB'[index] })));
  protected readonly hexInvalid = computed(() => this.hexDraft() !== null && !parseHex(this.hexDraft()!));

  private onModelChange: (v: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  private readonly panel = new TngOverlayPanel(inject(ViewContainerRef), () => this.trigger()?.nativeElement ?? this.host.nativeElement, {
    template: () => this.pickerTpl(),
    onOutside: () => this.hide(false),
    onAutoClose: () => this.afterHide(false),
    matchWidth: false,
  });

  ngOnDestroy(): void {
    this.panel.close();
  }

  private readonly i18n = inject(TngI18n);

  protected areaValueText(): string {
    return this.i18n.tr('tng.colorPicker.areaValueText', 'Saturation {saturation}%, brightness {brightness}%', {
      saturation: this.pct(this.hsv().s),
      brightness: this.pct(this.hsv().v),
    });
  }

  protected pct(n: number): number {
    return Math.round(n * 100);
  }
  protected round(n: number): number {
    return Math.round(n);
  }

  // ---- popup ----

  protected toggle(): void {
    if (this.open()) this.hide(true);
    else this.show();
  }

  show(): void {
    if (this.inline() || this.open() || this.isDisabled()) return;
    this.open.set(true);
    this.panel.open();
    this.opened.emit();
  }

  hide(refocus = true): void {
    if (this.inline() || !this.open()) return;
    this.panel.close();
    this.afterHide(refocus);
  }

  private afterHide(refocus: boolean): void {
    if (!this.open()) return;
    this.open.set(false);
    this.hexDraft.set(null);
    this.closed.emit();
    this.onTouched();
    if (refocus) this.trigger()?.nativeElement.focus();
  }

  protected onTriggerBlur(): void {
    if (!this.open()) this.onTouched();
  }

  // ---- value ----

  private apply(next: Hsv, e: Event | null): void {
    const before = this.hex();
    this.hsv.set(next);
    this.hexDraft.set(null);
    const after = this.hex();
    if (after !== before) {
      this.onModelChange(after);
      this.changed.emit({ originalEvent: e, value: after });
    }
    this.panel.position();
  }

  protected setHex(text: string, e: Event | null): void {
    const rgb = parseHex(text);
    if (rgb) this.apply(rgbToHsv(...rgb), e);
  }

  protected onHexInput(e: Event): void {
    const t = (e.target as HTMLInputElement).value;
    this.hexDraft.set(t);
    const rgb = parseHex(t);
    if (rgb && /^#?[0-9a-f]{6}$/i.test(t.trim())) {
      const next = rgbToHsv(...rgb);
      this.hsv.set(next);
      this.onModelChange(toHex(...rgb));
      this.changed.emit({ originalEvent: e, value: toHex(...rgb) });
    }
  }

  protected applyHex(e: Event): void {
    const draft = this.hexDraft();
    if (draft === null) return;
    if (parseHex(draft)) this.setHex(draft, e);
    this.hexDraft.set(null);
  }

  protected onChannel(e: Event, index: number): void {
    const input = e.target as HTMLInputElement;
    const rgb = [...this.rgb()] as [number, number, number];
    const n = input.value.trim() === '' ? NaN : Math.round(Number(input.value));
    rgb[index] = isNaN(n) ? rgb[index] : clamp(n, 0, 255);
    input.value = String(rgb[index]);
    this.apply(rgbToHsv(...rgb), e);
  }

  // ---- area and hue ----

  private drag(start: PointerEvent, target: HTMLElement, update: (e: PointerEvent, r: DOMRect) => void): void {
    start.preventDefault();
    target.focus();
    const doc = target.ownerDocument;
    const rect = () => target.getBoundingClientRect();
    update(start, rect());
    this.dragOff?.();
    const move = (ev: PointerEvent) => update(ev, rect());
    const up = () => {
      doc.removeEventListener('pointermove', move);
      doc.removeEventListener('pointerup', up);
      doc.removeEventListener('pointercancel', up);
      this.dragOff = null;
    };
    this.dragOff = up;
    doc.addEventListener('pointermove', move);
    doc.addEventListener('pointerup', up);
    doc.addEventListener('pointercancel', up);
  }

  protected onAreaDown(e: PointerEvent): void {
    if (this.isDisabled()) return;
    this.drag(e, e.currentTarget as HTMLElement, (ev, r) => {
      const s = clamp((ev.clientX - r.left) / (r.width || 1), 0, 1);
      const v = 1 - clamp((ev.clientY - r.top) / (r.height || 1), 0, 1);
      this.apply({ ...this.hsv(), s, v }, ev);
    });
  }

  protected onHueDown(e: PointerEvent): void {
    if (this.isDisabled()) return;
    this.drag(e, e.currentTarget as HTMLElement, (ev, r) => {
      const h = clamp((ev.clientX - r.left) / (r.width || 1), 0, 1) * 360;
      this.apply({ ...this.hsv(), h }, ev);
    });
  }

  protected onAreaKey(e: KeyboardEvent): void {
    if (this.isDisabled()) return;
    const step = e.shiftKey ? 0.1 : 0.01;
    const c = this.hsv();
    const map: Record<string, Hsv> = {
      ArrowRight: { ...c, s: clamp(c.s + step, 0, 1) },
      ArrowLeft: { ...c, s: clamp(c.s - step, 0, 1) },
      ArrowUp: { ...c, v: clamp(c.v + step, 0, 1) },
      ArrowDown: { ...c, v: clamp(c.v - step, 0, 1) },
    };
    if (e.key in map) {
      e.preventDefault();
      this.apply(map[e.key], e);
    }
  }

  protected onHueKey(e: KeyboardEvent): void {
    if (this.isDisabled()) return;
    const step = e.shiftKey ? 10 : 1;
    const c = this.hsv();
    let h: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') h = clamp(c.h + step, 0, 360);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') h = clamp(c.h - step, 0, 360);
    else if (e.key === 'Home') h = 0;
    else if (e.key === 'End') h = 360;
    if (h !== null) {
      e.preventDefault();
      this.apply({ ...c, h }, e);
    }
  }

  // ---- ControlValueAccessor ----

  writeValue(v: unknown): void {
    const rgb = typeof v === 'string' ? parseHex(v) : null;
    if (rgb) {
      // Keep the hue when the colour is unchanged (greys and blacks lose it otherwise).
      if (toHex(...rgb) !== this.hex()) this.hsv.set(rgbToHsv(...rgb));
    }
    this.hexDraft.set(null);
  }
  registerOnChange(fn: (v: unknown) => void): void {
    this.onModelChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
    if (d) this.hide(false);
  }
}
