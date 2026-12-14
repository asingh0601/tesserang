import { ChangeDetectionStrategy, Component, input, output, ViewEncapsulation } from '@angular/core';
import { TngIcon } from '../shell/icon';
import { TngTextPipe } from '../i18n/i18n';

/**
 * A compact pill for a value, filter or tag. Can show an icon or a small image, and can be removable
 * (a close button, or Delete / Backspace while it has focus). Project content to replace the label.
 *
 * @example
 * ```html
 * <tng-chip [label]="tag" [removable]="true" (removed)="remove(tag)" />
 * ```
 */
@Component({
  selector: 'tng-chip',
  imports: [TngIcon, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'tng-chip',
    '[class.tng-chip--removable]': 'removable()',
    '[class.tng-disabled]': 'disabled()',
    '[attr.tabindex]': 'removable() && !disabled() ? 0 : null',
    '[attr.aria-disabled]': 'disabled() || null',
    '(keydown)': 'onKey($event)',
  },
  template: `
    @if (image(); as src) {
      <img class="tng-chip__image" [src]="src" [alt]="imageAlt()" />
    } @else if (icon()) {
      <tng-icon class="tng-chip__icon" [name]="icon()" />
    }
    <span class="tng-chip__label">{{ label() }}<ng-content /></span>
    @if (removable()) {
      <button type="button" class="tng-chip__remove" tabindex="-1" [disabled]="disabled()" [attr.aria-label]="(removeLabel() | tngText: 'tng.chip.removeLabel' : 'Remove') + (label() ? ' ' + label() : '')" (click)="remove($event)">
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    }
  `,
  styles: `
    .tng-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      max-width: 100%;
      min-height: 1.9rem;
      padding: 0 0.7rem;
      border-radius: 999px;
      background: var(--tng-surface-raised);
      border: 1px solid var(--tng-border);
      color: var(--tng-text);
      font-family: var(--tng-font);
      font-size: 0.8125rem;
      line-height: 1.2;
      vertical-align: middle;
    }
    .tng-chip--removable { padding-right: 0.3rem; }
    .tng-chip:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; box-shadow: 0 0 0 4px var(--tng-focus-ring); }
    .tng-chip.tng-disabled { opacity: 0.55; pointer-events: none; }
    .tng-chip__image { width: 1.5rem; height: 1.5rem; margin-left: -0.5rem; border-radius: 50%; object-fit: cover; flex: none; }
    .tng-chip__icon { width: 1rem; height: 1rem; color: var(--tng-text-muted); }
    .tng-chip__label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .tng-chip__remove {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.4rem;
      height: 1.4rem;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: var(--tng-text-muted);
      cursor: pointer;
      transition: background var(--tng-transition), color var(--tng-transition);
    }
    .tng-chip__remove:hover { background: color-mix(in srgb, var(--tng-danger) 16%, transparent); color: var(--tng-danger); }
    @media (prefers-reduced-motion: reduce) { .tng-chip__remove { transition: none; } }
  `,
})
export class TngChip {
  /** Text shown in the chip. */
  readonly label = input('');
  /** A `tng-icon` name. */
  readonly icon = input<string>('');
  /** URL of a picture shown at the start of the chip. */
  readonly image = input<string | null>(null);
  /** Alternative text of the chip picture. */
  readonly imageAlt = input('');
  /** Shows a button that removes the chip. */
  readonly removable = input(false);
  /** Disables the chip and its remove button. */
  readonly disabled = input(false);
  /** Accessible text of the remove button. */
  readonly removeLabel = input('Remove');
  /** Emits when the user clicks the remove button. */
  readonly removed = output<void>();

  protected remove(e: Event): void {
    e.stopPropagation();
    if (!this.disabled()) this.removed.emit();
  }

  protected onKey(e: KeyboardEvent): void {
    if (this.removable() && !this.disabled() && (e.key === 'Delete' || e.key === 'Backspace')) {
      e.preventDefault();
      this.removed.emit();
    }
  }
}
