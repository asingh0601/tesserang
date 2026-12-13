import { tngTimeMs, TngTimeValue } from 'tesserang';

/** The kinds of change a release can list. */
export type TngChangelogType = 'added' | 'changed' | 'fixed' | 'removed' | 'security' | 'deprecated';

/** The change types in the order they are shown inside a release. */
export const TNG_CHANGELOG_TYPES: readonly TngChangelogType[] = ['added', 'changed', 'deprecated', 'removed', 'fixed', 'security'];

/** One line of a release. */
export interface TngChangelogChange {
  /** What kind of change it is. */
  type: TngChangelogType;
  /** Description. Plain text, or markdown-lite when the component's `markdown` input is on. */
  text: string;
}

/** One released version. */
export interface TngChangelogEntry {
  /** Version such as `2.4.0`, `v1.0.0-beta.2`. Malformed versions are kept and listed after valid ones. */
  version: string;
  /** Release date: a Date, epoch milliseconds, or a string (a date-only string like `2026-03-04` is read as that calendar day). */
  date?: TngTimeValue | null;
  /** Optional headline of the release. */
  title?: string;
  /** The changes. */
  changes: TngChangelogChange[];
  /** Marks a release with breaking changes; a string is shown as the explanation. */
  breaking?: boolean | string;
}

/** A parsed version. */
export interface TngSemver {
  /** Major number. */
  major: number;
  /** Minor number. */
  minor: number;
  /** Patch number (0 when the version has only two parts). */
  patch: number;
  /** Pre-release identifiers: numbers stay numbers (`['beta', 2]`). Empty for a normal release. */
  pre: (string | number)[];
}

const SEMVER = /^[vV]?(\d{1,15})\.(\d{1,15})(?:\.(\d{1,15}))?(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;

/**
 * Reads a version such as `1.2.3`, `v2.0`, `1.0.0-beta.2+build5`. Returns null when it is not one (no minor part,
 * empty pre-release identifier, letters in a number, ...). Build metadata is ignored.
 */
export function tngChangelogParseVersion(version: string | null | undefined): TngSemver | null {
  if (typeof version !== 'string') return null;
  const m = SEMVER.exec(version.trim());
  if (!m) return null;
  let pre: (string | number)[] = [];
  if (m[4] !== undefined) {
    const ids = m[4].split('.');
    if (ids.some((i) => i === '')) return null;
    pre = ids.map((i) => (/^\d+$/.test(i) ? Number(i) : i));
  }
  return { major: Number(m[1]), minor: Number(m[2]), patch: m[3] === undefined ? 0 : Number(m[3]), pre };
}

function comparePre(a: (string | number)[], b: (string | number)[]): number {
  if (!a.length && !b.length) return 0;
  if (!a.length) return 1;
  if (!b.length) return -1;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const x = a[i];
    const y = b[i];
    if (x === y) continue;
    if (typeof x === 'number' && typeof y === 'number') return x < y ? -1 : 1;
    if (typeof x === 'number') return -1;
    if (typeof y === 'number') return 1;
    return x < y ? -1 : 1;
  }
  return a.length === b.length ? 0 : a.length < b.length ? -1 : 1;
}

/**
 * Compares two versions by semver rules: negative when `a` is older than `b`. A pre-release is older than its release,
 * numeric pre-release parts compare as numbers. A valid version is newer than a malformed one; two malformed ones are equal.
 */
export function tngChangelogCompare(a: string, b: string): number {
  const x = tngChangelogParseVersion(a);
  const y = tngChangelogParseVersion(b);
  if (!x || !y) return x ? 1 : y ? -1 : 0;
  return x.major - y.major || x.minor - y.minor || x.patch - y.patch || comparePre(x.pre, y.pre);
}

/** A release date as milliseconds and whether it was a date-only string (shown in UTC so the day never shifts). */
export interface TngChangelogDate {
  /** Epoch milliseconds. */
  ms: number;
  /** True for a `YYYY-MM-DD` string. */
  dateOnly: boolean;
}

/** Reads a release date; returns null when it is missing or not a date. */
export function tngChangelogDate(value: TngTimeValue | null | undefined): TngChangelogDate | null {
  if (value === null || value === undefined || value === '') return null;
  const ms = tngTimeMs(value);
  if (Number.isNaN(ms)) return null;
  return { ms, dateOnly: typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim()) };
}

/**
 * Sorts releases newest first (or oldest first with `'asc'`) and returns a new array. Versions are compared as semver
 * (pre-releases before their release); equal versions fall back to the date; malformed versions come last, newest date first.
 * The sort is stable.
 */
export function tngChangelogSort<T extends { version: string; date?: TngTimeValue | null }>(entries: readonly T[], order: 'desc' | 'asc' = 'desc'): T[] {
  const dir = order === 'desc' ? -1 : 1;
  const rows = entries.map((e, i) => ({ e, i, valid: tngChangelogParseVersion(e.version) !== null, t: tngChangelogDate(e.date)?.ms ?? NaN }));
  rows.sort((a, b) => {
    if (a.valid !== b.valid) return a.valid ? -1 : 1;
    const v = a.valid ? tngChangelogCompare(a.e.version, b.e.version) : 0;
    if (v) return v * dir;
    if (a.t !== b.t) {
      if (Number.isNaN(a.t)) return 1;
      if (Number.isNaN(b.t)) return -1;
      return (a.t - b.t) * dir;
    }
    return a.i - b.i;
  });
  return rows.map((r) => r.e);
}

/**
 * Whether a release is newer than what the user has seen. `lastSeen` is a version (`'2.1.0'`) or a date (Date,
 * epoch milliseconds, or a date string); anything else, or a release without a usable version or date, gives false.
 */
export function tngChangelogIsNew(entry: { version: string; date?: TngTimeValue | null }, lastSeen: TngTimeValue | null | undefined): boolean {
  if (lastSeen === null || lastSeen === undefined || lastSeen === '') return false;
  if (typeof lastSeen === 'string' && tngChangelogParseVersion(lastSeen)) {
    return tngChangelogParseVersion(entry.version) !== null && tngChangelogCompare(entry.version, lastSeen) > 0;
  }
  const seen = tngChangelogDate(lastSeen)?.ms;
  const at = tngChangelogDate(entry.date)?.ms;
  return seen !== undefined && at !== undefined && at > seen;
}

/** An element id for a version: `release-` plus the version in lower case with other characters turned into dashes. */
export function tngChangelogAnchor(version: string, prefix = 'release-'): string {
  const slug = String(version ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return prefix + (slug || 'untitled');
}
