import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngIcon } from '../shell/icon';
import { TngNotification } from '../shell/notification-bell';
import { TngSegmented, TngSegmentOption } from '../segmented/segmented';
import { tngDayDiff, tngFullDate, tngRelativeTime, tngTimeMs, TngTimeValue } from '../common/relative-time';

/** Tone of a notification, which colours its icon. */
export type TngNotificationSeverity = 'info' | 'success' | 'warning' | 'danger';

/** Which notifications {@link TngNotificationList} shows. */
export type TngNotificationFilter = 'all' | 'unread';

/**
 * A notification of the list. It shares `id`, `title`, `text`, `link` and `data` with the {@link TngNotification}
 * the header bell shows; `time` is a real point in time here (the list formats it) and `read` is required.
 */
export interface TngNotificationItem extends Omit<TngNotification, 'time' | 'read'> {
  /** When the notification happened; used for grouping by day and for the relative time. */
  time: TngTimeValue;
  /** Whether the user has seen it. */
  read: boolean;
  /** Icon name (a built in icon or an icon font class). Defaults by severity. */
  icon?: string;
  /** Tone of the icon. */
  severity?: TngNotificationSeverity;
  /** Custom group heading. Items without it are grouped by day. */
  group?: string;
}

/** Converts list items to the shape the header bell shows, with `time` already formatted. */
export function tngToBellNotifications(items: readonly TngNotificationItem[], now: number = Date.now(), locale?: string): TngNotification[] {
  return items.map(({ time, icon, severity, group, ...rest }) => ({ ...rest, time: tngRelativeTime(time, now, locale) }));
}

interface Group {
  key: string;
  label: string;
  items: TngNotificationItem[];
}

const DEFAULT_ICON: Record<TngNotificationSeverity, string> = { info: 'bell', success: 'check', warning: 'zap', danger: 'x' };
let nextUid = 0;

/**
 * A notification centre: items grouped by day, read and unread state, mark all as read, dismiss, an All / Unread
 * filter, an empty state and a Load more button. It writes changes to `items` immutably and reports them through outputs.
 *
 * @example
 * ```html
 * <tng-notification-list [items]="[]" emptyLabel="You have no notifications" />
 * ```
 */
@Component({
  selector: 'tng-notification-list',
  imports: [NgTemplateOutlet, TngIcon, TngSegmented],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-notifs' },
  styleUrl: './notification-list.scss',
  template: `
    <header class="tng-notifs__head">
      <div class="tng-notifs__title" role="heading" [attr.aria-level]="headingLevel()">
        {{ tLabel() }}
        @if (unread() > 0) {
          <span class="tng-notifs__badge" [attr.aria-label]="unread() + ' ' + tUnread()">{{ unread() > 99 ? '99+' : unread() }}</span>
        }
      </div>
      <button type="button" class="tng-notifs__link" [disabled]="unread() === 0" (click)="markAll()">{{ tMarkAll() }}</button>
    </header>
    <div class="tng-notifs__filter">
      <tng-segmented [options]="filterOptions()" [value]="filter()" [label]="tFilter()" (valueChange)="setFilter($event)" />
    </div>
    <div class="tng-notifs__sr" role="status" aria-live="polite" aria-atomic="true">{{ announcement() }}</div>

    @for (g of groups(); track g.key) {
      <section class="tng-notifs__group">
        <div class="tng-notifs__group-title" role="heading" [attr.aria-level]="headingLevel() + 1" [id]="uid + '-g-' + $index">{{ g.label }}</div>
        <ul class="tng-notifs__list" [attr.aria-labelledby]="uid + '-g-' + $index">
          @for (n of g.items; track n.id) {
            <li class="tng-notifs__item" [class.is-unread]="!n.read" [attr.data-nid]="n.id">
              @if (n.link) {
                <a class="tng-notifs__main" [href]="n.link" (click)="activate(n)">
                  <ng-container [ngTemplateOutlet]="body" [ngTemplateOutletContext]="{ $implicit: n }" />
                </a>
              } @else {
                <button type="button" class="tng-notifs__main" (click)="activate(n)">
                  <ng-container [ngTemplateOutlet]="body" [ngTemplateOutletContext]="{ $implicit: n }" />
                </button>
              }
              <button type="button" class="tng-notifs__dismiss" [attr.aria-label]="tDismiss() + ': ' + n.title" (click)="dismiss(n)">
                <tng-icon name="x" />
              </button>
            </li>
          }
        </ul>
      </section>
    } @empty {
      <p class="tng-notifs__empty">{{ filter() === 'unread' && all().length ? tEmptyUnread() : tEmpty() }}</p>
    }

    @if (hasMore()) {
      <div class="tng-notifs__foot">
        <button type="button" class="tng-notifs__more" [disabled]="loading()" [attr.aria-busy]="loading()" (click)="loadMore.emit()">
          {{ loading() ? tLoading() : tLoadMore() }}
        </button>
      </div>
    }

    <ng-template #body let-n>
      <span class="tng-notifs__icon" [class]="'tng-notifs__icon is-' + (n.severity || 'info')" aria-hidden="true"><tng-icon [name]="n.icon || defaultIcon(n.severity)" /></span>
      <span class="tng-notifs__body">
        <span class="tng-notifs__item-title">
          @if (!n.read) {
            <span class="tng-notifs__sr">{{ tUnread() }}: </span>
          }
          {{ n.title }}
        </span>
        @if (n.text) {
          <span class="tng-notifs__text">{{ n.text }}</span>
        }
        <time class="tng-notifs__time" [attr.datetime]="iso(n.time)" [attr.title]="full(n.time)">{{ rel(n.time) }}</time>
      </span>
      <span class="tng-notifs__dot" aria-hidden="true"></span>
    </ng-template>
  `,
})
export class TngNotificationList {
  /** Two-way list of notifications. The component writes a new array when one is read or dismissed. */
  readonly items = model<TngNotificationItem[]>([]);
  /** Two-way filter: all notifications or only unread ones. */
  readonly filter = model<TngNotificationFilter>('all');
  /** Shows the Load more button; set it while the server has older notifications. */
  readonly hasMore = input(false);
  /** Shows the loading state of the Load more button. */
  readonly loading = input(false);
  /** The current time, for grouping and relative times; defaults to the real clock (set it for stable screenshots and tests). */
  readonly now = input<TngTimeValue | undefined>(undefined);
  /** Locale for relative times and dates, for example en-GB; defaults to the browser locale. */
  readonly locale = input<string | undefined>(undefined);
  /** Heading level (aria-level) of the list title; day groups use the next level. */
  readonly headingLevel = input(2, { transform: numberAttribute });
  /** Heading of the list. */
  readonly label = input('Notifications');
  /** Heading of the group of today's notifications. */
  readonly todayLabel = input('Today');
  /** Heading of the group of yesterday's notifications. */
  readonly yesterdayLabel = input('Yesterday');
  /** Heading of the group of older notifications. */
  readonly earlierLabel = input('Earlier');
  /** Label of the All filter. */
  readonly allLabel = input('All');
  /** Label of the Unread filter and the word read by screen readers for unread items. */
  readonly unreadLabel = input('Unread');
  /** Accessible name of the filter control. */
  readonly filterLabel = input('Filter notifications');
  /** Label of the mark all as read button. */
  readonly markAllLabel = input('Mark all as read');
  /** Accessible name of the per item dismiss button; the title is appended. */
  readonly dismissLabel = input('Dismiss');
  /** Text of the empty state. */
  readonly emptyLabel = input('You have no notifications');
  /** Text of the empty state while the Unread filter hides everything. */
  readonly emptyUnreadLabel = input('You are all caught up');
  /** Label of the Load more button. */
  readonly loadMoreLabel = input('Load more');
  /** Label of the Load more button while loading. */
  readonly loadingLabel = input('Loading...');
  /** Announcement for new items; `{count}` is replaced by the number. */
  readonly newItemsLabel = input('{count} new notifications');

  /** Emits the notification when the user activates it (it is marked read first). */
  readonly itemClicked = output<TngNotificationItem>();
  /** Emits the ids of the notifications that were marked read. */
  readonly markedRead = output<(string | number)[]>();
  /** Emits when the user presses mark all as read. */
  readonly markAllRead = output<void>();
  /** Emits the notification the user dismissed (it is already removed from `items`). */
  readonly dismissed = output<TngNotificationItem>();
  /** Emits when the user presses Load more. */
  readonly loadMore = output<void>();
  /** Emits the number of unread notifications at start and whenever it changes. */
  readonly unreadCountChange = output<number>();

  protected readonly uid = `tng-notifs-${++nextUid}`;
  protected readonly announcement = signal('');
  private readonly clock = signal(Date.now());
  private readonly justRead = signal<ReadonlySet<string | number>>(new Set());
  private seen: Set<string | number> | null = null;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  private readonly i18n = inject(TngI18n);
  protected readonly tLabel = computed(() => tngText(this.i18n, 'tng.notificationList.label', this.label(), 'Notifications'));
  protected readonly tToday = computed(() => tngText(this.i18n, 'tng.notificationList.todayLabel', this.todayLabel(), 'Today'));
  protected readonly tYesterday = computed(() => tngText(this.i18n, 'tng.notificationList.yesterdayLabel', this.yesterdayLabel(), 'Yesterday'));
  protected readonly tEarlier = computed(() => tngText(this.i18n, 'tng.notificationList.earlierLabel', this.earlierLabel(), 'Earlier'));
  protected readonly tAll = computed(() => tngText(this.i18n, 'tng.notificationList.allLabel', this.allLabel(), 'All'));
  protected readonly tUnread = computed(() => tngText(this.i18n, 'tng.notificationList.unreadLabel', this.unreadLabel(), 'Unread'));
  protected readonly tFilter = computed(() => tngText(this.i18n, 'tng.notificationList.filterLabel', this.filterLabel(), 'Filter notifications'));
  protected readonly tMarkAll = computed(() => tngText(this.i18n, 'tng.notificationList.markAllLabel', this.markAllLabel(), 'Mark all as read'));
  protected readonly tDismiss = computed(() => tngText(this.i18n, 'tng.notificationList.dismissLabel', this.dismissLabel(), 'Dismiss'));
  protected readonly tEmpty = computed(() => tngText(this.i18n, 'tng.notificationList.emptyLabel', this.emptyLabel(), 'You have no notifications'));
  protected readonly tEmptyUnread = computed(() => tngText(this.i18n, 'tng.notificationList.emptyUnreadLabel', this.emptyUnreadLabel(), 'You are all caught up'));
  protected readonly tLoadMore = computed(() => tngText(this.i18n, 'tng.notificationList.loadMoreLabel', this.loadMoreLabel(), 'Load more'));
  protected readonly tLoading = computed(() => tngText(this.i18n, 'tng.notificationList.loadingLabel', this.loadingLabel(), 'Loading...'));

  /** The items as an array: a null or undefined input (data not loaded yet) counts as empty. */
  protected readonly all = computed<TngNotificationItem[]>(() => {
    const v = this.items();
    return Array.isArray(v) ? v.filter((i) => !!i) : [];
  });
  protected readonly unread = computed(() => this.all().reduce((n, i) => n + (i.read ? 0 : 1), 0));
  protected readonly filterOptions = computed<TngSegmentOption<TngNotificationFilter>[]>(() => [
    { label: this.tAll(), value: 'all' },
    { label: this.unread() ? `${this.tUnread()} (${this.unread()})` : this.tUnread(), value: 'unread' },
  ]);

  private readonly nowMs = computed(() => {
    const n = this.now();
    const t = n === undefined ? NaN : tngTimeMs(n);
    return Number.isNaN(t) ? this.clock() : t;
  });

  protected readonly groups = computed<Group[]>(() => {
    const keep = this.justRead();
    const list = this.filter() === 'unread' ? this.all().filter((i) => !i.read || keep.has(i.id)) : this.all();
    const now = this.nowMs();
    const out: Group[] = [];
    for (const n of list) {
      let key: string;
      let label: string;
      if (n.group) {
        key = 'g:' + n.group;
        label = n.group;
      } else {
        const d = tngDayDiff(n.time, now);
        key = d <= 0 ? 'today' : d === 1 ? 'yesterday' : 'earlier';
        label = d <= 0 ? this.tToday() : d === 1 ? this.tYesterday() : this.tEarlier();
      }
      let g = out.find((x) => x.key === key);
      if (!g) out.push((g = { key, label, items: [] }));
      g.items.push(n);
    }
    return out;
  });

  constructor() {
    afterNextRender(() => {
      const t = setInterval(() => this.clock.set(Date.now()), 60000);
      this.destroyRef.onDestroy(() => clearInterval(t));
    });
    effect(() => this.unreadCountChange.emit(this.unread()));
    effect(() => {
      const ids = this.all().map((i) => i.id);
      untracked(() => {
        const prev = this.seen;
        if (prev) {
          const added = ids.filter((id) => !prev.has(id)).length;
          if (added) this.announcement.set(tngText(this.i18n, 'tng.notificationList.newItemsLabel', this.newItemsLabel(), '{count} new notifications', { count: added }));
        }
        this.seen = new Set(ids);
      });
    });
  }

  protected defaultIcon(s: TngNotificationSeverity | undefined): string {
    return DEFAULT_ICON[s ?? 'info'];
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

  protected setFilter(f: TngNotificationFilter | undefined): void {
    if (!f) return;
    this.justRead.set(new Set());
    this.filter.set(f);
  }

  /** Marks the notification read and emits `itemClicked`. */
  protected activate(n: TngNotificationItem): void {
    if (!n.read) {
      this.items.set(this.all().map((i) => (i.id === n.id ? { ...i, read: true } : i)));
      this.justRead.update((s) => new Set(s).add(n.id));
      this.markedRead.emit([n.id]);
    }
    this.itemClicked.emit({ ...n, read: true });
  }

  /** Marks every notification read. */
  protected markAll(): void {
    const ids = this.all().filter((i) => !i.read).map((i) => i.id);
    if (!ids.length) return;
    this.items.set(this.all().map((i) => (i.read ? i : { ...i, read: true })));
    this.justRead.update((s) => new Set([...s, ...ids]));
    this.markedRead.emit(ids);
    this.markAllRead.emit();
  }

  /** Removes the notification and moves focus to its neighbour. */
  protected dismiss(n: TngNotificationItem): void {
    const flat = this.groups().flatMap((g) => g.items);
    const at = flat.findIndex((i) => i.id === n.id);
    const next = flat[at + 1] ?? flat[at - 1];
    this.items.set(this.all().filter((i) => i.id !== n.id));
    this.dismissed.emit(n);
    afterNextRender(
      () => {
        const root = this.host.nativeElement;
        const target = next
          ? Array.from(root.querySelectorAll<HTMLElement>('[data-nid]')).find((e) => e.getAttribute('data-nid') === String(next.id))?.querySelector<HTMLElement>('.tng-notifs__main')
          : root.querySelector<HTMLElement>('.tng-notifs__link');
        target?.focus();
      },
      { injector: this.injector },
    );
  }
}
