import { ChangeDetectionStrategy, Component, computed, inject, input, output, ViewEncapsulation } from '@angular/core';
import { TngI18n, TngTextPipe, tngText } from '../i18n/i18n';
import { TngIcon } from './icon';
import { TngPopup } from './popup';

export interface TngNotification {
  id: string | number;
  title: string;
  text?: string;
  /** Already formatted, for example "5 min ago". */
  time?: string;
  read?: boolean;
  link?: string;
  data?: unknown;
}

/**
 * A bell with an unread badge and a dropdown list. It holds no data of its own: pass `items`
 * and react to `itemClicked` and `markAllRead`.
 *
 * @example
 * ```html
 * <tng-notification-bell
 *   [items]="notes()"
 *   (itemClicked)="read($event)"
 *   (markAllRead)="readAll()"
 * />
 * ```
 */
@Component({
  selector: 'tng-notification-bell',
  imports: [TngIcon, TngPopup, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-bell' },
  template: `
    <tng-popup #p (openChange)="$event && opened.emit()">
      <button trigger type="button" class="tng-iconbtn" aria-haspopup="true" [attr.aria-expanded]="p.open()" [attr.aria-label]="labelText() + (unread() ? ' (' + unread() + ')' : '')">
        <tng-icon name="bell" />
        @if (unread() > 0) {
          <span class="tng-bell__badge">{{ unread() > 99 ? '99+' : unread() }}</span>
        }
      </button>
      <div class="tng-bell__panel">
        <div class="tng-bell__head">
          <strong>{{ labelText() }}</strong>
          @if (unread() > 0) {
            <button type="button" class="tng-bell__link" (click)="markAllRead.emit()">{{ markAllLabel() | tngText: 'tng.notificationBell.markAllLabel' : 'Mark all as read' }}</button>
          }
        </div>
        @if (items().length) {
          <ul class="tng-bell__list">
            @for (n of items(); track n.id) {
              <li>
                <button type="button" class="tng-bell__item" [class.is-unread]="!n.read" (click)="itemClicked.emit(n); p.close()">
                  <span class="tng-bell__dot" aria-hidden="true"></span>
                  <span class="tng-bell__body">
                    <span class="tng-bell__title">{{ n.title }}</span>
                    @if (n.text) {
                      <span class="tng-bell__text">{{ n.text }}</span>
                    }
                    @if (n.time) {
                      <span class="tng-bell__time">{{ n.time }}</span>
                    }
                  </span>
                </button>
              </li>
            }
          </ul>
        } @else {
          <p class="tng-bell__empty">{{ emptyLabel() | tngText: 'tng.notificationBell.emptyLabel' : 'You have no notifications' }}</p>
        }
      </div>
    </tng-popup>
  `,
  styles: `
    .tng-bell__badge {
      position: absolute;
      top: 0.1rem;
      right: 0.1rem;
      min-width: 1.05rem;
      height: 1.05rem;
      padding: 0 0.25rem;
      border-radius: 999px;
      background: var(--tng-danger);
      color: #fff;
      font-size: 0.65rem;
      font-weight: 700;
      line-height: 1.05rem;
      text-align: center;
    }
    .tng-bell__panel {
      width: 22rem;
      max-width: calc(100vw - 1rem);
    }
    .tng-bell__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 0.7rem 0.9rem;
      border-bottom: 1px solid var(--tng-border);
      font-size: 0.9rem;
    }
    .tng-bell__link {
      padding: 0;
      border: 0;
      background: none;
      color: var(--tng-primary);
      font: inherit;
      font-size: 0.8rem;
      cursor: pointer;
    }
    .tng-bell__list {
      margin: 0;
      padding: 0.25rem;
      list-style: none;
    }
    .tng-bell__item {
      display: flex;
      gap: 0.6rem;
      width: 100%;
      padding: 0.6rem 0.65rem;
      border: 0;
      border-radius: var(--tng-radius-sm);
      background: none;
      color: var(--tng-text);
      font: inherit;
      font-family: var(--tng-font);
      text-align: left;
      cursor: pointer;
    }
    .tng-bell__item:hover {
      background: var(--tng-surface-raised);
    }
    .tng-bell__item:focus-visible {
      outline: none;
      box-shadow: inset 0 0 0 2px var(--tng-focus-ring);
    }
    .tng-bell__dot {
      flex: none;
      width: 0.5rem;
      height: 0.5rem;
      margin-top: 0.4rem;
      border-radius: 50%;
      background: transparent;
    }
    .tng-bell__item.is-unread .tng-bell__dot {
      background: var(--tng-primary);
    }
    .tng-bell__body {
      display: flex;
      flex-direction: column;
      gap: 0.1rem;
      min-width: 0;
    }
    .tng-bell__item.is-unread .tng-bell__title {
      font-weight: 600;
    }
    .tng-bell__title {
      font-size: 0.875rem;
    }
    .tng-bell__text,
    .tng-bell__time {
      color: var(--tng-text-muted);
      font-size: 0.78rem;
    }
    .tng-bell__empty {
      margin: 0;
      padding: 1.5rem 1rem;
      color: var(--tng-text-muted);
      font-size: 0.85rem;
      text-align: center;
    }
  `,
})
export class TngNotificationBell {
  /** Notifications to list in the popup. */
  readonly items = input<TngNotification[]>([]);
  /** Overrides the unread count, for example when only the newest items are loaded. */
  readonly count = input<number>();
  /** Accessible name of the bell button. */
  readonly label = input('Notifications');
  /** Label of the button that marks all notifications as read. */
  readonly markAllLabel = input('Mark all as read');
  /** Text shown when there are no notifications. */
  readonly emptyLabel = input('You have no notifications');

  /** Emits the notification when the user clicks it. */
  readonly itemClicked = output<TngNotification>();
  /** Emits when the user clicks the mark all as read button. */
  readonly markAllRead = output<void>();
  /** Emits when the notification popup opens. */
  readonly opened = output<void>();

  private readonly i18n = inject(TngI18n);
  protected readonly labelText = computed(() => tngText(this.i18n, 'tng.notificationBell.label', this.label(), 'Notifications'));
  protected readonly unread =computed(() => this.count() ?? this.items().filter((n) => !n.read).length);
}
