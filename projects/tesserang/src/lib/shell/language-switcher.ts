import { DOCUMENT } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, inject, input, model, output, ViewEncapsulation } from '@angular/core';
import { TngIcon } from './icon';
import { TngPopup } from './popup';

export interface TngLanguage {
  key: string;
  label: string;
  /** Short text shown on the button, defaults to the upper case key. */
  short?: string;
}

const STORAGE_KEY = 'tng-language';

/**
 * Picks a language. It only holds the choice and tells you (`changed`); wire it to
 * ngx-translate, Angular i18n or anything else. The choice is stored and restored.
 * `<tng-language-switcher [languages]="langs" [(value)]="lang" (changed)="translate.use($event)" />`
 */
@Component({
  selector: 'tng-language-switcher',
  imports: [TngIcon, TngPopup],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-langswitch' },
  template: `
    <tng-popup #p>
      <button trigger type="button" class="tng-iconbtn" aria-haspopup="listbox" [attr.aria-expanded]="p.open()" [attr.aria-label]="label()">
        <tng-icon name="globe" />
        <span>{{ currentShort() }}</span>
      </button>
      <ul class="tng-menu" role="listbox" [attr.aria-label]="label()">
        @for (l of languages(); track l.key) {
          <li role="option" [attr.aria-selected]="l.key === value()">
            <button type="button" class="tng-menu__item" [class.is-selected]="l.key === value()" (click)="choose(l.key); p.close()">
              <span>{{ l.label }}</span>
              @if (l.key === value()) {
                <tng-icon name="check" />
              }
            </button>
          </li>
        }
      </ul>
    </tng-popup>
  `,
})
export class TngLanguageSwitcher {
  private readonly doc = inject(DOCUMENT);

  readonly languages = input.required<TngLanguage[]>();
  /** The selected language key. Two way bindable. */
  readonly value = model<string>();
  readonly label = input('Language');
  readonly changed = output<string>();

  protected readonly currentShort = computed(() => {
    const l = this.languages().find((x) => x.key === this.value()) ?? this.languages()[0];
    return l?.short ?? l?.key.toUpperCase() ?? '';
  });

  constructor() {
    afterNextRender(() => {
      let stored: string | null | undefined;
      try {
        stored = this.doc.defaultView?.localStorage.getItem(STORAGE_KEY);
      } catch {
        stored = null;
      }
      const known = (k: string | null | undefined) => !!k && this.languages().some((l) => l.key === k);
      if (known(this.value())) return;
      if (stored && known(stored)) {
        // a choice from an earlier visit: apply it and tell the app
        this.value.set(stored);
        this.changed.emit(stored);
      } else if (this.languages()[0]) {
        this.value.set(this.languages()[0].key);
      }
    });
  }

  protected choose(key: string): void {
    this.value.set(key);
    try {
      this.doc.defaultView?.localStorage.setItem(STORAGE_KEY, key);
    } catch {
      // ignore
    }
    this.changed.emit(key);
  }
}
