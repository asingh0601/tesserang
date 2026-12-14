import { ChangeDetectionStrategy, Component, computed, inject, input, output, ViewEncapsulation } from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngTheme } from '../theme/theme.service';
import { TngIcon } from './icon';
import { TngPopup } from './popup';

export interface TngThemeChoice {
  name: string;
  color: string;
}

/** Sober, professional accent colours, each dark enough to carry white button text. */
export const TNG_DEFAULT_THEMES: TngThemeChoice[] = [
  { name: 'Ocean', color: '#0369a1' },
  { name: 'Navy', color: '#1e3a8a' },
  { name: 'Slate', color: '#334155' },
  { name: 'Teal', color: '#0f766e' },
  { name: 'Forest', color: '#166534' },
  { name: 'Claret', color: '#881337' },
  { name: 'Umber', color: '#92400e' },
];

/**
 * A palette button that re-brands the whole app and remembers the choice.
 *
 * @example
 * ```html
 * <tng-theme-changer [themes]="[
 *   { name: 'Ocean', color: '#0369a1' },
 *   { name: 'Forest', color: '#166534' },
 * ]" />
 * ```
 */
@Component({
  selector: 'tng-theme-changer',
  imports: [TngIcon, TngPopup],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-themechanger' },
  template: `
    <tng-popup #p>
      <button trigger type="button" class="tng-iconbtn" aria-haspopup="true" [attr.aria-expanded]="p.open()" [attr.aria-label]="labelText()" [title]="labelText()">
        <tng-icon name="palette" />
      </button>
      <div class="tng-themechanger__panel">
        <p class="tng-themechanger__title">{{ labelText() }}</p>
        <div class="tng-themechanger__grid" role="radiogroup" [attr.aria-label]="labelText()">
          @for (t of choices(); track t.name) {
            <button
              type="button"
              class="tng-themechanger__swatch"
              role="radio"
              [attr.aria-checked]="isCurrent(t)"
              [attr.aria-label]="t.name"
              [title]="t.name"
              [style.background]="t.color"
              (click)="pick(t)"
            >
              @if (isCurrent(t)) {
                <tng-icon name="check" />
              }
            </button>
          }
        </div>
      </div>
    </tng-popup>
  `,
  styles: `
    .tng-themechanger__panel {
      padding: 0.75rem;
      width: 13rem;
    }
    .tng-themechanger__title {
      margin: 0 0 0.6rem;
      color: var(--tng-text-muted);
      font-size: 0.8rem;
      font-weight: 600;
    }
    .tng-themechanger__grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 0.5rem;
    }
    .tng-themechanger__swatch {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      aspect-ratio: 1;
      border: 2px solid var(--tng-border);
      border-radius: 50%;
      color: #fff;
      cursor: pointer;
    }
    .tng-themechanger__swatch[aria-checked='true'] {
      border-color: var(--tng-text);
    }
    .tng-themechanger__swatch:focus-visible {
      outline: none;
      box-shadow: 0 0 0 3px var(--tng-focus-ring);
    }
  `,
})
export class TngThemeChanger {
  protected readonly theme = inject(TngTheme);
  private readonly i18n = inject(TngI18n);

  /** Theme colors the user can choose from. */
  readonly themes = input<TngThemeChoice[]>(TNG_DEFAULT_THEMES);
  /** Accessible name of the theme control. */
  readonly label = input('Theme colour');
  /** Emits the colour the person picked, so the app can save it (the choice is also applied and remembered by `TngTheme`). */
  readonly changed = output<TngThemeChoice>();

  protected readonly labelText = computed(() => tngText(this.i18n, 'tng.themeChanger.label', this.label(), 'Theme colour'));
  /** The themes with the built-in names translated (themes passed by the app are shown as given). */
  protected readonly choices = computed<TngThemeChoice[]>(() => {
    const list = this.themes();
    return list === TNG_DEFAULT_THEMES ? list.map((t) => ({ ...t, name: tngText(this.i18n, 'tng.themeChanger.themes.' + t.name.toLowerCase(), undefined, t.name) })) : list;
  });

  protected isCurrent(t: TngThemeChoice): boolean {
    return (this.theme.brand() ?? this.themes()[0]?.color)?.toLowerCase() === t.color.toLowerCase();
  }

  protected pick(t: TngThemeChoice): void {
    this.theme.setBrand(t.color);
    this.changed.emit(t);
  }
}
