import { AI_PAGES } from './ai-pages.generated';
import { AI_SITE, aiSlug } from './ai-links';

describe('aiSlug', () => {
  it('maps a docs url to its slug, ignoring query, fragment and slashes', () => {
    expect(aiSlug('/button')).toBe('button');
    expect(aiSlug('/button/')).toBe('button');
    expect(aiSlug('/button?x=1#top')).toBe('button');
    expect(aiSlug('//chat')).toBe('chat');
  });

  it('returns null for the home page, unknown pages and prototype keys', () => {
    expect(aiSlug('/')).toBeNull();
    expect(aiSlug('')).toBeNull();
    expect(aiSlug('/zzz-nonexistent')).toBeNull();
    expect(aiSlug('/constructor')).toBeNull();
    expect(aiSlug('/__proto__')).toBeNull();
    expect(aiSlug('/toString')).toBeNull();
  });

  it('knows the recently added pages so their AI bar shows', () => {
    for (const s of ['chat', 'import-wizard', 'instant-checkout', 'bottom-sheet', 'playground', 'ai']) {
      expect(aiSlug('/' + s), s).toBe(s);
      expect(AI_PAGES[s]).toBeTruthy();
    }
  });

  it('uses the public origin for links handed to assistants', () => {
    expect(AI_SITE).toBe('https://tesserang.dev');
  });
});
