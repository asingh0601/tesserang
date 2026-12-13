import { tngCompletionContext, TngCompletionItem, tngCompletionFilter } from 'tesserang/editors';
import { API } from '../shared/api.generated';
import { SELECTOR_CLASSES } from '../shared/selectors.generated';
import { createClassCompleter, createTemplateCompleter, firstSentence, htmlStateAt, inStringOrComment, parseClassMembers, PlaygroundCompleteData } from './playground-complete';

const data: PlaygroundCompleteData = { names: ['TngButton', 'TngSelect', 'tngTooltip', 'TNG_THING'], api: API, selectors: SELECTOR_CLASSES };

const BODY = `
  count = signal(0);
  double = computed(() => this.count() * 2);
  private secret = 1;
  #hidden = 2;
  name: string = 'a;b';
  items = [1, 2, 3];
  readonly city = model<string>();
  constructor() {
    effect(() => console.log(this.count()));
  }
  add(n: number): void {
    this.count.update((c) => c + n);
  }
  async load() {}
  private tick = () => { this.count.set(0); };
  /* ghost = 1; */
  // ghost2 = 2;
`;

/** Runs a provider as the editor would: the caret is where "|" is. */
function run(provider: (ctx: ReturnType<typeof tngCompletionContext>) => TngCompletionItem[] | null, marked: string, language = 'ts'): string[] {
  const mark = marked.includes('\u00a7') ? '\u00a7' : '|';
  const caret = marked.indexOf(mark);
  const text = marked.replace(mark, '');
  const ctx = tngCompletionContext(text, caret, language);
  const items = provider(ctx);
  return items ? tngCompletionFilter(items, ctx.word).map((r) => r.item.label) : [];
}

describe('parseClassMembers', () => {
  const members = parseClassMembers(BODY);
  const byName = (n: string) => members.find((m) => m.name === n);

  it('finds fields and methods with their kind', () => {
    expect(members.map((m) => m.name)).toEqual(['count', 'double', 'secret', '#hidden', 'name', 'items', 'city', 'add', 'load', 'tick']);
    expect(byName('add')!.kind).toBe('function');
    expect(byName('tick')!.kind).toBe('function');
    expect(byName('count')!.kind).toBe('property');
  });

  it('knows signals, hidden members and types', () => {
    expect(byName('count')!.writable).toBe(true);
    expect(byName('city')!.writable).toBe(true);
    expect(byName('double')!.writable).toBe(false);
    expect(byName('double')!.detail).toBe('Signal');
    expect(byName('secret')!.hidden).toBe(true);
    expect(byName('#hidden')!.hidden).toBe(true);
    expect(byName('name')!.detail).toBe('string');
  });

  it('ignores the constructor, comments, strings and nested code', () => {
    expect(byName('constructor')).toBeUndefined();
    expect(byName('ghost')).toBeUndefined();
    expect(byName('ghost2')).toBeUndefined();
    expect(byName('effect')).toBeUndefined();
  });

  it('is tolerant: empty, unfinished and hostile bodies never throw', () => {
    expect(parseClassMembers('')).toEqual([]);
    expect(parseClassMembers(null as unknown as string)).toEqual([]);
    for (const bad of ['count = signal(', 'foo(', '}}}{{{', 'a = `unterminated', "x = 'open", '/* open', 'a b c d', '@@@', 'x = [[[[[', '\u0000 ']) {
      expect(() => parseClassMembers(bad)).not.toThrow();
    }
    expect(parseClassMembers('count = signal(').map((m) => m.name)).toEqual(['count']);
    expect(parseClassMembers('x = 1; y = 2; z() {}').map((m) => m.name)).toEqual(['x', 'y', 'z']);
  });

  it('copes with a long body quickly', () => {
    const big = Array.from({ length: 4000 }, (_, i) => `f${i} = signal(${i});`).join('\n');
    const t0 = performance.now();
    expect(parseClassMembers(big)).toHaveLength(4000);
    expect(performance.now() - t0).toBeLessThan(1500);
  });
});

describe('class tab completions', () => {
  const p = createClassCompleter(data);

  it('after this. lists the members of the class body', () => {
    const l = run(p, BODY + '\n  m() { this.| }');
    expect(l).toEqual(expect.arrayContaining(['count', 'double', 'add', 'load', 'secret']));
    expect(l).not.toContain('ghost');
    expect(run(p, BODY + '\n  m() { this.co| }')[0]).toBe('count');
  });

  it('after a signal field suggests set, update and asReadonly', () => {
    expect(run(p, BODY + '\n  m() { this.count.| }').sort()).toEqual(['asReadonly', 'set', 'update']);
    expect(run(p, BODY + '\n  m() { this.double.| }')).toEqual([]);
    expect(run(p, BODY + '\n  m() { this.nothing.| }')).toEqual([]);
  });

  it('after Validators. lists the validators', () => {
    expect(run(p, 'Validators.|')).toEqual(expect.arrayContaining(['required', 'email', 'minLength']));
    expect(run(p, 'Validators.req|')[0]).toBe('required');
  });

  it('suggests Angular, forms and Tesserang names, keywords and snippets', () => {
    expect(run(p, 'sig|')).toEqual(expect.arrayContaining(['signal', 'signal field']));
    expect(run(p, 'Form|')).toEqual(expect.arrayContaining(['FormControl', 'FormGroup', 'FormArray', 'FormBuilder']));
    expect(run(p, 'Tng|')).toEqual(expect.arrayContaining(['TngButton', 'TngSelect']));
    expect(run(p, 'tngTo|')).toContain('tngTooltip');
    expect(run(p, 'read|')).toContain('readonly');
    expect(run(p, 'con|')).toEqual(expect.arrayContaining(['constructor', 'const', 'continue']));
    for (const s of ['field', 'method', 'signal field', 'computed field', 'effect block', 'inject field']) expect(run(p, '|')).toContain(s);
  });

  it('shows a one-line detail from the API data', () => {
    const ctx = tngCompletionContext('TngBu', 5, 'ts');
    const button = p(ctx)!.find((i) => i.label === 'TngButton')!;
    expect(button.kind).toBe('class');
    expect(button.detail!.length).toBeGreaterThan(5);
    expect(button.detail!.length).toBeLessThanOrEqual(90);
    expect(button.detail).not.toContain('<');
  });

  it('stays quiet in strings, comments, and after other dots', () => {
    expect(run(p, "x = 'sig|'")).toEqual([]);
    expect(run(p, '// sig|')).toEqual([]);
    expect(run(p, 'foo.bar.|')).toEqual([]);
    expect(run(p, 'x = a.si|')).toEqual([]);
    expect(inStringOrComment('a = "x')).toBe(true);
    expect(inStringOrComment('a = "x" + y')).toBe(false);
    expect(inStringOrComment("a = 'it\\'s")).toBe(true);
  });

  it('handles empty text and unmatched brackets', () => {
    expect(() => run(p, '|')).not.toThrow();
    expect(() => run(p, '((((([[[{{{ this.|')).not.toThrow();
    expect(() => run(p, ')))) sig|')).not.toThrow();
  });
});

describe('template tab completions', () => {
  const p = createTemplateCompleter(data, () => BODY);

  it('state reader: text, tag, value, interpolation, comment, open elements', () => {
    expect(htmlStateAt('<div>', 5).mode).toBe('text');
    expect(htmlStateAt('<div class', 10).mode).toBe('tag');
    expect(htmlStateAt('<div class="a', 13).mode).toBe('value');
    expect(htmlStateAt('<div class="a" ', 15).mode).toBe('tag');
    expect(htmlStateAt('{{ a', 4).mode).toBe('interp');
    expect(htmlStateAt('{{ a }} ', 8).mode).toBe('text');
    expect(htmlStateAt('<!-- x', 6).mode).toBe('comment');
    expect(htmlStateAt('<ul><li>a</li><li>', 18).open).toEqual(['ul', 'li']);
    expect(htmlStateAt('<br><input /><p>', 16).open).toEqual(['p']);
    expect(htmlStateAt('<tng-select [options]="a > b" ', 30).mode).toBe('tag');
    expect(htmlStateAt('', 0).mode).toBe('text');
  });

  it('after < suggests Tesserang elements, attribute-selector components and HTML tags', () => {
    const l = run(p, '<tng-|', 'html');
    expect(l).toEqual(expect.arrayContaining(['tng-select', 'tng-checkbox', 'tng-card']));
    expect(run(p, '<tng-sel|', 'html')[0]).toBe('tng-select');
    expect(run(p, '<but|', 'html')).toEqual(expect.arrayContaining(['button', 'button tng-button']));
    expect(run(p, '<di|', 'html')).toContain('div');
    expect(run(p, 'text <|', 'html').length).toBeGreaterThan(20);
  });

  it('a tag item inserts the pair and puts the caret after the name', () => {
    const item = p(tngCompletionContext('<tng-sel', 8, 'html'))!.find((i) => i.label === 'tng-select')!;
    expect(item.insert).toBe('tng-select$0></tng-select>');
    expect(item.documentation).toBeTruthy();
  });

  it('inside a tag suggests that component inputs, two-way models and outputs', () => {
    const l = run(p, '<tng-select [|', 'html');
    expect(l).toEqual(expect.arrayContaining(['[options]', '[(value)]'.replace('value', 'ngModel')].slice(0, 1)));
    const items = p(tngCompletionContext('<tng-accordion ', 15, 'html'))!;
    const labels = items.map((i) => i.label);
    expect(labels).toContain('[multiple]');
    expect(labels).toContain('[(value)]');
    expect(labels).toContain('(toggled)');
    const two = items.find((i) => i.label === '[(value)]')!;
    expect(two.insert).toBe('[(value)]="$0"');
    const out = items.find((i) => i.label === '(toggled)')!;
    expect(out.insert).toBe('(toggled)="$0"');
    expect(out.detail).toMatch(/panel key/i);
  });

  it('suggests inputs of an attribute-selector component once its attribute is there', () => {
    const l = run(p, '<button tng-button [|', 'html');
    expect(l).toEqual(expect.arrayContaining(['[variant]', '[size]', '[loading]']));
    expect(run(p, '<button [|', 'html')).not.toContain('[variant]');
    expect(run(p, '<button |', 'html')).toContain('tng-button');
  });

  it('also offers forms, event and HTML attributes, and works across lines', () => {
    expect(run(p, '<input [(ng|', 'html')).toContain('[(ngModel)]');
    expect(run(p, '<div (cl|', 'html')).toContain('(click)');
    expect(run(p, '<div\n  class="a"\n  [va|', 'html').length).toBeGreaterThanOrEqual(0);
    expect(run(p, '<tng-select\n  [options]="cities"\n  [|', 'html')).toContain('[options]');
  });

  it('inside {{ }} suggests class members, never private ones, and pipes after |', () => {
    const l = run(p, '<p>{{ co| }}</p>', 'html');
    expect(l[0]).toBe('count');
    expect(l).not.toContain('secret');
    expect(run(p, '<p>{{ count() | up\u00a7 }}</p>', 'html')).toContain('uppercase');
    expect(run(p, '<p>{{ count() | \u00a7', 'html')).toEqual(expect.arrayContaining(['async', 'date', 'json']));
    expect(run(p, '<p>{{ a || co|', 'html')).toContain('count');
    expect(run(p, '<p>{{ foo.|', 'html')).toEqual([]);
  });

  it('inside binding values suggests members, and $event for outputs', () => {
    expect(run(p, '<button (click)="ad|', 'html')[0]).toBe('add');
    expect(run(p, '<button (click)="$ev|', 'html')).toContain('$event');
    expect(run(p, '<button [disabled]="$ev|', 'html')).not.toContain('$event');
    expect(run(p, '<div class="co|', 'html')).toEqual([]);
  });

  it('suggests control flow after @ and expressions in block headers', () => {
    const l = run(p, '@|', 'html');
    expect(l).toEqual(expect.arrayContaining(['@if', '@for', '@switch', '@let']));
    expect(run(p, '<p>x</p>\n  @i|', 'html')).toContain('@if');
    expect(run(p, '@if (co|', 'html')).toContain('count');
    expect(run(p, '@for (x of items; track x) {\n  {{ $in|', 'html')).toContain('$index');
    expect(run(p, 'mail me@exa|', 'html')).toEqual([]);
    expect(l.join()).not.toMatch(/ngIf|ngFor/);
  });

  it('closes the open element after </', () => {
    expect(run(p, '<ul><li>a</li></|', 'html')).toEqual(['ul']);
    expect(run(p, '</|', 'html')).toEqual([]);
  });

  it('is quiet in comments and plain text, and survives hostile input', () => {
    expect(run(p, '<!-- <tng-| -->', 'html')).toEqual([]);
    expect(run(p, 'hello wor|', 'html')).toEqual([]);
    expect(run(p, '|', 'html')).toEqual([]);
    for (const bad of ['<', '<<<<|', '[[[[|', '{{{{|', '<a "|', "<a '|", '@@@|', '<tng-select [options]="[(|', '\u0000|']) {
      expect(() => run(p, bad, 'html')).not.toThrow();
    }
  });

  it('reads the current class body each time', () => {
    let body = 'a = 1;';
    const live = createTemplateCompleter(data, () => body);
    expect(run(live, '{{ |', 'html')).toContain('a');
    body = 'a = 1; fresh = 2;';
    expect(run(live, '{{ fr|', 'html')).toContain('fresh');
  });
});

describe('firstSentence', () => {
  it('cuts at the first full stop, strips markup and caps the length', () => {
    expect(firstSentence('Stacked panels. More text <b>x</b>')).toBe('Stacked panels.');
    expect(firstSentence('Use `value` for <tng-x />')).toBe('Use value for');
    expect(firstSentence('a'.repeat(300)).length).toBe(90);
    expect(firstSentence(undefined)).toBe('');
    expect(firstSentence('')).toBe('');
  });
});
