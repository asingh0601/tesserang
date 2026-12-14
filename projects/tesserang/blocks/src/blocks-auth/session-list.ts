import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { TngButton, TngI18n, tngText } from 'tesserang';
import { TngDialog } from 'tesserang';
import { tngUid } from 'tesserang';
import { tngAbsoluteTime, tngIsoTime, tngMaskIp, tngNowSignal, tngAuthRelativeTime, TngDateInput } from './auth-utils';

/** The kind of device of a session. Anything else shows a generic icon. */
export type TngSessionDevice = 'desktop' | 'laptop' | 'phone' | 'mobile' | 'tablet' | 'tv' | string;

/** A signed-in session of the account. */
export interface TngSession {
  /** Id of the session, passed back on revoke. */
  id: string;
  /** Device type: desktop, laptop, phone (or mobile), tablet, tv. Picks the icon. */
  device: TngSessionDevice;
  /** Browser name, for example "Firefox 131". */
  browser: string;
  /** Operating system, for example "Windows 11". */
  os: string;
  /** IP address of the session. Shown masked unless `maskIp` is turned off. */
  ip?: string;
  /** Place the session was last seen, for example "Austin, United States". */
  location?: string;
  /** When the session was last used. */
  lastActive: TngDateInput;
  /** True for the session of the person looking at the list. It cannot be revoked here. */
  current?: boolean;
}

/** Every text of the session list. `{name}` and `{n}` are replaced. */
export interface TngSessionLabels {
  title: string;
  current: string;
  revoke: string;
  revokeOthers: string;
  lastActive: string;
  empty: string;
  revokeTitle: string;
  revokeText: string;
  revokeConfirm: string;
  revokeOthersTitle: string;
  revokeOthersText: string;
  revokeOthersConfirm: string;
  cancel: string;
  justNow: string;
  on: string;
  unknownLocation: string;
}

const DEFAULT_LABELS: TngSessionLabels = {
  title: 'Active sessions',
  current: 'This device',
  revoke: 'Sign out',
  revokeOthers: 'Sign out all other sessions',
  lastActive: 'Last active',
  empty: 'No active sessions.',
  revokeTitle: 'Sign out this session?',
  revokeText: '{name} will be signed out and must sign in again.',
  revokeConfirm: 'Sign out session',
  revokeOthersTitle: 'Sign out all other sessions?',
  revokeOthersText: '{n} other sessions will be signed out. This device stays signed in.',
  revokeOthersConfirm: 'Sign out {n} sessions',
  cancel: 'Cancel',
  justNow: 'just now',
  on: 'on',
  unknownLocation: 'Unknown location',
};

/** The sessions a "sign out all others" would end: every session that is not the current one. */
export function tngRevocableSessions(sessions: readonly TngSession[]): TngSession[] {
  return (sessions ?? []).filter((s) => !!s && !s.current);
}

/**
 * The active sessions of an account, the current one marked, each other one with a sign out button and a button to
 * sign out all the others, both behind a confirmation. The component only emits; the app revokes the sessions.
 *
 * @example
 * ```html
 * <tng-session-list
 *   [sessions]="sessions()"
 *   (revoke)="revokeOne($event)"
 *   (revokeOthers)="revokeMany($event)" />
 * ```
 */
@Component({
  selector: 'tng-session-list',
  imports: [TngButton, TngDialog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './session-list.scss',
  host: { class: 'tng-sessions' },
  template: `
    <div class="tng-sessions__head">
      <h2 class="tng-sessions__title" [id]="uid + '-title'">{{ t().title }}</h2>
      @if (others().length > 0) {
        <button tng-button type="button" variant="outline" [loading]="loading()" (click)="confirmingAll.set(true)">{{ t().revokeOthers }}</button>
      }
    </div>

    @if (rows().length === 0) {
      <p class="tng-sessions__empty">{{ t().empty }}</p>
    } @else {
      <ul class="tng-sessions__list" [attr.aria-labelledby]="uid + '-title'">
        @for (r of rows(); track $index) {
          <li class="tng-sessions__item" [class.tng-sessions__item--current]="r.session.current">
            <span class="tng-sessions__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                @switch (r.kind) {
                  @case ('phone') {
                    <path d="M8 3h8a1 1 0 011 1v16a1 1 0 01-1 1H8a1 1 0 01-1-1V4a1 1 0 011-1zM11 18h2" />
                  }
                  @case ('tablet') {
                    <path d="M6 3h12a1 1 0 011 1v16a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1zM11 18h2" />
                  }
                  @case ('laptop') {
                    <path d="M5 5h14v10H5zM2 19h20" />
                  }
                  @case ('tv') {
                    <path d="M3 6h18v12H3zM9 21h6M8 3l4 3 4-3" />
                  }
                  @case ('desktop') {
                    <path d="M4 4h16v11H4zM9 20h6M12 15v5" />
                  }
                  @default {
                    <path d="M3 12a9 9 0 1018 0 9 9 0 10-18 0M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
                  }
                }
              </svg>
            </span>
            <div class="tng-sessions__main">
              <div class="tng-sessions__line">
                <span class="tng-sessions__name">{{ r.session.browser }} {{ t().on }} {{ r.session.os }}</span>
                @if (r.session.current) {
                  <span class="tng-sessions__chip">{{ t().current }}</span>
                }
              </div>
              <div class="tng-sessions__meta">
                @if (r.session.ip) {
                  <span class="tng-sessions__ip">{{ r.ip }}</span>
                }
                <span>{{ r.session.location || t().unknownLocation }}</span>
                <span>
                  {{ t().lastActive }}:
                  <time [attr.datetime]="r.iso" [title]="r.abs">{{ r.rel }}</time>
                </span>
              </div>
            </div>
            @if (!r.session.current) {
              <button tng-button type="button" variant="outline" size="sm" class="tng-sessions__revoke" [attr.aria-label]="t().revoke + ': ' + r.label" (click)="askRevoke(r.session)">{{ t().revoke }}</button>
            }
          </li>
        }
      </ul>
    }

    <tng-dialog [visible]="!!target()" (visibleChange)="!$event && target.set(null)" [header]="t().revokeTitle" width="26rem">
      <p class="tng-sessions__confirm">{{ fill(t().revokeText, targetLabel(), 0) }}</p>
      <div tngFooter class="tng-sessions__footer">
        <button tng-button type="button" variant="text" autofocus (click)="target.set(null)">{{ t().cancel }}</button>
        <button tng-button type="button" variant="danger" (click)="confirmOne()">{{ t().revokeConfirm }}</button>
      </div>
    </tng-dialog>

    <tng-dialog [visible]="confirmingAll()" (visibleChange)="confirmingAll.set($event)" [header]="t().revokeOthersTitle" width="26rem">
      <p class="tng-sessions__confirm">{{ fill(t().revokeOthersText, '', others().length) }}</p>
      <div tngFooter class="tng-sessions__footer">
        <button tng-button type="button" variant="text" autofocus (click)="confirmingAll.set(false)">{{ t().cancel }}</button>
        <button tng-button type="button" variant="danger" (click)="confirmAll()">{{ fill(t().revokeOthersConfirm, '', others().length) }}</button>
      </div>
    </tng-dialog>
  `,
})
export class TngSessionList {
  protected readonly uid = tngUid('tng-sessions');
  private readonly i18n = inject(TngI18n);
  private readonly clock = tngNowSignal();

  /** The sessions of the account. Mark the current one with `current: true`. */
  readonly sessions = input<TngSession[]>([]);
  /** Hides most of each IP address (`203.0.•.•`). Turn off to show them whole. */
  readonly maskIp = input(true, { transform: booleanAttribute });
  /** Moment used for relative times; defaults to the current time (refreshed every minute). */
  readonly now = input<TngDateInput | null>(null);
  /** Locale of relative times and dates, such as `en` or `es`. */
  readonly locale = input('en');
  /** Shows a spinner on the sign out all others button while the app works. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Texts of the list; pass only those you want to change. */
  readonly labels = input<Partial<TngSessionLabels>>({});

  /** Emits the session when the user confirms signing it out. Never emitted for the current session. */
  readonly revoke = output<TngSession>();
  /** Emits the ids of all non-current sessions when the user confirms signing out the others. */
  readonly revokeOthers = output<string[]>();

  protected readonly t = computed<TngSessionLabels>(() => {
    const own = this.labels() ?? {};
    const out = { ...DEFAULT_LABELS };
    for (const k of Object.keys(DEFAULT_LABELS) as (keyof TngSessionLabels)[]) {
      out[k] = tngText(this.i18n, 'tng.sessionList.labels.' + k, own[k], DEFAULT_LABELS[k]);
    }
    return out;
  });
  protected readonly target = signal<TngSession | null>(null);
  protected readonly confirmingAll = signal(false);
  protected readonly others = computed(() => tngRevocableSessions(this.sessions()));
  protected readonly targetLabel = computed(() => {
    const s = this.target();
    return s ? `${s.browser} ${this.t().on} ${s.os}` : '';
  });

  private readonly at = computed<number>(() => {
    const n = this.now();
    if (n === null) return this.clock();
    const ms = n instanceof Date ? n.getTime() : typeof n === 'number' ? n : Date.parse(n);
    return Number.isFinite(ms) ? ms : this.clock();
  });

  protected readonly rows = computed(() => {
    const loc = this.locale();
    const at = this.at();
    const t = this.t();
    return (this.sessions() ?? []).filter((s) => !!s && typeof s === 'object').map((session) => {
      const d = (session.device ?? '').toLowerCase();
      const kind = d === 'mobile' || d === 'phone' ? 'phone' : ['tablet', 'laptop', 'desktop', 'tv'].includes(d) ? d : 'other';
      return {
        session,
        kind,
        label: `${session.browser} ${t.on} ${session.os}`,
        ip: this.maskIp() ? tngMaskIp(session.ip) : String(session.ip ?? ''),
        rel: tngAuthRelativeTime(session.lastActive, at, loc, t.justNow),
        abs: tngAbsoluteTime(session.lastActive, loc),
        iso: tngIsoTime(session.lastActive),
      };
    });
  });

  protected fill(text: string, name: string, n: number): string {
    return text.replace('{name}', () => name).replace('{n}', String(n));
  }

  protected askRevoke(s: TngSession): void {
    if (s.current) return; // the session in use is never revoked from here
    this.target.set(s);
  }

  protected confirmOne(): void {
    const s = this.target();
    this.target.set(null);
    if (s && !s.current) this.revoke.emit(s);
  }

  protected confirmAll(): void {
    this.confirmingAll.set(false);
    const ids = this.others().map((s) => s.id);
    if (ids.length) this.revokeOthers.emit(ids);
  }
}
