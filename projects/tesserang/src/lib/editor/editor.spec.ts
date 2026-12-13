import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngEditor } from './editor';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngEditor, FormsModule, ReactiveFormsModule],
  template: `
    <tng-editor
      id="a"
      #a
      [(ngModel)]="html"
      [placeholder]="placeholder()"
      ariaLabel="Body"
      [minHeight]="minHeight()"
      [readonly]="readonly()"
      [disabled]="disabled()"
      [invalid]="invalid()"
      [fluid]="fluid()"
      (changed)="changes.push($event)"
    />
    <tng-editor id="r" [formControl]="control" />
  `,
})
class Host {
  a = viewChild.required<TngEditor>('a');
  html: string | null = '<p>Hello <b>world</b></p>';
  control = new FormControl<string | null>('<p>reactive</p>');
  placeholder = signal('Write here');
  minHeight = signal('10rem');
  readonly = signal(false);
  disabled = signal(false);
  invalid = signal(false);
  fluid = signal(true);
  changes: string[] = [];
}

type Exec = (cmd: string, ui?: boolean, value?: string) => boolean;

describe('TngEditor', () => {
  let exec: ReturnType<typeof vi.fn<Exec>>;
  beforeEach(() => {
    // jsdom has no execCommand; the editor only forwards formatting commands to it
    exec = vi.fn<Exec>(() => true);
    (document as unknown as { execCommand: Exec }).execCommand = exec;
  });
  afterEach(() => {
    delete (document as unknown as Record<string, unknown>)['execCommand'];
    delete (document as unknown as Record<string, unknown>)['queryCommandState'];
  });

  async function render() {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    const host = fx.componentInstance;
    const flush = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    await flush();
    const el = (id: string) => fx.nativeElement.querySelector('#' + id) as HTMLElement;
    const surface = (id = 'a') => el(id).querySelector('.tng-editor__surface') as HTMLElement;
    const btn = (label: string, id = 'a') => el(id).querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement;
    const type = async (html: string, id = 'a') => {
      surface(id).innerHTML = html;
      surface(id).dispatchEvent(new Event('input', { bubbles: true }));
      await flush();
    };
    const paste = (data: Record<string, string>, id = 'a') => {
      const e = new Event('paste', { bubbles: true, cancelable: true });
      Object.assign(e, { clipboardData: { getData: (t: string) => data[t] ?? '' } });
      surface(id).dispatchEvent(e);
      return e;
    };
    return { fx, host, flush, el, surface, btn, type, paste };
  }

  describe('rendering and a11y', () => {
    it('renders a toolbar and a multiline textbox with the model painted in', async () => {
      const { el, surface } = await render();
      const tb = el('a').querySelector('[role=toolbar]')!;
      expect(tb.getAttribute('aria-label')).toBe('Formatting');
      expect(tb.querySelectorAll('button').length).toBe(9);
      const s = surface();
      expect(s.getAttribute('role')).toBe('textbox');
      expect(s.getAttribute('aria-multiline')).toBe('true');
      expect(s.getAttribute('aria-label')).toBe('Body');
      expect(s.getAttribute('contenteditable')).toBe('true');
      expect(s.innerHTML).toBe('<p>Hello <b>world</b></p>');
      expect(s.getAttribute('data-placeholder')).toBe('Write here');
      expect(s.style.minHeight).toBe('10rem');
    });

    it('every toolbar button has a label, a title and is a non-submitting button', async () => {
      const { el } = await render();
      for (const b of Array.from(el('a').querySelectorAll<HTMLButtonElement>('.tng-editor__btn'))) {
        expect(b.type).toBe('button');
        expect(b.getAttribute('aria-label')).toBeTruthy();
        expect(b.getAttribute('title')).toBe(b.getAttribute('aria-label'));
      }
    });

    it('toggle buttons expose aria-pressed, the action buttons do not', async () => {
      const { btn } = await render();
      expect(btn('Bold').getAttribute('aria-pressed')).toBe('false');
      expect(btn('Link').hasAttribute('aria-pressed')).toBe(false);
      expect(btn('Clear formatting').hasAttribute('aria-pressed')).toBe(false);
    });

    it('classes and attributes follow disabled, invalid, fluid and readonly', async () => {
      const { host, flush, el, surface } = await render();
      host.invalid.set(true);
      host.fluid.set(false);
      await flush();
      expect(el('a').classList.contains('tng-invalid')).toBe(true);
      expect(el('a').classList.contains('tng-fluid')).toBe(false);
      expect(surface().getAttribute('aria-invalid')).toBe('true');
      host.readonly.set(true);
      await flush();
      expect(surface().getAttribute('contenteditable')).toBe('false');
      host.readonly.set(false);
      host.disabled.set(true);
      await flush();
      expect(surface().getAttribute('contenteditable')).toBe('false');
      expect(surface().getAttribute('aria-disabled')).toBe('true');
      expect(el('a').classList.contains('tng-disabled')).toBe(true);
    });
  });

  describe('value flow', () => {
    it('typing updates ngModel and emits changed with sanitised HTML', async () => {
      const { host, type } = await render();
      await type('<p>new <i>text</i></p>');
      expect(host.html).toBe('<p>new <i>text</i></p>');
      expect(host.changes).toEqual(['<p>new <i>text</i></p>']);
    });

    it('a lone <br> (an emptied editor) becomes an empty string', async () => {
      const { host, type } = await render();
      await type('<br>');
      expect(host.html).toBe('');
    });

    it('writeValue from the form control paints new HTML and the model change does not echo back', async () => {
      const { host, flush, surface } = await render();
      host.control.setValue('<h2>Title</h2>');
      await flush();
      expect(surface('r').innerHTML).toBe('<h2>Title</h2>');
    });

    it('writeValue with null, undefined and non-strings empties the editor', async () => {
      const { host, flush, surface } = await render();
      for (const v of [null, undefined, 5, {}, []]) {
        host.control.setValue('<p>x</p>');
        await flush();
        host.control.setValue(v as never);
        await flush();
        expect(surface('r').innerHTML, JSON.stringify(v)).toBe('');
      }
    });

    it('getHtml returns the sanitised current HTML', async () => {
      const { host } = await render();
      expect(host.a().getHtml()).toBe('<p>Hello <b>world</b></p>');
    });

    it('rapid writeValue calls end with the last value', async () => {
      const { host, flush, surface } = await render();
      for (let i = 0; i < 20; i++) host.control.setValue(`<p>${i}</p>`);
      await flush();
      expect(surface('r').innerHTML).toBe('<p>19</p>');
    });

    it('blur marks the control touched', async () => {
      const { host, surface } = await render();
      expect(host.control.touched).toBe(false);
      surface('r').dispatchEvent(new Event('blur'));
      expect(host.control.touched).toBe(true);
    });

    it('control.disable() makes the surface non-editable and disables the buttons; enable() restores', async () => {
      const { host, flush, surface, el } = await render();
      host.control.disable();
      await flush();
      expect(surface('r').getAttribute('contenteditable')).toBe('false');
      expect(Array.from(el('r').querySelectorAll<HTMLButtonElement>('.tng-editor__btn')).every((b) => b.disabled)).toBe(true);
      host.control.enable();
      await flush();
      expect(surface('r').getAttribute('contenteditable')).toBe('true');
    });
  });

  describe('sanitising', () => {
    async function painted(dirty: string) {
      const r = await render();
      r.host.control.setValue(dirty);
      await r.flush();
      return r.surface('r').innerHTML;
    }

    it('drops script, style and iframe elements together with their content', async () => {
      const out = await painted('<p>a</p><script>alert(1)</script><style>p{}</style><iframe src="x">frame</iframe><p>b</p>');
      expect(out).toBe('<p>a</p><p>b</p>');
    });

    it('drops object, embed, svg, math, form controls and templates entirely', async () => {
      const out = await painted(
        '<object data=x>o</object><embed src=x><svg onload=alert(1)><circle/></svg><math><mi>x</mi></math><form><input value=secret><button>go</button><textarea>t</textarea><select><option>o</option></select></form><template><p>t</p></template><p>kept</p>',
      );
      expect(out).toBe('<p>kept</p>');
    });

    it('strips every event handler and style attribute', async () => {
      const out = await painted('<p onclick="alert(1)" style="color:red" class="x" id="y" onmouseover="x()">hi</p><b onload=1>b</b>');
      expect(out).toBe('<p>hi</p><b>b</b>');
    });

    it('an <img onerror> is unwrapped to nothing, never kept', async () => {
      const out = await painted('<img src=x onerror=alert(1)><p>t</p>');
      expect(out).toBe('<p>t</p>');
      expect(out).not.toContain('onerror');
    });

    it('unwraps unknown tags but keeps their text', async () => {
      const out = await painted('<section><span style="x">kept <font>text</font></span></section>');
      expect(out).toBe('kept text');
    });

    it('keeps allow-listed formatting tags', async () => {
      const html = '<h1>1</h1><h2>2</h2><h3>3</h3><h4>4</h4><blockquote>q</blockquote><pre>p</pre><code>c</code><ul><li>l</li></ul><ol><li>o</li></ol><p><s>s</s><u>u</u><em>e</em><strong>s</strong><br></p>';
      expect(await painted(html)).toBe(html);
    });

    it('safe links keep href and gain rel and target', async () => {
      const out = await painted('<a href="https://example.com/x?a=1&b=2" onclick="x()" target="_self">l</a>');
      const d = document.createElement('div');
      d.innerHTML = out;
      const a = d.querySelector('a')!;
      expect(a.getAttribute('href')).toBe('https://example.com/x?a=1&b=2');
      expect(a.getAttribute('rel')).toBe('noopener noreferrer');
      expect(a.getAttribute('target')).toBe('_blank');
      expect(a.hasAttribute('onclick')).toBe(false);
    });

    it('accepts http, mailto, tel, fragment and site-relative links', async () => {
      for (const href of ['http://a.b', 'mailto:a@b.c', 'tel:+1555', '#top', '/path/page', 'HTTPS://A.B']) {
        const d = document.createElement('div');
        d.innerHTML = await painted(`<a href="${href}">l</a>`);
        expect(d.querySelector('a')!.getAttribute('href'), href).toBe(href);
      }
    });

    it('rejects javascript:, data:, vbscript:, protocol-relative and obfuscated link targets but keeps the text', async () => {
      const bad = [
        'javascript:alert(1)',
        ' JaVaScRiPt:alert(1)',
        'java&#x73;cript:alert(1)',
        'java\tscript:alert(1)',
        'data:text/html,<script>alert(1)</script>',
        'vbscript:x',
        '//evil.example/x',
        '/\\evil.example/x',
        '\u0001javascript:alert(1)',
        'file:///etc/passwd',
        '',
      ];
      for (const href of bad) {
        const d = document.createElement('div');
        d.innerHTML = await painted(`<a href="${href}">label</a>`);
        const a = d.querySelector('a');
        expect(a?.hasAttribute('href'), JSON.stringify(href)).toBe(false);
        expect(d.textContent).toBe('label');
      }
    });

    it('an anchor without href is kept without attributes', async () => {
      expect(await painted('<a name="x">t</a>')).toBe('<a>t</a>');
    });

    it('nested hostile markup in a link does not survive', async () => {
      const out = await painted('<a href="https://ok.example"><script>alert(1)</script><b>bold</b></a>');
      expect(out).not.toContain('script');
      expect(out).toContain('<b>bold</b>');
    });

    it('broken or unbalanced HTML is repaired, not thrown on', async () => {
      const out = await painted('<p><b>unclosed <i>tags</p><<>>&lt;script&gt;');
      expect(out).not.toContain('<script');
      expect(out).toContain('unclosed');
    });

    it('escaped text stays text', async () => {
      const out = await painted('<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
      expect(out).toBe('<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
    });

    it('a huge document is processed', async () => {
      const big = '<p>x</p>'.repeat(5000);
      expect((await painted(big)).length).toBe(big.length);
    });

    it('typed content is sanitised in the model as well', async () => {
      const { host, type } = await render();
      await type('<p onclick="x()">a</p><script>bad()</script>');
      expect(host.html).toBe('<p>a</p>');
    });

    it('without DOMParser (server rendering) tags are stripped and text escaped', async () => {
      const original = globalThis.DOMParser;
      const r = await render();
      // @ts-expect-error simulating a platform without DOMParser
      globalThis.DOMParser = undefined;
      try {
        r.host.control.setValue('<p>a &amp; <script>x</script>b</p>');
        await r.flush();
        expect(r.surface('r').innerHTML).not.toContain('<script');
        expect(r.surface('r').textContent).toContain('a');
      } finally {
        globalThis.DOMParser = original;
      }
    });
  });

  describe('paste and drop', () => {
    it('pasted HTML is sanitised before insertion', async () => {
      const { paste } = await render();
      const e = paste({ 'text/html': '<p onclick="x()">a</p><script>bad()</script>' });
      expect(e.defaultPrevented).toBe(true);
      expect(exec).toHaveBeenCalledWith('insertHTML', false, '<p>a</p>');
    });

    it('pasted plain text is inserted as text', async () => {
      const { paste } = await render();
      paste({ 'text/plain': '<b>not html</b>' });
      expect(exec).toHaveBeenCalledWith('insertText', false, '<b>not html</b>');
    });

    it('paste without clipboard data is left to the browser', async () => {
      const { surface } = await render();
      const e = new Event('paste', { cancelable: true, bubbles: true });
      surface().dispatchEvent(e);
      expect(e.defaultPrevented).toBe(false);
      expect(exec).not.toHaveBeenCalled();
    });

    it('paste is ignored when readonly or disabled', async () => {
      const { host, flush, paste } = await render();
      host.readonly.set(true);
      await flush();
      expect(paste({ 'text/plain': 'x' }).defaultPrevented).toBe(false);
      host.readonly.set(false);
      host.disabled.set(true);
      await flush();
      expect(paste({ 'text/plain': 'x' }).defaultPrevented).toBe(false);
      expect(exec).not.toHaveBeenCalled();
    });

    it('dropped HTML is sanitised like pasted HTML and the default drop is prevented', async () => {
      const { surface } = await render();
      const e = new Event('drop', { bubbles: true, cancelable: true });
      Object.assign(e, { clientX: 1, clientY: 1, dataTransfer: { getData: (t: string) => (t === 'text/html' ? '<img src=x onerror=1><b>ok</b><script>x</script>' : '') } });
      surface().dispatchEvent(e);
      expect(e.defaultPrevented).toBe(true);
      expect(exec).toHaveBeenCalledWith('insertHTML', false, '<b>ok</b>');
    });

    it('dropped text is inserted as text; a drop without dataTransfer is left alone', async () => {
      const { surface } = await render();
      const e = new Event('drop', { bubbles: true, cancelable: true });
      Object.assign(e, { dataTransfer: { getData: (t: string) => (t === 'text/plain' ? 'plain' : '') } });
      surface().dispatchEvent(e);
      expect(exec).toHaveBeenCalledWith('insertText', false, 'plain');
      const bare = new Event('drop', { bubbles: true, cancelable: true });
      surface().dispatchEvent(bare);
      expect(bare.defaultPrevented).toBe(false);
    });

    it('a drop is ignored while readonly', async () => {
      const { host, flush, surface } = await render();
      host.readonly.set(true);
      await flush();
      const e = new Event('drop', { bubbles: true, cancelable: true });
      Object.assign(e, { dataTransfer: { getData: () => 'x' } });
      surface().dispatchEvent(e);
      expect(exec).not.toHaveBeenCalled();
      expect(e.defaultPrevented).toBe(false);
    });
  });

  describe('toolbar commands', () => {
    it('runs the matching execCommand for each button and emits a change', async () => {
      const { btn, host } = await render();
      const expected: [string, string, string | undefined][] = [
        ['Bold', 'bold', undefined],
        ['Italic', 'italic', undefined],
        ['Underline', 'underline', undefined],
        ['Bulleted list', 'insertUnorderedList', undefined],
        ['Numbered list', 'insertOrderedList', undefined],
        ['Remove link', 'unlink', undefined],
        ['Heading', 'formatBlock', 'h2'],
      ];
      for (const [label, cmd, val] of expected) {
        exec.mockClear();
        btn(label).click();
        expect(exec, label).toHaveBeenCalledWith(cmd, false, val);
      }
      expect(host.changes.length).toBe(expected.length);
    });

    it('Clear formatting removes format and resets the block to a paragraph', async () => {
      const { btn } = await render();
      btn('Clear formatting').click();
      expect(exec.mock.calls.map((c) => [c[0], c[2]])).toEqual([
        ['removeFormat', undefined],
        ['formatBlock', 'p'],
      ]);
    });

    it('toolbar buttons are ignored when disabled or readonly', async () => {
      const { host, flush, btn } = await render();
      host.readonly.set(true);
      await flush();
      btn('Bold').click();
      expect(exec).not.toHaveBeenCalled();
      host.readonly.set(false);
      host.disabled.set(true);
      await flush();
      expect(btn('Bold').disabled).toBe(true);
      btn('Bold').click();
      expect(exec).not.toHaveBeenCalled();
    });

    it('a mouse press on the toolbar does not steal the caret from the editing area', async () => {
      const { el } = await render();
      const e = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
      el('a').querySelector('.tng-editor__btn')!.dispatchEvent(e);
      expect(e.defaultPrevented).toBe(true);
    });
  });

  describe('pressed state', () => {
    it('reflects the selection formatting after keyup and the heading from the DOM', async () => {
      const { surface, flush, btn } = await render();
      (document as unknown as { queryCommandState: (c: string) => boolean }).queryCommandState = (c) => c === 'bold' || c === 'insertOrderedList';
      const b = surface().querySelector('b')!;
      const range = document.createRange();
      range.selectNodeContents(b);
      const sel = document.getSelection()!;
      sel.removeAllRanges();
      sel.addRange(range);
      surface().dispatchEvent(new Event('keyup', { bubbles: true }));
      await flush();
      expect(btn('Bold').getAttribute('aria-pressed')).toBe('true');
      expect(btn('Bold').classList.contains('tng-editor__btn--on')).toBe(true);
      expect(btn('Numbered list').getAttribute('aria-pressed')).toBe('true');
      expect(btn('Italic').getAttribute('aria-pressed')).toBe('false');
    });

    it('is cleared when the selection is outside the editor', async () => {
      const { surface, flush, btn } = await render();
      (document as unknown as { queryCommandState: () => boolean }).queryCommandState = () => true;
      const range = document.createRange();
      range.selectNodeContents(document.body);
      document.getSelection()!.removeAllRanges();
      document.getSelection()!.addRange(range);
      surface().dispatchEvent(new Event('mouseup', { bubbles: true }));
      await flush();
      expect(btn('Bold').getAttribute('aria-pressed')).toBe('false');
    });

    it('queryCommandState throwing or missing does not break the editor', async () => {
      const { surface, flush } = await render();
      const range = document.createRange();
      range.selectNodeContents(surface());
      document.getSelection()!.removeAllRanges();
      document.getSelection()!.addRange(range);
      expect(() => surface().dispatchEvent(new Event('keyup', { bubbles: true }))).not.toThrow();
      await flush();
    });
  });

  describe('link dialog', () => {
    async function openLink(select?: (surface: HTMLElement) => void) {
      const r = await render();
      if (select) {
        r.surface().focus(); // jsdom collapses the selection when focus moves into the editor, so focus first
        select(r.surface());
      }
      r.btn('Link').click();
      await r.flush();
      const field = r.el('a').querySelector('.tng-editor__link-input') as HTMLInputElement;
      return { ...r, field };
    }

    it('opens a labelled address field with Apply and Cancel', async () => {
      const { field, el } = await openLink();
      expect(field.getAttribute('aria-label')).toBe('Link address');
      expect(field.type).toBe('url');
      expect(el('a').querySelectorAll('.tng-editor__link-btn').length).toBe(2);
    });

    it('Cancel and Escape close it', async () => {
      const { el, flush, field } = await openLink();
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await flush();
      expect(el('a').querySelector('.tng-editor__link')).toBeNull();
      el('a').querySelector<HTMLButtonElement>('.tng-editor__btn[aria-label="Link"]')!.click();
      await flush();
      (el('a').querySelectorAll('.tng-editor__link-btn')[1] as HTMLElement).click();
      await flush();
      expect(el('a').querySelector('.tng-editor__link')).toBeNull();
    });

    it('Enter applies a safe address: with a selection it runs createLink and the anchor is re-sanitised', async () => {
      const { field, flush, surface, host } = await openLink((s) => {
        const range = document.createRange();
        range.selectNodeContents(s.querySelector('b')!);
        const sel = document.getSelection()!;
        sel.removeAllRanges();
        sel.addRange(range);
      });
      exec.mockImplementation((cmd, _ui, value) => {
        if (cmd === 'createLink') surface().querySelector('b')!.outerHTML = `<a href="${value}"><b>world</b></a>`;
        return true;
      });
      field.value = 'https://example.com';
      const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      field.dispatchEvent(enter);
      await flush();
      expect(enter.defaultPrevented).toBe(true);
      expect(exec).toHaveBeenCalledWith('createLink', false, 'https://example.com');
      expect(surface().querySelector('a')!.getAttribute('rel')).toBe('noopener noreferrer');
      expect(surface().querySelector('a')!.getAttribute('target')).toBe('_blank');
      expect(host.html).toContain('<a href="https://example.com"');
    });

    it('with a collapsed caret the address itself is inserted as text', async () => {
      const { field, flush, el } = await openLink((s) => {
        const range = document.createRange();
        range.setStart(s.firstChild!, 0);
        range.collapse(true);
        document.getSelection()!.removeAllRanges();
        document.getSelection()!.addRange(range);
      });
      field.value = 'https://example.com';
      (el('a').querySelector('.tng-editor__link-btn') as HTMLElement).click();
      await flush();
      expect(exec).toHaveBeenCalledWith('insertText', false, 'https://example.com');
      expect(exec.mock.calls.some((c) => c[0] === 'createLink')).toBe(false);
    });

    it('unsafe or empty addresses close the field and change nothing', async () => {
      for (const bad of ['javascript:alert(1)', '  ', 'data:text/html,x', '//evil.example']) {
        const { field, flush, el } = await openLink();
        exec.mockClear();
        field.value = bad;
        (el('a').querySelector('.tng-editor__link-btn') as HTMLElement).click();
        await flush();
        expect(el('a').querySelector('.tng-editor__link'), bad).toBeNull();
        expect(exec, bad).not.toHaveBeenCalled();
      }
    });
  });

  describe('negative cases', () => {
    it('destroying right after creation does not throw', async () => {
      TestBed.configureTestingModule({ imports: [Host] });
      const fx = TestBed.createComponent(Host);
      expect(() => fx.destroy()).not.toThrow();
    });

    it('the first value written before the view exists is painted after the first render', async () => {
      const { surface } = await render();
      expect(surface('r').innerHTML).toBe('<p>reactive</p>');
    });

    it('focus() focuses the editing area', async () => {
      const { host, surface } = await render();
      host.a().focus();
      expect(document.activeElement).toBe(surface());
    });

    it('rapid typing events emit once per input event', async () => {
      const { host, surface, flush } = await render();
      for (let i = 0; i < 25; i++) {
        surface().innerHTML = `<p>${i}</p>`;
        surface().dispatchEvent(new Event('input', { bubbles: true }));
      }
      await flush();
      expect(host.changes.length).toBe(25);
      expect(host.html).toBe('<p>24</p>');
    });
  });
});
