import type { AbstractControl } from '@angular/forms';

/** How a step says whether it is valid: a boolean, a function (may read signals) or an Angular form control or group. */
export type TngWizardValidity = boolean | (() => boolean) | AbstractControl | null | undefined;

/** The state of one step as the header shows it. */
export type TngWizardStatus = 'current' | 'complete' | 'invalid' | 'visited' | 'upcoming';

/** The state of the draft autosave, as the indicator shows it. */
export type TngSaveStatus = 'idle' | 'saving' | 'saved' | 'error';

/** The draft as kept in the store. */
export interface TngWizardDraft {
  /** Schema version of `data`; compare it with the wizard's `draftVersion`. */
  v: number;
  /** When the draft was written, in milliseconds since the epoch. */
  savedAt: number;
  /** Index of the step the user was on. */
  step: number;
  /** The saved form value (without excluded and sensitive keys). */
  data: unknown;
}

/**
 * Where drafts are kept. Both methods may return a promise. `remove` is optional: without it the wizard
 * calls `set(key, null)` to clear a draft.
 */
export interface TngWizardStore {
  /** Reads the draft stored under `key`, or null when there is none. */
  get(key: string): TngWizardDraft | null | undefined | Promise<TngWizardDraft | null | undefined>;
  /** Writes the draft (or null to clear it) under `key`. */
  set(key: string, draft: TngWizardDraft | null): void | Promise<void>;
  /** Deletes the draft stored under `key`. */
  remove?(key: string): void | Promise<void>;
}

/** The key names (case-insensitive, matched anywhere in the name) that are never written to a draft. */
export const TNG_WIZARD_SENSITIVE_PATTERN = /pass(word|wd|code|phrase)?|pwd|secret|token|cvv|cvc|^pin$|ssn|cardnumber|card_number/i;

/** True when a key name looks sensitive (password, token, cvv and so on) or is listed in `exclude` (case-insensitive, exact). */
export function tngWizardIsSensitiveKey(key: string, exclude: readonly string[] = []): boolean {
  const k = key.toLowerCase();
  return TNG_WIZARD_SENSITIVE_PATTERN.test(key) || exclude.some((e) => e.toLowerCase() === k);
}

/**
 * Returns a copy of `value` without sensitive and excluded keys, at any depth. Safe on cycles (a repeated object is
 * replaced by undefined), skips functions, symbols and class instances other than plain objects, arrays and dates,
 * and stops at 40 levels.
 */
export function tngWizardStrip(value: unknown, exclude: readonly string[] = []): unknown {
  const seen = new WeakSet<object>();
  const walk = (v: unknown, depth: number): unknown => {
    if (v === null || typeof v !== 'object') {
      return typeof v === 'function' || typeof v === 'symbol' || typeof v === 'bigint' ? undefined : v;
    }
    if (v instanceof Date) return v.toISOString();
    if (depth > 40 || seen.has(v)) return undefined;
    seen.add(v);
    let out: unknown;
    if (Array.isArray(v)) {
      out = v.map((x) => walk(x, depth + 1));
    } else {
      const proto = Object.getPrototypeOf(v);
      if (proto !== Object.prototype && proto !== null) {
        out = undefined;
      } else {
        const o: Record<string, unknown> = {};
        for (const k of Object.keys(v)) {
          if (tngWizardIsSensitiveKey(k, exclude)) continue;
          const r = walk((v as Record<string, unknown>)[k], depth + 1);
          if (r !== undefined) o[k] = r;
        }
        out = o;
      }
    }
    seen.delete(v);
    return out;
  };
  return walk(value, 0);
}

/** Whether one step is valid. A function that throws counts as invalid; a disabled control counts as valid; a pending control as invalid. */
export function tngWizardStepValid(validity: TngWizardValidity): boolean {
  if (validity === null || validity === undefined) return true;
  if (typeof validity === 'boolean') return validity;
  try {
    if (typeof validity === 'function') return !!validity();
    if (validity.disabled) return true;
    return validity.status === 'VALID';
  } catch {
    return false;
  }
}

/** The index of the first step that is invalid and not optional, or -1. */
export function tngWizardFirstInvalid(valid: readonly boolean[], optional: readonly boolean[], upTo = valid.length): number {
  for (let i = 0; i < Math.min(upTo, valid.length); i++) if (!valid[i] && !optional[i]) return i;
  return -1;
}

/**
 * Whether the user may jump to step `target` from step `current`. Going back is always allowed. Going forward is allowed
 * only with `free` navigation, to a step already visited, and only when every required step before it is valid.
 */
export function tngWizardCanGo(
  target: number,
  current: number,
  visited: ReadonlySet<number>,
  valid: readonly boolean[],
  optional: readonly boolean[],
  free: boolean,
): boolean {
  if (target < 0 || target >= valid.length || !Number.isInteger(target)) return false;
  if (target <= current) return true;
  if (!free || !visited.has(target)) return false;
  return tngWizardFirstInvalid(valid, optional, target) === -1;
}

/** The header status of step `i`. */
export function tngWizardStatusOf(i: number, current: number, visited: ReadonlySet<number>, valid: readonly boolean[]): TngWizardStatus {
  if (i === current) return 'current';
  if (visited.has(i)) return valid[i] ? 'complete' : 'invalid';
  return 'upcoming';
}

/** Builds the stored form of a draft. */
export function tngWizardEnvelope(data: unknown, step: number, version: number, now = Date.now()): TngWizardDraft {
  return { v: version, savedAt: now, step, data };
}

/**
 * Checks a draft read from a store. A draft of the current version is returned as is. An older or newer one is passed
 * to `migrate(data, fromVersion)`; without `migrate`, or when it throws or returns undefined, the draft is dropped (null).
 * Anything that is not a well-formed draft is dropped too.
 */
export function tngWizardReadDraft(
  raw: unknown,
  version: number,
  migrate?: ((data: unknown, fromVersion: number) => unknown) | null,
): TngWizardDraft | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Partial<TngWizardDraft>;
  if (typeof d.v !== 'number' || !Number.isFinite(d.v) || d.data === undefined) return null;
  const savedAt = typeof d.savedAt === 'number' && Number.isFinite(d.savedAt) ? d.savedAt : 0;
  const step = typeof d.step === 'number' && Number.isInteger(d.step) && d.step >= 0 ? d.step : 0;
  if (d.v === version) return { v: version, savedAt, step, data: d.data };
  if (!migrate) return null;
  try {
    const data = migrate(d.data, d.v);
    return data === undefined ? null : { v: version, savedAt, step, data };
  } catch {
    return null;
  }
}

/** Formats a time as HH:MM for the saved indicator. `locale` defaults to the browser's; pass one to fix the output. */
export function tngWizardFormatTime(at: Date | number | null | undefined, locale?: string): string {
  if (at === null || at === undefined) return '';
  const d = at instanceof Date ? at : new Date(at);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  } catch {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${p(d.getHours())}:${p(d.getMinutes())}`;
  }
}

/** A store backed by `localStorage` (or any Storage you pass). Every call is wrapped so a blocked or full storage never throws. */
export function tngWizardLocalStore(storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null): TngWizardStore {
  const area = () => {
    if (storage) return storage;
    try {
      return typeof localStorage === 'undefined' ? null : localStorage;
    } catch {
      return null;
    }
  };
  return {
    get(key) {
      try {
        const raw = area()?.getItem(key);
        return raw ? (JSON.parse(raw) as TngWizardDraft) : null;
      } catch {
        return null;
      }
    },
    set(key, draft) {
      const a = area();
      if (!a) throw new Error('Storage is not available');
      if (draft === null) a.removeItem(key);
      else a.setItem(key, JSON.stringify(draft));
    },
    remove(key) {
      try {
        area()?.removeItem(key);
      } catch {
        /* nothing to clear */
      }
    },
  };
}
