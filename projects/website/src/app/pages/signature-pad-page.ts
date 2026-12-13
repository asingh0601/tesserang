import { Component, signal, viewChild } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TngSignaturePad } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngSignaturePad, FormsModule, ReactiveFormsModule, DemoBlock],
  template: `
    <h1>Signature pad</h1>
    <p class="lead">
      A canvas to sign with a mouse, a finger or a pen. The form value is a PNG data URL (an empty string while nothing is drawn), so it works with
      <code>ngModel</code>, reactive forms and Signal Forms. Ink is smoothed and a pen varies the width with the pressure.
    </p>

    <web-demo title="With ngModel" [code]="modelCode" [ts]="modelTs">
      <div class="stack">
        <tng-signature-pad [(ngModel)]="signature" />
        <p class="muted">
          @if (signature()) {
            Value is a PNG data URL ({{ signature().length }} characters). Preview:
            <img class="preview" [src]="signature()" alt="Preview of the drawn signature" />
          } @else {
            Nothing signed yet.
          }
        </p>
      </div>
    </web-demo>

    <web-demo title="Reactive form with a required signature" [code]="reactiveCode" [ts]="reactiveTs">
      <div class="stack">
        <tng-signature-pad [formControl]="agreement" [invalid]="agreement.invalid && agreement.touched" placeholder="Sign to accept the terms" />
        <p class="muted">Control is {{ agreement.valid ? 'valid' : 'invalid (signature required)' }}.</p>
      </div>
    </web-demo>

    <web-demo title="Colours, width and background" [code]="styleCode">
      <div class="stack">
        <tng-signature-pad penColor="#1d4ed8" [penWidth]="4" backgroundColor="#fffbe6" [height]="140" placeholder="Blue pen on paper" />
      </div>
    </web-demo>

    <web-demo title="Methods: undo, clear, SVG and PNG" [code]="methodsCode" [ts]="methodsTs">
      <div class="stack">
        <tng-signature-pad #pad [showActions]="false" [height]="150" (changed)="refresh()" />
        <div class="row">
          <button type="button" class="b" (click)="pad.undo(); refresh()">Undo</button>
          <button type="button" class="b" (click)="pad.clear(); refresh()">Clear</button>
          <button type="button" class="b" (click)="svg.set(pad.toSVG())">Export SVG</button>
          <button type="button" class="b" (click)="png.set(pad.toDataURL('image/png'))">Export PNG</button>
        </div>
        <p class="muted">Empty: {{ empty() }}</p>
        @if (svg()) {
          <p class="muted">SVG: {{ svg().length }} characters, starts with <code>{{ svg().slice(0, 40) }}</code></p>
        }
        @if (png()) {
          <p class="muted">PNG: {{ png().length }} characters</p>
        }
      </div>
    </web-demo>

    <web-demo title="Disabled and read-only" [code]="stateCode">
      <div class="stack">
        <tng-signature-pad [disabled]="true" [height]="110" placeholder="Disabled" />
        <tng-signature-pad [readonly]="true" [height]="110" placeholder="Read-only" />
      </div>
    </web-demo>

    <h2>Accessibility and behaviour</h2>
    <ul>
      <li>Drawing needs a pointer. The Undo and Clear buttons are real buttons in the tab order; set a stored signature back with <code>writeValue</code> (or by assigning the form value).</li>
      <li>A live region announces "Signature started, 1 stroke", "Last stroke removed" and "Signature cleared"; every text is an input and <code>messages</code> replaces the spoken sentences.</li>
      <li>The canvas fills its container (or <code>width</code>) and follows resizes and the device pixel ratio; the drawing scales with it. Pointer capture is released at the end of every stroke, when the pad is disabled and when it is destroyed. Only the first finger draws.</li>
      <li>Without <code>penColor</code> the ink follows <code>--tng-text</code> and redraws when light or dark mode changes. The exported PNG uses the colour at the time of export, so set <code>penColor</code> and <code>backgroundColor</code> explicitly if the image is stored.</li>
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
