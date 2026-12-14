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
  model,
  numberAttribute,
  OnDestroy,
  output,
  signal,
  untracked,
  viewChild,
  ViewContainerRef,
  ViewEncapsulation,
  TemplateRef,
} from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';
import { TngOverlayPanel, tngUid } from '../overlay/overlay';

/** A named, saved snapshot of a list or grid state (`state` is any JSON-safe object). */
export interface TngSavedView<S = unknown> {
  id: string;
  name: string;
  /** The saved state, for example a data grid's `{ filters, sort, columns, groupBy, search }`. */
  state: S;
  /** The view applied automatically when the page opens. At most one view is the default. */
  isDefault?: boolean;
  /** Visible to other users too (the app decides what that means); otherwise the view is personal. */
  shared?: boolean;
}

/** Where views are kept. Methods may return a value or a promise, so an app can use a server. */
export interface TngSavedViewsStore<S = unknown> {
  /** Returns all saved views. */
  get(): TngSavedView<S>[] | Promise<TngSavedView<S>[]>;
  /** Replaces the saved views with the given list. */
  set(views: TngSavedView<S>[]): void | Promise<void>;
}

export interface TngSavedViewsLabels {
  /** Trigger text while no view is applied. */
  views: string;
  /** Accessible name of the menu. */
  menu: string;
  /** Shown (and read out) next to the trigger while the state differs from the applied view. */
  modified: string;
  defaultBadge: string;
  personal: string;
  shared: string;
  empty: string;
  saveNew: string;
  /** {name} is replaced. */
  update: string;
  rename: string;
  duplicate: string;
  setDefault: string;
  removeDefault: string;
  delete: string;
  reset: string;
  /** Dialog titles. */
  saveTitle: string;
  renameTitle: string;
  duplicateTitle: string;
  /** {name} is replaced. */
  deleteTitle: string;
  deleteMessage: string;
  nameLabel: string;
  shareLabel: string;
  confirmSave: string;
  confirmRename: string;
  confirmDuplicate: string;
  confirmDelete: string;
  cancel: string;
  nameRequired: string;
  /** {max} is replaced. */
  nameTooLong: string;
  nameTaken: string;
  /** Announcements; {name} is replaced. */
  announceSaved: string;
  announceUpdated: string;
  announceRenamed: string;
  announceDeleted: string;
  announceApplied: string;
  announceReset: string;
  saveFailed: string;
}

export const TNG_SAVED_VIEWS_LABELS: TngSavedViewsLabels = {
  views: 'Views',
  menu: 'Saved views',
  modified: 'Modified',
  defaultBadge: 'Default',
  personal: 'Personal',
  shared: 'Shared',
  empty: 'No saved views yet',
  saveNew: 'Save as new view…',
  update: 'Save changes to “{name}”',
  rename: 'Rename…',
  duplicate: 'Duplicate…',
  setDefault: 'Make default',
  removeDefault: 'Remove default',
  delete: 'Delete…',
  reset: 'Reset to default',
  saveTitle: 'Save view',
  renameTitle: 'Rename view',
  duplicateTitle: 'Duplicate view',
  deleteTitle: 'Delete “{name}”?',
  deleteMessage: 'This cannot be undone.',
  nameLabel: 'Name',
  shareLabel: 'Share with others',
  confirmSave: 'Save',
  confirmRename: 'Rename',
  confirmDuplicate: 'Duplicate',
  confirmDelete: 'Delete',
  cancel: 'Cancel',
  nameRequired: 'Enter a name',
  nameTooLong: 'Use at most {max} characters',
  nameTaken: 'A view with this name already exists',
  announceSaved: 'View “{name}” saved',
  announceUpdated: 'View “{name}” updated',
  announceRenamed: 'View renamed to “{name}”',
  announceDeleted: 'View “{name}” deleted',
  announceApplied: 'View “{name}” applied',
  announceReset: 'View reset to default',
  saveFailed: 'The views could not be saved',
};

type DialogMode = 'save' | 'rename' | 'duplicate' | 'delete';

interface DialogState {
  mode: DialogMode;
  /** The view being renamed, duplicated or deleted. */
  view: TngSavedView | null;
}

interface MenuItem {
  kind: 'view' | 'action';
  key: string;
  label: string;
  view?: TngSavedView;
  separatorBefore?: boolean;
}

/** JSON with sorted keys, so two equal states compare equal whatever order their keys were built in. */
function stable(v: unknown): string {
  const seen = new WeakSet<object>();
  const walk = (x: unknown): unknown => {
    if (x === undefined || typeof x === 'function') return null;
    if (x === null || typeof x !== 'object') return x;
    if (x instanceof Date) return x.toISOString();
    if (seen.has(x)) return null;
    seen.add(x);
    if (Array.isArray(x)) return x.map(walk);
    const rec = x as Record<string, unknown>;
    return Object.fromEntries(
      Object.keys(rec)
        .sort()
        .filter((k) => rec[k] !== undefined)
        .map((k) => [k, walk(rec[k])]),
    );
  };
  try {
    return JSON.stringify(walk(v)) ?? 'null';
  } catch {
    return 'null';
  }
}

function jsonCopy<T>(v: T): T {
  try {
    return JSON.parse(JSON.stringify(v ?? null)) as T;
  } catch {
    return v;
  }
}

let counter = 0;
function newId(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  return c?.randomUUID ? c.randomUUID() : `v${Date.now().toString(36)}${(counter++).toString(36)}`;
}

/**
 * Manages named views of a list or grid state. A menu button lists the views (default, personal and shared
 * flags) with actions on the applied view: save changes, rename, duplicate, make default, delete and reset.
 * You hand it the current `state` (any JSON-safe object); it applies a view by emitting `viewApplied`, and
 * shows a dot while the current state differs from the applied view. Views persist in localStorage under
 * `storageKey`, or through a `store` object (sync or async) so an app can use a server.
 *
 * @example
 * ```html
 * <tng-saved-views [state]="state()" [store]="store" allowShared (viewApplied)="apply($event)" />
 * ```
 */
@Component({
  selector: 'tng-saved-views',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './saved-views.scss',
  host: { class: 'tng-saved-views', '[class.tng-saved-views--open]': 'open()' },
  template: `
    <button
      #trigger
      type="button"
      class="tng-saved-views__trigger"
      aria-haspopup="menu"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="open() ? menuId : null"
      [disabled]="disabled()"
      (click)="toggle()"
      (keydown)="onTriggerKey($event)"
    >
      <svg class="tng-saved-views__icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 2.5h8v11l-4-2.8-4 2.8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" /></svg>
      <span class="tng-saved-views__name">{{ triggerText() }}</span>
      @if (modified()) {
        <span class="tng-saved-views__dot" aria-hidden="true"></span>
        <span class="tng-saved-views__sr">({{ text().modified }})</span>
      }
      <svg class="tng-saved-views__chev" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3.5 6l4.5 4.5L12.5 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" /></svg>
    </button>
    <span class="tng-saved-views__sr" role="status" aria-live="polite">{{ announcement() }}</span>

    <ng-template #panelTpl>
      <div class="tng-saved-views__panel" role="menu" [id]="menuId" [attr.aria-label]="ariaLabel() || text().menu" (keydown)="onMenuKey($event)">
        @if (!views().length) {
          <div class="tng-saved-views__empty" role="none">{{ text().empty }}</div>
        }
        @for (it of items(); track it.key) {
          @if (it.separatorBefore) {
            <div class="tng-saved-views__sep" role="separator"></div>
          }
          @if (it.kind === 'view') {
            <button
              type="button"
              class="tng-saved-views__item tng-saved-views__view"
              role="menuitemradio"
              tabindex="-1"
              [attr.aria-checked]="it.view!.id === activeId()"
              [class.is-active]="it.view!.id === activeId()"
              (click)="apply(it.view!)"
            >
              <span class="tng-saved-views__view-name">{{ it.label }}</span>
              @if (it.view!.isDefault) {
                <span class="tng-saved-views__tag tng-saved-views__tag--default">{{ text().defaultBadge }}</span>
              }
              <span class="tng-saved-views__tag">{{ it.view!.shared ? text().shared : text().personal }}</span>
            </button>
          } @else {
            <button type="button" class="tng-saved-views__item" role="menuitem" tabindex="-1" [class.is-danger]="it.key === 'delete'" (click)="runAction(it.key)">{{ it.label }}</button>
          }
        }
      </div>
    </ng-template>

    <dialog #dlg class="tng-saved-views__dialog" [attr.aria-labelledby]="dialogTitleId" (close)="onDialogClosed()">
      @if (dialog(); as d) {
        <form class="tng-saved-views__form" (submit)="onSubmit($event)" novalidate>
          <h2 class="tng-saved-views__title" [id]="dialogTitleId">{{ dialogTitle() }}</h2>
          @if (d.mode === 'delete') {
            <p class="tng-saved-views__message">{{ text().deleteMessage }}</p>
          } @else {
            <label class="tng-saved-views__label" [for]="inputId">{{ text().nameLabel }}</label>
            <input
              #nameInput
              class="tng-saved-views__input"
              type="text"
              autocomplete="off"
              [id]="inputId"
              [value]="draftName()"
              [attr.aria-invalid]="showError() && nameError() ? 'true' : null"
              [attr.aria-describedby]="showError() && nameError() ? errorId : null"
              (input)="onNameInput($event)"
            />
            <p class="tng-saved-views__error" role="alert" [id]="errorId">{{ showError() ? nameError() : '' }}</p>
            @if (allowShared() && d.mode !== 'rename') {
              <label class="tng-saved-views__check">
                <input type="checkbox" [checked]="draftShared()" (change)="onShareChange($event)" />
                <span>{{ text().shareLabel }}</span>
              </label>
            }
          }
          <div class="tng-saved-views__actions">
            <button type="button" class="tng-saved-views__btn" (click)="closeDialog()">{{ text().cancel }}</button>
            <button type="submit" class="tng-saved-views__btn tng-saved-views__btn--primary" [class.is-danger]="d.mode === 'delete'">{{ confirmText() }}</button>
          </div>
        </form>
      }
    </dialog>
  `,
})
export class TngSavedViews implements OnDestroy {
  /** The current state of the list or grid (any JSON-safe object); compared with the applied view to show the modified dot. */
  readonly state = input<unknown>(null);
  /** The state "Reset" applies, and the one compared against while no view is applied. Leave unset to hide the dot then. */
  readonly defaultState = input<unknown>(undefined);
  /** The saved views (two-way). Loaded from `store` or localStorage when one is set. */
  readonly views = model<TngSavedView[]>([]);
  /** Id of the applied view (two-way); null when none is applied. */
  readonly activeId = model<string | null>(null);
  /** localStorage key the views are kept under; ignored when `store` is set. */
  readonly storageKey = input<string | null | undefined>();
  /** Keeps the views somewhere else, for example on a server; its methods may return promises. */
  readonly store = input<TngSavedViewsStore | null | undefined>();
  /** Applies the default view once, after the saved views have loaded. */
  readonly applyDefaultOnLoad = input(true, { transform: booleanAttribute });
  /** Offers a "Share with others" option when saving. */
  readonly allowShared = input(false, { transform: booleanAttribute });
  /** Longest view name allowed. */
  readonly maxNameLength = input(40, { transform: numberAttribute });
  /** Disables the menu button. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Accessible name of the menu (defaults to the "Saved views" label). */
  readonly ariaLabel = input<string | null | undefined>();
  /** Texts of the button, menu, dialogs and announcements; give only the ones you want to change. */
  readonly labels = input<Partial<TngSavedViewsLabels>>({});

  /** Emits the view when the user applies it (or when the default view is applied on load). Set your grid state from `view.state`. */
  readonly viewApplied = output<TngSavedView>();
  /** Emits the view after it was created, updated, renamed, duplicated or made default or not default. */
  readonly viewSaved = output<TngSavedView>();
  /** Emits the view after it was deleted. */
  readonly viewDeleted = output<TngSavedView>();
  /** Emits the `defaultState` when the user resets: set your grid back to it. */
  readonly viewReset = output<unknown>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly trigger = viewChild<ElementRef<HTMLElement>>('trigger');
  private readonly panelTpl = viewChild<TemplateRef<unknown>>('panelTpl');
  private readonly dlg = viewChild<ElementRef<HTMLDialogElement>>('dlg');
  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  protected readonly menuId = tngUid('tng-saved-views-menu');
  protected readonly dialogTitleId = tngUid('tng-saved-views-title');
  protected readonly inputId = tngUid('tng-saved-views-name');
  protected readonly errorId = tngUid('tng-saved-views-error');

  protected readonly open = signal(false);
  protected readonly announcement = signal('');
  protected readonly dialog = signal<DialogState | null>(null);
  protected readonly draftName = signal('');
  protected readonly draftShared = signal(false);
  private readonly attempted = signal(false);
  private loaded = false;

  private readonly i18n = inject(TngI18n);
  protected readonly text = computed<TngSavedViewsLabels>(() => {
    const user = this.labels() as Record<string, string | undefined>;
    const out: Record<string, string> = {};
    for (const [k, en] of Object.entries(TNG_SAVED_VIEWS_LABELS)) out[k] = tngText(this.i18n, 'tng.savedViews.labels.' + k, user[k], en);
    return { ...TNG_SAVED_VIEWS_LABELS, ...this.labels(), ...out };
  });
  protected readonly activeView = computed(() => this.views().find((v) => v.id === this.activeId()) ?? null);
  /** True while the current state differs from the applied view (or from `defaultState` when no view is applied). */
  readonly modified = computed(() => {
    const active = this.activeView();
    const current = stable(this.state());
    if (active) return current !== stable(active.state);
    const d = this.defaultState();
    return d !== undefined && current !== stable(d);
  });
  protected readonly triggerText = computed(() => this.activeView()?.name ?? this.text().views);

  protected readonly items = computed<MenuItem[]>(() => {
    const t = this.text();
    const out: MenuItem[] = this.views().map((v) => ({ kind: 'view' as const, key: `view:${v.id}`, label: v.name, view: v }));
    const act = (key: string, label: string, sep = false) => out.push({ kind: 'action', key, label, separatorBefore: sep });
    const a = this.activeView();
    act('save', t.saveNew, out.length > 0);
    if (a && this.modified()) act('update', t.update.replace('{name}', a.name));
    if (a) {
      act('rename', t.rename);
      act('duplicate', t.duplicate);
      act('default', a.isDefault ? t.removeDefault : t.setDefault);
      act('delete', t.delete);
    }
    if (a || this.modified()) act('reset', t.reset, true);
    return out;
  });

  protected readonly dialogTitle = computed(() => {
    const d = this.dialog();
    const t = this.text();
    if (!d) return '';
    if (d.mode === 'save') return t.saveTitle;
    if (d.mode === 'rename') return t.renameTitle;
    if (d.mode === 'duplicate') return t.duplicateTitle;
    return t.deleteTitle.replace('{name}', d.view?.name ?? '');
  });
  protected readonly confirmText = computed(() => {
    const m = this.dialog()?.mode;
    const t = this.text();
    return m === 'rename' ? t.confirmRename : m === 'duplicate' ? t.confirmDuplicate : m === 'delete' ? t.confirmDelete : t.confirmSave;
  });
  protected readonly nameError = computed(() => {
    const d = this.dialog();
    if (!d || d.mode === 'delete') return '';
    const name = this.draftName().trim();
    const t = this.text();
    if (!name) return t.nameRequired;
    if (name.length > this.maxNameLength()) return t.nameTooLong.replace('{max}', String(this.maxNameLength()));
    const lower = name.toLowerCase();
    const taken = this.views().some((v) => v.name.trim().toLowerCase() === lower && !(d.mode === 'rename' && d.view?.id === v.id));
    return taken ? t.nameTaken : '';
  });
  protected readonly showError = computed(() => this.attempted() || this.draftName().length > 0);

  private readonly panel = new TngOverlayPanel(inject(ViewContainerRef), () => this.host.nativeElement, {
    template: () => this.panelTpl(),
    onOutside: () => this.closeMenu(false),
    onAutoClose: () => this.afterMenuClosed(false),
    matchWidth: false,
    offset: 4,
  });

  constructor() {
    // load once the persistence source is known; a changed key or store loads again
    effect(() => {
      const store = this.store();
      const key = this.storageKey();
      untracked(() => void this.load(store ?? null, key ?? null));
    });
  }

  ngOnDestroy(): void {
    this.panel.close();
  }

  // ---- persistence ----

  private async load(store: TngSavedViewsStore | null, key: string | null): Promise<void> {
    let list: TngSavedView[] | null = null;
    try {
      if (store) list = await store.get();
      else if (key) {
        const raw = localStorage.getItem(key);
        list = raw ? JSON.parse(raw) : [];
      }
    } catch {
      /* storage unavailable, offline or unreadable: start with what the app gave us */
    }
    if (Array.isArray(list)) this.views.set(list.filter((v) => v && typeof v.id === 'string' && typeof v.name === 'string'));
    const first = !this.loaded;
    this.loaded = true;
    if (first && this.applyDefaultOnLoad() && !this.activeId()) {
      const d = this.views().find((v) => v.isDefault);
      if (d) this.apply(d, false);
    }
  }

  private async persist(next: TngSavedView[]): Promise<void> {
    this.views.set(next);
    const store = this.store();
    const key = this.storageKey();
    try {
      if (store) await store.set(next);
      else if (key) localStorage.setItem(key, JSON.stringify(next));
    } catch {
      this.announce(this.text().saveFailed);
    }
  }

  private announce(msg: string): void {
    // clear first so the same message twice is read twice
    this.announcement.set('');
    queueMicrotask(() => this.announcement.set(msg));
  }

  // ---- menu ----

  protected toggle(): void {
    if (this.open()) this.closeMenu(true);
    else this.openMenu();
  }

  /** Opens the menu. */
  openMenu(): void {
    if (this.open() || this.disabled()) return;
    this.open.set(true);
    this.panel.open();
    afterNextRender(() => this.focusItem(this.activeIndex()), { injector: this.injector });
  }

  /** Closes the menu and returns focus to the button. */
  closeMenu(refocus = true): void {
    if (!this.open()) return;
    this.panel.close();
    this.afterMenuClosed(refocus);
  }

  private afterMenuClosed(refocus: boolean): void {
    if (!this.open()) return;
    this.open.set(false);
    if (refocus) this.trigger()?.nativeElement.focus();
  }

  private menuButtons(): HTMLElement[] {
    return Array.from(this.panel.element?.querySelectorAll<HTMLElement>('.tng-saved-views__item') ?? []);
  }

  private activeIndex(): number {
    return Math.max(
      this.items().findIndex((it) => it.kind === 'view' && it.view!.id === this.activeId()),
      0,
    );
  }

  private focusItem(i: number): void {
    const b = this.menuButtons();
    if (!b.length) return;
    b[(i + b.length) % b.length].focus();
  }

  protected onTriggerKey(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      this.openMenu();
    }
  }

  protected onMenuKey(e: KeyboardEvent): void {
    const b = this.menuButtons();
    const i = b.indexOf(e.target as HTMLElement);
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this.focusItem(i + 1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.focusItem(i < 0 ? b.length - 1 : i - 1);
        break;
      case 'Home':
        e.preventDefault();
        this.focusItem(0);
        break;
      case 'End':
        e.preventDefault();
        this.focusItem(b.length - 1);
        break;
      case 'Escape':
        e.preventDefault();
        this.closeMenu(true);
        break;
      case 'Tab':
        this.closeMenu(true);
        break;
    }
  }

  // ---- actions ----

  /** Applies a view: marks it active and emits `viewApplied`. */
  apply(view: TngSavedView, announce = true): void {
    this.closeMenu(true);
    this.activeId.set(view.id);
    this.viewApplied.emit(view);
    if (announce) this.announce(this.text().announceApplied.replace('{name}', view.name));
  }

  protected runAction(key: string): void {
    const a = this.activeView();
    this.closeMenu(false);
    switch (key) {
      case 'save':
        this.openDialog({ mode: 'save', view: null }, '');
        break;
      case 'update':
        if (a) void this.updateActive();
        this.trigger()?.nativeElement.focus();
        break;
      case 'rename':
        if (a) this.openDialog({ mode: 'rename', view: a }, a.name);
        break;
      case 'duplicate':
        if (a) this.openDialog({ mode: 'duplicate', view: a }, this.uniqueName(`${a.name} (${tngText(this.i18n, 'tng.savedViews.copySuffix', undefined, 'copy')})`));
        break;
      case 'delete':
        if (a) this.openDialog({ mode: 'delete', view: a }, '');
        break;
      case 'default':
        if (a) void this.toggleDefault(a);
        this.trigger()?.nativeElement.focus();
        break;
      case 'reset':
        this.reset();
        this.trigger()?.nativeElement.focus();
        break;
    }
  }

  private uniqueName(base: string): string {
    const taken = new Set(this.views().map((v) => v.name.trim().toLowerCase()));
    let name = base.slice(0, this.maxNameLength());
    let n = 2;
    while (taken.has(name.toLowerCase())) name = `${base.slice(0, Math.max(1, this.maxNameLength() - 4))} ${n++}`;
    return name;
  }

  private async updateActive(): Promise<void> {
    const a = this.activeView();
    if (!a) return;
    const updated: TngSavedView = { ...a, state: jsonCopy(this.state()) };
    await this.persist(this.views().map((v) => (v.id === a.id ? updated : v)));
    this.viewSaved.emit(updated);
    this.announce(this.text().announceUpdated.replace('{name}', a.name));
  }

  private async toggleDefault(a: TngSavedView): Promise<void> {
    const makeDefault = !a.isDefault;
    const next = this.views().map((v) => ({ ...v, isDefault: v.id === a.id ? makeDefault : false }));
    await this.persist(next);
    this.viewSaved.emit(next.find((v) => v.id === a.id)!);
  }

  /** Forgets the applied view and emits `viewReset` with the `defaultState`. */
  reset(): void {
    this.activeId.set(null);
    this.viewReset.emit(this.defaultState());
    this.announce(this.text().announceReset);
  }

  // ---- dialog ----

  private openDialog(d: DialogState, name: string): void {
    this.draftName.set(name);
    this.draftShared.set(d.mode === 'duplicate' ? !!d.view?.shared : false);
    this.attempted.set(false);
    this.dialog.set(d);
    afterNextRender(
      () => {
        const el = this.dlg()?.nativeElement;
        if (!el) return;
        if (typeof el.showModal === 'function') {
          if (!el.open) el.showModal();
        } else el.setAttribute('open', '');
        const input = this.nameInput()?.nativeElement;
        if (input) {
          input.focus();
          input.select();
        } else el.querySelector<HTMLElement>('button[type="submit"]')?.focus();
      },
      { injector: this.injector },
    );
  }

  protected closeDialog(): void {
    const el = this.dlg()?.nativeElement;
    if (el && typeof el.close === 'function') el.close();
    else {
      el?.removeAttribute('open');
      this.onDialogClosed();
    }
  }

  /** Runs when the dialog closes by any route: Escape, Cancel or a finished action. */
  protected onDialogClosed(): void {
    if (!this.dialog()) return;
    this.dialog.set(null);
    this.trigger()?.nativeElement.focus();
  }

  protected onNameInput(e: Event): void {
    this.draftName.set((e.target as HTMLInputElement).value);
  }

  protected onShareChange(e: Event): void {
    this.draftShared.set((e.target as HTMLInputElement).checked);
  }

  protected async onSubmit(e: Event): Promise<void> {
    e.preventDefault();
    const d = this.dialog();
    if (!d) return;
    if (d.mode === 'delete') {
      const v = d.view!;
      const wasActive = this.activeId() === v.id;
      await this.persist(this.views().filter((x) => x.id !== v.id));
      if (wasActive) this.activeId.set(null);
      this.viewDeleted.emit(v);
      this.announce(this.text().announceDeleted.replace('{name}', v.name));
      this.closeDialog();
      return;
    }
    this.attempted.set(true);
    if (this.nameError()) {
      this.nameInput()?.nativeElement.focus();
      return;
    }
    const name = this.draftName().trim();
    if (d.mode === 'rename') {
      const renamed: TngSavedView = { ...d.view!, name };
      await this.persist(this.views().map((v) => (v.id === renamed.id ? renamed : v)));
      this.viewSaved.emit(renamed);
      this.announce(this.text().announceRenamed.replace('{name}', name));
    } else {
      const created: TngSavedView = {
        id: newId(),
        name,
        state: jsonCopy(d.mode === 'duplicate' ? d.view!.state : this.state()),
        shared: this.allowShared() ? this.draftShared() : false,
      };
      await this.persist([...this.views(), created]);
      this.activeId.set(created.id);
      this.viewSaved.emit(created);
      this.announce(this.text().announceSaved.replace('{name}', name));
    }
    this.closeDialog();
  }
}
