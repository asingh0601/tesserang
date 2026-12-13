import { Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton, TngInputText, TngQrCode, TngQrEncoded, TngQrErrorCorrection } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

const LOGO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0369a1"/><path d="M18 22h28M32 22v22" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/></svg>',
  );

@Component({
  imports: [TngQrCode, TngButton, TngInputText, FormsModule, DemoBlock],
  template: `
    <h1>QR code</h1>
    <p class="lead">
      A QR code generated in the browser by a built-in encoder: no image service, no dependency. It is drawn as one SVG
      path, so it is crisp at any size and prints well.
    </p>

    <web-demo title="Basic" [code]="basicCode" [ts]="basicTs">
      <input tngInputText [ngModel]="text()" (ngModelChange)="text.set($event)" aria-label="Text to encode" class="field" />
      <tng-qr-code [value]="text()" (encoded)="info.set($event)" ariaLabel="QR code for the invoice link" />
      @if (info(); as i) {
        <p class="muted">Version {{ i.version }}, {{ i.modules }} x {{ i.modules }} modules, level {{ i.errorCorrection }}, mask {{ i.mask }}.</p>
      }
    </web-demo>

    <web-demo title="Error correction levels" [code]="levelsCode" [ts]="basicTs">
      @for (l of levels; track l) {
        <figure>
          <tng-qr-code [value]="text()" [errorCorrection]="l" [size]="132" [ariaLabel]="'Level ' + l" />
          <figcaption>{{ l }}</figcaption>
        </figure>
      }
      <p class="muted">Higher levels survive more damage and need a larger symbol. L 7%, M 15%, Q 25%, H 30%.</p>
    </web-demo>

    <web-demo title="Colours and quiet zone" [code]="colorsCode">
      <tng-qr-code value="https://tesserang.dev" foreground="#0b3a5b" background="#fff7e6" [size]="140" />
      <tng-qr-code value="https://tesserang.dev" [margin]="1" [size]="140" ariaLabel="Tight quiet zone" />
      <p class="muted">The default is dark on light in both themes and is never inverted in dark mode: scanners need dark modules on a light ground. Keep a quiet zone of 4 modules where you can.</p>
    </web-demo>

    <web-demo title="Centre logo" [code]="logoCode" [ts]="logoTs">
      <tng-qr-code value="https://tesserang.dev/docs/qr-code" [logo]="logo" [size]="180" ariaLabel="QR code with logo" (encoded)="logoInfo.set($event)" />
      @if (logoInfo(); as i) {
        <p class="muted">The level was raised to {{ i.errorCorrection }} automatically (version {{ i.version }}).</p>
      }
    </web-demo>

    <web-demo title="Download as SVG or PNG" [code]="downloadCode" [ts]="downloadTs">
      <tng-qr-code #qr value="WIFI:T:WPA;S:Office guest;P:correct-horse-battery;;" [size]="160" ariaLabel="QR code for the guest Wi-Fi" />
      <div class="row">
        <button tng-button variant="outline" (click)="qr.download('guest-wifi', 'svg')">Download SVG</button>
        <button tng-button variant="outline" (click)="qr.download('guest-wifi', 'png')">Download PNG</button>
        <button tng-button variant="text" (click)="preview()">Read data URL</button>
      </div>
      @if (dataUrl()) {
        <p class="muted">PNG data URL of {{ dataUrl().length }} characters, starts with <code>{{ dataUrl().slice(0, 22) }}</code>.</p>
      }
    </web-demo>

    <web-demo title="Value too long" [code]="errorCode" [ts]="errorTs">
      <button tng-button variant="outline" (click)="long.set(!long())">{{ long() ? 'Use a short value' : 'Use 3,000 characters' }}</button>
      <tng-qr-code [value]="long() ? tooLong : 'short'" [size]="140" (failed)="failure.set($event.message)" errorText="This text is too long to fit in a QR code." />
      @if (long()) {
        <p class="muted">failed output: <code>{{ failure() }}</code></p>
      }
    </web-demo>

    <h2>Notes</h2>
    <ul>
      <li>Numeric, alphanumeric (digits, capitals and <code> $%*+-./:</code>) and UTF-8 byte data are mixed automatically to keep the symbol small. Versions 1 to 40 are used as needed, up to 2,953 bytes at level L.</li>
      <li>The symbol is exposed as <code>role="img"</code> with <code>ariaLabel</code>. Describe what the code opens, not the encoded text.</li>
      <li>A logo covers the middle of the code, so the level is raised to H. Keep it small (the default is 20% of the width) and test the result with a real scanner.</li>
      <li>Use <code>toSvg()</code> for print or email templates and <code>toDataUrl('png')</code> for a bitmap. The <code>failed</code> output reports a value that does not fit version 40.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    h2 { margin: 2rem 0 0.25rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .field { width: 100%; max-width: 420px; }
    .muted { color: var(--tng-text-muted); margin: 0.25rem 0; width: 100%; }
    figure { margin: 0; text-align: center; }
    figcaption { margin-top: 0.35rem; font-weight: 600; }
    .row { display: flex; flex-wrap: wrap; gap: 0.5rem; width: 100%; }
  `,
})
export class QrCodePage {
  protected readonly qrRef = viewChild.required<TngQrCode>('qr');
  protected readonly text = signal('https://example.com/invoices/10442?pay=1');
  protected readonly info = signal<TngQrEncoded | null>(null);
  protected readonly logoInfo = signal<TngQrEncoded | null>(null);
  protected readonly levels: TngQrErrorCorrection[] = ['L', 'M', 'Q', 'H'];
  protected readonly logo = LOGO;
  protected readonly long = signal(false);
  protected readonly failure = signal('');
  protected readonly dataUrl = signal('');
  protected readonly tooLong = 'lorem ipsum '.repeat(250);

  protected async preview(): Promise<void> {
    this.dataUrl.set(await this.qrRef().toDataUrl('png'));
  }

  protected readonly basicTs = `import { TngQrCode, TngQrEncoded } from 'tesserang';

@Component({ imports: [TngQrCode], /* ... */ })
export class Demo {
  text = signal('https://example.com/invoices/10442?pay=1');
  info = signal<TngQrEncoded | null>(null);
}`;
  protected readonly basicCode = `<tng-qr-code [value]="text()" (encoded)="info.set($event)" ariaLabel="QR code for the invoice link" />`;
  protected readonly levelsCode = `@for (l of ['L', 'M', 'Q', 'H']; track l) {
  <tng-qr-code [value]="text()" [errorCorrection]="l" [size]="132" />
}`;
  protected readonly colorsCode = `<tng-qr-code value="https://tesserang.dev" foreground="#0b3a5b" background="#fff7e6" [size]="140" />
<tng-qr-code value="https://tesserang.dev" [margin]="1" [size]="140" />`;
  protected readonly logoCode = `<tng-qr-code value="https://tesserang.dev/docs/qr-code" [logo]="logoUrl" [size]="180" />`;
  protected readonly logoTs = `import { TngQrCode } from 'tesserang';

@Component({ imports: [TngQrCode], /* ... */ })
export class Demo {
  logoUrl = '/assets/brand-mark.svg'; // or a data URL; the level becomes H automatically
}`;
  protected readonly downloadCode = `<tng-qr-code #qr value="WIFI:T:WPA;S:Office guest;P:correct-horse-battery;;" [size]="160" />
<button tng-button (click)="qr.download('guest-wifi', 'svg')">Download SVG</button>
<button tng-button (click)="qr.download('guest-wifi', 'png')">Download PNG</button>`;
  protected readonly downloadTs = `import { TngButton, TngQrCode } from 'tesserang';

@Component({ imports: [TngQrCode, TngButton], /* ... */ })
export class Demo {
  qr = viewChild.required<TngQrCode>('qr');

  async asDataUrl() {
    const svg = this.qr().toSvg();                 // string, for print or e-mail templates
    const png = await this.qr().toDataUrl('png');  // data:image/png;base64,...
  }
}`;
  protected readonly errorCode = `<tng-qr-code [value]="value" errorText="This text is too long to fit in a QR code." (failed)="onFailed($event)" />`;
  protected readonly errorTs = `import { TngQrCode, TngQrError } from 'tesserang';

onFailed(e: TngQrError) {
  console.warn(e.code, e.message); // 'too-long'
}`;
}
