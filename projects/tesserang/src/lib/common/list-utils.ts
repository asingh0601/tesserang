/** Reads `field` (dotted path allowed) from `obj`; without a field the object itself is the value. */
export function resolveField(obj: unknown, field: string | null | undefined): unknown {
  if (!field) return obj;
  let cur: unknown = obj;
  for (const part of field.split('.')) {
    if (cur === null || cur === undefined) return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

export function optionLabelOf(o: unknown, optionLabel: string | null | undefined): string {
  let v: unknown;
  if (optionLabel) v = resolveField(o, optionLabel);
  else if (o !== null && typeof o === 'object' && (o as Record<string, unknown>)['label'] !== undefined) v = (o as Record<string, unknown>)['label'];
  else v = o;
  return v === null || v === undefined ? '' : String(v);
}

/** A function that turns an option into the text shown for it. */
export type TngOptionLabelFn = (option: unknown) => string;

/**
 * Label of an option with the `optionLabelFn` / `optionLabelPrefix` rules of the select family: a function wins; otherwise the
 * label read through `optionLabel` is looked up as `<prefix><label>` through `translate` (falling back to the plain label).
 */
export function optionLabelWith(
  o: unknown,
  optionLabel: string | null | undefined,
  fn: TngOptionLabelFn | null | undefined,
  prefix: string | null | undefined,
  translate?: (key: string, fallback: string) => string,
): string {
  if (fn) {
    const r = fn(o);
    return r === null || r === undefined ? '' : String(r);
  }
  const base = optionLabelOf(o, optionLabel);
  return prefix && translate && base ? translate(prefix + base, base) : base;
}

export function optionValueOf(o: unknown, optionValue: string | null | undefined): unknown {
  if (optionValue) return resolveField(o, optionValue);
  if (o !== null && typeof o === 'object' && (o as Record<string, unknown>)['value'] !== undefined) return (o as Record<string, unknown>)['value'];
  return o;
}

export function optionDisabledOf(o: unknown, optionDisabled: string | null | undefined): boolean {
  if (optionDisabled) return !!resolveField(o, optionDisabled);
  if (o !== null && typeof o === 'object') return !!(o as Record<string, unknown>)['disabled'];
  return false;
}

/** Equality for option values: identity, or the same `dataKey` / the same JSON for objects. */
export function valuesEqual(a: unknown, b: unknown, dataKey?: string | null): boolean {
  if (a === b) return true;
  if (a === null || b === null || a === undefined || b === undefined) return false;
  if (typeof a === 'object' && typeof b === 'object') {
    if (dataKey) return resolveField(a, dataKey) === resolveField(b, dataKey);
    try {
      return JSON.stringify(a) === JSON.stringify(b);
    } catch {
      return false;
    }
  }
  return false;
}

/** Scrolls the container (not the page) so that `el` is visible. */
export function scrollIntoContainer(container: HTMLElement | null | undefined, el: HTMLElement | null | undefined): void {
  if (!container || !el) return;
  const top = el.offsetTop;
  const bottom = top + el.offsetHeight;
  if (top < container.scrollTop) container.scrollTop = top;
  else if (bottom > container.scrollTop + container.clientHeight) container.scrollTop = bottom - container.clientHeight;
}
