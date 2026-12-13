import { afterNextRender, Component, signal, viewChild } from '@angular/core';
import { TngButton } from 'tesserang';
import { TngCropFailure, TngCropLoaded, TngImageCropper } from 'tesserang/media';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './image-cropper-page.en.json';

import { makePicture } from '../shared/demo-media';

registerEn('image-cropper', en);

@Component({
  imports: [TngButton, TngImageCropper, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'image-cropper.title' | t }}</h1>
    <p class="lead" [tHtml]="'image-cropper.lead'"></p>

    <web-demo [title]="'image-cropper.rect.title' | t" [code]="rectCode" [ts]="rectTs">
      <p>
        <label>{{ 'image-cropper.rect.ownPicture' | t }} <input type="file" accept="image/*" (change)="pick($event)" /></label>
      </p>
      <tng-image-cropper
        #rect
        [src]="source()"
        (loaded)="info.set($event)"
        (cropChange)="size.set($event)"
        (failed)="problem.set($event)"
      />
      <div class="btns">
        <button tng-button size="sm" (click)="cropRect('image/png')">{{ 'image-cropper.rect.png' | t }}</button>
        <button tng-button size="sm" variant="outline" (click)="cropRect('image/jpeg')">{{ 'image-cropper.rect.jpeg' | t }}</button>
        <button tng-button size="sm" variant="outline" (click)="cropRect('image/webp')">{{ 'image-cropper.rect.webp' | t }}</button>
      </div>
      <p class="muted">
        {{ 'image-cropper.rect.picture' | t }} <code>{{ info()?.width ?? 0 }} x {{ info()?.height ?? 0 }}</code>@if (info()?.downscaled) { ({{ 'image-cropper.rect.scaledFrom' | t }}
        {{ info()?.originalWidth }} x {{ info()?.originalHeight }}) } &middot; {{ 'image-cropper.rect.resultWouldBe' | t }} <code>{{ size().width }} x {{ size().height }}</code>
        @if (problem(); as p) { &middot; {{ 'image-cropper.rect.problem' | t }} <code>{{ p.code }}</code> }
      </p>
      @if (result(); as r) {
        <p class="muted" [tHtml]="'image-cropper.rect.result'" [tHtmlParams]="{ type: r.type, bytes: r.bytes, width: r.width, height: r.height }"></p>
        <img [src]="r.url" [alt]="'image-cropper.rect.resultAlt' | t" style="max-width: 100%; max-height: 14rem; border-radius: 8px" />
      }
    </web-demo>

    <web-demo [title]="'image-cropper.circle.title' | t" [code]="circleCode" [ts]="circleTs">
      <tng-image-cropper #round [src]="source()" shape="circle" [showGrid]="false" [maxOutputWidth]="256" [maxOutputHeight]="256" [maskOutput]="true" height="18rem" />
      <div class="btns"><button tng-button size="sm" (click)="cropRound()">{{ 'image-cropper.circle.make' | t }}</button></div>
      @if (avatar(); as a) {
        <img [src]="a" [alt]="'image-cropper.circle.avatarAlt' | t" style="width: 96px; height: 96px; border-radius: 50%" />
      }
    </web-demo>

    <web-demo [title]="'image-cropper.ratio.title' | t" [code]="ratioCode" [ts]="ratioTs">
      <tng-image-cropper
        [src]="source()"
        [aspectRatio]="2"
        [aspectPresets]="presets"
        [minOutputWidth]="200"
        height="16rem"
        [labels]="{ rotateLeft: 'Girar a la izquierda', rotateRight: 'Girar a la derecha', reset: 'Restablecer' }"
      />
    </web-demo>

    <h2>{{ 'image-cropper.keyboard.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'image-cropper.keyboard.focus'"></li>
      <li [tHtml]="'image-cropper.keyboard.zoom'"></li>
      <li>{{ 'image-cropper.keyboard.mouse' | t }}</li>
      <li>{{ 'image-cropper.keyboard.touch' | t }}</li>
    </ul>

    <h2>{{ 'image-cropper.notes.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'image-cropper.notes.size'"></li>
      <li [tHtml]="'image-cropper.notes.cors'"></li>
      <li [tHtml]="'image-cropper.notes.decode'"></li>
      <li [tHtml]="'image-cropper.notes.circle'"></li>
      <li>{{ 'image-cropper.notes.rotation' | t }}</li>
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
