/** Pure helpers behind `tng-regex-tester`. The only code that touches the DOM is {@link tngRegexExecute}, which starts a Worker. */

/** One capture group of a match. */
export interface TngRegexGroup {
  /** 1-based group number. */
  index: number;
  /** Name of a named group. */
  name?: string;
  /** Captured text, `undefined` when the group did not take part in the match. */
  text: string | undefined;
  /** Start offset in the sample, -1 when the group did not match. */
  start: number;
  /** End offset (exclusive), -1 when the group did not match. */
  end: number;
}

/** One match of the pattern in the sample text. */
export interface TngRegexMatch {
  /** Start offset. */
  index: number;
  /** End offset (exclusive). */
  end: number;
  text: string;
  groups: TngRegexGroup[];
}

/** Outcome of {@link tngRegexRun}. */
export type TngRegexRunResult =
  | { ok: true; matches: TngRegexMatch[]; truncated: boolean; replaced: string | null }
  | { ok: false; error: string };

/** What {@link tngRegexExecute} resolves with: a result, or a note that the time budget ran out. */
export type TngRegexOutcome = TngRegexRunResult | { ok: false; timedOut: true; error: string };

/** Flags the tester offers, with a short explanation each. */
export const TNG_REGEX_FLAGS: { flag: string; label: string }[] = [
  { flag: 'g', label: 'global: find all matches' },
  { flag: 'i', label: 'ignore case' },
  { flag: 'm', label: 'multiline: ^ and $ match at every line' },
  { flag: 's', label: 'dotAll: . also matches a line break' },
  { flag: 'u', label: 'unicode' },
  { flag: 'v', label: 'unicode sets' },
  { flag: 'y', label: 'sticky: match only at lastIndex' },
  { flag: 'd', label: 'indices' },
];

/** Result of {@link tngRegexBuild}. */
export type TngRegexBuild = { ok: true; regex: RegExp } | { ok: false; error: string };

/** Turns the engine's message into a short one ("Unterminated group"). */
export function tngRegexCleanError(e: unknown): string {
  let msg = e instanceof Error ? e.message : String(e);
  msg = msg.replace(/^Invalid regular expression: /, '');
  const i = msg.lastIndexOf('/: ');
  if (i >= 0 && msg.startsWith('/')) msg = msg.slice(i + 3);
  return msg.length > 200 ? msg.slice(0, 200) + '…' : msg;
}

/** Compiles a pattern with flags without running it. Never throws: a bad pattern or flag gives a readable error. Compiling is safe, only matching can be slow. */
export function tngRegexBuild(pattern: string, flags: string): TngRegexBuild {
  if (typeof pattern !== 'string' || typeof flags !== 'string') return { ok: false, error: 'Pattern and flags must be text' };
  if (pattern === '') return { ok: false, error: 'Enter a pattern' };
  if (pattern.length > 5000) return { ok: false, error: 'The pattern is longer than 5000 characters' };
  try {
    return { ok: true, regex: new RegExp(pattern, flags) };
  } catch (e) {
    return { ok: false, error: tngRegexCleanError(e) };
  }
}

/**
 * Runs a pattern over a text and collects the matches (and, if `replacement` is not `null`, the replaced text).
 * Self-contained on purpose: the Worker runs the source of this very function (see {@link tngRegexWorkerSource}), so it must not use anything outside itself.
 * It has no time limit of its own: call it through {@link tngRegexExecute} unless the pattern is trusted.
 */
export function tngRegexRun(pattern: string, flags: string, text: string, max: number, replacement: string | null): TngRegexRunResult {
  const names: (string | undefined)[] = [];
  let inClass = false;
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === '\\') {
      i++;
    } else if (inClass) {
      if (c === ']') inClass = false;
    } else if (c === '[') {
      inClass = true;
    } else if (c === '(') {
      if (pattern[i + 1] !== '?') names.push(undefined);
      else if (pattern[i + 2] === '<' && pattern[i + 3] !== '=' && pattern[i + 3] !== '!') {
        const end = pattern.indexOf('>', i + 3);
        names.push(end > 0 ? pattern.slice(i + 3, end) : undefined);
      }
    }
  }
  let re: RegExp;
  let withIndices = true;
  try {
    re = new RegExp(pattern, flags.indexOf('d') >= 0 ? flags : flags + 'd');
  } catch (e) {
    try {
      re = new RegExp(pattern, flags);
      withIndices = false;
    } catch (e2) {
      let msg = e2 instanceof Error ? e2.message : String(e2);
      msg = msg.replace(/^Invalid regular expression: /, '');
      const k = msg.lastIndexOf('/: ');
      if (k >= 0 && msg.charAt(0) === '/') msg = msg.slice(k + 3);
      return { ok: false, error: msg };
    }
  }
  const matches: TngRegexMatch[] = [];
  let truncated = false;
  try {
    for (;;) {
      if (matches.length >= max) {
        truncated = true;
        break;
      }
      const m = re.exec(text) as (RegExpExecArray & { indices?: [number, number][] }) | null;
      if (!m) break;
      const groups: TngRegexGroup[] = [];
      for (let g = 1; g < m.length; g++) {
        const span = withIndices && m.indices ? m.indices[g] : undefined;
        groups.push({ index: g, name: names[g - 1], text: m[g], start: span ? span[0] : -1, end: span ? span[1] : -1 });
      }
      matches.push({ index: m.index, end: m.index + m[0].length, text: m[0], groups });
      if (!re.global) break;
      if (m[0] === '') {
        const unicode = re.unicode || (re as any).unicodeSets;
        const code = text.charCodeAt(re.lastIndex);
        re.lastIndex += unicode && code >= 0xd800 && code <= 0xdbff ? 2 : 1;
        if (re.lastIndex > text.length) break;
      }
    }
    let replaced: string | null = null;
    if (replacement !== null) {
      re.lastIndex = 0;
      replaced = text.replace(re, replacement);
    }
    return { ok: true, matches, truncated, replaced };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/** The source of the Worker that runs {@link tngRegexRun}. */
export function tngRegexWorkerSource(): string {
  return `const run = ${tngRegexRun.toString()};\nself.onmessage = (e) => { const d = e.data; self.postMessage(run(d.pattern, d.flags, d.text, d.max, d.replacement)); };`;
}

/** Quick check for the classic catastrophic shapes: a quantified group that contains a quantifier or an alternation, such as `(a+)+` or `(a|aa)*`. Only used when no Worker is available. */
export function tngRegexRisky(pattern: string): boolean {
  return /\((?:[^()\\]|\\.)*[+*](?:[^()\\]|\\.)*\)[+*{]/.test(pattern) || /\((?:[^()\\]|\\.)*\|(?:[^()\\]|\\.)*\)[+*{]/.test(pattern);
}

/** A running regex job. */
export interface TngRegexJob {
  /** Resolves with the result, an error, or `timedOut` once the time budget is spent. */
  promise: Promise<TngRegexOutcome>;
  /** Stops the job (and terminates its Worker) without resolving it with a result. */
  cancel(): void;
}

/** What to run. */
export interface TngRegexRequest {
  pattern: string;
  flags: string;
  text: string;
  max: number;
  replacement: string | null;
}

/**
 * Runs a request in a Worker built from a Blob and terminates the Worker when `timeoutMs` has passed, so a pattern that backtracks without end
 * (`(a+)+$` on a long run of a) cannot freeze the page. Without Worker support (or when a Content-Security-Policy refuses `blob:` workers)
 * it runs on the page only for patterns that pass {@link tngRegexRisky}, and refuses the others with a message.
 */
export function tngRegexExecute(req: TngRegexRequest, timeoutMs = 1000): TngRegexJob {
  let cancelled = false;
  let worker: Worker | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let finish: (o: TngRegexOutcome) => void = () => {};
  const promise = new Promise<TngRegexOutcome>((resolve) => {
    finish = resolve;
  });
  const runHere = () => {
    if (tngRegexRisky(req.pattern)) {
      finish({ ok: false, error: 'This pattern can take exponential time and no Worker is available to guard it, so it was not run.' });
      return;
    }
    finish(tngRegexRun(req.pattern, req.flags, req.text, req.max, req.replacement));
  };
  const canWorker = typeof Worker !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function';
  if (!canWorker) {
    Promise.resolve().then(() => !cancelled && runHere());
  } else {
    let url = '';
    try {
      url = URL.createObjectURL(new Blob([tngRegexWorkerSource()], { type: 'text/javascript' }));
      worker = new Worker(url);
    } catch {
      worker = null;
    }
    if (url) setTimeout(() => URL.revokeObjectURL(url), 5000);
    if (!worker) {
      Promise.resolve().then(() => !cancelled && runHere());
    } else {
      const w = worker;
      timer = setTimeout(() => {
        w.terminate();
        worker = null;
        finish({ ok: false, timedOut: true, error: `Stopped after ${timeoutMs} ms: the pattern may backtrack catastrophically.` });
      }, Math.max(50, timeoutMs));
      w.onmessage = (e: MessageEvent) => {
        clearTimeout(timer);
        w.terminate();
        worker = null;
        finish(e.data as TngRegexRunResult);
      };
      w.onerror = (e: ErrorEvent) => {
        clearTimeout(timer);
        w.terminate();
        worker = null;
        e.preventDefault?.();
        finish({ ok: false, error: e.message || 'The worker failed' });
      };
      w.postMessage(req);
    }
  }
  return {
    promise,
    cancel() {
      cancelled = true;
      clearTimeout(timer);
      worker?.terminate();
      worker = null;
    },
  };
}

/** A stretch of the sample text, either plain (`match` is -1) or the n-th match. */
export interface TngRegexSegment {
  text: string;
  match: number;
}

/** Cuts a text into plain and matched stretches for the highlight overlay. Empty matches have no width and are skipped; overlapping or out-of-range matches are ignored. */
export function tngRegexSegments(text: string, matches: TngRegexMatch[]): TngRegexSegment[] {
  const out: TngRegexSegment[] = [];
  let pos = 0;
  matches.forEach((m, i) => {
    if (m.end <= m.index || m.index < pos || m.end > text.length) return;
    if (m.index > pos) out.push({ text: text.slice(pos, m.index), match: -1 });
    out.push({ text: text.slice(m.index, m.end), match: i });
    pos = m.end;
  });
  if (pos < text.length || out.length === 0) out.push({ text: text.slice(pos), match: -1 });
  return out;
}

/** Normalises a flag string: keeps known flags, drops duplicates and unknown letters, in a stable order. */
export function tngRegexNormalizeFlags(flags: string): string {
  const order = 'dgimsuvy';
  return order.split('').filter((f) => flags.includes(f)).join('');
}
