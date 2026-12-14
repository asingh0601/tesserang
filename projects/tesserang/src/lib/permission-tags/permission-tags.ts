import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  OnDestroy,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewContainerRef,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TngI18n, tngText } from '../i18n/i18n';
import { tngAnnounceText } from '../live-announcer/live-announcer';
import { TngOverlayPanel, tngUid } from '../overlay/overlay';
import {
  TngPermGroup,
  TngPermImplied,
  tngPermExpand,
  tngPermFlatten,
  tngPermIsKnown,
  tngPermLost,
  tngPermParse,
  TngPermRejectReason,
} from './permission-tags-logic';

export * from './permission-tags-logic';

/** Texts of the permission editor; set only the ones you want to translate. `{text}`, `{perm}`, `{by}`, `{max}` and `{list}` are replaced. */
export interface TngPermissionMessages {
  empty: string;
  format: string;
  wildcard: string;
  unknown: string;
  duplicate: string;
  max: string;
  remove: string;
  impliedBy: string;
  unknownTag: string;
  addCustom: string;
  noResults: string;
  warnTitle: string;
  removeAnyway: string;
  keep: string;
  added: string;
  removed: string;
  removedWith: string;
}

const DEFAULT_MESSAGES: TngPermissionMessages = {
  empty: 'Type a permission first.',
  format: 'Use letters, digits and . _ - : / only. A * may only end the name, as in orders.*',
  wildcard: 'Wildcards are not allowed here.',
  unknown: '"{text}" is not a known permission.',
  duplicate: '"{text}" is already added.',
  max: 'No more than {max} permissions.',
  remove: 'Remove',
  impliedBy: 'implied by {by}',
  unknownTag: 'Not a known permission',
  addCustom: 'Add "{text}"',
  noResults: 'No matching permissions',
  warnTitle: 'Removing {perm} also removes what it brings with it:',
  removeAnyway: 'Remove anyway',
  keep: 'Keep',
  added: 'Added {perm}',
  removed: 'Removed {perm}',
  removedWith: 'Removed {perm} and {list}',
};

const fill = (text: string, vars: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));

interface Tag {
  text: string;
  implied: boolean;
  bad: boolean;
  by: string;
}

interface Opt {
  value: string;
  label: string;
  description: string;
  index: number;
  id: string;
  by: string;
  custom: boolean;
}

interface OptGroup {
  label: string;
  id: string;
  options: Opt[];
}

/**
 * Edits a set of permission strings as tags. Suggestions come grouped (`groups`), can be searched, and a permission may
 * bring others with it (`implied`): granting `admin` shows what it implies as greyed tags, and removing a parent asks
 * first when other permissions depend on it. Wildcards such as `orders.*` are supported. In strict mode only known
 * permissions are accepted, in free mode any well-formed text. The value is a `string[]` (ngModel, reactive forms, `[(value)]`).
 *
 * @example
 * ```html
 * <tng-permission-tags [(value)]="perms" [groups]="groups" [implied]="{ admin: ['orders.*', 'users.read'] }" mode="strict" />
 * ```
 */
@Component({
  selector: 'tng-permission-tags',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../common/list.scss', './permission-tags.scss'],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TngPermissionTags), multi: true }],
  host: {
    class: 'tng-perm',
    '[class.tng-perm--disabled]': 'isDisabled()',
    '[class.tng-perm--invalid]': 'invalid() || hasBad()',
    '[class.tng-perm--focus]': 'focused()',
  },
  template: `
    <div class="tng-perm__box" (click)="focus()">
      <ul class="tng-perm__list" role="list" [attr.aria-label]="ariaLabel() || null">
        @for (t of tags(); track t.text) {
          <li class="tng-perm__item">
            <span
              class="tng-perm__chip"
              [class.tng-perm__chip--implied]="t.implied"
              [class.tng-perm__chip--bad]="t.bad"
              [class.tng-perm__chip--wild]="t.text.includes('*')"
              [attr.title]="t.implied ? fillText(msgs().impliedBy, { by: t.by }) : t.bad ? msgs().unknownTag : null"
            >
              <span class="tng-perm__text">{{ t.text }}</span>
              @if (t.implied) {
                <span class="tng-perm__sr"> ({{ fillText(msgs().impliedBy, { by: t.by }) }})</span>
              } @else if (t.bad) {
                <span class="tng-perm__sr"> ({{ msgs().unknownTag }})</span>
              }
              @if (!t.implied && !isDisabled() && !readonly()) {
                <button type="button" class="tng-perm__remove" [attr.aria-label]="msgs().remove + ' ' + t.text" (click)="requestRemove(t.text); $event.stopPropagation()">
                  <svg viewBox="0 0 16 16" width="10" height="10" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" /></svg>
                </button>
              }
            </span>
          </li>
        }
        @if (!readonly()) {
          <li class="tng-perm__entry" role="presentation">
            <input
              #box
              type="text"
              class="tng-perm__input"
              role="combobox"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              aria-autocomplete="list"
              [attr.aria-expanded]="open()"
              [attr.aria-controls]="open() ? listId : null"
              [attr.aria-activedescendant]="activeId()"
              [attr.aria-invalid]="rejection() ? 'true' : null"
              [attr.aria-describedby]="rejection() ? errId : null"
              [attr.id]="inputId() || null"
              [attr.aria-label]="ariaLabel() || null"
              [attr.placeholder]="tags().length ? null : ph()"
              [disabled]="isDisabled()"
              [value]="draft()"
              (input)="onInput($event)"
              (keydown)="onKey($event)"
              (paste)="onPaste($event)"
              (focus)="onFocus()"
              (blur)="onBlur()"
            />
          </li>
        }
      </ul>
    </div>

    @if (rejection(); as r) {
      <p class="tng-perm__error" [id]="errId">{{ r }}</p>
    }
    @if (pending(); as p) {
      <div class="tng-perm__warn" role="group" [attr.aria-labelledby]="warnId" (keydown.escape)="cancelRemove()">
        <p class="tng-perm__warn-title" [id]="warnId">{{ fillText(msgs().warnTitle, { perm: p.perm }) }}</p>
        <ul class="tng-perm__warn-list">
          @for (l of p.lost; track l) {
            <li>{{ l }}</li>
          }
        </ul>
        <div class="tng-perm__warn-actions">
          <button type="button" class="tng-perm__btn tng-perm__keep" (click)="cancelRemove()">{{ msgs().keep }}</button>
          <button type="button" class="tng-perm__btn tng-perm__btn--danger tng-perm__confirm" (click)="confirmRemove()">{{ msgs().removeAnyway }}</button>
        </div>
      </div>
    }
    <span class="tng-perm__sr" role="status" aria-live="polite" aria-atomic="true">{{ announcement() }}</span>

    <ng-template #panelTpl>
      <div class="tng-list-panel tng-perm__panel" (mousedown)="$event.preventDefault()">
        <ul class="tng-list-panel__list tng-perm__listbox" role="listbox" [id]="listId" aria-multiselectable="false">
          @for (o of customOptions(); track o.id) {
            <li class="tng-list-panel__option tng-perm__option" role="option" [id]="o.id" [class.tng-focus]="o.index === activeIdx()" [attr.aria-selected]="o.index === activeIdx()" (click)="pick(o)" (mouseenter)="activeIdx.set(o.index)">
              <span class="tng-perm__opt-label">{{ fillText(msgs().addCustom, { text: o.value }) }}</span>
            </li>
          }
          @for (g of optionGroups(); track g.id) {
            <li role="presentation" class="tng-perm__group">
              <div class="tng-list-panel__group" [id]="g.id">{{ g.label }}</div>
              <ul role="group" [attr.aria-labelledby]="g.id" class="tng-perm__group-list">
                @for (o of g.options; track o.id) {
                  <li class="tng-list-panel__option tng-perm__option" role="option" [id]="o.id" [class.tng-focus]="o.index === activeIdx()" [attr.aria-selected]="o.index === activeIdx()" (click)="pick(o)" (mouseenter)="activeIdx.set(o.index)">
                    <span class="tng-perm__opt-label">{{ o.label }}</span>
                    @if (o.label !== o.value) {
                      <span class="tng-perm__opt-value">{{ o.value }}</span>
                    }
                    @if (o.by) {
                      <span class="tng-perm__opt-note">{{ fillText(msgs().impliedBy, { by: o.by }) }}</span>
                    }
                    @if (o.description) {
                      <span class="tng-perm__opt-desc">{{ o.description }}</span>
                    }
                  </li>
                }
              </ul>
            </li>
          }
          @if (total() === 0) {
            <li class="tng-perm__none" role="presentation">{{ msgs().noResults }}</li>
          }
        </ul>
      </div>
    </ng-template>
  `,
})
export class TngPermissionTags implements ControlValueAccessor, OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly i18n = inject(TngI18n);
  private readonly injector = inject(Injector);
  private readonly box = viewChild<ElementRef<HTMLInputElement>>('box');
  private readonly panelTpl = viewChild<TemplateRef<unknown>>('panelTpl');

  /** The granted permissions (two-way). */
  readonly value = model<string[]>([]);
  /** Suggestions in named groups. */
  readonly groups = input<readonly TngPermGroup[]>([]);
  /** Which permissions bring others with them, for example `{ admin: ['orders.*'] }`. Cycles are safe. */
  readonly implied = input<TngPermImplied | null | undefined>();
  /** `strict` accepts only permissions from `groups` (and the implied map); `free` accepts any well-formed text. */
  readonly mode = input<'strict' | 'free'>('free');
  /** Allows wildcards such as `orders.*` and `*`. */
  readonly allowWildcards = input(true, { transform: booleanAttribute });
  /** Most permissions that can be granted; leave empty for no limit. */
  readonly max = input<number | null, unknown>(null, { transform: (v) => (v === null || v === undefined || v === '' ? null : numberAttribute(v)) });
  /** Hint text shown while nothing is granted. */
  readonly placeholder = input<string | null | undefined>('Add a permission');
  /** Shows the tags without letting the user change them. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables the control so the user cannot interact with it. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the control as invalid and shows the error styling. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** The id set on the inner input, so an external label can point at it. */
  readonly inputId = input<string | null | undefined>();
  /** Accessible name for assistive technology when there is no visible label. */
  readonly ariaLabel = input<string | null | undefined>();
  /** Texts of the editor; set only the ones you want to translate. */
  readonly messages = input<Partial<TngPermissionMessages>>({});

  /** Emits a permission after it was added. */
  readonly permissionAdded = output<string>();
  /** Emits a permission after it was removed. */
  readonly permissionRemoved = output<string>();
  /** Emits when typed text was refused, with the reason and the text shown to the user. */
  readonly rejected = output<{ text: string; reason: TngPermRejectReason; message: string }>();

  protected readonly listId = tngUid('tng-perm-list');
  protected readonly errId = tngUid('tng-perm-err');
  protected readonly warnId = tngUid('tng-perm-warn');
  private readonly uid = tngUid('tng-perm');
  protected readonly msgs = computed<TngPermissionMessages>(() => {
    const own = this.messages() ?? {};
    const out = { ...DEFAULT_MESSAGES };
    for (const k of Object.keys(DEFAULT_MESSAGES) as (keyof TngPermissionMessages)[]) {
      out[k] = tngText(this.i18n, 'tng.permissionTags.messages.' + k, own[k], DEFAULT_MESSAGES[k]);
    }
    return out;
  });
  protected readonly ph = computed(() => {
    const p = this.placeholder();
    return p ? tngText(this.i18n, 'tng.permissionTags.placeholder', p, 'Add a permission') : null;
  });
  protected readonly draft = signal('');
  protected readonly focused = signal(false);
  protected readonly open = signal(false);
  protected readonly activeIdx = signal(-1);
  protected readonly announcement = signal('');
  protected readonly rejection = signal<string | null>(null);
  protected readonly pending = signal<{ perm: string; lost: string[] } | null>(null);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly fillText = fill;

  private readonly known = computed(() => {
    const out = new Set(tngPermFlatten(this.groups()));
    const im = this.implied() ?? {};
    for (const k of Object.keys(im)) {
      if (!k.includes('*')) out.add(k);
      for (const v of Array.isArray(im[k]) ? im[k] : []) if (typeof v === 'string' && !v.includes('*')) out.add(v);
    }
    return [...out];
  });
  private readonly expansion = computed(() => tngPermExpand(this.value(), this.implied()));
  protected readonly tags = computed<Tag[]>(() => {
    const strict = this.mode() === 'strict';
    const known = this.known();
    const ex = this.expansion();
    const explicit = [...new Set(this.value().filter((v) => typeof v === 'string' && v))];
    return [
      ...explicit.map((text) => ({ text, implied: false, bad: strict && !tngPermIsKnown(text, known), by: '' })),
      ...ex.implied.map((text) => ({ text, implied: true, bad: false, by: (ex.via[text] ?? []).join(', ') })),
    ];
  });
  protected readonly hasBad = computed(() => this.tags().some((t) => t.bad));
  private readonly atMax = computed(() => this.max() !== null && this.value().length >= this.max()!);

  private readonly built = computed(() => {
    const q = this.draft().trim().toLowerCase();
    const held = new Set(this.value());
    const ex = this.expansion();
    let n = 0;
    const groups: OptGroup[] = [];
    const seen = new Set<string>();
    this.groups().forEach((g, gi) => {
      const options: Opt[] = [];
      for (const p of g.permissions ?? []) {
        const o = typeof p === 'string' ? { value: p } : p;
        if (!o?.value || held.has(o.value) || seen.has(o.value)) continue;
        const label = (o as { label?: string }).label ?? o.value;
        const description = (o as { description?: string }).description ?? '';
        if (q && !(o.value + ' ' + label + ' ' + description).toLowerCase().includes(q)) continue;
        seen.add(o.value);
        options.push({ value: o.value, label, description, index: -1, id: '', by: ex.implied.includes(o.value) ? (ex.via[o.value] ?? []).join(', ') : '', custom: false });
      }
      if (options.length) groups.push({ label: g.label, id: `${this.uid}-g${gi}`, options });
    });
    const text = this.draft().trim();
    const customs: Opt[] = [];
    const parsed = tngPermParse(text, this.allowWildcards());
    if (parsed.ok && !held.has(parsed.value) && !seen.has(parsed.value) && (this.mode() === 'free' || tngPermIsKnown(parsed.value, this.known()))) {
      customs.push({ value: parsed.value, label: parsed.value, description: '', index: -1, id: '', by: '', custom: true });
    }
    for (const c of customs) {
      c.index = n++;
      c.id = `${this.uid}-o${c.index}`;
    }
    for (const g of groups)
      for (const o of g.options) {
        o.index = n++;
        o.id = `${this.uid}-o${o.index}`;
      }
    return { groups, customs, total: n };
  });
  protected readonly optionGroups = computed(() => this.built().groups);
  protected readonly customOptions = computed(() => this.built().customs);
  protected readonly total = computed(() => this.built().total);
  protected readonly activeId = computed(() => (this.open() && this.activeIdx() >= 0 && this.activeIdx() < this.total() ? `${this.uid}-o${this.activeIdx()}` : null));

  private readonly panel = new TngOverlayPanel(inject(ViewContainerRef), () => this.host.nativeElement, {
    template: () => this.panelTpl(),
    onOutside: () => this.hide(),
    onAutoClose: () => this.open.set(false),
  });

  private onModelChange: (v: unknown) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(v: unknown): void {
    this.value.set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  }
  registerOnChange(fn: (v: unknown) => void): void {
    this.onModelChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }
  ngOnDestroy(): void {
    this.panel.close();
  }

  /** Moves focus to the text box. */
  focus(): void {
    this.box()?.nativeElement.focus();
  }

  private say(text: string): void {
    this.announcement.update((cur) => tngAnnounceText(text, cur));
  }

  private emit(next: string[]): void {
    this.value.set(next);
    this.onModelChange(next);
  }

  private reject(text: string, reason: TngPermRejectReason): false {
    const m = this.msgs();
    const message = fill(m[reason === 'empty' ? 'empty' : reason], { text, max: this.max() ?? 0 });
    this.rejection.set(message);
    this.say(message);
    this.rejected.emit({ text, reason, message });
    return false;
  }

  /** Adds a permission after checking it (format, wildcards, known list in strict mode, duplicates, limit). Returns whether it was added. */
  add(text: string): boolean {
    if (this.isDisabled() || this.readonly()) return false;
    const p = tngPermParse(text, this.allowWildcards());
    if (!p.ok) return this.reject(text, p.reason);
    if (this.mode() === 'strict' && !tngPermIsKnown(p.value, this.known())) return this.reject(p.value, 'unknown');
    if (this.value().includes(p.value)) return this.reject(p.value, 'duplicate');
    if (this.atMax()) return this.reject(p.value, 'max');
    this.rejection.set(null);
    this.emit([...this.value(), p.value]);
    this.permissionAdded.emit(p.value);
    this.say(fill(this.msgs().added, { perm: p.value }));
    return true;
  }

  /** Removes a permission; when others depend on it, asks first (the warning appears under the box). */
  requestRemove(perm: string): void {
    if (this.isDisabled() || this.readonly()) return;
    const lost = tngPermLost(this.value(), perm, this.implied());
    if (lost.length) {
      this.pending.set({ perm, lost });
      this.say(fill(this.msgs().warnTitle, { perm }) + ' ' + lost.join(', '));
      afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>('.tng-perm__keep')?.focus(), { injector: this.injector });
      return;
    }
    this.doRemove(perm, []);
  }

  protected confirmRemove(): void {
    const p = this.pending();
    this.pending.set(null);
    if (p) this.doRemove(p.perm, p.lost);
    this.focus();
  }

  protected cancelRemove(): void {
    this.pending.set(null);
    this.focus();
  }

  private doRemove(perm: string, lost: string[]): void {
    this.emit(this.value().filter((v) => v !== perm));
    this.permissionRemoved.emit(perm);
    this.say(lost.length ? fill(this.msgs().removedWith, { perm, list: lost.join(', ') }) : fill(this.msgs().removed, { perm }));
    this.syncPanel();
  }

  protected pick(o: Opt): void {
    if (this.add(o.value)) {
      this.draft.set('');
      const el = this.box()?.nativeElement;
      if (el) el.value = '';
      this.activeIdx.set(-1);
      queueMicrotask(() => this.panel.position());
    }
    this.focus();
  }

  protected onInput(e: Event): void {
    this.draft.set((e.target as HTMLInputElement).value);
    this.rejection.set(null);
    this.activeIdx.set(-1);
    this.syncPanel(true);
  }

  protected onFocus(): void {
    this.focused.set(true);
    this.syncPanel(true);
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.onTouched();
    this.hide();
  }

  protected onKey(e: KeyboardEvent): void {
    const total = this.total();
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (!this.open()) this.syncPanel(true);
        this.activeIdx.set(Math.min(total - 1, this.activeIdx() + 1));
        this.scrollActive();
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.activeIdx.set(Math.max(-1, this.activeIdx() - 1));
        this.scrollActive();
        break;
      case 'Enter':
        if (this.open() && this.activeIdx() >= 0) {
          e.preventDefault();
          const all = [...this.customOptions(), ...this.optionGroups().flatMap((g) => g.options)];
          const o = all.find((x) => x.index === this.activeIdx());
          if (o) this.pick(o);
        } else if (this.draft().trim()) {
          e.preventDefault();
          this.commitDraft();
        }
        break;
      case ',':
        if (this.draft().trim()) {
          e.preventDefault();
          this.commitDraft();
        }
        break;
      case 'Escape':
        if (this.open()) {
          e.preventDefault();
          e.stopPropagation();
          this.hide();
        }
        break;
      case 'Backspace':
        if (!this.draft() && this.value().length) {
          e.preventDefault();
          this.requestRemove(this.value()[this.value().length - 1]);
        }
        break;
    }
  }

  private commitDraft(): void {
    if (this.add(this.draft())) {
      this.draft.set('');
      const el = this.box()?.nativeElement;
      if (el) el.value = '';
      this.activeIdx.set(-1);
      this.syncPanel(true);
    }
  }

  protected onPaste(e: ClipboardEvent): void {
    const text = e.clipboardData?.getData('text') ?? '';
    if (!/[\s,;]/.test(text.trim())) return;
    e.preventDefault();
    for (const part of text.split(/[\s,;]+/)) if (part) this.add(part);
  }

  private scrollActive(): void {
    queueMicrotask(() => {
      const id = this.activeId();
      if (id) this.panel.element?.ownerDocument.getElementById(id)?.scrollIntoView?.({ block: 'nearest' });
    });
  }

  private syncPanel(force = false): void {
    if (this.readonly() || this.isDisabled()) return;
    const show = force && (this.total() > 0 || this.draft().trim().length > 0) && this.focused();
    if (show && !this.open()) {
      this.open.set(true);
      this.panel.open();
    } else if (!show && this.open()) this.hide();
    else if (show) queueMicrotask(() => this.panel.position());
  }

  protected hide(): void {
    if (!this.open()) return;
    this.panel.close();
    this.open.set(false);
    this.activeIdx.set(-1);
  }
}
