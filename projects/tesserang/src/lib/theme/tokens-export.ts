// Design token export. The table below mirrors tokens.scss (a spec keeps the two in step) and is the single
// source for every export format. This file has no imports so tools/export-tokens.mjs can load it as is.

/** Output formats of `tngExportTokens`. */
export type TngTokenFormat = 'w3c' | 'tokens-studio' | 'css' | 'scss' | 'tailwind';

/** Which colour modes an export contains. */
export type TngTokenMode = 'both' | 'light' | 'dark';

/** Options of `tngExportTokens`. */
export interface TngTokenExportOptions {
  /** Colour modes to include (default `both`). */
  mode?: TngTokenMode;
  /** A brand colour (plain hex) that replaces the default brand scale, like `TngTheme.setBrand`. */
  brand?: string | null;
  /** Corner radius in px that replaces the default (the small radius follows as radius minus 2). */
  radius?: number | null;
  /** Extra overrides by token name without prefix, e.g. `{ 'brand-600': '#7c3aed' }`. They apply to both modes. */
  overrides?: Record<string, string>;
  /** Variable prefix without dashes (default `tng`). Only affects the css, scss and tailwind output. */
  prefix?: string;
}

/** One token as stored in the table. */
export interface TngTokenDef {
  /** Name without the `--tng-` prefix. */
  name: string;
  /** Dotted path used by the structured formats. */
  path: string;
  /** DTCG type. */
  type: 'color' | 'dimension' | 'fontFamily' | 'duration';
  /** Light value, exactly as in the stylesheet. */
  light: string;
  /** Dark value when it differs from light. */
  dark?: string;
}

/** The token table (light values and the dark overrides). */
export const TNG_TOKENS: readonly TngTokenDef[] = [
  { name: 'brand-50', path: 'color.brand.50', type: 'color', light: '#f0f9ff' },
  { name: 'brand-100', path: 'color.brand.100', type: 'color', light: '#e0f2fe' },
  { name: 'brand-300', path: 'color.brand.300', type: 'color', light: '#7dd3fc' },
  { name: 'brand-500', path: 'color.brand.500', type: 'color', light: '#0ea5e9' },
  { name: 'brand-600', path: 'color.brand.600', type: 'color', light: '#0369a1' },
  { name: 'brand-700', path: 'color.brand.700', type: 'color', light: '#075985' },
  { name: 'bg', path: 'color.bg', type: 'color', light: '#ffffff', dark: '#0a1220' },
  { name: 'surface', path: 'color.surface', type: 'color', light: '#ffffff', dark: '#101a2c' },
  { name: 'surface-raised', path: 'color.surface-raised', type: 'color', light: '#f5f8fc', dark: '#152238' },
  { name: 'border', path: 'color.border', type: 'color', light: 'rgba(15, 23, 42, 0.14)', dark: 'rgba(255, 255, 255, 0.1)' },
  { name: 'border-strong', path: 'color.border-strong', type: 'color', light: 'rgba(15, 23, 42, 0.32)', dark: 'rgba(255, 255, 255, 0.3)' },
  { name: 'text', path: 'color.text', type: 'color', light: '#0f172a', dark: '#e6edf6' },
  { name: 'text-muted', path: 'color.text-muted', type: 'color', light: '#435167', dark: '#b3c1d3' },
  { name: 'text-subtle', path: 'color.text-subtle', type: 'color', light: '#64748b', dark: '#8b9bb0' },
  { name: 'border-subtle', path: 'color.border-subtle', type: 'color', light: 'rgba(15, 23, 42, 0.08)', dark: 'rgba(255, 255, 255, 0.06)' },
  { name: 'primary', path: 'color.primary', type: 'color', light: 'var(--tng-brand-600)', dark: 'var(--tng-brand-500)' },
  { name: 'primary-hover', path: 'color.primary-hover', type: 'color', light: 'var(--tng-brand-700)', dark: 'var(--tng-brand-300)' },
  { name: 'on-primary', path: 'color.on-primary', type: 'color', light: '#ffffff', dark: '#031a2b' },
  {
    name: 'focus-ring',
    path: 'color.focus-ring',
    type: 'color',
    light: 'color-mix(in srgb, var(--tng-brand-500) 45%, transparent)',
    dark: 'color-mix(in srgb, var(--tng-brand-300) 40%, transparent)',
  },
  { name: 'danger', path: 'color.danger', type: 'color', light: '#dc2626' },
  { name: 'success', path: 'color.success', type: 'color', light: '#16a34a' },
  { name: 'warning', path: 'color.warning', type: 'color', light: '#d97706' },
  { name: 'info', path: 'color.info', type: 'color', light: '#0284c7', dark: '#38bdf8' },
  { name: 'primary-subtle', path: 'color.primary-subtle', type: 'color', light: 'color-mix(in srgb, var(--tng-primary) 12%, var(--tng-surface))' },
  { name: 'primary-border', path: 'color.primary-border', type: 'color', light: 'color-mix(in srgb, var(--tng-primary) 32%, var(--tng-surface))' },
  { name: 'primary-emphasis', path: 'color.primary-emphasis', type: 'color', light: 'color-mix(in srgb, var(--tng-primary) 70%, black)', dark: 'color-mix(in srgb, var(--tng-primary) 60%, white)' },
  { name: 'success-subtle', path: 'color.success-subtle', type: 'color', light: 'color-mix(in srgb, var(--tng-success) 12%, var(--tng-surface))' },
  { name: 'success-border', path: 'color.success-border', type: 'color', light: 'color-mix(in srgb, var(--tng-success) 32%, var(--tng-surface))' },
  { name: 'success-emphasis', path: 'color.success-emphasis', type: 'color', light: 'color-mix(in srgb, var(--tng-success) 70%, black)', dark: 'color-mix(in srgb, var(--tng-success) 60%, white)' },
  { name: 'warning-subtle', path: 'color.warning-subtle', type: 'color', light: 'color-mix(in srgb, var(--tng-warning) 12%, var(--tng-surface))' },
  { name: 'warning-border', path: 'color.warning-border', type: 'color', light: 'color-mix(in srgb, var(--tng-warning) 32%, var(--tng-surface))' },
  { name: 'warning-emphasis', path: 'color.warning-emphasis', type: 'color', light: 'color-mix(in srgb, var(--tng-warning) 70%, black)', dark: 'color-mix(in srgb, var(--tng-warning) 60%, white)' },
  { name: 'danger-subtle', path: 'color.danger-subtle', type: 'color', light: 'color-mix(in srgb, var(--tng-danger) 12%, var(--tng-surface))' },
  { name: 'danger-border', path: 'color.danger-border', type: 'color', light: 'color-mix(in srgb, var(--tng-danger) 32%, var(--tng-surface))' },
  { name: 'danger-emphasis', path: 'color.danger-emphasis', type: 'color', light: 'color-mix(in srgb, var(--tng-danger) 70%, black)', dark: 'color-mix(in srgb, var(--tng-danger) 60%, white)' },
  { name: 'info-subtle', path: 'color.info-subtle', type: 'color', light: 'color-mix(in srgb, var(--tng-info) 12%, var(--tng-surface))' },
  { name: 'info-border', path: 'color.info-border', type: 'color', light: 'color-mix(in srgb, var(--tng-info) 32%, var(--tng-surface))' },
  { name: 'info-emphasis', path: 'color.info-emphasis', type: 'color', light: 'color-mix(in srgb, var(--tng-info) 70%, black)', dark: 'color-mix(in srgb, var(--tng-info) 60%, white)' },
  { name: 'space-0', path: 'size.space-0', type: 'dimension', light: '0' },
  { name: 'space-1', path: 'size.space-1', type: 'dimension', light: '0.25rem' },
  { name: 'space-2', path: 'size.space-2', type: 'dimension', light: '0.5rem' },
  { name: 'space-3', path: 'size.space-3', type: 'dimension', light: '1rem' },
  { name: 'space-4', path: 'size.space-4', type: 'dimension', light: '1.5rem' },
  { name: 'space-5', path: 'size.space-5', type: 'dimension', light: '3rem' },
  { name: 'shadow-color', path: 'color.shadow', type: 'color', light: 'rgba(15, 23, 42, 0.14)', dark: 'rgba(0, 0, 0, 0.5)' },
  { name: 'radius', path: 'size.radius', type: 'dimension', light: '8px' },
  { name: 'radius-sm', path: 'size.radius-sm', type: 'dimension', light: '6px' },
  { name: 'font', path: 'font.family', type: 'fontFamily', light: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
  { name: 'font-size', path: 'font.size', type: 'dimension', light: '0.9375rem' },
  { name: 'control-height', path: 'size.control-height', type: 'dimension', light: '2.5rem' },
  { name: 'transition', path: 'motion.transition', type: 'duration', light: '140ms ease' },
  { name: 'header-height', path: 'size.header-height', type: 'dimension', light: '3.5rem' },
  { name: 'sidebar-width', path: 'size.sidebar-width', type: 'dimension', light: '16rem' },
  { name: 'sidebar-collapsed-width', path: 'size.sidebar-collapsed-width', type: 'dimension', light: '4rem' },
];

/** The brand scale tokens for one brand colour (shared by `TngTheme.setBrand` and the exporters). */
export function tngBrandTokens(color: string): Record<string, string> {
  return {
    'brand-300': `color-mix(in srgb, ${color} 40%, white)`,
    'brand-500': color,
    'brand-600': color,
    'brand-700': `color-mix(in srgb, ${color} 80%, black)`,
  };
}

type Rgba = [number, number, number, number];

function parseColor(value: string, lookup: (name: string) => string | undefined, depth = 0): Rgba | null {
  const v = value.trim().toLowerCase();
  if (depth > 8) return null;
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(v);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join('') : hex[1];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
  }
  if (v === 'white') return [255, 255, 255, 1];
  if (v === 'black') return [0, 0, 0, 1];
  if (v === 'transparent') return [0, 0, 0, 0];
  const rgba = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+))?\s*\)$/.exec(v);
  if (rgba) return [+rgba[1], +rgba[2], +rgba[3], rgba[4] === undefined ? 1 : +rgba[4]];
  const ref = /^var\(--tng-([a-z0-9-]+)\)$/.exec(v);
  if (ref) {
    const target = lookup(ref[1]);
    return target === undefined ? null : parseColor(target, lookup, depth + 1);
  }
  const mix = /^color-mix\(\s*in srgb\s*,\s*(.+?)\s+([\d.]+)%\s*,\s*(.+?)\s*\)$/.exec(v);
  if (mix) {
    const a = parseColor(mix[1], lookup, depth + 1);
    const b = parseColor(mix[3], lookup, depth + 1);
    if (!a || !b) return null;
    const p = +mix[2] / 100;
    if (b[3] === 0) return [a[0], a[1], a[2], a[3] * p]; // mixing with transparent keeps the colour and scales the alpha
    return [0, 1, 2].map((i) => a[i] * p + b[i] * (1 - p)).concat(a[3] * p + b[3] * (1 - p)) as Rgba;
  }
  return null;
}

function formatColor([r, g, b, a]: Rgba): string {
  const to = (n: number) => Math.round(Math.min(255, Math.max(0, n)));
  if (a >= 0.9995) return '#' + [r, g, b].map((n) => to(n).toString(16).padStart(2, '0')).join('');
  return `rgba(${to(r)}, ${to(g)}, ${to(b)}, ${Math.round(a * 100) / 100})`;
}

/** One resolved token per mode, ready to print. */
export interface TngResolvedToken {
  def: TngTokenDef;
  /** Value as written in the stylesheet (may be a var() or color-mix()). */
  raw: Record<'light' | 'dark', string>;
  /** Literal value: colours resolved to hex or rgba. */
  literal: Record<'light' | 'dark', string>;
  /** Token path this one points at when it is a plain `var(--tng-x)`, else null. */
  alias: Record<'light' | 'dark', string | null>;
  /** True when the dark value differs from the light value. */
  differs: boolean;
}

/** Applies the options and resolves every token for both modes. */
export function tngResolveTokens(options: TngTokenExportOptions = {}): TngResolvedToken[] {
  const overrides: Record<string, string> = {};
  if (options.brand && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(options.brand)) Object.assign(overrides, tngBrandTokens(options.brand));
  if (typeof options.radius === 'number' && Number.isFinite(options.radius) && options.radius >= 0) {
    overrides['radius'] = `${options.radius}px`;
    overrides['radius-sm'] = `${Math.max(0, options.radius - 2)}px`;
  }
  Object.assign(overrides, options.overrides ?? {});

  const rawOf = (def: TngTokenDef, mode: 'light' | 'dark'): string => {
    if (overrides[def.name] !== undefined) return overrides[def.name];
    return mode === 'dark' ? (def.dark ?? def.light) : def.light;
  };
  const byName = new Map(TNG_TOKENS.map((d) => [d.name, d]));
  return TNG_TOKENS.map((def) => {
    const raw = { light: rawOf(def, 'light'), dark: rawOf(def, 'dark') };
    const out = { def, raw, literal: { ...raw }, alias: { light: null, dark: null } as TngResolvedToken['alias'], differs: raw.light !== raw.dark };
    for (const mode of ['light', 'dark'] as const) {
      const lookup = (n: string) => (byName.has(n) ? rawOf(byName.get(n)!, mode) : undefined);
      const ref = /^var\(--tng-([a-z0-9-]+)\)$/.exec(raw[mode]);
      if (ref && byName.has(ref[1])) out.alias[mode] = byName.get(ref[1])!.path;
      if (def.type === 'color') {
        const c = parseColor(raw[mode], lookup);
        if (c) out.literal[mode] = formatColor(c);
      }
    }
    return out;
  });
}

function setPath(root: Record<string, unknown>, path: string, leaf: unknown): void {
  const parts = path.split('.');
  let node = root;
  for (const part of parts.slice(0, -1)) node = (node[part] ??= {}) as Record<string, unknown>;
  node[parts[parts.length - 1]] = leaf;
}

function dtcgValue(t: TngResolvedToken, mode: 'light' | 'dark'): string | string[] {
  const alias = t.alias[mode];
  if (alias) return `{${alias}}`;
  const v = t.literal[mode];
  if (t.def.type === 'fontFamily') return v.split(',').map((s) => s.trim().replace(/^'(.*)'$/, '$1'));
  if (t.def.type === 'duration') return v.split(/\s+/)[0]; // the easing is dropped: DTCG durations carry no curve here
  return v;
}

function w3c(tokens: TngResolvedToken[], mode: TngTokenMode): string {
  const root: Record<string, unknown> = {};
  const first = mode === 'dark' ? 'dark' : 'light';
  for (const t of tokens) {
    const leaf: Record<string, unknown> = { $type: t.def.type, $value: dtcgValue(t, first) };
    if (mode === 'both' && t.differs) leaf['$extensions'] = { mode: { dark: dtcgValue(t, 'dark') } };
    setPath(root, t.def.path, leaf);
  }
  return JSON.stringify({ $description: 'Tesserang design tokens (W3C Design Tokens format)', ...root }, null, 2) + '\n';
}

const STUDIO_TYPE: Record<TngTokenDef['type'], string> = { color: 'color', dimension: 'sizing', fontFamily: 'fontFamilies', duration: 'other' };

function studio(tokens: TngResolvedToken[], mode: TngTokenMode): string {
  const sets: Record<string, unknown> = {};
  const modes: ('light' | 'dark')[] = mode === 'both' ? ['light', 'dark'] : [mode];
  for (const m of modes) {
    const set: Record<string, unknown> = {};
    for (const t of tokens) {
      if (m === 'dark' && !t.differs && mode === 'both') continue; // the dark set only holds what changes
      const type = t.def.path.startsWith('size.radius') ? 'borderRadius' : STUDIO_TYPE[t.def.type];
      const value = t.alias[m] ? `{${t.alias[m]}}` : t.literal[m];
      setPath(set, t.def.path, { value, type });
    }
    sets[m] = set;
  }
  const themes = modes.map((m) => ({
    id: m,
    name: m === 'light' ? 'Light' : 'Dark',
    selectedTokenSets: m === 'dark' && mode === 'both' ? { light: 'source', dark: 'enabled' } : { [m]: 'enabled' },
  }));
  return JSON.stringify({ ...sets, $themes: themes, $metadata: { tokenSetOrder: modes } }, null, 2) + '\n';
}

function cssLines(tokens: TngResolvedToken[], mode: 'light' | 'dark', onlyChanged: boolean, prefix: string): string {
  return tokens
    .filter((t) => !onlyChanged || t.differs)
    .map((t) => `  --${prefix}-${t.def.name}: ${t.raw[mode].replace(/var\(--tng-/g, `var(--${prefix}-`)};`)
    .join('\n');
}

function css(tokens: TngResolvedToken[], mode: TngTokenMode, prefix: string): string {
  const out: string[] = [];
  if (mode !== 'dark') out.push(`:root {\n${cssLines(tokens, 'light', false, prefix)}\n}`);
  if (mode === 'dark') out.push(`:root {\n${cssLines(tokens, 'dark', false, prefix)}\n}`);
  if (mode === 'both') out.push(`:root[data-${prefix}-mode='dark'] {\n${cssLines(tokens, 'dark', true, prefix)}\n}`);
  return out.join('\n\n') + '\n';
}

function scssLines(tokens: TngResolvedToken[], name: (n: string) => string): string {
  return tokens.map((t) => `${name(t.def.name)}: ${t.raw.light.replace(/var\(--tng-([a-z0-9-]+)\)/g, (_m, n: string) => name(n))};`).join('\n');
}

function scss(tokens: TngResolvedToken[], mode: TngTokenMode, prefix: string): string {
  const light = (n: string) => `$${prefix}-${n}`;
  const dark = (n: string) => `$${prefix}-dark-${n}`;
  const out: string[] = [];
  if (mode !== 'dark') out.push(`// Light\n${scssLines(tokens, light)}`);
  if (mode !== 'light') {
    // dark variables are complete: tokens that do not change point at the light variable
    const lines = tokens.map((t) => {
      if (!t.differs) return `${dark(t.def.name)}: ${mode === 'dark' ? t.raw.dark : light(t.def.name)};`;
      return `${dark(t.def.name)}: ${t.raw.dark.replace(/var\(--tng-([a-z0-9-]+)\)/g, (_m, n: string) => dark(n))};`;
    });
    out.push(`// Dark\n${lines.join('\n')}`);
  }
  return out.join('\n\n') + '\n';
}

function tailwind(tokens: TngResolvedToken[], mode: TngTokenMode, prefix: string): string {
  const useVars = mode === 'both';
  const colors: Record<string, string> = {};
  const radius: Record<string, string> = {};
  const spacing: Record<string, string> = {};
  const font: Record<string, string[]> = {};
  const m: 'light' | 'dark' = mode === 'dark' ? 'dark' : 'light';
  for (const t of tokens) {
    const value = useVars ? `var(--${prefix}-${t.def.name})` : t.literal[m];
    if (t.def.type === 'color') colors[t.def.name] = value;
    else if (t.def.path.startsWith('size.radius')) radius[t.def.name === 'radius' ? 'DEFAULT' : 'sm'] = value;
    else if (t.def.type === 'dimension' && t.def.path.startsWith('size.')) spacing[t.def.name] = value;
    else if (t.def.type === 'fontFamily') font['sans'] = useVars ? [value] : t.literal[m].split(',').map((s) => s.trim());
  }
  const theme = { extend: { colors: { [prefix]: colors }, borderRadius: radius, spacing, fontFamily: font } };
  const note = useVars
    ? `// Values are CSS variables: include the css export (or tesserang.css) and light and dark switch with data-${prefix}-mode.\n`
    : `// Literal ${m} values. Export the other mode separately if you need it.\n`;
  return `${note}/** @type {import('tailwindcss').Config['theme']} */\nmodule.exports = ${JSON.stringify(theme, null, 2)};\n`;
}

/** File extension and MIME type of each format, for downloads. */
export const TNG_TOKEN_FILES: Record<TngTokenFormat, { name: string; mime: string; label: string }> = {
  w3c: { name: 'tesserang.tokens.json', mime: 'application/json', label: 'W3C Design Tokens' },
  'tokens-studio': { name: 'tesserang.tokens-studio.json', mime: 'application/json', label: 'Tokens Studio / Figma Variables' },
  css: { name: 'tesserang.tokens.css', mime: 'text/css', label: 'CSS custom properties' },
  scss: { name: 'tesserang.tokens.scss', mime: 'text/plain', label: 'SCSS variables' },
  tailwind: { name: 'tesserang.tailwind.theme.js', mime: 'text/javascript', label: 'Tailwind theme extension' },
};

/**
 * Exports the design tokens as text in one of five formats, for light, dark or both modes.
 *
 * - `w3c`: W3C Design Tokens JSON (`$type`, `$value`); with both modes the dark value of a changed token sits in `$extensions.mode.dark`.
 * - `tokens-studio`: sets `light` and `dark` plus `$themes`, which Tokens Studio reads and Figma Variables import.
 * - `css`: `:root` custom properties and a dark block under `data-tng-mode='dark'`.
 * - `scss`: `$tng-*` variables and `$tng-dark-*` variables.
 * - `tailwind`: a `theme.extend` object (CSS variables when both modes, literal values for a single mode).
 */
export function tngExportTokens(format: TngTokenFormat, options: TngTokenExportOptions = {}): string {
  const mode = options.mode ?? 'both';
  const prefix = /^[a-z][a-z0-9]*$/.test(options.prefix ?? '') ? (options.prefix as string) : 'tng';
  const tokens = tngResolveTokens(options);
  switch (format) {
    case 'w3c':
      return w3c(tokens, mode);
    case 'tokens-studio':
      return studio(tokens, mode);
    case 'css':
      return css(tokens, mode, prefix);
    case 'scss':
      return scss(tokens, mode, prefix);
    case 'tailwind':
      return tailwind(tokens, mode, prefix);
  }
}
