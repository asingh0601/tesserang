import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  DestroyRef,
  Directive,
  effect,
  inject,
  Injectable,
  InjectionToken,
  input,
  PLATFORM_ID,
  signal,
  untracked,
} from '@angular/core';

/** How urgently a message is spoken: `polite` waits for the screen reader to finish, `assertive` interrupts it. */
export type TngAnnouncePoliteness = 'polite' | 'assertive';

/** Options of one {@link TngLiveAnnouncer.announce} call. */
export interface TngAnnounceOptions {
  /** `polite` (default) or `assertive`. */
  politeness?: TngAnnouncePoliteness;
  /** Milliseconds after the last message before the region is emptied again. Overrides the service default for this message. */
  clearAfter?: number;
  /** Drop the messages of the same politeness that are still waiting, so this one is next. Use it for rapid updates such as keyboard moves. */
  replace?: boolean;
}

/** One message the announcer has been given, as listed by {@link TngLiveAnnouncer.history}. */
export interface TngAnnouncement {
  /** Running number, unique per announcer. */
  id: number;
  /** The text that was announced. */
  message: string;
  /** The politeness it was announced with. */
  politeness: TngAnnouncePoliteness;
  /** `Date.now()` when it was queued. */
  time: number;
}

/** Settings of the shared live region; provide with {@link TNG_LIVE_ANNOUNCER_CONFIG}. */
export interface TngLiveAnnouncerConfig {
  /** Milliseconds one message stays alone in the region before the next queued one replaces it. Default 150. */
  gap?: number;
  /** Milliseconds after the last message before the region is emptied. Default 4000. */
  clearAfter?: number;
  /** How many messages `history` keeps (0 turns it off). Default 30. */
  historySize?: number;
  /** Most messages waiting in one queue; the oldest are dropped beyond it. Default 25. */
  maxQueue?: number;
}

/** Optional settings for {@link TngLiveAnnouncer}. */
export const TNG_LIVE_ANNOUNCER_CONFIG = new InjectionToken<TngLiveAnnouncerConfig>('TNG_LIVE_ANNOUNCER_CONFIG');

const NBSP = String.fromCharCode(0xa0);

/**
 * The text to put in a live region so a screen reader speaks it even when it equals what is already there:
 * an unchanged text gets a trailing non-breaking space, and the space is toggled again on the next repeat.
 */
export function tngAnnounceText(next: string, current: string): string {
  const base = next.replace(/\s+$/, '');
  if (current === base) return base + NBSP;
  return base;
}

interface Lane {
  el: HTMLElement | null;
  queue: { text: string; clearAfter?: number }[];
  busy: boolean;
  timer: ReturnType<typeof setTimeout> | undefined;
  clearTimer: ReturnType<typeof setTimeout> | undefined;
}

const newLane = (): Lane => ({ el: null, queue: [], busy: false, timer: undefined, clearTimer: undefined });

/**
 * Speaks messages to screen readers through one shared, visually hidden live region that is created on first use.
 * Messages queue (each stays alone in the region for a moment so none is lost), the same text twice in a row is still
 * announced, the region is emptied again after a delay, and nothing touches the document on the server.
 *
 * @example
 * ```ts
 * private readonly announcer = inject(TngLiveAnnouncer);
 * this.announcer.polite('3 items moved to the trash');
 * this.announcer.assertive('Connection lost');
 * ```
 */
@Injectable({ providedIn: 'root' })
export class TngLiveAnnouncer {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly config = inject(TNG_LIVE_ANNOUNCER_CONFIG, { optional: true }) ?? {};
  private readonly lanes: Record<TngAnnouncePoliteness, Lane> = { polite: newLane(), assertive: newLane() };
  private root: HTMLElement | null = null;
  private nextId = 1;
  private readonly log = signal<TngAnnouncement[]>([]);

  /** The most recent messages, newest last. Show it to sighted users, or use it in tests. */
  readonly history = this.log.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.destroy());
  }

  /** Announces a message politely: it is spoken after what the screen reader is saying now. */
  polite(message: string, options: Omit<TngAnnounceOptions, 'politeness'> = {}): void {
    this.announce(message, { ...options, politeness: 'polite' });
  }

  /** Announces a message assertively: it interrupts the screen reader. Use it for errors only. */
  assertive(message: string, options: Omit<TngAnnounceOptions, 'politeness'> = {}): void {
    this.announce(message, { ...options, politeness: 'assertive' });
  }

  /** Queues a message for the live region. Empty or blank messages are ignored. */
  announce(message: string, options: TngAnnounceOptions = {}): void {
    const text = (message ?? '').trim();
    if (!text) return;
    const politeness = options.politeness ?? 'polite';
    const size = this.config.historySize ?? 30;
    if (size > 0) {
      this.log.update((l) => [...l, { id: this.nextId++, message: text, politeness, time: Date.now() }].slice(-size));
    }
    if (!this.browser) return;
    const l = this.lanes[politeness];
    if (options.replace) l.queue = [];
    l.queue.push({ text, clearAfter: options.clearAfter });
    const max = this.config.maxQueue ?? 25;
    if (l.queue.length > max) l.queue.splice(0, l.queue.length - max);
    this.ensure(politeness);
    this.pump(politeness);
  }

  /** Creates the live region now, so the first real message is not the one that adds it to the page. */
  prepare(): void {
    if (!this.browser) return;
    this.ensure('polite');
    this.ensure('assertive');
  }

  /** Empties the live regions and drops every message still waiting. */
  clear(): void {
    for (const l of Object.values(this.lanes)) {
      clearTimeout(l.timer);
      clearTimeout(l.clearTimer);
      l.queue = [];
      l.busy = false;
      if (l.el) l.el.textContent = '';
    }
  }

  /** Forgets the messages listed in `history`. */
  clearHistory(): void {
    this.log.set([]);
  }

  private ensure(politeness: TngAnnouncePoliteness): void {
    if (!this.root || !this.root.isConnected) {
      const root = this.doc.createElement('div');
      root.className = 'tng-live-announcer';
      root.setAttribute('data-tng-live-announcer', '');
      // visually hidden, still in the accessibility tree; inline so no stylesheet is needed
      root.style.cssText =
        'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0;';
      this.doc.body.appendChild(root);
      this.root = root;
      for (const l of Object.values(this.lanes)) l.el = null;
    }
    const l = this.lanes[politeness];
    if (l.el && l.el.isConnected) return;
    const el = this.doc.createElement('div');
    el.setAttribute('data-tng-live', politeness);
    el.setAttribute('aria-live', politeness);
    el.setAttribute('aria-atomic', 'true');
    el.setAttribute('role', politeness === 'polite' ? 'status' : 'alert');
    this.root.appendChild(el);
    l.el = el;
    // a live region that is added and filled in the same moment is often not noticed: give it a beat first
    l.busy = true;
    clearTimeout(l.timer);
    l.timer = setTimeout(() => {
      l.busy = false;
      this.pump(politeness);
    }, 60);
  }

  private pump(politeness: TngAnnouncePoliteness): void {
    const l = this.lanes[politeness];
    if (l.busy || !l.el) return;
    const next = l.queue.shift();
    if (!next) return;
    l.busy = true;
    clearTimeout(l.clearTimer);
    l.el.textContent = tngAnnounceText(next.text, l.el.textContent ?? '');
    const gap = this.config.gap ?? 150;
    l.timer = setTimeout(() => {
      l.busy = false;
      if (l.queue.length) {
        this.pump(politeness);
        return;
      }
      const wait = next.clearAfter ?? this.config.clearAfter ?? 4000;
      l.clearTimer = setTimeout(() => {
        if (l.el && !l.busy) l.el.textContent = '';
      }, wait);
    }, gap);
  }

  private destroy(): void {
    for (const l of Object.values(this.lanes)) {
      clearTimeout(l.timer);
      clearTimeout(l.clearTimer);
      l.queue = [];
    }
    this.root?.remove();
    this.root = null;
  }
}

/**
 * Announces the bound text through {@link TngLiveAnnouncer} whenever it changes to something non-empty.
 * It does not announce the first value unless `tngAnnounceInitial` is set.
 *
 * @example
 * ```html
 * <span [tngAnnounce]="saved() ? 'Draft saved' : ''"></span>
 * <p [tngAnnounce]="error()" tngAnnouncePoliteness="assertive">{{ error() }}</p>
 * ```
 */
@Directive({ selector: '[tngAnnounce]', exportAs: 'tngAnnounce' })
export class TngAnnounce {
  private readonly announcer = inject(TngLiveAnnouncer);

  /** The text to announce. Each change to a non-empty value is announced. */
  readonly message = input<string | null | undefined>('', { alias: 'tngAnnounce' });
  /** `polite` (default) or `assertive`. */
  readonly politeness = input<TngAnnouncePoliteness>('polite', { alias: 'tngAnnouncePoliteness' });
  /** Also announce the value the directive starts with. */
  readonly announceInitial = input(false, { alias: 'tngAnnounceInitial', transform: booleanAttribute });

  private first = true;

  constructor() {
    effect(() => {
      const text = this.message();
      const politeness = this.politeness();
      untracked(() => {
        const initial = this.first;
        this.first = false;
        if (!text || (initial && !this.announceInitial())) return;
        this.announcer.announce(text, { politeness });
      });
    });
  }
}
