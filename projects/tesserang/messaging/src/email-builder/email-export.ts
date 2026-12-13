import {
  TNG_EMAIL_PLATFORMS,
  TngEmailBlock,
  TngEmailDesign,
  TngEmailInline,
  TngEmailMergeTag,
  TngEmailSettings,
  tngBool,
  tngEmailApplySamples,
  tngEmailDefaultSettings,
  tngEmailNormalizeRich,
  tngNum,
  tngStr,
} from './email-model';

/** Options of the HTML and text exporters. */
export interface TngEmailExportOptions {
  /** `keep` leaves merge tags in place for the sending system (default); `sample` replaces tags that have a `sample`. */
  mergeMode?: 'keep' | 'sample';
  /** Merge tags known to the editor (needed for `sample` mode and for custom tag syntaxes in URLs). */
  mergeTags?: readonly TngEmailMergeTag[];
  /** Emit the dark colour rules unconditionally (used by the simulated dark preview). Real exports keep them inside a media query. */
  forceDark?: boolean;
  /** Language of the document (default `en`). */
  lang?: string;
}

// ---------------------------------------------------------------------------------------------------------------------
// Sanitisers
// ---------------------------------------------------------------------------------------------------------------------

/** Escapes text for use in HTML text and in quoted attribute values. */
export function tngEmailEscape(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/`/g, '&#96;');
}

const ALLOWED_SCHEMES = new Set(['http', 'https', 'mailto', 'tel']);
const INVISIBLE = new RegExp("[" + [[0, 32], [0x7f, 0x9f], [0xad, 0xad], [0x200b, 0x200f], [0x2028, 0x2029], [0x2060, 0x2060], [0xfeff, 0xfeff]].map(([a, b]) => String.fromCharCode(a) + "-" + String.fromCharCode(b)).join("") + "]", "g");

/**
 * Returns the URL when it is allowed in an email (`http`, `https`, `mailto`, `tel`, or one that starts with a merge-tag
 * placeholder such as `{{unsubscribe_url}}`), otherwise null. Control characters and spaces are removed first so that
 * tricks like `java\tscript:` do not slip through.
 */
export function tngEmailSafeUrl(url: unknown, tags: readonly TngEmailMergeTag[] = []): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^\{\{[^{}]{1,60}\}\}/.test(trimmed) && !/[<>"'`\u0000-\u001f]/.test(trimmed)) return trimmed;
  for (const t of tags) if (t.value && trimmed.startsWith(t.value) && !/[<>"'`\u0000-\u001f]/.test(trimmed)) return trimmed;
  const cleaned = trimmed.replace(INVISIBLE, '');
  const m = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(cleaned);
  if (!m || !ALLOWED_SCHEMES.has(m[1].toLowerCase())) return null;
  if (/^https?:$/i.test(m[1] + ':') && !/^https?:\/\/[^/\s]+/i.test(cleaned)) return null;
  return cleaned;
}

/** Returns the colour when it is a hex or simple rgb()/rgba() colour (or `transparent`), otherwise the fallback. */
export function tngEmailColor(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const v = value.trim();
  if (/^#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(v)) return v;
  if (v === 'transparent') return v;
  if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(,\s*(0|1|0?\.\d+)\s*)?\)$/.test(v)) return v;
  return fallback;
}

/** Keeps only characters that are safe in a font-family list. */
export function tngEmailFont(value: unknown, fallback: string): string {
  const v = typeof value === 'string' ? value.replace(/"/g, "'").replace(/[^\w\s,'-]/g, '').trim() : '';
  return v || fallback;
}

function align(v: unknown, fallback = 'left'): 'left' | 'center' | 'right' {
  return v === 'center' || v === 'right' || v === 'left' ? v : (fallback as 'left');
}

// ---------------------------------------------------------------------------------------------------------------------
// HTML export
// ---------------------------------------------------------------------------------------------------------------------

interface Ctx {
  s: TngEmailSettings;
  tags: readonly TngEmailMergeTag[];
  sample: boolean;
  /** Width in pixels available to the block being rendered. */
  avail: number;
  /** Class attribute for padded cells (empty inside columns, which keep their own padding on small screens). */
  pc: string;
}

/** Settings with every value coerced to something safe. */
export function tngEmailCleanSettings(raw: Partial<TngEmailSettings> | undefined): TngEmailSettings {
  const d = tngEmailDefaultSettings();
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    width: Math.round(tngNum(r['width'], d.width, 320, 800)),
    background: tngEmailColor(r['background'], d.background),
    contentBackground: tngEmailColor(r['contentBackground'], d.contentBackground),
    fontFamily: tngEmailFont(r['fontFamily'], d.fontFamily),
    textColor: tngEmailColor(r['textColor'], d.textColor),
    linkColor: tngEmailColor(r['linkColor'], d.linkColor),
    preheader: tngStr(r['preheader']),
    title: tngStr(r['title']),
  };
}

const tx = (c: Ctx, text: string): string => tngEmailEscape(c.sample ? tngEmailApplySamples(text, c.tags) : text);
const url = (c: Ctx, u: unknown): string | null => tngEmailSafeUrl(c.sample && typeof u === 'string' ? tngEmailApplySamples(u, c.tags) : u, c.tags);

function pads(b: TngEmailBlock, py = 12, px = 24): { py: number; px: number } {
  return { py: Math.round(tngNum(b.props['paddingY'], py, 0, 80)), px: Math.round(tngNum(b.props['paddingX'], px, 0, 80)) };
}

function pxStyle(py: number, px: number): string {
  return `padding:${py}px ${px}px;`;
}

function renderInline(c: Ctx, r: TngEmailInline): string {
  let html = tx(c, r.text).replace(/\r?\n/g, '<br>');
  if (r.bold) html = `<strong>${html}</strong>`;
  if (r.italic) html = `<em>${html}</em>`;
  if (r.underline) html = `<u>${html}</u>`;
  if (r.href) {
    const href = url(c, r.href);
    if (href) html = `<a href="${tngEmailEscape(href)}" class="tng-dm-link" style="color:${c.s.linkColor};text-decoration:underline;">${html}</a>`;
  }
  return html;
}

function renderRow(inner: string): string {
  return `<tr>${inner}</tr>`;
}

function renderBlock(c: Ctx, b: TngEmailBlock): string {
  const p = b.props;
  const font = `font-family:${c.s.fontFamily};`;
  switch (b.type) {
    case 'heading': {
      const { py, px } = pads(b);
      const level = Math.round(tngNum(p['level'], 1, 1, 3));
      const size = Math.round(tngNum(p['fontSize'], 0, 0, 72)) || [0, 28, 22, 18][level];
      const a = align(p['align']);
      const color = tngEmailColor(p['color'], '') || c.s.textColor;
      const dm = tngEmailColor(p['color'], '') ? '' : ' class="tng-dm-text"';
      return renderRow(
        `<td${c.pc} align="${a}" style="${pxStyle(py, px)}text-align:${a};"><h${level}${dm} style="margin:0;${font}font-size:${size}px;line-height:1.25;font-weight:700;color:${color};text-align:${a};">${tx(c, tngStr(p['text']))}</h${level}></td>`,
      );
    }
    case 'text': {
      const { py, px } = pads(b, 8);
      const a = align(p['align']);
      const size = Math.round(tngNum(p['fontSize'], 16, 10, 40));
      const lh = tngNum(p['lineHeight'], 1.5, 1, 2.5);
      const own = tngEmailColor(p['color'], '');
      const color = own || c.s.textColor;
      const dm = own ? '' : ' class="tng-dm-text"';
      const base = `margin:0 0 12px;${font}font-size:${size}px;line-height:${lh};color:${color};text-align:${a};`;
      const rich = tngEmailNormalizeRich(p['rich']);
      const body = rich
        .map((blk) => {
          if (blk.kind === 'p') return `<p${dm} style="${base}">${blk.items[0].map((r) => renderInline(c, r)).join('')}</p>`;
          const tag = blk.kind;
          return `<${tag}${dm} style="margin:0 0 12px;padding:0 0 0 24px;${font}font-size:${size}px;line-height:${lh};color:${color};text-align:${a};">${blk.items
            .map((it) => `<li style="margin:0 0 4px;">${it.map((r) => renderInline(c, r)).join('')}</li>`)
            .join('')}</${tag}>`;
        })
        .join('');
      return renderRow(`<td${c.pc} align="${a}" style="${pxStyle(py, px)}text-align:${a};">${body || '&nbsp;'}</td>`);
    }
    case 'image': {
      const { py, px } = pads(b, 8);
      const a = align(p['align'], 'center');
      const src = url(c, p['url']);
      if (!src || !/^https?:|^\{\{/i.test(src)) return '';
      const full = Math.max(40, c.avail - 2 * px);
      const w = Math.min(Math.round(tngNum(p['width'], 0, 0, 2000)) || full, full);
      const margin = a === 'center' ? '0 auto' : a === 'right' ? '0 0 0 auto' : '0';
      let img = `<img src="${tngEmailEscape(src)}" alt="${tx(c, tngStr(p['alt']))}" width="${w}" class="tng-fluid" style="display:block;margin:${margin};border:0;outline:none;text-decoration:none;width:100%;max-width:${w}px;height:auto;">`;
      const link = url(c, p['link']);
      if (link) img = `<a href="${tngEmailEscape(link)}" style="text-decoration:none;">${img}</a>`;
      return renderRow(`<td${c.pc} align="${a}" style="${pxStyle(py, px)}">${img}</td>`);
    }
    case 'button': {
      const { py, px } = pads(b);
      const a = align(p['align'], 'center');
      const bg = tngEmailColor(p['background'], '#2563eb');
      const fg = tngEmailColor(p['color'], '#ffffff');
      const radius = Math.round(tngNum(p['radius'], 6, 0, 60));
      const size = Math.round(tngNum(p['fontSize'], 16, 10, 32));
      const full = tngBool(p['fullWidth']);
      const href = url(c, p['url']);
      const label = tx(c, tngStr(p['label']));
      const inner = href
        ? `<a href="${tngEmailEscape(href)}" style="display:${full ? 'block' : 'inline-block'};${font}font-size:${size}px;line-height:1.2;font-weight:700;color:${fg};text-decoration:none;text-align:center;">${label}</a>`
        : `<span style="${font}font-size:${size}px;line-height:1.2;font-weight:700;color:${fg};">${label}</span>`;
      return renderRow(
        `<td${c.pc} align="${a}" style="${pxStyle(py, px)}"><table role="presentation" cellpadding="0" cellspacing="0" border="0"${full ? ' width="100%" style="width:100%;"' : ''}><tr><td align="center" bgcolor="${bg}" style="background-color:${bg};border-radius:${radius}px;padding:12px 24px;">${inner}</td></tr></table></td>`,
      );
    }
    case 'divider': {
      const { py, px } = pads(b);
      const color = tngEmailColor(p['color'], '#e2e8f0');
      const dm = tngEmailColor(p['color'], '') ? '' : ' class="tng-dm-line"';
      const th = Math.round(tngNum(p['thickness'], 1, 1, 12));
      const wp = Math.round(tngNum(p['width'], 100, 10, 100));
      return renderRow(
        `<td${c.pc} align="center" style="${pxStyle(py, px)}"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="${wp}%" style="width:${wp}%;"><tr><td${dm} height="${th}" style="height:${th}px;font-size:0;line-height:0;border-top:${th}px solid ${color};">&nbsp;</td></tr></table></td>`,
      );
    }
    case 'spacer': {
      const h = Math.round(tngNum(p['height'], 24, 4, 200));
      return renderRow(`<td height="${h}" style="height:${h}px;font-size:${h}px;line-height:${h}px;">&nbsp;</td>`);
    }
    case 'columns':
      return renderColumns(c, b);
    case 'social': {
      const { py, px } = pads(b);
      const a = align(p['align'], 'center');
      const size = Math.round(tngNum(p['size'], 32, 20, 64));
      const gap = Math.round(tngNum(p['gap'], 8, 0, 40));
      const mono = p['style'] === 'mono';
      const monoColor = tngEmailColor(p['color'], '#334155');
      const items = Array.isArray(p['items']) ? (p['items'] as unknown[]) : [];
      const cells = items
        .map((raw) => {
          const it = (raw ?? {}) as Record<string, unknown>;
          const plat = TNG_EMAIL_PLATFORMS.find((x) => x.id === it['platform']);
          const href = url(c, it['url']);
          if (!plat || !href) return '';
          const bg = mono ? monoColor : plat.color;
          return `<td style="padding:0 ${Math.floor(gap / 2)}px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="${size}" height="${size}" align="center" valign="middle" bgcolor="${bg}" style="width:${size}px;height:${size}px;background-color:${bg};border-radius:${Math.round(size / 2)}px;"><a href="${tngEmailEscape(href)}" title="${tngEmailEscape(plat.label)}" aria-label="${tngEmailEscape(plat.label)}" style="display:block;${font}font-size:${Math.max(11, Math.round(size * 0.38))}px;line-height:${size}px;font-weight:700;color:#ffffff;text-decoration:none;text-align:center;">${tngEmailEscape(plat.short)}</a></td></tr></table></td>`;
        })
        .join('');
      if (!cells) return '';
      return renderRow(`<td${c.pc} align="${a}" style="${pxStyle(py, px)}"><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="${a}"><tr>${cells}</tr></table></td>`);
    }
    case 'menu': {
      const { py, px } = pads(b);
      const a = align(p['align'], 'center');
      const size = Math.round(tngNum(p['fontSize'], 14, 10, 28));
      const gap = Math.round(tngNum(p['gap'], 16, 0, 60));
      const own = tngEmailColor(p['color'], '');
      const color = own || c.s.linkColor;
      const items = Array.isArray(p['items']) ? (p['items'] as unknown[]) : [];
      const cells = items
        .map((raw) => {
          const it = (raw ?? {}) as Record<string, unknown>;
          const label = tx(c, tngStr(it['label']));
          if (!label) return '';
          const href = url(c, it['url']);
          const inner = href
            ? `<a href="${tngEmailEscape(href)}" style="${font}font-size:${size}px;line-height:1.4;font-weight:600;color:${color};text-decoration:none;">${label}</a>`
            : `<span style="${font}font-size:${size}px;line-height:1.4;color:${color};">${label}</span>`;
          return `<td style="padding:0 ${Math.floor(gap / 2)}px;">${inner}</td>`;
        })
        .join('');
      if (!cells) return '';
      return renderRow(`<td${c.pc} align="${a}" style="${pxStyle(py, px)}"><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="${a}"><tr>${cells}</tr></table></td>`);
    }
    case 'footer': {
      const { py, px } = pads(b, 16);
      const a = align(p['align'], 'center');
      const size = Math.round(tngNum(p['fontSize'], 12, 9, 20));
      const color = tngEmailColor(p['color'], '#64748b');
      const line = `margin:0 0 6px;${font}font-size:${size}px;line-height:1.5;color:${color};text-align:${a};`;
      const parts: string[] = [];
      const legal = tngStr(p['legal']);
      const address = tngStr(p['address']);
      if (legal) parts.push(`<p style="${line}">${tx(c, legal)}</p>`);
      if (address) parts.push(`<p style="${line}">${tx(c, address)}</p>`);
      const label = tngStr(p['unsubscribeLabel']);
      if (label) {
        const href = url(c, p['unsubscribeUrl']);
        parts.push(
          `<p style="${line}">${href ? `<a href="${tngEmailEscape(href)}" style="color:${color};text-decoration:underline;">${tx(c, label)}</a>` : tx(c, label)}</p>`,
        );
      }
      return renderRow(`<td${c.pc} align="${a}" style="${pxStyle(py, px)}text-align:${a};">${parts.join('') || '&nbsp;'}</td>`);
    }
    default:
      return '';
  }
}

function renderColumns(c: Ctx, b: TngEmailBlock): string {
  const { py, px } = pads(b, 8);
  const cols = (b.children ?? []).filter((x) => x.type === 'column').slice(0, 4);
  if (!cols.length) return '';
  const n = cols.length;
  const gap = Math.round(tngNum(b.props['gap'], 16, 0, 60));
  const stack = tngBool(b.props['stack'], true);
  const inner = Math.max(80, c.avail - 2 * px);
  const w = Math.floor(inner / n);
  const half = Math.floor(gap / 2);
  const parts = cols.map((col, i) => {
    const sub: Ctx = { ...c, avail: w - 2 * half, pc: '' };
    const rows = (col.children ?? []).map((x) => renderBlock(sub, x)).join('');
    const style = stack ? `display:inline-block;width:100%;max-width:${w}px;vertical-align:top;` : `display:inline-block;width:${(100 / n).toFixed(2)}%;vertical-align:top;`;
    const open = i === 0 ? `<!--[if mso]><table role="presentation" width="${w * n}" cellpadding="0" cellspacing="0" border="0"><tr><td width="${w}" valign="top"><![endif]-->` : `<!--[if mso]></td><td width="${w}" valign="top"><![endif]-->`;
    return `${open}<div${stack ? ' class="tng-col"' : ''} style="${style}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:0 ${half}px;font-size:16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows || '<tr><td>&nbsp;</td></tr>'}</table></td></tr></table></div>`;
  });
  return renderRow(`<td${c.pc} style="${pxStyle(py, px)}font-size:0;line-height:0;text-align:center;">${parts.join('')}<!--[if mso]></td></tr></table><![endif]--></td>`);
}

/** Approximate size in bytes (UTF-8) of a string. */
export function tngEmailByteSize(text: string): number {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text).length;
  return text.length;
}

/**
 * Turns a design into email-client-safe HTML: table layout, inline styles, `role="presentation"` tables, Outlook
 * conditional comments around widths, a hidden preheader, a small `<style>` block for responsive stacking and dark
 * mode, bulletproof buttons, alt text on every image, escaped text and attributes and an allowlist for URLs.
 */
export function tngEmailToHtml(design: TngEmailDesign, options: TngEmailExportOptions = {}): string {
  const s = tngEmailCleanSettings(design?.settings);
  const sample = options.mergeMode === 'sample';
  const ctx: Ctx = { s, tags: options.mergeTags ?? [], sample, avail: s.width, pc: ' class="tng-pad"' };
  const rows = (Array.isArray(design?.blocks) ? design.blocks : []).map((b) => renderBlock(ctx, b)).join('\n');
  const w = s.width;
  const lang = tngEmailEscape((options.lang ?? 'en').replace(/[^a-zA-Z-]/g, '') || 'en');
  const title = tx(ctx, s.title || s.preheader || 'Email');
  const pre = tx(ctx, s.preheader);
  const dark = `.tng-dm-body{background-color:#0f172a !important}.tng-dm-card{background-color:#1e293b !important}.tng-dm-text{color:#e2e8f0 !important}.tng-dm-link{color:#93c5fd !important}.tng-dm-line{border-top-color:#475569 !important}`;
  const css = [
    'body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}',
    'table,td{mso-table-lspace:0pt;mso-table-rspace:0pt}',
    'img{-ms-interpolation-mode:bicubic}',
    `@media only screen and (max-width:${w + 20}px){.tng-container{width:100% !important}.tng-col{display:block !important;width:100% !important;max-width:100% !important}.tng-fluid{width:100% !important;height:auto !important}.tng-pad{padding-left:16px !important;padding-right:16px !important}}`,
    options.forceDark ? dark : `@media (prefers-color-scheme:dark){${dark}}`,
  ].join('\n');
  const preheader = pre
    ? `<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:${s.background};mso-hide:all;">${pre}${'&#847;&zwnj;&nbsp;'.repeat(24)}</div>\n`
    : '';
  return `<!DOCTYPE html>
<html lang="${lang}" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${title}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>
${css}
</style>
</head>
<body class="tng-dm-body" style="margin:0;padding:0;background-color:${s.background};">
${preheader}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="tng-dm-body" bgcolor="${s.background}" style="background-color:${s.background};">
<tr><td align="center" style="padding:24px 8px;">
<!--[if mso]><table role="presentation" width="${w}" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td width="${w}"><![endif]-->
<table role="presentation" class="tng-container tng-dm-card" width="${w}" cellpadding="0" cellspacing="0" border="0" bgcolor="${s.contentBackground}" style="width:100%;max-width:${w}px;background-color:${s.contentBackground};">
${rows}
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>`;
}

// ---------------------------------------------------------------------------------------------------------------------
// Plain text export
// ---------------------------------------------------------------------------------------------------------------------

function inlineText(c: Ctx, runs: TngEmailInline[]): string {
  return runs
    .map((r) => {
      const t = c.sample ? tngEmailApplySamples(r.text, c.tags) : r.text;
      const href = r.href ? url(c, r.href) : null;
      return href && href !== t && !t.includes(href) ? `${t} (${href})` : t;
    })
    .join('');
}

function textBlock(c: Ctx, b: TngEmailBlock, out: string[]): void {
  const p = b.props;
  const t = (v: unknown) => {
    const s = tngStr(v);
    return c.sample ? tngEmailApplySamples(s, c.tags) : s;
  };
  switch (b.type) {
    case 'heading': {
      const text = t(p['text']).trim();
      if (text) out.push(tngNum(p['level'], 1) <= 1 ? text.toUpperCase() : text);
      break;
    }
    case 'text':
      for (const blk of tngEmailNormalizeRich(p['rich'])) {
        if (blk.kind === 'p') {
          const s = inlineText(c, blk.items[0]).trim();
          if (s) out.push(s);
        } else {
          out.push(blk.items.map((it, i) => `${blk.kind === 'ul' ? '-' : `${i + 1}.`} ${inlineText(c, it)}`).join('\n'));
        }
      }
      break;
    case 'image': {
      const alt = t(p['alt']).trim();
      const link = url(c, p['link']);
      if (alt) out.push(link ? `[${alt}] ${link}` : `[${alt}]`);
      break;
    }
    case 'button': {
      const label = t(p['label']).trim();
      const href = url(c, p['url']);
      if (label) out.push(href ? `${label}: ${href}` : label);
      break;
    }
    case 'divider':
      out.push('----------------------------------------');
      break;
    case 'columns':
      for (const col of b.children ?? []) for (const x of col.children ?? []) textBlock(c, x, out);
      break;
    case 'social': {
      const items = Array.isArray(p['items']) ? (p['items'] as unknown[]) : [];
      const lines = items
        .map((raw) => {
          const it = (raw ?? {}) as Record<string, unknown>;
          const plat = TNG_EMAIL_PLATFORMS.find((x) => x.id === it['platform']);
          const href = url(c, it['url']);
          return plat && href ? `${plat.label}: ${href}` : '';
        })
        .filter(Boolean);
      if (lines.length) out.push(lines.join('\n'));
      break;
    }
    case 'menu': {
      const items = Array.isArray(p['items']) ? (p['items'] as unknown[]) : [];
      const lines = items
        .map((raw) => {
          const it = (raw ?? {}) as Record<string, unknown>;
          const label = t(it['label']).trim();
          const href = url(c, it['url']);
          return label ? (href ? `${label}: ${href}` : label) : '';
        })
        .filter(Boolean);
      if (lines.length) out.push(lines.join('\n'));
      break;
    }
    case 'footer': {
      const lines = [t(p['legal']).trim(), t(p['address']).trim()].filter(Boolean);
      const label = t(p['unsubscribeLabel']).trim();
      const href = url(c, p['unsubscribeUrl']);
      if (label) lines.push(href ? `${label}: ${href}` : label);
      if (lines.length) out.push(lines.join('\n'));
      break;
    }
    default:
      break;
  }
}

/** Turns a design into a plain-text alternative (blocks separated by a blank line, links written out). */
export function tngEmailToText(design: TngEmailDesign, options: TngEmailExportOptions = {}): string {
  const s = tngEmailCleanSettings(design?.settings);
  const ctx: Ctx = { s, tags: options.mergeTags ?? [], sample: options.mergeMode === 'sample', avail: s.width, pc: '' };
  const out: string[] = [];
  for (const b of Array.isArray(design?.blocks) ? design.blocks : []) textBlock(ctx, b, out);
  return out.join('\n\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}
