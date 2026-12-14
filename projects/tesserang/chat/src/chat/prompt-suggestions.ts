import { booleanAttribute, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, output, signal, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import { TngPromptSuggestion } from './chat-logic';

/**
 * Suggested prompts shown as chips or cards. One suggestion is a tab stop; the arrow keys, Home and End move between
 * them and Enter or Space picks one.
 *
 * @example
 * ```html
 * <tng-prompt-suggestions [items]="['Summarise this page', 'Write a test']" (pick)="composer.value.set($event.prompt)" />
 * ```
 */
@Component({
  selector: 'tng-prompt-suggestions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './prompt-suggestions.scss',
  host: {
    class: 'tng-suggest',
    '[class.tng-suggest--cards]': "layout() === 'cards'",
    '[class.tng-suggest--disabled]': 'disabled()',
    role: 'group',
    '[attr.aria-label]': 'ariaText() || null',
    '(keydown)': 'onKey($event)',
  },
  template: `
    @for (s of list(); track s.id ?? s.label; let i = $index) {
      <button
        type="button"
        class="tng-suggest__item"
        [attr.tabindex]="i === tabStop() ? 0 : -1"
        [disabled]="disabled()"
        (focus)="active.set(i)"
        (click)="pick.emit(s)"
      >
        <span class="tng-suggest__label">{{ s.label }}</span>
        @if (layout() === 'cards' && s.description) {
          <span class="tng-suggest__desc">{{ s.description }}</span>
        }
      </button>
    }
  `,
})
export class TngPromptSuggestions {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly i18n = inject(TngI18n);
  protected readonly active = signal(0);

  /** The suggestions: plain strings or objects with a label, description and the prompt to send. */
  readonly items = input<readonly (string | TngPromptSuggestion)[]>([]);
  /** `chips` (small pills) or `cards` (title and description). */
  readonly layout = input<'chips' | 'cards'>('chips');
  /** Accessible name of the group. */
  readonly ariaLabel = input('Suggested prompts');
  /** Disables every suggestion. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Emits the chosen suggestion; `prompt` is already filled in (defaults to the label). */
  readonly pick = output<TngPromptSuggestion & { prompt: string }>();

  protected readonly ariaText = computed(() => tngText(this.i18n, 'tng.promptSuggestions.ariaLabel', this.ariaLabel(), 'Suggested prompts'));

  protected readonly tabStop = computed(() => Math.min(this.active(), this.list().length - 1));

  protected readonly list = computed<(TngPromptSuggestion & { prompt: string })[]>(() =>
    this.items().map((s) => {
      const o = typeof s === 'string' ? { label: s } : s;
      return { ...o, prompt: o.prompt ?? o.label };
    }),
  );

  protected onKey(e: KeyboardEvent): void {
    const buttons = Array.from(this.host.nativeElement.querySelectorAll<HTMLButtonElement>('.tng-suggest__item:not(:disabled)'));
    if (!buttons.length) return;
    const cur = buttons.indexOf(this.host.nativeElement.ownerDocument.activeElement as HTMLButtonElement);
    let next = -1;
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = cur < 0 ? 0 : (cur + 1) % buttons.length;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        next = cur <= 0 ? buttons.length - 1 : cur - 1;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = buttons.length - 1;
        break;
      default:
        return;
    }
    e.preventDefault();
    buttons[next].focus();
  }
}
