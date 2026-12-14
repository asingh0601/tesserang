import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';

const DEFAULT_KEY = 'tng-zoom';

/**
 * Smaller, reset, larger: scales the whole page by changing the root font size.
 *
 * @example
 * ```html
 * <tng-text-zoom [min]="80" [max]="150" [step]="10" />
 * ```
 */
@Component({
  selector: 'tng-text-zoom',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-textzoom', role: 'group', '[attr.aria-label]': 'labelText()' },
  template: `
    <button type="button" class="tng-iconbtn tng-textzoom__btn" [disabled]="percent() <= min()" [attr.aria-label]="smallerText()" (click)="set(percent() - step())">
      <span aria-hidden="true">A-</span>
    </button>
    <button type="button" class="tng-textzoom__value" [attr.aria-label]="resetText()" [title]="resetText()" (click)="set(100)">
      {{ percent() }}%
    </button>
    <button type="button" class="tng-iconbtn tng-textzoom__btn" [disabled]="percent() >= max()" [attr.aria-label]="largerText()" (click)="set(percent() + step())">
      <span aria-hidden="true">A+</span>
    </button>
  `,
  styles: `
    .tng-textzoom {
      display: inline-flex;
      align-items: center;
    }
    .tng-textzoom__btn {
      min-width: 2rem;
      padding: 0 0.35rem;
      font-weight: 700;
    }
    .tng-textzoom__btn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    .tng-textzoom__value {
      min-width: 2.6rem;
      padding: 0;
      border: 0;
      background: none;
      color: var(--tng-text-muted);
      font: inherit;
      font-size: 0.8rem;
      cursor: pointer;
    }
    .tng-textzoom__value:hover {
      color: var(--tng-primary);
    }
  `,
})
export class TngTextZoom {
  private readonly doc = inject(DOCUMENT);
  private readonly i18n = inject(TngI18n);

  /** Smallest text size in percent (default 90). */
  readonly min = input(90);
  /** Largest text size in percent (default 130). */
  readonly max = input(130);
  /** Percentage points added or removed by each button press (default 5). */
  readonly step = input(5);
  /** localStorage key of the saved size (default `tng-zoom`). `null` turns remembering off. */
  readonly storageKey = input<string | null>(DEFAULT_KEY);
  /** Accessible name of the control. */
  readonly label = input('Text size');
  /** Accessible label of the smaller text button. */
  readonly smallerLabel = input('Smaller text');
  /** Accessible label of the larger text button. */
  readonly largerLabel = input('Larger text');
  /** Accessible label of the reset button. */
  readonly resetLabel = input('Reset text size');

  protected readonly percent = signal(100);
  /** The current text size in percent (100 is normal). */
  readonly value = this.percent.asReadonly();
  /** Emits the new size in percent when the person changes it (not for the size restored at start). */
  readonly changed = output<number>();
  protected readonly labelText = computed(() => tngText(this.i18n, 'tng.textZoom.label', this.label(), 'Text size'));
  protected readonly smallerText = computed(() => tngText(this.i18n, 'tng.textZoom.smallerLabel', this.smallerLabel(), 'Smaller text'));
  protected readonly largerText = computed(() => tngText(this.i18n, 'tng.textZoom.largerLabel', this.largerLabel(), 'Larger text'));
  protected readonly resetText = computed(() => tngText(this.i18n, 'tng.textZoom.resetLabel', this.resetLabel(), 'Reset text size'));

  constructor() {
    try {
      const stored = Number(this.doc.defaultView?.localStorage.getItem(this.storageKey() ?? ''));
      if (Number.isFinite(stored) && stored > 0) this.set(stored);
    } catch {
      // storage can be blocked
    }
  }

  protected set(value: number): void {
    const next = Math.min(this.max(), Math.max(this.min(), value));
    this.percent.set(next);
    this.changed.emit(next);
    this.doc.documentElement.style.fontSize = next === 100 ? '' : `${next}%`;
    try {
      this.storageKey() && this.doc.defaultView?.localStorage.setItem(this.storageKey()!, String(next));
    } catch {
      // ignore
    }
  }
}
