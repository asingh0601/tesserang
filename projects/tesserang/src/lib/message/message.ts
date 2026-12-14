import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  PLATFORM_ID,
  ViewEncapsulation,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { TngTextPipe } from '../i18n/i18n';
import { TngIcon } from '../shell/icon';

export type TngMessageSeverity = 'info' | 'success' | 'warn' | 'error' | 'secondary';

const ICONS: Record<TngMessageSeverity, string> = {
  info: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7.5h.01',
  success: 'M12 3a9 9 0 100 18 9 9 0 000-18zM8 12.5l3 3 5-6',
  warn: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  error: 'M12 3a9 9 0 100 18 9 9 0 000-18zM9 9l6 6M15 9l-6 6',
  secondary: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 8v4M12 16h.01',
};

/**
 * An inline notice in a severity colour. Close it with the button, or let `life` (ms) dismiss it.
 * Errors and warnings are announced as alerts, the rest as status updates.
 * Add a bold `title`, a custom `icon`, and buttons with the attribute `actions` (a row under the text); a list or any markup can be projected as the content.
 *
 *     <tng-message severity="warn" [closable]="true">Your trial ends soon.</tng-message>
 *
 * @example
 * ```html
 * <tng-message severity="warn" text="Your trial ends in 3 days." />
 * ```
 */
@Component({
  selector: 'tng-message',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [TngTextPipe, TngIcon],
  styleUrl: './message.scss',
  host: {
    '[class]': '"tng-message tng-message--" + severity() + (layout() === "strip" ? " tng-message--strip" : "")',
    '[attr.role]': 'roleAttr()',
    '[hidden]': '!visible()',
  },
  template: `
    @if (showIcon()) {
      @if (icon(); as ic) {
        <tng-icon class="tng-message__icon tng-message__icon--custom" [name]="ic" [spin]="iconSpin()" />
      } @else {
        <svg class="tng-message__icon" [class.tng-message__icon--spin]="iconSpin()" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="path()" /></svg>
      }
    }
    <div class="tng-message__text">
      @if (title()) {
        <strong class="tng-message__title">{{ title() }}</strong>
      }
      {{ text() }}<ng-content /><div class="tng-message__actions"><ng-content select="[actions]" /></div>
    </div>
    @if (closable()) {
      <button type="button" class="tng-message__close" [attr.aria-label]="closeLabel() | tngText: 'tng.message.closeLabel' : 'Close'" (click)="close()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    }
  `,
})
export class TngMessage {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Tone of the message: info (default), success, warn or error. */
  readonly severity = input<TngMessageSeverity>('info');
  /**
   * Shape of the message: `card` (default) is a bordered box with a coloured left edge; `strip` is a full-width, one-line banner for the top of a
   * page or card (no side borders or radius, the text on one line with an ellipsis, the `actions` on the same line, the close button at the end).
   */
  readonly layout = input<'card' | 'strip'>('card');
  /** Plain text; content can be projected instead or as well. */
  readonly text = input('');
  /** A bold line above the text. */
  readonly title = input('');
  /** A `tng-icon` name instead of the severity icon. Hide the icon with `[showIcon]="false"`. */
  readonly icon = input<string | null | undefined>();
  /** Spins the icon, for a busy notice ("Saving..."). Pair it with a `loader` style icon. */
  readonly iconSpin = input(false, { transform: booleanAttribute });
  /**
   * The ARIA role: `auto` (default) announces warnings and errors as `alert` and the rest as `status`; `alert` and `status` force one; `none` sets no role,
   * for a static note that is already on the page and should not be read out when it loads.
   */
  readonly role = input<'auto' | 'alert' | 'status' | 'none'>('auto');
  /** Shows a close button when true. */
  readonly closable = input(false, { transform: booleanAttribute });
  /** Shows the severity icon when true (default). */
  readonly showIcon = input(true, { transform: booleanAttribute });
  /** Milliseconds until it dismisses itself; 0 keeps it. */
  readonly life = input(0);
  /** Accessible label of the close button. */
  readonly closeLabel = input('Close');
  /** Two-way visibility of the message; becomes false when it is closed. */
  readonly visible = model(true);
  /** Emits when the user closes the message. */
  readonly closed = output<void>();

  protected readonly path = computed(() => ICONS[this.severity()]);
  protected readonly roleAttr = computed(() => {
    const r = this.role();
    if (r === 'none') return null;
    return r === 'auto' ? (this.severity() === 'error' || this.severity() === 'warn' ? 'alert' : 'status') : r;
  });

  constructor() {
    effect((onCleanup) => {
      const ms = this.life();
      if (!this.browser || !ms || !this.visible()) return;
      const t = setTimeout(() => this.close(), ms);
      onCleanup(() => clearTimeout(t));
    });
  }

  close(): void {
    if (!this.visible()) return;
    this.visible.set(false);
    this.closed.emit();
  }
}

/**
 * A compact, one line variant of {@link TngMessage} for form fields: a small icon and text, no box.
 *
 *     <tng-inline-message severity="error">Enter a valid e-mail.</tng-inline-message>
 *
 * @example
 * ```html
 * <tng-inline-message severity="error">Enter a valid e-mail address.</tng-inline-message>
 * ```
 */
@Component({
  selector: 'tng-inline-message',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './message.scss',
  host: {
    '[class]': '"tng-inline-message tng-message--" + severity()',
    '[attr.role]': 'role()',
  },
  template: `
    <svg class="tng-inline-message__icon" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="path()" /></svg>
    <span>{{ text() }}<ng-content /></span>
  `,
})
export class TngInlineMessage {
  /** Tone of the inline message: error (default), info, success or warn. */
  readonly severity = input<TngMessageSeverity>('error');
  /** Text of the inline message. */
  readonly text = input('');

  protected readonly path = computed(() => ICONS[this.severity()]);
  protected readonly role = computed(() => (this.severity() === 'error' || this.severity() === 'warn' ? 'alert' : 'status'));
}
