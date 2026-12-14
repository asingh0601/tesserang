import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injectable,
  Injector,
  input,
  OnInit,
  model,
  output,
  PLATFORM_ID,
  signal,
  Signal,
  untracked,
  ViewEncapsulation,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TngButton } from '../button/button';
import { TngDialog } from '../dialog/dialog';
import { tngUid } from '../overlay/overlay';
import { tngSafeUrl } from '../menu/safe-url';
import { TngToggleSwitch } from '../toggle-switch/toggle-switch';
import { TngI18n, TngTextPipe, tngText } from '../i18n/i18n';

/** One group of cookies or similar storage the visitor can allow or refuse. */
export interface TngConsentCategory {
  /** Stable key used in the saved record and in `TngConsent.has(id)`. */
  id: string;
  /** Short name shown next to the switch. */
  label: string;
  /** One or two sentences on what the category is used for. */
  description: string;
  /** Always on and not changeable (strictly necessary storage). */
  required?: boolean;
  /** Initial state of the switch in the preferences dialog before a choice is made. Default off. */
  defaultOn?: boolean;
}

/** The saved choice. */
export interface TngConsentRecord {
  /** Allowed state per category id. */
  categories: Record<string, boolean>;
  /** The consent `version` this choice was made under. */
  version: string | number;
  /** ISO date and time of the choice. */
  date: string;
}

/** Where the banner sits: a full-width bar, a card in the bottom-left corner or a card in the centre. */
/**
 * Where a choice is kept, when it must not be the library's own JSON record in localStorage. Pass it as `storage` of the banner.
 * `read` returns the saved choice or null; it is checked against `version` as usual.
 */
export interface TngConsentStorage {
  read(): TngConsentRecord | null;
  write(record: TngConsentRecord): void;
  clear(): void;
}

/**
 * A storage that keeps one plain word in localStorage, for sites that read the choice themselves before Angular starts
 * (for example `accepted` or `declined` from an inline script). Accepted turns every category on, declined turns every
 * category except the required ones off; a mixed choice counts as accepted when any optional category is on.
 */
export function tngPlainConsentStorage(options: { key: string; accepted?: string; declined?: string; categories?: TngConsentCategory[]; version?: string | number }): TngConsentStorage {
  const accepted = options.accepted ?? 'accepted';
  const declined = options.declined ?? 'declined';
  const cats = options.categories ?? TNG_DEFAULT_CONSENT_CATEGORIES;
  const ls = (): Storage | null => {
    try {
      return typeof localStorage === 'undefined' ? null : localStorage;
    } catch {
      return null;
    }
  };
  return {
    read() {
      const v = ls()?.getItem(options.key);
      if (v !== accepted && v !== declined) return null;
      const on = v === accepted;
      return { categories: Object.fromEntries(cats.map((c) => [c.id, c.required ? true : on])), version: options.version ?? 1, date: '' };
    },
    write(rec) {
      const optional = cats.filter((c) => !c.required);
      const any = optional.some((c) => rec.categories[c.id]);
      try {
        ls()?.setItem(options.key, any || !optional.length ? accepted : declined);
      } catch {
        // storage blocked
      }
    },
    clear() {
      try {
        ls()?.removeItem(options.key);
      } catch {
        // storage blocked
      }
    },
  };
}

export type TngConsentPosition = 'bar' | 'card' | 'center';

/** English defaults; pass `categories` to use your own. */
export const TNG_DEFAULT_CONSENT_CATEGORIES: TngConsentCategory[] = [
  {
    id: 'necessary',
    label: 'Strictly necessary',
    description: 'Needed for the site to work, for example to keep you signed in and remember this choice.',
    required: true,
  },
  {
    id: 'preferences',
    label: 'Preferences',
    description: 'Remember settings such as language, theme and layout.',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    description: 'Help us understand how the site is used so we can improve it. Data is aggregated.',
  },
  {
    id: 'marketing',
    label: 'Marketing',
    description: 'Used to show relevant offers and measure campaigns on this and other sites.',
  },
];

const DEFAULT_DESCRIPTION = 'We use cookies to run this site and, with your permission, to remember your preferences and understand how it is used. You can change your mind at any time.';
const DEFAULT_PREFS_DESCRIPTION = 'Choose which categories you allow. Strictly necessary storage cannot be switched off because the site does not work without it.';
const DEFAULT_DECLINED = 'You declined optional cookies. Some features may be unavailable.';
const DEFAULT_SAVED_MESSAGE = 'Your cookie choices have been saved.';

/**
 * Root service holding the visitor's consent. Gate scripts on it: `readonly analytics = inject(TngConsent).has('analytics')`
 * is a signal that turns true once the visitor allows that category. One consent per app.
 *
 * @example
 * ```ts
 * consent = inject(TngConsent);
 * ```
 */
@Injectable({ providedIn: 'root' })
export class TngConsent {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private key = 'tng-consent';
  private cookieName = '';
  private cookieDays = 180;
  private adapter: TngConsentStorage | null = null;

  /** The saved choice, or null when the visitor has not chosen (or it was reset). */
  readonly record = signal<TngConsentRecord | null>(null);
  /** True once a valid choice exists. */
  readonly decided = computed(() => this.record() !== null);
  /** Counts requests to reopen the preferences dialog; the banner component listens to it. */
  readonly preferencesRequests = signal(0);

  /** A signal that is true while the visitor has allowed the category. Always false before a choice. */
  has(category: string): Signal<boolean> {
    return computed(() => this.record()?.categories[category] === true);
  }

  /** Forgets the choice (storage and cookie) so the banner asks again. */
  reset(): void {
    this.removeStored();
    this.record.set(null);
  }

  /** Asks the banner component to open the preferences dialog, for a "Cookie settings" link in a footer. */
  openPreferences(): void {
    this.preferencesRequests.update((n) => n + 1);
  }

  /** @internal Sets where the choice is stored; called by the banner component. */
  configure(storageKey: string, cookieName: string, cookieDays: number, storage: TngConsentStorage | null = null): void {
    this.adapter = storage;
    this.key = storageKey;
    this.cookieName = cookieName;
    this.cookieDays = cookieDays;
  }

  /** @internal Reads the stored choice; it counts only when it was made under `version`. */
  load(version: string | number): TngConsentRecord | null {
    const rec = this.read();
    const ok = rec && String(rec.version) === String(version) ? rec : null;
    this.record.set(ok);
    return ok;
  }

  /** @internal Stores and publishes a choice. */
  save(rec: TngConsentRecord): void {
    this.record.set(rec);
    if (!this.browser) return;
    if (this.adapter) return this.adapter.write(rec);
    try {
      this.doc.defaultView?.localStorage.setItem(this.key, JSON.stringify(rec));
    } catch {
      // Storage blocked or full: the choice still applies for this visit.
    }
    if (this.cookieName) {
      try {
        const secure = this.doc.defaultView?.location.protocol === 'https:' ? '; Secure' : '';
        this.doc.cookie = `${this.cookieName}=${encodeURIComponent(JSON.stringify(rec))}; Max-Age=${Math.round(this.cookieDays * 86400)}; Path=/; SameSite=Lax${secure}`;
      } catch {
        // Cookies blocked.
      }
    }
  }

  private read(): TngConsentRecord | null {
    if (!this.browser) return null;
    if (this.adapter) return this.adapter.read();
    let raw: string | null = null;
    try {
      raw = this.doc.defaultView?.localStorage.getItem(this.key) ?? null;
    } catch {
      raw = null;
    }
    if (!raw && this.cookieName) {
      try {
        const m = this.doc.cookie.split('; ').find((c) => c.startsWith(this.cookieName + '='));
        raw = m ? decodeURIComponent(m.slice(this.cookieName.length + 1)) : null;
      } catch {
        raw = null;
      }
    }
    if (!raw) return null;
    try {
      const v = JSON.parse(raw) as Partial<TngConsentRecord>;
      if (v && typeof v === 'object' && v.categories && typeof v.categories === 'object' && v.version !== undefined) {
        return { categories: v.categories, version: v.version, date: String(v.date ?? '') };
      }
    } catch {
      // Corrupt value: ask again.
    }
    return null;
  }

  private removeStored(): void {
    if (!this.browser) return;
    if (this.adapter) return this.adapter.clear();
    try {
      this.doc.defaultView?.localStorage.removeItem(this.key);
    } catch {
      // ignore
    }
    if (this.cookieName) {
      try {
        this.doc.cookie = `${this.cookieName}=; Max-Age=0; Path=/; SameSite=Lax`;
      } catch {
        // ignore
      }
    }
  }
}

/**
 * A cookie consent banner with a preferences dialog. It appears until the visitor chooses and then remembers the
 * choice in localStorage (and optionally a cookie); change `version` to ask again.
 *
 * Designed without dark patterns: "Reject non-essential" and "Accept all" are the same size, weight and colour, the
 * banner never blocks the page, nothing is pre-selected except what you mark `defaultOn`, and closing the preferences
 * dialog without saving counts as no choice.
 *
 * The banner is non-modal and does not take focus; the preferences dialog is modal, traps focus, closes on Escape and
 * returns focus to the button that opened it. Read the result through the `TngConsent` service.
 *
 * @example
 * ```html
 * <tng-cookie-consent
 *   storageKey="my-app-consent"
 *   position="bar"
 *   policyUrl="/privacy"
 *   (consentChange)="onChoice($event)"
 * />
 * ```
 */
@Component({
  selector: 'tng-cookie-consent',
  imports: [FormsModule, TngButton, TngDialog, TngToggleSwitch, TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './cookie-consent.scss',
  host: { class: 'tng-cookie-consent-host' },
  template: `
    @if (open()) {
      <div
        class="tng-consent"
        [class.tng-consent--bar]="position() === 'bar'"
        [class.tng-consent--card]="position() === 'card'"
        [class.tng-consent--center]="position() === 'center'"
        [class.tng-consent--inline]="inline()"
        [class.tng-consent--ssr]="renderOnServer()"
        role="region"
        [attr.aria-labelledby]="titleId"
      >
        <div class="tng-consent__text">
          <div class="tng-consent__title" [id]="titleId">{{ title() | tngText: 'tng.cookieConsent.title' : 'We value your privacy' }}</div>
          <p class="tng-consent__desc">
            {{ description() | tngText: 'tng.cookieConsent.description' : DEFAULT_DESCRIPTION }}
            @if (safePolicy(); as href) {
              <a class="tng-consent__link" [href]="href">{{ policyLabel() | tngText: 'tng.cookieConsent.policyLabel' : 'Read our cookie policy' }}</a>
            }
          </p>
        </div>
        <div class="tng-consent__actions">
          <button type="button" tng-button class="tng-consent__btn" (click)="rejectNonEssential()">{{ rejectLabel() | tngText: 'tng.cookieConsent.rejectLabel' : 'Reject non-essential' }}</button>
          <button type="button" tng-button class="tng-consent__btn" (click)="acceptAll()">{{ acceptLabel() | tngText: 'tng.cookieConsent.acceptLabel' : 'Accept all' }}</button>
          <button type="button" tng-button variant="outline" class="tng-consent__btn" (click)="openPreferences()">{{ customiseLabel() | tngText: 'tng.cookieConsent.customiseLabel' : 'Customise' }}</button>
        </div>
      </div>
    }
    @if (declinedNotice()) {
      <div
        class="tng-consent tng-consent--declined"
        [class.tng-consent--bar]="position() === 'bar'"
        [class.tng-consent--card]="position() === 'card'"
        [class.tng-consent--center]="position() === 'center'"
        [class.tng-consent--inline]="inline()"
        role="region"
        [attr.aria-label]="declinedText() | tngText: 'tng.cookieConsent.declinedText' : DEFAULT_DECLINED"
      >
        <p class="tng-consent__desc">{{ declinedText() | tngText: 'tng.cookieConsent.declinedText' : DEFAULT_DECLINED }}</p>
        <div class="tng-consent__actions">
          <button type="button" tng-button class="tng-consent__btn" (click)="acceptAll()">{{ declinedActionLabel() | tngText: 'tng.cookieConsent.declinedActionLabel' : 'Accept' }}</button>
        </div>
      </div>
    }
    <div class="tng-consent__sr" role="status" aria-live="polite">{{ announcement() }}</div>

    <tng-dialog [(visible)]="prefsOpen" [header]="preferencesTitle() | tngText: 'tng.cookieConsent.preferencesTitle' : 'Cookie preferences'" [closeLabel]="closeLabel() | tngText: 'tng.cookieConsent.closeLabel' : 'Close'" width="34rem">
      <p class="tng-consent__intro">{{ preferencesDescription() | tngText: 'tng.cookieConsent.preferencesDescription' : DEFAULT_PREFS_DESCRIPTION }}</p>
      <ul class="tng-consent__list">
        @for (c of shownCategories(); track c.id) {
          <li class="tng-consent__cat">
            <div class="tng-consent__cat-text">
              <label class="tng-consent__cat-label" [for]="switchId(c.id)">{{ c.label }}</label>
              <p class="tng-consent__cat-desc">{{ c.description }}</p>
            </div>
            <div class="tng-consent__cat-switch">
              @if (c.required) {
                <span class="tng-consent__always">{{ requiredLabel() | tngText: 'tng.cookieConsent.requiredLabel' : 'Always active' }}</span>
              }
              <tng-toggle-switch
                [inputId]="switchId(c.id)"
                [disabled]="!!c.required"
                [ngModel]="c.required ? true : !!draft()[c.id]"
                (ngModelChange)="setDraft(c.id, $event)"
              />
            </div>
          </li>
        }
      </ul>
      <div tngFooter class="tng-consent__dialog-actions">
        <button type="button" tng-button (click)="rejectNonEssential()">{{ rejectLabel() | tngText: 'tng.cookieConsent.rejectLabel' : 'Reject non-essential' }}</button>
        <button type="button" tng-button (click)="acceptAll()">{{ acceptLabel() | tngText: 'tng.cookieConsent.acceptLabel' : 'Accept all' }}</button>
        <button type="button" tng-button variant="outline" (click)="saveChoices()">{{ saveLabel() | tngText: 'tng.cookieConsent.saveLabel' : 'Save choices' }}</button>
      </div>
    </tng-dialog>
  `,
})
export class TngCookieConsent implements OnInit {
  private readonly svc = inject(TngConsent);
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Categories shown in the preferences dialog. Mark strictly necessary ones `required`. Defaults to necessary, preferences, analytics and marketing. */
  readonly categories = input<TngConsentCategory[]>(TNG_DEFAULT_CONSENT_CATEGORIES);
  /** localStorage key the choice is saved under. */
  readonly storageKey = input('tng-consent');
  /** Your own place to keep the choice (see {@link tngPlainConsentStorage}); replaces localStorage and the cookie. */
  readonly storage = input<TngConsentStorage | null>(null);
  /** Also write the choice to a cookie with this name (for servers that read it). Empty (default) writes none. */
  readonly cookieName = input('');
  /** Lifetime of the optional cookie in days. */
  readonly cookieDays = input(180);
  /** Consent version; raising it discards an older saved choice and asks again. */
  readonly version = input<string | number>(1);
  /** Where the banner sits: bar (full width at the bottom), card (bottom-left) or center. */
  readonly position = input<TngConsentPosition>('bar');
  /** Render in the page flow instead of fixed to the viewport, for demos and previews. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** Whether the banner is showing. It opens by itself when there is no valid saved choice and closes after a choice. */
  readonly open = model(false);

  /** Banner heading. */
  readonly title = input('We value your privacy');
  /** Banner text. */
  readonly description = input(DEFAULT_DESCRIPTION);
  /** Address of the privacy or cookie policy; the link is hidden when empty. Only http, https, mailto, tel and relative addresses are used. */
  readonly policyUrl = input('');
  /** Text of the policy link. */
  readonly policyLabel = input('Read our cookie policy');
  /** Label of the button that refuses everything except required categories. */
  readonly rejectLabel = input('Reject non-essential');
  /** Label of the button that allows every category. */
  readonly acceptLabel = input('Accept all');
  /** Label of the button that opens the preferences dialog. */
  readonly customiseLabel = input('Customise');
  /** Label of the button that saves the switches in the preferences dialog. */
  readonly saveLabel = input('Save choices');
  /** Title of the preferences dialog. */
  readonly preferencesTitle = input('Cookie preferences');
  /** Intro text of the preferences dialog. */
  readonly preferencesDescription = input(DEFAULT_PREFS_DESCRIPTION);
  /** Text beside the switch of a required category. */
  readonly requiredLabel = input('Always active');
  /** Accessible label of the dialog close button. */
  readonly closeLabel = input('Close');
  /** Screen reader message announced after a choice is saved. */
  readonly savedMessage = input(DEFAULT_SAVED_MESSAGE);

  /**
   * Draws the bar on the server (and in the first browser render, so hydration matches) before the visitor's choice is known, so a bar that is
   * part of the first paint does not shift the layout later. The browser then closes it when a valid choice exists. Hide it before first paint with an
   * inline script that sets the attribute named by `answeredAttribute` on `<html>` when the choice is already stored.
   */
  readonly renderOnServer = input(false, { transform: booleanAttribute });
  /** Name of the attribute on `<html>` that hides a server-drawn bar while it is present (default `data-tng-consent-answered`). The component sets it once a choice exists and removes it on reset. For another name add `:root[name] .tng-consent--ssr { display: none }` to your styles. */
  readonly answeredAttribute = input('data-tng-consent-answered');
  /** After a refusal, keeps a small notice with an Accept button on screen (so the visitor can change their mind in one click). */
  readonly showDeclinedNotice = input(false, { transform: booleanAttribute });
  /** Text of the notice shown after a refusal. */
  readonly declinedText = input(DEFAULT_DECLINED);
  /** Label of the button in the notice shown after a refusal. */
  readonly declinedActionLabel = input('Accept');

  /** Emits the saved choice after the visitor accepts, rejects or saves. */
  readonly consentChange = output<TngConsentRecord>();
  /** Emits the saved choice when the visitor allows at least one optional category (accept all, or saved switches). */
  readonly accepted = output<TngConsentRecord>();
  /** Emits the saved choice when the visitor allows no optional category (reject, or all switches off). Use it to clear storage you own. */
  readonly declined = output<TngConsentRecord>();

  protected readonly titleId = tngUid('tng-consent-title');
  protected readonly prefsOpen = signal(false);
  protected readonly draft = signal<Record<string, boolean>>({});
  protected readonly announcement = signal('');
  protected readonly safePolicy = computed(() => tngSafeUrl(this.policyUrl()));
  private readonly i18n = inject(TngI18n);
  protected readonly DEFAULT_DESCRIPTION = DEFAULT_DESCRIPTION;
  protected readonly DEFAULT_DECLINED = DEFAULT_DECLINED;
  /** True when a valid choice exists and it allows no optional category. */
  private readonly isDeclined = computed(() => {
    const rec = this.svc.record();
    return !!rec && !this.categories().some((c) => !c.required && rec.categories[c.id] === true);
  });
  protected readonly declinedNotice = computed(() => this.showDeclinedNotice() && !this.open() && this.isDeclined());
  protected readonly DEFAULT_PREFS_DESCRIPTION = DEFAULT_PREFS_DESCRIPTION;
  /** The categories with the built-in ones translated (a category the app wrote itself is shown as given). */
  protected readonly shownCategories = computed(() =>
    this.categories().map((c) => {
      const d = TNG_DEFAULT_CONSENT_CATEGORIES.find((x) => x.id === c.id);
      if (!d) return c;
      return {
        ...c,
        label: tngText(this.i18n, `tng.cookieConsent.categories.${c.id}.label`, c.label, d.label),
        description: tngText(this.i18n, `tng.cookieConsent.categories.${c.id}.description`, c.description, d.description),
      };
    }),
  );

  private previous: HTMLElement | null = null;
  private loaded = false;

  ngOnInit(): void {
    // Server and first browser render agree: the bar is drawn, and the browser closes it when a choice is stored.
    if (this.renderOnServer() && !this.open()) this.open.set(true);
  }

  constructor() {
    effect(() => {
      const key = this.storageKey();
      const cookie = this.cookieName();
      const days = this.cookieDays();
      const version = this.version();
      this.storage();
      if (!this.browser) return;
      untracked(() => {
        this.svc.configure(key, cookie, days, this.storage());
        const rec = this.svc.load(version);
        this.loaded = true;
        this.setOpen(!rec);
      });
    });
    // reset() elsewhere clears the record: ask again.
    effect(() => {
      const rec = this.svc.record();
      if (this.loaded && !rec) untracked(() => this.setOpen(true));
    });
    // The attribute that hides a server-drawn bar before paint follows the stored choice.
    effect(() => {
      const name = this.answeredAttribute();
      const answered = !!this.svc.record();
      if (!this.browser || !name || !/^[a-z][a-z0-9-]*$/i.test(name)) return;
      const root = this.doc.documentElement;
      if (answered) root.setAttribute(name, '');
      else root.removeAttribute(name);
    });
    effect(() => {
      const n = this.svc.preferencesRequests();
      if (n > 0) untracked(() => this.openPreferences());
    });
  }

  /** Opens the preferences dialog (the Customise button does the same). */
  openPreferences(): void {
    this.draft.set(this.initialDraft());
    this.prefsOpen.set(true);
  }

  /** Allows every category and saves. */
  acceptAll(): void {
    const c: Record<string, boolean> = {};
    for (const cat of this.categories()) c[cat.id] = true;
    this.commit(c);
  }

  /** Allows only the required categories and saves. */
  rejectNonEssential(): void {
    const c: Record<string, boolean> = {};
    for (const cat of this.categories()) c[cat.id] = !!cat.required;
    this.commit(c);
  }

  /** Saves the switches as set in the preferences dialog. */
  saveChoices(): void {
    const d = this.draft();
    const c: Record<string, boolean> = {};
    for (const cat of this.categories()) c[cat.id] = !!cat.required || !!d[cat.id];
    this.commit(c);
  }

  protected switchId(id: string): string {
    return `${this.titleId}-${id}`;
  }

  protected setDraft(id: string, on: boolean): void {
    this.draft.update((d) => ({ ...d, [id]: !!on }));
  }

  private initialDraft(): Record<string, boolean> {
    const rec = this.svc.record();
    const d: Record<string, boolean> = {};
    for (const cat of this.categories()) d[cat.id] = cat.required ? true : rec ? rec.categories[cat.id] === true : !!cat.defaultOn;
    return d;
  }

  private setOpen(v: boolean): void {
    if (v && !this.open()) this.previous = this.doc.activeElement as HTMLElement | null;
    this.open.set(v);
  }

  private commit(categories: Record<string, boolean>): void {
    const rec: TngConsentRecord = { categories, version: this.version(), date: new Date().toISOString() };
    this.svc.save(rec);
    const prev = this.previous;
    this.previous = null;
    this.prefsOpen.set(false);
    this.open.set(false);
    this.announcement.set('');
    afterNextRender(
      () => {
        this.announcement.set(tngText(this.i18n, 'tng.cookieConsent.savedMessage', this.savedMessage(), DEFAULT_SAVED_MESSAGE));
        const a = this.doc.activeElement;
        // The button that had focus is gone; hand focus back to where the visitor was before the banner.
        if ((!a || a === this.doc.body) && prev && prev !== this.doc.body && this.doc.contains(prev) && !this.host.nativeElement.contains(prev)) prev.focus();
      },
      { injector: this.injector },
    );
    this.consentChange.emit(rec);
    if (this.categories().some((c) => !c.required && categories[c.id])) this.accepted.emit(rec);
    else this.declined.emit(rec);
  }
}
