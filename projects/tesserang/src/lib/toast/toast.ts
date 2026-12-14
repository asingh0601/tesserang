import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  Injectable,
  input,
  PLATFORM_ID,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { TngTextPipe } from '../i18n/i18n';

export type TngToastSeverity = 'info' | 'success' | 'warn' | 'error';
export type TngToastPosition =
  | 'top-right'
  | 'top-left'
  | 'top-center'
  | 'bottom-right'
  | 'bottom-left'
  | 'bottom-center';

export interface TngToastMessage {
  severity?: TngToastSeverity;
  summary?: string;
  detail?: string;
  /** Milliseconds before it disappears. Default 4000. `0` or `sticky` keeps it until dismissed. */
  life?: number;
  sticky?: boolean;
  /** Show the close button. Default true. */
  closable?: boolean;
}

export interface TngToastItem extends TngToastMessage {
  id: number;
  severity: TngToastSeverity;
}

interface Timer {
  handle: ReturnType<typeof setTimeout> | null;
  started: number;
  remaining: number;
}

let nextId = 1;

/**
 * Shows toasts. Place one `<tng-toast />` in the app, then call `add()` from anywhere.
 *
 * @example
 * ```ts
 * toast = inject(TngToast);
 * toast.add({ severity: 'success', summary: 'Saved', detail: 'Your changes were stored.' });
 * toast.add({ severity: 'error', summary: 'Upload failed', life: 8000 });
 * ```
 */
@Injectable({ providedIn: 'root' })
export class TngToast {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly list = signal<TngToastItem[]>([]);
  private readonly timers = new Map<number, Timer>();

  readonly messages = this.list.asReadonly();

  /** Adds a toast and returns its id. */
  add(message: TngToastMessage): number {
    const item: TngToastItem = { ...message, severity: message.severity ?? 'info', id: nextId++ };
    this.list.update((l) => [...l, item]);
    const life = item.sticky ? 0 : (item.life ?? 4000);
    if (life > 0 && this.browser) {
      const t: Timer = { handle: null, started: 0, remaining: life };
      this.timers.set(item.id, t);
      this.resume(item.id);
    }
    return item.id;
  }

  addAll(messages: TngToastMessage[]): number[] {
    return messages.map((m) => this.add(m));
  }

  remove(id: number): void {
    const t = this.timers.get(id);
    if (t?.handle) clearTimeout(t.handle);
    this.timers.delete(id);
    this.list.update((l) => l.filter((m) => m.id !== id));
  }

  clear(): void {
    this.timers.forEach((t) => t.handle && clearTimeout(t.handle));
    this.timers.clear();
    this.list.set([]);
  }

  /** Stops the countdown (the host calls this while the pointer is over a toast). */
  pause(id: number): void {
    const t = this.timers.get(id);
    if (!t || !t.handle) return;
    clearTimeout(t.handle);
    t.handle = null;
    t.remaining = Math.max(600, t.remaining - (Date.now() - t.started));
  }

  resume(id: number): void {
    const t = this.timers.get(id);
    if (!t || t.handle) return;
    t.started = Date.now();
    // setTimeout fires at once for delays above 2^31-1 ms, so clamp very long lives.
    t.handle = setTimeout(() => this.remove(id), Math.min(t.remaining, 2147483647));
  }
}

const ICONS: Record<TngToastSeverity, string> = {
  info: 'M12 8h.01M11 12h1v5h1M3 12a9 9 0 1018 0 9 9 0 10-18 0',
  success: 'M8 12.5l3 3 5-6M3 12a9 9 0 1018 0 9 9 0 10-18 0',
  warn: 'M12 9v4M12 17h.01M10.3 4l-8 14a2 2 0 001.7 3h16a2 2 0 001.7-3l-8-14a2 2 0 00-3.4 0z',
  error: 'M9 9l6 6M15 9l-6 6M3 12a9 9 0 1018 0 9 9 0 10-18 0',
};

/**
 * The toast stack. Pointer over a toast pauses its countdown.
 *
 * @example
 * ```html
 * <tng-toast position="bottom-center" />
 * ```
 */
@Component({
  selector: 'tng-toast',
  imports: [TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './toast.scss',
  host: { class: 'tng-toast-host' },
  template: `
    <div class="tng-toast-stack" [class]="'tng-toast-stack tng-toast-stack--' + position()" role="region" [attr.aria-label]="label() | tngText: 'tng.toastHost.label' : 'Notifications'">
      @for (m of items(); track m.id) {
        <div
          class="tng-toast"
          [class]="'tng-toast tng-toast--' + m.severity"
          [attr.role]="m.severity === 'error' || m.severity === 'warn' ? 'alert' : 'status'"
          (mouseenter)="service.pause(m.id)"
          (mouseleave)="service.resume(m.id)"
          (focusin)="service.pause(m.id)"
          (focusout)="service.resume(m.id)"
        >
          <svg class="tng-toast__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path [attr.d]="icon(m.severity)" />
          </svg>
          <div class="tng-toast__text">
            @if (m.summary) {
              <div class="tng-toast__summary">{{ m.summary }}</div>
            }
            @if (m.detail) {
              <div class="tng-toast__detail">{{ m.detail }}</div>
            }
          </div>
          @if (m.closable !== false) {
            <button type="button" class="tng-toast__close" [attr.aria-label]="closeLabel() | tngText: 'tng.toastHost.closeLabel' : 'Dismiss'" (click)="service.remove(m.id)">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          }
        </div>
      }
    </div>
  `,
})
export class TngToastHost {
  protected readonly service = inject(TngToast);

  /** Screen corner or edge where toasts appear. */
  readonly position = input<TngToastPosition>('top-right');
  /** Accessible name of the notifications region. */
  readonly label = input('Notifications');
  /** Accessible name of the dismiss button on each toast. */
  readonly closeLabel = input('Dismiss');
  /** Maximum toasts shown at once (newest kept). Default 6. */
  readonly max = input(6);

  protected readonly items = computed(() => {
    const all = this.service.messages();
    const max = Math.floor(this.max());
    const out = all.slice(-(max >= 1 ? max : 6));
    return this.position().startsWith('bottom') ? out : [...out].reverse();
  });

  protected icon(s: TngToastSeverity): string {
    return ICONS[s];
  }
}
