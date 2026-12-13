// Pure logic of the permissions matrix: no DOM, no Angular. The value is an object that maps a role id to the list of permission ids
// that role has been granted.

/** A column of the matrix. */
export interface TngPermRole {
  /** Unique id of the role. */
  id: string;
  /** Column title. */
  label: string;
  /** Short text shown under the title. */
  description?: string;
  /** The whole column is visible but cannot be changed. */
  readonly?: boolean;
  /** The whole column is shown dimmed and cannot be changed. */
  disabled?: boolean;
  /** Why the column is locked; shown as a tooltip and read out. */
  reason?: string;
}

/** A row of the matrix. */
export interface TngPermission {
  /** Unique id of the permission. */
  id: string;
  /** Row title. */
  label: string;
  /** Short text shown under the title. */
  description?: string;
  /** The whole row is visible but cannot be changed. */
  readonly?: boolean;
  /** The whole row is shown dimmed and cannot be changed. */
  disabled?: boolean;
  /** Why the row is locked; shown as a tooltip and read out. */
  reason?: string;
}

/** A collapsible group of permissions. */
export interface TngPermMatrixGroup {
  /** Unique id of the group. */
  id: string;
  /** Group title. */
  label: string;
  /** The permissions in this group. */
  permissions: TngPermission[];
}

/** The model: role id to the ids of the permissions that role has. */
export type TngPermValue = Record<string, string[]>;

/** Why a cell cannot be changed: `readonly` shows the value as is, `disabled` also dims it. */
export interface TngPermLock {
  /** How the cell is locked. */
  state: 'readonly' | 'disabled';
  /** Explanation, shown as a tooltip and announced. */
  reason?: string;
}

/** Decides per cell whether it is locked; return null or undefined for an editable cell. */
export type TngPermCellRule = (roleId: string, permissionId: string) => TngPermLock | null | undefined;

/** One cell of the matrix. */
export interface TngPermCell {
  /** Role id. */
  role: string;
  /** Permission id. */
  permission: string;
}

/** What changed between two values. */
export interface TngPermDiff {
  /** Cells that were granted. */
  added: TngPermCell[];
  /** Cells that were revoked. */
  removed: TngPermCell[];
}

/** What a group, row or column toggle shows: every cell granted, some, or none. */
export type TngPermState = 'all' | 'some' | 'none';

/** Which control changed the value. */
export type TngPermScope = 'cell' | 'group' | 'role' | 'permission' | 'all';

/** What the matrix emits when the user changes something. */
export interface TngPermChange {
  /** The new value. */
  value: TngPermValue;
  /** The cells that were granted and revoked by this change. */
  diff: TngPermDiff;
  /** Which control was used. */
  scope: TngPermScope;
}

/** Whether a role has a permission. */
export function tngPermHas(value: TngPermValue, role: string, permission: string): boolean {
  return !!value?.[role]?.includes(permission);
}

/**
 * Finds out whether a cell is locked: the role, the permission and the optional rule are checked in that order, and a `disabled`
 * lock wins over a `readonly` one.
 * @example
 * ```ts
 * tngPermLockOf(role, permission, undefined); // null when editable
 * ```
 */
export function tngPermLockOf(role: TngPermRole, permission: TngPermission, rule?: TngPermCellRule | null): TngPermLock | null {
  const locks: TngPermLock[] = [];
  if (role.disabled) locks.push({ state: 'disabled', reason: role.reason });
  else if (role.readonly) locks.push({ state: 'readonly', reason: role.reason });
  if (permission.disabled) locks.push({ state: 'disabled', reason: permission.reason });
  else if (permission.readonly) locks.push({ state: 'readonly', reason: permission.reason });
  const r = rule?.(role.id, permission.id);
  if (r) locks.push(r);
  if (!locks.length) return null;
  const strong = locks.find(l => l.state === 'disabled') ?? locks[0];
  return { state: strong.state, reason: strong.reason ?? locks.find(l => l.reason)?.reason };
}

/** The state of a set of cells: `all` when every cell is granted, `none` when no cell is, otherwise `some`. An empty set is `none`. */
export function tngPermStateOf(value: TngPermValue, cells: readonly TngPermCell[]): TngPermState {
  let n = 0;
  for (const c of cells) if (tngPermHas(value, c.role, c.permission)) n++;
  return n === 0 ? 'none' : n === cells.length ? 'all' : 'some';
}

/**
 * Grants or revokes cells and returns a new value (the old one is not changed). Arrays are written in the order of `order` (the
 * catalogue order of the permissions) so equal sets always give equal values; unknown ids already in the value are kept at the end.
 * @example
 * ```ts
 * tngPermSet({ admin: ['read'] }, [{ role: 'admin', permission: 'write' }], true, ['read', 'write']); // { admin: ['read', 'write'] }
 * ```
 */
export function tngPermSet(value: TngPermValue, cells: readonly TngPermCell[], granted: boolean, order: readonly string[] = []): TngPermValue {
  const out: TngPermValue = {};
  for (const [k, v] of Object.entries(value ?? {})) out[k] = [...v];
  const touched = new Set<string>();
  for (const c of cells) {
    const list = (out[c.role] ??= []);
    const at = list.indexOf(c.permission);
    if (granted && at < 0) list.push(c.permission);
    else if (!granted && at >= 0) list.splice(at, 1);
    touched.add(c.role);
  }
  const rank = new Map(order.map((id, i) => [id, i]));
  for (const role of touched) {
    out[role] = [...new Set(out[role])].sort((a, b) => (rank.get(a) ?? 1e9) - (rank.get(b) ?? 1e9));
  }
  return out;
}

/** The cells that differ between two values. */
export function tngPermDiff(before: TngPermValue, after: TngPermValue): TngPermDiff {
  const added: TngPermCell[] = [];
  const removed: TngPermCell[] = [];
  const roles = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  for (const role of roles) {
    const a = new Set(before?.[role] ?? []);
    const b = new Set(after?.[role] ?? []);
    for (const p of b) if (!a.has(p)) added.push({ role, permission: p });
    for (const p of a) if (!b.has(p)) removed.push({ role, permission: p });
  }
  return { added, removed };
}

/**
 * Removes roles and permissions that are not in the catalogue and duplicates, and writes the permissions in catalogue order.
 * Every known role gets an array.
 */
export function tngPermNormalize(value: TngPermValue, roles: readonly TngPermRole[], groups: readonly TngPermMatrixGroup[]): TngPermValue {
  const order = groups.flatMap(g => g.permissions.map(p => p.id));
  const known = new Set(order);
  const out: TngPermValue = {};
  for (const r of roles) {
    const have = new Set((value?.[r.id] ?? []).filter(p => known.has(p)));
    out[r.id] = order.filter(p => have.has(p));
  }
  return out;
}

/**
 * Applies a toggle to a set of cells: when every editable cell is already granted they are all revoked, otherwise they are all granted.
 * Locked cells are never touched. Returns the new value and what changed; an empty diff means nothing could be changed.
 * @example
 * ```ts
 * const { value, diff } = tngPermToggle({}, cells, lockOf, order);
 * ```
 */
export function tngPermToggle(
  value: TngPermValue,
  cells: readonly TngPermCell[],
  isLocked: (c: TngPermCell) => boolean,
  order: readonly string[] = [],
): { value: TngPermValue; diff: TngPermDiff } {
  const editable = cells.filter(c => !isLocked(c));
  if (!editable.length) return { value, diff: { added: [], removed: [] } };
  const grant = !editable.every(c => tngPermHas(value, c.role, c.permission));
  const next = tngPermSet(value, editable, grant, order);
  return { value: next, diff: tngPermDiff(value, next) };
}
