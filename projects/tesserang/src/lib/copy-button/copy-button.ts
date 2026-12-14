import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TngI18n, tngText } from '../i18n/i18n';

export type TngCopyState = 'idle' | 'copied' | 'error';
export type TngCopyVariant = 'icon' | 'text';
/** What `tng-copy-button` copies: a string, or a function that returns one (it may be asynchronous). */
export type TngCopyValue = string | (() => string | Promise<string>);

/**
 * Copies text to the clipboard: through `navigator.clipboard` when it is available, and through a hidden textarea and
 * `document.execCommand('copy')` otherwise (insecure pages, older browsers). Resolves to whether the copy worked.
 */
export async function tngCopyText(text: string, doc: Document, nav?: Navigator): Promise<boolean> {
  const clip = nav?.clipboard;
  if (clip && typeof clip.writeText === 'function') {
    try {
      await clip.writeText(text);
      return true;
    } catch {
      // permission denied or no secure context: use the fallback
    }
  }
  const body = doc.body;
  if (!body || typeof doc.execCommand !== 'function') return false;
  const area = doc.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.setAttribute('aria-hidden', 'true');
  area.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none;';
  const active = doc.activeElement as HTMLElement | null;
  body.appendChild(area);
  try {
    area.select();
    area.setSelectionRange(0, text.length);
    return doc.execCommand('copy');
  } catch {
    return false;
  } finally {
    body.removeChild(area);
    active?.focus?.({ preventScroll: true });
  }
}

const ICON_COPY =
  'M9 9h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2zM5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1';
const ICON_CHECK = 'M4.5 12.5l5 5 10-11';
const ICON_ERROR = 'M6 6l12 12M18 6L6 18';

/**
 * A button that copies text to the clipboard and confirms it. The icon swaps to a check mark (or a cross on failure), the
 * label changes, and a live region announces the result to screen readers. Every text is an input.
 * Style it with `--tng-copy-fg`, `--tng-copy-bg`, `--tng-copy-border`, `--tng-copy-hover-bg`, `--tng-copy-hover-fg`, `--tng-copy-height`, `--tng-copy-radius` and `--tng-copy-font-size`.
 *
 * @example
 * ```html
 * <tng-copy-button variant="text" value="npm install tesserang" />
 * ```
 */
@Component({
  selector: 'tng-copy-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-copy',
    '[class.tng-copy--icon]': 'variant() === "icon"',
    '[class.tng-copy--text]': 'variant() === "text"',
    '[class.tng-copy--sm]': 'size() === "sm"',
    '[class.tng-copy--lg]': 'size() === "lg"',
    '[class.tng-copy--copied]': 'state() === "copied"',
    '[class.tng-copy--error]': 'state() === "error"',
  },
  template: `
    <button
      type="button"
      class="tng-copy__btn"
      [disabled]="disabled()"
      [attr.aria-label]="variant() === 'icon' ? currentLabel() : (ariaLabel() || null)"
      [attr.title]="variant() === 'icon' ? currentLabel() : null"
      (click)="copy()"
    >
      @if (variant() === 'icon' || showIcon()) {
        <svg class="tng-copy__icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path [attr.d]="iconPath()" />
        </svg>
      }
      @if (variant() === 'text') {
        <span class="tng-copy__label">{{ currentLabel() }}</span>
      }
    </button>
    <span class="tng-copy__live" role="status" aria-live="polite">{{ announcement() }}</span>
  `,
  styles: `
    .tng-copy {
      display: inline-flex;
      vertical-align: middle;
      font-family: var(--tng-font);
    }
    .tng-copy--sm { --tng-copy-height: 1.625rem; --tng-copy-padding: 0.5rem; --tng-copy-font-size: 0.75rem; }
    .tng-copy--lg { --tng-copy-height: 2.5rem; --tng-copy-padding: 0.9rem; --tng-copy-font-size: 0.9375rem; }
    .tng-copy__btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
      min-width: var(--tng-copy-height, 2rem);
      height: var(--tng-copy-height, 2rem);
      padding: 0 var(--tng-copy-padding, 0.7rem);
      border: 1px solid var(--tng-copy-border, var(--tng-border));
      border-radius: var(--tng-copy-radius, var(--tng-radius-sm));
      background: var(--tng-copy-bg, var(--tng-surface));
      color: var(--tng-copy-fg, var(--tng-text-muted));
      font: inherit;
      font-size: var(--tng-copy-font-size, 0.8125rem);
      font-weight: 600;
      line-height: 1;
      cursor: pointer;
      transition: background-color 140ms, color 140ms, border-color 140ms;
    }
    .tng-copy--icon .tng-copy__btn {
      padding: 0;
    }
    .tng-copy__btn:hover:not(:disabled) {
      background: var(--tng-copy-hover-bg, var(--tng-surface-raised));
      color: var(--tng-copy-hover-fg, var(--tng-text));
      border-color: var(--tng-copy-hover-border, var(--tng-copy-border, var(--tng-border-strong)));
    }
    .tng-copy__btn:focus-visible {
      outline: none;
      box-shadow: 0 0 0 3px var(--tng-focus-ring);
    }
    .tng-copy__btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .tng-copy--copied .tng-copy__btn,
    .tng-copy--copied .tng-copy__btn:hover:not(:disabled) {
      color: var(--tng-success);
    }
    .tng-copy--error .tng-copy__btn,
    .tng-copy--error .tng-copy__btn:hover:not(:disabled) {
      color: var(--tng-danger);
    }
    .tng-copy__icon {
      flex: none;
    }
    .tng-copy__live {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      padding: 0;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    @media (prefers-reduced-motion: reduce) {
      .tng-copy__btn {
        transition: none;
      }
    }
  `,
})
export class TngCopyButton {
  private readonly doc = inject(DOCUMENT);
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** The text to copy, or a function that returns it (called when the button is pressed; may return a promise). */
  readonly value = input.required<TngCopyValue>();
  /** `icon` is an icon-only button; `text` shows the label (and the icon unless `showIcon` is off). */
  readonly variant = input<TngCopyVariant>('icon');
  /** Height of the button: `sm`, `md` (default) or `lg`. The `--tng-copy-height` token still overrides it. */
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  /** Label in the idle state. In the icon variant it is the accessible name and the tooltip. */
  readonly label = input('Copy');
  /** Label after a successful copy. */
  readonly copiedLabel = input('Copied');
  /** Label after a failed copy. */
  readonly errorLabel = input('Copy failed');
  /** Accessible name of the text variant when it should differ from the visible label, for example `Copy install command`. */
  readonly ariaLabel = input('');
  /** Shows the icon next to the label in the text variant. */
  readonly showIcon = input(true, { transform: booleanAttribute });
  /** Milliseconds before the button returns to idle. */
  readonly timeout = input(1800, { transform: numberAttribute });
  /** Disables the button. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Emits the copied text after a successful copy. */
  readonly copied = output<string>();
  /** Emits the error (or `null` when the browser refused without one) when copying failed. */
  readonly failed = output<unknown>();

  private readonly i18n = inject(TngI18n);

  /** Idle, copied or error. */
  readonly state = signal<TngCopyState>('idle');

  protected readonly currentLabel = computed(() => {
    const s = this.state();
    return s === 'copied'
      ? tngText(this.i18n, 'tng.copyButton.copiedLabel', this.copiedLabel(), 'Copied')
      : s === 'error'
        ? tngText(this.i18n, 'tng.copyButton.errorLabel', this.errorLabel(), 'Copy failed')
        : tngText(this.i18n, 'tng.copyButton.label', this.label(), 'Copy');
  });
  protected readonly announcement = computed(() => (this.state() === 'idle' ? '' : this.currentLabel()));
  protected readonly iconPath = computed(() => {
    const s = this.state();
    return s === 'copied' ? ICON_CHECK : s === 'error' ? ICON_ERROR : ICON_COPY;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** Copies the value now, the same as a click. */
  async copy(): Promise<void> {
    if (this.disabled()) return;
    let text: string;
    try {
      const v = this.value();
      const raw: unknown = typeof v === 'function' ? await v() : v;
      if (raw === null || raw === undefined) throw new TypeError('Nothing to copy');
      text = typeof raw === 'string' ? raw : String(raw);
    } catch (e) {
      this.finish('error', e);
      return;
    }
    const ok = await tngCopyText(text, this.doc, this.doc.defaultView?.navigator);
    if (ok) this.finish('copied', text);
    else this.finish('error', null);
  }

  private finish(state: TngCopyState, payload: unknown): void {
    this.state.set(state);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.state.set('idle'), this.timeout());
    if (state === 'copied') this.copied.emit(payload as string);
    else this.failed.emit(payload);
  }
}
