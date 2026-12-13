/** Pure helpers behind the comment editor: file limits, drafts and size text. */

/** Why a file was not accepted. */
export type TngCommentRejectReason = 'type' | 'size' | 'count' | 'duplicate';

/** A file that was refused and the reason. */
export interface TngCommentRejected {
  /** The refused file. */
  file: File;
  /** Why: wrong type, too big, too many files, or already attached. */
  reason: TngCommentRejectReason;
}

/** Limits for attachments. */
export interface TngCommentFileLimits {
  /** Most files on one comment; 0 means no limit. */
  maxFiles: number;
  /** Largest file in bytes; 0 means no limit. */
  maxSize: number;
  /** Allowed types like the `accept` attribute of a file input: `image/*,.pdf,application/zip`. Empty allows everything. */
  accept: string;
}

/**
 * Whether a file matches an `accept` list (comma separated: `.ext`, `type/sub`, `type/*`). An empty list accepts
 * everything. Matching ignores case.
 */
export function tngCommentAccepts(file: { name: string; type: string }, accept: string): boolean {
  const rules = accept
    .split(',')
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean);
  if (!rules.length) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return rules.some((r) => (r.startsWith('.') ? name.endsWith(r) : r.endsWith('/*') ? type.startsWith(r.slice(0, -1)) : type === r));
}

/**
 * Sorts new files into accepted and rejected ones against the limits and the files already attached. The same name,
 * size and modified time counts as a duplicate. Files beyond `maxFiles` are rejected with `count`.
 */
export function tngCommentCheckFiles(
  incoming: readonly File[],
  existing: readonly File[],
  limits: TngCommentFileLimits,
): { accepted: File[]; rejected: TngCommentRejected[] } {
  const accepted: File[] = [];
  const rejected: TngCommentRejected[] = [];
  const same = (a: File, b: File) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;
  for (const file of incoming) {
    if (existing.some((e) => same(e, file)) || accepted.some((e) => same(e, file))) rejected.push({ file, reason: 'duplicate' });
    else if (!tngCommentAccepts(file, limits.accept)) rejected.push({ file, reason: 'type' });
    else if (limits.maxSize > 0 && file.size > limits.maxSize) rejected.push({ file, reason: 'size' });
    else if (limits.maxFiles > 0 && existing.length + accepted.length >= limits.maxFiles) rejected.push({ file, reason: 'count' });
    else accepted.push(file);
  }
  return { accepted, rejected };
}

/** A file size as text: `512 B`, `1.5 KB`, `3.2 MB`. */
export function tngCommentFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let v = bytes / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v >= 10 ? Math.round(v) : Math.round(v * 10) / 10} ${units[i]}`;
}

const DRAFT_PREFIX = 'tng-comment-draft:';
const memory = new Map<string, string>();

function store(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Reads the draft saved under `key` (localStorage, with an in-memory copy when storage is blocked or full). */
export function tngCommentDraftRead(key: string): string {
  try {
    const v = store()?.getItem(DRAFT_PREFIX + key);
    if (typeof v === 'string') return v;
  } catch {
    /* storage blocked: use the memory copy */
  }
  return memory.get(key) ?? '';
}

/** Saves a draft; an empty text removes it. */
export function tngCommentDraftWrite(key: string, text: string): void {
  if (!text) return tngCommentDraftClear(key);
  memory.set(key, text);
  try {
    store()?.setItem(DRAFT_PREFIX + key, text);
  } catch {
    /* quota or blocked: the memory copy still works for this page view */
  }
}

/** Removes the draft saved under `key`. */
export function tngCommentDraftClear(key: string): void {
  memory.delete(key);
  try {
    store()?.removeItem(DRAFT_PREFIX + key);
  } catch {
    /* nothing to do */
  }
}
