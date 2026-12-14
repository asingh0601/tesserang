import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { TngRichTextEditor, TngRteImageHandler } from './rich-text-editor';
import { tngImageAlign, tngMoveImage, tngRangeImage, tngRemoveImage, tngSetImageAlign, tngSetImageAlt, tngSetImageWidth } from './rte-image';

function root(html: string): HTMLElement {
  const el = document.createElement('div');
  el.innerHTML = html;
  document.body.appendChild(el);
  return el;
}

describe('rte-image helpers', () => {
  afterEach(() => document.body.querySelectorAll('div').forEach((d) => d.remove()));

  it('sets width with clamping and drops the height', () => {
    const r = root('<p><img src="https://x/a.png" width="100" height="50"></p>');
    const img = r.querySelector('img')!;
    expect(tngSetImageWidth(img, 300, 200)).toBe(true);
    expect(img.getAttribute('width')).toBe('200');
    expect(img.hasAttribute('height')).toBe(false);
    tngSetImageWidth(img, 2);
    expect(img.getAttribute('width')).toBe('24');
    expect(tngSetImageWidth(img, 24)).toBe(false);
  });

  it('aligns the block with an inline style and clears it for left', () => {
    const r = root('<p><img src="https://x/a.png"></p>');
    const img = r.querySelector('img')!;
    expect(tngImageAlign(img, r)).toBe('left');
    expect(tngSetImageAlign(img, r, 'center')).toBe(true);
    expect(r.querySelector('p')!.getAttribute('style')).toContain('text-align: center');
    expect(tngImageAlign(img, r)).toBe('center');
    expect(tngSetImageAlign(img, r, 'left')).toBe(true);
    expect(r.querySelector('p')!.hasAttribute('style')).toBe(false);
  });

  it('sets alt text', () => {
    const r = root('<p><img src="https://x/a.png" alt=""></p>');
    const img = r.querySelector('img')!;
    expect(tngSetImageAlt(img, 'A cat')).toBe(true);
    expect(tngSetImageAlt(img, 'A cat')).toBe(false);
    expect(img.alt).toBe('A cat');
  });

  it('moves an image-only paragraph past its neighbour and refuses at the ends', () => {
    const r = root('<p>one</p><p><img src="https://x/a.png"></p><p>three</p>');
    const img = r.querySelector('img')!;
    expect(tngMoveImage(img, r, -1)).toBe(true);
    expect(r.children[0].querySelector('img')).not.toBeNull();
    expect(tngMoveImage(img, r, -1)).toBe(false);
    expect(tngMoveImage(img, r, 1)).toBe(true);
    expect(r.children[1].querySelector('img')).not.toBeNull();
  });

  it('moves an image inside text into its own paragraph above or below', () => {
    const r = root('<p>before <img src="https://x/a.png"> after</p><p>next</p>');
    const img = r.querySelector('img')!;
    expect(tngMoveImage(img, r, 1)).toBe(true);
    expect(r.children.length).toBe(3);
    expect(r.children[0].textContent).toBe('before  after');
    expect(r.children[1].querySelector('img')).not.toBeNull();
    expect(r.children[1].textContent).toBe('');
  });

  it('removes the image and its empty paragraph', () => {
    const r = root('<p>keep</p><p><img src="https://x/a.png"></p>');
    tngRemoveImage(r.querySelector('img')!, r);
    expect(r.innerHTML).toBe('<p>keep</p>');
    const only = root('<p><img src="https://x/a.png"></p>');
    tngRemoveImage(only.querySelector('img')!, only);
    expect(only.innerHTML).toBe('<p><br></p>');
  });

  it('finds an image that is exactly the range', () => {
    const r = root('<p>a<img src="https://x/a.png">b</p>');
    const p = r.querySelector('p')!;
    const range = document.createRange();
    range.setStart(p, 1);
    range.setEnd(p, 2);
    expect(tngRangeImage(range, r)).toBe(r.querySelector('img'));
    range.setEnd(p, 3);
    expect(tngRangeImage(range, r)).toBeNull();
  });
});

@Component({
  imports: [TngRichTextEditor, FormsModule],
  template: `<tng-rich-text-editor id="e" [(ngModel)]="model" [imageTools]="tools()" [maxImageWidth]="max()" [readonly]="ro()" [imageHandler]="handler()" (imageSelect)="selected.push($event)" />`,
})
class Host {
  model = '<p>intro</p><p><img src="https://x/a.png" alt="cat" width="200"></p><p>outro</p>';
  tools = signal(true);
  max = signal(0);
  ro = signal(false);
  handler = signal<TngRteImageHandler | null>(null);
  selected: (HTMLImageElement | null)[] = [];
}

async function render(): Promise<ComponentFixture<Host>> {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  await f.whenStable();
  return f;
}

async function tick(f: ComponentFixture<Host>): Promise<void> {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
}

const q = (f: ComponentFixture<Host>, sel: string): HTMLElement | null => (f.nativeElement as HTMLElement).querySelector(sel);

/** jsdom has no layout: give the image, surface and body fixed boxes so the frame can be placed. */
function boxes(f: ComponentFixture<Host>): HTMLImageElement {
  const surf = q(f, '.tng-rte__surface') as HTMLElement;
  const img = surf.querySelector('img') as HTMLImageElement;
  const rect = (x: number, y: number, w: number, h: number): DOMRect => ({ x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h, toJSON: () => ({}) }) as DOMRect;
  (surf.parentElement as HTMLElement).getBoundingClientRect = () => rect(0, 0, 600, 400);
  surf.getBoundingClientRect = () => rect(0, 0, 600, 400);
  img.getBoundingClientRect = () => rect(20, 40, Number(img.getAttribute('width')) || 200, 100);
  return img;
}

describe('tng-rich-text-editor image frame', () => {
  it('shows the frame, handle and tools when an image is clicked and emits imageSelect', async () => {
    const f = await render();
    const img = boxes(f);
    img.click();
    await tick(f);
    expect(q(f, '.tng-rte__imgframe')).not.toBeNull();
    expect(q(f, '.tng-rte__imghandle')?.getAttribute('role')).toBe('slider');
    expect(q(f, '.tng-rte__imgbar')?.getAttribute('role')).toBe('toolbar');
    expect(f.componentInstance.selected.at(-1)).toBe(img);
    // Clicking text clears it.
    (q(f, '.tng-rte__surface p') as HTMLElement).click();
    await tick(f);
    expect(q(f, '.tng-rte__imgframe')).toBeNull();
    expect(f.componentInstance.selected.at(-1)).toBeNull();
  });

  it('does nothing with imageTools off or when read-only', async () => {
    const f = await render();
    const img = boxes(f);
    f.componentInstance.tools.set(false);
    await tick(f);
    img.click();
    await tick(f);
    expect(q(f, '.tng-rte__imgframe')).toBeNull();
    f.componentInstance.tools.set(true);
    f.componentInstance.ro.set(true);
    await tick(f);
    img.click();
    await tick(f);
    expect(q(f, '.tng-rte__imgframe')).toBeNull();
  });

  it('resizes with the keyboard on the handle, clamped to maxImageWidth, and writes the model', async () => {
    const f = await render();
    f.componentInstance.max.set(230);
    await tick(f);
    boxes(f).click();
    await tick(f);
    const handle = q(f, '.tng-rte__imghandle') as HTMLElement;
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await tick(f);
    expect(f.componentInstance.model).toContain('width="210"');
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    await tick(f);
    expect(f.componentInstance.model).toContain('width="230"');
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true, bubbles: true }));
    await tick(f);
    expect(f.componentInstance.model).toContain('width="229"');
  });

  it('changes alignment, alt text and order from the bar', async () => {
    const f = await render();
    boxes(f).click();
    await tick(f);
    (q(f, 'button[aria-label="Align centre"]') as HTMLButtonElement).click();
    await tick(f);
    expect(f.componentInstance.model).toContain('text-align: center');
    const alt = q(f, '.tng-rte__imgfield--alt input') as HTMLInputElement;
    alt.value = 'A small cat';
    alt.dispatchEvent(new Event('change', { bubbles: true }));
    await tick(f);
    expect(f.componentInstance.model).toContain('alt="A small cat"');
    (q(f, 'button[aria-label="Move picture above the paragraph"]') as HTMLButtonElement).click();
    await tick(f);
    expect(f.componentInstance.model.indexOf('<img')).toBeLessThan(f.componentInstance.model.indexOf('intro'));
    (q(f, 'button[aria-label="Move picture below the paragraph"]') as HTMLButtonElement).click();
    await tick(f);
    expect(f.componentInstance.model.indexOf('<img')).toBeGreaterThan(f.componentInstance.model.indexOf('intro'));
  });

  it('removes the picture and clears the selection', async () => {
    const f = await render();
    const img = boxes(f);
    img.click();
    await tick(f);
    (q(f, 'button[aria-label="Remove picture"]') as HTMLButtonElement).click();
    await tick(f);
    expect(f.componentInstance.model).not.toContain('<img');
    expect(q(f, '.tng-rte__imgframe')).toBeNull();
    expect(f.componentInstance.selected.at(-1)).toBeNull();
  });

  it('Escape in the bar clears the selection', async () => {
    const f = await render();
    boxes(f).click();
    await tick(f);
    (q(f, '.tng-rte__imgbar') as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await tick(f);
    expect(q(f, '.tng-rte__imgframe')).toBeNull();
  });

  it('an image handler may return url, width and alt', async () => {
    const f = await render();
    f.componentInstance.handler.set(async () => ({ url: 'https://x/up.png', width: 320, alt: 'Uploaded' }));
    await tick(f);
    const surf = q(f, '.tng-rte__surface') as HTMLElement;
    const p = surf.querySelector('p')!;
    const range = document.createRange();
    range.setStart(p.firstChild as Text, 2);
    range.collapse(true);
    const s = document.getSelection() as Selection;
    s.removeAllRanges();
    s.addRange(range);
    const dt = { files: [new File(['x'], 'pic.png', { type: 'image/png' })], getData: () => '' };
    surf.dispatchEvent(Object.assign(new Event('drop', { bubbles: true, cancelable: true }), { dataTransfer: dt, clientX: 0, clientY: 0 }));
    await new Promise((r) => setTimeout(r, 20));
    await tick(f);
    expect(f.componentInstance.model).toContain('src="https://x/up.png"');
    expect(f.componentInstance.model).toContain('width="320"');
    expect(f.componentInstance.model).toContain('alt="Uploaded"');
  });
});
