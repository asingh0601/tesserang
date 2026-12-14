import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  OnDestroy,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewContainerRef,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { scrollIntoContainer } from '../common/list-utils';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngControlSize } from '../input-text/input-text';
import { TngOverlayPanel, tngUid } from '../overlay/overlay';

/** A structured postal address. */
export interface TngAddress {
  /** Street and number. */
  line1: string;
  /** Apartment, suite or other second line. */
  line2?: string;
  city: string;
  /** State, province or region. */
  region: string;
  postalCode: string;
  /** Country name or code, as your provider returns it. */
  country: string;
  lat?: number;
  lng?: number;
  /** The whole address as one line; this is what fills the text box when the suggestion is picked. */
  formatted: string;
}

/** One entry of the suggestion list: the address it carries and how to show it. */
export interface TngAddressSuggestion {
  /** A stable id (your provider's place id); used to keep list items stable. */
  id?: string;
  /** Main line in the list. Defaults to `address.line1`. */
  label?: string;
  /** Second, muted line. Defaults to city, region, postal code and country. */
  secondary?: string;
  /** The structured address handed out when the suggestion is picked. */
  address: TngAddress;
}

/** The minimum an Observable has to offer, so rxjs is not required by the library. */
export interface TngObservableLike<T> {
  subscribe(observer: { next: (v: T) => void; error: (e: unknown) => void; complete: () => void }): { unsubscribe(): void };
}

/** Your lookup: gets the text and an AbortSignal that fires when the query is superseded; returns suggestions as a Promise or an Observable. */
export type TngAddressProvider = (query: string, signal: AbortSignal) => Promise<readonly TngAddressSuggestion[]> | TngObservableLike<readonly TngAddressSuggestion[]>;

interface Row {
  id: string;
  s: TngAddressSuggestion;
  label: string;
  secondary: string;
}

/** Small fake address book used by the docs and tests (no network). */
export const TNG_DEMO_ADDRESSES: readonly TngAddress[] = [
  { line1: '221 Baker Street', city: 'London', region: 'England', postalCode: 'NW1 6XE', country: 'United Kingdom', lat: 51.5237, lng: -0.1585, formatted: '221 Baker Street, London NW1 6XE, United Kingdom' },
  { line1: '350 Fifth Avenue', city: 'New York', region: 'NY', postalCode: '10118', country: 'United States', lat: 40.7484, lng: -73.9857, formatted: '350 Fifth Avenue, New York, NY 10118, United States' },
  { line1: '1600 Pennsylvania Avenue NW', city: 'Washington', region: 'DC', postalCode: '20500', country: 'United States', lat: 38.8977, lng: -77.0365, formatted: '1600 Pennsylvania Avenue NW, Washington, DC 20500, United States' },
  { line1: '1 Infinite Loop', city: 'Cupertino', region: 'CA', postalCode: '95014', country: 'United States', lat: 37.3318, lng: -122.0312, formatted: '1 Infinite Loop, Cupertino, CA 95014, United States' },
  { line1: 'Platz der Republik 1', city: 'Berlin', region: 'Berlin', postalCode: '11011', country: 'Germany', lat: 52.5186, lng: 13.3762, formatted: 'Platz der Republik 1, 11011 Berlin, Germany' },
  { line1: '5 Avenue Anatole France', city: 'Paris', region: 'Île-de-France', postalCode: '75007', country: 'France', lat: 48.8584, lng: 2.2945, formatted: '5 Avenue Anatole France, 75007 Paris, France' },
  { line1: 'Gateway of India, Apollo Bandar', city: 'Mumbai', region: 'Maharashtra', postalCode: '400001', country: 'India', lat: 18.922, lng: 72.8347, formatted: 'Gateway of India, Apollo Bandar, Mumbai 400001, India' },
  { line1: '7 Rajaji Salai', city: 'Chennai', region: 'Tamil Nadu', postalCode: '600001', country: 'India', lat: 13.0878, lng: 80.2785, formatted: '7 Rajaji Salai, Chennai 600001, India' },
  { line1: '1 Macquarie Street', city: 'Sydney', region: 'NSW', postalCode: '2000', country: 'Australia', lat: -33.8568, lng: 151.2153, formatted: '1 Macquarie Street, Sydney NSW 2000, Australia' },
  { line1: '2 Chome-3-1 Asakusa', city: 'Tokyo', region: 'Tokyo', postalCode: '111-0032', country: 'Japan', lat: 35.7148, lng: 139.7967, formatted: '2 Chome-3-1 Asakusa, Taito City, Tokyo 111-0032, Japan' },
  { line1: '100 King Street West', city: 'Toronto', region: 'ON', postalCode: 'M5X 1A9', country: 'Canada', lat: 43.6487, lng: -79.3817, formatted: '100 King Street West, Toronto, ON M5X 1A9, Canada' },
  { line1: 'Paseo de la Castellana 100', city: 'Madrid', region: 'Madrid', postalCode: '28046', country: 'Spain', lat: 40.4513, lng: -3.6906, formatted: 'Paseo de la Castellana 100, 28046 Madrid, Spain' },
];

/**
 * A fake provider for demos and tests: filters `TNG_DEMO_ADDRESSES` by every word of the query after a short pretend
 * network delay, and honours the abort signal like a real `fetch` does. It makes no network call.
 */
export function tngDemoAddressProvider(query: string, signal: AbortSignal, delayMs = 250): Promise<TngAddressSuggestion[]> {
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      const words = query.toLowerCase().split(/\s+/).filter(Boolean);
      resolve(
        TNG_DEMO_ADDRESSES.filter((a) => words.every((w) => a.formatted.toLowerCase().includes(w))).map((address) => ({ id: address.formatted, address })),
      );
    }, delayMs);
    if (signal.aborted) abort();
    else signal.addEventListener('abort', abort, { once: true });
  });
}

/**
 * A text box that suggests addresses from a lookup you provide (Google Places, Mapbox, Nominatim, your own API).
 * It waits for a pause in typing, asks the `provider` with an AbortSignal, ignores answers that arrived late, and
 * hands out the structured address of the suggestion that was picked. The model is the text in the box. The
 * library never makes a network call itself.
 *
 * @example
 * ```html
 * <tng-address-autocomplete
 *   [provider]="provider"
 *   [(ngModel)]="text"
 *   (addressSelected)="selected.set($event)"
 *   fluid placeholder="Start typing an address" ariaLabel="Address" />
 * ```
 */
@Component({
  selector: 'tng-address-autocomplete',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../common/list.scss', './address-autocomplete.scss'],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngAddressAutocomplete), multi: true }],
  host: {
    class: 'tng-select tng-address',
    '[class.tng-select--sm]': 'tngSize() === "small"',
    '[class.tng-select--lg]': 'tngSize() === "large"',
    '[class.tng-focus]': 'focused()',
    '[class.tng-select--open]': 'open()',
    '[class.tng-disabled]': 'isDisabled()',
    '[class.tng-invalid]': 'invalid()',
    '[class.tng-fluid]': 'fluid()',
  },
  template: `
    <svg class="tng-address__pin" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M8 14.5s4.5-4.2 4.5-8a4.5 4.5 0 1 0-9 0c0 3.8 4.5 8 4.5 8z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" /><circle cx="8" cy="6.5" r="1.6" fill="currentColor" /></svg>
    <input
      #box
      type="text"
      class="tng-select__label"
      role="combobox"
      autocomplete="off"
      aria-autocomplete="list"
      aria-haspopup="listbox"
      [attr.id]="inputId() || null"
      [attr.name]="name() || null"
      [attr.placeholder]="placeholder() || null"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="open() ? listId : null"
      [attr.aria-activedescendant]="activeId()"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-busy]="loading()"
      [disabled]="isDisabled()"
      [readOnly]="readonly()"
      [value]="value()"
      (input)="onInput($event)"
      (keydown)="onKeydown($event)"
      (focus)="onFocus()"
      (blur)="onBlur()"
    />
    @if (loading()) {
      <span class="tng-address__spin" aria-hidden="true"></span>
    }
    <span class="tng-address__sr" role="status" aria-live="polite">{{ status() }}</span>

    <ng-template #panelTpl>
      <div class="tng-list-panel" (mousedown)="$event.preventDefault()">
        <div #listBox class="tng-list-panel__scroll" [style.max-height]="scrollHeight()">
          <ul class="tng-list-panel__list" role="listbox" [id]="listId" [attr.aria-label]="ariaLabel() || null">
            @for (r of rows(); track r.id; let i = $index) {
              <li
                class="tng-list-panel__option tng-address__option"
                role="option"
                [id]="r.id"
                [class.tng-focus]="i === activeIdx()"
                [attr.aria-selected]="i === activeIdx()"
                (click)="pick(r.s)"
                (mouseenter)="activeIdx.set(i)"
              >
                @if (itemTpl(); as t) {
                  <ng-container [ngTemplateOutlet]="t" [ngTemplateOutletContext]="{ $implicit: r.s, index: i }" />
                } @else {
                  <span class="tng-address__line1">{{ r.label }}</span>
                  @if (r.secondary) {
                    <span class="tng-address__line2">{{ r.secondary }}</span>
                  }
                }
              </li>
            } @empty {
              <li class="tng-list-panel__empty" role="option" aria-disabled="true">{{ failed() ? errorText() : emptyText() }}</li>
            }
          </ul>
        </div>
      </div>
    </ng-template>
  `,
})
export class TngAddressAutocomplete implements ControlValueAccessor, OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  private readonly listBox = viewChild<ElementRef<HTMLElement>>('listBox');
  private readonly panelTpl = viewChild<TemplateRef<unknown>>('panelTpl');
  /** Template for each suggestion. Context: `$implicit` is the suggestion, `index` its position. */
  private readonly itemRef = contentChild('item', { read: TemplateRef });
  protected readonly itemTpl = computed(() => this.itemRef() ?? null);

  /** The text in the box (two-way). */
  readonly value = model('');
  /** Your lookup: `(query, signal) => Promise<TngAddressSuggestion[]>` or an Observable. */
  readonly provider = input<TngAddressProvider | null | undefined>();
  /** Milliseconds to wait after the last keystroke before asking the provider. */
  readonly debounce = input(250, { transform: numberAttribute });
  /** Fewest typed characters before the provider is asked. */
  readonly minChars = input(3, { transform: numberAttribute });
  /** Most suggestions listed. */
  readonly maxResults = input(8, { transform: numberAttribute });
  /** Hint text shown while the field is empty. */
  readonly placeholder = input<string | null | undefined>();
  /** Text shown when the provider found nothing. */
  readonly emptyMessage = input('No addresses found');
  /** Text shown when the provider failed. */
  readonly errorMessage = input('Could not load suggestions');
  /** Announced to screen readers while the provider is working. */
  readonly loadingMessage = input('Searching addresses');
  /** Announced when suggestions are available; `{count}` is replaced by the number. */
  readonly resultsMessage = input('{count} suggestions available');
  /** Maximum height of the suggestion list as a CSS length. */
  readonly scrollHeight = input('16rem');
  /** The name attribute of the input. */
  readonly name = input<string | null | undefined>();
  /** Shows the text without letting the user change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the control so the user cannot interact with it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Visual size of the control: small, medium or large. */
  readonly tngSize = input<TngControlSize>();
  /** Makes the control fill the width of its container. */
  readonly fluid = input(false, { transform: booleanAttribute });
  /** The id set on the inner input, so an external label can point at it. */
  readonly inputId = input<string | null | undefined>();
  /** Accessible name for assistive technology when there is no visible label. */
  readonly ariaLabel = input<string | null | undefined>();

  /** Emits the structured address of the suggestion the user picked. */
  readonly addressSelected = output<TngAddress>();
  /** Emits when the provider throws or rejects (an aborted request is not an error). */
  readonly searchError = output<unknown>();

  protected readonly focused = signal(false);
  protected readonly open = signal(false);
  protected readonly loading = signal(false);
  protected readonly failed = signal(false);
  protected readonly results = signal<readonly TngAddressSuggestion[]>([]);
  protected readonly searched = signal(false);
  protected readonly activeIdx = signal(-1);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly listId = tngUid('tng-addr-list');
  private readonly uid = tngUid('tng-addr-opt');

  private readonly i18n = inject(TngI18n);
  protected readonly emptyText = computed(() => tngText(this.i18n, 'tng.addressAutocomplete.emptyMessage', this.emptyMessage(), 'No addresses found'));
  protected readonly errorText = computed(() => tngText(this.i18n, 'tng.addressAutocomplete.errorMessage', this.errorMessage(), 'Could not load suggestions'));
  private readonly loadingText = computed(() => tngText(this.i18n, 'tng.addressAutocomplete.loadingMessage', this.loadingMessage(), 'Searching addresses'));

  protected readonly rows = computed<Row[]>(() =>
    this.results()
      .filter((s) => !!s && typeof s === 'object' && !!s.address)
      .slice(0, this.maxResults())
      .map((s, i) => ({
        id: `${this.uid}-${i}`,
        s,
        label: s.label ?? s.address.line1,
        secondary: s.secondary ?? [s.address.city, [s.address.region, s.address.postalCode].filter(Boolean).join(' '), s.address.country].filter(Boolean).join(', '),
      })),
  );
  protected readonly activeId = computed(() => (this.open() && this.activeIdx() >= 0 ? (this.rows()[this.activeIdx()]?.id ?? null) : null));
  protected readonly status = computed(() => {
    if (this.loading()) return this.loadingText();
    if (!this.open()) return '';
    if (this.failed()) return this.errorText();
    const n = this.rows().length;
    return n ? tngText(this.i18n, 'tng.addressAutocomplete.resultsMessage', this.resultsMessage(), '{count} suggestions available', { count: n }) : this.emptyText();
  });

  private timer: ReturnType<typeof setTimeout> | null = null;
  private ctrl: AbortController | null = null;
  private sub: { unsubscribe(): void } | null = null;
  private seq = 0;

  private onModelChange: (v: unknown) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  private readonly panel = new TngOverlayPanel(inject(ViewContainerRef), () => this.host.nativeElement, {
    template: () => this.panelTpl(),
    onOutside: () => this.hide(),
    onAutoClose: () => this.open.set(false),
  });

  writeValue(v: unknown): void {
    const next = typeof v === 'string' ? v : '';
    if (next !== this.value()) {
      this.cancel(); // a pending lookup for the old text must not reopen the list
      this.hide();
    }
    this.value.set(next);
  }
  registerOnChange(fn: (v: unknown) => void): void {
    this.onModelChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }
  ngOnDestroy(): void {
    this.cancel();
    this.panel.close();
  }

  /** Moves focus to the input. */
  focus(): void {
    this.box().nativeElement.focus();
  }

  /** Cancels the pending and in-flight lookups; answers that still arrive are ignored. */
  private cancel(): void {
    this.seq++;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.ctrl?.abort();
    this.ctrl = null;
    this.sub?.unsubscribe();
    this.sub = null;
    this.loading.set(false);
  }

  protected onInput(e: Event): void {
    const q = (e.target as HTMLInputElement).value;
    this.value.set(q);
    this.onModelChange(q);
    this.cancel();
    if (q.trim().length < this.minChars() || !this.provider()) {
      this.results.set([]);
      this.searched.set(false);
      this.failed.set(false);
      this.hide();
      return;
    }
    this.timer = setTimeout(() => this.run(q.trim()), Math.max(0, this.debounce()));
  }

  private run(query: string): void {
    const provider = this.provider();
    if (!provider) return;
    this.timer = null;
    const mine = ++this.seq;
    const ctrl = new AbortController();
    this.ctrl = ctrl;
    this.loading.set(true);
    this.failed.set(false);
    const accept = (list: readonly TngAddressSuggestion[]) => {
      if (mine !== this.seq || ctrl.signal.aborted) return; // a newer query took over: this answer is stale
      this.results.set(Array.isArray(list) ? list : []);
      this.searched.set(true);
      this.loading.set(false);
      this.activeIdx.set(-1);
      this.show();
    };
    const fail = (err: unknown) => {
      if (mine !== this.seq || ctrl.signal.aborted || (err as { name?: string } | null)?.name === 'AbortError') return;
      this.results.set([]);
      this.searched.set(true);
      this.failed.set(true);
      this.loading.set(false);
      this.searchError.emit(err);
      this.show();
    };
    let out: ReturnType<TngAddressProvider>;
    try {
      out = provider(query, ctrl.signal);
    } catch (err) {
      fail(err);
      return;
    }
    if (out && typeof (out as TngObservableLike<unknown>).subscribe === 'function') {
      this.sub = (out as TngObservableLike<readonly TngAddressSuggestion[]>).subscribe({ next: accept, error: fail, complete: () => undefined });
    } else Promise.resolve(out as Promise<readonly TngAddressSuggestion[]>).then(accept, fail); // also copes with a provider that returns a plain array or nothing
  }

  private show(): void {
    if (!this.focused()) return;
    if (!this.open()) {
      this.open.set(true);
      this.panel.open();
    } else queueMicrotask(() => this.panel.position());
  }

  protected hide(): void {
    if (!this.open()) return;
    this.panel.close();
    this.open.set(false);
    this.activeIdx.set(-1);
  }

  protected pick(s: TngAddressSuggestion): void {
    const text = s.address.formatted || s.label || s.address.line1;
    this.cancel();
    this.value.set(text);
    this.onModelChange(text);
    this.addressSelected.emit(s.address);
    this.hide();
    this.focus();
  }

  protected onFocus(): void {
    this.focused.set(true);
    if (this.searched() && !this.open() && this.value().trim().length >= this.minChars()) this.show();
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.onTouched();
    // an open list closes through outside press, Escape or Tab so that a click on an option still lands
  }

  protected onKeydown(e: KeyboardEvent): void {
    const n = this.rows().length;
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        e.preventDefault();
        if (!this.open()) {
          if (this.searched()) this.show();
          break;
        }
        if (n) this.activeIdx.set(e.key === 'ArrowDown' ? (this.activeIdx() + 1) % n : this.activeIdx() <= 0 ? n - 1 : this.activeIdx() - 1);
        scrollIntoContainer(this.listBox()?.nativeElement, this.host.nativeElement.ownerDocument.getElementById(this.activeId() ?? ''));
        break;
      case 'Enter':
        if (this.open() && this.activeIdx() >= 0 && this.rows()[this.activeIdx()]) {
          e.preventDefault();
          this.pick(this.rows()[this.activeIdx()].s);
        }
        break;
      case 'Escape':
        if (this.open()) {
          e.preventDefault();
          this.hide();
        }
        break;
      case 'Tab':
        this.hide();
        break;
    }
  }
}
