/** The docs live on tesserang.dev; tesserang.com is only the landing page (its home route). */
export const DOCS_ORIGIN = 'https://tesserang.dev';

const isHost = (hostname: string, domain: string): boolean => hostname === domain || hostname.endsWith('.' + domain);

/** True on tesserang.com (and www). Preview hosts such as *.pages.dev are neither. */
export function isLandingHost(hostname: string): boolean {
  return isHost(hostname, 'tesserang.com');
}

/** True on tesserang.dev. */
export function isDocsHost(hostname: string): boolean {
  return isHost(hostname, 'tesserang.dev');
}

/** Where a page opened on tesserang.com must go: every path except the home page belongs to tesserang.dev. `null` means stay. */
export function docsRedirect(hostname: string, path: string, search = '', hash = ''): string | null {
  if (!isLandingHost(hostname)) return null;
  if (path === '/' || path === '') return null;
  return DOCS_ORIGIN + path + search + hash;
}
