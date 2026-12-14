import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import { TngDialog } from '../dialog/dialog';
import { TngI18n, tngText } from '../i18n/i18n';
import { tngSafeUrl } from '../menu/safe-url';
import { TngPopover } from '../popover/popover';
import { TngIcon } from '../shell/icon';
import { TngTag } from '../tag/tag';

/** What kind of change an entry describes. */
export type TngWhatsNewTag = 'new' | 'improved' | 'fixed';

/** One changelog item. */
export interface TngWhatsNewEntry {
  /** Unique and stable; used to remember what was seen. */
  id: string;
  /** Release version, for example `2.4.0`. */
  version?: string;
  /** Release date: a Date or an ISO string such as `2026-12-01`. */
  date: string | Date;
  /** Headline. */
  title: string;
  /** One or two sentences. Shown as plain text. */
  description: string;
  /** Kind of change. */
  tag: TngWhatsNewTag;
  /** Picture address (http, https or relative). */
  image?: string;
  /** Alternative text of the picture; empty marks it decorative. */
  imageAlt?: string;
  /** Address of a page with more detail (http, https, mailto, tel or relative). */
  link?: string;
}

const SEVERITY: Record<TngWhatsNewTag, 'primary' | 'success' | 'warn'> = { new: 'primary', improved: 'success', fixed: 'warn' };

/**
 * A changelog popup. Lists release notes, remembers which ones the visitor has seen (in localStorage) and shows a
 * badge with the unseen count on its trigger button. Newest entries first.
 *
 * With `showTrigger` the list opens in a popover under the button; without it the list opens in a dialog that you
 * open with `[(open)]`. Closing the list marks what was shown as seen unless `markSeenOnClose` is off.
 *
 * @example
 * ```html
 * <tng-whats-new [entries]="entries" storageKey="my-app-whats-new" (seen)="onSeen($event)" />
 * ```
 */
@Component({
  selector: 'tng-whats-new',
  imports: [NgTemplateOutlet, TngDialog, TngPopover, TngIcon, TngTag],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './whats-new.scss',
  host: { class: 'tng-whatsnew-host' },
  template: `
    @if (showTrigger()) {
      <button
        #trigger
        type="button"
        class="tng-whatsnew__trigger"
        aria-haspopup="dialog"
        [attr.aria-expanded]="open()"
        [attr.aria-label]="triggerAria()"
        (click)="toggle()"
      >
        <tng-icon name="bell" />
        <span class="tng-whatsnew__trigger-label">{{ triggerText() }}</span>
        @if (unseenCount() > 0) {
          <span class="tng-whatsnew__badge" aria-hidden="true">{{ unseenCount() > 9 ? '9+' : unseenCount() }}</span>
        }
      </button>
      <tng-popover #pop placement="bottom-end" width="min(26rem, calc(100vw - 2rem))" [ariaLabel]="titleText()" (shown)="open.set(true)" (hidden)="onClosed()">
        <ng-container *ngTemplateOutlet="panel; context: { showTitle: true }" />
      </tng-popover>
    } @else {
      <tng-dialog [(visible)]="open" [header]="titleText()" [closeLabel]="closeText()" width="34rem" (closed)="onClosed()">
        <ng-container *ngTemplateOutlet="panel; context: { showTitle: false }" />
      </tng-dialog>
    }

    <ng-template #panel let-showTitle="showTitle">
      <div class="tng-whatsnew">
        <div class="tng-whatsnew__head">
          @if (showTitle) {
            <div class="tng-whatsnew__title">{{ titleText() }}</div>
          }
          <button type="button" class="tng-whatsnew__mark" [disabled]="unseenCount() === 0" (click)="markAllRead()">{{ markAllText() }}</button>
        </div>
        @if (visible().length === 0) {
          <p class="tng-whatsnew__empty">{{ emptyText() }}</p>
        } @else {
          <ul class="tng-whatsnew__list" tabindex="0" [attr.aria-label]="titleText()">
            @for (e of visible(); track e.id) {
              <li class="tng-whatsnew__item" [class.is-unseen]="!isSeen(e.id)">
                <div class="tng-whatsnew__meta">
                  <tng-tag [severity]="severity(e.tag)">{{ tagLabel(e.tag) }}</tng-tag>
                  @if (e.version) {
                    <span class="tng-whatsnew__version">v{{ e.version }}</span>
                  }
                  <time class="tng-whatsnew__date" [attr.datetime]="iso(e.date)">{{ formatDate(e.date) }}</time>
                  @if (!isSeen(e.id)) {
                    <span class="tng-whatsnew__dot" aria-hidden="true"></span>
                    <span class="tng-whatsnew__sr">{{ unreadText() }}</span>
                  }
                </div>
                <h3 class="tng-whatsnew__item-title">{{ e.title }}</h3>
                <p class="tng-whatsnew__item-desc">{{ e.description }}</p>
                @if (safe(e.image); as src) {
                  <img class="tng-whatsnew__img" loading="lazy" [src]="src" [alt]="e.imageAlt || ''" />
                }
                @if (safe(e.link); as href) {
                  <a class="tng-whatsnew__link" [href]="href">{{ linkText() }}<span class="tng-whatsnew__sr">: {{ e.title }}</span></a>
                }
              </li>
            }
          </ul>
        }
      </div>
    </ng-template>
  `,
})
export class TngWhatsNew {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly i18n = inject(TngI18n);
  private readonly pop = viewChild<TngPopover>('pop');
  private readonly trigger = viewChild<ElementRef<HTMLElement>>('trigger');

  /** The changelog, newest first. */
  readonly entries = input<TngWhatsNewEntry[]>([]);
  /** localStorage key the seen entries are remembered under. */
  readonly storageKey = input('tng-whats-new');
  /** List only entries the visitor has not seen. */
  readonly onlyUnseen = input(false, { transform: booleanAttribute });
  /** Show the button (with the unseen badge) that opens the list in a popover. Without it the list opens in a dialog. */
  readonly showTrigger = input(true, { transform: booleanAttribute });
  /** Mark the listed entries as seen when the list closes. */
  readonly markSeenOnClose = input(true, { transform: booleanAttribute });
  /** Open once by itself on load when there is something unseen. */
  readonly autoOpen = input(false, { transform: booleanAttribute });
  /** Language for dates, for example `en-GB`. The browser language when empty. */
  readonly locale = input('');
  /** Whether the list is open. Two-way bindable. */
  readonly open = model(false);

  /** Heading of the list. */
  readonly title = input("What's new");
  /** Visible text of the trigger button. */
  readonly triggerLabel = input("What's new");
  /** Accessible suffix of the trigger when entries are unseen; `{count}` is replaced. */
  readonly unseenText = input('{count} unread');
  /** Text of the action that marks everything seen. */
  readonly markAllLabel = input('Mark all as read');
  /** Text shown when there is nothing to list. */
  readonly emptyLabel = input("You're all caught up.");
  /** Text of each entry's link. */
  readonly linkLabel = input('Learn more');
  /** Screen reader text beside the dot of an unseen entry. */
  readonly unreadLabel = input('Unread');
  /** Accessible label of the dialog close button (dialog mode). */
  readonly closeLabel = input('Close');
  /** Names of the tags. */
  readonly tagLabels = input<Record<TngWhatsNewTag, string>>({ new: 'New', improved: 'Improved', fixed: 'Fixed' });

  /** Emits the ids that were newly marked as seen. */
  readonly seen = output<string[]>();

  private readonly seenIds = signal<ReadonlySet<string>>(new Set());
  private readonly loaded = signal(false);
  private autoOpened = false;

  protected readonly titleText = computed(() => tngText(this.i18n, 'tng.whatsNew.title', this.title(), "What's new"));
  protected readonly triggerText = computed(() => tngText(this.i18n, 'tng.whatsNew.triggerLabel', this.triggerLabel(), "What's new"));
  protected readonly markAllText = computed(() => tngText(this.i18n, 'tng.whatsNew.markAllLabel', this.markAllLabel(), 'Mark all as read'));
  protected readonly emptyText = computed(() => tngText(this.i18n, 'tng.whatsNew.emptyLabel', this.emptyLabel(), "You're all caught up."));
  protected readonly linkText = computed(() => tngText(this.i18n, 'tng.whatsNew.linkLabel', this.linkLabel(), 'Learn more'));
  protected readonly unreadText = computed(() => tngText(this.i18n, 'tng.whatsNew.unreadLabel', this.unreadLabel(), 'Unread'));
  protected readonly closeText = computed(() => tngText(this.i18n, 'tng.whatsNew.closeLabel', this.closeLabel(), 'Close'));

  /** Number of entries not seen yet. Zero until the saved state has been read in the browser. */
  readonly unseenCount = computed(() => (this.loaded() ? (this.entries() ?? []).filter((e) => !this.seenIds().has(e.id)).length : 0));
  protected readonly visible = computed(() => {
    const all = this.entries() ?? [];
    return this.onlyUnseen() ? all.filter((e) => !this.seenIds().has(e.id)) : all;
  });
  protected readonly triggerAria = computed(() => {
    const n = this.unseenCount();
    return n > 0 ? `${this.triggerText()}, ${tngText(this.i18n, 'tng.whatsNew.unseenText', this.unseenText(), '{count} unread', { count: n })}` : this.triggerText();
  });

  constructor() {
    effect(() => {
      const key = this.storageKey();
      if (!this.browser) return;
      untracked(() => {
        this.seenIds.set(new Set(this.readSeen(key)));
        this.loaded.set(true);
      });
    });
    effect(() => {
      if (this.autoOpen() && this.loaded() && this.unseenCount() > 0 && !this.autoOpened) {
        this.autoOpened = true;
        untracked(() => this.open.set(true));
      }
    });
    // Keep the popover in step with `open`.
    effect(() => {
      const o = this.open();
      const pop = this.pop();
      const anchor = this.trigger()?.nativeElement;
      if (!pop || !anchor) return;
      untracked(() => {
        if (o && !pop.isOpen()) pop.show(anchor);
        else if (!o && pop.isOpen()) pop.hide();
      });
    });
  }

  /** Marks every entry as seen and emits `seen` with the newly marked ids. */
  markAllRead(): void {
    this.mark(this.entries() ?? []);
  }

  /** Forgets what was seen, so every entry counts as unseen again. */
  resetSeen(): void {
    this.seenIds.set(new Set());
    try {
      this.doc.defaultView?.localStorage.removeItem(this.storageKey());
    } catch {
      // ignore
    }
  }

  protected toggle(): void {
    this.open.set(!this.open());
  }

  protected onClosed(): void {
    this.open.set(false);
    if (this.markSeenOnClose()) this.mark(this.visible());
  }

  private mark(list: TngWhatsNewEntry[]): void {
    const fresh = list.map((e) => e.id).filter((id) => !this.seenIds().has(id));
    if (fresh.length === 0) return;
    const next = new Set(this.seenIds());
    fresh.forEach((id) => next.add(id));
    this.seenIds.set(next);
    this.writeSeen(this.storageKey(), [...next]);
    this.seen.emit(fresh);
  }

  protected isSeen(id: string): boolean {
    return this.loaded() && this.seenIds().has(id);
  }
  protected severity(t: TngWhatsNewTag): 'primary' | 'success' | 'warn' {
    return SEVERITY[t] ?? 'primary';
  }
  protected tagLabel(t: TngWhatsNewTag): string {
    const own = this.tagLabels()?.[t];
    const defaults: Record<TngWhatsNewTag, string> = { new: 'New', improved: 'Improved', fixed: 'Fixed' };
    return own === undefined ? t : tngText(this.i18n, `tng.whatsNew.tagLabels.${t}`, own, defaults[t]);
  }
  protected safe(u: string | undefined): string | null {
    return tngSafeUrl(u);
  }

  private toDate(d: string | Date): Date | null {
    const v = d instanceof Date ? d : new Date(d);
    return Number.isNaN(v.getTime()) ? null : v;
  }
  private dateOnly(d: string | Date): boolean {
    return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
  }
  protected iso(d: string | Date): string | null {
    const v = this.toDate(d);
    return v ? (this.dateOnly(d) ? (d as string) : v.toISOString()) : null;
  }
  protected formatDate(d: string | Date): string {
    const v = this.toDate(d);
    if (!v) return String(d);
    try {
      // A date-only string is a calendar day, not an instant: format it in UTC so it never shifts a day.
      return new Intl.DateTimeFormat(this.locale() || undefined, { dateStyle: 'medium', timeZone: this.dateOnly(d) ? 'UTC' : undefined }).format(v);
    } catch {
      return v.toDateString();
    }
  }

  private readSeen(key: string): string[] {
    try {
      const raw = this.doc.defaultView?.localStorage.getItem(key);
      if (!raw) return [];
      const v = JSON.parse(raw) as { seen?: unknown };
      return Array.isArray(v.seen) ? v.seen.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  }
  private writeSeen(key: string, ids: string[]): void {
    try {
      this.doc.defaultView?.localStorage.setItem(key, JSON.stringify({ seen: ids }));
    } catch {
      // Storage blocked: the entries stay seen for this visit only.
    }
  }
}
