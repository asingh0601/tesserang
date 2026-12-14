import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  TemplateRef,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, TngIcon, tngText } from 'tesserang';
import { TngAiMessage } from './ai-message';
import { TngChatMessage, TngChatRow, tngChatBuildRows, tngChatInitials, tngChatToDate, tngChatTruncate } from './chat-logic';
import { TngTypingIndicator } from './typing-indicator';

/** Context of the `#message`, `#actions` templates of a {@link TngChatThread}. */
export interface TngChatMessageContext {
  /** The message. */
  $implicit: TngChatMessage;
  /** True for the first message of a group. */
  first: boolean;
  /** True for the last message of a group. */
  last: boolean;
  /** Position of the message in the whole `messages` list. */
  index: number;
}

/**
 * A scrolling list of chat messages with user, assistant and system roles, avatars, grouped consecutive messages, day
 * dividers and an error and retry state. It stays at the bottom while an answer streams, shows a "jump to latest" button
 * after the reader scrolled up, and renders only the newest messages (older ones load while scrolling up) so a thread of
 * 5,000 messages stays fast. Screen readers hear one short announcement when a reply is complete, not every chunk.
 *
 * @example
 * ```html
 * <tng-chat-thread [messages]="messages()" [busy]="busy()" (retry)="resend($event)" style="height: 28rem" />
 * ```
 */
@Component({
  selector: 'tng-chat-thread',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, TngAiMessage, TngIcon, TngTypingIndicator],
  styleUrl: './chat-thread.scss',
  host: { class: 'tng-thread' },
  template: `
    <div #scroller class="tng-thread__scroller" role="log" aria-live="off" tabindex="0" [attr.aria-label]="tx().ariaLabel" (scroll)="onScroll()">
      <div #content class="tng-thread__content">
        @if (headerTpl(); as tpl) {
          <ng-container [ngTemplateOutlet]="tpl" />
        }
        @if (hidden() > 0) {
          <button type="button" class="tng-thread__earlier" (click)="loadEarlier()">{{ tx().earlierLabel }} ({{ hidden() }})</button>
        }
        @for (row of rows(); track row.key) {
          @if (row.kind === 'day') {
            <div class="tng-thread__day" role="separator" [attr.aria-label]="row.label"><span aria-hidden="true">{{ row.label }}</span></div>
          } @else {
            @let m = row.message!;
            <article
              class="tng-thread__msg"
              [class.tng-thread__msg--user]="m.role === 'user'"
              [class.tng-thread__msg--assistant]="m.role === 'assistant'"
              [class.tng-thread__msg--system]="m.role === 'system'"
              [class.tng-thread__msg--first]="row.first"
              [class.tng-thread__msg--error]="m.status === 'error'"
              [attr.aria-label]="rowLabel(m)"
            >
              @if (m.role !== 'system' && showAvatars()) {
                <div class="tng-thread__avatar-col">
                  @if (row.first) {
                    <span class="tng-thread__avatar" [class.tng-thread__avatar--ai]="m.role === 'assistant'" aria-hidden="true">
                      @if (m.avatar) {
                        <img [src]="m.avatar" alt="" />
                      } @else if (m.avatarIcon) {
                        <tng-icon [name]="m.avatarIcon" />
                      } @else if (m.avatarText) {
                        {{ m.avatarText }}
                      } @else if (m.role === 'assistant') {
                        <svg viewBox="0 0 24 24"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" /></svg>
                      } @else {
                        {{ initials(m) }}
                      }
                    </span>
                  }
                </div>
              }
              <div class="tng-thread__main">
                @if (row.first && m.role !== 'system') {
                  <div class="tng-thread__meta">
                    <span class="tng-thread__name">{{ displayName(m) }}</span>
                    @if (showTimestamps() && time(m); as t) {
                      <time class="tng-thread__time" [attr.datetime]="iso(m)">{{ t }}</time>
                    }
                  </div>
                }
                <div class="tng-thread__bubble" [attr.title]="!row.first && showTimestamps() ? time(m) || null : null">
                  @if (messageTpl(); as tpl) {
                    <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="{ $implicit: m, first: !!row.first, last: !!row.last, index: row.index ?? 0 }" />
                  } @else if (m.role === 'assistant' && markdown()) {
                    <tng-ai-message
                      [content]="m.content"
                      [streaming]="m.status === 'streaming'"
                      [thinking]="m.thinking ?? ''"
                      [citations]="m.citations ?? []"
                      [transform]="transform()"
                      [htmlRenderer]="htmlRenderer()"
                      [showActions]="assistantActions() && m.status !== 'error' && m.status !== 'sending'"
                      (regenerate)="regenerate.emit(m)"
                    />
                  } @else {
                    <div class="tng-thread__text">{{ m.content }}</div>
                  }
                </div>
                @if (afterTpl(); as tpl) {
                  <div class="tng-thread__after">
                    <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="{ $implicit: m, first: !!row.first, last: !!row.last, index: row.index ?? 0 }" />
                  </div>
                }
                @if (m.status === 'error') {
                  <div class="tng-thread__error">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.4v.1" /></svg>
                    <span>{{ m.error || tx().errorText }}</span>
                    <button type="button" class="tng-thread__retry" (click)="retry.emit(m)">{{ tx().retryLabel }}</button>
                  </div>
                } @else if (m.status === 'sending') {
                  <div class="tng-thread__sending">{{ tx().sendingText }}</div>
                }
                @if (actionsTpl(); as tpl) {
                  <div class="tng-thread__actions">
                    <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="{ $implicit: m, first: !!row.first, last: !!row.last, index: row.index ?? 0 }" />
                  </div>
                }
              </div>
            </article>
          }
        }
        @if (showTyping()) {
          <div class="tng-thread__msg tng-thread__msg--assistant tng-thread__msg--first">
            @if (showAvatars()) {
              <div class="tng-thread__avatar-col">
                <span class="tng-thread__avatar tng-thread__avatar--ai" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" /></svg>
                </span>
              </div>
            }
            <div class="tng-thread__main">
              <div class="tng-thread__bubble tng-thread__bubble--typing">
                @if (busyTpl(); as tpl) {
                  <tng-typing-indicator [label]="tx().typingLabel" />
                  <ng-container [ngTemplateOutlet]="tpl" />
                } @else {
                  <tng-typing-indicator [label]="busyText() || tx().typingLabel" [showLabel]="!!busyText()" />
                }
              </div>
            </div>
          </div>
        }
        @if (footerTpl(); as tpl) {
          <ng-container [ngTemplateOutlet]="tpl" />
        }
        @if (!messages().length && !busy()) {
          <div class="tng-thread__empty">
            @if (emptyTpl(); as tpl) {
              <ng-container [ngTemplateOutlet]="tpl" />
            } @else {
              {{ tx().emptyText }}
            }
          </div>
        }
      </div>
    </div>
    @if (!atBottom()) {
      <button type="button" class="tng-thread__jump" (click)="scrollToBottom(true)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12l7 7 7-7" /></svg>
        {{ tx().jumpLabel }}
      </button>
    }
    <span class="tng-thread__sr" role="status" aria-live="polite" aria-atomic="true">{{ live() }}</span>
  `,
})
export class TngChatThread {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private initial = true;
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly content = viewChild<ElementRef<HTMLElement>>('content');
  private readonly userStart = signal<number | null>(null);
  private stuck = true;
  private loading = false;
  private firstId: unknown;
  private lastKey = '';
  private lastSeenId: unknown;
  private announcedKey = '';
  private announceTimer: ReturnType<typeof setTimeout> | undefined;
  private liveClear: ReturnType<typeof setTimeout> | undefined;
  protected readonly atBottom = signal(true);
  protected readonly live = signal('');

  /** The messages, oldest first. Replace the array (or the message object) to update; rows are tracked by `id`. */
  readonly messages = input<readonly TngChatMessage[]>([]);
  /** Shows a typing indicator after the last message (use while waiting for the first chunk of an answer). */
  readonly busy = input(false, { transform: booleanAttribute });
  /** Renders assistant messages as Markdown with `tng-ai-message`; turn off to show plain text. */
  readonly markdown = input(true, { transform: booleanAttribute });
  /** Shows copy, regenerate and thumbs buttons under finished assistant messages. */
  readonly assistantActions = input(true, { transform: booleanAttribute });
  /** Shows an avatar column. */
  readonly showAvatars = input(true, { transform: booleanAttribute });
  /** Shows the time beside the name of each group. */
  readonly showTimestamps = input(true, { transform: booleanAttribute });
  /** Messages from the same author closer together than this many minutes are grouped. */
  readonly groupGapMinutes = input(5, { transform: numberAttribute });
  /** How many of the newest messages are rendered at first; older ones load while scrolling up. */
  readonly initialCount = input(100, { transform: numberAttribute });
  /** How many older messages each load adds. */
  readonly loadStep = input(100, { transform: numberAttribute });
  /** Locale of dates and times; defaults to the browser's. */
  readonly locale = input<string>();
  /** Reads out a short announcement when a reply is complete. */
  readonly announce = input(true, { transform: booleanAttribute });
  /** Milliseconds a reply must stay unchanged before it is announced. */
  readonly announceDelay = input(1200, { transform: numberAttribute });
  /** Custom body of a message (replaces the default text or Markdown); the context has `$implicit` (message), `first` and `last`. */
  readonly messageTpl = contentChild<TemplateRef<TngChatMessageContext>>('message');
  /** Content of the per-message actions slot (shown on hover, on focus and always on touch screens); same context as `message`. */
  readonly actionsTpl = contentChild<TemplateRef<TngChatMessageContext>>('actions');
  /**
   * Content under the text of every message, always visible (attachment names, generated-file cards, warnings); same context as `message`.
   * Unlike `message` it keeps the default text or Markdown body.
   */
  readonly afterTpl = contentChild<TemplateRef<TngChatMessageContext>>('after');
  /** Content shown next to the typing dots while `busy` (a status line such as "Searching sources"); replaces `busyText`. */
  readonly busyTpl = contentChild<TemplateRef<void>>('busy');
  /** Status text shown next to the typing dots while `busy` ("Searching sources", "Still working, 12 s"); empty keeps it screen-reader only. */
  readonly busyText = input('');
  /** Pre-processing hook applied to the text of assistant messages before it is parsed as Markdown (strip machine blocks, close an open fence). */
  readonly transform = input<((text: string) => string) | null>(null);
  /** Markdown render hook for assistant messages: returns HTML for a text; it is always sanitised and never assigned to `innerHTML` raw. */
  readonly htmlRenderer = input<((text: string) => string) | null>(null);
  /** Content shown when there are no messages. */
  readonly emptyTpl = contentChild<TemplateRef<void>>('empty');
  /** Content at the top of the scrolling area, above the first message (an intake card, a notice); it scrolls with the messages. */
  readonly headerTpl = contentChild<TemplateRef<void>>('header');
  /** Content at the end of the scrolling area, below the last message and the typing indicator (a processing status, a consent block). */
  readonly footerTpl = contentChild<TemplateRef<void>>('footer');
  /** Distance in px from the bottom within which the thread keeps following new messages. Default 48. */
  readonly stickThreshold = input(48, { transform: numberAttribute });
  /** Accessible name of the message list. */
  readonly ariaLabel = input('Conversation');
  /** Text of the jump to latest button. */
  readonly jumpLabel = input('Jump to latest');
  /** Text of the button that loads older messages. */
  readonly earlierLabel = input('Show earlier messages');
  /** Text of the retry button on a failed message. */
  readonly retryLabel = input('Retry');
  /** Default text of a failed message. */
  readonly errorText = input('The message could not be sent.');
  /** Text under a message that is still being sent. */
  readonly sendingText = input('Sending…');
  /** Text when the thread has no messages (and no `#empty` template). */
  readonly emptyText = input('No messages yet.');
  /** Screen-reader text of the typing indicator. */
  readonly typingLabel = input('Assistant is typing');
  /** Name shown for a user message without a `name`. */
  readonly userLabel = input('You');
  /** Name shown for an assistant message without a `name`. */
  readonly assistantLabel = input('Assistant');
  /** Name used for a system message. */
  readonly systemLabel = input('System');
  /** Divider text for the current day. */
  readonly todayLabel = input('Today');
  /** Divider text for the previous day. */
  readonly yesterdayLabel = input('Yesterday');
  /** Emits the failed message when its retry button is pressed. */
  readonly retry = output<TngChatMessage>();
  /** Emits the assistant message whose regenerate button was pressed. */
  readonly regenerate = output<TngChatMessage>();
  /** Emits true or false when the reader reaches or leaves the bottom. */
  readonly atBottomChange = output<boolean>();

  private readonly i18n = inject(TngI18n);
  /** The texts shown, each resolved through the translation layer (the input wins when the app set one). */
  protected readonly tx = computed(() => {
    const t = (key: string, value: string, fallback: string): string => tngText(this.i18n, `tng.chatThread.${key}`, value, fallback);
    return {
      ariaLabel: t('ariaLabel', this.ariaLabel(), 'Conversation'),
      jumpLabel: t('jumpLabel', this.jumpLabel(), 'Jump to latest'),
      earlierLabel: t('earlierLabel', this.earlierLabel(), 'Show earlier messages'),
      retryLabel: t('retryLabel', this.retryLabel(), 'Retry'),
      errorText: t('errorText', this.errorText(), 'The message could not be sent.'),
      sendingText: t('sendingText', this.sendingText(), 'Sending…'),
      emptyText: t('emptyText', this.emptyText(), 'No messages yet.'),
      typingLabel: t('typingLabel', this.typingLabel(), 'Assistant is typing'),
      userLabel: t('userLabel', this.userLabel(), 'You'),
      assistantLabel: t('assistantLabel', this.assistantLabel(), 'Assistant'),
      systemLabel: t('systemLabel', this.systemLabel(), 'System'),
      todayLabel: t('todayLabel', this.todayLabel(), 'Today'),
      yesterdayLabel: t('yesterdayLabel', this.yesterdayLabel(), 'Yesterday'),
    };
  });

  protected readonly start = computed(() => {
    const base = Math.max(0, this.messages().length - Math.max(1, this.initialCount()));
    const u = this.userStart();
    return u === null ? base : Math.min(u, base);
  });
  protected readonly hidden = computed(() => this.start());
  protected readonly rows = computed<TngChatRow[]>(() =>
    tngChatBuildRows(
      this.messages().slice(this.start()),
      this.groupGapMinutes(),
      { today: this.tx().todayLabel, yesterday: this.tx().yesterdayLabel, locale: this.locale() },
      new Date(),
      this.start(),
    ),
  );
  private readonly timeFormat = computed(() => {
    try {
      return new Intl.DateTimeFormat(this.locale(), { hour: 'numeric', minute: '2-digit' });
    } catch {
      return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
    }
  });
  protected readonly showTyping = computed(() => {
    if (!this.busy()) return false;
    const m = this.messages();
    const last = m[m.length - 1];
    return !(last && last.role === 'assistant' && last.status === 'streaming' && last.content);
  });

  constructor() {
    effect(() => {
      const id = this.messages()[0]?.id;
      untracked(() => {
        if (id !== this.firstId) {
          this.firstId = id;
          this.userStart.set(null);
        }
      });
    });
    effect(() => {
      const msgs = this.messages();
      const last = msgs[msgs.length - 1];
      untracked(() => {
        if (last && last.id !== this.lastSeenId) {
          this.lastSeenId = last.id;
          if (last.role === 'user' || this.stuck) this.stickSoon();
        }
        if (this.initial && last) {
          this.initial = false;
          this.announcedKey = `${last.id}:${last.status ?? 'done'}`;
          return;
        }
        this.announceLast(last);
      });
    });
    afterNextRender(() => {
      this.scrollNow();
      const content = this.content()?.nativeElement;
      if (this.browser && content && typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => {
          if (this.stuck && !this.loading) this.scrollNow();
        });
        ro.observe(content);
        this.destroyRef.onDestroy(() => ro.disconnect());
      }
    });
    this.destroyRef.onDestroy(() => {
      clearTimeout(this.announceTimer);
      clearTimeout(this.liveClear);
    });
  }

  /** Scrolls to the newest message and keeps following new content. `smooth` animates unless the visitor prefers reduced motion. */
  scrollToBottom(smooth = false): void {
    this.stuck = true;
    const el = this.scroller()?.nativeElement;
    if (!el) return;
    const reduce = this.browser && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (smooth && !reduce && typeof el.scrollTo === 'function') el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    else el.scrollTop = el.scrollHeight;
    this.setAtBottom(true);
  }

  /** Renders the next page of older messages (also triggered by scrolling to the top). */
  loadEarlier(): void {
    const el = this.scroller()?.nativeElement;
    const start = this.start();
    if (!el || start <= 0 || this.loading) return;
    this.loading = true;
    const prevHeight = el.scrollHeight;
    const prevTop = el.scrollTop;
    this.userStart.set(Math.max(0, start - Math.max(1, this.loadStep())));
    afterNextRender(
      () => {
        el.scrollTop = prevTop + (el.scrollHeight - prevHeight);
        this.loading = false;
      },
      { injector: this.injector },
    );
  }

  private stickSoon(): void {
    this.stuck = true;
    afterNextRender(() => this.scrollNow(), { injector: this.injector });
  }

  private scrollNow(): void {
    const el = this.scroller()?.nativeElement;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    this.setAtBottom(true);
  }

  private setAtBottom(v: boolean): void {
    if (this.atBottom() !== v) {
      this.atBottom.set(v);
      this.atBottomChange.emit(v);
    }
  }

  protected onScroll(): void {
    const el = this.scroller()?.nativeElement;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < this.stickThreshold();
    this.stuck = near;
    this.setAtBottom(near);
    if (el.scrollTop < 120 && this.start() > 0) this.loadEarlier();
  }

  protected displayName(m: TngChatMessage): string {
    return m.name || (m.role === 'user' ? this.tx().userLabel : m.role === 'assistant' ? this.tx().assistantLabel : this.tx().systemLabel);
  }
  protected initials(m: TngChatMessage): string {
    return tngChatInitials(m.name, this.displayName(m).slice(0, 1).toUpperCase());
  }
  protected time(m: TngChatMessage): string {
    const d = tngChatToDate(m.time);
    return d ? this.timeFormat().format(d) : '';
  }
  protected iso(m: TngChatMessage): string | null {
    const d = tngChatToDate(m.time);
    return d ? d.toISOString() : null;
  }
  protected rowLabel(m: TngChatMessage): string {
    const t = this.time(m);
    return t ? `${this.displayName(m)}, ${t}` : this.displayName(m);
  }

  private announceLast(last: TngChatMessage | undefined): void {
    if (!this.announce() || !last || last.role === 'user') return;
    const status = last.status ?? 'done';
    if (status === 'streaming' || status === 'sending') {
      clearTimeout(this.announceTimer);
      return;
    }
    const key = `${last.id}:${status}`;
    if (key === this.announcedKey) return;
    clearTimeout(this.announceTimer);
    this.announceTimer = setTimeout(() => {
      this.announcedKey = key;
      const text = status === 'error' ? last.error || this.tx().errorText : `${this.displayName(last)}: ${tngChatTruncate(last.content, 200)}`;
      this.live.set('');
      clearTimeout(this.liveClear);
      this.liveClear = setTimeout(() => this.live.set(text), 20);
    }, Math.max(0, this.announceDelay()));
  }
}
