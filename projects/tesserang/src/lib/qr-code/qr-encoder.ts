/**
 * A clean-room QR Code (Model 2) encoder written from ISO/IEC 18004: numeric, alphanumeric and UTF-8 byte
 * modes with automatic segmentation, versions 1 to 40, error correction L/M/Q/H, Reed-Solomon over GF(256),
 * mask selection by penalty score, format and version information. No dependencies, no DOM.
 */

/** Error correction level. */
export type TngQrErrorCorrection = 'L' | 'M' | 'Q' | 'H';

/** Why encoding failed: the value does not fit version 40 (or `maxVersion`) at the chosen level. */
export class TngQrError extends Error {
  constructor(
    message: string,
    readonly code: 'too-long' | 'invalid-option',
  ) {
    super(message);
    this.name = 'TngQrError';
  }
}

/** The encoded symbol: a square grid of modules (1 = dark) plus the data needed to inspect it. */
export interface TngQrMatrix {
  /** Symbol version, 1 to 40. */
  version: number;
  /** Error correction level actually used. */
  errorCorrection: TngQrErrorCorrection;
  /** Mask pattern 0 to 7 chosen by penalty score. */
  mask: number;
  /** Modules per side (`version * 4 + 17`). */
  size: number;
  /** Row-major modules, 1 = dark. */
  modules: Uint8Array;
  /** Row-major flags, 1 where the module belongs to a function pattern (finder, timing, alignment, format, version). */
  functionModules: Uint8Array;
  /** Data codewords before error correction, padding included. */
  dataCodewords: number[];
  /** Final codeword sequence (data and error correction interleaved) as placed in the symbol. */
  codewords: number[];
}

/** Options of {@link tngEncodeQr}. */
export interface TngQrOptions {
  /** Smallest version to use (1 to 40). */
  minVersion?: number;
  /** Largest version to use (1 to 40). */
  maxVersion?: number;
  /** Force a mask 0 to 7 instead of choosing by penalty score. */
  mask?: number;
}

const ECL_INDEX: Record<TngQrErrorCorrection, number> = { L: 0, M: 1, Q: 2, H: 3 };
/** Two format bits per level: L 01, M 00, Q 11, H 10. */
const ECL_FORMAT_BITS: Record<TngQrErrorCorrection, number> = { L: 1, M: 0, Q: 3, H: 2 };

/** Error correction codewords per block, by level (L, M, Q, H) and version (index 0 unused). */
const ECC_PER_BLOCK: number[][] = [
  [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
];

/** Number of error correction blocks, by level and version. */
const BLOCK_COUNT: number[][] = [
  [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
];

const ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
type Mode = 'numeric' | 'alnum' | 'byte';
const MODE_BITS: Record<Mode, number> = { numeric: 1, alnum: 2, byte: 4 };

/** Number of modules of a version that can hold data bits (everything except function patterns), as per the standard. */
export function tngQrRawDataModules(version: number): number {
  let result = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const align = Math.floor(version / 7) + 2;
    result -= (25 * align - 10) * align - 55;
    if (version >= 7) result -= 36;
  }
  return result;
}

/** Data codewords available at a version and level. */
export function tngQrDataCodewords(version: number, ecl: TngQrErrorCorrection): number {
  const i = ECL_INDEX[ecl];
  return Math.floor(tngQrRawDataModules(version) / 8) - ECC_PER_BLOCK[i][version] * BLOCK_COUNT[i][version];
}

/** Block layout of a version and level: number of blocks, error correction codewords per block and total codewords. */
export function tngQrBlockInfo(version: number, ecl: TngQrErrorCorrection): { blocks: number; eccPerBlock: number; totalCodewords: number } {
  const i = ECL_INDEX[ecl];
  return { blocks: BLOCK_COUNT[i][version], eccPerBlock: ECC_PER_BLOCK[i][version], totalCodewords: Math.floor(tngQrRawDataModules(version) / 8) };
}

/** Centre coordinates of the alignment patterns of a version (empty for version 1). */
export function tngQrAlignmentPositions(version: number): number[] {
  if (version === 1) return [];
  const count = Math.floor(version / 7) + 2;
  const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
  const result = [6];
  for (let pos = version * 4 + 10; result.length < count; pos -= step) result.splice(1, 0, pos);
  return result;
}

// ---- GF(256) with the reducing polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11D) ----

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
}

/** Generator polynomial coefficients (highest degree first, leading 1 omitted) of the given degree. */
export function tngQrRsGenerator(degree: number): number[] {
  const result = new Array<number>(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      result[j] = gfMul(result[j], root);
      if (j + 1 < degree) result[j] ^= result[j + 1];
    }
    root = gfMul(root, 2);
  }
  return result;
}

/** Reed-Solomon remainder of `data` divided by the generator of the given degree: the error correction codewords. */
export function tngQrRsRemainder(data: readonly number[], degree: number): number[] {
  const gen = tngQrRsGenerator(degree);
  const result = new Array<number>(degree).fill(0);
  for (const b of data) {
    const factor = b ^ (result.shift() as number);
    result.push(0);
    for (let i = 0; i < degree; i++) result[i] ^= gfMul(gen[i], factor);
  }
  return result;
}

// ---- Segments ----

interface Segment {
  mode: Mode;
  /** Characters (numeric, alnum) or bytes (byte mode) in this segment. */
  count: number;
  /** Payload bits, already encoded. */
  bits: number[];
}

function appendBits(into: number[], value: number, length: number): void {
  for (let i = length - 1; i >= 0; i--) into.push((value >>> i) & 1);
}

function countBits(mode: Mode, version: number): number {
  const tier = version <= 9 ? 0 : version <= 26 ? 1 : 2;
  return { numeric: [10, 12, 14], alnum: [9, 11, 13], byte: [8, 16, 16] }[mode][tier];
}

const encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

function utf8(text: string): number[] {
  if (encoder) return Array.from(encoder.encode(text));
  const out: number[] = [];
  for (const ch of text) {
    const cp = ch.codePointAt(0) as number;
    if (cp < 0x80) out.push(cp);
    else if (cp < 0x800) out.push(0xc0 | (cp >> 6), 0x80 | (cp & 63));
    else if (cp < 0x10000) out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    else out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
  }
  return out;
}

function makeSegment(mode: Mode, chars: string[]): Segment {
  const bits: number[] = [];
  if (mode === 'numeric') {
    const s = chars.join('');
    for (let i = 0; i < s.length; ) {
      const n = Math.min(3, s.length - i);
      appendBits(bits, parseInt(s.substr(i, n), 10), n * 3 + 1);
      i += n;
    }
    return { mode, count: s.length, bits };
  }
  if (mode === 'alnum') {
    const s = chars.join('');
    for (let i = 0; i < s.length; ) {
      if (i + 1 < s.length) {
        appendBits(bits, ALNUM.indexOf(s[i]) * 45 + ALNUM.indexOf(s[i + 1]), 11);
        i += 2;
      } else {
        appendBits(bits, ALNUM.indexOf(s[i]), 6);
        i += 1;
      }
    }
    return { mode, count: s.length, bits };
  }
  const bytes = utf8(chars.join(''));
  for (const b of bytes) appendBits(bits, b, 8);
  return { mode, count: bytes.length, bits };
}

/**
 * Splits text into the cheapest sequence of numeric, alphanumeric and byte segments for a version
 * (dynamic programming over code points, cost in sixths of a bit including segment headers).
 */
function segment(chars: string[], version: number): Segment[] {
  const n = chars.length;
  if (n === 0) return [];
  const modes: Mode[] = ['numeric', 'alnum', 'byte'];
  const allowed = (m: Mode, c: string): boolean => (m === 'numeric' ? c >= '0' && c <= '9' && c.length === 1 : m === 'alnum' ? c.length === 1 && ALNUM.includes(c) : true);
  const unit = (m: Mode, c: string): number => (m === 'numeric' ? 20 : m === 'alnum' ? 33 : 48 * utf8(c).length);
  const header = (m: Mode): number => (4 + countBits(m, version)) * 6;
  const INF = Number.POSITIVE_INFINITY;
  const cost: number[][] = Array.from({ length: n }, () => [INF, INF, INF]);
  const from: number[][] = Array.from({ length: n }, () => [-1, -1, -1]);
  for (let i = 0; i < n; i++) {
    for (let m = 0; m < 3; m++) {
      if (!allowed(modes[m], chars[i])) continue;
      const u = unit(modes[m], chars[i]);
      if (i === 0) {
        cost[0][m] = header(modes[m]) + u;
        continue;
      }
      for (let p = 0; p < 3; p++) {
        if (cost[i - 1][p] === INF) continue;
        const c = cost[i - 1][p] + u + (p === m ? 0 : header(modes[m]));
        if (c < cost[i][m]) {
          cost[i][m] = c;
          from[i][m] = p;
        }
      }
    }
  }
  let best = 0;
  for (let m = 1; m < 3; m++) if (cost[n - 1][m] < cost[n - 1][best]) best = m;
  const picked: number[] = new Array<number>(n);
  for (let i = n - 1, m = best; i >= 0; i--) {
    picked[i] = m;
    m = from[i][m];
  }
  const out: Segment[] = [];
  for (let i = 0; i < n; ) {
    let j = i;
    while (j < n && picked[j] === picked[i]) j++;
    out.push(makeSegment(modes[picked[i]], chars.slice(i, j)));
    i = j;
  }
  return out;
}

/** Total bit length of segments at a version, or -1 when a character count does not fit its field. */
function segmentsLength(segs: Segment[], version: number): number {
  let total = 0;
  for (const s of segs) {
    const cc = countBits(s.mode, version);
    if (s.count >= 1 << cc) return -1;
    total += 4 + cc + s.bits.length;
  }
  return total;
}

// ---- Matrix construction ----

class Builder {
  readonly size: number;
  readonly modules: Uint8Array;
  readonly fn: Uint8Array;

  constructor(readonly version: number) {
    this.size = version * 4 + 17;
    this.modules = new Uint8Array(this.size * this.size);
    this.fn = new Uint8Array(this.size * this.size);
  }

  private setFn(x: number, y: number, dark: boolean | number): void {
    this.modules[y * this.size + x] = dark ? 1 : 0;
    this.fn[y * this.size + x] = 1;
  }

  drawFunctionPatterns(): void {
    const n = this.size;
    for (let i = 0; i < n; i++) {
      this.setFn(6, i, i % 2 === 0);
      this.setFn(i, 6, i % 2 === 0);
    }
    for (const [cx, cy] of [
      [3, 3],
      [n - 4, 3],
      [3, n - 4],
    ]) {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const x = cx + dx;
          const y = cy + dy;
          if (x < 0 || y < 0 || x >= n || y >= n) continue;
          const d = Math.max(Math.abs(dx), Math.abs(dy));
          this.setFn(x, y, d !== 2 && d !== 4);
        }
      }
    }
    const pos = tngQrAlignmentPositions(this.version);
    const last = pos.length - 1;
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < pos.length; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) this.setFn(pos[i] + dx, pos[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }
    this.drawFormat(ECL_FORMAT_BITS.L, 0);
    this.drawVersion();
  }

  drawFormat(eclBits: number, mask: number): void {
    const bits = tngQrFormatBits(eclBits, mask);
    const n = this.size;
    const bit = (i: number): boolean => ((bits >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i++) this.setFn(8, i, bit(i));
    this.setFn(8, 7, bit(6));
    this.setFn(8, 8, bit(7));
    this.setFn(7, 8, bit(8));
    for (let i = 9; i < 15; i++) this.setFn(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) this.setFn(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) this.setFn(8, n - 15 + i, bit(i));
    this.setFn(8, n - 8, true);
  }

  private drawVersion(): void {
    if (this.version < 7) return;
    const bits = tngQrVersionBits(this.version);
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >>> i) & 1) !== 0;
      const a = this.size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      this.setFn(a, b, dark);
      this.setFn(b, a, dark);
    }
  }

  placeCodewords(data: readonly number[]): void {
    const n = this.size;
    let i = 0;
    for (let right = n - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < n; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? n - 1 - vert : vert;
          if (!this.fn[y * n + x] && i < data.length * 8) {
            this.modules[y * n + x] = (data[i >>> 3] >>> (7 - (i & 7))) & 1;
            i++;
          }
        }
      }
    }
  }

  applyMask(mask: number): void {
    const n = this.size;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (this.fn[y * n + x]) continue;
        if (maskBit(mask, x, y)) this.modules[y * n + x] ^= 1;
      }
    }
  }

  penalty(): number {
    const n = this.size;
    const m = this.modules;
    const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= n || y >= n ? 0 : m[y * n + x]);
    let result = 0;
    // N1: runs of five or more equal modules in a line
    for (let a = 0; a < n; a++) {
      for (const horizontal of [true, false]) {
        let run = 1;
        for (let b = 1; b < n; b++) {
          const cur = horizontal ? m[a * n + b] : m[b * n + a];
          const prev = horizontal ? m[a * n + b - 1] : m[(b - 1) * n + a];
          if (cur === prev) {
            run++;
            if (run === 5) result += 3;
            else if (run > 5) result += 1;
          } else run = 1;
        }
      }
    }
    // N2: 2x2 blocks of one colour
    for (let y = 0; y < n - 1; y++) {
      for (let x = 0; x < n - 1; x++) {
        const c = m[y * n + x];
        if (c === m[y * n + x + 1] && c === m[(y + 1) * n + x] && c === m[(y + 1) * n + x + 1]) result += 3;
      }
    }
    // N3: 1:1:3:1:1 finder-like pattern with four light modules on either side (outside counts as light)
    const core = [1, 0, 1, 1, 1, 0, 1];
    for (let a = 0; a < n; a++) {
      for (let s = -4; s <= n - 7 + 4; s++) {
        for (const horizontal of [true, false]) {
          const get = (k: number): number => (horizontal ? at(k, a) : at(a, k));
          let leftOk = true;
          let rightOk = true;
          let coreOk = true;
          for (let k = 0; k < 7; k++) if (get(s + k) !== core[k]) coreOk = false;
          if (!coreOk) continue;
          for (let k = 1; k <= 4; k++) {
            if (get(s - k) !== 0) leftOk = false;
            if (get(s + 6 + k) !== 0) rightOk = false;
          }
          if (leftOk) result += 40;
          if (rightOk) result += 40;
        }
      }
    }
    // N4: balance of dark and light modules
    let dark = 0;
    for (let i = 0; i < m.length; i++) dark += m[i];
    const total = n * n;
    result += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
    return result;
  }
}

function maskBit(mask: number, x: number, y: number): boolean {
  switch (mask) {
    case 0:
      return (x + y) % 2 === 0;
    case 1:
      return y % 2 === 0;
    case 2:
      return x % 3 === 0;
    case 3:
      return (x + y) % 3 === 0;
    case 4:
      return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
    case 5:
      return ((x * y) % 2) + ((x * y) % 3) === 0;
    case 6:
      return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
    default:
      return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
  }
}

/** The 15 format information bits (BCH(15,5) remainder appended, XOR 0x5412) for a level and mask. */
export function tngQrFormatBits(eclFormatBits: number, mask: number): number {
  const data = (eclFormatBits << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}

/** The 18 version information bits (BCH(18,6)) of versions 7 to 40. */
export function tngQrVersionBits(version: number): number {
  let rem = version;
  for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  return (version << 12) | rem;
}

/** Splits data codewords into blocks, appends Reed-Solomon codewords and interleaves them. */
function addEccAndInterleave(data: readonly number[], version: number, ecl: TngQrErrorCorrection): number[] {
  const i = ECL_INDEX[ecl];
  const blocks = BLOCK_COUNT[i][version];
  const eccLen = ECC_PER_BLOCK[i][version];
  const raw = Math.floor(tngQrRawDataModules(version) / 8);
  const shortBlocks = blocks - (raw % blocks);
  const shortLen = Math.floor(raw / blocks);
  const dataBlocks: number[][] = [];
  const eccBlocks: number[][] = [];
  for (let b = 0, k = 0; b < blocks; b++) {
    const len = shortLen - eccLen + (b < shortBlocks ? 0 : 1);
    const chunk = data.slice(k, k + len);
    k += len;
    dataBlocks.push(chunk);
    eccBlocks.push(tngQrRsRemainder(chunk, eccLen));
  }
  const out: number[] = [];
  const longest = dataBlocks[blocks - 1].length;
  for (let k = 0; k < longest; k++) for (const blk of dataBlocks) if (k < blk.length) out.push(blk[k]);
  for (let k = 0; k < eccLen; k++) for (const blk of eccBlocks) out.push(blk[k]);
  return out;
}

/** Builds the padded data codeword sequence for segments at a version and level. */
function buildDataCodewords(segs: Segment[], version: number, ecl: TngQrErrorCorrection): number[] {
  const bits: number[] = [];
  for (const s of segs) {
    appendBits(bits, MODE_BITS[s.mode], 4);
    appendBits(bits, s.count, countBits(s.mode, version));
    for (const b of s.bits) bits.push(b);
  }
  const capacity = tngQrDataCodewords(version, ecl) * 8;
  appendBits(bits, 0, Math.min(4, capacity - bits.length));
  while (bits.length % 8) bits.push(0);
  const out: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let k = 0; k < 8; k++) v = (v << 1) | bits[i + k];
    out.push(v);
  }
  for (let pad = 0xec; out.length < capacity / 8; pad ^= 0xec ^ 0x11) out.push(pad);
  return out;
}

/**
 * Encodes text into a QR symbol. The smallest version that fits is used.
 * Throws {@link TngQrError} (`too-long`) when the text does not fit version 40 (or `maxVersion`) at the level.
 */
export function tngEncodeQr(text: string, errorCorrection: TngQrErrorCorrection = 'M', options: TngQrOptions = {}): TngQrMatrix {
  const minVersion = options.minVersion ?? 1;
  const maxVersion = options.maxVersion ?? 40;
  if (!(errorCorrection in ECL_INDEX)) throw new TngQrError(`Unknown error correction level "${errorCorrection}"`, 'invalid-option');
  if (!Number.isInteger(minVersion) || !Number.isInteger(maxVersion) || minVersion < 1 || maxVersion > 40 || minVersion > maxVersion) {
    throw new TngQrError('Version range must be within 1 to 40', 'invalid-option');
  }
  if (options.mask !== undefined && !(Number.isInteger(options.mask) && options.mask >= 0 && options.mask <= 7)) {
    throw new TngQrError('Mask must be 0 to 7', 'invalid-option');
  }
  const chars = Array.from(text);
  // 7089 digits is the most any QR symbol holds (version 40-L, numeric mode): longer text can never fit, so do not search for a segmentation.
  if (chars.length > 7089) throw new TngQrError('The value is too long for a QR code at this error correction level', 'too-long');
  // Cheap lower bound of the payload (numeric 10/3 bits, alphanumeric 5.5, anything else 8 per UTF-8 byte): skip the segment search when even that cannot fit.
  let minBits = 0;
  for (const ch of chars) {
    const cp = ch.codePointAt(0) as number;
    minBits += cp >= 48 && cp <= 57 ? 10 / 3 : ALNUM.includes(ch) ? 5.5 : 8 * (cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4);
  }
  if (minBits > tngQrDataCodewords(maxVersion, errorCorrection) * 8) {
    throw new TngQrError('The value is too long for a QR code at this error correction level', 'too-long');
  }
  let version = minVersion;
  let segs: Segment[] = [];
  for (;; version++) {
    if (version > maxVersion) throw new TngQrError('The value is too long for a QR code at this error correction level', 'too-long');
    segs = segment(chars, version);
    const len = segmentsLength(segs, version);
    if (len >= 0 && len <= tngQrDataCodewords(version, errorCorrection) * 8) break;
  }
  const dataCodewords = buildDataCodewords(segs, version, errorCorrection);
  const codewords = addEccAndInterleave(dataCodewords, version, errorCorrection);

  const b = new Builder(version);
  b.drawFunctionPatterns();
  b.placeCodewords(codewords);
  const eclBits = ECL_FORMAT_BITS[errorCorrection];
  let mask = options.mask ?? -1;
  if (mask < 0) {
    let best = Number.POSITIVE_INFINITY;
    for (let m = 0; m < 8; m++) {
      b.applyMask(m);
      b.drawFormat(eclBits, m);
      const p = b.penalty();
      if (p < best) {
        best = p;
        mask = m;
      }
      b.applyMask(m);
    }
  }
  b.applyMask(mask);
  b.drawFormat(eclBits, mask);
  return { version, errorCorrection, mask, size: b.size, modules: b.modules, functionModules: b.fn, dataCodewords, codewords };
}
