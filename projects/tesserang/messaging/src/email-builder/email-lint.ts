import { tngEmailByteSize, tngEmailCleanSettings, tngEmailSafeUrl, tngEmailToHtml } from './email-export';
import { TngEmailBlock, TngEmailDesign, TngEmailMergeTag, tngEmailNormalizeRich, tngEmailRichText, tngNum, tngStr } from './email-model';

/** Codes of the checks the linter runs. */
export type TngEmailLintCode =
  | 'image-alt'
  | 'image-width'
  | 'image-url'
  | 'button-contrast'
  | 'link-url'
  | 'empty-block'
  | 'size'
  | 'no-footer';

/** One finding of the linter. */
export interface TngEmailLintIssue {
  /** Stable id (`code` plus block id) usable as a list key. */
  id: string;
  /** Which check produced it. */
  code: TngEmailLintCode;
  /** Id of the block to select when the finding is clicked; absent for whole-email findings. */
  blockId?: string;
  /** Human readable text (English). Apps can map `code` to their own text. */
  message: string;
}

/** Options of {@link tngEmailLint}. */
export interface TngEmailLintOptions {
  /** Merge tags that count as valid URLs when a URL starts with them. */
  mergeTags?: readonly TngEmailMergeTag[];
  /** HTML size, in bytes, above which a warning is raised (Gmail clips messages near 102 KB). Default 100000. */
  maxBytes?: number;
}

/** Parses `#rgb`, `#rrggbb` or `rgb(...)` to [r, g, b]; null when it is not an opaque colour. */
export function tngEmailParseColor(value: string): [number, number, number] | null {
  const v = value.trim();
  let m = /^#([0-9a-f]{3})$/i.exec(v);
  if (m) return [...m[1]].map((h) => parseInt(h + h, 16)) as [number, number, number];
  m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(v);
  if (m) return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
  m = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i.exec(v);
  if (m) return [Math.min(255, +m[1]), Math.min(255, +m[2]), Math.min(255, +m[3])];
  return null;
}

/** WCAG contrast ratio of two colours (1 to 21), or null when one of them cannot be read. */
export function tngEmailContrast(foreground: string, background: string): number | null {
  const a = tngEmailParseColor(foreground);
  const b = tngEmailParseColor(background);
  if (!a || !b) return null;
  const lum = ([r, g, bl]: [number, number, number]) => {
    const f = (c: number) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bl);
  };
  const l1 = lum(a);
  const l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** Checks a design for common email problems. */
export function tngEmailLint(design: TngEmailDesign, options: TngEmailLintOptions = {}): TngEmailLintIssue[] {
  const tags = options.mergeTags ?? [];
  const out: TngEmailLintIssue[] = [];
  const add = (code: TngEmailLintCode, message: string, blockId?: string, suffix = '') =>
    out.push({ id: `${code}:${blockId ?? 'email'}${suffix}`, code, message, blockId });
  const bad = (u: unknown) => tngEmailSafeUrl(u, tags) === null;
  const blocks = Array.isArray(design?.blocks) ? design.blocks : [];
  let footer = false;

  const visit = (b: TngEmailBlock) => {
    const p = b.props ?? {};
    switch (b.type) {
      case 'heading':
        if (!tngStr(p['text']).trim()) add('empty-block', 'Heading is empty.', b.id);
        break;
      case 'text': {
        const rich = tngEmailNormalizeRich(p['rich']);
        if (!tngEmailRichText(rich).trim()) add('empty-block', 'Text block is empty.', b.id);
        let n = 0;
        for (const r of rich) for (const it of r.items) for (const run of it) if (run.href !== undefined && bad(run.href)) n++;
        if (n) add('link-url', n === 1 ? 'A link in the text has no valid URL.' : `${n} links in the text have no valid URL.`, b.id);
        break;
      }
      case 'image':
        if (bad(p['url'])) add('image-url', 'Image has no valid URL.', b.id);
        if (!tngStr(p['alt']).trim()) add('image-alt', 'Image has no alt text.', b.id);
        if (!tngNum(p['width'], 0, 0, 5000)) add('image-width', 'Image has no width set; it will fill the available width.', b.id);
        if (tngStr(p['link']).trim() && bad(p['link'])) add('link-url', 'The image link is not a valid URL.', b.id);
        break;
      case 'button': {
        if (!tngStr(p['label']).trim()) add('empty-block', 'Button has no label.', b.id);
        if (bad(p['url'])) add('link-url', 'Button has no valid URL.', b.id);
        const ratio = tngEmailContrast(tngStr(p['color'], '#ffffff'), tngStr(p['background'], '#2563eb'));
        if (ratio !== null && ratio < 4.5) add('button-contrast', `Button text contrast is ${ratio.toFixed(1)}:1; aim for at least 4.5:1.`, b.id);
        break;
      }
      case 'columns': {
        const cols = b.children ?? [];
        if (!cols.some((c) => (c.children?.length ?? 0) > 0)) add('empty-block', 'Columns block has no content.', b.id);
        for (const c of cols) for (const x of c.children ?? []) visit(x);
        break;
      }
      case 'social': {
        const items = Array.isArray(p['items']) ? (p['items'] as Record<string, unknown>[]) : [];
        if (!items.length) add('empty-block', 'Social block has no icons.', b.id);
        else if (items.some((i) => bad(i?.['url']))) add('link-url', 'A social icon has no valid URL.', b.id);
        break;
      }
      case 'menu': {
        const items = Array.isArray(p['items']) ? (p['items'] as Record<string, unknown>[]) : [];
        if (!items.length) add('empty-block', 'Menu has no links.', b.id);
        else if (items.some((i) => bad(i?.['url']))) add('link-url', 'A menu link has no valid URL.', b.id);
        break;
      }
      case 'footer':
        footer = true;
        if (!tngStr(p['address']).trim() && !tngStr(p['legal']).trim() && !tngStr(p['unsubscribeLabel']).trim()) add('empty-block', 'Footer is empty.', b.id);
        if (tngStr(p['unsubscribeLabel']).trim() && bad(p['unsubscribeUrl'])) add('link-url', 'The unsubscribe link has no valid URL.', b.id);
        else if (!tngStr(p['unsubscribeLabel']).trim()) add('no-footer', 'The footer has no unsubscribe link.', b.id);
        break;
      default:
        break;
    }
  };
  blocks.forEach(visit);

  if (!footer) add('no-footer', 'Add a footer block with an unsubscribe link and your address.');
  const max = options.maxBytes ?? 100_000;
  const bytes = tngEmailByteSize(tngEmailToHtml({ settings: tngEmailCleanSettings(design?.settings), blocks }));
  if (bytes > max) add('size', `The HTML is about ${Math.round(bytes / 1000)} KB; Gmail clips messages larger than about 102 KB.`);
  return out;
}
