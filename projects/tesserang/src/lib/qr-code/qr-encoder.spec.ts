import {
  TngQrError,
  TngQrErrorCorrection,
  TngQrMatrix,
  tngEncodeQr,
  tngQrAlignmentPositions,
  tngQrBlockInfo,
  tngQrDataCodewords,
  tngQrFormatBits,
  tngQrRsRemainder,
  tngQrVersionBits,
} from './qr-encoder';

const bin = (n: number, len: number): string => n.toString(2).padStart(len, '0');
const LEVELS: TngQrErrorCorrection[] = ['L', 'M', 'Q', 'H'];
const FORMAT_BITS = { L: 1, M: 0, Q: 3, H: 2 };
const ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';

/** An independent reader: placement, mask removal, block de-interleave, Reed-Solomon check and segment parsing. */
function decode(m: TngQrMatrix): { text: string; codewordsOk: boolean; rsOk: boolean } {
  const n = m.size;
  const at = (x: number, y: number): number => m.modules[y * n + x];
  // format information, both copies, read straight from the grid
  let copy1 = 0;
  const pos1: [number, number][] = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]];
  pos1.forEach(([x, y], i) => (copy1 |= at(x, y) << i));
  let copy2 = 0;
  for (let i = 0; i < 8; i++) copy2 |= at(n - 1 - i, 8) << i;
  for (let i = 8; i < 15; i++) copy2 |= at(8, n - 15 + i) << i;
  if (copy1 !== copy2) throw new Error('format copies differ');
  const level = LEVELS.find((l) => tngQrFormatBits(FORMAT_BITS[l], m.mask) === copy1);
  if (level !== m.errorCorrection) throw new Error('format level mismatch');
  // read codewords through the zigzag, undoing the mask
  const maskFn = [
    (x: number, y: number) => (x + y) % 2 === 0,
    (x: number, y: number) => y % 2 === 0,
    (x: number, y: number) => x % 3 === 0,
    (x: number, y: number) => (x + y) % 3 === 0,
    (x: number, y: number) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x: number, y: number) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x: number, y: number) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x: number, y: number) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ][m.mask];
  const bits: number[] = [];
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let v = 0; v < n; v++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = upward ? n - 1 - v : v;
        if (m.functionModules[y * n + x]) continue;
        bits.push(at(x, y) ^ (maskFn(x, y) ? 1 : 0));
      }
    }
  }
  const info = tngQrBlockInfo(m.version, m.errorCorrection);
  const read: number[] = [];
  for (let i = 0; i < info.totalCodewords; i++) {
    let v = 0;
    for (let k = 0; k < 8; k++) v = (v << 1) | bits[i * 8 + k];
    read.push(v);
  }
  const codewordsOk = read.length === m.codewords.length && read.every((v, i) => v === m.codewords[i]);
  // de-interleave and check every block's Reed-Solomon codewords
  const shortBlocks = info.blocks - (info.totalCodewords % info.blocks);
  const shortLen = Math.floor(info.totalCodewords / info.blocks);
  const dataBlocks: number[][] = Array.from({ length: info.blocks }, () => []);
  const eccBlocks: number[][] = Array.from({ length: info.blocks }, () => []);
  let p = 0;
  for (let k = 0; k < shortLen - info.eccPerBlock + 1; k++) {
    for (let b = 0; b < info.blocks; b++) {
      if (k === shortLen - info.eccPerBlock && b < shortBlocks) continue;
      dataBlocks[b].push(read[p++]);
    }
  }
  for (let k = 0; k < info.eccPerBlock; k++) for (let b = 0; b < info.blocks; b++) eccBlocks[b].push(read[p++]);
  let rsOk = p === read.length;
  for (let b = 0; b < info.blocks; b++) {
    const expect = tngQrRsRemainder(dataBlocks[b], info.eccPerBlock);
    if (expect.some((v, i) => v !== eccBlocks[b][i])) rsOk = false;
  }
  // parse the segments of the data codewords
  const data = dataBlocks.flat();
  const stream: number[] = [];
  for (const c of data) for (let k = 7; k >= 0; k--) stream.push((c >> k) & 1);
  let i = 0;
  const take = (len: number): number => {
    let v = 0;
    for (let k = 0; k < len; k++) v = (v << 1) | stream[i++];
    return v;
  };
  const tier = m.version <= 9 ? 0 : m.version <= 26 ? 1 : 2;
  const bytes: number[] = [];
  let text = '';
  const flush = (): void => {
    if (bytes.length) text += new TextDecoder().decode(new Uint8Array(bytes.splice(0)));
  };
  while (stream.length - i >= 4) {
    const mode = take(4);
    if (mode === 0) break;
    if (mode === 1) {
      flush();
      let count = take([10, 12, 14][tier]);
      while (count > 0) {
        const g = Math.min(3, count);
        text += String(take(g * 3 + 1)).padStart(g, '0');
        count -= g;
      }
    } else if (mode === 2) {
      flush();
      let count = take([9, 11, 13][tier]);
      while (count > 0) {
        if (count >= 2) {
          const v = take(11);
          text += ALNUM[Math.floor(v / 45)] + ALNUM[v % 45];
          count -= 2;
        } else {
          text += ALNUM[take(6)];
          count--;
        }
      }
    } else if (mode === 4) {
      let count = take([8, 16, 16][tier]);
      while (count-- > 0) bytes.push(take(8));
    } else throw new Error('unexpected mode ' + mode);
  }
  flush();
  return { text, codewordsOk, rsOk };
}

/** Deterministic pseudo-random text mixing digits, capitals, symbols, accents, euro and emoji. */
function sample(len: number, seed: number, pool: string[]): string {
  let s = seed;
  let out = '';
  for (let i = 0; i < len; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    out += pool[s % pool.length];
  }
  return out;
}

describe('QR encoder: standard vectors', () => {
  it('format information strings match the standard (mask 0)', () => {
    expect(bin(tngQrFormatBits(FORMAT_BITS.L, 0), 15)).toBe('111011111000100');
    expect(bin(tngQrFormatBits(FORMAT_BITS.M, 0), 15)).toBe('101010000010010');
    expect(bin(tngQrFormatBits(FORMAT_BITS.Q, 0), 15)).toBe('011010101011111');
    expect(bin(tngQrFormatBits(FORMAT_BITS.H, 0), 15)).toBe('001011010001001');
  });

  it('version information strings match the standard', () => {
    expect(bin(tngQrVersionBits(7), 18)).toBe('000111110010010100');
    expect(bin(tngQrVersionBits(8), 18)).toBe('001000010110111100');
    expect(bin(tngQrVersionBits(40), 18)).toBe('101000110001101001');
  });

  it('"01234567" at 1-M gives the standard example codewords', () => {
    const m = tngEncodeQr('01234567', 'M');
    expect(m.version).toBe(1);
    expect(m.dataCodewords.map((v) => v.toString(16).padStart(2, '0')).join(' ')).toBe('10 20 0c 56 61 80 ec 11 ec 11 ec 11 ec 11 ec 11');
    expect(m.codewords.slice(16)).toEqual([0xa5, 0x24, 0xd4, 0xc1, 0xed, 0x36, 0xc7, 0x87, 0x2c, 0x55]);
  });

  it('"HELLO WORLD" alphanumeric: bit stream and Reed-Solomon codewords', () => {
    const q = tngEncodeQr('HELLO WORLD', 'Q');
    expect(q.version).toBe(1);
    expect(q.dataCodewords).toEqual([32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236]);
    expect(tngQrRsRemainder(q.dataCodewords, 13)).toEqual(q.codewords.slice(13));
    const m = tngEncodeQr('HELLO WORLD', 'M');
    expect(m.dataCodewords).toEqual([32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17]);
    expect(m.codewords.slice(16)).toEqual([196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
  });

  it('capacity tables: data codewords and alignment positions', () => {
    expect(LEVELS.map((l) => tngQrDataCodewords(1, l))).toEqual([19, 16, 13, 9]);
    expect(tngQrDataCodewords(5, 'Q')).toBe(62);
    expect(tngQrDataCodewords(10, 'H')).toBe(122);
    expect(tngQrDataCodewords(20, 'Q')).toBe(485);
    expect(LEVELS.map((l) => tngQrDataCodewords(40, l))).toEqual([2956, 2334, 1666, 1276]);
    expect(tngQrAlignmentPositions(1)).toEqual([]);
    expect(tngQrAlignmentPositions(2)).toEqual([6, 18]);
    expect(tngQrAlignmentPositions(7)).toEqual([6, 22, 38]);
    expect(tngQrAlignmentPositions(32)).toEqual([6, 34, 60, 86, 112, 138]);
    expect(tngQrAlignmentPositions(40)).toEqual([6, 30, 58, 86, 114, 142, 170]);
  });

  it('maximum payloads of version 40 fit and one more does not', () => {
    const max = { byte: [2953, 2331, 1663, 1273], num: [7089, 5596, 3993, 3057], alnum: [4296, 3391, 2420, 1852] };
    LEVELS.forEach((l, i) => {
      expect(tngEncodeQr('a'.repeat(max.byte[i]), l).version).toBe(40);
      expect(() => tngEncodeQr('a'.repeat(max.byte[i] + 1), l)).toThrowError(TngQrError);
      expect(tngEncodeQr('7'.repeat(max.num[i]), l).version).toBe(40);
      expect(() => tngEncodeQr('7'.repeat(max.num[i] + 1), l)).toThrowError(TngQrError);
      expect(tngEncodeQr('A'.repeat(max.alnum[i]), l).version).toBe(40);
      expect(() => tngEncodeQr('A'.repeat(max.alnum[i] + 1), l)).toThrowError(TngQrError);
    });
    // twelve full version-40 encodes: about 5 seconds alone, so the default 5 s limit fails when the machine is busy
  }, 60_000);
});

describe('QR encoder: oversized input', () => {
  it('rejects a 100,000 character value and a 7,000 character multi-byte value quickly', () => {
    for (const text of ['x'.repeat(100000), '\u00e9'.repeat(7000), '\u{1F600}'.repeat(7089)]) {
      const t0 = performance.now();
      expect(() => tngEncodeQr(text, 'L')).toThrowError(TngQrError);
      expect(performance.now() - t0).toBeLessThan(2000);
    }
  });
});

describe('QR encoder: structure of the symbol', () => {
  it('has finder, timing and format patterns and the dark module in place', () => {
    for (const minV of [2, 3, 7, 14, 40]) {
      const m = tngEncodeQr('https://tesserang.dev', 'Q', { minVersion: minV });
      const v = m.version;
      const n = m.size;
      expect(n).toBe(v * 4 + 17);
      const at = (x: number, y: number): number => m.modules[y * n + x];
      for (const [ox, oy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
        for (let dy = 0; dy < 7; dy++) {
          for (let dx = 0; dx < 7; dx++) {
            const ring = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
            expect(at(ox + dx, oy + dy)).toBe(ring === 2 ? 0 : 1);
          }
        }
      }
      for (let i = 8; i < n - 8; i++) {
        expect(at(i, 6)).toBe(i % 2 === 0 ? 1 : 0);
        expect(at(6, i)).toBe(i % 2 === 0 ? 1 : 0);
      }
      expect(at(8, 4 * v + 9)).toBe(1);
      if (v >= 2) {
        const pos = tngQrAlignmentPositions(v);
        const c = pos[pos.length - 1];
        expect(at(c, c)).toBe(1);
        expect(at(c - 1, c)).toBe(0);
        expect(at(c - 2, c - 2)).toBe(1);
      }
    }
  });

  it('writes the version information twice for version 7 and up', () => {
    const m = tngEncodeQr('x', 'L', { minVersion: 9 });
    const n = m.size;
    const bits = tngQrVersionBits(9);
    for (let i = 0; i < 18; i++) {
      const b = (bits >> i) & 1;
      expect(m.modules[Math.floor(i / 3) * n + (n - 11 + (i % 3))]).toBe(b);
      expect(m.modules[(n - 11 + (i % 3)) * n + Math.floor(i / 3)]).toBe(b);
    }
  });

  it('uses a valid mask and honours a forced one', () => {
    const m = tngEncodeQr('hello', 'M');
    expect(m.mask).toBeGreaterThanOrEqual(0);
    expect(m.mask).toBeLessThan(8);
    expect(tngEncodeQr('hello', 'M', { mask: 5 }).mask).toBe(5);
  });

  it('rejects bad options', () => {
    expect(() => tngEncodeQr('x', 'M', { minVersion: 0 })).toThrowError(TngQrError);
    expect(() => tngEncodeQr('x', 'M', { mask: 9 })).toThrowError(TngQrError);
    expect(() => tngEncodeQr('x', 'Z' as TngQrErrorCorrection)).toThrowError(TngQrError);
  });
});

describe('QR encoder: independent decode of every version and level', () => {
  const pool = [...'0123456789', ...'ABCDEFGHIJ', ...' $%*+-./:', ...'abc', 'é', '€', '日本', '😀'];
  it('round trips text through placement, mask, Reed-Solomon and segment parsing', () => {
    let checked = 0;
    for (let v = 1; v <= 40; v++) {
      for (const l of LEVELS) {
        const cap = tngQrDataCodewords(v, l);
        for (const text of [sample(Math.max(1, Math.floor(cap / 6)), v * 7 + l.charCodeAt(0), pool), sample(Math.max(1, Math.floor(cap / 2)), v * 13, ['0', '1', '2', '3', '9']), sample(Math.max(1, Math.floor(cap / 2)), v * 17, [...'ABCXYZ 09:/.-'])]) {
          const m = tngEncodeQr(text, l, { minVersion: v });
          expect(m.version).toBeGreaterThanOrEqual(v);
          const d = decode(m);
          expect(d.codewordsOk).toBe(true);
          expect(d.rsOk).toBe(true);
          expect(d.text).toBe(text);
          checked++;
        }
      }
    }
    expect(checked).toBe(480);
  }, 240000);

  it('fills the largest symbols with mixed content', () => {
    for (const l of LEVELS) {
      const text = sample(tngQrDataCodewords(40, l) / 2, 99, pool);
      const m = tngEncodeQr(text, l);
      const d = decode(m);
      expect(d.rsOk && d.codewordsOk).toBe(true);
      expect(d.text).toBe(text);
    }
  }, 120000);

  it('chooses compact modes: numeric beats byte', () => {
    const num = tngEncodeQr('1234567890'.repeat(10), 'M');
    const byte = tngEncodeQr('a234567890'.repeat(10), 'M');
    expect(num.version).toBeLessThan(byte.version);
    expect(decode(tngEncodeQr('ID-' + '9'.repeat(40) + 'abc', 'L')).text).toBe('ID-' + '9'.repeat(40) + 'abc');
  });

  it('encodes the empty string', () => {
    const m = tngEncodeQr('', 'M');
    expect(m.version).toBe(1);
    expect(decode(m).text).toBe('');
  });
});
