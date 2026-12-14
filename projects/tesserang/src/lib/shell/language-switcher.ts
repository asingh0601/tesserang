import { DOCUMENT } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, inject, input, model, output, ViewEncapsulation } from '@angular/core';
import { TngI18n, TngLanguage, TngTextPipe } from '../i18n/i18n';
import { TngIcon } from './icon';
import { TngPopup } from './popup';

const DEFAULT_KEY = 'tng-language';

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
  styles: `
    .tng-langswitch__flag { display: inline-block; width: 1.25rem; height: auto; border-radius: 2px; box-shadow: 0 0 0 1px var(--tng-border); vertical-align: middle; flex: none; }
    .tng-langswitch .tng-menu__item { display: flex; align-items: center; gap: 0.5rem; }
  `,
  template: `
    <tng-popup #p>
      <button trigger type="button" class="tng-iconbtn" aria-haspopup="listbox" [attr.aria-expanded]="p.open()" [attr.aria-label]="label() | tngText: 'tng.languageSwitcher.label' : 'Language'">
        @if (currentLang()?.flag; as f) {
          <img class="tng-langswitch__flag" [src]="f" alt="" width="20" height="15" />
        } @else {
          <tng-icon [name]="currentLang()?.icon || 'globe'" />
        }
        <span>{{ currentShort() }}</span>
      </button>
      <ul class="tng-menu" role="listbox" [attr.aria-label]="label() | tngText: 'tng.languageSwitcher.label' : 'Language'">
        @for (l of list(); track l.key) {
          <li role="option" [attr.aria-selected]="l.key === current()">
            <a class="tng-menu__item" [class.is-selected]="l.key === current()" [attr.href]="hrefFor()?.(l.key) ?? null" [attr.hreflang]="hrefFor() ? l.key : null" [attr.role]="hrefFor() ? null : 'button'" tabindex="0" (click)="$event.preventDefault(); choose(l.key); p.close()" (keydown.enter)="$event.preventDefault(); choose(l.key); p.close()">
              @if (l.flag) {
                <img class="tng-langswitch__flag" [src]="l.flag" alt="" width="20" height="15" />
              } @else if (l.icon) {
                <tng-icon [name]="l.icon" />
              }
              <span>{{ l.label }}</span>
              @if (l.key === current()) {
                <tng-icon name="check" />
              }
            </a>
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
  /** localStorage key of the saved choice (default `tng-language`). `null` turns remembering off. */
  readonly storageKey = input<string | null>(DEFAULT_KEY);
  /**
   * Makes each language an ordinary link, for sites whose languages live at their own address (`/es/...`): return the address for a language key.
   * The click still switches the language without a reload when JavaScript runs; search engines and middle-click get the real link.
   */
  readonly hrefFor = input<((key: string) => string) | null>(null);
  /** Emits the language code when the user picks a language. */
  readonly changed = output<string>();

  protected readonly list = computed(() => this.languages() ?? this.i18n?.languages() ?? []);
  private readonly current = computed(() => (this.i18n ? this.i18n.language() : this.value()));

  protected readonly currentLang = computed(() => this.list().find((x) => x.key === this.current()) ?? this.list()[0]);
  protected readonly currentShort = computed(() => {
    const l = this.currentLang();
    return l?.short ?? l?.key.toUpperCase() ?? '';
  });

  constructor() {
    afterNextRender(() => {
      let stored: string | null | undefined;
      try {
        stored = this.doc.defaultView?.localStorage.getItem(this.storageKey() ?? DEFAULT_KEY);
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
    void this.i18n?.use(key);
    try {
      this.storageKey() && this.doc.defaultView?.localStorage.setItem(this.storageKey()!, key);
    } catch {
      // ignore
    }
    this.changed.emit(key);
  }
}
