import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * Every docs page is prerendered to its own HTML file at build time (so search engines and social cards see the real title,
 * description and content). Pages that only make sense in a browser are rendered on the client instead.
 */
export const serverRoutes: ServerRoute[] = [
  // the playground page renders its shell here; it compiles the visitor's code only in the browser
  { path: 'playground', renderMode: RenderMode.Prerender },
  // an unknown address is answered by the 404 page in the browser; it must not be indexed
  { path: '**', renderMode: RenderMode.Prerender },
];
