import { TestBed } from '@angular/core/testing';
import {
  TESSERA_BRAND_PATHS,
  TESSERA_EXTRA_LINE_PATHS,
  TESSERA_ICON_ALIASES,
  TESSERA_ICON_PATHS,
  TESSERA_SOLID_PATHS,
  tngIconAlias,
} from '../../../../tesserang-icons/src/public-api';
import { TngIconRegistry, tngIconSetFromPaths, tngParseIconBody } from './icon-registry';

/** Bootstrap Icons names of the GoEzLaw site (404) and Font Awesome names (56), from the consolidated request, section 4. */
const SITE_BI = `
activity archive arrow-down arrow-left arrow-right arrow-up arrow-up-right award bell bookmark briefcase bug building camera check-circle
chevron-down chevron-left chevron-right chevron-up circle clipboard clock compass copy cpu credit-card database dot download eye flag folder
gift globe grid hash heart image inbox key laptop layers list lock mic moon paperclip pause percent phone pie-chart plus plus-circle power
save search send shield shuffle sliders square star sun table tag terminal trash type unlock upload x x-circle arrow-clockwise
arrow-counterclockwise arrow-repeat arrows-fullscreen arrows-move box-arrow-in-right box-arrow-right box-seam camera-video check-lg
clock-history dash dash-lg fullscreen-exit plus-lg slash-circle text-center text-left text-right three-dots trash3 x-lg 1-circle 2-circle
3-circle 4-circle 5-circle 6-circle alarm arrow-down-left arrow-down-right arrow-left-right arrow-right-circle arrow-up-circle
arrow-up-circle-fill at bank bank2 bar-chart bell-fill bell-slash box-arrow-in-down-left box-arrow-up box-arrow-up-right briefcase-fill
broadcast bug-fill building-add building-fill building-gear building-lock buildings buildings-fill calculator calculator-fill calendar-check
calendar-event calendar-plus calendar-x calendar2-check calendar2-event card-text caret-down-fill cart cash-coin cash-stack chat chat-dots
chat-dots-fill chat-left-text chat-left-text-fill check-circle-fill check-square-fill check2-all check2-square chevron-double-down
chevron-double-left chevron-double-right chevron-double-up circle-half clipboard-check clipboard-data clipboard2-check clipboard2-pulse
cloud-arrow-up cloud-check cloud-download cloud-slash cloud-upload cloud-upload-fill code-slash coin credit-card-2-front cup-hot cup-straw
currency-dollar dash-circle database-down database-exclamation database-gear diagram-3 display door-open easel2 envelope envelope-at
envelope-check envelope-exclamation envelope-fill envelope-open envelope-paper envelope-slash envelope-x exclamation-circle
exclamation-circle-fill exclamation-diamond exclamation-lg exclamation-triangle exclamation-triangle-fill eye-fill eye-slash file-earmark
file-earmark-arrow-down file-earmark-arrow-down-fill file-earmark-arrow-up file-earmark-check file-earmark-check-fill file-earmark-excel
file-earmark-fill file-earmark-image file-earmark-lock2 file-earmark-lock2-fill file-earmark-medical file-earmark-pdf file-earmark-pdf-fill
file-earmark-play file-earmark-plus file-earmark-richtext file-earmark-ruled file-earmark-spreadsheet file-earmark-text
file-earmark-text-fill file-earmark-word file-earmark-word-fill file-earmark-x files fingerprint fire flag-fill folder-plus folder-symlink
folder-x folder2 folder2-open funnel gear gear-fill gem gender-female gender-male geo-alt geo-alt-fill gift-fill globe2 graph-up
graph-up-arrow grip-vertical hammer hand-index hand-thumbs-down hand-thumbs-up hand-thumbs-up-fill hdd-network hdd-rack hdd-stack headset
heart-fill heart-half heart-pulse heartbreak heartbreak-fill hourglass-bottom hourglass-split house house-door house-gear house-heart houses
images info-circle intersect journal-bookmark journal-check journal-plus journal-text journal-x kanban key-fill life-preserver
lightning-charge lightning-charge-fill lightning-fill link-45deg list-check list-ol list-ul lock-fill magic mailbox map map-fill megaphone
mic-fill p-circle patch-check patch-check-fill pause-circle pause-circle-fill pencil pencil-fill pencil-square people people-fill person
person-badge person-bounding-box person-check person-circle person-dash person-fill person-gear person-lines-fill person-lock person-plus
person-vcard person-video3 person-workspace person-x pin-angle pin-angle-fill pin-map play-circle plug printer puzzle qr-code qr-code-scan
question-circle receipt receipt-cutoff reply robot rocket-takeoff rss safe send-check send-exclamation shield-check shield-exclamation
shield-fill-check shield-fill-x shield-lock shield-lock-fill shield-x shop signpost-2 signpost-split sort-down sort-up speedometer2
star-fill sticky stop-circle stopwatch tag-fill tags telephone telephone-fill ticket-perforated ticket-perforated-fill toggles translate
trash-fill truck ui-checks umbrella wallet2 wifi-off window-stack wrench-adjustable x-circle-fill archive-fill arrow-down-up
arrow-return-left arrow-right-short arrows-angle-contract arrows-angle-expand arrows-collapse arrows-expand bag-check bar-chart-line
bookmarks-fill box box-arrow-left calendar2-week calendar3 car-front chat-left-quote-fill chat-square-text chat-text check2 check2-circle
circle-fill clipboard2 file-earmark-person floppy2-fill gear-wide-connected globe-americas layout-three-columns moon-stars person-fill-up
phone-flip play-fill plus-circle-fill question-lg shield-shaded slash-circle-fill sliders2 stars stop-fill trash3-fill whatsapp
`.split(/\s+/).filter(Boolean);
const SITE_FA = `
flag x bell book briefcase building circle credit-card gift key server sliders star terminal users chart-line clock-rotate-left comments
file-lines paper-plane trash-can building-columns bullhorn calculator calendar-check coins display envelope envelope-open-text
file-circle-check fingerprint gauge gavel handshake headset heart-crack house house-circle-check id-badge language life-ring money-bill
network-wired passport scale-balanced scroll store tags umbrella umbrella-beach user-tie users-viewfinder comment-sms microchip microphone
toggle-on
`.split(/\s+/).filter(Boolean);
const ARG_COUNT: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };
const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/;

/** Reads an SVG path and returns the end points of its segments, or throws on anything that is not a well formed path. */
function endPoints(d: string): [number, number][] {
  const points: [number, number][] = [];
  let i = 0;
  let cmd = '';
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  const skip = () => {
    while (i < d.length && /[\s,]/.test(d[i])) i++;
  };
  const num = (): number => {
    skip();
    const m = NUMBER.exec(d.slice(i));
    if (!m) throw new Error(`number expected at ${i} in ${d}`);
    i += m[0].length;
    return parseFloat(m[0]);
  };
  const flag = (): number => {
    skip();
    const c = d[i];
    if (c !== '0' && c !== '1') throw new Error(`arc flag expected at ${i} in ${d}`);
    i++;
    return Number(c);
  };
  skip();
  if (!/^[Mm]/.test(d.slice(i))) throw new Error('a path starts with M');
  while (i < d.length) {
    skip();
    if (i >= d.length) break;
    if (/[A-Za-z]/.test(d[i])) {
      cmd = d[i++];
      if (!(cmd.toLowerCase() in ARG_COUNT)) throw new Error(`unknown command ${cmd}`);
      if (cmd.toLowerCase() === 'z') {
        x = sx;
        y = sy;
        continue;
      }
    } else if (!cmd || cmd.toLowerCase() === 'z') {
      throw new Error(`number without a command at ${i} in ${d}`);
    }
    const rel = cmd === cmd.toLowerCase();
    const k = cmd.toLowerCase();
    const a: number[] = [];
    if (k === 'a') {
      a.push(num(), num(), num(), flag(), flag(), num(), num());
    } else {
      for (let n = 0; n < ARG_COUNT[k]; n++) a.push(num());
    }
    let nx = x;
    let ny = y;
    if (k === 'h') nx = rel ? x + a[0] : a[0];
    else if (k === 'v') ny = rel ? y + a[0] : a[0];
    else {
      nx = rel ? x + a[a.length - 2] : a[a.length - 2];
      ny = rel ? y + a[a.length - 1] : a[a.length - 1];
    }
    x = nx;
    y = ny;
    if (k === 'm') {
      sx = x;
      sy = y;
      cmd = rel ? 'l' : 'L';
    }
    points.push([x, y]);
  }
  return points;
}

const SETS = {
  core: TESSERA_ICON_PATHS,
  'extra line': TESSERA_EXTRA_LINE_PATHS,
  solid: TESSERA_SOLID_PATHS,
  brand: TESSERA_BRAND_PATHS,
} as const;

describe('the TesseraNG icon pack (original glyphs)', () => {
  for (const [label, set] of Object.entries(SETS)) {
    it(`every ${label} glyph is a well formed path that stays on the 24 grid`, () => {
      for (const [name, d] of Object.entries(set)) {
        expect(name, 'names are lower case with dashes').toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
        let points: [number, number][] = [];
        expect(() => (points = endPoints(d)), name).not.toThrow();
        expect(points.length, name).toBeGreaterThan(0);
        for (const [px, py] of points) {
          expect(px, `${name} x`).toBeGreaterThanOrEqual(-0.5);
          expect(px, `${name} x`).toBeLessThanOrEqual(24.5);
          expect(py, `${name} y`).toBeGreaterThanOrEqual(-0.5);
          expect(py, `${name} y`).toBeLessThanOrEqual(24.5);
        }
      }
    });
  }

  it('has no name twice across the four lists, solid names end in -fill and brand names start with brand-', () => {
    const seen = new Map<string, string>();
    for (const [label, set] of Object.entries(SETS)) {
      for (const name of Object.keys(set)) {
        expect(seen.has(name), `${name} is in ${seen.get(name)} and ${label}`).toBe(false);
        seen.set(name, label);
      }
    }
    for (const name of Object.keys(TESSERA_SOLID_PATHS)) expect(name.endsWith('-fill'), name).toBe(true);
    for (const name of Object.keys(TESSERA_BRAND_PATHS)) expect(name.startsWith('brand-'), name).toBe(true);
    for (const name of Object.keys(TESSERA_EXTRA_LINE_PATHS)) expect(name.endsWith('-fill') || name.startsWith('brand-'), name).toBe(false);
  });

  it('draws a solid glyph as filled shapes and a line glyph as a stroked path through the icon parser', () => {
    const solid = tngParseIconBody(`<path fill="currentColor" fill-rule="evenodd" d="${TESSERA_SOLID_PATHS['lock-fill']}"/>`);
    expect(solid[0].attrs['fill-rule']).toBe('evenodd');
    expect(solid[0].attrs['d']).toBe(TESSERA_SOLID_PATHS['lock-fill']);
    const registry = TestBed.inject(TngIconRegistry);
    registry.add(tngIconSetFromPaths(TESSERA_EXTRA_LINE_PATHS, undefined, 'tng-test-extra'));
    expect(registry.resolve('tng-test-extra:buildings')?.viewBox).toBe('0 0 24 24');
  });
});

describe('Bootstrap Icons and Font Awesome aliases', () => {
  const known = new Set(Object.values(SETS).flatMap((s) => Object.keys(s)));

  it('every alias points at a glyph the pack has and never at its own name', () => {
    for (const [family, table] of Object.entries(TESSERA_ICON_ALIASES)) {
      for (const [from, to] of Object.entries(table as Record<string, string>)) {
        expect(known.has(to), `${family}: ${from} -> ${to}`).toBe(true);
        expect(from, `${family}: ${from}`).not.toBe(to);
      }
    }
  });

  it('covers every Bootstrap Icons and Font Awesome name that the GoEzLaw site uses', () => {
    const missing = [
      ...SITE_BI.filter((n) => !known.has(tngIconAlias(`bi:${n}`))).map((n) => `bi:${n}`),
      ...SITE_FA.filter((n) => !known.has(tngIconAlias(`fa6-solid:${n}`))).map((n) => `fa:${n}`),
    ];
    expect(missing).toEqual([]);
  });

  it('maps the brand names of Font Awesome and Bootstrap to the TesseraNG marks', () => {
    expect(tngIconAlias('fa6-brands:cc-visa')).toBe('brand-visa');
    expect(tngIconAlias('fa-brands fa-cc-mastercard')).toBe('brand-mastercard');
    expect(tngIconAlias('fa6-brands:x')).toBe('brand-x');
    expect(tngIconAlias('fa6-solid:x')).toBe('x');
    expect(tngIconAlias('bi:whatsapp')).toBe('brand-whatsapp');
    expect(tngIconAlias('bi bi-envelope-fill')).toBe('mail-fill');
    expect(tngIconAlias('fa-solid fa-scale-balanced')).toBe('scale');
  });

  it('has a solid twin for the common names a page asks for with filled', () => {
    for (const n of ['bell', 'check-circle', 'x-circle', 'alert-circle', 'alert-triangle', 'lock', 'star', 'heart', 'trash', 'home', 'user', 'users', 'mail', 'map-pin', 'shield', 'thumbs-up', 'tag', 'flag']) {
      expect(known.has(`${n}-fill`) || known.has(`${n === 'alert-circle' ? 'alert-circle' : n}-fill`), n).toBe(true);
    }
  });
});
