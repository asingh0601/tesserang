import { Component, signal } from '@angular/core';
import { TngCarousel, TngCarouselBreakpoint, TngGalleria, TngGalleriaImage, TngImage, TngImageCompare } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './media-page.en.json';

registerEn('media', en);

/** Sample photographs in public/images/gallery (from picsum.photos, Unsplash licence). */
const photo = (n: number, size: 'big' | 'small' = 'big') => `images/gallery/${size}-${n}.jpg`;

interface Product {
  name: string;
  price: string;
  image: string;
}

@Component({
  imports: [TngImage, TngImageCompare, TngCarousel, TngGalleria, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'media.title' | t }}</h1>
    <p class="lead">{{ 'media.lead' | t }}</p>

    <h2>{{ 'media.image.heading' | t }}</h2>
    <web-demo [title]="'media.image.title' | t" [code]="imageCode">
      <div class="row">
        <tng-image [src]="pics[0]" alt="Mountain lake" width="240px" />
        <tng-image [src]="pics[1]" [previewSrc]="large" alt="Snowy peaks" width="240px" [preview]="true" />
      </div>
      <p class="muted">{{ 'media.image.note' | t }}</p>
    </web-demo>

    <h2>{{ 'media.compare.heading' | t }}</h2>
    <web-demo [title]="'media.compare.title' | t" [code]="compareCode">
      <tng-image-compare [before]="beforeImg" [after]="afterImg" [(position)]="pos" style="max-width: 520px" />
      <p class="muted" [tHtml]="'media.compare.note'" [tHtmlParams]="{ position: pos().toFixed(0) }"></p>
    </web-demo>

    <h2>{{ 'media.carousel.heading' | t }}</h2>
    <web-demo [title]="'media.carousel.title' | t" [code]="carouselCode">
      <tng-carousel [value]="products" [numVisible]="3" [numScroll]="1" [responsiveOptions]="breakpoints" [circular]="true" ariaLabel="Featured products">
        <ng-template #item let-p>
          <div class="product">
            <img [src]="p.image" [alt]="p.name" draggable="false" />
            <strong>{{ p.name }}</strong>
            <span class="muted">{{ p.price }}</span>
          </div>
        </ng-template>
      </tng-carousel>
    </web-demo>
    <web-demo [title]="'media.carousel.autoTitle' | t" [code]="autoCode">
      <tng-carousel [value]="products" [autoplayInterval]="3500" [circular]="true" [showNavigators]="false" ariaLabel="Highlights">
        <ng-template #item let-p>
          <div class="product product--wide">
            <img [src]="p.image" [alt]="p.name" draggable="false" />
            <strong>{{ p.name }}</strong>
          </div>
        </ng-template>
      </tng-carousel>
      <p class="muted">{{ 'media.carousel.autoNote' | t }}</p>
    </web-demo>

    <h2>{{ 'media.galleria.heading' | t }}</h2>
    <web-demo [title]="'media.galleria.title' | t" [code]="galleriaCode">
      <tng-galleria [value]="images" [showIndicators]="true" [circular]="true" style="max-width: 720px" />
    </web-demo>
    <web-demo [title]="'media.galleria.sideTitle' | t" [code]="sideCode">
      <tng-galleria [value]="images" thumbnailsPosition="left" [showFullscreenButton]="false" style="max-width: 720px; height: 22rem" />
    </web-demo>


  `,
  styles: `
    .row { display: flex; flex-wrap: wrap; gap: 1rem; align-items: flex-start; }
    .product { display: flex; flex-direction: column; gap: 0.25rem; padding: 0.5rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface); }
    .product img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: var(--tng-radius-sm); }
    .product--wide img { aspect-ratio: 21 / 9; }
  `,
})
export class MediaPage {
  protected readonly pics = [photo(1, 'small'), photo(2, 'small')];
  protected readonly large = photo(2);
  protected readonly beforeImg = photo(1);
  protected readonly afterImg = 'images/gallery/big-1-gray.jpg';
  protected readonly pos = signal(50);

  protected readonly products: Product[] = ['Mountain lake', 'Snowy peaks', 'City street', 'Studio', 'Old town', 'Hazy hills'].map((name, i) => ({
    name,
    price: '$' + (12 + i * 7) + '.00',
    image: photo(i + 1),
  }));
  protected readonly breakpoints: TngCarouselBreakpoint[] = [
    { maxWidth: 560, numVisible: 1 },
    { maxWidth: 900, numVisible: 2 },
  ];
  protected readonly images: TngGalleriaImage[] = ['Mountain lake', 'Snowy peaks', 'City street', 'Studio', 'Old town', 'Hazy hills'].map((t, i) => ({
    src: photo(i + 1),
    thumb: photo(i + 1, 'small'),
    alt: t,
    title: t,
    description: 'Picture ' + (i + 1) + ' of 6',
  }));

  protected readonly imageCode = `<tng-image [src]="thumb" alt="Snowy peaks" width="240px" [preview]="true" [previewSrc]="large" />`;
  protected readonly compareCode = `<tng-image-compare [before]="beforeUrl" [after]="afterUrl" [(position)]="pos" />`;
  protected readonly carouselCode = `<tng-carousel [value]="products" [numVisible]="3" [numScroll]="1" [responsiveOptions]="breakpoints" [circular]="true">
  <ng-template #item let-p>
    <img [src]="p.image" [alt]="p.name" />
    <strong>{{ p.name }}</strong>
  </ng-template>
</tng-carousel>

breakpoints: TngCarouselBreakpoint[] = [
  { maxWidth: 560, numVisible: 1 },
  { maxWidth: 900, numVisible: 2 },
];`;
  protected readonly autoCode = `<tng-carousel [value]="items" [autoplayInterval]="3500" [circular]="true" [showNavigators]="false">
  <ng-template #item let-p>...</ng-template>
</tng-carousel>`;
  protected readonly galleriaCode = `<tng-galleria [value]="images" [showIndicators]="true" [circular]="true" />

images: TngGalleriaImage[] = [
  { src: 'big-1.jpg', thumb: 'small-1.jpg', alt: 'Harbour', title: 'Harbour', description: 'Picture 1 of 6' },
];`;
  protected readonly sideCode = `<tng-galleria [value]="images" thumbnailsPosition="left" [showFullscreenButton]="false" />`;
}
