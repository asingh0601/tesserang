import { Component, signal, viewChild } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TngSignaturePad } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './signature-pad-page.en.json';

registerEn('signature-pad', en);

@Component({
  imports: [TngSignaturePad, FormsModule, ReactiveFormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'signature-pad.title' | t }}</h1>
    <p class="lead" [tHtml]="'signature-pad.lead'"></p>

    <web-demo [title]="'signature-pad.demos.model.title' | t" [code]="modelCode" [ts]="modelTs">
      <div class="stack">
        <tng-signature-pad [(ngModel)]="signature" />
        <p class="muted">
          @if (signature()) {
            {{ 'signature-pad.demos.model.value' | t: { count: signature().length } }}
            <img class="preview" [src]="signature()" [alt]="'signature-pad.demos.model.previewAlt' | t" />
          } @else {
            {{ 'signature-pad.demos.model.none' | t }}
          }
        </p>
      </div>
    </web-demo>

    <web-demo [title]="'signature-pad.demos.reactive.title' | t" [code]="reactiveCode" [ts]="reactiveTs">
      <div class="stack">
        <tng-signature-pad [formControl]="agreement" [invalid]="agreement.invalid && agreement.touched" placeholder="Sign to accept the terms" />
        <p class="muted">{{ 'signature-pad.demos.reactive.status' | t: { state: ((agreement.valid ? 'signature-pad.demos.reactive.valid' : 'signature-pad.demos.reactive.invalid') | t) } }}</p>
      </div>
    </web-demo>

    <web-demo [title]="'signature-pad.demos.style' | t" [code]="styleCode">
      <div class="stack">
        <tng-signature-pad penColor="#1d4ed8" [penWidth]="4" backgroundColor="#fffbe6" [height]="140" placeholder="Blue pen on paper" />
      </div>
    </web-demo>

    <web-demo [title]="'signature-pad.demos.methods.title' | t" [code]="methodsCode" [ts]="methodsTs">
      <div class="stack">
        <tng-signature-pad #pad [showActions]="false" [height]="150" (changed)="refresh()" />
        <div class="row">
          <button type="button" class="b" (click)="pad.undo(); refresh()">{{ 'signature-pad.demos.methods.undo' | t }}</button>
          <button type="button" class="b" (click)="pad.clear(); refresh()">{{ 'signature-pad.demos.methods.clear' | t }}</button>
          <button type="button" class="b" (click)="svg.set(pad.toSVG())">{{ 'signature-pad.demos.methods.exportSvg' | t }}</button>
          <button type="button" class="b" (click)="png.set(pad.toDataURL('image/png'))">{{ 'signature-pad.demos.methods.exportPng' | t }}</button>
        </div>
        <p class="muted">{{ 'signature-pad.demos.methods.empty' | t: { value: '' + empty() } }}</p>
        @if (svg()) {
          <p class="muted">{{ 'signature-pad.demos.methods.svg' | t: { count: svg().length } }} <code>{{ svg().slice(0, 40) }}</code></p>
        }
        @if (png()) {
          <p class="muted">{{ 'signature-pad.demos.methods.png' | t: { count: png().length } }}</p>
        }
      </div>
    </web-demo>

    <web-demo [title]="'signature-pad.demos.state' | t" [code]="stateCode">
      <div class="stack">
        <tng-signature-pad [disabled]="true" [height]="110" placeholder="Disabled" />
        <tng-signature-pad [readonly]="true" [height]="110" placeholder="Read-only" />
      </div>
    </web-demo>

    <h2>{{ 'signature-pad.accessibility.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'signature-pad.accessibility.pointer'"></li>
      <li [tHtml]="'signature-pad.accessibility.liveRegion'"></li>
      <li [tHtml]="'signature-pad.accessibility.canvas'"></li>
      <li [tHtml]="'signature-pad.accessibility.ink'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .stack { display: flex; flex-direction: column; gap: 0.75rem; width: 100%; max-width: 32rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0; overflow-wrap: anywhere; }
    .preview { display: block; max-width: 100%; height: 60px; margin-top: 0.4rem; border: 1px dashed var(--tng-border); border-radius: 6px; background: var(--tng-surface); }
    .row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .b { min-height: 2.25rem; padding: 0.3rem 0.8rem; border: 1px solid var(--tng-border-strong); border-radius: var(--tng-radius-sm); background: var(--tng-surface); color: var(--tng-text); font: inherit; cursor: pointer; }
    .b:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class SignaturePadPage {
  protected readonly signature = signal('');
  protected readonly agreement = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  protected readonly pad = viewChild<TngSignaturePad>('pad');
  protected readonly empty = signal(true);
  protected readonly svg = signal('');
  protected readonly png = signal('');

  protected refresh(): void {
    this.empty.set(this.pad()?.isEmpty() ?? true);
  }

  protected readonly modelCode = `<tng-signature-pad [(ngModel)]="signature" />
@if (signature()) { <img [src]="signature()" alt="Your signature" /> }`;
  protected readonly modelTs = `import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngSignaturePad } from 'tesserang';

@Component({
  imports: [TngSignaturePad, FormsModule],
  template: \`<!-- the HTML tab -->\`,
})
export class Sign {
  signature = signal(''); // '' or a PNG data URL
}`;

  protected readonly reactiveCode = `<tng-signature-pad [formControl]="agreement" placeholder="Sign to accept the terms"
  [invalid]="agreement.invalid && agreement.touched" />`;
  protected readonly reactiveTs = `agreement = new FormControl('', { nonNullable: true, validators: [Validators.required] });`;

  protected readonly styleCode = `<tng-signature-pad penColor="#1d4ed8" [penWidth]="4" backgroundColor="#fffbe6" [height]="140"
  placeholder="Blue pen on paper" />`;

  protected readonly methodsCode = `<tng-signature-pad #pad [showActions]="false" [height]="150" (changed)="refresh()" />
<button type="button" (click)="pad.undo()">Undo</button>
<button type="button" (click)="pad.clear()">Clear</button>
<button type="button" (click)="svg = pad.toSVG()">Export SVG</button>
<button type="button" (click)="png = pad.toDataURL('image/png')">Export PNG</button>`;
  protected readonly methodsTs = `pad = viewChild(TngSignaturePad);

refresh() {
  this.empty = this.pad()?.isEmpty() ?? true;
}`;

  protected readonly stateCode = `<tng-signature-pad [disabled]="true" [height]="110" placeholder="Disabled" />
<tng-signature-pad [readonly]="true" [height]="110" placeholder="Read-only" />`;
}
