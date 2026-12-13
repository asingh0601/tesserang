import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngLightbox, TngLightboxTrigger } from './lightbox';
import {
  tngLightboxClamp,
  tngLightboxClampScale,
  tngLightboxClampView,
  tngLightboxFormat,
  tngLightboxKind,
  tngLightboxPanLimit,
  tngLightboxPreloadIndexes,
  tngLightboxStep,
  tngLightboxSwipe,
  tngLightboxZoomAt,
  TngLightboxItem,
} from './lightbox-logic';

const PX = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const photos = (n: number): TngLightboxItem[] => Array.from({ length: n }, (_, i) => ({ src: `${PX}#${i}`, caption: `Photo ${i + 1}` }));

describe('lightbox logic', () => {
  it('clamps indexes, including NaN, fractions and an empty list', () => {
    expect(tngLightboxClamp(5, 3)).toBe(2);
    expect(tngLightboxClamp(-4, 3)).toBe(0);
    expect(tngLightboxClamp(1.9, 3)).toBe(1);
    expect(tngLightboxClamp(NaN, 3)).toBe(0);
    expect(tngLightboxClamp(2, 0)).toBe(0);
  });

  it('steps with and without looping', () => {
    expect(tngLightboxStep(2, 3, 1, false)).toBe(2);
    expect(tngLightboxStep(2, 3, 1, true)).toBe(0);
    expect(tngLightboxStep(0, 3, -1, true)).toBe(2);
    expect(tngLightboxStep(0, 3, -1, false)).toBe(0);
    expect(tngLightboxStep(0, 0, 1, true)).toBe(0);
  });

  it('lists the neighbours to preload nearest first', () => {
    expect(tngLightboxPreloadIndexes(2, 6, 1)).toEqual([3, 1]);
    expect(tngLightboxPreloadIndexes(0, 6, 2)).toEqual([1, 2]);
    expect(tngLightboxPreloadIndexes(0, 4, 1, true)).toEqual([1, 3]);
    expect(tngLightboxPreloadIndexes(0, 1, 3)).toEqual([]);
    expect(tngLightboxPreloadIndexes(0, 5, 0)).toEqual([]);
    expect(tngLightboxPreloadIndexes(0, 2, 5, true)).toEqual([1]);
  });

  it('tells videos from images by type or extension', () => {
    expect(tngLightboxKind({ src: '/a/clip.MP4?x=1' })).toBe('video');
    expect(tngLightboxKind({ src: '/a/clip.mp4', type: 'image' })).toBe('image');
    expect(tngLightboxKind({ src: '/a/photo.jpg' })).toBe('image');
    expect(tngLightboxKind({ src: '/stream', type: 'video' })).toBe('video');
    expect(tngLightboxKind(null)).toBe('image');
  });

  it('keeps the point under the pointer fixed while zooming', () => {
    const v = tngLightboxZoomAt({ scale: 1, x: 0, y: 0 }, 2, 100, 50);
    expect(v).toEqual({ scale: 2, x: -100, y: -50 });
    // the point at stage position (100, 50) is still at (100, 50): x + s * q with q = (100 - 0) / 1
    expect(v.x + v.scale * 100).toBe(100);
  });

  it('limits panning to the zoomed overflow and never to a negative range', () => {
    expect(tngLightboxPanLimit(2, 400, 300, 600, 500)).toEqual({ x: 100, y: 50 });
    expect(tngLightboxPanLimit(1, 400, 300, 600, 500)).toEqual({ x: 0, y: 0 });
    expect(tngLightboxClampView({ scale: 2, x: 500, y: -500 }, { x: 100, y: 50 })).toEqual({ scale: 2, x: 100, y: -50 });
    expect(tngLightboxClampView({ scale: 2, x: NaN, y: 0 }, { x: 100, y: 50 }).x).toBe(0);
  });

  it('clamps scale and reads swipes', () => {
    expect(tngLightboxClampScale(9, 1, 4)).toBe(4);
    expect(tngLightboxClampScale(NaN, 1, 4)).toBe(1);
    expect(tngLightboxSwipe(-90, 5, 200)).toBe(1);
    expect(tngLightboxSwipe(90, 5, 200)).toBe(-1);
    expect(tngLightboxSwipe(20, 0, 100)).toBe(0);
    expect(tngLightboxSwipe(90, 80, 100)).toBe(0);
    expect(tngLightboxSwipe(90, 0, 5000)).toBe(0);
  });

  it('fills placeholders and leaves unknown ones', () => {
    expect(tngLightboxFormat('Image {n} of {total} {x}', { n: 2, total: 5 })).toBe('Image 2 of 5 {x}');
  });
});

@Component({
  imports: [TngLightbox, TngLightboxTrigger],
  template: `
    <button id="before" type="button">before</button>
    <tng-lightbox #lb [items]="items()" [(open)]="open" [(index)]="index" [loop]="loop()" [showDownload]="true" (itemError)="errors.push($event.index)" />
    @for (p of items(); track $index) {
      <img class="t" [src]="p.src" alt="" [tngLightboxTrigger]="lb" [tngLightboxIndex]="$index" />
    }
    <button id="native" type="button" [tngLightboxTrigger]="lb" [tngLightboxIndex]="1">native</button>
  `,
})
class Host {
  items = signal<TngLightboxItem[]>(photos(4));
  open = signal(false);
  index = signal(0);
  loop = signal(false);
  errors: number[] = [];
}

describe('TngLightbox', () => {
  async function render(n = 4) {
    const f = TestBed.configureTestingModule({ imports: [Host] }).createComponent(Host);
    f.componentInstance.items.set(photos(n));
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const settle = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  const dlg = (f: any) => f.nativeElement.querySelector('[role="dialog"]') as HTMLElement | null;
  const key = (f: any, k: string, init: KeyboardEventInit = {}) => {
    dlg(f)!.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }));
    return settle(f);
  };
  const live = (f: any) => (f.nativeElement.querySelector('.tng-lightbox__sr[aria-live]') as HTMLElement).textContent!;

  afterEach(() => {
    document.body.style.overflow = '';
  });

  it('renders nothing until it is opened', async () => {
    const f = await render();
    expect(dlg(f)).toBeNull();
  });

  it('opens from a trigger at its index, with dialog semantics and a counter announcement', async () => {
    const f = await render();
    (f.nativeElement.querySelectorAll('img.t')[2] as HTMLElement).click();
    await settle(f);
    expect(f.componentInstance.open()).toBe(true);
    expect(f.componentInstance.index()).toBe(2);
    const d = dlg(f)!;
    expect(d.getAttribute('aria-modal')).toBe('true');
    expect(d.getAttribute('aria-label')).toBe('Image viewer');
    expect(live(f)).toBe('Image 3 of 4: Photo 3');
  });

  it('gives non-button triggers role, tab stop and keyboard activation, and leaves buttons alone', async () => {
    const f = await render();
    const img = f.nativeElement.querySelector('img.t') as HTMLElement;
    expect(img.getAttribute('role')).toBe('button');
    expect(img.getAttribute('tabindex')).toBe('0');
    expect(img.getAttribute('aria-haspopup')).toBe('dialog');
    const btn = f.nativeElement.querySelector('#native') as HTMLElement;
    expect(btn.getAttribute('role')).toBeNull();
    img.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await settle(f);
    expect(f.componentInstance.open()).toBe(true);
  });

  it('steps with the arrow keys, Home and End and stops at the ends without loop', async () => {
    const f = await render();
    f.componentInstance.open.set(true);
    await settle(f);
    await key(f, 'ArrowRight');
    expect(f.componentInstance.index()).toBe(1);
    await key(f, 'End');
    expect(f.componentInstance.index()).toBe(3);
    await key(f, 'ArrowRight');
    expect(f.componentInstance.index()).toBe(3);
    await key(f, 'Home');
    expect(f.componentInstance.index()).toBe(0);
    await key(f, 'ArrowLeft');
    expect(f.componentInstance.index()).toBe(0);
    expect(live(f)).toBe('Image 1 of 4: Photo 1');
  });

  it('wraps round with loop', async () => {
    const f = await render();
    f.componentInstance.loop.set(true);
    f.componentInstance.open.set(true);
    await settle(f);
    await key(f, 'ArrowLeft');
    expect(f.componentInstance.index()).toBe(3);
    await key(f, 'ArrowRight');
    expect(f.componentInstance.index()).toBe(0);
  });

  it('closes with Escape and the close button, and returns focus to the trigger', async () => {
    const f = await render();
    document.body.appendChild(f.nativeElement);
    const trigger = f.nativeElement.querySelector('#native') as HTMLElement;
    trigger.focus();
    trigger.click();
    await settle(f);
    expect(f.componentInstance.open()).toBe(true);
    await key(f, 'Escape');
    expect(f.componentInstance.open()).toBe(false);
    expect(dlg(f)).toBeNull();
    expect(document.activeElement).toBe(trigger);
    trigger.click();
    await settle(f);
    (f.nativeElement.querySelector('.tng-lightbox__close') as HTMLElement).click();
    await settle(f);
    expect(dlg(f)).toBeNull();
    f.nativeElement.remove();
  });

  it('locks page scroll while open and releases it on close', async () => {
    const f = await render();
    f.componentInstance.open.set(true);
    await settle(f);
    expect(document.body.style.overflow).toBe('hidden');
    f.componentInstance.open.set(false);
    await settle(f);
    expect(document.body.style.overflow).toBe('');
  });

  it('releases the scroll lock when destroyed while open', async () => {
    const f = await render();
    f.componentInstance.open.set(true);
    await settle(f);
    f.destroy();
    expect(document.body.style.overflow).toBe('');
  });

  it('does nothing with an empty list, even when opened', async () => {
    const f = await render(0);
    f.componentInstance.open.set(true);
    await settle(f);
    expect(dlg(f)).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });

  it('moves an out-of-range index to the nearest valid one', async () => {
    const f = await render(3);
    f.componentInstance.index.set(99);
    f.componentInstance.open.set(true);
    await settle(f);
    expect(f.componentInstance.index()).toBe(2);
    expect(live(f)).toBe('Image 3 of 3: Photo 3');
    f.componentInstance.index.set(-5);
    await settle(f);
    expect(f.componentInstance.index()).toBe(0);
  });

  it('shows the thumbnail strip with one tab stop and marks the current one', async () => {
    const f = await render();
    f.componentInstance.open.set(true);
    await settle(f);
    const thumbs = Array.from(f.nativeElement.querySelectorAll('.tng-lightbox__thumb')) as HTMLElement[];
    expect(thumbs.length).toBe(4);
    expect(thumbs.filter((t) => t.tabIndex === 0).length).toBe(1);
    thumbs[2].click();
    await settle(f);
    expect(f.componentInstance.index()).toBe(2);
    expect(thumbs[2].getAttribute('aria-current')).toBe('true');
  });

  it('copes with a very long list', async () => {
    const f = await render(2000);
    f.componentInstance.index.set(1500);
    f.componentInstance.open.set(true);
    await settle(f);
    expect(live(f)).toBe('Image 1501 of 2000: Photo 1501');
    expect(f.nativeElement.querySelectorAll('.tng-lightbox__thumb').length).toBe(2000);
 }, 20_000);

  it('shows an error state with a role=alert for a broken picture and emits itemError', async () => {
    const f = await render();
    f.componentInstance.items.set([{ src: 'about:blank#broken' }, ...photos(2)]);
    f.componentInstance.open.set(true);
    await settle(f);
    (f.nativeElement.querySelector('.tng-lightbox__img') as HTMLImageElement).dispatchEvent(new Event('error'));
    await settle(f);
    expect(f.nativeElement.querySelector('.tng-lightbox__error[role="alert"]')).not.toBeNull();
    expect(f.componentInstance.errors).toEqual([0]);
  });

  it('shows the loading state until the picture loads, then the zoom controls', async () => {
    const f = await render();
    f.componentInstance.open.set(true);
    await settle(f);
    expect(f.nativeElement.querySelector('.tng-lightbox__spinner')).not.toBeNull();
    expect(f.nativeElement.querySelector('.tng-lightbox__zoom')).toBeNull();
    (f.nativeElement.querySelector('.tng-lightbox__img') as HTMLImageElement).dispatchEvent(new Event('load'));
    await settle(f);
    expect(f.nativeElement.querySelector('.tng-lightbox__spinner')).toBeNull();
    expect(f.nativeElement.querySelector('.tng-lightbox__zoom')).not.toBeNull();
  });

  it('renders the download link when asked', async () => {
    const f = await render();
    f.componentInstance.open.set(true);
    await settle(f);
    expect(f.nativeElement.querySelector('a[download]')).not.toBeNull();
  });

  it('survives the list shrinking while open', async () => {
    const f = await render(4);
    f.componentInstance.index.set(3);
    f.componentInstance.open.set(true);
    await settle(f);
    f.componentInstance.items.set(photos(2));
    await settle(f);
    expect(f.componentInstance.index()).toBe(1);
    f.componentInstance.items.set([]);
    await settle(f);
    expect(dlg(f)).toBeNull();
  });
});
