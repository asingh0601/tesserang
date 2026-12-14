/** One picture or clip in a lightbox. */
export interface TngLightboxItem {
  /** Address of the full-size image (or of the video file). */
  src: string;
  /** Smaller picture for the thumbnail strip; defaults to `src` (or `poster` for a video). */
  thumb?: string;
  /** Text shown under the picture and spoken when the picture changes. */
  caption?: string;
  /** Alternative text of the picture; defaults to the caption. */
  alt?: string;
  /**
   * Force the kind; by default a file ending in mp4, webm, ogv, m4v or mov is a video and everything else an image.
   * `embed` shows a hosted video (YouTube, Vimeo) in an iframe: `src` (or `embedUrl`) is the page or embed address of the video; only hosts in the lightbox's `allowedEmbedHosts` are loaded.
   */
  type?: 'image' | 'video' | 'embed';
  /** For `type: 'embed'`: the address to embed when it differs from `src`, for example a `https://www.youtube.com/embed/ID` URL. */
  embedUrl?: string;
  /** Poster picture of a video, also used as its thumbnail. */
  poster?: string;
  /** Address of the original file for the "open original" and download actions; defaults to `src`. */
  original?: string;
  /** File name suggested by the download action. */
  downloadName?: string;
}

/** The texts of the lightbox; every one can be replaced to translate it. `{n}` and `{total}` stand for the position. */
export interface TngLightboxLabels {
  /** Accessible name of the dialog. */
  dialog: string;
  /** Close button. */
  close: string;
  /** Previous button. */
  previous: string;
  /** Next button. */
  next: string;
  /** Zoom in button. */
  zoomIn: string;
  /** Zoom out button. */
  zoomOut: string;
  /** Reset zoom button. */
  resetZoom: string;
  /** Download button. */
  download: string;
  /** Open original link. */
  openOriginal: string;
  /** Spoken while a picture loads. */
  loading: string;
  /** Shown when a picture cannot be loaded. */
  error: string;
  /** Spoken and shown position, for example "Image 2 of 8". */
  counter: string;
  /** Accessible name of the thumbnail strip. */
  thumbnails: string;
  /** Accessible name of one thumbnail button. */
  thumbnail: string;
  /** Title of the iframe of an embedded video that has no caption. */
  embedTitle: string;
  /** Shown when an embedded video's address is not allowed. */
  embedBlocked: string;
}

/** The English texts used when the app does not translate the lightbox. */
export const tngLightboxDefaultLabels: TngLightboxLabels = {
  dialog: 'Image viewer',
  close: 'Close',
  previous: 'Previous image',
  next: 'Next image',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  resetZoom: 'Reset zoom',
  download: 'Download',
  openOriginal: 'Open original',
  loading: 'Loading image',
  error: 'This image could not be loaded.',
  counter: 'Image {n} of {total}',
  thumbnails: 'Thumbnails',
  thumbnail: 'Show image {n}',
  embedTitle: 'Embedded video',
  embedBlocked: 'This video cannot be shown here.',
};

/** A zoom and pan state: `x` and `y` are the pixel offsets of the picture from the middle of the stage. */
export interface TngLightboxView {
  /** Zoom factor, 1 is the fitted size. */
  scale: number;
  /** Horizontal offset in pixels. */
  x: number;
  /** Vertical offset in pixels. */
  y: number;
}

const VIDEO_EXT = /\.(mp4|m4v|webm|ogv|mov)$/i;

/** Whether an item is an image or a video, from its `type` or the file extension of its `src`. */
export function tngLightboxKind(item: Pick<TngLightboxItem, 'src' | 'type'> | null | undefined): 'image' | 'video' | 'embed' {
  if (!item) return 'image';
  if (item.type === 'video' || item.type === 'image' || item.type === 'embed') return item.type;
  const path = (item.src ?? '').split(/[?#]/)[0];
  return VIDEO_EXT.test(path) ? 'video' : 'image';
}

/** Puts an index inside the list: NaN and fractions are fixed, an empty list gives 0. */
export function tngLightboxClamp(index: number, length: number): number {
  if (!Number.isFinite(length) || length <= 0) return 0;
  const i = Number.isFinite(index) ? Math.floor(index) : 0;
  return Math.min(length - 1, Math.max(0, i));
}

/** The index `delta` places away, wrapping round when `loop` is set and stopping at the ends when not. */
export function tngLightboxStep(index: number, length: number, delta: number, loop: boolean): number {
  if (!Number.isFinite(length) || length <= 0) return 0;
  const from = tngLightboxClamp(index, length);
  const to = from + delta;
  if (loop) return ((to % length) + length) % length;
  return tngLightboxClamp(to, length);
}

/** Indexes of the pictures worth loading in advance: up to `count` on each side, nearest first, next before previous. */
export function tngLightboxPreloadIndexes(index: number, length: number, count: number, loop = false): number[] {
  if (!Number.isFinite(length) || length <= 1 || !(count > 0)) return [];
  const from = tngLightboxClamp(index, length);
  const out: number[] = [];
  for (let d = 1; d <= Math.floor(count); d++) {
    for (const sign of [1, -1]) {
      let i = from + sign * d;
      if (loop) i = ((i % length) + length) % length;
      if (i >= 0 && i < length && i !== from && !out.includes(i)) out.push(i);
    }
  }
  return out;
}

/** Keeps a zoom factor between the minimum and the maximum. */
export function tngLightboxClampScale(scale: number, min: number, max: number): number {
  if (!Number.isFinite(scale)) return min;
  return Math.min(max, Math.max(min, scale));
}

/** How far the zoomed picture may be moved from the middle on each axis (0 when it is smaller than the stage). */
export function tngLightboxPanLimit(scale: number, baseWidth: number, baseHeight: number, stageWidth: number, stageHeight: number): { x: number; y: number } {
  return {
    x: Math.max(0, (baseWidth * scale - stageWidth) / 2),
    y: Math.max(0, (baseHeight * scale - stageHeight) / 2),
  };
}

/** Moves a view back inside the limits. */
export function tngLightboxClampView(view: TngLightboxView, limit: { x: number; y: number }): TngLightboxView {
  const c = (v: number, l: number) => Math.min(l, Math.max(-l, Number.isFinite(v) ? v : 0));
  return { scale: view.scale, x: c(view.x, limit.x), y: c(view.y, limit.y) };
}

/** Zooms to `scale` keeping the point (`px`, `py`, measured from the middle of the stage) where it is under the pointer. */
export function tngLightboxZoomAt(view: TngLightboxView, scale: number, px: number, py: number): TngLightboxView {
  if (!(view.scale > 0)) return { scale, x: 0, y: 0 };
  const k = scale / view.scale;
  return { scale, x: px - (px - view.x) * k, y: py - (py - view.y) * k };
}

/** Reads a finished one-finger gesture: -1 for a swipe right (previous), 1 for a swipe left (next), 0 for anything else. */
export function tngLightboxSwipe(dx: number, dy: number, ms: number, threshold = 48, maxMs = 800): -1 | 0 | 1 {
  if (!(ms >= 0) || ms > maxMs) return 0;
  if (Math.abs(dx) < threshold || Math.abs(dx) < Math.abs(dy) * 1.5) return 0;
  return dx < 0 ? 1 : -1;
}

/** The distance between two points. */
export function tngLightboxDistance(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

/** Fills the `{n}` and `{total}` placeholders of a text. */
export function tngLightboxFormat(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));
}

/** Hosts an `embed` item may load by default: YouTube (also the privacy-friendly domain) and Vimeo's player. */
export const tngLightboxDefaultEmbedHosts: readonly string[] = ['youtube.com', 'www.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com', 'youtu.be', 'player.vimeo.com', 'vimeo.com'];

/**
 * Turns the address of an embedded video into the address to put in an iframe, or null when it must not be loaded.
 * Only `https` addresses on an allowed host (exact host, or a sub-domain of an entry) pass. With `privacy` on (default) YouTube links become
 * `https://www.youtube-nocookie.com/embed/ID` (no tracking cookies until played) and Vimeo links get `dnt=1`. Watch, short, live and `youtu.be` links are converted to embed form.
 * Allow the resulting host in your Content-Security-Policy `frame-src`.
 */
export function tngLightboxEmbedUrl(raw: string | null | undefined, allowedHosts: readonly string[] = tngLightboxDefaultEmbedHosts, privacy = true): string | null {
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.username || u.password) return null;
  const host = u.hostname.toLowerCase();
  const allowed = allowedHosts.some((h) => {
    const a = h.toLowerCase();
    return host === a || host.endsWith('.' + a);
  });
  if (!allowed) return null;
  const start = u.searchParams.get('t') ?? u.searchParams.get('start');
  const startSec = start && /^\d+$/.test(start) ? start : '';
  const id = (v: string | undefined | null): string | null => (v && /^[\w-]{6,20}$/.test(v) ? v : null);
  const yt = host === 'youtu.be' || host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com');
  if (yt) {
    const parts = u.pathname.split('/').filter(Boolean);
    let vid: string | null = null;
    if (host === 'youtu.be') vid = id(parts[0]);
    else if (parts[0] === 'watch') vid = id(u.searchParams.get('v'));
    else if (['embed', 'shorts', 'live', 'v'].includes(parts[0])) vid = id(parts[1]);
    if (!vid) return null;
    const base = privacy || host.endsWith('youtube-nocookie.com') ? 'https://www.youtube-nocookie.com' : 'https://www.youtube.com';
    return `${base}/embed/${vid}${startSec ? '?start=' + startSec : ''}`;
  }
  if (host === 'vimeo.com' || host.endsWith('.vimeo.com')) {
    const vid = u.pathname.split('/').filter(Boolean).find((p) => /^\d+$/.test(p));
    if (!vid) return null;
    return `https://player.vimeo.com/video/${vid}${privacy ? '?dnt=1' : ''}`;
  }
  return u.toString();
}
