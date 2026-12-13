import { tngEmailLint } from './email-lint';
import { tngEmailEscape, tngEmailSafeUrl, tngEmailToHtml, tngEmailToText } from './email-export';
import {
  TngEmailBlock,
  TngEmailDesign,
  tngEmailCreateBlock,
  tngEmailDefaultSettings,
  tngEmailParagraph,
} from './email-model';

const design = (blocks: TngEmailBlock[], settings = {}): TngEmailDesign => ({ settings: { ...tngEmailDefaultSettings(), ...settings }, blocks });
const block = (type: Parameters<typeof tngEmailCreateBlock>[0], props: Record<string, unknown> = {}) => tngEmailCreateBlock(type, { props });
const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');

const XSS = [
  '<script>alert(1)</script>',
  '"><script>alert(1)</script>',
  "'><img src=x onerror=alert(1)>",
  '<img src=x onerror=alert(1)>',
  '<svg onload=alert(1)>',
  'javascript:alert(1)',
  'JaVaScRiPt:alert(1)',
  '  javascript:alert(1)',
  'java\tscript:alert(1)',
  'java\nscript:alert(1)',
  'data:text/html,<script>alert(1)</script>',
  'vbscript:msgbox(1)',
  '<iframe src="javascript:alert(1)"></iframe>',
  '" onmouseover="alert(1)',
  "' onfocus='alert(1)' autofocus='",
  '<a href="javascript:alert(1)">x</a>',
  '</td><script>alert(1)</script>',
  '<style>*{background:url(javascript:alert(1))}</style>',
  '&lt;script&gt;alert(1)&lt;/script&gt;',
  '`><img src=x onerror=alert(1)>',
];

describe('tngEmailEscape', () => {
  it('escapes markup characters, quotes and backticks', () => {
    expect(tngEmailEscape(`<a href="x" title='y'>&\``)).toBe('&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&#96;');
  });
});

describe('tngEmailSafeUrl', () => {
  it('allows http, https, mailto, tel and merge placeholders', () => {
    for (const u of ['http://a.com', 'https://a.com/x?y=1', 'mailto:a@b.com', 'tel:+123', '{{unsubscribe_url}}', '{{ base }}/x?u={{id}}']) {
      expect(tngEmailSafeUrl(u)).toBe(u);
    }
  });

  it('rejects dangerous or relative URLs', () => {
    for (const u of ['javascript:alert(1)', 'JAVASCRIPT:alert(1)', ' java\tscript:x', 'data:text/html,x', 'vbscript:x', '//evil.com', '/relative', 'ftp://a.com', 'https:', '', '   ', null, 42]) {
      expect(tngEmailSafeUrl(u)).toBeNull();
    }
  });

  it('accepts custom merge tag syntax at the start', () => {
    expect(tngEmailSafeUrl('*|UNSUB|*', [{ label: 'u', value: '*|UNSUB|*' }])).toBe('*|UNSUB|*');
    expect(tngEmailSafeUrl('*|UNSUB|*')).toBeNull();
  });
});

describe('tngEmailToHtml', () => {
  it('writes the document frame: preheader, MSO wrappers, responsive style block, presentation tables', () => {
    const html = tngEmailToHtml(design([], { preheader: 'Hello <b>there</b>', width: 640 }));
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(html).toContain('<!--[if mso]>');
    expect(html).toContain('width="640"');
    expect(html).toContain('max-width:640px');
    expect(html).toContain('display:none');
    expect(html).toContain('Hello &lt;b&gt;there&lt;/b&gt;');
    expect(html).toContain('@media only screen and (max-width');
    expect(html).toContain('prefers-color-scheme:dark');
    expect(html).not.toMatch(/display:\s*(flex|grid)/);
    const doc = parse(html);
    expect(doc.querySelectorAll('table').length).toBeGreaterThan(1);
    doc.querySelectorAll('table').forEach((t) => expect(t.getAttribute('role')).toBe('presentation'));
  });

  it('exports a heading with level, alignment and escaped text', () => {
    const html = tngEmailToHtml(design([block('heading', { text: 'A & <B>', level: 2, align: 'center' })]));
    expect(html).toContain('<h2');
    expect(html).toContain('A &amp; &lt;B&gt;');
    expect(html).toContain('text-align:center');
  });

  it('exports text with bold, italic, underline, links and lists', () => {
    const rich = [
      { kind: 'p', items: [[{ text: 'Hi ', bold: true }, { text: 'there', italic: true, underline: true }, { text: ' link', href: 'https://a.com/?a=1&b=2' }]] },
      { kind: 'ul', items: [[{ text: 'one' }], [{ text: 'two' }]] },
      { kind: 'ol', items: [[{ text: 'first' }]] },
    ];
    const html = tngEmailToHtml(design([block('text', { rich })]));
    expect(html).toContain('<strong>Hi </strong>');
    expect(html).toContain('<u><em>there</em></u>');
    expect(html).toContain('href="https://a.com/?a=1&amp;b=2"');
    expect(html).toContain('<ul');
    expect(html).toContain('<li style="margin:0 0 4px;">one</li>');
    expect(html).toContain('<ol');
  });

  it('drops links with disallowed URLs but keeps their text', () => {
    const html = tngEmailToHtml(design([block('text', { rich: [{ kind: 'p', items: [[{ text: 'click', href: 'javascript:alert(1)' }]] }] })]));
    expect(html).toContain('click');
    expect(html).not.toContain('javascript');
    expect(parse(html).querySelectorAll('a').length).toBe(0);
  });

  it('exports an image with alt text always present, width and a link', () => {
    const html = tngEmailToHtml(design([block('image', { url: 'https://a.com/i.png', alt: '', width: 300, link: 'https://a.com' })]));
    const img = parse(html).querySelector('img')!;
    expect(img.getAttribute('alt')).toBe('');
    expect(img.getAttribute('width')).toBe('300');
    expect(img.closest('a')?.getAttribute('href')).toBe('https://a.com');
  });

  it('omits an image whose URL is not allowed', () => {
    expect(parse(tngEmailToHtml(design([block('image', { url: 'javascript:alert(1)' })]))).querySelectorAll('img').length).toBe(0);
    expect(parse(tngEmailToHtml(design([block('image', { url: 'mailto:a@b.c' })]))).querySelectorAll('img').length).toBe(0);
  });

  it('exports a bulletproof button with padding in the table cell', () => {
    const html = tngEmailToHtml(design([block('button', { label: 'Go', url: 'https://a.com', background: '#112233', color: '#ffffff', radius: 8, fullWidth: true })]));
    const doc = parse(html);
    const a = doc.querySelector('a[href="https://a.com"]')!;
    const td = a.closest('td')!;
    expect(td.getAttribute('bgcolor')).toBe('#112233');
    expect(td.getAttribute('style')).toContain('padding:12px 24px');
    expect(td.getAttribute('style')).toContain('border-radius:8px');
    expect(a.getAttribute('style')).toContain('display:block');
  });

  it('exports a divider, a spacer and falls back for bad colours', () => {
    const html = tngEmailToHtml(design([block('divider', { color: 'red;background:url(x)', thickness: 2 }), block('spacer', { height: 40 })]));
    expect(html).toContain('border-top:2px solid #e2e8f0');
    expect(html).toContain('height:40px');
    expect(html).not.toContain('url(x)');
  });

  it('exports social icons as text badges and skips entries without a valid URL', () => {
    const html = tngEmailToHtml(
      design([block('social', { items: [{ platform: 'facebook', url: 'https://facebook.com/x' }, { platform: 'x', url: 'javascript:1' }, { platform: 'nope', url: 'https://a.com' }] })]),
    );
    const links = parse(html).querySelectorAll('a[aria-label]');
    expect(links.length).toBe(1);
    expect(links[0].getAttribute('aria-label')).toBe('Facebook');
    expect(html).not.toContain('<svg');
  });

  it('exports a menu row', () => {
    const html = tngEmailToHtml(design([block('menu', { items: [{ label: 'Home', url: 'https://a.com' }, { label: 'Bad', url: 'javascript:1' }] })]));
    const doc = parse(html);
    expect(doc.querySelectorAll('a[href="https://a.com"]').length).toBe(1);
    expect(html).toContain('Bad');
    expect(html).not.toContain('javascript');
  });

  it('exports a footer with the unsubscribe placeholder', () => {
    const html = tngEmailToHtml(design([block('footer', { address: '1 Main St', legal: 'Legal', unsubscribeLabel: 'Opt out', unsubscribeUrl: '{{unsubscribe_url}}' })]));
    expect(html).toContain('href="{{unsubscribe_url}}"');
    expect(html).toContain('1 Main St');
    expect(html).toContain('Opt out');
  });

  it('exports columns as stacking inline-block cells with MSO ghost tables', () => {
    const cols = tngEmailCreateBlock('columns', { props: { count: 3, gap: 20 } });
    cols.children!.push({ id: 'x', type: 'column', props: {}, children: [] });
    cols.children![0].children!.push(block('heading', { text: 'One' }));
    cols.children![1].children!.push(block('text', { rich: [tngEmailParagraph('Two')] }));
    const html = tngEmailToHtml(design([cols]));
    expect(html.match(/class="tng-col"/g)?.length).toBe(3);
    expect(html).toContain('display:inline-block');
    expect(html).toContain('<!--[if mso]><table');
    expect(html).toContain('.tng-col{display:block !important');
    expect(html).toContain('One');
    expect(html).toContain('Two');
    expect(html).not.toMatch(/display:\s*(flex|grid)/);
  });

  it('non-stacking columns use percentage widths and no stack class', () => {
    const cols = tngEmailCreateBlock('columns', { props: { count: 2, stack: false } });
    const html = tngEmailToHtml(design([cols]));
    expect(html).toContain('width:50.00%');
    expect(html).not.toContain('class="tng-col"');
  });

  it('keeps merge tags by default and replaces them with samples on request', () => {
    const tags = [{ label: 'First name', value: '{{first_name}}', sample: 'Ada' }];
    const d = design([block('heading', { text: 'Hi {{first_name}}' }), block('button', { label: 'Go', url: 'https://a.com/?u={{first_name}}' })]);
    expect(tngEmailToHtml(d, { mergeTags: tags })).toContain('Hi {{first_name}}');
    const sample = tngEmailToHtml(d, { mergeTags: tags, mergeMode: 'sample' });
    expect(sample).toContain('Hi Ada');
    expect(sample).toContain('u=Ada');
  });

  it('a sample cannot smuggle a dangerous URL or markup', () => {
    const tags = [{ label: 'x', value: '{{x}}', sample: 'javascript:alert(1)' }];
    const html = tngEmailToHtml(design([block('button', { label: '{{x}}', url: '{{x}}' })]), { mergeTags: tags, mergeMode: 'sample' });
    expect(html).not.toMatch(/href="javascript/i);
    const tags2 = [{ label: 'x', value: '{{x}}', sample: '<script>alert(1)</script>' }];
    const html2 = tngEmailToHtml(design([block('heading', { text: '{{x}}' })]), { mergeTags: tags2, mergeMode: 'sample' });
    expect(parse(html2).querySelectorAll('script').length).toBe(0);
  });

  it('survives malformed designs', () => {
    const bad = { settings: { width: 'x', background: 'url(x)' }, blocks: [{ id: 'a', type: 'text', props: { rich: 'nope', paddingY: 'zz' } }, { id: 'b', type: 'bogus', props: null }] } as unknown as TngEmailDesign;
    expect(() => tngEmailToHtml(bad)).not.toThrow();
    expect(tngEmailToHtml(bad)).not.toContain('url(x)');
  });

  it('forceDark emits the dark rules outside a media query', () => {
    expect(tngEmailToHtml(design([]), { forceDark: true })).not.toContain('prefers-color-scheme');
  });

  it('makes 20 XSS payloads inert in every text and URL slot', () => {
    for (const payload of XSS) {
      const cols = tngEmailCreateBlock('columns');
      cols.children![0].children!.push(block('heading', { text: payload }));
      const d = design(
        [
          block('heading', { text: payload, color: payload, align: payload, level: payload }),
          block('text', { rich: [{ kind: 'p', items: [[{ text: payload, href: payload }]] }], color: payload }),
          block('image', { url: payload, alt: payload, link: payload }),
          block('image', { url: 'https://a.com/i.png', alt: payload, link: payload }),
          block('button', { label: payload, url: payload, background: payload, color: payload }),
          block('divider', { color: payload }),
          block('social', { items: [{ platform: 'facebook', url: payload }, { platform: payload, url: 'https://a.com' }] }),
          block('menu', { items: [{ label: payload, url: payload }] }),
          block('footer', { address: payload, legal: payload, unsubscribeLabel: payload, unsubscribeUrl: payload }),
          cols,
        ],
        { preheader: payload, title: payload, fontFamily: payload, textColor: payload, linkColor: payload, background: payload },
      );
      const html = tngEmailToHtml(d);
      const doc = parse(html);
      expect(doc.querySelectorAll('script, iframe, object, embed, svg').length).toBe(0);
      expect(doc.querySelectorAll('style').length).toBe(1);
      doc.querySelectorAll('*').forEach((el) => {
        for (const attr of Array.from(el.attributes)) {
          expect(attr.name.startsWith('on')).toBe(false);
          if (['href', 'src'].includes(attr.name)) expect(attr.value).toMatch(/^(https?:|mailto:|tel:|\{\{)/i);
        }
      });
      expect(doc.querySelectorAll('img[onerror]').length).toBe(0);
      // the payload never appears as live markup
      expect(html).not.toContain('<script>alert');
      expect(html).not.toContain('<img src=x');
      expect(html).not.toContain('<svg onload');
      expect(html).not.toContain('<iframe');
    }
  });
});

describe('tngEmailToText', () => {
  it('writes a readable plain-text version', () => {
    const d = design([
      block('heading', { text: 'Welcome', level: 1 }),
      block('text', { rich: [{ kind: 'p', items: [[{ text: 'See ' }, { text: 'docs', href: 'https://a.com/docs' }]] }, { kind: 'ul', items: [[{ text: 'a' }], [{ text: 'b' }]] }, { kind: 'ol', items: [[{ text: 'x' }], [{ text: 'y' }]] }] }),
      block('image', { url: 'https://a.com/i.png', alt: 'A cat' }),
      block('button', { label: 'Go', url: 'https://a.com' }),
      block('divider'),
      block('social', { items: [{ platform: 'github', url: 'https://github.com/x' }] }),
      block('footer', { address: '1 Main St', legal: 'Legal', unsubscribeLabel: 'Unsubscribe', unsubscribeUrl: '{{unsubscribe_url}}' }),
    ]);
    const t = tngEmailToText(d);
    expect(t).toContain('WELCOME');
    expect(t).toContain('See docs (https://a.com/docs)');
    expect(t).toContain('- a\n- b');
    expect(t).toContain('1. x\n2. y');
    expect(t).toContain('[A cat]');
    expect(t).toContain('Go: https://a.com');
    expect(t).toContain('----');
    expect(t).toContain('GitHub: https://github.com/x');
    expect(t).toContain('Unsubscribe: {{unsubscribe_url}}');
    expect(t).not.toContain('<');
  });

  it('includes columns content in order and omits bad URLs', () => {
    const cols = tngEmailCreateBlock('columns');
    cols.children![0].children!.push(block('heading', { text: 'Left', level: 2 }));
    cols.children![1].children!.push(block('button', { label: 'Bad', url: 'javascript:1' }));
    const t = tngEmailToText(design([cols]));
    expect(t.indexOf('Left')).toBeLessThan(t.indexOf('Bad'));
    expect(t).not.toContain('javascript');
  });

  it('can use sample values', () => {
    const t = tngEmailToText(design([block('heading', { text: 'Hi {{n}}', level: 2 })]), { mergeMode: 'sample', mergeTags: [{ label: 'n', value: '{{n}}', sample: 'Bo' }] });
    expect(t).toContain('Hi Bo');
  });
});

describe('tngEmailLint', () => {
  const codes = (d: TngEmailDesign) => tngEmailLint(d).map((i) => i.code);

  it('flags images without alt text or width, with ids to select', () => {
    const img = block('image', { url: 'https://a.com/i.png', alt: '', width: 0 });
    const issues = tngEmailLint(design([img]));
    expect(issues.filter((i) => i.blockId === img.id).map((i) => i.code).sort()).toEqual(['image-alt', 'image-width']);
  });

  it('flags images without a valid URL', () => {
    expect(codes(design([block('image', { url: '', alt: 'x', width: 10 })]))).toContain('image-url');
  });

  it('flags low contrast button text', () => {
    expect(codes(design([block('button', { background: '#ffff00', color: '#ffffff' })]))).toContain('button-contrast');
    expect(codes(design([block('button', { background: '#000000', color: '#ffffff' })]))).not.toContain('button-contrast');
  });

  it('flags links without a URL (button, menu, social, text links)', () => {
    const d = design([
      block('button', { url: '' }),
      block('menu', { items: [{ label: 'a', url: 'nope' }] }),
      block('social', { items: [{ platform: 'x', url: '' }] }),
      block('text', { rich: [{ kind: 'p', items: [[{ text: 'a', href: 'javascript:1' }]] }] }),
    ]);
    expect(tngEmailLint(d).filter((i) => i.code === 'link-url').length).toBe(4);
  });

  it('flags empty blocks', () => {
    const d = design([block('heading', { text: ' ' }), block('text', { rich: [] }), block('button', { label: '' }), tngEmailCreateBlock('columns')]);
    expect(tngEmailLint(d).filter((i) => i.code === 'empty-block').length).toBe(4);
  });

  it('flags a missing footer, and clears it when a footer exists', () => {
    expect(codes(design([]))).toContain('no-footer');
    expect(codes(design([tngEmailCreateBlock('footer')]))).not.toContain('no-footer');
  });

  it('flags oversized HTML', () => {
    const rich = [tngEmailParagraph('x'.repeat(120_000))];
    expect(codes(design([block('text', { rich }), tngEmailCreateBlock('footer')]))).toContain('size');
    expect(codes(design([tngEmailCreateBlock('footer')]))).not.toContain('size');
  });

  it('reports nothing for a healthy email', () => {
    const d = design([block('heading', { text: 'Hi' }), block('image', { url: 'https://a.com/i.png', alt: 'a', width: 200 }), block('button', {}), tngEmailCreateBlock('footer')]);
    expect(tngEmailLint(d)).toEqual([]);
  });
});
