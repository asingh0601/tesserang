import { Component, signal } from '@angular/core';
import { TngCarousel, TngCarouselBreakpoint, TngGalleria, TngGalleriaImage, TngImage, TngImageCompare } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

/** Sample photographs in public/images/gallery (from picsum.photos, Unsplash licence). */
const photo = (n: number, size: 'big' | 'small' = 'big') => `images/gallery/${size}-${n}.jpg`;

interface Product {
  name: string;
  price: string;
  image: string;
}

@Component({
  imports: [TngImage, TngImageCompare, TngCarousel, TngGalleria, DemoBlock],
  template: `
    <h1>Image, image compare, carousel and galleria</h1>
    <p class="lead">
      Four ways to show pictures. All are keyboard operable and touch friendly: swipe the carousel and galleria,
      drag the comparison handle. The demo photographs are real pictures served from the site.
    </p>

    <h2>Image</h2>
    <web-demo title="Image with preview" [code]="imageCode">
      <div class="row">
        <tng-image [src]="pics[0]" alt="Mountain lake" width="240px" />
        <tng-image [src]="pics[1]" [previewSrc]="large" alt="Snowy peaks" width="240px" [preview]="true" />
      </div>
      <p class="muted">The second image opens a viewer: zoom with the buttons, the wheel or + and -, rotate with R, drag to pan, Escape closes.</p>
    </web-demo>

    <h2>Image compare</h2>
    <web-demo title="Before and after" [code]="compareCode">
      <tng-image-compare [before]="beforeImg" [after]="afterImg" [(position)]="pos" style="max-width: 520px" />
      <p class="muted">Position: <code>{{ pos().toFixed(0) }}</code>. Focus the handle and use the arrow keys, Home and End.</p>
    </web-demo>

    <h2>Carousel</h2>
    <web-demo title="Responsive items per view" [code]="carouselCode">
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
    <web-demo title="Autoplay, one item" [code]="autoCode">
      <tng-carousel [value]="products" [autoplayInterval]="3500" [circular]="true" [showNavigators]="false" ariaLabel="Highlights">
        <ng-template #item let-p>
          <div class="product product--wide">
            <img [src]="p.image" [alt]="p.name" draggable="false" />
            <strong>{{ p.name }}</strong>
          </div>
        </ng-template>
      </tng-carousel>
      <p class="muted">Autoplay pauses on hover and focus and is off when the visitor prefers reduced motion.</p>
    </web-demo>

    <h2>Galleria</h2>
    <web-demo title="Thumbnails, captions and full screen" [code]="galleriaCode">
      <tng-galleria [value]="images" [showIndicators]="true" [circular]="true" style="max-width: 720px" />
    </web-demo>
    <web-demo title="Thumbnails on the side" [code]="sideCode">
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
