import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  TngCommentEditor,
  TngCommentRejected,
  TngCommentSubmit,
  tngCommentAccepts,
  tngCommentCheckFiles,
  tngCommentDraftClear,
  tngCommentDraftRead,
  tngCommentDraftWrite,
  tngCommentFileSize,
} from './comment-editor';

const file = (name: string, size = 10, type = 'text/plain', modified = 1) => {
  const f = new File(['x'.repeat(Math.min(size, 50))], name, { type, lastModified: modified });
  Object.defineProperty(f, 'size', { value: size });
  return f;
};

describe('comment editor helpers', () => {
  it('matches accept lists by extension, exact type and wildcard', () => {
    expect(tngCommentAccepts({ name: 'a.PNG', type: 'image/png' }, 'image/*')).toBe(true);
    expect(tngCommentAccepts({ name: 'a.pdf', type: 'application/pdf' }, 'image/*,.pdf')).toBe(true);
    expect(tngCommentAccepts({ name: 'a.exe', type: 'application/x-msdownload' }, 'image/*,.pdf')).toBe(false);
    expect(tngCommentAccepts({ name: 'a.zip', type: 'application/zip' }, 'application/zip')).toBe(true);
    expect(tngCommentAccepts({ name: 'x', type: '' }, '')).toBe(true);
    expect(tngCommentAccepts({ name: 'x', type: '' }, ' , ')).toBe(true);
  });

  it('sorts files into accepted and rejected', () => {
    const existing = [file('a.txt', 10, 'text/plain', 1)];
    const r = tngCommentCheckFiles(
      [file('a.txt', 10, 'text/plain', 1), file('big.txt', 5000), file('b.exe', 1, 'application/x-msdownload'), file('c.txt'), file('d.txt', 10, 'text/plain', 2)],
      existing,
      { maxFiles: 2, maxSize: 1000, accept: '.txt' },
    );
    expect(r.accepted.map((f) => f.name)).toEqual(['c.txt']);
    expect(r.rejected.map((x) => x.reason)).toEqual(['duplicate', 'size', 'type', 'count']);
  });

  it('treats 0 as no limit and rejects a duplicate inside one drop', () => {
    const r = tngCommentCheckFiles([file('a'), file('a'), file('b', 1e9)], [], { maxFiles: 0, maxSize: 0, accept: '' });
    expect(r.accepted.length).toBe(2);
    expect(r.rejected[0].reason).toBe('duplicate');
  });

  it('formats sizes', () => {
    expect(tngCommentFileSize(0)).toBe('0 B');
    expect(tngCommentFileSize(1536)).toBe('1.5 KB');
    expect(tngCommentFileSize(5 * 1024 * 1024)).toBe('5 MB');
    expect(tngCommentFileSize(-1)).toBe('');
    expect(tngCommentFileSize(Number.NaN)).toBe('');
  });

  it('keeps drafts, and falls back to memory when storage throws', () => {
    tngCommentDraftWrite('k1', 'hello');
    expect(tngCommentDraftRead('k1')).toBe('hello');
    tngCommentDraftWrite('k1', '');
    expect(tngCommentDraftRead('k1')).toBe('');
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    tngCommentDraftWrite('k2', 'in memory');
    expect(tngCommentDraftRead('k2')).toBe('in memory');
    get.mockRestore();
    set.mockRestore();
    tngCommentDraftClear('k2');
    expect(tngCommentDraftRead('k2')).toBe('');
  });
});

const people = [{ name: 'Asha Rao' }, { name: 'Ben Ito' }];

@Component({
  imports: [TngCommentEditor],
  template: `<tng-comment-editor
    [(text)]="text"
    [suggestions]="people"
    field="name"
    [draftKey]="draft()"
    [editText]="edit()"
    [maxLength]="max()"
    [busy]="busy()"
    [submitHandler]="handler()"
    [maxFiles]="2"
    [maxFileSize]="1000"
    accept="image/*,.txt"
    (submit)="sent.push($event)"
    (cancel)="cancels = cancels + 1"
    (rejected)="refused.push($event)"
    (submitFailed)="failed = failed + 1"
  />`,
})
class Host {
  text = signal('');
  people = people;
  draft = signal<string | null>(null);
  edit = signal<string | null>(null);
  max = signal(0);
  busy = signal(false);
  handler = signal<((v: TngCommentSubmit) => unknown) | null>(null);
  sent: TngCommentSubmit[] = [];
  refused: TngCommentRejected[][] = [];
  cancels = 0;
  failed = 0;
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  const flush = async () => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  const ta = () => el.querySelector('textarea') as HTMLTextAreaElement;
  const type = async (v: string) => {
    await flush();
    ta().value = v;
    ta().setSelectionRange(v.length, v.length);
    ta().dispatchEvent(new Event('input', { bubbles: true }));
    await flush();
  };
  const key = async (k: string, init: KeyboardEventInit = {}) => {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
    ta().dispatchEvent(e);
    await flush();
    return e;
  };
  const send = () => el.querySelector<HTMLButtonElement>('.tng-ce__btn.is-primary')!;
  return { f, el, host: f.componentInstance, flush, ta, type, key, send };
}

describe('TngCommentEditor', () => {
  it('has a disabled send button until there is text', async () => {
    const { send, type } = setup();
    expect(send().disabled).toBe(true);
    await type('   ');
    expect(send().disabled).toBe(true);
    await type('Hello');
    expect(send().disabled).toBe(false);
  });

  it('submits on Ctrl+Enter and on the button, trimmed, then clears', async () => {
    const { host, type, key, send, ta, flush } = setup();
    await type('  Looks good  ');
    const e = await key('Enter', { ctrlKey: true });
    expect(e.defaultPrevented).toBe(true);
    expect(host.sent[0]).toEqual({ text: 'Looks good', mentions: [], files: [] });
    expect(ta().value).toBe('');
    expect(host.text()).toBe('');
    await type('Second');
    await key('Enter', { metaKey: true });
    expect(host.sent.length).toBe(2);
    await type('Third');
    send().click();
    await flush();
    expect(host.sent[2].text).toBe('Third');
  });

  it('does not submit empty text with Ctrl+Enter', async () => {
    const { host, key } = setup();
    await key('Enter', { ctrlKey: true });
    expect(host.sent).toEqual([]);
  });

  it('cancels on Escape and resets', async () => {
    const { host, key, type, ta } = setup();
    await type('draft text');
    await key('Escape');
    expect(host.cancels).toBe(1);
    expect(ta().value).toBe('');
  });

  it('wraps the selection with Markdown for Ctrl+B, Ctrl+I and Ctrl+E', async () => {
    const { host, ta, key, type } = setup();
    await type('make this bold');
    ta().setSelectionRange(5, 9);
    await key('b', { ctrlKey: true });
    expect(host.text()).toBe('make **this** bold');
    await type('italic');
    ta().setSelectionRange(0, 6);
    await key('i', { ctrlKey: true });
    expect(host.text()).toBe('_italic_');
    await type('code');
    ta().setSelectionRange(0, 4);
    await key('e', { ctrlKey: true });
    expect(host.text()).toBe('`code`');
  });

  it('formats from the toolbar buttons and unwraps a second time', async () => {
    const { el, host, ta, type, flush } = setup();
    await type('word');
    ta().setSelectionRange(0, 4);
    const bold = el.querySelector('.tng-ce__tool') as HTMLButtonElement;
    bold.click();
    await flush();
    expect(host.text()).toBe('**word**');
    bold.click();
    await flush();
    expect(host.text()).toBe('word');
  });

  it('previews safely and shows the empty preview text', async () => {
    const { el, type, flush } = setup();
    await type('**bold** <img src=x onerror=alert(1)> [x](javascript:alert(1))');
    (el.querySelector('.tng-ce__previewbtn') as HTMLButtonElement).click();
    await flush();
    const md = el.querySelector('.tng-ce__md')!;
    expect(md.querySelector('strong')!.textContent).toBe('bold');
    expect(md.querySelector('img')).toBeNull();
    expect(md.querySelector('a[href^="javascript"]')).toBeNull();
    expect(md.textContent).toContain('<img src=x onerror=alert(1)>');
    expect((el.querySelector('.tng-ce__previewbtn') as HTMLButtonElement).getAttribute('aria-pressed')).toBe('true');
    (el.querySelector('.tng-ce__previewbtn') as HTMLButtonElement).click();
    await flush();
    expect(el.querySelector('.tng-ce__md')).toBeNull();
    await type('');
    (el.querySelector('.tng-ce__previewbtn') as HTMLButtonElement).click();
    await flush();
    expect(el.querySelector('.tng-ce__nothing')).not.toBeNull();
  });

  it('blocks sending over the character limit and shows the counter', async () => {
    const { host, el, type, send, flush } = setup();
    host.max.set(10);
    await flush();
    await type('1234567890');
    expect(el.querySelector('.tng-ce__count')!.textContent!.trim()).toBe('10 / 10');
    expect(send().disabled).toBe(false);
    await type('12345678901');
    expect(send().disabled).toBe(true);
    expect(el.querySelector('.tng-ce__count')!.classList.contains('is-over')).toBe(true);
    expect(el.querySelector('.tng-ce__sr')!.textContent).toBe('1 characters over the limit');
  });

  it('keeps a draft per key and restores it', async () => {
    tngCommentDraftClear('t-1');
    const a = setup();
    a.host.draft.set('t-1');
    await a.flush();
    await a.type('half written');
    expect(tngCommentDraftRead('t-1')).toBe('half written');
    a.f.destroy();
    const b = setup();
    b.host.draft.set('t-1');
    await b.flush();
    expect(b.ta().value).toBe('half written');
    expect(b.el.querySelector('.tng-ce__sr')!.textContent).toBe('Draft restored');
    await b.key('Escape');
    expect(tngCommentDraftRead('t-1')).toBe('');
  });

  it('edit mode starts with the text, shows Save and Cancel, and needs a change', async () => {
    const { host, el, send, type, flush } = setup();
    host.edit.set('Original text');
    await flush();
    expect((el.querySelector('textarea') as HTMLTextAreaElement).value).toBe('Original text');
    expect(send().textContent!.trim()).toBe('Save');
    expect(send().disabled).toBe(true);
    expect(el.querySelectorAll('.tng-ce__btn').length).toBe(2);
    await type('Changed text');
    expect(send().disabled).toBe(false);
    send().click();
    await flush();
    expect(host.sent[0].text).toBe('Changed text');
  });

  it('keeps the text and shows an error when the handler rejects, clears when it resolves', async () => {
    const { host, el, type, key, ta, flush } = setup();
    host.handler.set(() => Promise.reject(new Error('500')));
    await flush();
    await type('Important');
    await key('Enter', { ctrlKey: true });
    expect(host.failed).toBe(1);
    expect(host.sent).toEqual([]);
    expect(ta().value).toBe('Important');
    expect(el.querySelector('.tng-ce__problem')!.textContent).toContain('Could not send');
    host.handler.set(() => Promise.resolve());
    await flush();
    await key('Enter', { ctrlKey: true });
    await flush();
    expect(host.sent.length).toBe(1);
    expect(ta().value).toBe('');
  });

  it('shows a busy state and blocks sending while busy', async () => {
    const { host, el, type, send, flush } = setup();
    await type('Hi');
    host.busy.set(true);
    await flush();
    expect(send().disabled).toBe(true);
    expect(send().textContent!.trim()).toBe('Sending...');
    expect(el.querySelector('textarea')!.disabled).toBe(true);
  });

  it('attaches files, rejects bad ones, removes one, and sends them', async () => {
    const { host, el, flush, type, send } = setup();
    const input = el.querySelector('input[type=file]') as HTMLInputElement;
    const pickFiles = async (files: File[]) => {
      Object.defineProperty(input, 'files', { value: files, configurable: true });
      input.dispatchEvent(new Event('change'));
      await flush();
    };
    await pickFiles([file('notes.txt'), file('virus.exe', 5, 'application/x-msdownload'), file('huge.txt', 5000)]);
    expect(el.querySelectorAll('.tng-ce__file').length).toBe(1);
    expect(host.refused[0].map((r) => r.reason)).toEqual(['type', 'size']);
    expect(el.querySelector('.tng-ce__problem')!.textContent).toContain('virus.exe');
    expect(send().disabled).toBe(false);
    await pickFiles([file('b.txt', 10, 'text/plain', 2), file('c.txt', 10, 'text/plain', 3)]);
    expect(el.querySelectorAll('.tng-ce__file').length).toBe(2);
    expect(el.querySelector('.tng-ce__problem')!.textContent).toContain('at most 2 files');
    (el.querySelector('.tng-ce__remove') as HTMLButtonElement).click();
    await flush();
    expect(el.querySelectorAll('.tng-ce__file').length).toBe(1);
    await type('with file');
    send().click();
    await flush();
    expect(host.sent[0].files.map((f) => f.name)).toEqual(['b.txt']);
    expect(el.querySelectorAll('.tng-ce__file').length).toBe(0);
  });

  it('sends a comment that only has files', async () => {
    const { host, el, flush, send } = setup();
    const input = el.querySelector('input[type=file]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [file('only.txt')], configurable: true });
    input.dispatchEvent(new Event('change'));
    await flush();
    expect(send().disabled).toBe(false);
    send().click();
    await flush();
    expect(host.sent[0]).toMatchObject({ text: '', files: [expect.objectContaining({ name: 'only.txt' })] });
  });

  it('takes pasted files and ignores a paste without files', async () => {
    const { host, ta, el, flush } = setup();
    const paste = (files: File[], text = '') => {
      const ev = new Event('paste', { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown };
      ev.clipboardData = { files, getData: () => text };
      ta().dispatchEvent(ev);
      return ev;
    };
    expect(paste([], 'just text').defaultPrevented).toBe(false);
    expect(paste([file('shot.txt')]).defaultPrevented).toBe(true);
    await flush();
    expect(el.querySelectorAll('.tng-ce__file').length).toBe(1);
    expect(host.sent).toEqual([]);
  });

  it('reports each mention once', async () => {
    const { host, type, key } = setup();
    await type('Hi @Asha Rao and again @Asha Rao, also @Ben Ito and @Nobody');
    await key('Enter', { ctrlKey: true });
    expect(host.sent[0].mentions.map((m) => m.label)).toEqual(['Asha Rao', 'Ben Ito']);
    expect(host.sent[0].mentions[0].item).toEqual({ name: 'Asha Rao' });
  });

  it('shows hostile text as typed', async () => {
    const { host, type, key } = setup();
    await type('<script>alert(1)</script> "><img src=x onerror=1>');
    await key('Enter', { ctrlKey: true });
    expect(host.sent[0].text).toBe('<script>alert(1)</script> "><img src=x onerror=1>');
    expect(document.querySelector('script[src], img[src=x]')).toBeNull();
  });
});

@Component({
  imports: [TngCommentEditor],
  template: `<tng-comment-editor><label tngCommentControls class="extra"><input type="checkbox" /> Internal</label></tng-comment-editor>`,
})
class SlotHost {}

describe('TngCommentEditor controls slot', () => {
  it('projects tngCommentControls into the footer, before the buttons', () => {
    TestBed.configureTestingModule({ imports: [SlotHost] });
    const f = TestBed.createComponent(SlotHost);
    f.detectChanges();
    const actions = f.nativeElement.querySelector('.tng-ce__foot .tng-ce__actions') as HTMLElement;
    expect(actions.firstElementChild?.classList.contains('extra')).toBe(true);
  });
});
