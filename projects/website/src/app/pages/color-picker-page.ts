import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngColorPicker } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngColorPicker, FormsModule, DemoBlock],
  template: `
    <h1>Colour picker</h1>
    <p class="lead">
      Pick a colour from a saturation and brightness area, a hue slider, or by typing hex or RGB values. The model is a
      hex string (<code>#rrggbb</code>), so it works with <code>ngModel</code> and reactive forms.
    </p>

    <web-demo title="Popup" [code]="popupCode">
      <tng-color-picker [(ngModel)]="color" [swatches]="presets" ariaLabel="Brand colour" />
      <tng-color-picker [(ngModel)]="color" [showValue]="false" ariaLabel="Brand colour (swatch only)" />
      <tng-color-picker [ngModel]="'#94a3b8'" [disabled]="true" />
      <p class="muted">Value: <code>{{ color() }}</code></p>
    </web-demo>

    <web-demo title="Inline" [code]="inlineCode">
      <tng-color-picker [(ngModel)]="inlineColor" [inline]="true" />
      <div [style.background]="inlineColor()" style="width: 6rem; height: 6rem; border-radius: 12px; border: 1px solid var(--tng-border)"></div>
      <p class="muted">Value: <code>{{ inlineColor() }}</code></p>
    </web-demo>


    <p>Keyboard: arrows move the thumb in the area (Shift for bigger steps); arrows, Home and End move the hue slider; Escape closes the popup.</p>
  `,
})
export class ColorPickerPage {
  protected readonly color = signal('#0369a1');
  protected readonly inlineColor = signal('#16a34a');
  protected readonly presets = ['#dc2626', '#d97706', '#16a34a', '#0369a1', '#7c3aed', '#0f172a'];

  protected readonly popupCode = `<tng-color-picker [(ngModel)]="color" [swatches]="presets" ariaLabel="Brand colour" />
<tng-color-picker [(ngModel)]="color" [showValue]="false" />`;
  protected readonly inlineCode = `<tng-color-picker [(ngModel)]="color" [inline]="true" />`;
}
