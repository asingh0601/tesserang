import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TngFilePreview, TngFilePreviewError, TngFilePreviewInfo } from './file-preview';
import {
  tngPreviewDecode,
  tngPreviewDetect,
  tngPreviewExtension,
  tngPreviewFormatSize,
  tngPreviewGuessDelimiter,
  tngPreviewLooksBinary,
  tngPreviewNameFromUrl,
  tngPreviewParseCsv,
  tngPreviewPrettyJson,
  tngPreviewSafeUrl,
} from './file-preview-logic';

describe('file preview logic', () => {
  it('detects by MIME first, then by extension', () => {
    expect(tngPreviewDetect('image/png', 'a.txt')).toBe('image');
    expect(tngPreviewDetect('text/plain; charset=utf-8', 'notes')).toBe('text');
    expect(tngPreviewDetect('', 'photo.JPG')).toBe('image');
    expect(tngPreviewDetect('application/octet-stream', 'data.csv')).toBe('csv');
    expect(tngPreviewDetect('application/vnd.api+json', '')).toBe('json');
    expect(tngPreviewDetect('text/x-python', '')).toBe('code');
    expect(tngPreviewDetect('application/pdf', 'x')).toBe('pdf');
    expect(tngPreviewDetect('application/zip', 'a.zip')).toBe('unsupported');
    expect(tngPreviewDetect('', '')).toBe('unsupported');
    // a wrong MIME wins over the extension, as documented
    expect(tngPreviewDetect('text/plain', 'photo.png')).toBe('text');
    // inherited object keys are not extensions
    expect(tngPreviewDetect('', 'file.constructor')).toBe('unsupported');
    expect(tngPreviewDetect('', 'file.__proto__')).toBe('unsupported');
  });

  it('reads extensions of names and addresses', () => {
    expect(tngPreviewExtension('a/b/report.final.PDF?x=1#p')).toBe('pdf');
    expect(tngPreviewExtension('.env')).toBe('env');
    expect(tngPreviewExtension('Makefile')).toBe('');
    expect(tngPreviewExtension('')).toBe('');
    expect(tngPreviewNameFromUrl('https://x.test/files/My%20Doc.pdf?v=2')).toBe('My Doc.pdf');
    expect(tngPreviewNameFromUrl('https://x.test/%E0%A4%A.pdf')).toBe('%E0%A4%A.pdf');
  });

  it('allows only safe address schemes', () => {
    expect(tngPreviewSafeUrl('https://a.test/x.png')).toBe('https://a.test/x.png');
    expect(tngPreviewSafeUrl('/files/a.png')).toBe('/files/a.png');
    expect(tngPreviewSafeUrl('blob:http://a.test/123')).not.toBeNull();
    expect(tngPreviewSafeUrl('javascript:alert(1)')).toBeNull();
    expect(tngPreviewSafeUrl('  JaVa\tScRiPt:alert(1)')).toBeNull();
    expect(tngPreviewSafeUrl('vbscript:x')).toBeNull();
    expect(tngPreviewSafeUrl('file:///etc/passwd')).toBeNull();
    expect(tngPreviewSafeUrl('data:text/html,<script>1</script>')).toBeNull();
    expect(tngPreviewSafeUrl('data:image/png;base64,AAAA', true)).not.toBeNull();
    expect(tngPreviewSafeUrl('')).toBeNull();
    expect(tngPreviewSafeUrl(null)).toBeNull();
  });

  it('formats sizes', () => {
    expect(tngPreviewFormatSize(0)).toBe('0 B');
    expect(tngPreviewFormatSize(1536)).toBe('1.5 KB');
    expect(tngPreviewFormatSize(5 * 1024 * 1024)).toBe('5 MB');
    expect(tngPreviewFormatSize(-1)).toBe('');
  });

  it('spots binary data and decodes bad UTF-8 without throwing', () => {
    expect(tngPreviewLooksBinary(new Uint8Array([72, 105, 0, 1]))).toBe(true);
    expect(tngPreviewLooksBinary(new Uint8Array([72, 105]))).toBe(false);
    expect(tngPreviewDecode(new Uint8Array([0xff, 0x41]))).toBe('�A');
    expect(tngPreviewDecode(new Uint8Array([0xef, 0xbb, 0xbf, 0x41]))).toBe('A');
    // a cut multi-byte character at the end is left out instead of becoming garbage
    expect(tngPreviewDecode(new Uint8Array([0x41, 0xe2, 0x82]), true)).toBe('A');
  });

  it('parses CSV with quotes, doubled quotes, embedded newlines, CRLF and no final newline', () => {
    const r = tngPreviewParseCsv('name,note\r\n"Smith, J","said ""hi""\nthere"\r\nplain,\r\n');
    expect(r.rows).toEqual([['name', 'note'], ['Smith, J', 'said "hi"\nthere'], ['plain', '']]);
    expect(tngPreviewParseCsv('a,b').rows).toEqual([['a', 'b']]);
    expect(tngPreviewParseCsv('').rows).toEqual([]);
    expect(tngPreviewParseCsv('a;b;c\n1;2;3').rows[1]).toEqual(['1', '2', '3']);
    expect(tngPreviewGuessDelimiter('a\tb\tc')).toBe('\t');
    expect(tngPreviewGuessDelimiter('"a,b,c"')).toBe(',');
  });

  it('stops CSV at the row limit and says so', () => {
    const r = tngPreviewParseCsv('1\n2\n3\n4\n', ',', 2);
    expect(r.rows.length).toBe(2);
    expect(r.truncated).toBe(true);
    expect(tngPreviewParseCsv('1\n2\n', ',', 2).truncated).toBe(false);
  });

  it('pretty-prints JSON and rejects bad JSON', () => {
    expect(tngPreviewPrettyJson('{"a":[1,2]}')).toBe('{\n  "a": [\n    1,\n    2\n  ]\n}');
    expect(tngPreviewPrettyJson('{bad')).toBeNull();
    expect(tngPreviewPrettyJson('{"__proto__":{"x":1}}')).toContain('__proto__');
  });
});

@Component({
  imports: [TngFilePreview],
  template: `<tng-file-preview [source]="source()" [name]="name()" [type]="type()" [maxSize]="maxSize()" [maxTextSize]="maxText()" [maxRows]="maxRows()" (loaded)="ok.push($event)" (failed)="bad.push($event)" />`,
})
class Host {
  source = signal<string | Blob | File | null>(null);
  name = signal('');
  type = signal('');
  maxSize = signal(52_428_800);
  maxText = signal(1_048_576);
  maxRows = signal(500);
  ok: TngFilePreviewInfo[] = [];
  bad: TngFilePreviewError[] = [];
}

describe('TngFilePreview', () => {
  let created: string[] = [];
  let revoked: string[] = [];
  const realCreate = URL.createObjectURL;
  const realRevoke = URL.revokeObjectURL;

  beforeEach(() => {
    created = [];
    revoked = [];
    URL.createObjectURL = vi.fn(() => {
      const u = `blob:test/${created.length}`;
      created.push(u);
      return u;
    });
    URL.revokeObjectURL = vi.fn((u: string) => void revoked.push(u));
  });
  afterEach(() => {
    URL.createObjectURL = realCreate;
    URL.revokeObjectURL = realRevoke;
  });

  async function render() {
    const f = TestBed.configureTestingModule({ imports: [Host] }).createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const settle = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
    for (let i = 0; i < 4; i++) {
      f.detectChanges();
      await f.whenStable();
      await new Promise((r) => setTimeout(r, 0));
    }
    f.detectChanges();
  };
  const show = async (f: any, source: Blob | string | null, extra: Partial<{ name: string; type: string }> = {}) => {
    if (extra.name != null) f.componentInstance.name.set(extra.name);
    if (extra.type != null) f.componentInstance.type.set(extra.type);
    f.componentInstance.source.set(source);
    await settle(f);
  };
  const el = (f: any) => f.nativeElement.querySelector('tng-file-preview') as HTMLElement;

  it('shows a note when there is nothing to preview', async () => {
    const f = await render();
    expect(el(f).textContent).toContain('Nothing to preview.');
    expect(el(f).getAttribute('role')).toBe('region');
  });

  it('shows plain text escaped, reports loaded and the header', async () => {
    const f = await render();
    await show(f, new File(['Hello <b>world</b> & <img src=x onerror=alert(1)>'], 'hello.txt', { type: 'text/plain' }));
    const pre = el(f).querySelector('pre')!;
    expect(pre.textContent).toBe('Hello <b>world</b> & <img src=x onerror=alert(1)>');
    expect(el(f).querySelector('pre b, pre img')).toBeNull();
    expect(el(f).querySelector('.tng-file-preview__name')!.textContent).toBe('hello.txt');
    expect(f.componentInstance.ok[0]).toMatchObject({ kind: 'text', name: 'hello.txt' });
    expect(el(f).getAttribute('aria-label')).toBe('hello.txt');
  });

  it('never renders hostile HTML or SVG text as markup', async () => {
    const f = await render();
    await show(f, new Blob(['<script>window.__pwn=1</script><svg onload=alert(1)>'], { type: 'text/html' }), { name: 'evil.html' });
    expect(el(f).querySelector('script, svg.evil')).toBeNull();
    expect(el(f).querySelector('pre')!.textContent).toContain('<script>');
    expect((window as any).__pwn).toBeUndefined();
  });

  it('pretty-prints JSON and flags invalid JSON', async () => {
    const f = await render();
    await show(f, new Blob(['{"a":1,"b":[true,null]}'], { type: 'application/json' }), { name: 'x.json' });
    expect(el(f).querySelector('pre')!.textContent).toBe('{\n  "a": 1,\n  "b": [\n    true,\n    null\n  ]\n}');
    await show(f, new Blob(['{oops'], { type: 'application/json' }));
    expect(el(f).querySelector('pre')!.textContent).toBe('{oops');
    expect(el(f).querySelector('.tng-file-preview__hint')!.textContent).toContain('not valid JSON');
  });

  const pick = async (f: ComponentFixture<Host>, value: string) => {
    const sel = el(f).querySelector('.tng-file-preview__field select') as HTMLSelectElement;
    sel.value = value;
    sel.dispatchEvent(new Event('change'));
    f.detectChanges();
    await f.whenStable();
  };

  it('colours JSON and code by syntax and keeps the text selectable as-is', async () => {
    const f = await render();
    await show(f, new Blob(['{"a": 1, "b": "x"}'], { type: 'application/json' }), { name: 'x.json' });
    expect(el(f).querySelectorAll('pre [class*="tng-file-preview__t-"]').length).toBeGreaterThan(4);
    expect(el(f).querySelector('.tng-file-preview__t-string')).not.toBeNull();
    expect(el(f).querySelector('.tng-file-preview__t-number')!.textContent).toBe('1');
    await show(f, new Blob(['const x = 1; // note'], { type: 'text/javascript' }), { name: 'a.ts' });
    expect(el(f).querySelector('.tng-file-preview__t-keyword')!.textContent).toBe('const');
    expect(el(f).querySelector('.tng-file-preview__t-comment')!.textContent).toBe('// note');
    expect(el(f).querySelector('pre')!.textContent).toBe('const x = 1; // note');
  });

  it('JSON format menu: indent, tabs, minify and sort keys', async () => {
    const f = await render();
    await show(f, new Blob(['{"b":1,"a":{"d":2,"c":3}}'], { type: 'application/json' }), { name: 'x.json' });
    const text = () => el(f).querySelector('pre')!.textContent;
    expect(text()).toBe('{\n  "b": 1,\n  "a": {\n    "d": 2,\n    "c": 3\n  }\n}');
    await pick(f, '4');
    expect(text()!.split('\n')[1]).toBe('    "b": 1,');
    await pick(f, 'tab');
    expect(text()!.split('\n')[1]).toBe('\t"b": 1,');
    await pick(f, 'min');
    expect(text()).toBe('{"b":1,"a":{"d":2,"c":3}}');
    await pick(f, 'raw');
    expect(text()).toBe('{"b":1,"a":{"d":2,"c":3}}');
    await pick(f, '2');
    const box = el(f).querySelector('.tng-file-preview__check input') as HTMLInputElement;
    box.checked = true;
    box.dispatchEvent(new Event('change'));
    f.detectChanges();
    expect(text()).toBe('{\n  "a": {\n    "c": 3,\n    "d": 2\n  },\n  "b": 1\n}');
  });

  it('code format menu re-indents without changing the lines, and can be hidden', async () => {
    const f = await render();
    await show(f, new Blob(['if (a) {\nb();\n}'], { type: 'text/javascript' }), { name: 'a.js' });
    expect(el(f).querySelector('pre')!.textContent).toBe('if (a) {\nb();\n}');
    await pick(f, '4');
    expect(el(f).querySelector('pre')!.textContent).toBe('if (a) {\n    b();\n}');
    expect(el(f).querySelector('.tng-file-preview__check')).toBeNull();
    await show(f, new Blob(['plain words'], { type: 'text/plain' }), { name: 'n.txt' });
    expect(el(f).querySelector('.tng-file-preview__tools')).toBeNull();
  });

  it('shows CSV as a table with a header row and escaped cells', async () => {
    const f = await render();
    await show(f, new Blob(['name,note\n"Ann","<b>hi</b>"\nBob,ok\n'], { type: 'text/csv' }), { name: 'people.csv' });
    expect(el(f).querySelectorAll('th').length).toBe(2);
    expect(el(f).querySelectorAll('tbody tr').length).toBe(2);
    expect(el(f).querySelector('td b')).toBeNull();
    expect(el(f).querySelectorAll('td')[1].textContent).toBe('<b>hi</b>');
  });

  it('cuts CSV at the row limit with a note', async () => {
    const f = await render();
    f.componentInstance.maxRows.set(2);
    await show(f, new Blob(['h\n1\n2\n3\n4\n'], { type: 'text/csv' }), { name: 'n.csv' });
    expect(el(f).querySelectorAll('tbody tr').length).toBe(2);
    expect(el(f).querySelector('.tng-file-preview__hint')!.textContent).toContain('first 2 rows');
  });

  it('cuts long text at maxTextSize with a note', async () => {
    const f = await render();
    f.componentInstance.maxText.set(10);
    await show(f, new Blob(['0123456789ABCDEF'], { type: 'text/plain' }), { name: 'long.txt' });
    expect(el(f).querySelector('pre')!.textContent).toBe('0123456789');
    expect(el(f).querySelector('.tng-file-preview__hint')!.textContent).toContain('Showing only the first 10 B');
  });

  it('refuses a file over maxSize without reading it and offers a download', async () => {
    const f = await render();
    f.componentInstance.maxSize.set(5);
    await show(f, new Blob(['123456789'], { type: 'text/plain' }), { name: 'big.txt' });
    expect(el(f).textContent).toContain('too large to preview (9 B, the limit is 5 B)');
    expect(el(f).querySelector('pre')).toBeNull();
    expect(f.componentInstance.bad[0].reason).toBe('too-large');
    expect(el(f).querySelector('a.tng-file-preview__button')).not.toBeNull();
  });

  it('handles a 0-byte file', async () => {
    const f = await render();
    await show(f, new Blob([], { type: 'text/plain' }), { name: 'empty.txt' });
    expect(el(f).textContent).toContain('This file is empty.');
    expect(f.componentInstance.bad[0].reason).toBe('empty');
  });

  it('shows the unsupported card for unknown types', async () => {
    const f = await render();
    await show(f, new Blob(['PK'], { type: 'application/zip' }), { name: 'a.zip' });
    expect(el(f).textContent).toContain('No preview is available');
    expect(f.componentInstance.bad[0].reason).toBe('unsupported');
  });

  it('does not show binary data as text even when the type says text', async () => {
    const f = await render();
    await show(f, new Blob([new Uint8Array([65, 0, 66, 0, 255, 254])], { type: 'text/plain' }), { name: 'fake.txt' });
    expect(el(f).querySelector('pre')).toBeNull();
    expect(f.componentInstance.bad[0].reason).toBe('binary');
  });

  it('uses the extension when the MIME type is empty or generic', async () => {
    const f = await render();
    await show(f, new Blob(['a,b\n1,2'], { type: 'application/octet-stream' }), { name: 'x.csv' });
    expect(el(f).querySelector('table')).not.toBeNull();
  });

  it('lets the type input override a wrong MIME type', async () => {
    const f = await render();
    await show(f, new Blob(['{"a":1}'], { type: 'text/plain' }), { name: 'x.txt', type: 'application/json' });
    expect(el(f).querySelector('pre')!.textContent).toContain('"a": 1');
  });

  it('shows a picture from a Blob through an object address and revokes it on change and destroy', async () => {
    const f = await render();
    await show(f, new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' }), { name: 'p.png' });
    const img = el(f).querySelector('img')!;
    expect(img.getAttribute('src')).toBe('blob:test/0');
    expect(img.getAttribute('alt')).toBe('p.png');
    img.dispatchEvent(new Event('load'));
    await settle(f);
    expect(f.componentInstance.ok[0].kind).toBe('image');
    await show(f, new Blob(['x'], { type: 'text/plain' }), { name: 'q.txt' });
    expect(revoked).toContain('blob:test/0');
    f.destroy();
    expect(revoked).toContain('blob:test/1');
  });

  it('shows an error and emits failed when a picture is broken', async () => {
    const f = await render();
    await show(f, 'https://example.invalid/missing.png');
    el(f).querySelector('img')!.dispatchEvent(new Event('error'));
    await settle(f);
    expect(f.componentInstance.bad[0].reason).toBe('media');
    expect(el(f).querySelector('[role="alert"]')).not.toBeNull();
    expect(el(f).querySelector('img')).toBeNull();
  });

  it('puts a PDF in an object element with a fallback link and the right type for a mislabelled blob', async () => {
    const f = await render();
    await show(f, new Blob(['%PDF-1.4'], { type: 'application/octet-stream' }), { name: 'doc.pdf' });
    const obj = el(f).querySelector('object')!;
    expect(obj.getAttribute('type')).toBe('application/pdf');
    expect(obj.getAttribute('data')).toBe('blob:test/0');
    expect(obj.querySelector('a')).not.toBeNull();
  });

  it('renders audio and video with native elements', async () => {
    const f = await render();
    await show(f, new Blob(['x'], { type: 'audio/wav' }), { name: 'a.wav' });
    expect(el(f).querySelector('audio[controls]')).not.toBeNull();
    await show(f, new Blob(['x'], { type: 'video/webm' }), { name: 'v.webm' });
    expect(el(f).querySelector('video[controls]')).not.toBeNull();
  });

  it('refuses unsafe addresses', async () => {
    const f = await render();
    await show(f, 'javascript:alert(1)');
    expect(el(f).textContent).toContain('This address cannot be previewed.');
    expect(el(f).querySelector('a[href^="javascript"]')).toBeNull();
    expect(f.componentInstance.bad[0].reason).toBe('invalid-url');
    await show(f, 'data:application/pdf;base64,AAAA');
    expect(f.componentInstance.bad[1].reason).toBe('invalid-url');
    await show(f, 'data:text/html,<script>alert(1)</script>', { name: '' });
    expect(el(f).querySelector('object, iframe')).toBeNull();
  });

  it('reads a text address with fetch, honouring a failed response', async () => {
    const f = await render();
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    fetchMock.mockResolvedValueOnce(new Response('line one\nline two', { status: 200, headers: { 'content-type': 'text/plain' } }));
    await show(f, 'https://files.test/notes.txt');
    expect(el(f).querySelector('pre')!.textContent).toBe('line one\nline two');
    expect(f.componentInstance.ok[0].size).toBe(17);
    fetchMock.mockResolvedValueOnce(new Response('nope', { status: 404 }));
    await show(f, 'https://files.test/gone.txt');
    expect(f.componentInstance.bad.at(-1)!.reason).toBe('network');
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await show(f, 'https://files.test/blocked.txt');
    expect(f.componentInstance.bad.at(-1)!.reason).toBe('network');
    expect(el(f).querySelector('[role="alert"]')).not.toBeNull();
    fetchMock.mockRestore();
  });

  it('uses the Content-Type of the response when the address has no known extension', async () => {
    const f = await render();
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    fetchMock.mockResolvedValueOnce(new Response('{"ok":true}', { status: 200, headers: { 'content-type': 'application/json; charset=utf-8' } }));
    await show(f, 'https://api.test/report');
    expect(el(f).querySelector('pre')!.textContent).toContain('"ok": true');
    fetchMock.mockRestore();
  });

  it('rejects an address whose Content-Length is over the limit', async () => {
    const f = await render();
    f.componentInstance.maxSize.set(10);
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    fetchMock.mockResolvedValueOnce(new Response('x', { status: 200, headers: { 'content-type': 'text/plain', 'content-length': '999' } }));
    await show(f, 'https://files.test/huge.txt');
    expect(f.componentInstance.bad[0].reason).toBe('too-large');
    fetchMock.mockRestore();
  });

  it('ignores a Content-Length that is empty, negative or not a number', async () => {
    const f = await render();
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    for (const len of ['', '-5', 'abc', '1e9']) {
      fetchMock.mockResolvedValueOnce(new Response('hello world', { status: 200, headers: { 'content-type': 'text/plain', 'content-length': len } }));
      await show(f, 'https://files.test/len-' + len.length + '.txt');
      expect(el(f).querySelector('pre')!.textContent).toBe('hello world');
      expect(el(f).textContent).not.toContain('-5');
      expect(f.componentInstance.bad.length).toBe(0);
    }
    fetchMock.mockRestore();
  });

  it('ignores a slow response that arrives after the source changed', async () => {
    const f = await render();
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    let release!: (r: Response) => void;
    fetchMock.mockReturnValueOnce(new Promise<Response>((r) => (release = r)));
    await show(f, 'https://files.test/slow.txt');
    await show(f, new Blob(['fast'], { type: 'text/plain' }), { name: 'fast.txt' });
    release(new Response('slow', { status: 200, headers: { 'content-type': 'text/plain' } }));
    await settle(f);
    expect(el(f).querySelector('pre')!.textContent).toBe('fast');
    fetchMock.mockRestore();
  });

  it('accepts translated texts', async () => {
    const f = TestBed.createComponent(TngFilePreview);
    f.componentRef.setInput('labels', { empty: 'Nada que mostrar.' });
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Nada que mostrar.');
  });
});
