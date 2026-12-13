/**
 * Returns the URL when it is relative or uses http, https, mailto or tel; otherwise null.
 * Control characters and spaces are ignored when reading the scheme, so `java\tscript:` is caught.
 */
export function tngSafeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const t = url.trim();
  if (!t) return null;
  // eslint-disable-next-line no-control-regex
  const m = /^([a-z][a-z0-9+.-]*):/i.exec(t.replace(/[\u0000-\u001f\u007f\s]/g, ''));
  if (!m) return t;
  return /^(https?|mailto|tel)$/i.test(m[1]) ? t : null;
}
