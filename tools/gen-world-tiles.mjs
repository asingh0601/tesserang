// Generates projects/tesserang/src/lib/geo/tile-maps-world.ts: one tile per sovereign country on a 42 x 22 grid.
// Each country is placed at its approximate centre point (latitude, longitude, rounded by hand); countries that land on a
// taken cell move to the nearest free one, biggest countries first so they stay where they belong.
// Names come from the phone table, so the two stay in step. Run:  node tools/gen-world-tiles.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const COLS = 42;
const ROWS = 22;
const LAT_TOP = 82;
const LAT_BOTTOM = -56;

// ISO2, latitude, longitude, size class (3 large, 2 medium, 1 small)
const DATA = `
RU 61 95 3|CA 58 -100 3|US 39 -98 3|CN 35 103 3|BR -10 -53 3|AU -25 134 3|IN 22 79 3|AR -35 -65 3|KZ 48 67 3|DZ 28 3 3|CD -3 23 3|SA 24 45 3|MX 23 -102 3
ID -2 118 3|LY 27 17 3|IR 32 54 3|MN 46 105 3|PE -10 -75 3|TD 15 19 3|NE 17 9 3|AO -12 18 3|ML 17 -4 3|ZA -29 24 3|CO 4 -73 3|ET 8 39 3|BO -17 -65 3
MR 20 -10 3|EG 27 30 3|TZ -6 35 3|NG 10 8 3|VE 7 -66 3|NA -22 17 3|MZ -18 35 3|PK 30 70 3|TR 39 35 3|CL -33 -71 3|ZM -14 28 3|MM 21 96 3|AF 34 66 3
SS 7 30 2|SO 5 46 2|CF 6 21 2|SD 15 30 2|UA 49 32 2|MG -19 47 2|BW -22 24 2|KE 0 38 2|FR 46 2 2|YE 15 48 2|TH 15 101 2|ES 40 -4 2|TM 39 59 2
CM 6 12 2|PG -6 144 2|SE 62 15 2|UZ 41 64 2|MA 32 -6 2|IQ 33 44 2|PY -23 -58 2|ZW -19 30 2|JP 36 138 2|DE 51 10 2|CG -1 15 2|FI 64 26 2|VN 16 107 2
MY 4 102 2|NO 62 9 2|CI 7 -5 2|PL 52 19 2|OM 21 57 2|IT 42 12 2|PH 12 122 2|EC -1 -78 2|BF 12 -2 2|NZ -41 173 2|GA -1 12 2|GN 10 -11 2|GB 54 -2 2
UG 1 32 2|GH 8 -1 2|RO 46 25 2|LA 19 103 2|GY 5 -59 2|BY 53 28 2|KG 41 75 2|SN 14 -14 2|SY 35 38 2|KH 12 105 2|UY -33 -56 2|SR 4 -56 2|TN 34 9 2
BD 24 90 2|NP 28 84 2|TJ 39 71 2|GR 39 22 2|NI 13 -85 2|KP 40 127 2|MW -13 34 2|ER 15 39 2|BJ 9 2 2|HN 15 -87 2|LR 6 -9 2|BG 43 25 2|CU 22 -79 2
GT 15 -90 2|IS 65 -18 2|KR 36 128 2|HU 47 20 2|PT 39 -8 2|JO 31 36 2|AZ 40 48 2|AT 47 14 2|AE 24 54 2|CZ 50 15 2|PA 9 -80 2|SL 8 -12 2|IE 53 -8 2
GE 42 43 2|LK 7 81 2|LT 55 24 2|LV 57 25 2|TG 8 1 2|HR 45 16 2|BA 44 18 2|CR 10 -84 2|SK 49 19 2|DO 19 -70 2|EE 59 25 2|DK 56 10 2|NL 52 5 2
CH 47 8 2|BT 27 90 2|GW 12 -15 2|MD 47 29 2|BE 51 5 2|LS -29 28 2|AM 40 45 2|AL 41 20 2|SB -9 160 2|GQ 2 10 2|BI -3 30 2|HT 19 -72 2|RW -2 30 2
MK 41 22 2|DJ 12 43 1|BZ 17 -88 1|SV 14 -89 1|IL 31 35 1|SI 46 15 1|NC -21 165 1|FJ -18 178 1|KW 29 48 1|SZ -26 31 1|TL -9 126 1|BS 25 -77 1
ME 43 19 1|VU -16 167 1|QA 25 51 1|GM 13 -15 1|JM 18 -77 1|LB 34 36 1|CY 35 33 1|PS 32 35 1|BN 4 114 1|TT 11 -61 1|CV 16 -24 1|WS -14 -172 1
LU 50 6 1|KM -12 44 1|MU -20 57 1|FO 62 -7 1|ST 0 7 1|TO -21 -175 1|DM 15 -61 1|FM 7 158 1|PW 7 134 1|BH 26 50 1|KI 1 173 1|SC -5 55 1
AD 42 1.5 1|AG 17 -61 1|BB 13 -59 1|GD 12 -61 1|LC 14 -61 1|VC 13 -61 1|KN 17 -62 1|LI 47 9 1|MT 36 14 1|MV 4 73 1|MH 7 171 1|MC 43 7 1|NR -0.5 167 1
SM 44 12 1|SG 1 104 1|TV -8 178 1|VA 42 12 1|RS 44 21 2|XK 42.5 21 1|TW 24 121 1|HK 22 114 1|MO 22 113 1|GL 72 -40 3|PR 18 -66 1|PF -17 -149 1|GU 13 144 1|RE -21 55 1
`.trim();

const phone = readFileSync('projects/tesserang/src/lib/phone-input/phone-data.ts', 'utf8');
const names = new Map([...phone.matchAll(/^([A-Z]{2})\|([^|]+)\|/gm)].map((m) => [m[1], m[2]]));
const OVERRIDE = { XK: 'Kosovo', PS: 'Palestine', TW: 'Taiwan', HK: 'Hong Kong', MO: 'Macao', MM: 'Myanmar', CD: 'DR Congo', CG: 'Republic of Congo', KP: 'North Korea', KR: 'South Korea', VA: 'Vatican City', FM: 'Micronesia', CV: 'Cape Verde', TL: 'Timor-Leste', SZ: 'Eswatini', MK: 'North Macedonia' };

const items = DATA.split(/\||\n/).map((s) => s.trim()).filter(Boolean).map((s) => {
  const [id, lat, lon, size] = s.split(' ');
  return { id, lat: +lat, lon: +lon, size: +size };
});
const seen = new Set();
for (const it of items) {
  if (seen.has(it.id)) throw new Error(`duplicate ${it.id}`);
  seen.add(it.id);
  it.name = OVERRIDE[it.id] ?? names.get(it.id);
  if (!it.name) throw new Error(`no name for ${it.id}`);
}

const taken = new Map();
const key = (c, r) => `${c},${r}`;
const out = [];
const order = [...items].sort((a, b) => b.size - a.size);
for (const it of order) {
  const c0 = Math.min(COLS - 1, Math.max(0, Math.floor(((it.lon + 180) / 360) * COLS)));
  const r0 = Math.min(ROWS - 1, Math.max(0, Math.floor(((LAT_TOP - it.lat) / (LAT_TOP - LAT_BOTTOM)) * ROWS)));
  let best = null;
  for (let d = 0; d < 12 && !best; d++) {
    let bestDist = Infinity;
    for (let dr = -d; dr <= d; dr++) {
      for (let dc = -d; dc <= d; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== d) continue;
        const c = c0 + dc;
        const r = r0 + dr;
        if (c < 0 || c >= COLS || r < 0 || r >= ROWS || taken.has(key(c, r))) continue;
        const dist = dc * dc * 0.6 + dr * dr; // moving sideways costs a little less: tiles are wider than the real map
        if (dist < bestDist) {
          bestDist = dist;
          best = { c, r };
        }
      }
    }
  }
  if (!best) throw new Error(`no free cell for ${it.id}`);
  taken.set(key(best.c, best.r), it.id);
  out.push({ ...it, col: best.c, row: best.r });
}
out.sort((a, b) => a.row - b.row || a.col - b.col);

// trim empty columns and rows at the edges
const minC = Math.min(...out.map((o) => o.col));
const minR = Math.min(...out.map((o) => o.row));
const lines = [];
for (let i = 0; i < out.length; i += 3) {
  lines.push('  ' + out.slice(i, i + 3).map((o) => `t('${o.id}', '${o.name.replace(/'/g, "\\'")}', ${o.col - minC}, ${o.row - minR}),`).join(' '));
}
const file = `import { TngTile } from './tile-maps';

// Generated by tools/gen-world-tiles.mjs from approximate country centre points. Do not edit by hand.
const t = (id: string, name: string, col: number, row: number): TngTile => ({ id, name, col, row });

/**
 * ${out.length} countries and territories, one tile each, on a ${Math.max(...out.map((o) => o.col)) - minC + 1} by ${Math.max(...out.map((o) => o.row)) - minR + 1} grid placed roughly where they sit on a world map
 * (crowded regions such as Europe and the Caribbean are spread out so every tile stays visible). Ids are ISO 3166-1 alpha-2 codes.
 * Abstract layout written for this library: it contains no map data and no borders.
 */
export const TNG_WORLD_TILE_MAP_FULL: readonly TngTile[] = [
${lines.join('\n')}
];
`;
writeFileSync('projects/tesserang/src/lib/geo/tile-maps-world.ts', file, 'utf8');
console.log(`${out.length} tiles; grid ${Math.max(...out.map((o) => o.col)) - minC + 1} x ${Math.max(...out.map((o) => o.row)) - minR + 1}`);
