import { Component, signal } from '@angular/core';
import { TngCarousel, TngCarouselBreakpoint, TngGalleria, TngGalleriaImage, TngImage, TngImageCompare } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

/** A generated landscape picture as an SVG data URI, so the demos need no image files. */
function art(hue: number, title: string, w = 640, h = 400): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},70%,62%)"/><stop offset="1" stop-color="hsl(${(hue + 50) % 360},65%,38%)"/></linearGradient></defs>` +
    `<rect width="${w}" height="${h}" fill="url(#g)"/>` +
    `<circle cx="${w * 0.72}" cy="${h * 0.3}" r="${h * 0.12}" fill="rgba(255,255,255,.55)"/>` +
    `<path d="M0 ${h} L${w * 0.28} ${h * 0.55} L${w * 0.5} ${h * 0.8} L${w * 0.72} ${h * 0.5} L${w} ${h * 0.85} V${h} Z" fill="rgba(0,0,0,.28)"/>` +
    `<text x="24" y="${h - 24}" font-family="sans-serif" font-size="${h * 0.075}" font-weight="700" fill="#fff">${title}</text></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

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
      drag the comparison handle. The demo pictures are generated in code.
    </p>

    <h2>Image</h2>
    <web-demo title="Image with preview" [code]="imageCode">
      <div class="row">
        <tng-image [src]="pics[0]" alt="Mountain lake" width="240px" />
        <tng-image [src]="pics[1]" [previewSrc]="large" alt="Desert dunes" width="240px" [preview]="true" />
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

    <h2>API</h2>
    <table>
      <thead><tr><th>Input / output</th><th>Type</th><th>Applies to</th></tr></thead>
      <tbody>
        <tr><td>src, previewSrc, alt, width, height, lazy</td><td>string</td><td>image</td></tr>
        <tr><td>preview, [(opened)], (previewClosed)</td><td>boolean</td><td>image</td></tr>
        <tr><td>minScale, maxScale</td><td>number</td><td>image</td></tr>
        <tr><td>before, after, beforeAlt, afterAlt</td><td>string</td><td>image-compare</td></tr>
        <tr><td>[(position)], step, orientation</td><td>number, 'horizontal' | 'vertical'</td><td>image-compare</td></tr>
        <tr><td>value, numVisible, numScroll</td><td>unknown[], number</td><td>carousel</td></tr>
        <tr><td>responsiveOptions</td><td>{{ '{' }} maxWidth, numVisible, numScroll? {{ '}' }}[] (by the carousel's own width)</td><td>carousel</td></tr>
        <tr><td>circular, autoplayInterval, showNavigators, showIndicators, [(index)]</td><td>boolean, ms, boolean, number</td><td>carousel</td></tr>
        <tr><td>#item</td><td>ng-template, context: $implicit, index</td><td>carousel, galleria (stage)</td></tr>
        <tr><td>value</td><td>{{ '{' }} src, thumb?, alt?, title?, description? {{ '}' }}[]</td><td>galleria</td></tr>
        <tr><td>[(activeIndex)], [(fullscreen)], circular, autoplayInterval</td><td></td><td>galleria</td></tr>
        <tr><td>showThumbnails, thumbnailsPosition, showIndicators, showNavigators, showCaption, showFullscreenButton</td><td>boolean, 'bottom' | 'top' | 'left' | 'right'</td><td>galleria</td></tr>
        <tr><td>#thumbnail</td><td>ng-template</td><td>galleria</td></tr>
        <tr><td>*Label inputs</td><td>string (all texts have English defaults)</td><td>all</td></tr>
      </tbody>
    </table>
  `,
  styles: `
    .row { display: flex; flex-wrap: wrap; gap: 1rem; align-items: flex-start; }
    .product { display: flex; flex-direction: column; gap: 0.25rem; padding: 0.5rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface); }
    .product img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: var(--tng-radius-sm); }
    .product--wide img { aspect-ratio: 21 / 9; }
  `,
})
export class MediaPage {
  protected readonly pics = [art(200, 'Lake'), art(30, 'Dunes')];
  protected readonly large = art(30, 'Dunes (large)', 1600, 1000);
  protected readonly beforeImg = art(210, 'Before');
  protected readonly afterImg = art(340, 'After');
  protected readonly pos = signal(50);

  protected readonly products: Product[] = ['Desk lamp', 'Notebook', 'Backpack', 'Water bottle', 'Headphones', 'Keyboard', 'Plant pot', 'Mug'].map((name, i) => ({
    name,
    price: '$' + (12 + i * 7) + '.00',
    image: art((i * 47) % 360, name),
  }));
  protected readonly breakpoints: TngCarouselBreakpoint[] = [
    { maxWidth: 560, numVisible: 1 },
    { maxWidth: 900, numVisible: 2 },
  ];
  protected readonly images: TngGalleriaImage[] = ['Harbour', 'Forest', 'City', 'Canyon', 'Meadow', 'Glacier'].map((t, i) => ({
    src: art((i * 61) % 360, t, 1200, 750),
    thumb: art((i * 61) % 360, t, 160, 100),
    alt: t,
    title: t,
    description: 'Picture ' + (i + 1) + ' of 6',
  }));

  protected readonly imageCode = `<tng-image [src]="thumb" alt="Desert dunes" width="240px" [preview]="true" [previewSrc]="large" />`;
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
