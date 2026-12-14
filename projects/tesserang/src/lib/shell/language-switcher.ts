import { DOCUMENT } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, inject, input, model, output, ViewEncapsulation } from '@angular/core';
import { TngI18n, TngLanguage, TngTextPipe } from '../i18n/i18n';
import { TngIcon } from './icon';
import { TngPopup } from './popup';

const STORAGE_KEY = 'tng-language';

/**
 * Picks a language. With `provideTngI18n()` it needs no inputs: it lists the configured languages and
 * switches `TngI18n`, which also loads that language's JSON. Without it, it only holds the choice and
 * tells you (`changed`), so you can wire it to ngx-translate, Angular i18n or anything else.
 * The choice is stored and restored.
 * `<tng-language-switcher />` or `<tng-language-switcher [languages]="langs" [(value)]="lang" (changed)="load($event)" />`
 *
 * @example
 * ```html
 * <tng-language-switcher [languages]="languages" [(value)]="language" (changed)="load($event)" />
 * ```
 */
@Component({
  selector: 'tng-language-switcher',
  imports: [TngIcon, TngPopup, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'tng-langswitch' },
  template: `
    <tng-popup #p>
      <button trigger type="button" class="tng-iconbtn" aria-haspopup="listbox" [attr.aria-expanded]="p.open()" [attr.aria-label]="label() | tngText: 'tng.languageSwitcher.label' : 'Language'">
        <tng-icon name="globe" />
        <span>{{ currentShort() }}</span>
      </button>
      <ul class="tng-menu" role="listbox" [attr.aria-label]="label() | tngText: 'tng.languageSwitcher.label' : 'Language'">
        @for (l of list(); track l.key) {
          <li role="option" [attr.aria-selected]="l.key === current()">
            <button type="button" class="tng-menu__item" [class.is-selected]="l.key === current()" (click)="choose(l.key); p.close()">
              <span>{{ l.label }}</span>
              @if (l.key === current()) {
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
  private readonly i18n = inject(TngI18n, { optional: true });

  /** Languages the user can choose from. Optional when `provideTngI18n()` is used. */
  readonly languages = input<TngLanguage[]>();
  /** The selected language key. Two way bindable. */
  readonly value = model<string>();
  /** Accessible name of the switcher. */
  readonly label = input('Language');
  /** Emits the language code when the user picks a language. */
  readonly changed = output<string>();

  protected readonly list = computed(() => this.languages() ?? this.i18n?.languages() ?? []);
  private readonly current = computed(() => (this.i18n ? this.i18n.language() : this.value()));

  protected readonly currentShort = computed(() => {
    const l = this.list().find((x) => x.key === this.current()) ?? this.list()[0];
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
      const known = (k: string | null | undefined) => !!k && this.list().some((l) => l.key === k);
      if (this.i18n && !this.value()) {
        // the service already restored the stored choice
        this.value.set(this.i18n.language());
        return;
      }
      if (known(this.value())) return;
      if (stored && known(stored)) {
        // a choice from an earlier visit: apply it and tell the app
        this.value.set(stored);
        this.changed.emit(stored);
      } else if (this.list()[0]) {
        this.value.set(this.list()[0].key);
      }
    });
  }

  protected choose(key: string): void {
    this.value.set(key);
    this.i18n?.use(key);
    try {
      this.doc.defaultView?.localStorage.setItem(STORAGE_KEY, key);
    } catch {
      // ignore
    }
    this.changed.emit(key);
  }
}
