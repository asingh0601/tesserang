import { DOCUMENT } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';

/** The state of a shipment. The first five are the normal path; `exception` and `returned` end it early. */
export type TngOrderStatus = 'ordered' | 'packed' | 'shipped' | 'out-for-delivery' | 'delivered' | 'exception' | 'returned';

/** A custom step for `steps`: a status id of your own and the text shown for it. */
export interface TngOrderStep {
  /** Identifier of the step; the `status` input and event statuses match against it. */
  status: string;
  /** Text shown for the step; defaults to the built-in name for a known status, else the id. */
  label?: string;
}

/** One event reported by the carrier. */
export interface TngTrackingEvent {
  /** When it happened: a `Date`, a timestamp or an ISO string. */
  time: Date | string | number;
  /** What happened, for example "Departed facility". */
  title: string;
  /** Where it happened, for example "Leipzig, DE". */
  location?: string;
  /** More text under the title. */
  detail?: string;
  /** The shipment status this event moves to. Events without it only add to the history. */
  status?: TngOrderStatus | (string & {});
}

/** The normal path of a shipment, in order. */
export const TNG_ORDER_STEPS: readonly TngOrderStatus[] = ['ordered', 'packed', 'shipped', 'out-for-delivery', 'delivered'];

/** The texts of the order tracking. Pass a partial object to `labels` to translate or reword. */
export interface TngOrderTrackingLabels {
  /** Name of the `ordered` step. */
  ordered: string;
  /** Name of the `packed` step. */
  packed: string;
  /** Name of the `shipped` step. */
  shipped: string;
  /** Name of the `out-for-delivery` step. */
  outForDelivery: string;
  /** Name of the `delivered` step. */
  delivered: string;
  /** Name of the `exception` step. */
  exception: string;
  /** Name of the `returned` step. */
  returned: string;
  /** Prefix of the estimated delivery line. */
  estimated: string;
  /** Prefix of the delivered line; the date follows. */
  deliveredOn: string;
  /** Heading of the carrier events. */
  history: string;
  /** Label before the carrier name. */
  carrier: string;
  /** Label before the tracking number. */
  trackingNumber: string;
  /** Screen reader text of a finished step. */
  done: string;
  /** Screen reader text of the current step. */
  current: string;
  /** Screen reader text of a step still to come. */
  upcoming: string;
  /** Announced when the status changes; `{status}` is the new step name. */
  changed: string;
  /** Text when there are no events. */
  noEvents: string;
}

/** The English default labels. */
export const TNG_ORDER_TRACKING_LABELS: Readonly<TngOrderTrackingLabels> = {
  ordered: 'Ordered',
  packed: 'Packed',
  shipped: 'Shipped',
  outForDelivery: 'Out for delivery',
  delivered: 'Delivered',
  exception: 'Delivery exception',
  returned: 'Returned',
  estimated: 'Estimated delivery',
  deliveredOn: 'Delivered',
  history: 'Shipment history',
  carrier: 'Carrier',
  trackingNumber: 'Tracking number',
  done: 'completed',
  current: 'current step',
  upcoming: 'not yet reached',
  changed: 'Shipment status changed to {status}',
  noEvents: 'No carrier events yet.',
};

interface Step {
  status: string;
  label: string;
  final: boolean;
  state: 'done' | 'current' | 'upcoming';
  problem: boolean;
  time: Date | null;
}

function toDate(t: Date | string | number | null | undefined): Date | null {
  if (t === null || t === undefined || t === '') return null;
  const d = t instanceof Date ? t : new Date(t);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * A shipment timeline: the steps ordered, packed, shipped, out for delivery and delivered (or a delivery exception or
 * return), the estimated delivery and the carrier's events with time and place. It is horizontal in wide spaces and
 * vertical below 36rem of width, and a live region announces status changes.
 *
 * @example
 * ```html
 * <tng-order-tracking status="shipped" [events]="events" estimatedDelivery="2026-12-18" carrier="DHL" trackingNumber="JD0146000030" />
 * ```
 */
@Component({
  selector: 'tng-order-tracking',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './order-tracking.scss',
  host: { class: 'tng-track', '[class.tng-track--problem]': 'isProblem()' },
  template: `
    @if (showMeta() && (carrier() || trackingNumber() || eta())) {
      <dl class="tng-track__meta">
        @if (eta()) {
          <div>
            <dt>{{ status() === 'delivered' ? L().deliveredOn : L().estimated }}</dt>
            <dd class="tng-track__eta"><time [attr.datetime]="eta()!.toISOString()">{{ fmtDay(eta()!) }}</time></dd>
          </div>
        }
        @if (carrier()) {
          <div>
            <dt>{{ L().carrier }}</dt>
            <dd>{{ carrier() }}</dd>
          </div>
        }
        @if (trackingNumber()) {
          <div>
            <dt>{{ L().trackingNumber }}</dt>
            <dd class="tng-track__code">{{ trackingNumber() }}</dd>
          </div>
        }
      </dl>
    }
    <ol class="tng-track__steps" [attr.aria-label]="ariaLabelText()">
      @for (s of shown(); track s.status) {
        <li class="tng-track__step" [class.tng-track__step--done]="s.state === 'done'" [class.tng-track__step--current]="s.state === 'current'" [class.tng-track__step--problem]="s.problem" [attr.aria-current]="s.state === 'current' ? 'step' : null">
          <span class="tng-track__marker" aria-hidden="true">
            @if (s.problem) {
              <svg viewBox="0 0 16 16"><path d="M8 4v5M8 12h.01" /></svg>
            } @else if (s.state === 'done' || (s.state === 'current' && s.final)) {
              <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-6.5" /></svg>
            } @else if (s.state === 'current') {
              <i class="tng-track__pulse"></i>
            }
          </span>
          <span class="tng-track__text">
            <span class="tng-track__label">{{ s.label }}<span class="tng-track__sr"> ({{ s.state === 'done' ? L().done : s.state === 'current' ? L().current : L().upcoming }})</span></span>
            @if (s.time) {
              <time class="tng-track__when" [attr.datetime]="s.time.toISOString()">{{ fmtDay(s.time) }}</time>
            }
          </span>
        </li>
      }
    </ol>
    @if (showEvents()) {
      <section class="tng-track__events">
        <h3 class="tng-track__heading">{{ L().history }}</h3>
        @if (sortedEvents().length) {
          <ol class="tng-track__list">
            @for (e of sortedEvents(); track $index) {
              <li class="tng-track__event">
                <time class="tng-track__time" [attr.datetime]="e.date.toISOString()">{{ fmtFull(e.date) }}</time>
                <span class="tng-track__what">
                  <strong>{{ e.title }}</strong>
                  @if (e.location) {
                    <span class="tng-track__where">{{ e.location }}</span>
                  }
                  @if (e.detail) {
                    <span class="tng-track__detail">{{ e.detail }}</span>
                  }
                </span>
              </li>
            }
          </ol>
        } @else {
          <p class="tng-track__none">{{ L().noEvents }}</p>
        }
      </section>
    }
    <span class="tng-track__sr" role="status" aria-live="polite">{{ announce() }}</span>
  `,
})
export class TngOrderTracking {
  private readonly doc = inject(DOCUMENT);
  private readonly i18n = inject(TngI18n);

  /** The current shipment status. */
  readonly status = input<TngOrderStatus | (string & {})>('ordered');
  /** Own steps instead of the shipping path (ids or `{ status, label }`); `null` keeps ordered to delivered. The last one counts as the finished step. */
  readonly steps = input<readonly (string | TngOrderStep)[] | null>(null);
  /** Carrier events (any order); they give each step its date and fill the history. */
  readonly events = input<readonly TngTrackingEvent[]>([]);
  /** The expected delivery day: a `Date`, a timestamp or an ISO string. */
  readonly estimatedDelivery = input<Date | string | number | null | undefined>();
  /** Name of the carrier. */
  readonly carrier = input<string | null | undefined>();
  /** The carrier's tracking number. */
  readonly trackingNumber = input<string | null | undefined>();
  /** Shows the estimated delivery, carrier and tracking number above the steps. */
  readonly showMeta = input(true, { transform: booleanAttribute });
  /** Shows the history of carrier events below the steps. */
  readonly showEvents = input(true, { transform: booleanAttribute });
  /** Lists the newest event first. */
  readonly newestFirst = input(true, { transform: booleanAttribute });
  /** Locale tag for dates. Defaults to the `lang` of the page, then `en-US`. */
  readonly locale = input<string | null | undefined>();
  /** IANA time zone for the dates (`Europe/Berlin`); defaults to the viewer's. */
  readonly timeZone = input<string | null | undefined>();
  /** Accessible name of the list of steps. */
  readonly ariaLabel = input('Shipment progress');
  /** Replaces some of the texts (partial object). */
  readonly labels = input<Partial<TngOrderTrackingLabels>>({});

  protected readonly L = computed<TngOrderTrackingLabels>(() => {
    const own = this.labels() ?? {};
    const out = { ...TNG_ORDER_TRACKING_LABELS } as TngOrderTrackingLabels;
    for (const k of Object.keys(TNG_ORDER_TRACKING_LABELS) as (keyof TngOrderTrackingLabels)[]) {
      out[k] = tngText(this.i18n, 'tng.orderTracking.labels.' + k, own[k], TNG_ORDER_TRACKING_LABELS[k]);
    }
    return out;
  });
  protected readonly ariaLabelText = computed(() => tngText(this.i18n, 'tng.orderTracking.ariaLabel', this.ariaLabel(), 'Shipment progress'));
  protected readonly announce = signal('');
  private readonly loc = computed(() => this.locale() || this.doc.documentElement?.lang || 'en-US');
  protected readonly stepDefs = computed<TngOrderStep[]>(() => {
    const own = this.steps();
    if (!own?.length) return TNG_ORDER_STEPS.map((status) => ({ status }));
    return own.map((x) => (typeof x === 'string' ? { status: x } : x));
  });
  protected readonly isProblem = computed(() => this.status() === 'exception' || this.status() === 'returned');
  protected readonly eta = computed(() => toDate(this.estimatedDelivery()));

  private readonly dayFmt = computed(() => new Intl.DateTimeFormat(this.loc(), { dateStyle: 'medium', timeZone: this.timeZone() || undefined }));
  private readonly fullFmt = computed(() => new Intl.DateTimeFormat(this.loc(), { dateStyle: 'medium', timeStyle: 'short', timeZone: this.timeZone() || undefined }));
  protected fmtDay(d: Date): string {
    return this.dayFmt().format(d);
  }
  protected fmtFull(d: Date): string {
    return this.fullFmt().format(d);
  }

  protected readonly sortedEvents = computed(() => {
    const list = this.events()
      .map((e) => ({ ...e, date: toDate(e.time) }))
      .filter((e): e is TngTrackingEvent & { date: Date } => e.date !== null)
      .sort((a, b) => a.date.getTime() - b.date.getTime());
    return this.newestFirst() ? list.reverse() : list;
  });

  private name(s: string): string {
    const l = this.L();
    const custom = this.stepDefs().find((d) => d.status === s)?.label;
    if (custom) return custom;
    const known: Record<string, string> = { ordered: l.ordered, packed: l.packed, shipped: l.shipped, 'out-for-delivery': l.outForDelivery, delivered: l.delivered, exception: l.exception, returned: l.returned };
    return known[s] ?? s;
  }

  /** The steps to draw with their state. An exception or return shows the path up to the last step reached, then the problem. */
  protected readonly shown = computed<Step[]>(() => {
    const status = this.status();
    const evs = this.events().map((e) => ({ s: e.status, d: toDate(e.time) }));
    const timeOf = (s: string): Date | null => {
      const t = evs.filter((e) => e.s === s && e.d).map((e) => e.d!.getTime());
      return t.length ? new Date(Math.min(...t)) : null;
    };
    const normal = this.stepDefs().map((d) => d.status);
    const lastIdx = normal.length - 1;
    if (status === 'exception' || status === 'returned') {
      let reached = 0;
      for (const e of evs) {
        const i = e.s ? normal.indexOf(e.s) : -1;
        if (i > reached) reached = i;
      }
      const out: Step[] = normal.slice(0, reached + 1).map((s) => ({ status: s, label: this.name(s), state: 'done', problem: false, final: false, time: timeOf(s) }));
      out.push({ status, label: this.name(status), final: false, state: 'current', problem: true, time: timeOf(status) });
      return out;
    }
    const at = normal.indexOf(status);
    return normal.map((s, i) => ({
      status: s,
      label: this.name(s),
      final: i === lastIdx,
      state: i < at ? 'done' : i === at ? 'current' : 'upcoming',
      problem: false,
      time: i <= at ? timeOf(s) : null,
    }));
  });

  private first = true;
  constructor() {
    effect(() => {
      const s = this.status();
      const label = this.name(s);
      untracked(() => {
        if (this.first) this.first = false;
        else this.announce.set(this.L().changed.replace('{status}', label));
      });
    });
  }
}
