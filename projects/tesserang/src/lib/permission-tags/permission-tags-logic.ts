/** A map from a permission to the permissions that come with it, for example `{ admin: ['orders.*', 'users.read'] }`. Keys and values may be wildcards. */
export type TngPermImplied = Readonly<Record<string, readonly string[]>>;

/** One permission offered in a group, with an optional label and description. */
export interface TngPermOption {
  /** The permission string stored in the value, for example `orders.read`. */
  value: string;
  /** Text shown in the list instead of the value. */
  label?: string;
  /** A second muted line in the list. */
  description?: string;
}

/** A named group of suggested permissions, for example "Orders". */
export interface TngPermGroup {
  /** Title of the group in the suggestion list. */
  label: string;
  /** The permissions in the group, as plain strings or options. */
  permissions: readonly (string | TngPermOption)[];
}

/** What a set of granted permissions comes to once implied permissions are added. */
export interface TngPermExpansion {
  /** Everything granted: the explicit permissions first, then the implied ones in the order they were found. */
  effective: string[];
  /** Only the implied permissions, those that were not granted explicitly. */
  implied: string[];
  /** For each implied permission, the granted permissions that brought it in. */
  via: Record<string, string[]>;
}

/** Why a typed permission was refused. */
export type TngPermRejectReason = 'empty' | 'format' | 'wildcard' | 'unknown' | 'duplicate' | 'max';

/** Whether `pattern` grants `perm`. A pattern is a permission, `*` (everything) or `prefix.*` (everything under the prefix, any depth). `perm` may itself be a pattern: `orders.*` covers `orders.items.*`. */
export function tngPermCovers(pattern: string, perm: string): boolean {
  if (pattern === perm || pattern === '*') return true;
  if (pattern.length > 2 && pattern.endsWith('.*')) {
    const prefix = pattern.slice(0, -1);
    return perm.startsWith(prefix) && perm.length > prefix.length;
  }
  return false;
}

/** True when some permission in `granted` covers `perm`. */
export function tngPermGranted(granted: readonly string[], perm: string): boolean {
  return granted.some((g) => tngPermCovers(g, perm));
}

/**
 * Adds the permissions that come with the granted ones. `implied` maps a permission to what it brings; a wildcard that is
 * granted triggers every key it covers (granting `orders.*` also brings what `orders.edit` implies). Follows chains,
 * survives cycles (each permission is added once, so `a -> b -> a` ends) and ignores anything that is not a string.
 */
export function tngPermExpand(value: readonly string[] | null | undefined, implied: TngPermImplied | null | undefined): TngPermExpansion {
  const explicit: string[] = [];
  const seen = new Set<string>();
  for (const v of Array.isArray(value) ? value : []) {
    if (typeof v === 'string' && v && !seen.has(v)) {
      seen.add(v);
      explicit.push(v);
    }
  }
  const map = implied ?? {};
  const keys = Object.keys(map);
  const out: string[] = [];
  const via: Record<string, string[]> = {};
  const explicitSet = new Set(explicit);
  const queue = [...explicit];
  for (let q = 0; q < queue.length; q++) {
    const held = queue[q];
    for (const k of keys) {
      if (!tngPermCovers(held, k)) continue;
      const list = map[k];
      if (!Array.isArray(list)) continue;
      for (const p of list) {
        if (typeof p !== 'string' || !p || p === held) continue;
        if (explicitSet.has(p)) continue;
        if (!seen.has(p)) {
          seen.add(p);
          out.push(p);
          queue.push(p);
          via[p] = [held];
        } else if (via[p] && !via[p].includes(held)) via[p].push(held);
      }
    }
  }
  return { effective: [...explicit, ...out], implied: out, via };
}

/** The permissions that would stop being granted if `removed` were taken out of `value` (not counting `removed` itself). Empty when nothing else depends on it. */
export function tngPermLost(value: readonly string[], removed: string, implied: TngPermImplied | null | undefined): string[] {
  const before = tngPermExpand(value, implied).effective;
  const after = tngPermExpand(
    value.filter((v) => v !== removed),
    implied,
  ).effective;
  return before.filter((p) => p !== removed && !tngPermGranted(after, p));
}

const FORMAT = new RegExp('^(\\*|[A-Za-z0-9_:/-]+(\\.[A-Za-z0-9_:/-]+)*(\\.\\*)?)$');

/** Checks typed text. Returns the cleaned permission, or the reason it is refused (`empty`, `format` for illegal characters or a wildcard in the middle, `wildcard` when wildcards are off). */
export function tngPermParse(text: string, allowWildcards = true): { ok: true; value: string } | { ok: false; reason: 'empty' | 'format' | 'wildcard' } {
  const v = (text ?? '').trim();
  if (!v) return { ok: false, reason: 'empty' };
  if (v.length > 120 || !FORMAT.test(v)) return { ok: false, reason: 'format' };
  if (!allowWildcards && v.includes('*')) return { ok: false, reason: 'wildcard' };
  return { ok: true, value: v };
}

/** The permission strings of groups, flattened and without duplicates. */
export function tngPermFlatten(groups: readonly TngPermGroup[] | null | undefined): string[] {
  const out = new Set<string>();
  for (const g of groups ?? []) for (const p of g.permissions ?? []) out.add(typeof p === 'string' ? p : p.value);
  return [...out];
}

/** Whether `perm` is in the known list. A wildcard is known when it covers at least one known permission. */
export function tngPermIsKnown(perm: string, known: readonly string[]): boolean {
  if (known.includes(perm)) return true;
  return perm.includes('*') && known.some((k) => tngPermCovers(perm, k));
}
