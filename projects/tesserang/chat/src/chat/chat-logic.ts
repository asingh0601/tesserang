import { tngSafeUrl } from 'tesserang/editors';

/** Who wrote a chat message. */
export type TngChatRole = 'user' | 'assistant' | 'system';

/** Delivery state of a chat message. `streaming` is an assistant message still being written; `error` shows the retry state. */
export type TngChatStatus = 'sending' | 'streaming' | 'done' | 'error';

/** One source an assistant answer is based on. */
export interface TngCitation {
  /** Number shown on the chip and used by inline `[n]` markers. Defaults to the position (1, 2, 3 ...). */
  index?: number;
  /** Title of the source. */
  title: string;
  /** Address of the source. Only `http` and `https` addresses become links; anything else is shown as text. */
  url?: string;
  /** A short excerpt, shown in the popover. */
  snippet?: string;
  /** Name shown beside the title; defaults to the host name of `url`. */
  source?: string;
}

/** One message of a {@link TngChatThread}. */
export interface TngChatMessage {
  /** Unique key of the message (used to keep rows stable while streaming). */
  id: string | number;
  /** Author role. */
  role: TngChatRole;
  /** Text of the message (Markdown for assistant messages). */
  content: string;
  /** Display name of the author; consecutive messages from the same name and role are grouped. */
  name?: string;
  /** Address of an avatar image. Without it the initials of `name` are shown. */
  avatar?: string;
  /** When it was written (Date, epoch milliseconds or an ISO string). */
  time?: Date | number | string;
  /** Delivery state; defaults to `done`. */
  status?: TngChatStatus;
  /** Text shown when `status` is `error`; defaults to the thread's `errorText`. */
  error?: string;
  /** Hidden reasoning shown in a collapsible "Thinking" section of an assistant message. */
  thinking?: string;
  /** Sources of an assistant answer. */
  citations?: TngCitation[];
  /** Your own data for the message (attachments, a generated document, a retry count); the library never reads it. Use it in the `#message` and `#actions` slots. */
  data?: unknown;
  /** A name of a `tng-icon` shown as the avatar (for example `bi-robot`) when there is no `avatar` image. */
  avatarIcon?: string;
  /** Short text shown as the avatar (an emoji or two letters) when there is no image or icon. */
  avatarText?: string;
}

/** A row of the thread: either a day divider or a message with its position in a group. */
export interface TngChatRow {
  /** Stable key. */
  key: string;
  /** `day` for a divider, `message` for a message. */
  kind: 'day' | 'message';
  /** Divider text (when `kind` is `day`). */
  label?: string;
  /** The message (when `kind` is `message`). */
  message?: TngChatMessage;
  /** First message of a group: shows avatar, name and time. */
  first?: boolean;
  /** Last message of a group. */
  last?: boolean;
  /** Position of the message in the whole `messages` list. */
  index?: number;
}

/** One entry of a {@link TngPromptSuggestions} list. */
export interface TngPromptSuggestion {
  /** Text on the chip or card title. */
  label: string;
  /** Second line of a card. */
  description?: string;
  /** Text emitted when picked; defaults to `label`. */
  prompt?: string;
  /** Key for tracking; defaults to the label. */
  id?: string | number;
}

/** Upload state of one file in the composer, for its status chip. */
export interface TngChatFileStatus {
  /** `uploading` pauses sending; `ready` shows the size as usual; `error` shows `message`. */
  status: 'uploading' | 'ready' | 'error';
  /** 0 to 1 while uploading; omit for an unknown length. */
  progress?: number;
  /** Text of the error chip. */
  message?: string;
}

/** A file waiting in the composer. */
export interface TngChatAttachmentIssue {
  /** The refused file. */
  file: File;
  /** `type` (not accepted), `size` (too large) or `count` (too many files). */
  reason: 'type' | 'size' | 'count';
}

/** Converts a message time to a Date, or null when it is missing or invalid. */
export function tngChatToDate(value: Date | number | string | undefined): Date | null {
  if (value === undefined || value === null || value === '') return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/** Texts of the day dividers. */
export interface TngChatDayLabels {
  /** Label of the current day. */
  today: string;
  /** Label of the day before. */
  yesterday: string;
  /** Locale for other days. */
  locale?: string;
}

/** Text of a day divider: "Today", "Yesterday" or a long date. */
export function tngChatDayLabel(date: Date, now: Date, labels: TngChatDayLabels): string {
  if (dayKey(date) === dayKey(now)) return labels.today;
  const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (dayKey(date) === dayKey(y)) return labels.yesterday;
  try {
    return new Intl.DateTimeFormat(labels.locale, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }).format(date);
  } catch {
    return date.toDateString();
  }
}

/**
 * Turns messages into rows with day dividers and group flags. A message continues the previous group when it has the
 * same role and name, no more than `gapMinutes` have passed and the day is the same.
 */
export function tngChatBuildRows(
  messages: readonly TngChatMessage[],
  gapMinutes: number,
  labels: TngChatDayLabels,
  now: Date = new Date(),
  offset = 0,
): TngChatRow[] {
  const rows: TngChatRow[] = [];
  let prev: TngChatMessage | null = null;
  let prevDate: Date | null = null;
  let lastMsgRow: TngChatRow | null = null;
  messages.forEach((m, i) => {
    const d = tngChatToDate(m.time);
    const newDay = d !== null && (prevDate === null || dayKey(d) !== dayKey(prevDate));
    if (newDay && d) rows.push({ key: `day-${dayKey(d)}-${offset + i}`, kind: 'day', label: tngChatDayLabel(d, now, labels) });
    const continues =
      !newDay &&
      prev !== null &&
      prev.role === m.role &&
      (prev.name ?? '') === (m.name ?? '') &&
      m.role !== 'system' &&
      (d === null || prevDate === null || (d.getTime() - prevDate.getTime() <= gapMinutes * 60000 && d.getTime() >= prevDate.getTime()));
    if (continues && lastMsgRow) lastMsgRow.last = false;
    const row: TngChatRow = { key: `m-${m.id}`, kind: 'message', message: m, first: !continues, last: true, index: offset + i };
    rows.push(row);
    lastMsgRow = row;
    prev = m;
    if (d) prevDate = d;
  });
  return rows;
}

/** Up to two initials of a name, for avatars without an image. */
export function tngChatInitials(name: string | undefined, fallback: string): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return fallback;
  return (parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Returns the address when it is an `http` or `https` link, otherwise null. */
export function tngChatSafeLink(url: string | undefined): string | null {
  if (!url) return null;
  const safe = tngSafeUrl(url, 'link');
  return safe && /^https?:\/\//i.test(safe) ? safe : null;
}

/** Host name of an address without `www.`, or an empty string. */
export function tngChatHost(url: string | undefined): string {
  const safe = tngChatSafeLink(url);
  if (!safe) return '';
  try {
    return new URL(safe).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

/** Number a citation is shown with: its `index`, else its position + 1. */
export function tngChatCitationNumber(c: TngCitation, position: number): number {
  return c.index ?? position + 1;
}

/** Whether a file passes an `accept` list such as `image/*,.pdf,application/json`. An empty list accepts everything. */
export function tngChatAccepts(file: { name: string; type: string }, accept: string): boolean {
  const tokens = accept
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (!tokens.length) return true;
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();
  return tokens.some((t) => {
    if (t.startsWith('.')) return name.endsWith(t);
    if (t.endsWith('/*')) return type.startsWith(t.slice(0, -1));
    return type === t;
  });
}

/**
 * Splits `files` into the ones that fit and the refused ones, in order, checking type, size and the number of files
 * (`existing` already waiting plus the accepted ones may not exceed `maxFiles`; 0 means no limit).
 */
export function tngChatFilterFiles(
  files: readonly File[],
  existing: number,
  opts: { accept: string; maxFileSize: number; maxFiles: number },
): { accepted: File[]; issues: TngChatAttachmentIssue[] } {
  const accepted: File[] = [];
  const issues: TngChatAttachmentIssue[] = [];
  for (const file of files) {
    if (!tngChatAccepts(file, opts.accept)) issues.push({ file, reason: 'type' });
    else if (opts.maxFileSize > 0 && file.size > opts.maxFileSize) issues.push({ file, reason: 'size' });
    else if (opts.maxFiles > 0 && existing + accepted.length >= opts.maxFiles) issues.push({ file, reason: 'count' });
    else accepted.push(file);
  }
  return { accepted, issues };
}

/** Human readable file size: `812 B`, `1.4 KB`, `3.2 MB`. */
export function tngChatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace(/\.0$/, '')} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(/\.0$/, '')} MB`;
}

/** Shortens text for a screen-reader announcement, cutting at a word boundary and adding an ellipsis. */
export function tngChatTruncate(text: string, max: number): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  const sp = cut.lastIndexOf(' ');
  return `${(sp > max * 0.6 ? cut.slice(0, sp) : cut).trimEnd()}…`;
}

/** Whether a value is an async iterable (a stream of text chunks). */
export function tngChatIsAsyncIterable(v: unknown): v is AsyncIterable<string> {
  return v !== null && typeof v === 'object' && typeof (v as any)[Symbol.asyncIterator] === 'function';
}

/** Matches inline citation markers such as `[1]` or `[12]`. */
export const TNG_CHAT_MARKER = /\[(\d{1,3})\]/g;
