import { computed, Directive, input } from '@angular/core';
import { parsePageBreak } from './print-report-math';

/**
 * Controls where a block may be split when printed: `tngPageBreak="before"` starts a new page at the element,
 * `"after"` starts one after it, `"avoid-inside"` keeps it on one page when it fits. Combine with spaces
 * (`"before avoid-inside"`); an empty value means `before`.
 *
 * @example
 * ```html
 * <section tngPageBreak="before avoid-inside">...</section>
 * ```
 */
@Directive({
  selector: '[tngPageBreak]',
  host: {
    '[attr.data-tng-pb]': 'tokens()',
    '[style.break-before]': "kinds().before ? 'page' : null",
    '[style.page-break-before]': "kinds().before ? 'always' : null",
    '[style.break-after]': "kinds().after ? 'page' : null",
    '[style.page-break-after]': "kinds().after ? 'always' : null",
    '[style.break-inside]': "kinds().avoid ? 'avoid' : null",
    '[style.page-break-inside]': "kinds().avoid ? 'avoid' : null",
  },
})
export class TngPageBreak {
  /** Which break to make: `before`, `after`, `avoid-inside`, or several separated by spaces. */
  readonly tngPageBreak = input<string>('');

  protected readonly kinds = computed(() => parsePageBreak(this.tngPageBreak()));
  protected readonly tokens = computed(() => {
    const k = this.kinds();
    return [k.before && 'before', k.after && 'after', k.avoid && 'avoid'].filter(Boolean).join(' ');
  });
}
