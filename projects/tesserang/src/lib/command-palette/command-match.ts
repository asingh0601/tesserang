/** Ranking and highlighting for the command palette. Internal: not exported from the public API. */

export interface MatchResult {
  /** Higher is better. */
  score: number;
  /** Indices of the label characters to highlight. */
  indices: number[];
}

export interface MatchTarget {
  label: string;
  keywords?: readonly string[];
  group?: string;
}

function isWordStart(text: string, i: number): boolean {
  return i === 0 || /[\s\-_/.:>]/.test(text[i - 1]);
}

function range(from: number, len: number): number[] {
  return Array.from({ length: len }, (_, i) => from + i);
}

/** Matches one token against a target; the best kind of match wins. */
function matchToken(token: string, label: string, keywords: readonly string[], group: string): MatchResult | null {
  const lower = label.toLowerCase();
  if (lower === token) return { score: 1000, indices: range(0, label.length) };
  if (lower.startsWith(token)) return { score: 900, indices: range(0, token.length) };
  // a word of the label starts with the token
  for (let i = 1; i < lower.length; i++) {
    if (isWordStart(lower, i) && lower.startsWith(token, i)) return { score: 700 - Math.min(i, 100), indices: range(i, token.length) };
  }
  const at = lower.indexOf(token);
  if (at >= 0) return { score: 500 - Math.min(at, 100), indices: range(at, token.length) };
  // keywords and group: matched, nothing to highlight in the label
  for (const k of keywords) {
    const kl = k.toLowerCase();
    if (kl.startsWith(token) || kl.split(/[\s\-_]+/).some((w) => w.startsWith(token))) return { score: 400, indices: [] };
  }
  if (keywords.some((k) => k.toLowerCase().includes(token))) return { score: 250, indices: [] };
  if (group.toLowerCase().includes(token)) return { score: 100, indices: [] };
  // fuzzy: the letters appear in order, rewarding word starts and runs
  const hits: number[] = [];
  let from = 0;
  let score = 150;
  let prev = -2;
  for (const ch of token) {
    const i = lower.indexOf(ch, from);
    if (i < 0) return null;
    if (i === prev + 1) score += 12;
    else if (isWordStart(lower, i)) score += 8;
    else score -= Math.min(i - from, 10);
    hits.push(i);
    prev = i;
    from = i + 1;
  }
  return { score: Math.max(score, 1), indices: hits };
}

/**
 * Scores a command for a query. Every whitespace separated word of the query must match: as the start of the label,
 * the start of a label word, anywhere in the label, a keyword, the group, or as letters in order (fuzzy).
 * Returns null when it does not match. An empty query matches everything with score 0.
 */
export function tngMatchCommand(query: string, target: MatchTarget): MatchResult | null {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return { score: 0, indices: [] };
  let score = 0;
  const idx = new Set<number>();
  for (const t of tokens) {
    const m = matchToken(t, target.label, target.keywords ?? [], target.group ?? '');
    if (!m) return null;
    score += m.score;
    m.indices.forEach((i) => idx.add(i));
  }
  // shorter labels first among equals
  score -= Math.min(target.label.length, 60) / 100;
  return { score, indices: [...idx].sort((a, b) => a - b) };
}

export interface LabelPart {
  text: string;
  hit: boolean;
}

/** Splits a label into runs that are, or are not, highlighted. */
export function tngSplitLabel(label: string, indices: readonly number[]): LabelPart[] {
  if (indices.length === 0) return [{ text: label, hit: false }];
  const set = new Set(indices);
  const parts: LabelPart[] = [];
  for (let i = 0; i < label.length; i++) {
    const hit = set.has(i);
    const last = parts[parts.length - 1];
    if (last && last.hit === hit) last.text += label[i];
    else parts.push({ text: label[i], hit });
  }
  return parts;
}
