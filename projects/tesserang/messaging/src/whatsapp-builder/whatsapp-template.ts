// Pure helpers for the WhatsApp template builder: model types, limits, variable parsing, markup parsing,
// validation and the Cloud API payload shape. No DOM access except `tngWhatsappRenderFormatting`, which only
// builds nodes with createElement and createTextNode (never innerHTML).

/** Template category. */
export type TngWhatsappCategory = 'marketing' | 'utility' | 'authentication';
/** What the header holds. */
export type TngWhatsappHeaderType = 'none' | 'text' | 'image' | 'video' | 'document' | 'location';
/** `number` uses `{{1}}`, `{{2}}`; `name` uses `{{first_name}}`. */
export type TngWhatsappVariableStyle = 'number' | 'name';

/** The optional header of a template. */
export interface TngWhatsappHeader {
  type: TngWhatsappHeaderType;
  /** Header text (type `text`); may contain one variable. */
  text?: string;
  /** Address of a sample image, used by the preview only (https images that load are shown). */
  mediaUrl?: string;
  /** Example for the header: the sample value of the text variable, or a sample media address or handle for media headers. */
  example?: string;
}

/** The body: text with variables, plus one example per variable. */
export interface TngWhatsappBody {
  text: string;
  /** Example values. With numbers, `examples[0]` belongs to `{{1}}`; with names, in order of first appearance. */
  examples: string[];
}

/** A quick-reply button. */
export interface TngWhatsappQuickReply { type: 'quick_reply'; text: string }
/** A URL button; the address may end with `{{1}}`. */
export interface TngWhatsappUrlButton {
  type: 'url';
  text: string;
  url: string;
  /** A sample full address, required when `url` ends with a variable. */
  example?: string;
}
/** A call button. */
export interface TngWhatsappPhoneButton { type: 'phone'; text: string; phone: string }
/** A copy-code button. */
export interface TngWhatsappCopyCodeButton { type: 'copy_code'; example: string }
/** Any button. */
export type TngWhatsappButton =
  | TngWhatsappQuickReply
  | TngWhatsappUrlButton
  | TngWhatsappPhoneButton
  | TngWhatsappCopyCodeButton;

/** A message template. */
export interface TngWhatsappTemplate {
  name: string;
  language: string;
  category: TngWhatsappCategory;
  header?: TngWhatsappHeader;
  body: TngWhatsappBody;
  footer?: { text: string };
  buttons?: TngWhatsappButton[];
}

/**
 * Limits and rules the builder enforces. The defaults were written from memory of the public WhatsApp Business
 * Platform (Cloud API) documentation and are defaults that may change: check the current WhatsApp Business Platform
 * docs and override any value through the `limits` input. Only the rules listed here are enforced.
 */
export interface TngWhatsappLimits {
  /** Maximum template name length (default 512). */
  nameMaxLength: number;
  /** Maximum header text length (default 60). */
  headerTextMaxLength: number;
  /** Maximum body length (default 1024). */
  bodyMaxLength: number;
  /** Maximum footer length (default 60). */
  footerMaxLength: number;
  /** Maximum length of a button label (default 25). */
  buttonTextMaxLength: number;
  /** Maximum buttons in total (default 10). */
  maxButtons: number;
  /** Maximum quick-reply buttons (default 10). */
  maxQuickReplies: number;
  /** Maximum URL buttons (default 2). */
  maxUrlButtons: number;
  /** Maximum phone buttons (default 1). */
  maxPhoneButtons: number;
  /** Maximum copy-code buttons (default 1). */
  maxCopyCodeButtons: number;
  /** Maximum different variables in the header text (default 1). */
  maxHeaderVariables: number;
  /** Maximum length of a button address (default 2000). */
  urlMaxLength: number;
  /** Maximum length of a phone number (default 20). */
  phoneMaxLength: number;
  /** Maximum length of the copy-code example (default 15). */
  copyCodeMaxLength: number;
  /** When true, quick-reply buttons must sit together, not split by other button types (default true). */
  groupQuickReplies: boolean;
  /** When true, a media header needs an example (default true; reported as a warning). */
  requireMediaExample: boolean;
  /** When true, button addresses must use https (default false). */
  requireHttpsUrl: boolean;
  /** When false, variables in the footer are an error (default false). */
  allowFooterVariables: boolean;
}

/** The default limits. These are defaults that may change: check the current WhatsApp Business Platform docs. */
export const TNG_WHATSAPP_DEFAULT_LIMITS: Readonly<TngWhatsappLimits> = {
  nameMaxLength: 512,
  headerTextMaxLength: 60,
  bodyMaxLength: 1024,
  footerMaxLength: 60,
  buttonTextMaxLength: 25,
  maxButtons: 10,
  maxQuickReplies: 10,
  maxUrlButtons: 2,
  maxPhoneButtons: 1,
  maxCopyCodeButtons: 1,
  maxHeaderVariables: 1,
  urlMaxLength: 2000,
  phoneMaxLength: 20,
  copyCodeMaxLength: 15,
  groupQuickReplies: true,
  requireMediaExample: true,
  requireHttpsUrl: false,
  allowFooterVariables: false,
};

/** Merges overrides over the default limits; ignores values that are not usable numbers or booleans. */
export function tngWhatsappLimits(overrides?: Partial<TngWhatsappLimits> | null): TngWhatsappLimits {
  const out: Record<string, number | boolean> = { ...TNG_WHATSAPP_DEFAULT_LIMITS };
  if (overrides) {
    for (const [k, v] of Object.entries(overrides)) {
      if (!(k in out)) continue;
      if (typeof out[k] === 'number' && typeof v === 'number' && Number.isFinite(v) && v >= 0) out[k] = v;
      else if (typeof out[k] === 'boolean' && typeof v === 'boolean') out[k] = v;
    }
  }
  return out as unknown as TngWhatsappLimits;
}

/** An empty template. */
export function tngWhatsappEmptyTemplate(): TngWhatsappTemplate {
  return { name: '', language: 'en_US', category: 'utility', header: { type: 'none' }, body: { text: '', examples: [] }, buttons: [] };
}

/** Counts characters by code point (so an emoji counts as one). */
export function tngWhatsappLength(text: string): number {
  let n = 0;
  for (const _ of text) n++; // eslint-disable-line @typescript-eslint/no-unused-vars
  return n;
}

// ---------------------------------------------------------------------------------------------------------------
// Variables

/** One `{{...}}` token found in a text. */
export interface TngWhatsappVariable {
  /** The token as written, for example `{{1}}`. */
  token: string;
  /** The text between the braces. */
  key: string;
  start: number;
  end: number;
  /** False when the key does not fit the style (number: 1 to 999; name: lowercase letters, digits, underscores, starting with a letter). */
  valid: boolean;
}

const VAR_RE = /\{\{([^{}]*)\}\}/g;
const NUMBER_KEY = /^[1-9][0-9]{0,2}$/;
const NAME_KEY = /^[a-z][a-z0-9_]*$/;

/** Finds every `{{...}}` token of a text. */
export function tngWhatsappVariables(text: string, style: TngWhatsappVariableStyle = 'number'): TngWhatsappVariable[] {
  const out: TngWhatsappVariable[] = [];
  const re = new RegExp(VAR_RE.source, 'g');
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const key = m[1];
    out.push({ token: m[0], key, start: m.index, end: m.index + m[0].length, valid: (style === 'number' ? NUMBER_KEY : NAME_KEY).test(key) });
  }
  return out;
}

/** One distinct valid variable and where its example lives in `examples`. */
export interface TngWhatsappVariableKey {
  key: string;
  /** Position in the `examples` array. */
  index: number;
}

/** The distinct valid variables: numbers ascending (index = number - 1), names in order of first appearance. */
export function tngWhatsappVariableKeys(text: string, style: TngWhatsappVariableStyle = 'number'): TngWhatsappVariableKey[] {
  const seen = new Set<string>();
  const keys: string[] = [];
  for (const v of tngWhatsappVariables(text, style)) {
    if (v.valid && !seen.has(v.key)) {
      seen.add(v.key);
      keys.push(v.key);
    }
  }
  if (style === 'number') {
    keys.sort((a, b) => Number(a) - Number(b));
    return keys.map((key) => ({ key, index: Number(key) - 1 }));
  }
  return keys.map((key, index) => ({ key, index }));
}

/** The next free variable for the style: `{{3}}` after `{{1}}` and `{{2}}`, or `{{variable_1}}`. */
export function tngWhatsappNextVariable(text: string, style: TngWhatsappVariableStyle = 'number'): string {
  const keys = tngWhatsappVariableKeys(text, style).map((k) => k.key);
  if (style === 'number') {
    const max = keys.reduce((m, k) => Math.max(m, Number(k)), 0);
    return `{{${Math.min(max + 1, 999)}}}`;
  }
  let n = 1;
  while (keys.includes(`variable_${n}`)) n++;
  return `{{variable_${n}}}`;
}

/** Returns a copy of `examples` with `value` stored at `index` (gaps filled with empty strings). */
export function tngWhatsappSetExample(examples: readonly string[], index: number, value: string): string[] {
  if (!Number.isInteger(index) || index < 0 || index > 998) return [...examples];
  const out = [...examples];
  while (out.length <= index) out.push('');
  out[index] = value;
  return out;
}

/** Replaces each valid variable with its example; a variable without an example stays as written. */
export function tngWhatsappSubstitute(text: string, style: TngWhatsappVariableStyle, examples: readonly string[]): string {
  const map = new Map(tngWhatsappVariableKeys(text, style).map((k) => [k.key, k.index]));
  return text.replace(new RegExp(VAR_RE.source, 'g'), (token: string, key: string) => {
    const i = map.get(key);
    const ex = i === undefined ? '' : (examples[i] ?? '');
    return ex.trim() ? ex : token;
  });
}

/** Guesses the style a text uses: `name` when any variable is a valid name, otherwise `number`. */
export function tngWhatsappDetectStyle(text: string): TngWhatsappVariableStyle {
  return tngWhatsappVariables(text, 'name').some((v) => v.valid) ? 'name' : 'number';
}

// ---------------------------------------------------------------------------------------------------------------
// Formatting markup

/** A node of the parsed markup. */
export type TngWhatsappNode =
  | { type: 'text'; text: string }
  | { type: 'br' }
  | { type: 'bold' | 'italic' | 'strike' | 'mono'; children: TngWhatsappNode[] };

const MARKS: Record<string, 'bold' | 'italic' | 'strike'> = { '*': 'bold', _: 'italic', '~': 'strike' };
const isWord = (c: string): boolean => /[\p{L}\p{N}]/u.test(c);
const isSpace = (c: string): boolean => /\s/.test(c);

function findClose(s: string, from: number, mark: string): number {
  for (let j = from + 2; j < s.length; j++) {
    const c = s[j];
    if (c === '\n') return -1;
    if (c === '`' && s.startsWith('```', j)) {
      const end = s.indexOf('```', j + 3);
      if (end > j + 3) {
        j = end + 2;
        continue;
      }
    }
    if (c === mark && !isSpace(s[j - 1]) && s[j - 1] !== mark && (j + 1 >= s.length || !isWord(s[j + 1]))) return j;
  }
  return -1;
}

function parseInto(s: string, out: TngWhatsappNode[], depth: number): void {
  let buf = '';
  const flush = () => {
    if (buf) {
      out.push({ type: 'text', text: buf });
      buf = '';
    }
  };
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '\n') {
      flush();
      out.push({ type: 'br' });
      i++;
      continue;
    }
    if (c === '`' && s.startsWith('```', i)) {
      const end = s.indexOf('```', i + 3);
      if (end > i + 3) {
        flush();
        out.push({ type: 'mono', children: [{ type: 'text', text: s.slice(i + 3, end) }] });
        i = end + 3;
        continue;
      }
    }
    const kind = MARKS[c];
    if (kind && depth < 8) {
      const prev = i > 0 ? s[i - 1] : '';
      const next = s[i + 1] ?? '';
      if ((i === 0 || !isWord(prev)) && next && !isSpace(next) && next !== c) {
        const close = findClose(s, i, c);
        if (close > 0) {
          flush();
          const children: TngWhatsappNode[] = [];
          parseInto(s.slice(i + 1, close), children, depth + 1);
          out.push({ type: kind, children });
          i = close + 1;
          continue;
        }
      }
    }
    buf += c;
    i++;
  }
  flush();
}

/**
 * Parses WhatsApp markup (`*bold*`, `_italic_`, `~strike~`, triple-backtick monospace and line breaks) into a tree.
 * An approximation of the app's behaviour: a marker opens after whitespace or punctuation and before a non-space
 * character, closes after a non-space character and before a non-letter, stays within one line (monospace may span
 * lines), and unmatched markers stay literal text. Never throws and never produces HTML.
 */
export function tngWhatsappParseFormatting(source: string): TngWhatsappNode[] {
  const out: TngWhatsappNode[] = [];
  parseInto(String(source ?? ''), out, 0);
  return out;
}

const TAGS = { bold: 'strong', italic: 'em', strike: 's', mono: 'code' } as const;

/** Appends DOM nodes for a parsed tree to `parent`. Built with createElement and createTextNode only: text is never parsed as HTML. */
export function tngWhatsappRenderFormatting(nodes: readonly TngWhatsappNode[], doc: Document, parent: Node): void {
  for (const n of nodes) {
    if (n.type === 'text') parent.appendChild(doc.createTextNode(n.text));
    else if (n.type === 'br') parent.appendChild(doc.createElement('br'));
    else {
      const el = doc.createElement(TAGS[n.type]);
      if (n.type === 'mono') el.className = 'tng-wab__mono';
      tngWhatsappRenderFormatting(n.children, doc, el);
      parent.appendChild(el);
    }
  }
}

/** The text of a parsed tree without markers or tags. */
export function tngWhatsappPlainText(nodes: readonly TngWhatsappNode[]): string {
  return nodes.map((n) => (n.type === 'text' ? n.text : n.type === 'br' ? '\n' : tngWhatsappPlainText(n.children))).join('');
}

/** The markers each format uses. */
export type TngWhatsappMark = 'bold' | 'italic' | 'strike' | 'mono';
const MARKERS: Record<TngWhatsappMark, string> = { bold: '*', italic: '_', strike: '~', mono: '```' };

/** The result of editing a text: new text and new selection. */
export interface TngWhatsappEdit {
  text: string;
  start: number;
  end: number;
}

/**
 * Wraps the selection in a marker, or removes the marker when the selection is already wrapped. With an empty
 * selection it inserts a pair and puts the caret between.
 */
export function tngWhatsappWrap(text: string, start: number, end: number, mark: TngWhatsappMark): TngWhatsappEdit {
  const m = MARKERS[mark];
  const a = Math.max(0, Math.min(start, end, text.length));
  const b = Math.min(text.length, Math.max(start, end));
  const sel = text.slice(a, b);
  if (a >= m.length && text.slice(a - m.length, a) === m && text.slice(b, b + m.length) === m) {
    return { text: text.slice(0, a - m.length) + sel + text.slice(b + m.length), start: a - m.length, end: b - m.length };
  }
  if (sel.length > 2 * m.length && sel.startsWith(m) && sel.endsWith(m)) {
    const inner = sel.slice(m.length, sel.length - m.length);
    return { text: text.slice(0, a) + inner + text.slice(b), start: a, end: a + inner.length };
  }
  return { text: text.slice(0, a) + m + sel + m + text.slice(b), start: a + m.length, end: b + m.length };
}

/** Inserts `value` at the selection (replacing it) and puts the caret after it. */
export function tngWhatsappInsert(text: string, start: number, end: number, value: string): TngWhatsappEdit {
  const a = Math.max(0, Math.min(start, end, text.length));
  const b = Math.min(text.length, Math.max(start, end));
  const caret = a + value.length;
  return { text: text.slice(0, a) + value + text.slice(b), start: caret, end: caret };
}

// ---------------------------------------------------------------------------------------------------------------
// Name

/** True for a name of lowercase letters, digits and underscores, not empty and at most `max` long. */
export function tngWhatsappNameValid(name: string, max = TNG_WHATSAPP_DEFAULT_LIMITS.nameMaxLength): boolean {
  return /^[a-z0-9_]+$/.test(name) && name.length <= max;
}

// ---------------------------------------------------------------------------------------------------------------
// Validation

/** How serious an issue is: `error` blocks `valid`. */
export type TngWhatsappSeverity = 'error' | 'warning' | 'info';

/** One validation finding. */
export interface TngWhatsappIssue {
  /** Stable code, a key of the messages table. */
  code: string;
  severity: TngWhatsappSeverity;
  /** The field to focus: `name`, `language`, `header.text`, `body`, `body.example.0`, `footer`, `button.1.text` and so on. */
  field: string;
  /** Values for the placeholders of the message. */
  params?: Record<string, string | number>;
}

/** The English messages, keyed by issue code; placeholders look like `{max}`. Pass your own table to translate. */
export const TNG_WHATSAPP_MESSAGES: Readonly<Record<string, string>> = {
  'name.required': 'Give the template a name.',
  'name.pattern': 'The name may only use lowercase letters, numbers and underscores.',
  'name.max': 'The name is {count} characters; the limit is {max}.',
  'language.required': 'Choose a language.',
  'language.format': 'The language code looks unusual (expected like en or en_US).',
  'header.text.required': 'The header text is empty.',
  'header.text.max': 'The header text is {count} characters; the limit is {max}.',
  'header.variables.max': 'The header can have at most {max} variable(s).',
  'header.variable.invalid': 'The header variable {token} does not fit the variable style.',
  'header.variable.sequence': 'The header variable must be {{1}}.',
  'header.variable.example': 'Add an example for the header variable.',
  'header.example.media': 'Add an example for the media header.',
  'header.mediaUrl.https': 'The preview only shows images served over https.',
  'body.required': 'The body is empty.',
  'body.max': 'The body is {count} characters; the limit is {max}.',
  'variable.invalid': 'The variable {token} does not fit the variable style.',
  'variable.malformed': 'The body has an unclosed or stray brace pair.',
  'variable.sequence': 'Variables must be numbered in sequence starting at {{1}}.',
  'variable.start': 'A variable cannot be at the very start of the body.',
  'variable.end': 'A variable cannot be at the very end of the body.',
  'variable.adjacent': 'Two variables cannot sit right next to each other.',
  'variable.example': 'Add an example for {token}.',
  'footer.max': 'The footer is {count} characters; the limit is {max}.',
  'footer.variables': 'The footer cannot contain variables.',
  'buttons.max': 'There are {count} buttons; the limit is {max}.',
  'buttons.quickReply.max': 'There are {count} quick replies; the limit is {max}.',
  'buttons.url.max': 'There are {count} URL buttons; the limit is {max}.',
  'buttons.phone.max': 'There are {count} phone buttons; the limit is {max}.',
  'buttons.copyCode.max': 'There are {count} copy-code buttons; the limit is {max}.',
  'buttons.grouped': 'Keep the quick-reply buttons together, not split by other buttons.',
  'button.text.required': 'Button {n} needs a label.',
  'button.text.max': 'Button {n} label is {count} characters; the limit is {max}.',
  'button.url.required': 'Button {n} needs an address.',
  'button.url.invalid': 'Button {n} address is not a valid web address.',
  'button.url.https': 'Button {n} address must start with https.',
  'button.url.max': 'Button {n} address is {count} characters; the limit is {max}.',
  'button.url.variable': 'Button {n}: only one {{1}} at the very end of the address is allowed.',
  'button.url.example': 'Button {n} needs an example address for its variable.',
  'button.url.examplePrefix': 'Button {n} example should start with the fixed part of the address.',
  'button.phone.required': 'Button {n} needs a phone number.',
  'button.phone.invalid': 'Button {n} phone number has unexpected characters.',
  'button.phone.max': 'Button {n} phone number is {count} characters; the limit is {max}.',
  'button.copy.required': 'Button {n} needs an example code.',
  'button.copy.max': 'Button {n} example code is {count} characters; the limit is {max}.',
};

/** Fills the `{placeholders}` of a message. */
export function tngWhatsappFormat(message: string, params?: Record<string, string | number>): string {
  return params ? message.replace(/\{([a-zA-Z]+)\}/g, (all, k: string) => (k in params ? String(params[k]) : all)) : message;
}

/** The text of an issue from a messages table (defaults to English; falls back to the code). */
export function tngWhatsappIssueText(issue: TngWhatsappIssue, messages: Readonly<Record<string, string>> = TNG_WHATSAPP_MESSAGES): string {
  const m = messages[issue.code] ?? TNG_WHATSAPP_MESSAGES[issue.code] ?? issue.code;
  return tngWhatsappFormat(m, issue.params);
}

function checkVariables(
  text: string,
  style: TngWhatsappVariableStyle,
  examples: (index: number) => string,
  fieldOf: (index: number) => string,
  issues: TngWhatsappIssue[],
  opts: { edges: boolean; prefix: string },
): void {
  const vars = tngWhatsappVariables(text, style);
  const code = (c: string) => (opts.prefix ? `${opts.prefix}.${c}` : c);
  const field = opts.prefix === 'header' ? 'header.text' : 'body';
  const bad = new Set<string>();
  for (const v of vars) if (!v.valid && !bad.has(v.token)) {
    bad.add(v.token);
    issues.push({ code: code('variable.invalid'), severity: 'error', field, params: { token: v.token } });
  }
  if (/\{\{|\}\}/.test(text.replace(new RegExp(VAR_RE.source, 'g'), ''))) {
    issues.push({ code: 'variable.malformed', severity: 'error', field });
  }
  const keys = tngWhatsappVariableKeys(text, style);
  if (style === 'number' && keys.some((k, i) => Number(k.key) !== i + 1)) {
    issues.push({ code: code('variable.sequence'), severity: 'error', field });
  }
  if (opts.edges && vars.length) {
    const lead = text.length - text.trimStart().length;
    const tail = text.trimEnd().length;
    if (vars.some((v) => v.start === lead)) issues.push({ code: 'variable.start', severity: 'error', field });
    if (vars.some((v) => v.end === tail)) issues.push({ code: 'variable.end', severity: 'error', field });
    if (vars.some((v, i) => i > 0 && vars[i - 1].end === v.start)) issues.push({ code: 'variable.adjacent', severity: 'error', field });
  }
  for (const k of keys) {
    if (!examples(k.index).trim()) {
      issues.push({ code: code('variable.example'), severity: 'error', field: fieldOf(k.index), params: { token: `{{${k.key}}}`, key: k.key } });
    }
  }
}

function parseUrlParts(raw: string): { base: string; hasVar: boolean; badVar: boolean } {
  const trimmed = raw.trim();
  const hasVar = trimmed.endsWith('{{1}}');
  const base = hasVar ? trimmed.slice(0, -5) : trimmed;
  return { base, hasVar, badVar: base.includes('{{') || base.includes('}}') };
}

/**
 * Validates a template against the rules in `limits` and the variable rules. Returns findings in field order; the
 * template is valid when none has severity `error`.
 */
export function tngWhatsappValidate(
  template: TngWhatsappTemplate,
  style: TngWhatsappVariableStyle = 'number',
  limitsInput?: Partial<TngWhatsappLimits> | null,
): TngWhatsappIssue[] {
  const L = tngWhatsappLimits(limitsInput);
  const issues: TngWhatsappIssue[] = [];
  const push = (code: string, severity: TngWhatsappSeverity, field: string, params?: Record<string, string | number>) =>
    issues.push({ code, severity, field, params });

  // name and language
  const name = template.name ?? '';
  if (!name) push('name.required', 'error', 'name');
  else {
    if (!/^[a-z0-9_]+$/.test(name)) push('name.pattern', 'error', 'name');
    if (name.length > L.nameMaxLength) push('name.max', 'error', 'name', { count: name.length, max: L.nameMaxLength });
  }
  if (!template.language) push('language.required', 'error', 'language');
  else if (!/^[a-z]{2,3}(_[A-Z]{2})?$/.test(template.language)) push('language.format', 'warning', 'language');

  // header
  const h = template.header;
  if (h && h.type === 'text') {
    const text = h.text ?? '';
    if (!text.trim()) push('header.text.required', 'error', 'header.text');
    const len = tngWhatsappLength(text);
    if (len > L.headerTextMaxLength) push('header.text.max', 'error', 'header.text', { count: len, max: L.headerTextMaxLength });
    const distinct = tngWhatsappVariableKeys(text, style).length;
    if (distinct > L.maxHeaderVariables) push('header.variables.max', 'error', 'header.text', { max: L.maxHeaderVariables });
    checkVariables(text, style, () => h.example ?? '', () => 'header.example', issues, { edges: false, prefix: 'header' });
  } else if (h && (h.type === 'image' || h.type === 'video' || h.type === 'document')) {
    if (L.requireMediaExample && !(h.example ?? '').trim() && !(h.mediaUrl ?? '').trim()) push('header.example.media', 'warning', 'header.example');
    if (h.type === 'image' && (h.mediaUrl ?? '').trim() && !/^https:\/\//i.test(h.mediaUrl!.trim())) push('header.mediaUrl.https', 'warning', 'header.mediaUrl');
  }

  // body
  const body = template.body?.text ?? '';
  const bodyExamples = template.body?.examples ?? [];
  if (!body.trim()) push('body.required', 'error', 'body');
  const blen = tngWhatsappLength(body);
  if (blen > L.bodyMaxLength) push('body.max', 'error', 'body', { count: blen, max: L.bodyMaxLength });
  checkVariables(body, style, (i) => bodyExamples[i] ?? '', (i) => `body.example.${i}`, issues, { edges: true, prefix: '' });

  // footer
  const footer = template.footer?.text ?? '';
  const flen = tngWhatsappLength(footer);
  if (flen > L.footerMaxLength) push('footer.max', 'error', 'footer', { count: flen, max: L.footerMaxLength });
  if (!L.allowFooterVariables && /\{\{[^{}]*\}\}/.test(footer)) push('footer.variables', 'error', 'footer');

  // buttons
  const buttons = template.buttons ?? [];
  if (buttons.length > L.maxButtons) push('buttons.max', 'error', 'buttons', { count: buttons.length, max: L.maxButtons });
  const count = (t: string) => buttons.filter((b) => b.type === t).length;
  const groups: [string, string, number][] = [
    ['quick_reply', 'buttons.quickReply.max', L.maxQuickReplies],
    ['url', 'buttons.url.max', L.maxUrlButtons],
    ['phone', 'buttons.phone.max', L.maxPhoneButtons],
    ['copy_code', 'buttons.copyCode.max', L.maxCopyCodeButtons],
  ];
  for (const [type, code, max] of groups) {
    const c = count(type);
    if (c > max) push(code, 'error', 'buttons', { count: c, max });
  }
  if (L.groupQuickReplies) {
    const idx = buttons.map((b, i) => (b.type === 'quick_reply' ? i : -1)).filter((i) => i >= 0);
    if (idx.length && idx[idx.length - 1] - idx[0] + 1 !== idx.length) push('buttons.grouped', 'error', `button.${idx[0]}.text`);
  }
  buttons.forEach((b, i) => {
    const n = i + 1;
    const f = (s: string) => `button.${i}.${s}`;
    if (b.type !== 'copy_code') {
      const text = b.text ?? '';
      const len = tngWhatsappLength(text);
      if (!text.trim()) push('button.text.required', 'error', f('text'), { n });
      else if (len > L.buttonTextMaxLength) push('button.text.max', 'error', f('text'), { n, count: len, max: L.buttonTextMaxLength });
    }
    if (b.type === 'url') {
      const raw = (b.url ?? '').trim();
      if (!raw) push('button.url.required', 'error', f('url'), { n });
      else {
        const { base, hasVar, badVar } = parseUrlParts(raw);
        if (badVar) push('button.url.variable', 'error', f('url'), { n });
        let ok = false;
        try {
          const u = new URL(base);
          ok = u.protocol === 'https:' || u.protocol === 'http:';
          if (ok && L.requireHttpsUrl && u.protocol !== 'https:') push('button.url.https', 'error', f('url'), { n });
        } catch {
          ok = false;
        }
        if (!ok) push('button.url.invalid', 'error', f('url'), { n });
        if (raw.length > L.urlMaxLength) push('button.url.max', 'error', f('url'), { n, count: raw.length, max: L.urlMaxLength });
        if (hasVar) {
          const ex = (b.example ?? '').trim();
          if (!ex) push('button.url.example', 'error', f('example'), { n });
          else if (!ex.startsWith(base)) push('button.url.examplePrefix', 'warning', f('example'), { n });
        }
      }
    } else if (b.type === 'phone') {
      const phone = (b.phone ?? '').trim();
      if (!phone) push('button.phone.required', 'error', f('phone'), { n });
      else {
        if (!/^\+?[0-9 ()\-.]+$/.test(phone) || !/[0-9]/.test(phone)) push('button.phone.invalid', 'error', f('phone'), { n });
        if (phone.length > L.phoneMaxLength) push('button.phone.max', 'error', f('phone'), { n, count: phone.length, max: L.phoneMaxLength });
      }
    } else if (b.type === 'copy_code') {
      const ex = b.example ?? '';
      if (!ex.trim()) push('button.copy.required', 'error', f('example'), { n });
      else if (ex.length > L.copyCodeMaxLength) push('button.copy.max', 'error', f('example'), { n, count: ex.length, max: L.copyCodeMaxLength });
    }
  });
  return issues;
}

// ---------------------------------------------------------------------------------------------------------------
// Cloud API payload

/** A component of the template-creation body. */
export interface TngWhatsappPayloadComponent {
  type: 'HEADER' | 'BODY' | 'FOOTER' | 'BUTTONS';
  format?: string;
  text?: string;
  example?: Record<string, unknown>;
  buttons?: Record<string, unknown>[];
}

/** The body used to create a template. */
export interface TngWhatsappCloudApiPayload {
  name: string;
  language: string;
  category: string;
  parameter_format?: 'NAMED' | 'POSITIONAL';
  components: TngWhatsappPayloadComponent[];
}

/**
 * Builds the JSON body used to create a message template (components array with HEADER, BODY, FOOTER, BUTTONS and
 * example fields) as best known from the public docs. A convenience that matches the documented shape at the time
 * of writing: verify against the current WhatsApp Business Platform docs before use. It does not call any API.
 * Authentication templates have their own fixed format on the platform, which this export does not model.
 */
export function tngWhatsappToCloudApiPayload(
  template: TngWhatsappTemplate,
  style: TngWhatsappVariableStyle = 'number',
): TngWhatsappCloudApiPayload {
  const components: TngWhatsappPayloadComponent[] = [];
  const named = style === 'name';
  const examplesOf = (text: string, ex: readonly string[]) => tngWhatsappVariableKeys(text, style).map((k) => ({ key: k.key, value: ex[k.index] ?? '' }));

  const h = template.header;
  if (h && h.type !== 'none') {
    if (h.type === 'text') {
      const text = h.text ?? '';
      const comp: TngWhatsappPayloadComponent = { type: 'HEADER', format: 'TEXT', text };
      const vars = tngWhatsappVariableKeys(text, style);
      if (vars.length) {
        comp.example = named
          ? { header_text_named_params: vars.map((k) => ({ param_name: k.key, example: h.example ?? '' })) }
          : { header_text: [h.example ?? ''] };
      }
      components.push(comp);
    } else {
      const comp: TngWhatsappPayloadComponent = { type: 'HEADER', format: h.type.toUpperCase() };
      const sample = (h.example ?? '').trim() || (h.mediaUrl ?? '').trim();
      if (h.type !== 'location' && sample) comp.example = { header_handle: [sample] };
      components.push(comp);
    }
  }

  const bodyText = template.body?.text ?? '';
  const body: TngWhatsappPayloadComponent = { type: 'BODY', text: bodyText };
  const ex = examplesOf(bodyText, template.body?.examples ?? []);
  if (ex.length) {
    body.example = named
      ? { body_text_named_params: ex.map((e) => ({ param_name: e.key, example: e.value })) }
      : { body_text: [ex.map((e) => e.value)] };
  }
  components.push(body);

  const footer = template.footer?.text ?? '';
  if (footer) components.push({ type: 'FOOTER', text: footer });

  const buttons = template.buttons ?? [];
  if (buttons.length) {
    components.push({
      type: 'BUTTONS',
      buttons: buttons.map((b): Record<string, unknown> => {
        switch (b.type) {
          case 'quick_reply':
            return { type: 'QUICK_REPLY', text: b.text };
          case 'url': {
            const out: Record<string, unknown> = { type: 'URL', text: b.text, url: b.url };
            if ((b.url ?? '').trim().endsWith('{{1}}')) out['example'] = [b.example ?? ''];
            return out;
          }
          case 'phone':
            return { type: 'PHONE_NUMBER', text: b.text, phone_number: b.phone };
          default:
            return { type: 'COPY_CODE', example: b.example };
        }
      }),
    });
  }

  const payload: TngWhatsappCloudApiPayload = {
    name: template.name,
    language: template.language,
    category: String(template.category).toUpperCase(),
    components,
  };
  if (named) payload.parameter_format = 'NAMED';
  return payload;
}

/** What `tngWhatsappFromPayload` returns. */
export interface TngWhatsappImportResult {
  template: TngWhatsappTemplate;
  variableStyle: TngWhatsappVariableStyle;
  /** Things that were present but not understood. */
  warnings: string[];
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/**
 * Best-effort import of a creation body (an object or a JSON string) into a template. Unknown parts are skipped and
 * listed in `warnings`; it never throws. The shape it reads is the documented one at the time of writing: verify it.
 */
export function tngWhatsappFromPayload(payload: unknown): TngWhatsappImportResult {
  const warnings: string[] = [];
  let src: Record<string, unknown> = {};
  if (typeof payload === 'string') {
    try {
      src = rec(JSON.parse(payload));
    } catch {
      warnings.push('The payload is not valid JSON.');
    }
  } else src = rec(payload);

  const t = tngWhatsappEmptyTemplate();
  t.name = str(src['name']);
  t.language = str(src['language']) || t.language;
  const cat = str(src['category']).toLowerCase();
  if (cat === 'marketing' || cat === 'utility' || cat === 'authentication') t.category = cat;
  else if (cat) warnings.push(`Unknown category "${cat}".`);

  const comps = Array.isArray(src['components']) ? src['components'] : [];
  const buttons: TngWhatsappButton[] = [];
  let named = str(src['parameter_format']).toUpperCase() === 'NAMED';

  for (const raw of comps) {
    const c = rec(raw);
    const type = str(c['type']).toUpperCase();
    const ex = rec(c['example']);
    if (type === 'HEADER') {
      const format = str(c['format']).toLowerCase();
      if (format === 'text') {
        const namedEx = Array.isArray(ex['header_text_named_params']) ? ex['header_text_named_params'] : null;
        if (namedEx) named = true;
        const first = namedEx ? str(rec(namedEx[0])['example']) : Array.isArray(ex['header_text']) ? str(ex['header_text'][0]) : '';
        t.header = { type: 'text', text: str(c['text']), example: first };
      } else if (format === 'image' || format === 'video' || format === 'document' || format === 'location') {
        const handle = Array.isArray(ex['header_handle']) ? str(ex['header_handle'][0]) : '';
        t.header = { type: format, example: handle };
      } else warnings.push(`Unknown header format "${format}".`);
    } else if (type === 'BODY') {
      const text = str(c['text']);
      let examples: string[] = [];
      if (Array.isArray(ex['body_text_named_params'])) {
        named = true;
        const list = ex['body_text_named_params'] as unknown[];
        const byName = new Map(list.map((p) => [str(rec(p)['param_name']), str(rec(p)['example'])]));
        examples = tngWhatsappVariableKeys(text, 'name').map((k) => byName.get(k.key) ?? '');
      } else if (Array.isArray(ex['body_text']) && Array.isArray(ex['body_text'][0])) {
        examples = (ex['body_text'][0] as unknown[]).map(str);
      }
      t.body = { text, examples };
    } else if (type === 'FOOTER') {
      t.footer = { text: str(c['text']) };
    } else if (type === 'BUTTONS') {
      for (const braw of Array.isArray(c['buttons']) ? c['buttons'] : []) {
        const b = rec(braw);
        const bt = str(b['type']).toUpperCase();
        if (bt === 'QUICK_REPLY') buttons.push({ type: 'quick_reply', text: str(b['text']) });
        else if (bt === 'URL') {
          const e = Array.isArray(b['example']) ? str(b['example'][0]) : str(b['example']);
          buttons.push({ type: 'url', text: str(b['text']), url: str(b['url']), example: e });
        } else if (bt === 'PHONE_NUMBER') buttons.push({ type: 'phone', text: str(b['text']), phone: str(b['phone_number']) });
        else if (bt === 'COPY_CODE') buttons.push({ type: 'copy_code', example: Array.isArray(b['example']) ? str(b['example'][0]) : str(b['example']) });
        else warnings.push(`Unknown button type "${bt}".`);
      }
    } else if (type) warnings.push(`Unknown component "${type}".`);
  }
  t.buttons = buttons;
  const style: TngWhatsappVariableStyle = named ? 'name' : 'number';
  return { template: t, variableStyle: style, warnings };
}
