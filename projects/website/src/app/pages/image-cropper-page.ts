import { afterNextRender, Component, signal, viewChild } from '@angular/core';
import { TngButton } from 'tesserang';
import { TngCropFailure, TngCropLoaded, TngImageCropper } from 'tesserang/media';
import { DemoBlock } from '../shared/demo-block';
import { makePicture } from '../shared/demo-media';

@Component({
  imports: [TngButton, TngImageCropper, DemoBlock],
  template: `
    <h1>Image cropper</h1>
    <p class="lead">
      Crop, rotate, flip and zoom a picture before it is uploaded. The crop box always stays inside the picture, the result comes back as a
      <code>Blob</code> from <code>crop()</code>, and the EXIF orientation of photos is honoured. The demo picture is drawn in your browser;
      choose your own file to try a photo.
    </p>

    <web-demo title="Crop to a rectangle" [code]="rectCode" [ts]="rectTs">
      <p>
        <label>Your own picture: <input type="file" accept="image/*" (change)="pick($event)" /></label>
      </p>
      <tng-image-cropper
        #rect
        [src]="source()"
        (loaded)="info.set($event)"
        (cropChange)="size.set($event)"
        (failed)="problem.set($event)"
      />
      <div class="btns">
        <button tng-button size="sm" (click)="cropRect('image/png')">Crop to PNG</button>
        <button tng-button size="sm" variant="outline" (click)="cropRect('image/jpeg')">Crop to JPEG</button>
        <button tng-button size="sm" variant="outline" (click)="cropRect('image/webp')">Crop to WebP</button>
      </div>
      <p class="muted">
        Picture: <code>{{ info()?.width ?? 0 }} x {{ info()?.height ?? 0 }}</code>@if (info()?.downscaled) { (scaled down from
        {{ info()?.originalWidth }} x {{ info()?.originalHeight }}) } &middot; the result would be <code>{{ size().width }} x {{ size().height }}</code>
        @if (problem(); as p) { &middot; problem: <code>{{ p.code }}</code> }
      </p>
      @if (result(); as r) {
        <p class="muted">Result: <code>{{ r.type }}</code>, <code>{{ r.bytes }}</code> bytes, <code>{{ r.width }} x {{ r.height }}</code></p>
        <img [src]="r.url" alt="The cropped result" style="max-width: 100%; max-height: 14rem; border-radius: 8px" />
      }
    </web-demo>

    <web-demo title="Round avatar" [code]="circleCode" [ts]="circleTs">
      <tng-image-cropper #round [src]="source()" shape="circle" [showGrid]="false" [maxOutputWidth]="256" [maxOutputHeight]="256" [maskOutput]="true" height="18rem" />
      <div class="btns"><button tng-button size="sm" (click)="cropRound()">Make a 256 px avatar</button></div>
      @if (avatar(); as a) {
        <img [src]="a" alt="The avatar" style="width: 96px; height: 96px; border-radius: 50%" />
      }
    </web-demo>

    <web-demo title="Fixed ratio with your own presets" [code]="ratioCode" [ts]="ratioTs">
      <tng-image-cropper
        [src]="source()"
        [aspectRatio]="2"
        [aspectPresets]="presets"
        [minOutputWidth]="200"
        height="16rem"
        [labels]="{ rotateLeft: 'Girar a la izquierda', rotateRight: 'Girar a la derecha', reset: 'Restablecer' }"
      />
    </web-demo>

    <h2>Keyboard and touch</h2>
    <ul>
      <li>Focus the crop area with <kbd>Tab</kbd>. Arrow keys move the box by 1 px (<kbd>Shift</kbd>: 10 px); with <kbd>Alt</kbd> they resize it.</li>
      <li><kbd>+</kbd> and <kbd>-</kbd> zoom; <kbd>[</kbd> and <kbd>]</kbd> rotate by 90 degrees. The toolbar has the same actions plus a fine rotation slider.</li>
      <li>Mouse: drag the box to move it, the eight handles to resize it, the area around it to move the picture, the wheel to zoom.</li>
      <li>Touch: drag the same way, and pinch with two fingers to zoom. The handles grow on touch screens.</li>
    </ul>

    <h2>Notes</h2>
    <ul>
      <li>Pictures with a side over <code>maxSourceSize</code> (8192 px by default) are scaled down when loaded; the <code>loaded</code> output says so.</li>
      <li>A picture from another site only works when that site allows it (CORS). Otherwise it is shown, but <code>crop()</code> rejects and <code>failed</code> reports <code>tainted</code>.</li>
      <li>A file that is not a picture reports <code>decode</code>. Both messages are replaceable through <code>labels</code>.</li>
      <li>The circle shape locks the ratio to 1. The result stays square pixels unless <code>maskOutput</code> is set.</li>
      <li>A fine rotation zooms the picture in just enough to keep the box covered, so there are never empty corners in the result.</li>
    </ul>
  `,
  styles: `
    .btns { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0.5rem 0; }
  `,
})
export class ImageCropperPage {
  private readonly rect = viewChild<TngImageCropper>('rect');
  private readonly round = viewChild<TngImageCropper>('round');

  protected readonly source = signal<Blob | File | null>(null);
  protected readonly info = signal<TngCropLoaded | null>(null);
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly problem = signal<TngCropFailure | null>(null);
  protected readonly result = signal<{ url: string; type: string; bytes: number; width: number; height: number } | null>(null);
  protected readonly avatar = signal<string | null>(null);

  protected readonly presets = [
    { label: '2:1', value: 2 },
    { label: '3:1', value: 3 },
    { label: '1:1', value: 1 },
  ];

  constructor() {
    afterNextRender(() => makePicture().then((b) => this.source.set(b)));
  }

  protected pick(e: Event): void {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) this.source.set(file);
  }

  protected async cropRect(type: 'image/png' | 'image/jpeg' | 'image/webp'): Promise<void> {
    try {
      const blob = await this.rect()!.crop({ type, quality: 0.9, maxWidth: 1200 });
      const bmp = await createImageBitmap(blob);
      this.result.set({ url: URL.createObjectURL(blob), type: blob.type, bytes: blob.size, width: bmp.width, height: bmp.height });
    } catch {
      // the failed output already reports it
    }
  }

  protected async cropRound(): Promise<void> {
    try {
      this.avatar.set(URL.createObjectURL(await this.round()!.crop({ type: 'image/png' })));
    } catch {
      // reported through failed
    }
  }

  protected readonly rectCode = `<tng-image-cropper
  #cropper
  [src]="file"
  (loaded)="info.set($event)"
  (cropChange)="size.set($event)"
  (failed)="problem.set($event)" />

<button (click)="save()">Crop</button>`;
  protected readonly rectTs = `private cropper = viewChild.required<TngImageCropper>('cropper');

async save() {
  const blob = await this.cropper().crop({ type: 'image/jpeg', quality: 0.9, maxWidth: 1200 });
  const body = new FormData();
  body.append('picture', blob, 'crop.jpg');
  await fetch('/api/avatar', { method: 'POST', body });
}`;

  protected readonly circleCode = `<tng-image-cropper
  #round
  [src]="file"
  shape="circle"
  [maxOutputWidth]="256"
  [maxOutputHeight]="256"
  [maskOutput]="true" />`;
  protected readonly circleTs = `const png = await this.round().crop({ type: 'image/png' }); // 256 x 256, transparent outside the circle`;

  protected readonly ratioCode = `<tng-image-cropper
  [src]="file"
  [aspectRatio]="2"
  [aspectPresets]="presets"
  [minOutputWidth]="200"
  [labels]="{ rotateLeft: 'Girar a la izquierda', reset: 'Restablecer' }" />`;
  protected readonly ratioTs = `presets = [{ label: '2:1', value: 2 }, { label: '3:1', value: 3 }, { label: '1:1', value: 1 }];
// aspectRatio is two-way: [(aspectRatio)]="ratio"; null is free`;
}
