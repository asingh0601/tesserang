import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngFieldset, TngInplace, TngInputText } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './fieldset-inplace-page.en.json';

registerEn('fieldset-inplace', en);

@Component({
  imports: [TngFieldset, TngInplace, TngInputText, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'fieldset-inplace.title' | t }}</h1>
    <p class="lead">{{ 'fieldset-inplace.lead' | t }}</p>

    <web-demo [title]="'fieldset-inplace.fieldset.title' | t" [code]="fieldsetCode">
      <div style="display: grid; gap: 1rem; max-width: 30rem">
        <tng-fieldset [legend]="'fieldset-inplace.fieldset.account' | t">
          <p style="margin: 0.75rem 0 0">{{ 'fieldset-inplace.fieldset.plain' | t }}</p>
        </tng-fieldset>
        <tng-fieldset [legend]="'fieldset-inplace.fieldset.advanced' | t" [toggleable]="true" [(collapsed)]="collapsed">
          <p style="margin: 0.75rem 0 0" [tHtml]="'fieldset-inplace.fieldset.toggleable'" [tHtmlParams]="{ state: (collapsed() ? 'fieldset-inplace.fieldset.collapsed' : 'fieldset-inplace.fieldset.open') | t }"></p>
        </tng-fieldset>
        <tng-fieldset [legend]="'fieldset-inplace.fieldset.collapsedAtStart' | t" [toggleable]="true" [collapsed]="true">
          <p style="margin: 0.75rem 0 0">{{ 'fieldset-inplace.fieldset.hidden' | t }}</p>
        </tng-fieldset>
      </div>
    </web-demo>

    <web-demo [title]="'fieldset-inplace.inplace.title' | t" [code]="inplaceCode">
      <tng-inplace [(active)]="editing" [closable]="true" [ariaLabel]="'fieldset-inplace.inplace.ariaLabel' | t">
        <span display>{{ title() }} <small class="muted">{{ 'fieldset-inplace.inplace.clickToEdit' | t }}</small></span>
        <input content tngInputText type="text" [value]="title()" (input)="title.set($any($event.target).value)" (keydown.enter)="editing.set(false)" />
      </tng-inplace>
      <p class="muted">{{ 'fieldset-inplace.inplace.hint' | t }}</p>
    </web-demo>


  `,
})
export class FieldsetInplacePage {
  protected readonly collapsed = signal(false);
  protected readonly editing = signal(false);
  protected readonly title = signal('Quarterly report');

  protected readonly fieldsetCode = `<tng-fieldset legend="Advanced options" [toggleable]="true" [(collapsed)]="collapsed">
  Content here
</tng-fieldset>`;
  protected readonly inplaceCode = `<tng-inplace [(active)]="editing" [closable]="true">
  <span display>{{ title }}</span>
  <input content tngInputText [(ngModel)]="title" />
</tng-inplace>`;
}
