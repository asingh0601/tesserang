import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton } from 'tesserang';
import { TngCheckbox } from 'tesserang';
import { TngCopyButton } from 'tesserang';
import { TngDialog } from 'tesserang';
import { TngInputText } from 'tesserang';
import { tngUid } from 'tesserang';
import { TngSelect } from 'tesserang';
import { TngI18n, tngText } from 'tesserang';
import {
  tngAbsoluteTime,
  tngIsoTime,
  tngMaskSecret,
  tngNowSignal,
  tngAuthRelativeTime,
  TngDateInput,
} from './auth-utils';

/** An API key as the list shows it. The full secret is never part of it: only the first characters (`prefix`). */
export interface TngApiKey {
  /** Id of the key, passed back on revoke. */
  id: string;
  /** Name the owner gave the key. */
  name: string;
  /** The first characters of the key, enough to recognise it. Never the whole key. */
  prefix: string;
  /** When the key was created. */
  createdAt: TngDateInput;
  /** When the key was last used; empty means never. */
  lastUsedAt?: TngDateInput | null;
  /** Scope values the key has. */
  scopes: string[];
  /** When the key stops working; empty means it does not expire. */
  expiresAt?: TngDateInput | null;
  /** True once the key was revoked. */
  revoked?: boolean;
}

/** A permission a key can be given. */
export interface TngApiKeyScope {
  /** Value sent on create. */
  value: string;
  /** Text shown to the user. */
  label: string;
  /** Optional help text under the label. */
  description?: string;
}

/** A key that was just created. Pass it once through `newKey`; the secret is shown a single time. */
export interface TngNewApiKey {
  /** Name of the key, for the heading of the panel. */
  name: string;
  /** The full secret. Not kept by the list after the panel is dismissed. */
  secret: string;
}

/** An expiry choice of the create dialog. */
export interface TngApiKeyExpiry {
  /** Days until the key expires; null for never. */
  days: number | null;
  /** Text shown to the user. */
  label: string;
}

/** What `create` emits. */
export interface TngApiKeyCreate {
  name: string;
  scopes: string[];
  /** Days until it expires, or null for no expiry. */
  expiresInDays: number | null;
}

/** Status of a key: active, expired or revoked. */
export type TngApiKeyStatus = 'active' | 'expired' | 'revoked';

/** Works out the status of a key at a moment. A revoked key stays revoked even if it also expired. */
export function tngApiKeyStatus(key: Pick<TngApiKey, 'revoked' | 'expiresAt'>, now: TngDateInput = Date.now()): TngApiKeyStatus {
  if (key.revoked) return 'revoked';
  if (key.expiresAt !== null && key.expiresAt !== undefined) {
    const e = key.expiresAt instanceof Date ? key.expiresAt.getTime() : typeof key.expiresAt === 'number' ? key.expiresAt : Date.parse(key.expiresAt);
    const n = now instanceof Date ? now.getTime() : typeof now === 'number' ? now : Date.parse(now);
    if (Number.isFinite(e) && Number.isFinite(n) && e <= n) return 'expired';
  }
  return 'active';
}

/** Every text of the key list. Pass only those you want to change. `{name}` is replaced where it appears. */
export interface TngApiKeyLabels {
  title: string;
  create: string;
  empty: string;
  emptyText: string;
  created: string;
  lastUsed: string;
  neverUsed: string;
  expires: string;
  expired: string;
  neverExpires: string;
  active: string;
  statusExpired: string;
  statusRevoked: string;
  revoke: string;
  revokeTitle: string;
  revokeText: string;
  revokeConfirm: string;
  cancel: string;
  createTitle: string;
  nameLabel: string;
  namePlaceholder: string;
  scopesLabel: string;
  expiryLabel: string;
  createSubmit: string;
  requiredName: string;
  requiredScope: string;
  newKeyTitle: string;
  newKeyWarning: string;
  hiddenKey: string;
  reveal: string;
  copy: string;
  copied: string;
  dismiss: string;
  justNow: string;
}

const DEFAULT_LABELS: TngApiKeyLabels = {
  title: 'API keys',
  create: 'Create key',
  empty: 'No API keys yet',
  emptyText: 'Create a key to let a script or an app use the API on your behalf.',
  created: 'Created',
  lastUsed: 'Last used',
  neverUsed: 'Never used',
  expires: 'Expires',
  expired: 'Expired',
  neverExpires: 'Never expires',
  active: 'Active',
  statusExpired: 'Expired',
  statusRevoked: 'Revoked',
  revoke: 'Revoke',
  revokeTitle: 'Revoke this key?',
  revokeText: 'Anything that uses "{name}" stops working straight away. This cannot be undone.',
  revokeConfirm: 'Revoke key',
  cancel: 'Cancel',
  createTitle: 'Create an API key',
  nameLabel: 'Name',
  namePlaceholder: 'For example: Billing export',
  scopesLabel: 'Permissions',
  expiryLabel: 'Expires',
  createSubmit: 'Create key',
  requiredName: 'Give the key a name.',
  requiredScope: 'Choose at least one permission.',
  newKeyTitle: 'Your new key: {name}',
  newKeyWarning: 'Copy this key now and store it somewhere safe. You will not see it again.',
  hiddenKey: 'Key hidden',
  reveal: 'Show key',
  copy: 'Copy key',
  copied: 'Key copied',
  dismiss: 'I have saved the key',
  justNow: 'just now',
};

const DEFAULT_EXPIRY: TngApiKeyExpiry[] = [
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
  { days: 365, label: '1 year' },
  { days: null, label: 'No expiry' },
];

/**
 * A list of API keys with create and revoke. A key is shown by name, prefix, scopes, dates and status; the secret of an
 * existing key is never shown. A key just created is passed in `newKey` and shown once, masked, with copy and reveal.
 * The component makes no requests: it emits `create` and `revoke` and the app does the work.
 *
 * @example
 * ```html
 * <tng-api-key-list
 *   [keys]="keys()"
 *   [scopes]="scopes"
 *   [newKey]="newKey()"
 *   (create)="create($event)"
 *   (revoke)="revoke($event)"
 *   (newKeyDismissed)="newKey.set(null)" />
 * ```
 */
@Component({
  selector: 'tng-api-key-list',
  imports: [FormsModule, TngButton, TngCheckbox, TngCopyButton, TngDialog, TngInputText, TngSelect],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './api-key-list.scss',
  host: { class: 'tng-keys' },
  template: `
    <div class="tng-keys__head">
      <h2 class="tng-keys__title" [id]="uid + '-title'">{{ t().title }}</h2>
      @if (canCreate()) {
        <button #createBtn tng-button type="button" [loading]="creating()" (click)="openCreate()">{{ t().create }}</button>
      }
    </div>

    @if (shownNewKey(); as nk) {
      <section #newPanel class="tng-keys__new" tabindex="-1" [attr.aria-labelledby]="uid + '-new'">
        <h3 class="tng-keys__new-title" [id]="uid + '-new'">{{ fill(t().newKeyTitle, nk.name) }}</h3>
        <p class="tng-keys__warn" role="alert">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l10 18H2zM12 10v5M12 18h.01" /></svg>
          <span>{{ t().newKeyWarning }}</span>
        </p>
        <div class="tng-keys__secret">
          <code class="tng-keys__code" [attr.role]="revealed() ? null : 'img'" [attr.aria-label]="revealed() ? null : t().hiddenKey">{{ revealed() ? nk.secret : mask(nk.secret) }}</code>
          <button type="button" class="tng-keys__icon" [attr.aria-pressed]="revealed()" [attr.aria-label]="t().reveal" [title]="t().reveal" (click)="revealed.set(!revealed())">
            @if (revealed()) {
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 6.2A9.6 9.6 0 0112 6c5 0 8.5 4.2 9.5 6-.5 1-1.6 2.5-3.2 3.8M6.7 7.7C4.6 9 3.3 10.8 2.5 12c1 1.8 4.5 6 9.5 6 1.5 0 2.8-.4 4-.9M9.9 9.9a3 3 0 004.2 4.2" /></svg>
            } @else {
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12C3.5 10.2 7 6 12 6s8.5 4.2 9.5 6c-1 1.8-4.5 6-9.5 6s-8.5-4.2-9.5-6zM9 12a3 3 0 106 0 3 3 0 10-6 0" /></svg>
            }
          </button>
          <tng-copy-button [value]="nk.secret" [ariaLabel]="t().copy" [label]="t().copy" [copiedLabel]="t().copied" />
        </div>
        <button tng-button type="button" variant="outline" (click)="dismissNew(nk)">{{ t().dismiss }}</button>
      </section>
    }

    @if (rows().length === 0) {
      <div class="tng-keys__empty">
        <strong>{{ t().empty }}</strong>
        <span>{{ t().emptyText }}</span>
      </div>
    } @else {
      <ul class="tng-keys__list" [attr.aria-labelledby]="uid + '-title'">
        @for (r of rows(); track $index) {
          <li class="tng-keys__item" [class.tng-keys__item--off]="r.status !== 'active'">
            <div class="tng-keys__main">
              <div class="tng-keys__line">
                <span class="tng-keys__name">{{ r.key.name }}</span>
                <span class="tng-keys__chip" [class]="'tng-keys__chip tng-keys__chip--' + r.status">{{ r.statusText }}</span>
              </div>
              <code class="tng-keys__prefix">{{ r.prefix }}</code>
              <dl class="tng-keys__meta">
                <div><dt>{{ t().created }}</dt><dd><time [attr.datetime]="r.createdIso" [title]="r.createdAbs">{{ r.created }}</time></dd></div>
                <div><dt>{{ t().lastUsed }}</dt><dd>@if (r.lastUsedIso) { <time [attr.datetime]="r.lastUsedIso" [title]="r.lastUsedAbs">{{ r.lastUsed }}</time> } @else { {{ t().neverUsed }} }</dd></div>
                <div><dt>{{ r.status === 'expired' ? t().expired : t().expires }}</dt><dd>@if (r.expiresIso) { <time [attr.datetime]="r.expiresIso" [title]="r.expiresAbs">{{ r.expires }}</time> } @else { {{ t().neverExpires }} }</dd></div>
              </dl>
              @if (r.scopes.length) {
                <ul class="tng-keys__scopes" [attr.aria-label]="t().scopesLabel">
                  @for (s of r.scopes; track s) {
                    <li>{{ s }}</li>
                  }
                </ul>
              }
            </div>
            @if (r.status === 'active') {
              <button tng-button type="button" variant="outline" size="sm" class="tng-keys__revoke" [attr.aria-label]="t().revoke + ' ' + r.key.name" (click)="askRevoke(r.key)">{{ t().revoke }}</button>
            }
          </li>
        }
      </ul>
    }

    <tng-dialog [(visible)]="createOpen" [header]="t().createTitle" width="28rem">
      <form class="tng-keys__form" novalidate ngNoForm [id]="uid + '-form'" (submit)="submitCreate($event)">
        <div class="tng-keys__field">
          <label [for]="uid + '-name'">{{ t().nameLabel }}</label>
          <input
            tngInputText
            fluid
            type="text"
            maxlength="64"
            autocomplete="off"
            [id]="uid + '-name'"
            [placeholder]="t().namePlaceholder"
            [invalid]="!!createErrors().name && attempted()"
            [attr.aria-invalid]="createErrors().name && attempted() ? 'true' : null"
            [attr.aria-describedby]="createErrors().name && attempted() ? uid + '-name-err' : null"
            [value]="formName()"
            (input)="formName.set($any($event.target).value)"
          />
          @if (createErrors().name && attempted()) {
            <p class="tng-keys__error" [id]="uid + '-name-err'">{{ createErrors().name }}</p>
          }
        </div>
        @if (scopeList().length) {
          <fieldset class="tng-keys__field tng-keys__scopes-field" [attr.aria-describedby]="createErrors().scopes && attempted() ? uid + '-scope-err' : null">
            <legend>{{ t().scopesLabel }}</legend>
            @for (s of scopeList(); track s.value) {
              <div class="tng-keys__check">
                <tng-checkbox [inputId]="uid + '-s-' + s.value" [value]="s.value" [ngModel]="formScopes()" (ngModelChange)="formScopes.set($event)" />
                <label [for]="uid + '-s-' + s.value">
                  {{ s.label }}
                  @if (s.description) {
                    <small>{{ s.description }}</small>
                  }
                </label>
              </div>
            }
            @if (createErrors().scopes && attempted()) {
              <p class="tng-keys__error" [id]="uid + '-scope-err'">{{ createErrors().scopes }}</p>
            }
          </fieldset>
        }
        <div class="tng-keys__field">
          <label [for]="uid + '-exp'">{{ t().expiryLabel }}</label>
          <tng-select fluid [inputId]="uid + '-exp'" [options]="expiryChoices()" optionLabel="label" optionValue="value" [ngModel]="formExpiry()" (ngModelChange)="formExpiry.set($event)" />
        </div>
      </form>
      <div tngFooter class="tng-keys__footer">
        <button tng-button type="button" variant="text" (click)="createOpen.set(false)">{{ t().cancel }}</button>
        <button tng-button type="submit" [attr.form]="uid + '-form'">{{ t().createSubmit }}</button>
      </div>
    </tng-dialog>

    <tng-dialog [visible]="!!revokeTarget()" (visibleChange)="!$event && revokeTarget.set(null)" [header]="t().revokeTitle" width="26rem">
      <p class="tng-keys__confirm">{{ fill(t().revokeText, revokeTarget()?.name ?? '') }}</p>
      <div tngFooter class="tng-keys__footer">
        <button tng-button type="button" variant="text" autofocus (click)="revokeTarget.set(null)">{{ t().cancel }}</button>
        <button tng-button type="button" variant="danger" (click)="confirmRevoke()">{{ t().revokeConfirm }}</button>
      </div>
    </tng-dialog>
  `,
})
export class TngApiKeyList {
  private readonly injector = inject(Injector);
  private readonly i18n = inject(TngI18n);
  protected readonly uid = tngUid('tng-keys');
  private readonly clock = tngNowSignal();
  private readonly createBtn = viewChild<ElementRef<HTMLElement>>('createBtn');
  private readonly newPanel = viewChild<ElementRef<HTMLElement>>('newPanel');

  /** The keys to list. Never put a full secret in here; only the prefix is displayed. */
  readonly keys = input<TngApiKey[]>([]);
  /** Permissions offered in the create dialog: plain values or `{ value, label, description }`. Empty hides the section. */
  readonly scopes = input<(string | TngApiKeyScope)[]>([]);
  /** A key that was just created. Shown once in a dismissible panel; set it back to null (or on `newKeyDismissed`) afterwards. */
  readonly newKey = input<TngNewApiKey | null | undefined>(null);
  /** Expiry choices of the create dialog. */
  readonly expiryOptions = input<TngApiKeyExpiry[]>(DEFAULT_EXPIRY);
  /** Days of the expiry choice selected at first. */
  readonly defaultExpiryDays = input<number | null>(90);
  /** Shows the create button. */
  readonly canCreate = input(true, { transform: booleanAttribute });
  /** Shows a spinner on the create button while the app creates the key. */
  readonly creating = input(false, { transform: booleanAttribute });
  /** Moment used for relative times and expiry; defaults to the current time (refreshed every minute). */
  readonly now = input<TngDateInput | null>(null);
  /** Locale of relative times and dates, such as `en` or `es`. */
  readonly locale = input('en');
  /** How many characters of a prefix are shown. A longer value (a whole key passed by mistake) is cut. */
  readonly prefixLength = input(8);
  /** Texts of the list; pass only those you want to change. */
  readonly labels = input<Partial<TngApiKeyLabels>>({});

  /** Emits the name, permissions and expiry when the user submits the create dialog. */
  readonly create = output<TngApiKeyCreate>();
  /** Emits the key when the user confirms revoking it. */
  readonly revoke = output<TngApiKey>();
  /** Emits when the user dismisses the new key panel; the app should clear `newKey`. */
  readonly newKeyDismissed = output<void>();

  protected readonly t = computed<TngApiKeyLabels>(() => {
    const own = this.labels() ?? {};
    const out = { ...DEFAULT_LABELS };
    for (const k of Object.keys(DEFAULT_LABELS) as (keyof TngApiKeyLabels)[]) {
      out[k] = tngText(this.i18n, 'tng.apiKeyList.labels.' + k, own[k], DEFAULT_LABELS[k]);
    }
    return out;
  });
  protected readonly createOpen = signal(false);
  protected readonly revokeTarget = signal<TngApiKey | null>(null);
  protected readonly revealed = signal(false);
  protected readonly formName = signal('');
  protected readonly formScopes = signal<string[]>([]);
  protected readonly formExpiry = signal('90');
  protected readonly attempted = signal(false);
  private readonly dismissed = signal<TngNewApiKey | null>(null);

  protected readonly scopeList = computed<TngApiKeyScope[]>(() =>
    (this.scopes() ?? []).map((s) => (typeof s === 'string' ? { value: s, label: s } : s)),
  );
  protected readonly expiryChoices = computed(() => {
    const opts = this.expiryOptions() ?? [];
    const builtIn = opts === DEFAULT_EXPIRY;
    return opts.map((o) => ({
      value: o.days === null ? 'never' : String(o.days),
      label: builtIn ? tngText(this.i18n, 'tng.apiKeyList.expiry.' + (o.days === null ? 'never' : 'days' + o.days), undefined, o.label) : o.label,
    }));
  });
  protected readonly shownNewKey = computed(() => {
    const k = this.newKey();
    return k && k !== this.dismissed() && k.secret ? k : null;
  });
  protected readonly createErrors = computed(() => {
    const e: { name?: string; scopes?: string } = {};
    if (!this.formName().trim()) e.name = this.t().requiredName;
    if (this.scopeList().length && this.formScopes().length === 0) e.scopes = this.t().requiredScope;
    return e;
  });

  private readonly at = computed<number>(() => {
    const n = this.now();
    if (n === null) return this.clock();
    const ms = n instanceof Date ? n.getTime() : typeof n === 'number' ? n : Date.parse(n);
    return Number.isFinite(ms) ? ms : this.clock();
  });

  /** The keys as rows with their status and texts worked out. */
  protected readonly rows = computed(() => {
    const t = this.t();
    const at = this.at();
    const loc = this.locale();
    const cut = Math.max(0, this.prefixLength());
    const rel = (d: TngDateInput) => tngAuthRelativeTime(d, at, loc, t.justNow);
    return (this.keys() ?? []).filter((k) => !!k && typeof k === 'object').map((key) => {
      const status = tngApiKeyStatus(key, at);
      const pre = Array.from(key.prefix ?? '').slice(0, cut).join('');
      const hasLast = key.lastUsedAt !== null && key.lastUsedAt !== undefined;
      const hasExp = key.expiresAt !== null && key.expiresAt !== undefined;
      return {
        key,
        status,
        statusText: status === 'active' ? t.active : status === 'expired' ? t.statusExpired : t.statusRevoked,
        prefix: pre + '••••••••',
        created: rel(key.createdAt),
        createdIso: tngIsoTime(key.createdAt),
        createdAbs: tngAbsoluteTime(key.createdAt, loc),
        lastUsed: hasLast ? rel(key.lastUsedAt as TngDateInput) : '',
        lastUsedIso: hasLast ? tngIsoTime(key.lastUsedAt as TngDateInput) : null,
        lastUsedAbs: hasLast ? tngAbsoluteTime(key.lastUsedAt as TngDateInput, loc) : '',
        expires: hasExp ? rel(key.expiresAt as TngDateInput) : '',
        expiresIso: hasExp ? tngIsoTime(key.expiresAt as TngDateInput) : null,
        expiresAbs: hasExp ? tngAbsoluteTime(key.expiresAt as TngDateInput, loc) : '',
        scopes: (key.scopes ?? []).map((v) => this.scopeList().find((s) => s.value === v)?.label ?? v),
      };
    });
  });

  constructor() {
    // A new secret starts hidden and, when it appears, takes focus so keyboard users land on the warning.
    effect(() => {
      const k = this.shownNewKey();
      untracked(() => {
        this.revealed.set(false);
        if (k) afterNextRender(() => this.newPanel()?.nativeElement.focus(), { injector: this.injector });
      });
    });
    effect(() => {
      const d = this.defaultExpiryDays();
      untracked(() => this.formExpiry.set(d === null ? 'never' : String(d)));
    });
  }

  protected fill(text: string, name: string): string {
    return text.replace('{name}', () => name);
  }

  protected mask(secret: string): string {
    return tngMaskSecret(secret);
  }

  /** Opens the create dialog with an empty form. */
  openCreate(): void {
    this.formName.set('');
    this.formScopes.set([]);
    const d = this.defaultExpiryDays();
    this.formExpiry.set(d === null ? 'never' : String(d));
    this.attempted.set(false);
    this.createOpen.set(true);
  }

  protected submitCreate(e: Event): void {
    e.preventDefault();
    this.attempted.set(true);
    if (this.createErrors().name || this.createErrors().scopes) return;
    const v = this.formExpiry();
    this.create.emit({
      name: this.formName().trim(),
      scopes: [...this.formScopes()],
      expiresInDays: v === 'never' ? null : Number(v),
    });
    this.createOpen.set(false);
  }

  protected askRevoke(k: TngApiKey): void {
    if (tngApiKeyStatus(k, this.at()) === 'active') this.revokeTarget.set(k);
  }

  protected confirmRevoke(): void {
    const k = this.revokeTarget();
    this.revokeTarget.set(null);
    if (k && tngApiKeyStatus(k, this.at()) === 'active') this.revoke.emit(k);
  }

  protected dismissNew(k: TngNewApiKey): void {
    this.dismissed.set(k);
    this.revealed.set(false);
    this.newKeyDismissed.emit();
    afterNextRender(() => this.createBtn()?.nativeElement.focus(), { injector: this.injector });
  }
}
