import type { TngCompletionContext, TngCompletionItem, TngCompletionProvider } from 'tesserang/editors';
import type { ApiEntry, ApiRow } from '../shared/api.generated';

/** What the playground completions are built from. The page passes the generated API data; tests pass small samples. */
export interface PlaygroundCompleteData {
  /** Names of the Tesserang exports that are in scope in the class tab. */
  names: readonly string[];
  /** Members per class (api.generated). */
  api: Record<string, Pick<ApiEntry, 'selector' | 'description'> & Partial<Pick<ApiEntry, 'inputs' | 'outputs' | 'models'>>>;
  /** Selector token to class (selectors.generated). */
  selectors: Record<string, string>;
}

/** A field or method found in the class body. */
export interface ClassMember {
  name: string;
  kind: 'property' | 'function';
  /** True for `private`, `protected` and `#name`: not reachable from the template. */
  hidden: boolean;
  /** True for fields made with `signal()`, `model()` or `linkedSignal()` (they have `set`, `update` and `asReadonly`). */
  writable: boolean;
  detail: string;
}

// ---- shared helpers

const MAX_BODY = 200_000;

/** The first sentence of a description, without markup, for the one-line detail. */
export function firstSentence(text: string | undefined, max = 90): string {
  if (!text) return '';
  const plain = text.replace(/`/g, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const end = plain.search(/[.!?](\s|$)/);
  const s = end >= 0 ? plain.slice(0, end + 1) : plain;
  return s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s;
}

function docOf(text: string | undefined): string | undefined {
  if (!text) return undefined;
  const plain = text.replace(/`/g, '').replace(/\s+/g, ' ').trim();
  return plain.length > 220 ? plain.slice(0, 219).trimEnd() + '…' : plain || undefined;
}

// ---- class body parser

/** Replaces everything nested (inside braces, parentheses, brackets, strings and comments) with spaces, keeping line breaks, so members can be read line by line. */
function flatten(src: string): string {
  const n = Math.min(src.length, MAX_BODY);
  let out = '';
  let depth = 0;
  for (let i = 0; i < n; i++) {
    const c = src[i];
    const nx = src[i + 1];
    if (c === '/' && nx === '/') {
      while (i < n && src[i] !== '\n') {
        out += ' ';
        i++;
      }
      i--;
    } else if (c === '/' && nx === '*') {
      const e = src.indexOf('*/', i + 2);
      const stop = e < 0 ? n : Math.min(n, e + 2);
      for (; i < stop; i++) out += src[i] === '\n' ? '\n' : ' ';
      i--;
    } else if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < n && src[j] !== c && (c === '`' || src[j] !== '\n')) j += src[j] === '\\' ? 2 : 1;
      const stop = Math.min(j, n - 1);
      const keep = depth === 0;
      out += keep ? c : ' ';
      for (let k = i + 1; k < stop; k++) out += src[k] === '\n' ? '\n' : ' ';
      if (stop > i) out += keep && src[stop] === c ? c : ' ';
      i = stop;
    } else if (c === '{' || c === '(' || c === '[') {
      out += depth === 0 ? c : ' ';
      depth++;
    } else if (c === '}' || c === ')' || c === ']') {
      depth = Math.max(0, depth - 1);
      out += depth === 0 ? c : ' ';
    } else out += depth > 0 && c !== '\n' ? ' ' : c;
  }
  return out;
}

const MOD = '(?:(?:public|private|protected|static|readonly|async|override|declare|abstract|accessor)\\s+)*';
const DECORATORS = '(?:@[\\w$.]+\\s*(?:\\(\\s*\\))?\\s*)*';
const METHOD = new RegExp(`^\\s*${DECORATORS}(${MOD})(?:(?:get|set)\\s+)?\\*?\\s*([A-Za-z_$#][\\w$]*)\\s*(?:<[^>]*>)?\\s*\\(\\s*\\)\\s*(?::[^{=]*)?\\{`);
const FIELD = new RegExp(`^\\s*${DECORATORS}(${MOD})([A-Za-z_$#][\\w$]*)\\s*[?!]?\\s*(?::\\s*([^=]+?))?\\s*(?:=\\s*(.*))?$`);
const NOT_A_MEMBER = new Set(['constructor', 'if', 'for', 'while', 'switch', 'return', 'import', 'export', 'class', 'const', 'let', 'var', 'function']);

/** Reads the fields and methods that are declared directly in a class body. Tolerant: unfinished or odd code gives fewer members, never an error. */
export function parseClassMembers(body: string): ClassMember[] {
  if (typeof body !== 'string' || !body) return [];
  const lines = flatten(body).replace(/;/g, '\n').split('\n');
  const seen = new Map<string, ClassMember>();
  for (const line of lines) {
    if (!line.trim()) continue;
    let m = METHOD.exec(line);
    if (m) {
      const name = m[2];
      if (NOT_A_MEMBER.has(name) || seen.has(name)) continue;
      seen.set(name, { name, kind: 'function', hidden: /\b(?:private|protected)\b/.test(m[1]) || name.startsWith('#'), writable: false, detail: 'method' });
      continue;
    }
    m = FIELD.exec(line);
    if (!m) continue;
    const name = m[2];
    if (NOT_A_MEMBER.has(name) || seen.has(name)) continue;
    const rhs = (m[4] ?? '').trim();
    const type = (m[3] ?? '').trim();
    const arrow = /^(?:async\s+)?(?:\([^)]*\)|[\w$]+)\s*(?::[^=]*)?=>/.test(rhs) || /^(?:async\s+)?function\b/.test(rhs);
    const writable = /^(?:signal|model|linkedSignal)\s*(?:<[^>]*>)?\s*\(/.test(rhs);
    const detail = writable ? 'WritableSignal' : /^computed\s*(?:<[^>]*>)?\s*\(/.test(rhs) ? 'Signal' : /^input\s*(?:\.required)?\s*(?:<[^>]*>)?\s*\(/.test(rhs) ? 'InputSignal' : type || (arrow ? 'function' : 'field');
    seen.set(name, { name, kind: arrow ? 'function' : 'property', hidden: /\b(?:private|protected)\b/.test(m[1]) || name.startsWith('#'), writable, detail });
  }
  return [...seen.values()];
}

// ---- TypeScript (class tab)

const CORE: [string, string, TngCompletionItem['kind']][] = [
  ['signal', 'Create a writable signal', 'function'],
  ['computed', 'Create a derived signal', 'function'],
  ['effect', 'Run code when signals change', 'function'],
  ['linkedSignal', 'A signal that resets from another one', 'function'],
  ['untracked', 'Read signals without tracking them', 'function'],
  ['input', 'Declare a component input', 'function'],
  ['output', 'Declare a component output', 'function'],
  ['model', 'Declare a two-way input', 'function'],
  ['inject', 'Get a service from the injector', 'function'],
  ['viewChild', 'Query one element or component in the view', 'function'],
  ['viewChildren', 'Query several elements or components in the view', 'function'],
  ['contentChild', 'Query one projected element or component', 'function'],
  ['DestroyRef', 'Register clean-up when the component is destroyed', 'class'],
  ['ChangeDetectorRef', 'Control change detection', 'class'],
  ['ElementRef', 'The host element', 'class'],
  ['afterNextRender', 'Run code after the next render', 'function'],
];
const FORMS: [string, string][] = [
  ['FormControl', 'One form value'],
  ['FormGroup', 'A group of controls'],
  ['FormArray', 'A list of controls'],
  ['FormBuilder', 'Builds controls and groups'],
  ['Validators', 'Built-in validators'],
];
const TS_KEYWORDS =
  'public private protected readonly static async await get set return const let if else for while switch case break continue new this true false null undefined typeof void extends implements string number boolean any unknown never as of in'.split(' ');

const SNIPPETS: TngCompletionItem[] = [
  { label: 'field', insert: '$0 = \'\';', kind: 'snippet', detail: 'snippet', documentation: 'A class field. Type the name first.' },
  { label: 'method', insert: '$0() {\n  \n}', kind: 'snippet', detail: 'snippet', documentation: 'A method. Type the name first.' },
  { label: 'signal field', insert: '$0 = signal(0);', kind: 'snippet', detail: 'snippet', documentation: 'A writable signal field. Type the name first.' },
  { label: 'computed field', insert: '$0 = computed(() => );', kind: 'snippet', detail: 'snippet', documentation: 'A derived signal field. Type the name first.' },
  { label: 'effect block', insert: 'constructor() {\n  effect(() => {\n    $0\n  });\n}', kind: 'snippet', detail: 'snippet', documentation: 'A constructor with an effect that runs when its signals change.' },
  { label: 'constructor', insert: 'constructor() {\n  $0\n}', kind: 'snippet', detail: 'snippet' },
  { label: 'inject field', insert: 'service = inject($0);', kind: 'snippet', detail: 'snippet', documentation: 'A field filled from the injector, for example inject(ElementRef).' },
];

const SIGNAL_MEMBERS: TngCompletionItem[] = [
  { label: 'set', insert: 'set($0)', kind: 'function', detail: '(value) => void', documentation: 'Replaces the value.' },
  { label: 'update', insert: 'update(($0) => )', kind: 'function', detail: '(fn) => void', documentation: 'Computes the new value from the old one.' },
  { label: 'asReadonly', insert: 'asReadonly()', kind: 'function', detail: '() => Signal', documentation: 'A read-only view of the signal.' },
];

const VALIDATORS = ['required', 'requiredTrue', 'email', 'min', 'max', 'minLength', 'maxLength', 'pattern', 'nullValidator', 'compose', 'composeAsync'];
const GLOBALS: Record<string, string[]> = {
  Math: ['abs', 'ceil', 'floor', 'round', 'trunc', 'min', 'max', 'pow', 'sqrt', 'random', 'sign', 'PI'],
  console: ['log', 'warn', 'error', 'info', 'table', 'debug'],
  JSON: ['stringify', 'parse'],
  Object: ['keys', 'values', 'entries', 'assign', 'freeze', 'fromEntries'],
  Array: ['from', 'isArray', 'of'],
};

/** True when the caret sits in a string or a line comment of the text before it (a rough single-line check). */
export function inStringOrComment(before: string): boolean {
  let q = '';
  for (let i = 0; i < before.length; i++) {
    const c = before[i];
    if (q) {
      if (c === '\\') i++;
      else if (c === q) q = '';
    } else if (c === '"' || c === "'" || c === '`') q = c;
    else if (c === '/' && before[i + 1] === '/') return true;
  }
  return q === '"' || q === "'";
}

function memberItems(members: readonly ClassMember[], includeHidden: boolean): TngCompletionItem[] {
  return members
    .filter((m) => includeHidden || !m.hidden)
    .map((m) => ({ label: m.name, kind: m.kind === 'function' ? ('function' as const) : ('property' as const), detail: m.detail }));
}

/** Builds the suggestion function of the class tab (TypeScript). */
export function createClassCompleter(data: PlaygroundCompleteData): TngCompletionProvider {
  let scope: TngCompletionItem[] | null = null;
  const build = (): TngCompletionItem[] => {
    const items: TngCompletionItem[] = [];
    const taken = new Set<string>();
    const add = (i: TngCompletionItem) => {
      if (!taken.has(i.label)) {
        taken.add(i.label);
        items.push(i);
      }
    };
    for (const [label, detail, kind] of CORE) add({ label, kind, detail: 'Angular core', documentation: detail });
    for (const [label, doc] of FORMS) add({ label, kind: 'class', detail: 'Angular forms', documentation: doc });
    const byClass = data.api;
    for (const name of data.names) {
      const a = byClass[name];
      add({ label: name, kind: /^[A-Z]/.test(name) ? 'class' : 'function', detail: firstSentence(a?.description) || 'Tesserang', documentation: docOf(a?.description) });
    }
    for (const label of TS_KEYWORDS) add({ label, kind: 'keyword' });
    for (const s of SNIPPETS) add(s);
    return items;
  };
  return (ctx: TngCompletionContext) => {
    if (inStringOrComment(ctx.before)) return null;
    const head = ctx.before.slice(0, ctx.before.length - ctx.word.length);
    const body = ctx.text.length > MAX_BODY ? '' : ctx.text;
    const viaThis = /\bthis\.([A-Za-z_$#][\w$]*)\.$/.exec(head);
    if (viaThis) {
      const m = parseClassMembers(body).find((x) => x.name === viaThis[1]);
      return m?.writable ? SIGNAL_MEMBERS : null;
    }
    if (/\bthis\.$/.test(head)) return memberItems(parseClassMembers(body), true);
    const g = /\b([A-Za-z]+)\.$/.exec(head);
    if (g) {
      if (g[1] === 'Validators') return VALIDATORS.map((label) => ({ label, kind: 'function' as const, detail: 'Validators' }));
      const list = GLOBALS[g[1]];
      return list ? list.map((label) => ({ label, kind: label === 'PI' ? ('property' as const) : ('function' as const), detail: g[1] })) : null;
    }
    if (/\.\s*$/.test(head)) return null; // a member of something we cannot see into
    if (!ctx.word && !/[\s({,=:;[]$/.test(head) && head !== '') return null;
    return (scope ??= build());
  };
}

// ---- HTML (template tab)

const HTML_TAGS = 'a abbr article aside b blockquote br button caption code dd details div dl dt em fieldset figure footer form h1 h2 h3 h4 h5 h6 header hr i img input label legend li main nav ol option p pre section select small span strong sub summary sup table tbody td textarea tfoot th thead tr u ul ng-container ng-template ng-content'.split(' ');
const VOID_TAGS = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'source', 'wbr', 'col', 'area', 'base', 'embed', 'track']);
const COMMON_ATTRS = ['class', 'id', 'style', 'title', 'type', 'name', 'value', 'placeholder', 'disabled', 'readonly', 'required', 'hidden', 'href', 'src', 'alt', 'for', 'role', 'tabindex', 'aria-label', 'aria-describedby'];
const FORM_ATTRS: TngCompletionItem[] = [
  { label: '[(ngModel)]', insert: '[(ngModel)]="$0"', kind: 'attribute', detail: 'FormsModule: two-way binding' },
  { label: '[formControl]', insert: '[formControl]="$0"', kind: 'attribute', detail: 'ReactiveFormsModule' },
  { label: '[formGroup]', insert: '[formGroup]="$0"', kind: 'attribute', detail: 'ReactiveFormsModule' },
  { label: 'formControlName', insert: 'formControlName="$0"', kind: 'attribute', detail: 'ReactiveFormsModule' },
  { label: '(click)', insert: '(click)="$0"', kind: 'attribute', detail: 'DOM event' },
  { label: '(input)', insert: '(input)="$0"', kind: 'attribute', detail: 'DOM event' },
  { label: '(change)', insert: '(change)="$0"', kind: 'attribute', detail: 'DOM event' },
  { label: '(keydown)', insert: '(keydown)="$0"', kind: 'attribute', detail: 'DOM event' },
  { label: '[class.active]', insert: '[class.active]="$0"', kind: 'attribute', detail: 'Class binding' },
  { label: '[style.width.px]', insert: '[style.width.px]="$0"', kind: 'attribute', detail: 'Style binding' },
  { label: '[attr.aria-label]', insert: '[attr.aria-label]="$0"', kind: 'attribute', detail: 'Attribute binding' },
  { label: '#ref', insert: '#$0', kind: 'attribute', detail: 'Template reference' },
];
const PIPES: [string, string][] = [
  ['async', 'Unwrap an observable or promise'],
  ['currency', 'Format a number as money'],
  ['date', 'Format a date'],
  ['number', 'Format a number'],
  ['decimal', 'Format a number'],
  ['json', 'Show a value as JSON'],
  ['keyvalue', 'Turn an object into key and value pairs'],
  ['lowercase', 'Lower-case text'],
  ['percent', 'Format a number as a percentage'],
  ['slice', 'Take part of a list or text'],
  ['titlecase', 'Capitalise each word'],
  ['uppercase', 'Upper-case text'],
];
const BLOCKS: TngCompletionItem[] = [
  { label: '@if', insert: '@if ($0) {\n  \n}', kind: 'snippet', detail: 'Control flow', documentation: 'Shows the block when the condition is true. Follow with @else if or @else.' },
  { label: '@else if', insert: '@else if ($0) {\n  \n}', kind: 'snippet', detail: 'Control flow' },
  { label: '@else', insert: '@else {\n  $0\n}', kind: 'snippet', detail: 'Control flow' },
  { label: '@for', insert: '@for (item of $0; track item) {\n  \n} @empty {\n  \n}', kind: 'snippet', detail: 'Control flow', documentation: 'Repeats the block for each item. track is required.' },
  { label: '@switch', insert: '@switch ($0) {\n  @case (1) {\n    \n  }\n  @default {\n    \n  }\n}', kind: 'snippet', detail: 'Control flow' },
  { label: '@let', insert: '@let $0 = ;', kind: 'snippet', detail: 'Template variable', documentation: 'Declares a variable that lives in the template.' },
  { label: '@defer', insert: '@defer {\n  $0\n} @placeholder {\n  \n}', kind: 'snippet', detail: 'Deferred view' },
];

interface TemplateIndex {
  /** tag name to class, for element selectors such as tng-select */
  elements: Map<string, string>;
  /** `button[tng-button]`: tag name, attribute and class */
  tagAttrs: { tag: string; attr: string; cls: string }[];
  /** attribute-only selectors such as tngTooltip */
  attrs: Map<string, string>;
}

function buildIndex(data: PlaygroundCompleteData): TemplateIndex {
  const idx: TemplateIndex = { elements: new Map(), tagAttrs: [], attrs: new Map() };
  const classes = new Set(Object.values(data.selectors));
  for (const [cls, entry] of Object.entries(data.api)) {
    if (!classes.has(cls) || !entry.selector) continue;
    for (const raw of entry.selector.split(',')) {
      const part = raw.trim();
      const m = /^([\w-]*)(?:\[([\w-]+)\])?$/.exec(part);
      if (!m) continue; // ng-template[...] and other structural selectors are not offered
      const [, tag, attr] = m;
      if (tag && !attr) idx.elements.set(tag, cls);
      else if (tag && attr) idx.tagAttrs.push({ tag, attr, cls });
      else if (attr) idx.attrs.set(attr, cls);
    }
  }
  return idx;
}

/** The state of the template at the caret, found by reading the text before it. */
export interface HtmlState {
  mode: 'text' | 'tag' | 'value' | 'interp' | 'comment';
  /** Name of the open tag (tag and value modes). */
  tag: string;
  /** The text of the open tag from `<` to the caret (tag and value modes). */
  tagText: string;
  /** Attribute whose value the caret is in (value mode). */
  attr: string;
  /** Names of the elements still open before the caret, innermost last. */
  open: string[];
}

/** Reads the template before the caret with a small state machine (tolerant of unfinished markup). Looks back at most 6,000 characters. */
export function htmlStateAt(text: string, caret: number): HtmlState {
  const end = Math.max(0, Math.min(caret, text.length));
  const start = Math.max(0, end - 6000);
  const s = text.slice(start, end);
  const st: HtmlState = { mode: 'text', tag: '', tagText: '', attr: '', open: [] };
  let i = 0;
  let tagStart = 0;
  let lastAttr = '';
  const stack: string[] = [];
  while (i < s.length) {
    if (st.mode === 'text') {
      if (s.startsWith('<!--', i)) {
        const e = s.indexOf('-->', i + 4);
        if (e < 0) {
          st.mode = 'comment';
          break;
        }
        i = e + 3;
      } else if (s.startsWith('{{', i)) {
        const e = s.indexOf('}}', i + 2);
        if (e < 0) {
          st.mode = 'interp';
          break;
        }
        i = e + 2;
      } else if (s[i] === '<' && s[i + 1] === '/') {
        const m = /^<\/([\w:.-]*)\s*>?/.exec(s.slice(i, i + 80));
        const name = m ? m[1] : '';
        const k = stack.lastIndexOf(name);
        if (k >= 0) stack.length = k;
        i += m ? m[0].length : 2;
      } else if (s[i] === '<' && /[A-Za-z]/.test(s[i + 1] ?? '')) {
        const m = /^<([\w:.-]+)/.exec(s.slice(i, i + 80))!;
        st.tag = m[1];
        tagStart = i;
        st.mode = 'tag';
        i += m[0].length;
      } else i++;
    } else if (st.mode === 'tag') {
      const c = s[i];
      if (c === '>') {
        const selfClose = s[i - 1] === '/';
        if (!selfClose && !VOID_TAGS.has(st.tag)) stack.push(st.tag);
        st.mode = 'text';
        st.tag = '';
        i++;
      } else if (c === '"' || c === "'") {
        const e = s.indexOf(c, i + 1);
        if (e < 0) {
          st.mode = 'value';
          st.attr = lastAttr;
          break;
        }
        i = e + 1;
      } else if (/[\s=/]/.test(c)) i++;
      else {
        const m = /^[^\s=/>"']+/.exec(s.slice(i, i + 200))!;
        lastAttr = m[0];
        i += m[0].length;
      }
    } else break;
  }
  if (st.mode === 'tag' || st.mode === 'value') st.tagText = s.slice(tagStart);
  st.open = stack;
  return st;
}

const EXPR_ATTR = /^(?:\[|\(|\*|@)/;

/** Builds the suggestion function of the template tab (HTML with Angular syntax). `getBody` returns the current class body. */
export function createTemplateCompleter(data: PlaygroundCompleteData, getBody: () => string): TngCompletionProvider {
  const idx = buildIndex(data);
  let tagItems: TngCompletionItem[] | null = null;

  const tags = (): TngCompletionItem[] => {
    if (tagItems) return tagItems;
    const items: TngCompletionItem[] = [];
    for (const [tag, cls] of idx.elements) {
      const e = data.api[cls];
      items.push({ label: tag, insert: `${tag}$0></${tag}>`, kind: 'tag', detail: firstSentence(e?.description) || 'Tesserang', documentation: docOf(e?.description) });
    }
    for (const { tag, attr, cls } of idx.tagAttrs) {
      const e = data.api[cls];
      items.push({ label: `${tag} ${attr}`, insert: `${tag} ${attr}$0></${tag}>`, kind: 'tag', detail: firstSentence(e?.description) || 'Tesserang', documentation: docOf(e?.description) });
    }
    for (const t of HTML_TAGS) items.push({ label: t, insert: VOID_TAGS.has(t) ? `${t} $0/>` : `${t}$0></${t}>`, kind: 'tag', detail: 'HTML' });
    return (tagItems = items);
  };

  const rowItems = (rows: readonly ApiRow[] | undefined, kind: 'input' | 'model' | 'output', from: string): TngCompletionItem[] =>
    (rows ?? []).map((r) => {
      const label = kind === 'input' ? `[${r.name}]` : kind === 'model' ? `[(${r.name})]` : `(${r.name})`;
      return {
        label,
        insert: kind === 'output' ? `(${r.name})="$0"` : `${label}="$0"`,
        kind: 'attribute' as const,
        detail: firstSentence(r.description) || `${from} ${kind}`,
        documentation: docOf(r.description),
      };
    });

  const attributes = (st: HtmlState): TngCompletionItem[] => {
    const items: TngCompletionItem[] = [];
    const classes: string[] = [];
    const el = idx.elements.get(st.tag);
    if (el) classes.push(el);
    const present = (name: string) => new RegExp(`(?:^|\\s)${name.replace(/[^\w-]/g, '\\$&')}(?=[\\s=/>]|$)`).test(st.tagText);
    for (const t of idx.tagAttrs) if (t.tag === st.tag && present(t.attr)) classes.push(t.cls);
    for (const [attr, cls] of idx.attrs) if (present(attr)) classes.push(cls);
    for (const cls of new Set(classes)) {
      const e = data.api[cls];
      items.push(...rowItems(e?.models, 'model', cls), ...rowItems(e?.inputs, 'input', cls), ...rowItems(e?.outputs, 'output', cls));
    }
    for (const t of idx.tagAttrs) if (t.tag === st.tag && !present(t.attr)) items.push({ label: t.attr, kind: 'attribute', detail: firstSentence(data.api[t.cls]?.description) || 'Tesserang' });
    for (const [attr, cls] of idx.attrs) if (!present(attr)) items.push({ label: attr, kind: 'attribute', detail: firstSentence(data.api[cls]?.description) || 'Tesserang directive', documentation: docOf(data.api[cls]?.description) });
    items.push(...FORM_ATTRS);
    for (const a of COMMON_ATTRS) items.push({ label: a, insert: `${a}="$0"`, kind: 'attribute', detail: 'HTML' });
    return items;
  };

  const expressions = (before: string, event: boolean, text: string): TngCompletionItem[] | null => {
    const head = before.replace(/[\w$]*$/, '');
    if (/(?:^|[^|])\|\s*$/.test(head)) return PIPES.map(([label, doc]) => ({ label, kind: 'function' as const, detail: 'Pipe', documentation: doc }));
    if (/\.\s*$/.test(head)) return null;
    const items = memberItems(parseClassMembers(getBody()), false);
    if (event) items.push({ label: '$event', kind: 'variable', detail: 'The event' });
    if (/@for\b/.test(text)) for (const v of ['$index', '$count', '$first', '$last', '$even', '$odd']) items.push({ label: v, kind: 'variable', detail: '@for variable' });
    for (const k of ['true', 'false', 'null', 'undefined']) items.push({ label: k, kind: 'keyword' });
    return items;
  };

  return (ctx: TngCompletionContext) => {
    const st = htmlStateAt(ctx.text, ctx.caret);
    const head = ctx.before.slice(0, ctx.before.length - ctx.word.length);
    switch (st.mode) {
      case 'comment':
        return null;
      case 'interp':
        return expressions(ctx.before, false, ctx.text);
      case 'tag':
        return /^<[\w:.-]*$/.test(st.tagText) ? tags() : attributes(st);
      case 'value':
        return EXPR_ATTR.test(st.attr) ? expressions(ctx.before, st.attr.startsWith('(') || st.attr.startsWith('@'), ctx.text) : null;
      default: {
        const close = /<\/([\w-]*)$/.exec(ctx.before);
        if (close) {
          const top = st.open[st.open.length - 1];
          return top ? [{ label: top, insert: `${top}>`, kind: 'tag', detail: 'Close the open element' }] : null;
        }
        if (/<$/.test(head)) return tags();
        if (/(?:^|\s)@$/.test(head) || /^@/.test(ctx.word)) return BLOCKS;
        if (/@(?:if|else if|for|switch|case)\s*\([^)]*$/.test(ctx.before)) return expressions(ctx.before, false, ctx.text);
        if (/@let\s+[\w$]+\s*=[^;]*$/.test(ctx.before)) return expressions(ctx.before, false, ctx.text);
        return null;
      }
    }
  };
}

/** Exposed for tests: the text of the head of a context. */
export function contextOf(text: string, caret: number, word: string): TngCompletionContext {
  const ls = text.lastIndexOf('\n', caret - 1) + 1;
  return { text, caret, line: text.slice(ls), before: text.slice(ls, caret), word };
}
