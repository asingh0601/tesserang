/**
 * Pure text message maths: GSM 03.38 7-bit detection, UCS-2 fallback and segment counting.
 * Nothing here touches the DOM or the network, so it can be used on the server and in tests.
 */

export type TngSmsEncoding = 'GSM-7' | 'UCS-2';

/** Result of `tngSmsAnalyze`. */
export interface TngSmsAnalysis {
  /** `GSM-7` when every character fits the GSM 7-bit alphabet (basic or extension table), otherwise `UCS-2`. */
  encoding: TngSmsEncoding;
  /** Size of the message in encoding units: septets for GSM-7 (extension characters cost 2), UTF-16 code units for UCS-2. */
  units: number;
  /** Number of segments (0 for an empty message). */
  segments: number;
  /** Capacity of one segment for this message: 160 or 70 for a single segment, 153 or 67 when concatenated. */
  perSegment: number;
  /** Units still free in the last segment. */
  remaining: number;
  /** Distinct characters that force UCS-2, in order of first appearance. */
  nonGsmChars: string[];
  /** Length in characters (a surrogate pair such as an emoji is one character). */
  length: number;
}

export interface TngSmsAnalyzeOptions {
  /** When set, every `{{token}}` is counted as this many plain characters instead of its literal text. */
  mergeSampleLength?: number;
}

/** A merge field offered in the composer. */
export interface TngSmsMergeField {
  /** Name shown to the user in the insert menu. */
  label: string;
  /** Placeholder inserted into the text, for example `{{first_name}}`. */
  token: string;
  /** Example value used for the preview and the expected length. */
  sample?: string;
  /** Longest value the field can take; used for the worst-case length. */
  maxLength?: number;
}

export interface TngSmsMergeRange {
  /** Text with every known token replaced by an empty value. */
  min: string;
  /** Text with every known token replaced by its sample. */
  expected: string;
  /** Text with every known token replaced by its longest value. */
  max: string;
  /** Tokens in the text that match no merge field (as written). */
  unknown: string[];
}

export const TNG_SMS_SINGLE_GSM = 160;
export const TNG_SMS_MULTI_GSM = 153;
export const TNG_SMS_SINGLE_UCS2 = 70;
export const TNG_SMS_MULTI_UCS2 = 67;

const GSM_BASIC =
  '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞ' + 'ÆæßÉ' + ' !"#¤%&\'()*+,-./0123456789:;<=>?' + '¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§' + '¿abcdefghijklmnopqrstuvwxyzäöñüà';
const GSM_EXTENSION = '\f^{}\\[~]|€';

const BASIC = new Set(Array.from(GSM_BASIC));
const EXTENSION = new Set(Array.from(GSM_EXTENSION));

/** Cost in septets of one character, or 0 when it is not in the GSM 7-bit alphabet. */
function gsmCost(ch: string): number {
  if (BASIC.has(ch)) return 1;
  if (EXTENSION.has(ch)) return 2;
  return 0;
}

/** True when the character can be sent in GSM-7 (basic table or extension table). */
export function tngSmsIsGsm(ch: string): boolean {
  return gsmCost(ch) > 0;
}

/** Matches a `{{token}}` placeholder; capture group 1 is the name. */
export function tngSmsTokenPattern(): RegExp {
  return /\{\{\s*([^{}\s]+)\s*\}\}/g;
}

/** The bare name of a token string such as `{{first_name}}`. */
export function tngSmsTokenKey(token: string): string {
  return token.replace(/^\{\{\s*/, '').replace(/\s*\}\}$/, '');
}

interface Plan {
  encoding: TngSmsEncoding;
  chars: string[];
  costs: number[];
  units: number;
  nonGsm: string[];
  parts: string[];
  partUnits: number[];
  cap: number;
}

function plan(text: string, opts?: TngSmsAnalyzeOptions): Plan {
  let src = text;
  if (opts?.mergeSampleLength != null) {
    const filler = 'x'.repeat(Math.max(0, opts.mergeSampleLength));
    src = src.replace(tngSmsTokenPattern(), filler);
  }
  const chars = Array.from(src);
  const nonGsm: string[] = [];
  const seen = new Set<string>();
  for (const ch of chars) {
    if (!gsmCost(ch) && !seen.has(ch)) {
      seen.add(ch);
      nonGsm.push(ch);
    }
  }
  const gsm = nonGsm.length === 0;
  const costs = chars.map((ch) => (gsm ? gsmCost(ch) : ch.length));
  const units = costs.reduce((a, b) => a + b, 0);
  const single = gsm ? TNG_SMS_SINGLE_GSM : TNG_SMS_SINGLE_UCS2;
  const multi = gsm ? TNG_SMS_MULTI_GSM : TNG_SMS_MULTI_UCS2;
  const parts: string[] = [];
  const partUnits: number[] = [];
  let cap = single;
  if (chars.length) {
    if (units <= single) {
      parts.push(src);
      partUnits.push(units);
    } else {
      cap = multi;
      let cur = '';
      let used = 0;
      chars.forEach((ch, i) => {
        // A character is never split across two segments: it moves to the next one when it does not fit.
        if (used + costs[i] > multi) {
          parts.push(cur);
          partUnits.push(used);
          cur = '';
          used = 0;
        }
        cur += ch;
        used += costs[i];
      });
      parts.push(cur);
      partUnits.push(used);
    }
  }
  return { encoding: gsm ? 'GSM-7' : 'UCS-2', chars, costs, units, nonGsm, parts, partUnits, cap };
}

/**
 * Works out the encoding and the number of segments of a text message (GSM 03.38 rules as implemented here).
 * A message that fits 160 septets (70 UCS-2 units) is one segment; a longer one is split into 153 (67) unit segments.
 */
export function tngSmsAnalyze(text: string, options?: TngSmsAnalyzeOptions): TngSmsAnalysis {
  const p = plan(text ?? '', options);
  const last = p.partUnits.length ? p.partUnits[p.partUnits.length - 1] : 0;
  return {
    encoding: p.encoding,
    units: p.units,
    segments: p.parts.length,
    perSegment: p.cap,
    remaining: Math.max(0, p.cap - last),
    nonGsmChars: p.nonGsm,
    length: p.chars.length,
  };
}

/** Splits a text into the parts that each travel in one segment (a single part when it fits one segment). */
export function tngSmsSplit(text: string, options?: TngSmsAnalyzeOptions): string[] {
  return plan(text ?? '', options).parts;
}

/** Replaces curly quotes, dashes, the ellipsis and no-break spaces with plain ASCII equivalents. */
export function tngSmsReplaceSmartChars(text: string): string {
  return text
    .replace(/[‘’‚‛′´ʼ]/g, "'")
    .replace(/[“”„‟″]/g, '"')
    .replace(/[‐‑‒–—―−]/g, '-')
    .replace(/…/g, '...')
    .replace(/[     ]/g, ' ')
    .replace(/[•·]/g, '*')
    .replace(/‹/g, '<')
    .replace(/›/g, '>')
    .replace(/«/g, '<<')
    .replace(/»/g, '>>');
}

/** Removes every character that is not in the GSM 7-bit alphabet (including emoji). */
export function tngSmsRemoveNonGsm(text: string): string {
  return Array.from(text)
    .filter((ch) => gsmCost(ch) > 0)
    .join('');
}

const LINE_SEP = new RegExp(String.fromCharCode(0x2028) + '|' + String.fromCharCode(0x2029), 'g');
const HIDDEN = new RegExp(
  '[' +
    [[0x200b, 0x200f], [0x2060, 0x2064], [0x202a, 0x202e], [0xfeff], [0xad], [0x180e]]
      .map(([a, b]) => String.fromCharCode(a) + (b ? '-' + String.fromCharCode(b) : ''))
      .join('') +
    ']',
  'g',
);
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000E-\u001F\u007F-\u009F]/g;

/**
 * Cleans pasted text: line endings become `\n`, tabs become spaces, control characters and zero-width characters are removed.
 * Returns the clean text and how many characters were dropped.
 */
export function tngSmsSanitizePaste(text: string): { text: string; removed: number } {
  const normalised = text.replace(/\r\n?/g, '\n').replace(/\t/g, ' ').replace(LINE_SEP, '\n');
  const clean = normalised.replace(HIDDEN, '').replace(CONTROL, '');
  return { text: clean, removed: Array.from(normalised).length - Array.from(clean).length };
}

/** Finds the URLs in a text (trailing sentence punctuation is not part of the URL). */
export function tngSmsFindLinks(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\b(?:https?:\/\/|www\.)\S+/gi)) out.push(m[0].replace(/[.,;:!?)\]'"]+$/, ''));
  return out;
}

/** Replaces each URL with `length` plain characters, modelling a link shortener. */
export function tngSmsShortenLinks(text: string, length: number): string {
  const filler = 'x'.repeat(Math.max(0, length));
  return text.replace(/\b(?:https?:\/\/|www\.)\S+/gi, (m) => {
    const trail = /[.,;:!?)\]'"]+$/.exec(m)?.[0] ?? '';
    return filler + trail;
  });
}

/** Expands the merge tokens of a template into its shortest, expected and longest versions and lists unknown tokens. */
export function tngSmsMergeRange(text: string, fields: readonly TngSmsMergeField[]): TngSmsMergeRange {
  const byKey = new Map(fields.map((f) => [tngSmsTokenKey(f.token), f]));
  const unknown: string[] = [];
  const build = (mode: 'min' | 'expected' | 'max') =>
    text.replace(tngSmsTokenPattern(), (whole, name: string) => {
      const f = byKey.get(name);
      if (!f) {
        if (mode === 'expected' && !unknown.includes(whole)) unknown.push(whole);
        return whole;
      }
      const sample = f.sample ?? '';
      if (mode === 'min') return '';
      if (mode === 'expected') return sample;
      const limit = f.maxLength ?? 0;
      const chars = Array.from(sample);
      if (limit <= chars.length) return sample;
      const pad = chars.length ? chars[chars.length - 1] : 'x';
      return sample + pad.repeat(limit - chars.length);
    });
  const expected = build('expected');
  return { min: build('min'), expected, max: build('max'), unknown };
}
