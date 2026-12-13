/**
 * Adds a `<style>` element once per document. Directives cannot carry component styles, so the few that need
 * CSS (ripple, animate-on-scroll, fluid) register it here. Only `--tng-*` tokens may be used in `css`.
 */
export function tngInjectStyle(doc: Document, id: string, css: string): void {
  if (doc.getElementById(id)) return;
  const el = doc.createElement('style');
  el.id = id;
  el.textContent = css;
  doc.head.appendChild(el);
}

export function tngPrefersReducedMotion(doc: Document): boolean {
  return !!doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}
