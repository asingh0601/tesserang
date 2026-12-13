import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngColorPicker } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './color-picker-page.en.json';

registerEn('color-picker', en);

@Component({
  imports: [TngColorPicker, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'color-picker.title' | t }}</h1>
    <p class="lead" [tHtml]="'color-picker.lead'"></p>

    <web-demo [title]="'color-picker.demos.popup' | t"[code]="popupCode">
      <tng-color-picker [(ngModel)]="color" [swatches]="presets" ariaLabel="Brand colour" />
      <tng-color-picker [(ngModel)]="color" [showValue]="false" ariaLabel="Brand colour (swatch only)" />
      <tng-color-picker [ngModel]="'#94a3b8'" [disabled]="true" />
      <p class="muted" [tHtml]="'color-picker.demos.value'" [tHtmlParams]="{ value: color() }"></p>
    </web-demo>

    <web-demo [title]="'color-picker.demos.inline' | t"[code]="inlineCode">
      <tng-color-picker [(ngModel)]="inlineColor" [inline]="true" />
      <div [style.background]="inlineColor()" style="width: 6rem; height: 6rem; border-radius: 12px; border: 1px solid var(--tng-border)"></div>
      <p class="muted" [tHtml]="'color-picker.demos.value'" [tHtmlParams]="{ value: inlineColor() }"></p>
    </web-demo>


    <p>{{ 'color-picker.keyboard' | t }}</p>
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
