/** Pure helpers behind the poll: percentages that add up to 100, the time left, and vote changes. */

/**
 * Turns vote counts into whole percentages that always add up to 100 (largest remainder method). Ties in the
 * remainder go to the earlier option. No votes (or negative, NaN and fractional counts) give zeros.
 *
 * @example
 * ```ts
 * tngPollPercents([1, 1, 1]); // [34, 33, 33]
 * ```
 */
export function tngPollPercents(counts: readonly number[]): number[] {
  const clean = counts.map((c) => (Number.isFinite(c) && c > 0 ? Math.floor(c) : 0));
  const total = clean.reduce((a, b) => a + b, 0);
  if (total === 0) return clean.map(() => 0);
  const exact = clean.map((c) => (c * 100) / total);
  const base = exact.map((x) => Math.floor(x));
  let left = 100 - base.reduce((a, b) => a + b, 0);
  const order = exact
    .map((x, i) => ({ i, rem: x - Math.floor(x) }))
    .sort((a, b) => b.rem - a.rem || a.i - b.i);
  for (let k = 0; left > 0 && order.length; k = (k + 1) % order.length, left--) base[order[k].i]++;
  return base;
}

/** The time left until `closesAt` split into parts, or null when there is no closing time. `done` is true once it passed. */
export interface TngPollRemaining {
  /** Milliseconds left, never below zero. */
  ms: number;
  /** True when the closing time has passed. */
  done: boolean;
  /** Whole days left. */
  days: number;
  /** Hours left after the days. */
  hours: number;
  /** Minutes left after the hours. */
  minutes: number;
  /** Seconds left after the minutes. */
  seconds: number;
}

/** Splits the time between `now` and `closesAt` (epoch milliseconds, NaN means unknown and gives null). */
export function tngPollRemaining(closesAt: number, now: number): TngPollRemaining | null {
  if (!Number.isFinite(closesAt) || !Number.isFinite(now)) return null;
  const ms = Math.max(0, closesAt - now);
  const s = Math.ceil(ms / 1000);
  return { ms, done: closesAt <= now, days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

/** A short text for the time left: "2d 3h", "4h 05m", "3m 20s", "12s". */
export function tngPollFormatRemaining(r: TngPollRemaining): string {
  if (r.days > 0) return `${r.days}d ${r.hours}h`;
  if (r.hours > 0) return `${r.hours}h ${String(r.minutes).padStart(2, '0')}m`;
  if (r.minutes > 0) return `${r.minutes}m ${String(r.seconds).padStart(2, '0')}s`;
  return `${r.seconds}s`;
}

/** One answer of a poll. */
export interface TngPollOption {
  /** Unique id; this is what `myVote` holds. */
  id: string;
  /** Text shown for the answer. It is never rendered as HTML. */
  label: string;
  /** Number of votes. */
  votes: number;
  /** Names of the people who voted for it (shown for a non-anonymous poll). */
  voters?: string[];
}

/**
 * Returns new options with the old choice taken away and the new one added. Counts never go below zero and unknown
 * ids are ignored. When `name` is given the voter list of each option is updated too.
 */
export function tngPollApplyVote(options: readonly TngPollOption[], previous: readonly string[], next: readonly string[], name?: string): TngPollOption[] {
  const was = new Set(previous);
  const now = new Set(next);
  return options.map((o) => {
    const had = was.has(o.id);
    const has = now.has(o.id);
    if (had === has) return o;
    const votes = Math.max(0, (Number.isFinite(o.votes) ? o.votes : 0) + (has ? 1 : -1));
    const list = (o.voters ?? []).filter((v) => v !== name);
    const voters = name === undefined ? o.voters : has ? [...list, name] : list;
    return { ...o, votes, voters };
  });
}
