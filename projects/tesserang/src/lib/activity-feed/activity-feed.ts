import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, model, numberAttribute, signal, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngIcon } from '../shell/icon';
import { tngDayDiff, tngFullDate, tngRelativeTime, tngTimeMs, TngTimeValue } from '../common/relative-time';

/** Colour of the marker of an activity. */
export type TngActivityTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

/** One entry of the feed: "{actor} {action} {target}". */
export interface TngActivity {
  /** Unique id. */
  id: string | number;
  /** Who did it, for example "Asha Rao". */
  actor: string;
  /** What they did, for example "commented on". */
  action: string;
  /** What it was done to, for example "Invoice 1042". */
  target?: string;
  /** When it happened. */
  time: TngTimeValue;
  /** Icon name of the marker (a built in icon or an icon font class). */
  icon?: string;
  /** Extra plain text revealed by a Show details button. */
  detail?: string;
  /** Colour of the marker. */
  tone?: TngActivityTone;
}

interface Group {
  key: string;
  label: string;
  items: TngActivity[];
}

let nextUid = 0;

/**
 * A vertical history of who did what and when, grouped by day, with collapsible details and a Show more limit.
 *
 * @example
 * ```html
 * <tng-activity-feed [items]="items" [groupByDay]="false" [limit]="0" label="Recent changes" />
 * ```
 */
@Component({
  selector: 'tng-activity-feed',
  imports: [TngIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-feed' },
  styleUrl: './activity-feed.scss',
  template: `
    <section [attr.aria-label]="tx().label">
      @for (g of groups(); track g.key) {
        @if (g.key !== 'all') {
          <h3 class="tng-feed__day" [id]="uid + '-g-' + $index">{{ g.label }}</h3>
        }
        <ol class="tng-feed__list" [attr.aria-labelledby]="g.key === 'all' ? null : uid + '-g-' + $index" [attr.aria-label]="g.key === 'all' ? tx().label : null">
          @for (a of g.items; track a.id) {
            <li class="tng-feed__item">
              <span class="tng-feed__marker" [class]="'tng-feed__marker is-' + (a.tone || 'neutral')" aria-hidden="true"><tng-icon [name]="a.icon || 'dot'" /></span>
              <div class="tng-feed__body">
                <p class="tng-feed__line">
                  <strong class="tng-feed__actor">{{ a.actor }}</strong>
                  {{ a.action }}
                  @if (a.target) {
                    <strong class="tng-feed__target">{{ a.target }}</strong>
                  }
                  <time class="tng-feed__time" [attr.datetime]="iso(a.time)" [attr.title]="full(a.time)">{{ rel(a.time) }}</time>
                </p>
                @if (a.detail) {
                  <button type="button" class="tng-feed__toggle" [attr.aria-expanded]="isOpen(a.id)" [attr.aria-controls]="isOpen(a.id) ? uid + '-d-' + a.id : null" (click)="toggle(a.id)">
                    {{ isOpen(a.id) ? tx().hideDetailsLabel : tx().showDetailsLabel }}
                  </button>
                  @if (isOpen(a.id)) {
                    <p class="tng-feed__detail" [id]="uid + '-d-' + a.id">{{ a.detail }}</p>
                  }
                }
              </div>
            </li>
          }
        </ol>
      } @empty {
        <p class="tng-feed__empty">{{ tx().emptyLabel }}</p>
      }
      @if (hiddenCount() > 0 || (expanded() && limit() > 0 && items().length > limit())) {
        <button type="button" class="tng-feed__more" [attr.aria-expanded]="expanded()" (click)="expanded.set(!expanded())">
          {{ expanded() ? tx().showLessLabel : tx().showMoreLabel.replace('{count}', '' + hiddenCount()) }}
        </button>
      }
    </section>
  `,
})
export class TngActivityFeed {
  /** The activities, newest first. */
  readonly items = input<TngActivity[]>([]);
  /** How many activities show before the Show more button; 0 shows all. */
  readonly limit = input(10, { transform: numberAttribute });
  /** Two-way flag: true while all activities are shown. */
  readonly expanded = model(false);
  /** Groups the list under day headings (Today, Yesterday, then the date). */
  readonly groupByDay = input(true);
  /** The current time, for grouping and relative times; defaults to the real clock. */
  readonly now = input<TngTimeValue | undefined>(undefined);
  /** Locale for dates and relative times, for example en-GB; defaults to the browser locale. */
  readonly locale = input<string | undefined>(undefined);
  /** Accessible name of the feed. */
  readonly label = input('Activity');
  /** Heading of today's group. */
  readonly todayLabel = input('Today');
  /** Heading of yesterday's group. */
  readonly yesterdayLabel = input('Yesterday');
  /** Label of the Show more button; `{count}` is replaced by the number of hidden activities. */
  readonly showMoreLabel = input('Show {count} more');
  /** Label of the button that collapses the list again. */
  readonly showLessLabel = input('Show less');
  /** Label of the button that reveals the detail of an activity. */
  readonly showDetailsLabel = input('Show details');
  /** Label of the button that hides the detail of an activity. */
  readonly hideDetailsLabel = input('Hide details');
  /** Text shown when there is no activity. */
  readonly emptyLabel = input('No activity yet');

  protected readonly uid = `tng-feed-${++nextUid}`;
  private readonly clock = signal(Date.now());
  private readonly opened = signal<ReadonlySet<string | number>>(new Set());
  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(TngI18n);

  /** The built-in texts, translated unless the app passed its own. */
  protected readonly tx = computed(() => {
    const T = (key: string, value: string, fallback: string) => tngText(this.i18n, 'tng.activityFeed.' + key, value, fallback);
    return {
      label: T('label', this.label(), 'Activity'),
      todayLabel: T('todayLabel', this.todayLabel(), 'Today'),
      yesterdayLabel: T('yesterdayLabel', this.yesterdayLabel(), 'Yesterday'),
      showMoreLabel: T('showMoreLabel', this.showMoreLabel(), 'Show {count} more'),
      showLessLabel: T('showLessLabel', this.showLessLabel(), 'Show less'),
      showDetailsLabel: T('showDetailsLabel', this.showDetailsLabel(), 'Show details'),
      hideDetailsLabel: T('hideDetailsLabel', this.hideDetailsLabel(), 'Hide details'),
      emptyLabel: T('emptyLabel', this.emptyLabel(), 'No activity yet'),
    };
  });

  private readonly nowMs = computed(() => {
    const n = this.now();
    const t = n === undefined ? NaN : tngTimeMs(n);
    return Number.isNaN(t) ? this.clock() : t;
  });

  protected readonly hiddenCount = computed(() => {
    const l = this.limit();
    return l > 0 && !this.expanded() ? Math.max(0, (this.items() ?? []).length - l) : 0;
  });

  protected readonly groups = computed<Group[]>(() => {
    const l = this.limit();
    const all = this.items() ?? [];
    const list = l > 0 && !this.expanded() ? all.slice(0, l) : all;
    if (!list.length) return [];
    if (!this.groupByDay()) return [{ key: 'all', label: this.tx().label, items: list }];
    const now = this.nowMs();
    const out: Group[] = [];
    for (const a of list) {
      const d = tngDayDiff(a.time, now);
      const t = tngTimeMs(a.time);
      const key = d <= 0 ? 'today' : d === 1 ? 'yesterday' : Number.isNaN(t) ? 'unknown' : new Date(t).toDateString();
      let g = out.find((x) => x.key === key);
      if (!g) {
        const label = d <= 0 ? this.tx().todayLabel : d === 1 ? this.tx().yesterdayLabel : Number.isNaN(t) ? '' : new Intl.DateTimeFormat(this.locale(), { dateStyle: 'medium' }).format(t);
        out.push((g = { key, label, items: [] }));
      }
      g.items.push(a);
    }
    return out;
  });

  constructor() {
    afterNextRender(() => {
      const t = setInterval(() => this.clock.set(Date.now()), 60000);
      this.destroyRef.onDestroy(() => clearInterval(t));
    });
  }

  protected isOpen(id: string | number): boolean {
    return this.opened().has(id);
  }
  protected toggle(id: string | number): void {
    this.opened.update((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }
  protected rel(v: TngTimeValue): string {
    return tngRelativeTime(v, this.nowMs(), this.locale());
  }
  protected full(v: TngTimeValue): string {
    return tngFullDate(v, this.locale());
  }
  protected iso(v: TngTimeValue): string | null {
    const t = tngTimeMs(v);
    return Number.isNaN(t) ? null : new Date(t).toISOString();
  }
}
