import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, tngText } from '../i18n/i18n';
import {
  TngPermCell,
  TngPermCellRule,
  TngPermChange,
  TngPermLevelOption,
  TngPermLevelValue,
  TngPermMatrixGroup,
  TngPermLock,
  TngPermRole,
  TngPermScope,
  TngPermState,
  TngPermValue,
  TngPermission,
  tngPermHas,
  tngPermDiff,
  tngPermLevelOf,
  tngPermLockOf,
  tngPermSetLevel,
  tngPermStateOf,
  tngPermToggle,
} from './permissions-logic';

export * from './permissions-logic';

/** Every text of the permissions matrix; pass a partial object to the `labels` input to translate or reword. `{name}` parts are filled in. */
export interface TngPermLabels {
  permission: string;
  allRoles: string;
  selectRole: string;
  selectPermission: string;
  selectGroup: string;
  selectGroupRole: string;
  cellLabel: string;
  expand: string;
  collapse: string;
  count: string;
  legend: string;
  legendGranted: string;
  legendNone: string;
  legendSome: string;
  legendReadonly: string;
  legendDisabled: string;
  locked: string;
  lockedNoReason: string;
  granted: string;
  revoked: string;
  bulkGranted: string;
  bulkRevoked: string;
  levelNone: string;
  levelSet: string;
}

/** The English texts used when `labels` does not override them. */
export const TNG_PERM_LABELS: TngPermLabels = {
  permission: 'Permission',
  allRoles: 'All roles',
  selectRole: 'All permissions for {role}',
  selectPermission: '{permission} for all roles',
  selectGroup: '{group} for all roles',
  selectGroupRole: '{group} for {role}',
  cellLabel: '{permission}, {role}',
  expand: 'Expand {group}',
  collapse: 'Collapse {group}',
  count: '{n} of {total}',
  legend: 'Legend',
  legendGranted: 'Granted',
  legendNone: 'Not granted',
  legendSome: 'Some granted',
  legendReadonly: 'Read-only',
  legendDisabled: 'Not available',
  locked: 'Locked: {reason}',
  lockedNoReason: 'This setting cannot be changed',
  granted: '{permission} granted to {role}',
  revoked: '{permission} revoked from {role}',
  bulkGranted: '{n} permissions granted',
  bulkRevoked: '{n} permissions revoked',
  levelNone: 'None',
  levelSet: '{permission} for {role}: {level}',
};

function fmt(tpl: string, vars: Record<string, string | number>): string {
  return tpl.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
}

/** @internal */
export interface TngPermBoxCtx {
  r: number;
  c: number;
  state: TngPermState;
  label: string;
  cells: TngPermCell[];
  scope: TngPermScope;
  lock: TngPermLock | null;
  /** Text read out for a single permission cell. */
  name?: string;
  /** Levels of a levelled permission cell; the cell then shows a menu instead of a checkbox. */
  levels?: TngPermLevelOption[];
  /** Level id the cell has now, or an empty text for none (levelled cells only). */
  level?: string;
}

/** @internal */
export interface TngPermRow {
  r: number;
  kind: 'group' | 'perm';
  group: TngPermMatrixGroup;
  perm?: TngPermission;
  open: boolean;
  all: TngPermBoxCtx;
  cells: TngPermBoxCtx[];
  /** Number of granted cells in the row for a group (used for the counter). */
  granted: number;
  total: number;
}

let uid = 0;

/**
 * A matrix for editing which role has which permission: roles are the columns, permissions (in collapsible groups) the rows. Group, row
 * and column toggles show all, some or none and change every editable cell they cover; cells can be read-only or disabled with a
 * reason. Keyboard: Tab enters the grid, the arrow keys, Home, End and Page keys move between cells, Space toggles. On a narrow container
 * the matrix stacks one block per role. `[(value)]` maps each role id to its permission ids and `changed` reports exactly what changed.
 *
 * @example
 * ```html
 * <tng-permissions-matrix [roles]="roles" [groups]="groups" [(value)]="grants" (changed)="audit($event.diff)" />
 * ```
 */
@Component({
  selector: 'tng-permissions-matrix',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet],
  styleUrl: './permissions-matrix.scss',
  host: { class: 'tng-perm', '[class.tng-perm--stacked]': 'stacked()' },
  template: `
    <ng-template #box let-b>
      @if (b.levels) {
        <select
          class="tng-perm__level"
          [class.is-readonly]="b.lock?.state === 'readonly'"
          [class.is-disabled]="b.lock?.state === 'disabled'"
          [attr.data-r]="b.r >= 0 ? b.r : null"
          [attr.data-c]="b.r >= 0 ? b.c : null"
          [tabindex]="tab(b.r, b.c)"
          [attr.aria-label]="b.label"
          [disabled]="!!b.lock"
          [attr.title]="b.lock ? lockText(b.lock) : null"
          (change)="onLevel($event, b)"
        >
          <option value="" [selected]="!b.level">{{ t().levelNone }}</option>
          @for (l of b.levels; track l.id) {
            <option [value]="l.id" [selected]="b.level === l.id">{{ l.label }}</option>
          }
        </select>
      } @else {
      <input
        type="checkbox"
        class="tng-perm__box"
        [class.is-readonly]="b.lock?.state === 'readonly'"
        [class.is-disabled]="b.lock?.state === 'disabled'"
        [attr.data-r]="b.r >= 0 ? b.r : null"
        [attr.data-c]="b.r >= 0 ? b.c : null"
        [tabindex]="tab(b.r, b.c)"
        [checked]="b.state === 'all'"
        [indeterminate]="b.state === 'some'"
        [attr.aria-checked]="b.state === 'some' ? 'mixed' : null"
        [attr.aria-label]="b.label"
        [attr.aria-disabled]="b.lock ? 'true' : null"
        [attr.aria-readonly]="b.lock?.state === 'readonly' ? 'true' : null"
        [attr.title]="b.lock ? lockText(b.lock) : null"
        (click)="onBox($event, b)"
      />
      }
    </ng-template>

    <div class="tng-perm__sr" role="status" aria-live="polite">{{ announcement() }}</div>

    @if (stacked()) {
      <div class="tng-perm__stack" role="group" [attr.aria-label]="ariaText()">
        @for (role of roles(); track role.id; let ri = $index) {
          <section class="tng-perm__role" [attr.aria-labelledby]="id + '-role-' + ri">
            <header class="tng-perm__role-head">
              <div class="tng-perm__role-title">
                <h4 [id]="id + '-role-' + ri">{{ role.label }}</h4>
                @if (role.description) {
                  <p>{{ role.description }}</p>
                }
              </div>
              <span class="tng-perm__count">{{ roleCount(role.id) }}</span>
              <ng-container *ngTemplateOutlet="box; context: { $implicit: stackAll(role) }" />
            </header>
            @for (g of groups(); track g.id) {
              <div class="tng-perm__sgroup">
                <div class="tng-perm__sghead">
                  <button type="button" class="tng-perm__toggle" [attr.aria-expanded]="stackOpen(role.id, g.id)" (click)="toggleStack(role.id, g.id)">
                    <svg class="tng-perm__chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
                    <span>{{ g.label }}</span>
                  </button>
                  <ng-container *ngTemplateOutlet="box; context: { $implicit: stackGroup(role, g) }" />
                </div>
                @if (stackOpen(role.id, g.id)) {
                  <ul class="tng-perm__slist">
                    @for (p of g.permissions; track p.id) {
                      <li class="tng-perm__sitem">
                        <label>
                          <ng-container *ngTemplateOutlet="box; context: { $implicit: stackCell(role, p) }" />
                          <span class="tng-perm__sname">
                            {{ p.label }}
                            @if (p.description) {
                              <small>{{ p.description }}</small>
                            }
                          </span>
                        </label>
                      </li>
                    }
                  </ul>
                }
              </div>
            }
          </section>
        }
      </div>
    } @else {
      <div class="tng-perm__scroll" [style.max-height]="maxHeight()">
        <table class="tng-perm__table" role="grid" [attr.aria-label]="ariaText()" (keydown)="onKey($event)" (focusin)="onFocusIn($event)">
          <thead>
            <tr>
              <th scope="col" class="tng-perm__corner">{{ t().permission }}</th>
              @if (!singleSubject()) {
                <th scope="col" class="tng-perm__colhead tng-perm__colhead--all">
                  <span class="tng-perm__roletitle">{{ t().allRoles }}</span>
                  <small class="tng-perm__roledesc" aria-hidden="true"></small>
                  <ng-container *ngTemplateOutlet="box; context: { $implicit: headAll() }" />
                </th>
              }
              @for (role of roles(); track role.id; let ri = $index) {
                <th scope="col" class="tng-perm__colhead" [attr.title]="role.description || null">
                  <span class="tng-perm__roletitle">{{ role.label }}</span>
                  <small class="tng-perm__roledesc">{{ role.description }}</small>
                  <ng-container *ngTemplateOutlet="box; context: { $implicit: headRoles()[ri] }" />
                </th>
              }
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track row.group.id + '/' + (row.perm?.id ?? '')) {
              @if (row.kind === 'group') {
                <tr class="tng-perm__grouprow">
                  <th scope="row" class="tng-perm__rowhead">
                    <button
                      type="button"
                      class="tng-perm__toggle"
                      [attr.data-r]="row.r"
                      data-c="0"
                      [tabindex]="tab(row.r, 0)"
                      [attr.aria-expanded]="row.open"
                      [attr.aria-label]="fmt(row.open ? t().collapse : t().expand, { group: row.group.label })"
                      (click)="toggleGroup(row.group.id)"
                    >
                      <svg class="tng-perm__chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
                      <span>{{ row.group.label }}</span>
                    </button>
                    <span class="tng-perm__count">{{ fmt(t().count, { n: row.granted, total: row.total }) }}</span>
                  </th>
                  @if (!singleSubject()) {
                    <td class="tng-perm__cell"><ng-container *ngTemplateOutlet="box; context: { $implicit: row.all }" /></td>
                  }
                  @for (b of row.cells; track $index) {
                    <td class="tng-perm__cell"><ng-container *ngTemplateOutlet="box; context: { $implicit: b }" /></td>
                  }
                </tr>
              } @else {
                <tr class="tng-perm__permrow">
                  <th scope="row" class="tng-perm__rowhead tng-perm__rowhead--perm">
                    <span class="tng-perm__permname">{{ row.perm!.label }}</span>
                    @if (row.perm!.description) {
                      <small class="tng-perm__permdesc">{{ row.perm!.description }}</small>
                    }
                  </th>
                  @if (!singleSubject()) {
                    <td class="tng-perm__cell"><ng-container *ngTemplateOutlet="box; context: { $implicit: row.all }" /></td>
                  }
                  @for (b of row.cells; track $index) {
                    <td class="tng-perm__cell"><ng-container *ngTemplateOutlet="box; context: { $implicit: b }" /></td>
                  }
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    }

    @if (showLegend()) {
      <ul class="tng-perm__legend" [attr.aria-label]="t().legend">
        <li><span class="tng-perm__swatch is-on" aria-hidden="true"></span>{{ t().legendGranted }}</li>
        <li><span class="tng-perm__swatch" aria-hidden="true"></span>{{ t().legendNone }}</li>
        <li><span class="tng-perm__swatch is-some" aria-hidden="true"></span>{{ t().legendSome }}</li>
        <li><span class="tng-perm__swatch is-on is-readonly" aria-hidden="true"></span>{{ t().legendReadonly }}</li>
        <li><span class="tng-perm__swatch is-disabled" aria-hidden="true"></span>{{ t().legendDisabled }}</li>
      </ul>
    }
  `,
})
export class TngPermissionsMatrix {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(TngI18n);

  /** The roles, shown as columns. */
  readonly roles = input.required<TngPermRole[]>();
  /** The permissions in collapsible groups, shown as rows. */
  readonly groups = input.required<TngPermMatrixGroup[]>();
  /** The grants: an object that maps each role id to the ids of its permissions. Two-way bindable. */
  readonly value = model<TngPermValue>({});
  /** Decides per cell whether it is `readonly` or `disabled` (with an optional reason); return null for an editable cell. */
  readonly cellRule = input<TngPermCellRule | null>(null);
  /** Makes every cell read-only. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables every cell. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The chosen level of each levelled permission (role id, then permission id, then level id). Two-way bindable; only needed when a permission has `levels`. */
  readonly levelValue = model<TngPermLevelValue>({});
  /** Hides the "all roles" column so the matrix is one column of grants for a single subject (default `false`). */
  readonly singleSubject = input(false, { transform: booleanAttribute });
  /** Ids of the groups that are collapsed. Two-way bindable. */
  readonly collapsed = model<string[]>([]);
  /** `auto` stacks one block per role when the component is narrower than `stackBelow`; `table` and `stacked` force one layout. */
  readonly layout = input<'auto' | 'table' | 'stacked'>('auto');
  /** Width in pixels under which `auto` layout stacks the roles. */
  readonly stackBelow = input(640, { transform: numberAttribute });
  /** Largest height of the table before it scrolls (headers and the first column stay in view). Any CSS length. */
  readonly maxHeight = input('32rem');
  /** Shows the legend below the matrix. */
  readonly showLegend = input(true, { transform: booleanAttribute });
  /** Accessible name of the grid. */
  readonly ariaLabel = input('Permissions');
  /** Replaces any of the texts; give only the ones you change. */
  readonly labels = input<Partial<TngPermLabels>>({});
  /** Emits the new value and the exact cells granted and revoked whenever the user changes something. */
  readonly changed = output<TngPermChange>();

  protected readonly id = `tng-perm-${++uid}`;
  protected readonly fmt = fmt;
  protected readonly t = computed<TngPermLabels>(() => {
    const own = this.labels();
    const out = { ...TNG_PERM_LABELS };
    for (const k of Object.keys(TNG_PERM_LABELS) as (keyof TngPermLabels)[]) {
      out[k] = tngText(this.i18n, 'tng.permissionsMatrix.labels.' + k, own[k], TNG_PERM_LABELS[k]);
    }
    return out;
  });
  protected readonly ariaText = computed(() => tngText(this.i18n, 'tng.permissionsMatrix.ariaLabel', this.ariaLabel(), 'Permissions'));
  protected readonly announcement = signal('');
  private readonly narrow = signal(false);
  protected readonly stacked = computed(() => this.layout() === 'stacked' || (this.layout() === 'auto' && this.narrow()));
  private readonly firstCol = computed(() => (this.singleSubject() ? 2 : 1));
  private readonly active = signal({ r: 0, c: 1 });
  private readonly stackClosed = signal<ReadonlySet<string>>(new Set());

  private readonly order = computed(() => this.groups().flatMap(g => g.permissions.map(p => p.id)));
  private readonly total = computed(() => this.order().length);

  constructor() {
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const el = this.host.nativeElement;
      const ro = new ResizeObserver(entries => this.narrow.set((entries[0]?.contentRect.width ?? el.clientWidth) < this.stackBelow()));
      ro.observe(el);
      this.narrow.set(el.clientWidth > 0 && el.clientWidth < this.stackBelow());
      this.destroyRef.onDestroy(() => ro.disconnect());
    });
  }

  // ---------------------------------------------------------------- locks and cells

  private readonly locks = computed(() => {
    const map = new Map<string, TngPermLock>();
    const rule = this.cellRule();
    const all = this.disabled() ? 'disabled' : this.readonly() ? 'readonly' : null;
    for (const r of this.roles()) {
      for (const g of this.groups()) {
        for (const p of g.permissions) {
          let lock = tngPermLockOf(r, p, rule);
          if (all && lock?.state !== 'disabled') lock = { state: all, reason: lock?.reason };
          if (lock) map.set(r.id + '\n' + p.id, lock);
        }
      }
    }
    return map;
  });

  private lockFor(role: string, permission: string): TngPermLock | null {
    return this.locks().get(role + '\n' + permission) ?? null;
  }

  /** Lock shown on a toggle that covers several cells: set only when every one of them is locked. */
  private lockOfCells(cells: readonly TngPermCell[]): TngPermLock | null {
    if (!cells.length) return { state: 'disabled' };
    let first: TngPermLock | null = null;
    for (const c of cells) {
      const l = this.lockFor(c.role, c.permission);
      if (!l) return null;
      if (!first || (l.state === 'disabled' && first.state !== 'disabled')) first = l;
    }
    return first;
  }

  private box(r: number, c: number, cells: TngPermCell[], scope: TngPermScope, label: string): TngPermBoxCtx {
    return { r, c, cells, scope, label, state: tngPermStateOf(this.value(), cells), lock: this.lockOfCells(cells) };
  }

  /** A single permission cell: a checkbox, or a level menu for a levelled permission. */
  private cellBox(r: number, c: number, role: TngPermRole, p: TngPermission, label: string): TngPermBoxCtx {
    const base: TngPermBoxCtx = { ...this.box(r, c, [{ role: role.id, permission: p.id }], 'cell', label), name: p.label };
    if (!p.levels?.length) return base;
    return { ...base, levels: p.levels, level: tngPermLevelOf(this.value(), this.levelValue(), role.id, p) ?? '' };
  }

  private cellsOf(roleIds: string[], perms: TngPermission[]): TngPermCell[] {
    return roleIds.flatMap(role => perms.map(p => ({ role, permission: p.id })));
  }

  private readonly allPerms = computed(() => this.groups().flatMap(g => g.permissions));
  private readonly roleIds = computed(() => this.roles().map(r => r.id));

  protected readonly headAll = computed(() => this.box(0, 1, this.cellsOf(this.roleIds(), this.allPerms()), 'all', this.t().allRoles));
  protected readonly headRoles = computed(() =>
    this.roles().map((role, i) => this.box(0, 2 + i, this.cellsOf([role.id], this.allPerms()), 'role', fmt(this.t().selectRole, { role: role.label }))),
  );

  protected readonly rows = computed<TngPermRow[]>(() => {
    const out: TngPermRow[] = [];
    const roles = this.roles();
    const ids = this.roleIds();
    const closed = new Set(this.collapsed());
    const tt = this.t();
    let r = 1;
    for (const g of this.groups()) {
      const open = !closed.has(g.id);
      const gCells = this.cellsOf(ids, g.permissions);
      const gAll = this.box(r, 1, gCells, 'group', fmt(tt.selectGroup, { group: g.label }));
      const granted = gCells.filter(c => tngPermHas(this.value(), c.role, c.permission)).length;
      out.push({
        r,
        kind: 'group',
        group: g,
        open,
        all: gAll,
        cells: roles.map((role, i) => this.box(r, 2 + i, this.cellsOf([role.id], g.permissions), 'group', fmt(tt.selectGroupRole, { group: g.label, role: role.label }))),
        granted,
        total: gCells.length,
      });
      r++;
      if (!open) continue;
      for (const p of g.permissions) {
        const pAll = this.box(r, 1, this.cellsOf(ids, [p]), 'permission', fmt(tt.selectPermission, { permission: p.label }));
        out.push({
          r,
          kind: 'perm',
          group: g,
          perm: p,
          open,
          all: pAll,
          cells: roles.map((role, i) => this.cellBox(r, 2 + i, role, p, fmt(tt.cellLabel, { permission: p.label, role: role.label }))),
          granted: 0,
          total: 0,
        });
        r++;
      }
    }
    return out;
  });

  // ---------------------------------------------------------------- stacked layout

  protected stackAll(role: TngPermRole): TngPermBoxCtx {
    return this.box(-1, 0, this.cellsOf([role.id], this.allPerms()), 'role', fmt(this.t().selectRole, { role: role.label }));
  }

  protected stackGroup(role: TngPermRole, g: TngPermMatrixGroup): TngPermBoxCtx {
    return this.box(-1, 0, this.cellsOf([role.id], g.permissions), 'group', fmt(this.t().selectGroupRole, { group: g.label, role: role.label }));
  }

  protected stackCell(role: TngPermRole, p: TngPermission): TngPermBoxCtx {
    return this.cellBox(-1, 0, role, p, fmt(this.t().cellLabel, { permission: p.label, role: role.label }));
  }

  protected roleCount(roleId: string): string {
    const n = this.order().filter(p => tngPermHas(this.value(), roleId, p)).length;
    return fmt(this.t().count, { n, total: this.total() });
  }

  protected stackOpen(role: string, group: string): boolean {
    return !this.stackClosed().has(role + '\n' + group);
  }

  protected toggleStack(role: string, group: string): void {
    const next = new Set(this.stackClosed());
    const k = role + '\n' + group;
    if (!next.delete(k)) next.add(k);
    this.stackClosed.set(next);
  }

  protected toggleGroup(id: string): void {
    const next = new Set(this.collapsed());
    if (!next.delete(id)) next.add(id);
    this.collapsed.set([...next]);
  }

  // ---------------------------------------------------------------- interaction

  protected lockText(lock: TngPermLock): string {
    return lock.reason ? fmt(this.t().locked, { reason: lock.reason }) : this.t().lockedNoReason;
  }

  protected onBox(e: Event, b: TngPermBoxCtx): void {
    e.preventDefault();
    if (b.lock) {
      this.announcement.set(this.lockText(b.lock));
      return;
    }
    const { value, diff } = tngPermToggle(this.value(), b.cells, c => !!this.lockFor(c.role, c.permission), this.order());
    if (!diff.added.length && !diff.removed.length) return;
    this.value.set(value);
    const levelValue = this.pruneLevels(diff.added.concat(diff.removed));
    this.changed.emit(levelValue ? { value, diff, scope: b.scope, levelValue } : { value, diff, scope: b.scope });
    this.announce(b, diff.added.length, diff.removed.length);
  }

  /** Forgets the stored level of cells that were granted or revoked in bulk, so a grant starts at the lowest level. */
  private pruneLevels(cells: TngPermCell[]): TngPermLevelValue | null {
    const current = this.levelValue();
    let next: TngPermLevelValue | null = null;
    for (const c of cells) {
      if (current[c.role]?.[c.permission] == null) continue;
      next ??= Object.fromEntries(Object.entries(current).map(([r, m]) => [r, { ...m }]));
      delete next[c.role][c.permission];
    }
    if (next) this.levelValue.set(next);
    return next ?? (Object.keys(current).length ? current : null);
  }

  protected onLevel(e: Event, b: TngPermBoxCtx): void {
    const sel = e.target as HTMLSelectElement;
    const { role, permission } = b.cells[0];
    const perm = this.allPerms().find(p => p.id === permission);
    if (!perm || this.lockFor(role, permission)) {
      sel.value = b.level ?? '';
      return;
    }
    const from = tngPermLevelOf(this.value(), this.levelValue(), role, perm);
    const to = sel.value || null;
    if (to === from) return;
    const before = this.value();
    const next = tngPermSetLevel(before, this.levelValue(), role, perm, to, this.order());
    this.value.set(next.value);
    this.levelValue.set(next.levelValue);
    this.changed.emit({
      value: next.value,
      diff: tngPermDiff(before, next.value),
      scope: 'cell',
      levelValue: next.levelValue,
      levelChange: { role, permission, from, to },
    });
    const roleLabel = this.roles().find(r => r.id === role)?.label ?? role;
    const levelLabel = perm.levels?.find(l => l.id === to)?.label ?? this.t().levelNone;
    this.announcement.set(fmt(this.t().levelSet, { permission: perm.label, role: roleLabel, level: levelLabel }));
  }

  private announce(b: TngPermBoxCtx, added: number, removed: number): void {
    const t = this.t();
    const roles = new Map(this.roles().map(r => [r.id, r.label]));
    if (b.scope === 'cell') {
      const role = roles.get(b.cells[0].role) ?? '';
      this.announcement.set(fmt(added ? t.granted : t.revoked, { permission: b.name ?? b.cells[0].permission, role }));
    } else {
      this.announcement.set(fmt(added ? t.bulkGranted : t.bulkRevoked, { n: added || removed }));
    }
  }

  // ---------------------------------------------------------------- keyboard grid

  private readonly tabAt = computed(() => {
    const a = this.active();
    const rows = this.rows();
    const row = a.r === 0 ? null : rows.find(x => x.r === a.r);
    const first = this.firstCol();
    const ok = a.r === 0 ? a.c >= first && a.c <= 1 + this.roles().length : !!row && (a.c >= first || row.kind === 'group') && a.c <= 1 + this.roles().length;
    return ok ? a : { r: 0, c: first };
  });

  protected tab(r: number, c: number): number {
    if (r < 0) return 0;
    const a = this.tabAt();
    return a.r === r && a.c === c ? 0 : -1;
  }

  protected onFocusIn(e: FocusEvent): void {
    const el = (e.target as HTMLElement | null)?.closest?.('[data-r]') as HTMLElement | null;
    if (el) this.active.set({ r: +el.dataset['r']!, c: +el.dataset['c']! });
  }

  protected onKey(e: KeyboardEvent): void {
    const el = (e.target as HTMLElement | null)?.closest?.('[data-r]') as HTMLElement | null;
    if (!el || e.altKey || e.metaKey) return;
    const r = +el.dataset['r']!;
    const c = +el.dataset['c']!;
    const lastRow = this.rows().length;
    const lastCol = 1 + this.roles().length;
    const at = (rr: number, cc: number) => this.host.nativeElement.querySelector<HTMLElement>(`[data-r="${rr}"][data-c="${cc}"]`);
    /** First existing cell in a row, walking sideways from a column. */
    const inRow = (rr: number, from: number, dir: number) => {
      for (let cc = from; cc >= 0 && cc <= lastCol; cc += dir) {
        const x = at(rr, cc);
        if (x) return x;
      }
      return null;
    };
    /** First existing cell in a column, walking up or down from a row. */
    const inCol = (from: number, cc: number, dir: number) => {
      for (let rr = from; rr >= 0 && rr <= lastRow; rr += dir) {
        const x = at(rr, cc);
        if (x) return x;
      }
      return null;
    };
    let goal: HTMLElement | null = null;
    // a level menu keeps its own Up, Down, Home and End; Ctrl+Up, Ctrl+Down and the Page keys move between cells instead
    if (el.tagName === 'SELECT' && !(e.ctrlKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) && !['ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown'].includes(e.key)) return;
    switch (e.key) {
      case 'ArrowRight':
        goal = inRow(r, c + 1, 1);
        break;
      case 'ArrowLeft':
        goal = inRow(r, c - 1, -1);
        break;
      case 'ArrowDown':
        goal = inCol(r + 1, c, 1);
        break;
      case 'ArrowUp':
        goal = inCol(r - 1, c, -1);
        break;
      case 'PageDown':
        goal = inCol(Math.min(lastRow, r + 5), c, 1) ?? inCol(Math.min(lastRow, r + 5), c, -1);
        break;
      case 'PageUp':
        goal = inCol(Math.max(0, r - 5), c, -1) ?? inCol(Math.max(0, r - 5), c, 1);
        break;
      case 'Home':
        goal = e.ctrlKey ? (inCol(0, 1, 1) ?? null) : inRow(r, 0, 1);
        break;
      case 'End':
        goal = e.ctrlKey ? inCol(lastRow, lastCol, -1) : inRow(r, lastCol, -1);
        break;
      default:
        return;
    }
    e.preventDefault();
    goal?.focus();
  }
}
