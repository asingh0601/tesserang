import { tngCleanPastedHtml, tngHtmlToText, tngSafeHtmlUrl, tngSanitizeHtml, tngTextToHtml } from './rte-sanitize';

const DANGEROUS_TAGS = ['script', 'iframe', 'frame', 'object', 'embed', 'svg', 'math', 'style', 'link', 'meta', 'form', 'input', 'button', 'base', 'video', 'audio', 'noscript'];

/** Parses the sanitiser output again, the way a browser would, and fails on anything that could run script. */
function assertSafe(out: string, allowDataImage = false): void {
  const doc = new DOMParser().parseFromString(`<body>${out}</body>`, 'text/html');
  for (const tag of DANGEROUS_TAGS) expect(doc.body.querySelectorAll(tag).length, `<${tag}> in: ${out}`).toBe(0);
  doc.body.querySelectorAll('*').forEach((el) => {
    for (const a of Array.from(el.attributes)) {
      expect(a.name.startsWith('on'), `${a.name} in: ${out}`).toBe(false);
      expect(['style', 'class', 'href', 'src', 'alt', 'title', 'target', 'rel', 'colspan', 'rowspan', 'width', 'height', 'start', 'data-task', 'data-checked']).toContain(a.name);
      if (a.name === 'href' || a.name === 'src') {
        const v = a.value.replace(/[\u0000- ]/g, '').toLowerCase();
        expect(/^(javascript|vbscript|data):/.test(v) && !(allowDataImage && /^data:image\//.test(v)), `${a.name}=${a.value} in: ${out}`).toBe(false);
        expect(v.startsWith('//'), `protocol-relative ${a.name} in: ${out}`).toBe(false);
      }
      if (a.name === 'style') expect(/url\s*\(|expression|javascript|@import/i.test(a.value), `style in: ${out}`).toBe(false);
    }
  });
}

const PAYLOADS: [string, string][] = [
  ['script tag', '<script>alert(1)</script>'],
  ['img onerror', '<img src=x onerror=alert(1)>'],
  ['javascript href', '<a href="javascript:alert(1)">x</a>'],
  ['tab inside scheme', '<a href="jav&#x09;ascript:alert(1)">x</a>'],
  ['mixed case scheme', '<a href="JaVaScRiPt:alert(1)">x</a>'],
  ['svg onload', '<svg onload=alert(1)></svg>'],
  ['script in svg', '<svg><script>alert(1)</script></svg>'],
  ['iframe javascript', '<iframe src="javascript:alert(1)"></iframe>'],
  ['body onload', '<body onload=alert(1)>text'],
  ['style url javascript', '<p style="background:url(javascript:alert(1))">x</p>'],
  ['style expression', '<p style="color:red;expression(alert(1))">x</p>'],
  ['data html image', '<img src="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">'],
  ['data svg image', '<img src="data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+">'],
  ['mXSS math style', '<math><mtext><table><mglyph><style><img src=x onerror=alert(1)>'],
  ['mXSS noscript', '<noscript><p title="</noscript><img src=x onerror=alert(1)>">'],
  ['data href', '<a href="data:text/html,<script>alert(1)</script>">x</a>'],
  ['form action', '<form action="javascript:alert(1)"><input type=submit></form>'],
  ['object data', '<object data="javascript:alert(1)"></object>'],
  ['embed src', '<embed src="javascript:alert(1)">'],
  ['link stylesheet', '<link rel=stylesheet href="javascript:alert(1)">'],
  ['meta refresh', '<meta http-equiv="refresh" content="0;url=javascript:alert(1)">'],
  ['protocol-relative href', '<a href="//evil.example/x">x</a>'],
  ['backslash href', '<a href="\\\\evil.example">x</a>'],
  ['onmouseover', '<p onmouseover="alert(1)">hover</p>'],
  ['broken markup', '<<script>alert(1)//<</script>'],
  ['style import', "<style>@import 'javascript:alert(1)'</style>"],
  ['button formaction', '<button formaction="javascript:alert(1)">x</button>'],
  ['video source', '<video><source onerror=alert(1)></video>'],
  ['vbscript href', '<a href="vbscript:msgbox(1)">x</a>'],
  ['entity encoded scheme', '<a href="&#106;avascript:alert(1)">x</a>'],
  ['newline in scheme', '<a href="java\nscript:alert(1)">x</a>'],
  ['img src javascript', '<img src="javascript:alert(1)">'],
  ['nested event handler', '<div><p><b onclick="alert(1)">x</b></p></div>'],
];

describe('tngSanitizeHtml: XSS payloads', () => {
  it('has at least 25 payloads', () => {
    expect(PAYLOADS.length).toBeGreaterThanOrEqual(25);
  });

  for (const [name, payload] of PAYLOADS) {
    it(`neutralises: ${name}`, () => {
      assertSafe(tngSanitizeHtml(payload));
      assertSafe(tngSanitizeHtml(payload, { allowDataImages: true }), true);
      assertSafe(tngCleanPastedHtml(payload));
      // Idempotent: sanitising the output again changes nothing.
      const once = tngSanitizeHtml(payload);
      expect(tngSanitizeHtml(once)).toBe(once);
    });
  }

  it('drops the active content but keeps harmless text around it', () => {
    expect(tngSanitizeHtml('<p>before</p><script>alert(1)</script><p>after</p>')).toBe('<p>before</p><p>after</p>');
    expect(tngSanitizeHtml('<a href="javascript:alert(1)">click</a>')).toBe('click');
  });

  it('keeps an image data URL only when allowed, and never an svg one', () => {
    const png = '<img src="data:image/png;base64,iVBORw0KGgo=" alt="x">';
    expect(tngSanitizeHtml(png)).toBe('');
    expect(tngSanitizeHtml(png, { allowDataImages: true })).toContain('data:image/png;base64,iVBORw0KGgo=');
    expect(tngSanitizeHtml('<img src="data:image/svg+xml;base64,PHN2Zz4=">', { allowDataImages: true })).toBe('');
  });

  it('returns an empty string for empty input and escapes when there is no DOM', () => {
    expect(tngSanitizeHtml('')).toBe('');
    expect(tngSanitizeHtml(null)).toBe('');
    expect(tngSanitizeHtml(undefined)).toBe('');
    const real = globalThis.DOMParser;
    try {
      (globalThis as { DOMParser?: unknown }).DOMParser = undefined;
      expect(tngSanitizeHtml('<img src=x onerror=alert(1)>')).toBe('&lt;img src=x onerror=alert(1)&gt;');
      expect(tngSanitizeHtml('<b>"a" & \'b\'</b>')).toBe('&lt;b&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/b&gt;');
    } finally {
      globalThis.DOMParser = real;
    }
  });
});

describe('tngSanitizeHtml: allowed structure is kept', () => {
  it('keeps headings, paragraphs and inline marks', () => {
    const html = '<h1>T</h1><h2>S</h2><p>a <strong>b</strong> <em>c</em> <u>d</u> <s>e</s> <sub>f</sub> <sup>g</sup> <code>h</code></p>';
    expect(tngSanitizeHtml(html)).toBe(html);
  });

  it('renames b, i, strike and del to the editor tags', () => {
    expect(tngSanitizeHtml('<p><b>a</b><i>b</i><strike>c</strike><del>d</del></p>')).toBe('<p><strong>a</strong><em>b</em><s>c</s><s>d</s></p>');
  });

  it('keeps lists, task lists, quotes, code blocks and rules', () => {
    const html = '<ul><li>a<ul><li>b</li></ul></li></ul><ol start="3"><li>c</li></ol><ul data-task=""><li data-checked="true">t</li></ul><blockquote><p>q</p></blockquote><pre>x\ny</pre><hr>';
    expect(tngSanitizeHtml(html)).toBe(html);
  });

  it('keeps tables with spans', () => {
    const html = '<table><thead><tr><th>h</th></tr></thead><tbody><tr><td colspan="2" rowspan="3">c</td></tr></tbody></table>';
    expect(tngSanitizeHtml(html)).toBe(html);
  });

  it('keeps links with rel and only a _blank target', () => {
    expect(tngSanitizeHtml('<a href="https://example.com/a?b=1#c" target="_blank" title="t">x</a>')).toBe('<a href="https://example.com/a?b=1#c" title="t" target="_blank" rel="noopener noreferrer">x</a>');
    expect(tngSanitizeHtml('<a href="mailto:a@b.co" target="_self">x</a>')).toBe('<a href="mailto:a@b.co" rel="noopener noreferrer">x</a>');
    expect(tngSanitizeHtml('<a href="tel:+15551234">x</a>')).toContain('tel:+15551234');
    expect(tngSanitizeHtml('<a href="/docs/page">x</a>')).toContain('href="/docs/page"');
    expect(tngSanitizeHtml('<a href="#top">x</a>')).toContain('href="#top"');
  });

  it('keeps images with http(s) sources and dimensions', () => {
    expect(tngSanitizeHtml('<img src="https://x.test/a.png" alt="A" width="100" height="50" onload="x()">')).toBe('<img src="https://x.test/a.png" alt="A" width="100" height="50">');
    expect(tngSanitizeHtml('<img src="https://x.test/a.png">', { allowImages: false })).toBe('');
  });

  it('keeps only the safe style subset', () => {
    const out = tngSanitizeHtml('<p style="text-align:center;margin:20px;position:fixed"><span style="color:#ff0000;background-color:rgb(1, 2, 3);font-size:18px;font-family:Arial">x</span></p>');
    expect(out).toBe('<p style="text-align: center"><span style="color: #ff0000; background-color: rgb(1, 2, 3); font-size: 18px">x</span></p>');
    expect(tngSanitizeHtml('<span style="color:red">x</span>', { allowStyles: false })).toBe('x');
    expect(tngSanitizeHtml('<span style="color:var(--x)">x</span>')).toBe('x');
  });

  it('unwraps unknown tags and turns divs into paragraphs', () => {
    expect(tngSanitizeHtml('<section><custom-el>text</custom-el></section>')).toBe('<p>text</p>');
    expect(tngSanitizeHtml('<div><p>a</p><p>b</p></div>')).toBe('<p>a</p><p>b</p>');
  });

  it('unwraps a paragraph inside a list item', () => {
    expect(tngSanitizeHtml('<ul><li><p>one</p></li></ul>')).toBe('<ul><li>one</li></ul>');
  });

  it('can drop tables', () => {
    expect(tngSanitizeHtml('<table><tr><td>cell</td></tr></table>', { allowTables: false })).toContain('cell');
    expect(tngSanitizeHtml('<table><tr><td>cell</td></tr></table>', { allowTables: false })).not.toContain('<table');
  });

  it('removes zero-width spaces and empty marks', () => {
    expect(tngSanitizeHtml('<p>a\u200bb<strong>\u200b</strong></p>')).toBe('<p>ab</p>');
  });
});

describe('tngSafeHtmlUrl', () => {
  it('accepts the allowed schemes and relative URLs', () => {
    for (const u of ['https://a.test', 'http://a.test', 'mailto:a@b.co', 'tel:+1555', '/a/b', 'a/b', '#x', '?q=1']) expect(tngSafeHtmlUrl(u), u).toBe(u);
  });
  it('refuses scripts and protocol-relative URLs', () => {
    for (const u of ['javascript:x', ' JAVASCRIPT:x', 'java\tscript:x', 'data:text/html,x', 'vbscript:x', '//evil', '/\\evil', '\\\\evil', 'file:///c', 'ftp://x', '']) expect(tngSafeHtmlUrl(u), JSON.stringify(u)).toBe('');
  });
  it('honours a custom protocol list', () => {
    expect(tngSafeHtmlUrl('ftp://x.test', ['ftp'])).toBe('ftp://x.test');
    expect(tngSafeHtmlUrl('https://x.test', ['ftp'])).toBe('');
  });
});

describe('tngCleanPastedHtml', () => {
  it('turns Google Docs spans into semantic marks and drops the wrapper, fonts and ids', () => {
    const html =
      '<meta charset="utf-8"><b style="font-weight:normal;" id="docs-internal-guid-1234"><p dir="ltr" style="line-height:1.38;margin-top:0pt"><span style="font-size:11pt;font-family:Arial;color:#000000;font-weight:700;">Bold</span><span style="font-size:11pt;font-family:Arial;color:#000000;"> plain </span><span style="font-style:italic;text-decoration:underline;">both</span></p></b>';
    expect(tngCleanPastedHtml(html)).toBe('<p><strong>Bold</strong> plain <u><em>both</em></u></p>');
  });

  it('cleans Word markup: classes, mso styles, o:p and empty paragraphs', () => {
    const html =
      "<html xmlns:o=\"urn:schemas-microsoft-com:office:office\"><body><!--StartFragment--><p class=MsoNormal style='margin:0cm;mso-margin-top-alt:auto'><span style='font-size:12.0pt;font-family:\"Times New Roman\",serif;mso-fareast-font-family:\"Times New Roman\"'>Hello <b>world</b><o:p></o:p></span></p><p class=MsoNormal><o:p>&nbsp;</o:p></p><!--EndFragment--></body></html>";
    expect(tngCleanPastedHtml(html)).toBe('<p>Hello <strong>world</strong></p>');
  });

  it('turns Word list paragraphs into a list without the typed bullet', () => {
    const html =
      "<p class=MsoListParagraphCxSpFirst style='mso-list:l0 level1 lfo1'><![if !supportLists]><span style='mso-list:Ignore'>·<span>&nbsp;&nbsp;</span></span><![endif]>One</p><p class=MsoListParagraphCxSpLast style='mso-list:l0 level1 lfo1'><![if !supportLists]><span style='mso-list:Ignore'>·<span>&nbsp;&nbsp;</span></span><![endif]>Two</p>";
    expect(tngCleanPastedHtml(html)).toBe('<ul><li>One</li><li>Two</li></ul>');
  });

  it('keeps structure from a web page: headings, links, lists and tables, but not colours or classes', () => {
    const html =
      '<h2 class="title" style="color:red;font-family:Georgia">Title</h2><p class="x"><a href="https://example.com" style="color:blue" onclick="x()">link</a></p><ol><li>a</li><li>b</li></ol><table class="t"><tr><td style="background:#eee">c</td></tr></table>';
    const out = tngCleanPastedHtml(html);
    expect(out).toContain('<h2>Title</h2>');
    expect(out).toContain('<a href="https://example.com" rel="noopener noreferrer">link</a>');
    expect(out).toContain('<ol><li>a</li><li>b</li></ol>');
    expect(out).toContain('<td>c</td>');
    expect(out).not.toMatch(/style=|class=|onclick/);
  });

  it('keeps alignment, converts sub and superscript, and drops style and script blocks', () => {
    const out = tngCleanPastedHtml('<style>p{color:red}</style><p style="text-align:center">x<span style="vertical-align:super">2</span><script>alert(1)</script></p>');
    expect(out).toBe('<p style="text-align: center">x<sup>2</sup></p>');
  });

  it('returns an empty string for empty input', () => {
    expect(tngCleanPastedHtml('')).toBe('');
    expect(tngCleanPastedHtml(null)).toBe('');
  });
});

describe('text helpers', () => {
  it('turns plain text into escaped paragraphs and line breaks', () => {
    expect(tngTextToHtml('a <b>\nc\n\nd')).toBe('<p>a &lt;b&gt;<br>c</p><p>d</p>');
    expect(tngTextToHtml('')).toBe('');
  });
  it('extracts visible text', () => {
    expect(tngHtmlToText('<h1>A</h1><p>b <strong>c</strong></p><ul><li>d</li><li>e</li></ul>')).toBe('A\nb c\nd\ne');
    expect(tngHtmlToText('')).toBe('');
  });
});

describe('Quill HTML import', () => {
  it('turns data-list items into real bullet, numbered and task lists', () => {
    const out = tngSanitizeHtml(
      '<ol><li data-list="bullet"><span class="ql-ui" contenteditable="false"></span>a</li><li data-list="bullet">b</li><li data-list="ordered">c</li><li data-list="unchecked">d</li><li data-list="checked">e</li></ol>',
    );
    const doc = new DOMParser().parseFromString(`<body>${out}</body>`, 'text/html');
    const lists = Array.from(doc.body.children).map((e) => e.tagName + (e.hasAttribute('data-task') ? '*' : ''));
    expect(lists).toEqual(['UL', 'OL', 'UL*']);
    expect(doc.body.children[0].querySelectorAll('li').length).toBe(2);
    expect(doc.body.children[0].textContent).toBe('ab');
    expect(doc.body.children[2].querySelectorAll('li')[1].getAttribute('data-checked')).toBe('true');
  });

  it('nests by ql-indent and converts alignment and code blocks', () => {
    const out = tngSanitizeHtml(
      '<ol><li data-list="bullet">a</li><li data-list="bullet" class="ql-indent-1">b</li><li data-list="bullet">c</li></ol><p class="ql-align-center">mid</p><div class="ql-code-block-container"><div class="ql-code-block">x = 1</div><div class="ql-code-block">y = 2</div></div>',
    );
    const doc = new DOMParser().parseFromString(`<body>${out}</body>`, 'text/html');
    expect(doc.body.querySelector('ul > li > ul > li')?.textContent).toBe('b');
    expect(doc.body.querySelectorAll('ul > li').length).toBe(3);
    expect(doc.body.querySelector('p')?.getAttribute('style')).toContain('text-align: center');
    expect(doc.body.querySelector('pre')?.textContent).toBe('x = 1\ny = 2');
  });
});
