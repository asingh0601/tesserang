import { DOCUMENT } from '@angular/common';
import { Directive, inject, OnInit } from '@angular/core';
import { tngInjectStyle } from '../common/inject-style';

const CSS = `
.tng-fluid-scope { display: block; width: 100%; }
.tng-fluid-scope :is(.tng-inputtext, .tng-input-number, .tng-select, .tng-datepicker-host, .tng-password,
  .tng-input-mask, .tng-chips, .tng-autocomplete, .tng-multiselect, .tng-cascade-select, .tng-tree-select,
  .tng-textarea, .tng-slider, .tng-editor, .tng-input-otp) { width: 100%; box-sizing: border-box; }
.tng-fluid-scope :is(input.tng-inputtext, textarea.tng-textarea) { display: block; }`;

/**
 * Makes the tng form controls inside it full width. Use it as an element or on any container:
 *
 *     <tng-fluid>
 *       <input tngInputText />
 *       <tng-select ... />
 *     </tng-fluid>
 *
 *     <form tngFluid>...</form>
 *
 * @example
 * ```html
 * <tng-fluid>
 *   <input tngInputText />
 *   <input tngInputText />
 * </tng-fluid>
 * ```
 */
@Directive({ selector: 'tng-fluid, [tngFluid]', host: { class: 'tng-fluid-scope' } })
export class TngFluid implements OnInit {
  private readonly doc = inject(DOCUMENT);

  ngOnInit(): void {
    tngInjectStyle(this.doc, 'tng-fluid-style', CSS);
  }
}
