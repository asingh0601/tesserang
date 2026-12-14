import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { TngLightbox } from './lightbox';
import { TngLightboxItem, tngLightboxEmbedUrl, tngLightboxKind } from './lightbox-logic';

describe('tngLightboxEmbedUrl', () => {
  it('turns YouTube watch, short and youtu.be links into the nocookie embed', () => {
    expect(tngLightboxEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(tngLightboxEmbedUrl('https://youtu.be/dQw4w9WgXcQ?t=42')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=42');
    expect(tngLightboxEmbedUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(tngLightboxEmbedUrl('https://www.youtube.com/embed/dQw4w9WgXcQ')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  });

  it('privacy off keeps the youtube.com host; a nocookie link stays nocookie', () => {
    expect(tngLightboxEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ', undefined, false)).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ');
    expect(tngLightboxEmbedUrl('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ', undefined, false)).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  });

  it('Vimeo gets the player address and dnt in privacy mode', () => {
    expect(tngLightboxEmbedUrl('https://vimeo.com/123456789')).toBe('https://player.vimeo.com/video/123456789?dnt=1');
    expect(tngLightboxEmbedUrl('https://vimeo.com/123456789', undefined, false)).toBe('https://player.vimeo.com/video/123456789');
  });

  it('rejects http, other hosts, look-alike hosts, scripts, credentials and bad ids', () => {
    expect(tngLightboxEmbedUrl('http://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(tngLightboxEmbedUrl('https://evil.example/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(tngLightboxEmbedUrl('https://notyoutube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(tngLightboxEmbedUrl('https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(tngLightboxEmbedUrl('javascript:alert(1)')).toBeNull();
    expect(tngLightboxEmbedUrl('https://user:pw@www.youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(tngLightboxEmbedUrl('https://www.youtube.com/watch?v="><script>')).toBeNull();
    expect(tngLightboxEmbedUrl('')).toBeNull();
    expect(tngLightboxEmbedUrl(null)).toBeNull();
    expect(tngLightboxEmbedUrl('not a url')).toBeNull();
  });

  it('a custom allow list admits another host as it is, and drops the defaults', () => {
    expect(tngLightboxEmbedUrl('https://video.example.org/p/1', ['example.org'])).toBe('https://video.example.org/p/1');
    expect(tngLightboxEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ', ['example.org'])).toBeNull();
  });

  it('the kind of an embed item is embed', () => {
    expect(tngLightboxKind({ src: 'https://youtu.be/x', type: 'embed' })).toBe('embed');
  });
});

@Component({
  imports: [TngLightbox],
  template: `<tng-lightbox [items]="items()" [open]="true" [embedPrivacy]="privacy()" [allowedEmbedHosts]="hosts()" />`,
})
class Host {
  items = signal<TngLightboxItem[]>([{ src: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', type: 'embed', caption: 'Tour' }]);
  privacy = signal(true);
  hosts = signal<readonly string[]>(['youtube.com', 'youtube-nocookie.com', 'youtu.be']);
}

describe('TngLightbox embed item', () => {
  afterEach(() => {
    document.body.removeAttribute('style');
  });

  async function render() {
    const f = TestBed.configureTestingModule({ imports: [Host] }).createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }
  const frame = () => document.body.querySelector('iframe.tng-lightbox__embed') as HTMLIFrameElement | null;

  it('draws a sandboxed iframe on the nocookie host with the caption as title, no autoplay', async () => {
    await render();
    const el = frame()!;
    expect(el.getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(el.title).toBe('Tour');
    expect(el.getAttribute('sandbox')).toContain('allow-scripts');
    expect(el.getAttribute('allow')).not.toContain('autoplay');
    expect(el.getAttribute('referrerpolicy')).toBe('strict-origin-when-cross-origin');
  });

  it('privacy off uses youtube.com', async () => {
    const f = await render();
    f.componentInstance.privacy.set(false);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(frame()!.getAttribute('src')).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ');
  });

  it('a host that is not allowed shows the blocked message and no iframe', async () => {
    const f = await render();
    f.componentInstance.items.set([{ src: 'https://evil.example/v', type: 'embed' }]);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(frame()).toBeNull();
    expect(document.body.querySelector('.tng-lightbox__error')?.textContent).toContain('cannot be shown');
  });

  it('an embedUrl overrides src', async () => {
    const f = await render();
    f.componentInstance.items.set([{ src: 'https://example.com/page', embedUrl: 'https://youtu.be/dQw4w9WgXcQ', type: 'embed' }]);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(frame()!.getAttribute('src')).toContain('dQw4w9WgXcQ');
  });
});
