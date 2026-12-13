// The secondary entry points of the `tesserang` package, shared by the generators (gen-api, gen-llm, gen-playground-scope ...).
// Each heavy component family has its own entry point so an app (or this docs site) that lazy-loads a page only loads the families
// that page uses. The core entry `tesserang` holds the light components, the theme, the shell and the services.
export const FAMILY_ENTRIES = [
  { name: 'editors', description: 'Rich text, Markdown and code editors, file preview, comment editor, changelog.' },
  { name: 'chat', description: 'Chat and AI conversation components (uses tesserang/editors).' },
  { name: 'messaging', description: 'Email, WhatsApp and SMS message builders.' },
  { name: 'data', description: 'Data grid, spreadsheet and import wizard.' },
  { name: 'planning', description: 'Gantt, scheduler and resource timeline.' },
  { name: 'viz', description: 'Charts and visualisations: extra charts, network graph, heatmap, donut, KPI grid, progress rings, mind map.' },
  { name: 'media', description: 'Media player, lightbox and image cropper.' },
  { name: 'files', description: 'File manager.' },
  { name: 'diagrams', description: 'Flow editor and organization chart.' },
  { name: 'geo', description: 'Maps and geographic components.' },
  { name: 'blocks', description: 'Ready-made account blocks and marketing site blocks.' },
  { name: 'payments', description: 'Instant checkout, payment inputs and line items.' },
  { name: 'forms', description: 'Form builder, form wizard and filter builder.' },
];

/** `tesserang/<entry>` import path for a source file path, or `tesserang` for the core entry. */
export function importPathOf(file) {
  const m = /[\\/]projects[\\/]tesserang[\\/]([a-z]+)[\\/]src[\\/]/.exec(file.replace(/\\/g, '/').replace(/\//g, '/'));
  if (!m) return 'tesserang';
  const name = m[1];
  if (name === 'chart' || name === 'captcha') return `tesserang/${name}`;
  return FAMILY_ENTRIES.some((e) => e.name === name) ? `tesserang/${name}` : 'tesserang';
}
