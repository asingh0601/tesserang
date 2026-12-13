import { docsRedirect, isDocsHost, isLandingHost } from './site-host';

describe('site host split', () => {
  it('keeps the home page on tesserang.com', () => {
    expect(docsRedirect('tesserang.com', '/')).toBeNull();
    expect(docsRedirect('www.tesserang.com', '/')).toBeNull();
  });

  it('sends every other path on tesserang.com to tesserang.dev, keeping query and hash', () => {
    expect(docsRedirect('tesserang.com', '/components/select', '?x=1', '#api')).toBe('https://tesserang.dev/components/select?x=1#api');
    expect(docsRedirect('www.tesserang.com', '/theming')).toBe('https://tesserang.dev/theming');
  });

  it('never redirects on the docs host, localhost or preview hosts', () => {
    expect(docsRedirect('tesserang.dev', '/components')).toBeNull();
    expect(docsRedirect('localhost', '/components')).toBeNull();
    expect(docsRedirect('tesserang.pages.dev', '/components')).toBeNull();
  });

  it('does not treat look-alike hosts as ours', () => {
    expect(isLandingHost('nottesserang.com')).toBe(false);
    expect(isDocsHost('tesserang.dev.evil.com')).toBe(false);
    expect(docsRedirect('evil-tesserang.com', '/x')).toBeNull();
  });
});
