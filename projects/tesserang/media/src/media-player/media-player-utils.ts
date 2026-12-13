/** A timed text cue, from a WebVTT/SRT file or given inline. Times are in seconds. */
export interface TngCue {
  /** Start time in seconds. */
  start: number;
  /** End time in seconds. */
  end: number;
  /** Plain cue text; lines are separated by a newline. */
  text: string;
  /** The cue identifier, when the file has one. */
  id?: string;
}

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&nbsp;': ' ', '&lrm;': '‎', '&rlm;': '‏', '&quot;': '"', '&#39;': "'" };

/** Parses one WebVTT or SRT timestamp (`hh:mm:ss.mmm`, `mm:ss.mmm`, comma allowed) to seconds, or NaN. */
export function tngParseTimestamp(raw: string): number {
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:[.,](\d{1,3}))?$/.exec(raw.trim());
  if (!m) return NaN;
  const h = m[1] ? Number(m[1]) : 0;
  const ms = m[4] ? Number(m[4].padEnd(3, '0')) : 0;
  return h * 3600 + Number(m[2]) * 60 + Number(m[3]) + ms / 1000;
}

/** Removes cue markup tags such as `<i>` or `<v Name>` and decodes the common entities; never returns markup. */
export function tngCueText(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:amp|lt|gt|nbsp|lrm|rlm|quot|#39);/g, (e) => ENTITIES[e] ?? e);
}

/**
 * A small WebVTT parser (SRT timestamps with a comma are accepted too). Skips the header, NOTE, STYLE and REGION blocks,
 * ignores cue settings, strips markup and returns the cues sorted by start time. Malformed blocks are skipped, never thrown.
 */
export function tngParseVtt(text: string): TngCue[] {
  const source = (text ?? '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const blocks = source.split(/\n{2,}/);
  const cues: TngCue[] = [];
  for (const block of blocks) {
    const lines = block.split('\n').filter((l, i, all) => !(i === all.length - 1 && l.trim() === ''));
    if (!lines.length) continue;
    const first = lines[0].trim();
    if (/^WEBVTT(\s|$)/.test(first)) {
      if (!lines.some((l) => l.includes('-->'))) continue;
      lines.shift();
    }
    if (/^(NOTE|STYLE|REGION)(\s|$)/.test(first)) continue;
    const at = lines.findIndex((l) => l.includes('-->'));
    if (at < 0 || at > 1) continue;
    const [a, rest] = lines[at].split('-->');
    const start = tngParseTimestamp(a);
    const end = tngParseTimestamp((rest ?? '').trim().split(/\s+/)[0] ?? '');
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue;
    const body = tngCueText(lines.slice(at + 1).join('\n')).trim();
    if (!body) continue;
    const cue: TngCue = { start, end, text: body };
    if (at === 1 && lines[0].trim() && !/^\d+$/.test(lines[0].trim())) cue.id = lines[0].trim();
    cues.push(cue);
  }
  return cues.sort((x, y) => x.start - y.start);
}

/** The cues showing at `time` (start inclusive, end exclusive), in start order. */
export function tngActiveCues(cues: readonly TngCue[], time: number): TngCue[] {
  return cues.filter((c) => time >= c.start && time < c.end);
}

/** `1:05`, or `1:02:03` when an hour or more (or when `forceHours` is set). Invalid or negative input gives `0:00`. */
export function tngFormatMediaTime(seconds: number, forceHours = false): string {
  const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, '0');
  if (h > 0 || forceHours) return `${h}:${String(m).padStart(2, '0')}:${ss}`;
  return `${m}:${ss}`;
}

/** Keeps a time inside `0..duration`; an unknown (NaN or infinite) duration only clamps at 0. */
export function tngClampTime(time: number, duration: number): number {
  if (!Number.isFinite(time)) return 0;
  const t = Math.max(0, time);
  return Number.isFinite(duration) && duration > 0 ? Math.min(t, duration) : t;
}

/** The time after seeking `delta` seconds from `current`, kept inside the media. */
export function tngSeekBy(current: number, delta: number, duration: number): number {
  return tngClampTime(current + delta, duration);
}

/** Number keys: 0 jumps to the start, 5 to the middle, 9 to 90 per cent. */
export function tngSeekDigit(digit: number, duration: number): number {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  return tngClampTime((Math.min(9, Math.max(0, Math.floor(digit))) / 10) * duration, duration);
}

/** Pointer position on the seek bar to a time. */
export function tngTimeFromPointer(clientX: number, left: number, width: number, duration: number, rtl = false): number {
  if (!(width > 0) || !Number.isFinite(duration) || duration <= 0) return 0;
  let f = (clientX - left) / width;
  if (rtl) f = 1 - f;
  return tngClampTime(Math.min(1, Math.max(0, f)) * duration, duration);
}

/**
 * Seek-bar keys: arrows seek `step` seconds (`bigStep` with Shift), PageUp/PageDown 60 s, Home and End jump to the ends, digits to tenths.
 * Returns the new time, or null when the key is not a seek key.
 */
export function tngSeekForKey(key: string, shift: boolean, current: number, duration: number, step = 5, bigStep = 30): number | null {
  switch (key) {
    case 'ArrowRight':
    case 'ArrowUp':
      return tngSeekBy(current, shift ? bigStep : step, duration);
    case 'ArrowLeft':
    case 'ArrowDown':
      return tngSeekBy(current, -(shift ? bigStep : step), duration);
    case 'PageUp':
      return tngSeekBy(current, 60, duration);
    case 'PageDown':
      return tngSeekBy(current, -60, duration);
    case 'Home':
      return 0;
    case 'End':
      return Number.isFinite(duration) && duration > 0 ? duration : current;
    default:
      return /^[0-9]$/.test(key) ? tngSeekDigit(Number(key), duration) : null;
  }
}

/** Where the playlist goes from `index` in `direction`; -1 when there is nothing there (and `wrap` is off). */
export function tngPlaylistStep(index: number, length: number, direction: 1 | -1, wrap: boolean): number {
  if (length <= 0) return -1;
  const next = index + direction;
  if (next >= 0 && next < length) return next;
  if (!wrap || length === 1) return -1;
  return direction === 1 ? 0 : length - 1;
}

/** The Previous button: restarts the item when it has played past `threshold` seconds, otherwise goes back one item. */
export function tngPreviousAction(currentTime: number, index: number, length: number, wrap: boolean, threshold = 3): { restart: boolean; index: number } {
  if (currentTime > threshold) return { restart: true, index };
  const prev = tngPlaylistStep(index, length, -1, wrap);
  return prev < 0 ? { restart: true, index } : { restart: false, index: prev };
}

/** Reduces decoded samples to `bars` normalised peaks (0 to 1, by the largest absolute sample in each bucket). */
export function tngDownsamplePeaks(samples: ArrayLike<number>, bars = 200): number[] {
  const n = samples.length;
  const count = Math.max(1, Math.floor(bars));
  if (n === 0) return new Array<number>(count).fill(0);
  const out = new Array<number>(count).fill(0);
  let max = 0;
  for (let b = 0; b < count; b++) {
    const from = Math.floor((b * n) / count);
    const to = Math.max(from + 1, Math.floor(((b + 1) * n) / count));
    let peak = 0;
    for (let i = from; i < to && i < n; i++) {
      const v = Math.abs(samples[i]);
      if (v > peak) peak = v;
    }
    out[b] = peak;
    if (peak > max) max = peak;
  }
  return max > 0 ? out.map((v) => v / max) : out;
}

/** Index of the chapter playing at `time` (the last one that started), or -1. Chapters must be sorted by time. */
export function tngChapterAt(chapters: readonly { time: number }[], time: number): number {
  let found = -1;
  for (let i = 0; i < chapters.length; i++) {
    if (chapters[i].time <= time) found = i;
    else break;
  }
  return found;
}

const VIDEO_EXT = /\.(mp4|m4v|webm|ogv|mov|mkv|avi|mpd|m3u8)(?:[?#].*)?$/i;
const AUDIO_EXT = /\.(mp3|wav|wave|oga|ogg|m4a|aac|flac|opus|weba|mid)(?:[?#].*)?$/i;

/**
 * Decides between an audio and a video element. An explicit `audio` or `video` wins; otherwise the MIME type of the first source,
 * a `data:` URL prefix or the file extension decides; an unknown address (such as a blob URL) is treated as video.
 */
export function tngMediaKind(type: 'auto' | 'audio' | 'video' | undefined, src: string | undefined, sources?: readonly { src: string; type?: string }[]): 'audio' | 'video' {
  if (type === 'audio' || type === 'video') return type;
  const list = [...(src ? [{ src }] : []), ...(sources ?? [])] as { src: string; type?: string }[];
  for (const s of list) {
    const mime = (s.type ?? /^data:([^;,]+)/i.exec(s.src)?.[1] ?? '').toLowerCase();
    if (mime.startsWith('audio/')) return 'audio';
    if (mime.startsWith('video/')) return 'video';
    if (AUDIO_EXT.test(s.src)) return 'audio';
    if (VIDEO_EXT.test(s.src)) return 'video';
  }
  return 'video';
}
