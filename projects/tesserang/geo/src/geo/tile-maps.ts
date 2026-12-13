/** Small built-in tile-grid maps: abstract layouts (one square per region) written for this library, no map data. */

/** One square of a tile map. */
export interface TngTile {
  /** Region id (state postal code or ISO 3166 alpha-2 country code). */
  id: string;
  /** Region name. */
  name: string;
  /** Column of the grid, from 0. */
  col: number;
  /** Row of the grid, from 0. */
  row: number;
}

const t = (id: string, name: string, col: number, row: number): TngTile => ({ id, name, col, row });

/** The 50 US states and the District of Columbia, one tile each, on a 12 by 8 grid. */
export const TNG_US_TILE_MAP: readonly TngTile[] = [
  t('AK', 'Alaska', 0, 0), t('ME', 'Maine', 11, 0),
  t('WI', 'Wisconsin', 5, 1), t('VT', 'Vermont', 9, 1), t('NH', 'New Hampshire', 10, 1),
  t('WA', 'Washington', 0, 2), t('ID', 'Idaho', 1, 2), t('MT', 'Montana', 2, 2), t('ND', 'North Dakota', 3, 2), t('MN', 'Minnesota', 4, 2),
  t('IL', 'Illinois', 5, 2), t('MI', 'Michigan', 6, 2), t('NY', 'New York', 9, 2), t('MA', 'Massachusetts', 10, 2), t('RI', 'Rhode Island', 11, 2),
  t('OR', 'Oregon', 0, 3), t('NV', 'Nevada', 1, 3), t('WY', 'Wyoming', 2, 3), t('SD', 'South Dakota', 3, 3), t('IA', 'Iowa', 4, 3),
  t('IN', 'Indiana', 5, 3), t('OH', 'Ohio', 6, 3), t('PA', 'Pennsylvania', 8, 3), t('NJ', 'New Jersey', 9, 3), t('CT', 'Connecticut', 10, 3),
  t('CA', 'California', 0, 4), t('UT', 'Utah', 1, 4), t('CO', 'Colorado', 2, 4), t('NE', 'Nebraska', 3, 4), t('MO', 'Missouri', 4, 4),
  t('KY', 'Kentucky', 5, 4), t('WV', 'West Virginia', 6, 4), t('VA', 'Virginia', 7, 4), t('MD', 'Maryland', 8, 4), t('DE', 'Delaware', 9, 4),
  t('AZ', 'Arizona', 1, 5), t('NM', 'New Mexico', 2, 5), t('KS', 'Kansas', 3, 5), t('AR', 'Arkansas', 4, 5), t('TN', 'Tennessee', 5, 5),
  t('NC', 'North Carolina', 6, 5), t('SC', 'South Carolina', 7, 5), t('DC', 'District of Columbia', 8, 5),
  t('OK', 'Oklahoma', 3, 6), t('LA', 'Louisiana', 4, 6), t('MS', 'Mississippi', 5, 6), t('AL', 'Alabama', 6, 6), t('GA', 'Georgia', 7, 6),
  t('HI', 'Hawaii', 0, 7), t('TX', 'Texas', 3, 7), t('FL', 'Florida', 8, 7),
];

/** About 45 major countries on a 12 by 7 grid, placed roughly where they sit on a world map. */
export const TNG_WORLD_TILE_MAP: readonly TngTile[] = [
  t('CA', 'Canada', 1, 0), t('GL', 'Greenland', 3, 0), t('NO', 'Norway', 5, 0), t('SE', 'Sweden', 6, 0), t('RU', 'Russia', 8, 0),
  t('US', 'United States', 1, 1), t('IE', 'Ireland', 3, 1), t('GB', 'United Kingdom', 4, 1), t('DE', 'Germany', 5, 1), t('PL', 'Poland', 6, 1),
  t('UA', 'Ukraine', 7, 1), t('KZ', 'Kazakhstan', 8, 1), t('CN', 'China', 9, 1), t('KR', 'South Korea', 10, 1), t('JP', 'Japan', 11, 1),
  t('MX', 'Mexico', 1, 2), t('ES', 'Spain', 3, 2), t('FR', 'France', 4, 2), t('IT', 'Italy', 5, 2), t('TR', 'Turkey', 6, 2),
  t('IR', 'Iran', 7, 2), t('PK', 'Pakistan', 8, 2), t('IN', 'India', 9, 2), t('TH', 'Thailand', 10, 2), t('PH', 'Philippines', 11, 2),
  t('CU', 'Cuba', 2, 3), t('MA', 'Morocco', 3, 3), t('DZ', 'Algeria', 4, 3), t('LY', 'Libya', 5, 3), t('EG', 'Egypt', 6, 3),
  t('SA', 'Saudi Arabia', 7, 3), t('AE', 'United Arab Emirates', 8, 3), t('VN', 'Vietnam', 10, 3),
  t('CO', 'Colombia', 2, 4), t('NG', 'Nigeria', 4, 4), t('CD', 'DR Congo', 5, 4), t('KE', 'Kenya', 7, 4), t('MY', 'Malaysia', 10, 4),
  t('PE', 'Peru', 2, 5), t('BR', 'Brazil', 3, 5), t('AO', 'Angola', 5, 5), t('TZ', 'Tanzania', 6, 5), t('ID', 'Indonesia', 10, 5),
  t('AR', 'Argentina', 3, 6), t('ZA', 'South Africa', 5, 6), t('AU', 'Australia', 10, 6), t('NZ', 'New Zealand', 11, 6),
];

/** Size of a tile map in columns and rows. */
export function tileMapSize(tiles: ReadonlyArray<TngTile>): { cols: number; rows: number } {
  let cols = 0;
  let rows = 0;
  for (const x of tiles) {
    cols = Math.max(cols, x.col + 1);
    rows = Math.max(rows, x.row + 1);
  }
  return { cols, rows };
}

/** Ids that share a grid cell with another tile or repeat an id; an empty list means the layout is valid. */
export function tileMapProblems(tiles: ReadonlyArray<TngTile>): string[] {
  const cells = new Map<string, string>();
  const ids = new Set<string>();
  const out: string[] = [];
  for (const x of tiles) {
    const key = `${x.col},${x.row}`;
    const other = cells.get(key);
    if (other) out.push(`${x.id} and ${other} share cell ${key}`);
    cells.set(key, x.id);
    if (ids.has(x.id)) out.push(`${x.id} appears twice`);
    ids.add(x.id);
  }
  return out;
}
