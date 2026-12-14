import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TngButton, TngI18n, tngText } from 'tesserang';
import { TngInputOtp, TngInputOtpChange } from 'tesserang';
import { tngUid } from 'tesserang';

/** Every text of the code verification block. `{seconds}` and `{n}` are replaced. */
export interface TngOtpLabels {
  title: string;
  description: string;
  codeLabel: string;
  verify: string;
  resend: string;
  resendIn: string;
  codeSent: string;
  canResend: string;
  attemptsLeft: string;
  noAttempts: string;
  incomplete: string;
}

const DEFAULT_LABELS: TngOtpLabels = {
  title: 'Enter the verification code',
  description: 'We sent a code to your phone or e-mail. It can take a minute to arrive.',
  codeLabel: 'Code',
  verify: 'Verify',
  resend: 'Resend code',
  resendIn: 'Resend code in {seconds}s',
  codeSent: 'A new code was sent.',
  canResend: 'You can request a new code now.',
  attemptsLeft: '{n} attempts left',
  noAttempts: 'No attempts left. Request a new code.',
  incomplete: 'Enter all {n} characters.',
};

/**
 * Code verification: one box per character, paste, automatic submit at full length, a resend button with a cooldown,
 * an attempts counter and an error state. It never checks the code; the app does and sets `error`.
 *
 * @example
 * ```html
 * <tng-otp-verify
 *   [length]="6"
 *   [resendSeconds]="30"
 *   [attemptsLeft]="attempts()"
 *   [error]="error()"
 *   [loading]="loading()"
 *   (verify)="check($event)"
 *   (resend)="sendNewCode()" />
 * ```
 */
@Component({
  selector: 'tng-otp-verify',
  imports: [FormsModule, TngButton, TngInputOtp],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './otp-verify.scss',
  host: { class: 'tng-otp-verify' },
  template: `
    <h2 class="tng-otp-verify__title" [id]="uid + '-title'">{{ t().title }}</h2>
    <p class="tng-otp-verify__text" [id]="uid + '-desc'">{{ t().description }}</p>

    <div class="tng-otp-verify__code" [class.tng-otp-verify__code--shake]="shaking()" (animationend)="shaking.set(false)">
      <tng-input-otp
        role="group"
        [attr.aria-labelledby]="uid + '-title'"
        [attr.aria-describedby]="describedBy()"
        [length]="len()"
        [integerOnly]="integerOnly()"
        [boxLabel]="t().codeLabel"
        [invalid]="!!shownError()"
        [disabled]="locked()"
        [ngModel]="code()"
        (ngModelChange)="onModel($event)"
        (changed)="onChanged($event)"
      />
    </div>

    @if (shownError()) {
      <p class="tng-otp-verify__error" role="alert" [id]="uid + '-err'">{{ shownError() }}</p>
    }
    @if (attemptsText()) {
      <p class="tng-otp-verify__attempts" [id]="uid + '-att'">{{ attemptsText() }}</p>
    }

    @if (showButton()) {
      <button tng-button type="button" class="tng-otp-verify__verify" [loading]="loading()" [disabled]="locked()" (click)="submit()">{{ t().verify }}</button>
    }

    <div class="tng-otp-verify__resend">
      <button type="button" class="tng-otp-verify__link" [disabled]="remaining() > 0 || loading()" (click)="onResend()">
        {{ remaining() > 0 ? countdownText() : t().resend }}
      </button>
    </div>

    <p class="tng-otp-verify__sr" role="status" aria-live="polite">{{ announce() }}</p>
  `,
})
export class TngOtpVerify {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);
  protected readonly uid = tngUid('tng-otp');

  /** Number of characters in the code, 4 to 8. */
  readonly length = input(6, { transform: numberAttribute });
  /** Accepts digits only. Turn off for letter codes. */
  readonly integerOnly = input(true, { transform: booleanAttribute });
  /** The code typed so far. Two-way bindable. */
  readonly code = model('');
  /** Submits as soon as the last box is filled (typing or paste). */
  readonly autoSubmit = input(true, { transform: booleanAttribute });
  /** Shows the verify button. Needed when autoSubmit is off. */
  readonly showButton = input(true, { transform: booleanAttribute });
  /** Seconds before the code can be requested again. */
  readonly resendSeconds = input(30, { transform: numberAttribute });
  /** Starts the cooldown when the block appears, because a code was just sent. */
  readonly startCooldownOnInit = input(true, { transform: booleanAttribute });
  /** Attempts the user has left; null hides the line. At 0 the boxes lock until a new code is requested. */
  readonly attemptsLeft = input<number | null>(null);
  /** Error text from the app (wrong or expired code). Announced to screen readers; the boxes shake and clear. */
  readonly error = input<string | null | undefined>(null);
  /** Clears the code and refocuses the first box when an error arrives. */
  readonly clearOnError = input(true, { transform: booleanAttribute });
  /** Shows a spinner on the verify button and blocks submitting while the app checks the code. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Asks the browser for the SMS code through the WebOTP API where it exists (secure pages, supported browsers). */
  readonly webOtp = input(true, { transform: booleanAttribute });
  /** Texts of the block; pass only those you want to change. */
  readonly labels = input<Partial<TngOtpLabels>>({});

  /** Emits the code when it is complete and the user (or auto submit) asks to verify it. */
  readonly verify = output<string>();
  /** Emits when the user asks for a new code. The cooldown restarts by itself. */
  readonly resend = output<void>();

  private readonly i18n = inject(TngI18n);
  protected readonly t = computed<TngOtpLabels>(() => {
    const user = this.labels();
    const out = { ...DEFAULT_LABELS } as Record<string, string>;
    for (const k of Object.keys(DEFAULT_LABELS) as (keyof TngOtpLabels)[]) {
      out[k] = tngText(this.i18n, `tng.otpVerify.labels.${k}`, user[k], DEFAULT_LABELS[k]);
    }
    return out as unknown as TngOtpLabels;
  });
  /** Code length kept between 4 and 8. */
  protected readonly len = computed(() => Math.min(8, Math.max(4, Math.round(this.length()) || 6)));
  /** Whole seconds left before the next resend. */
  readonly remaining = signal(0);
  protected readonly shaking = signal(false);
  protected readonly announce = signal('');
  private readonly localError = signal<string | null>(null);
  protected readonly shownError = computed(() => this.localError() ?? this.error() ?? null);
  protected readonly locked = computed(() => this.attemptsLeft() !== null && this.attemptsLeft()! <= 0);
  protected readonly attemptsText = computed(() => {
    const n = this.attemptsLeft();
    if (n === null) return '';
    return n <= 0 ? this.t().noAttempts : this.t().attemptsLeft.replace('{n}', String(n));
  });
  protected readonly countdownText = computed(() => this.t().resendIn.replace('{seconds}', String(this.remaining())));
  protected readonly describedBy = computed(() => {
    const ids = [this.uid + '-desc'];
    if (this.shownError()) ids.push(this.uid + '-err');
    if (this.attemptsText()) ids.push(this.uid + '-att');
    return ids.join(' ');
  });

  private timer: ReturnType<typeof setInterval> | null = null;
  private endsAt = 0;
  private submittedCode = '';
  private abort: AbortController | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.stopTimer();
      this.abort?.abort();
      this.code.set('');
    });
    afterNextRender(() => {
      if (this.startCooldownOnInit()) this.startCooldown();
      this.listenForSms();
    });
    effect(() => {
      const e = this.error();
      untracked(() => {
        if (!e) return;
        this.submittedCode = '';
        this.shaking.set(false);
        // Restart the animation even when the same error arrives twice.
        if (this.browser) queueMicrotask(() => this.shaking.set(true));
        if (this.clearOnError()) {
          this.code.set('');
          this.focus();
        }
      });
    });
  }

  /** Starts (or restarts) the resend cooldown. Without an argument it uses `resendSeconds`. */
  startCooldown(seconds = this.resendSeconds()): void {
    this.stopTimer();
    const s = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
    if (!this.browser || s === 0) {
      this.remaining.set(0);
      return;
    }
    this.endsAt = Date.now() + s * 1000;
    this.remaining.set(s);
    this.timer = setInterval(() => this.tick(), 1000);
  }

  /** Empties the boxes and focuses the first one. */
  clear(): void {
    this.code.set('');
    this.localError.set(null);
    this.submittedCode = '';
    this.focus();
  }

  /** Focuses the first empty box. */
  focus(): void {
    if (!this.browser) return;
    queueMicrotask(() => {
      const boxes = Array.from(this.host.nativeElement.querySelectorAll<HTMLInputElement>('.tng-input-otp__box'));
      (boxes.find((b) => !b.value) ?? boxes[0])?.focus();
    });
  }

  private tick(): void {
    const left = Math.max(0, Math.ceil((this.endsAt - Date.now()) / 1000));
    this.remaining.set(left);
    if (left === 0) {
      this.stopTimer();
      this.announce.set(this.t().canResend);
    }
  }

  private stopTimer(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  protected onModel(v: string): void {
    this.code.set(v ?? '');
  }

  protected onChanged(e: TngInputOtpChange): void {
    this.code.set(e.value);
    this.localError.set(null);
    if (e.value.length < this.len()) this.submittedCode = '';
    else if (this.autoSubmit()) this.submit();
  }

  /** Emits `verify` when the code is complete. Does nothing while loading, locked, or when the same code was already sent. */
  submit(): void {
    if (this.loading() || this.locked()) return;
    const c = this.code();
    if (c.length < this.len()) {
      this.localError.set(this.t().incomplete.replace('{n}', String(this.len())));
      this.shaking.set(false);
      if (this.browser) queueMicrotask(() => this.shaking.set(true));
      this.focus();
      return;
    }
    if (c === this.submittedCode && !this.error()) return;
    this.submittedCode = c;
    this.verify.emit(c);
  }

  protected onResend(): void {
    if (this.remaining() > 0 || this.loading()) return;
    this.resend.emit();
    this.submittedCode = '';
    this.code.set('');
    this.localError.set(null);
    this.announce.set(this.t().codeSent);
    this.startCooldown();
    this.focus();
  }

  private listenForSms(): void {
    if (!this.browser || !this.webOtp()) return;
    const w = globalThis as unknown as { OTPCredential?: unknown; isSecureContext?: boolean };
    const creds = (globalThis.navigator as Navigator | undefined)?.credentials as
      | { get?: (o: unknown) => Promise<{ code?: string } | null> }
      | undefined;
    if (!w.OTPCredential || !w.isSecureContext || !creds?.get) return;
    this.abort = new AbortController();
    creds
      .get({ otp: { transport: ['sms'] }, signal: this.abort.signal })
      .then((cred) => {
        const raw = (cred?.code ?? '').replace(/\s/g, '');
        const c = this.integerOnly() ? raw.replace(/\D/g, '') : raw;
        if (c.length === this.len()) {
          this.code.set(c);
          if (this.autoSubmit()) this.submit();
        }
      })
      .catch(() => undefined); // denied, aborted or unsupported: typing still works
  }
}
