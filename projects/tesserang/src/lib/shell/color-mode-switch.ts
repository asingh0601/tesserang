import { ChangeDetectionStrategy, Component, computed, inject, input, output, ViewEncapsulation } from '@angular/core';
import { TngMode, TngTheme } from '../theme/theme.service';
import { TngIcon } from './icon';
import { TngI18n, tngText } from '../i18n/i18n';

/**
 * Light, dark or system. `variant="segmented"` shows all three; `variant="button"` is one
 * button that cycles through them.
 *
 * @example
 * ```html
 * <tng-color-mode-switch variant="button" />
 * ```
 */
@Component({
  selector: 'tng-color-mode-switch',
  imports: [TngIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-modeswitch' },
  template: `
    @if (variant() === 'button') {
      <button type="button" class="tng-iconbtn" [attr.aria-label]="text() + ': ' + theme.mode()" (click)="cycle()">
        <tng-icon [name]="icon(theme.mode())" />
      </button>
    } @else {
      <div class="tng-modeswitch__group" role="radiogroup" [attr.aria-label]="text()">
        @for (m of modes; track m) {
          <button
            type="button"
            class="tng-modeswitch__opt"
            role="radio"
            [attr.aria-checked]="theme.mode() === m"
            [attr.aria-label]="texts()[m]"
            [title]="texts()[m]"
            (click)="pick(m)"
          >
            <tng-icon [name]="icon(m)" />
          </button>
        }
      </div>
    }
  `,
  styles: `
    .tng-modeswitch__group {
      display: inline-flex;
      padding: 2px;
      border: 1px solid var(--tng-border);
      border-radius: 999px;
      background: var(--tng-surface);
    }
    .tng-modeswitch__opt {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.9rem;
      height: 1.9rem;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: var(--tng-text-muted);
      cursor: pointer;
    }
    .tng-modeswitch__opt:hover {
      color: var(--tng-text);
    }
    .tng-modeswitch__opt[aria-checked='true'] {
      background: var(--tng-primary);
      color: var(--tng-on-primary);
    }
    .tng-modeswitch__opt:focus-visible {
      outline: none;
      box-shadow: 0 0 0 3px var(--tng-focus-ring);
    }
    .tng-modeswitch__opt .tng-icon {
      width: 1rem;
      height: 1rem;
    }
  `,
})
export class TngColorModeSwitch {
  protected readonly theme = inject(TngTheme);
  private readonly i18n = inject(TngI18n);
  protected readonly modes: TngMode[] = ['light', 'system', 'dark'];

  /** Emits the mode the person chose (`light`, `system` or `dark`), so the app can save it. `TngTheme` also applies and remembers it. */
  readonly changed = output<TngMode>();
  /** Look of the switch: segmented buttons (default) or a single cycling button. */
  readonly variant = input<'segmented' | 'button'>('segmented');
  /** Accessible name of the switch. */
  readonly label = input('Appearance');
  /** Label of the light mode option. */
  readonly lightLabel = input('Light');
  /** Label of the follow-the-system option. */
  readonly systemLabel = input('System');
  /** Label of the dark mode option. */
  readonly darkLabel = input('Dark');

  protected readonly texts = computed<Record<TngMode, string>>(() => ({
    light: tngText(this.i18n, 'tng.colorModeSwitch.lightLabel', this.lightLabel(), 'Light'),
    system: tngText(this.i18n, 'tng.colorModeSwitch.systemLabel', this.systemLabel(), 'System'),
    dark: tngText(this.i18n, 'tng.colorModeSwitch.darkLabel', this.darkLabel(), 'Dark'),
  }));
  protected readonly text = computed(() => tngText(this.i18n, 'tng.colorModeSwitch.label', this.label(), 'Appearance'));

  protected icon(m: TngMode): string {
    return m === 'light' ? 'sun' : m === 'dark' ? 'moon' : 'monitor';
  }

  protected pick(mode: TngMode): void {
    this.theme.set(mode);
    this.changed.emit(mode);
  }

  protected cycle(): void {
    const next: Record<TngMode, TngMode> = { light: 'dark', dark: 'system', system: 'light' };
    this.pick(next[this.theme.mode()]);
  }
}
