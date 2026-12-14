import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngAiMessage } from './ai-message';
import { TngChatComposer, TngChatSend } from './chat-composer';
import {
  TngChatMessage,
  tngChatAccepts,
  tngChatBuildRows,
  tngChatFileSize,
  tngChatFilterFiles,
  tngChatInitials,
  tngChatSafeLink,
  tngChatTruncate,
} from './chat-logic';
import { TngChatThread } from './chat-thread';
import { TngCitations } from './citations';
import { TngPromptSuggestions } from './prompt-suggestions';
import { TngTypingIndicator } from './typing-indicator';

const labels = { today: 'Today', yesterday: 'Yesterday', locale: 'en' };
const at = (h: number, m = 0, d = 10) => new Date(2026, 5, d, h, m).getTime();
const msg = (id: number, role: TngChatMessage['role'], time: number, extra: Partial<TngChatMessage> = {}): TngChatMessage => ({ id, role, content: `m${id}`, time, ...extra });
const flush = async () => {
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => requestAnimationFrame(() => r(null)));
};

describe('chat logic', () => {
  it('groups consecutive messages of the same author within the gap', () => {
    const rows = tngChatBuildRows([msg(1, 'user', at(9)), msg(2, 'user', at(9, 2)), msg(3, 'assistant', at(9, 3)), msg(4, 'user', at(9, 40))], 5, labels, new Date(2026, 5, 10, 12));
    const ms = rows.filter((r) => r.kind === 'message');
    expect(ms.map((r) => r.first)).toEqual([true, false, true, true]);
    expect(ms.map((r) => r.last)).toEqual([false, true, true, true]);
  });

  it('adds a day divider and breaks the group at midnight', () => {
    const rows = tngChatBuildRows([msg(1, 'user', at(23, 59, 9)), msg(2, 'user', at(0, 1, 10))], 120, labels, new Date(2026, 5, 10, 12));
    expect(rows.map((r) => r.kind)).toEqual(['day', 'message', 'day', 'message']);
    expect(rows[0].label).toBe('Yesterday');
    expect(rows[2].label).toBe('Today');
    expect(rows[3].first).toBe(true);
  });

  it('copes with missing or invalid times and system messages', () => {
    const rows = tngChatBuildRows([{ id: 1, role: 'user', content: 'a' }, { id: 2, role: 'user', content: 'b', time: 'nope' }, { id: 3, role: 'system', content: 'c' }, { id: 4, role: 'system', content: 'd' }], 5, labels);
    expect(rows.filter((r) => r.kind === 'day').length).toBe(0);
    expect(rows.map((r) => r.first)).toEqual([true, false, true, true]);
    expect(tngChatBuildRows([], 5, labels)).toEqual([]);
  });

  it('only allows http and https source links', () => {
    expect(tngChatSafeLink('https://example.com/a')).toBe('https://example.com/a');
    expect(tngChatSafeLink('http://example.com')).toBe('http://example.com');
    for (const bad of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,x', 'mailto:a@b.c', '//evil.com', '/relative', 'java\tscript:alert(1)', '', undefined]) {
      expect(tngChatSafeLink(bad)).toBeNull();
    }
  });

  it('checks accept lists, size and count', () => {
    const f = (name: string, type: string, size = 10) => ({ name, type, size }) as File;
    expect(tngChatAccepts(f('a.png', 'image/png'), 'image/*')).toBe(true);
    expect(tngChatAccepts(f('a.pdf', 'application/pdf'), 'image/*,.pdf')).toBe(true);
    expect(tngChatAccepts(f('a.exe', 'application/x-msdownload'), 'image/*,.pdf')).toBe(false);
    expect(tngChatAccepts(f('a.exe', ''), '')).toBe(true);
    const r = tngChatFilterFiles([f('a.png', 'image/png'), f('b.txt', 'text/plain'), f('c.png', 'image/png', 5000), f('d.png', 'image/png'), f('e.png', 'image/png')], 0, {
      accept: 'image/*',
      maxFileSize: 1000,
      maxFiles: 2,
    });
    expect(r.accepted.map((x) => x.name)).toEqual(['a.png', 'd.png']);
    expect(r.issues.map((i) => i.reason)).toEqual(['type', 'size', 'count']);
  });

  it('formats sizes, initials and truncation', () => {
    expect(tngChatFileSize(512)).toBe('512 B');
    expect(tngChatFileSize(1536)).toBe('1.5 KB');
    expect(tngChatFileSize(2 * 1024 * 1024)).toBe('2 MB');
    expect(tngChatInitials('Maya Rao', '?')).toBe('MR');
    expect(tngChatInitials('', '?')).toBe('?');
    expect(tngChatTruncate('alpha beta gamma delta', 14)).toBe('alpha beta…');
    expect(tngChatTruncate('short', 12)).toBe('short');
  });
});

@Component({
  imports: [TngChatComposer],
  template: `<tng-chat-composer [(value)]="text" [busy]="busy()" [maxLength]="max()" [sendOn]="mode()" [readonly]="ro()" [disabled]="off()" [accept]="accept" [maxFileSize]="100" [maxFiles]="2" (send)="sent.push($event)" (stop)="stops = stops + 1" />`,
})
class ComposerHost {
  text = signal('');
  busy = signal(false);
  max = signal(0);
  mode = signal<'enter' | 'mod-enter'>('enter');
  ro = signal(false);
  off = signal(false);
  accept = 'image/*';
  sent: TngChatSend[] = [];
  stops = 0;
}

describe('tng-chat-composer', () => {
  function setup() {
    const fixture = TestBed.createComponent(ComposerHost);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const ta = el.querySelector('textarea')!;
    const type = (v: string) => {
      ta.value = v;
      ta.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const key = (init: KeyboardEventInit) => {
      const e = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true, bubbles: true, ...init });
      ta.dispatchEvent(e);
      fixture.detectChanges();
      return e;
    };
    const send = () => el.querySelector<HTMLButtonElement>('.tng-composer__send')!;
    return { fixture, el, ta, type, key, send, host: fixture.componentInstance };
  }

  it('binds the value both ways and sends the trimmed text on Enter', () => {
    const { fixture, type, key, ta, host } = setup();
    type('  hello  ');
    expect(host.text()).toBe('  hello  ');
    const e = key({});
    expect(e.defaultPrevented).toBe(true);
    expect(host.sent).toEqual([{ text: 'hello', files: [] }]);
    expect(host.text()).toBe('');
    fixture.detectChanges();
    expect(ta.value).toBe('');
  });

  it('Shift+Enter does not send, an empty message is not sent', () => {
    const { type, key, send, host } = setup();
    expect(send().disabled).toBe(true);
    key({});
    expect(host.sent.length).toBe(0);
    type('line');
    const e = key({ shiftKey: true });
    expect(e.defaultPrevented).toBe(false);
    expect(host.sent.length).toBe(0);
    type('   ');
    expect(send().disabled).toBe(true);
  });

  it('never sends while an IME composition is running', () => {
    const { type, key, ta, host } = setup();
    type('かな');
    ta.dispatchEvent(new Event('compositionstart'));
    key({});
    key({ isComposing: true });
    expect(host.sent.length).toBe(0);
    ta.dispatchEvent(new Event('compositionend'));
    key({ keyCode: 229 });
    expect(host.sent.length).toBe(0);
    key({});
    expect(host.sent.length).toBe(1);
  });

  it('mod-enter mode sends on Ctrl+Enter only', () => {
    const { fixture, type, key, host } = setup();
    host.mode.set('mod-enter');
    fixture.detectChanges();
    type('x');
    key({});
    expect(host.sent.length).toBe(0);
    key({ ctrlKey: true });
    expect(host.sent.length).toBe(1);
  });

  it('turns the send button into a stop button while busy', () => {
    const { fixture, el, key, type, host, send } = setup();
    type('x');
    host.busy.set(true);
    fixture.detectChanges();
    expect(send().classList.contains('tng-composer__send--stop')).toBe(true);
    expect(send().getAttribute('aria-label')).toBe('Stop generating');
    key({});
    expect(host.sent.length).toBe(0);
    send().click();
    expect(host.stops).toBe(1);
    host.busy.set(false);
    fixture.detectChanges();
    expect(el.querySelector('.tng-composer__send--stop')).toBeNull();
  });

  it('enforces the character limit', () => {
    const { fixture, type, send, host, el, key } = setup();
    host.max.set(5);
    fixture.detectChanges();
    type('12345');
    expect(send().disabled).toBe(false);
    type('123456');
    expect(send().disabled).toBe(true);
    expect(el.querySelector('.tng-composer__count--over')).not.toBeNull();
    key({});
    expect(host.sent.length).toBe(0);
  });

  it('does not send when disabled or read-only', () => {
    const { fixture, type, key, host, ta } = setup();
    type('x');
    host.ro.set(true);
    fixture.detectChanges();
    key({});
    expect(host.sent.length).toBe(0);
    expect(ta.readOnly).toBe(true);
    host.ro.set(false);
    host.off.set(true);
    fixture.detectChanges();
    expect(ta.disabled).toBe(true);
    key({});
    expect(host.sent.length).toBe(0);
  });

  it('attaches, validates and removes files', () => {
    const { fixture, el, host, key } = setup();
    const comp = fixture.debugElement.children[0].componentInstance as TngChatComposer;
    const img = new File(['x'], 'photo.png', { type: 'image/png' });
    const doc = new File(['x'], 'notes.txt', { type: 'text/plain' });
    const big = new File([new Uint8Array(500)], 'big.png', { type: 'image/png' });
    const rejected: string[] = [];
    comp.attachmentRejected.subscribe((i) => rejected.push(i.reason));
    comp.addFiles([img, doc, big]);
    fixture.detectChanges();
    expect(comp.files().length).toBe(1);
    expect(rejected).toEqual(['type', 'size']);
    expect(el.querySelector('.tng-composer__issue')?.textContent).toContain('notes.txt');
    expect(el.querySelectorAll('.tng-composer__file').length).toBe(1);
    key({});
    expect(host.sent).toEqual([{ text: '', files: [img] }]);
    expect(comp.files().length).toBe(0);
    comp.addFiles([img]);
    fixture.detectChanges();
    el.querySelector<HTMLButtonElement>('.tng-composer__remove')!.click();
    fixture.detectChanges();
    expect(comp.files().length).toBe(0);
    comp.addFiles([img, img, img]);
    expect(comp.files().length).toBe(2);
  });

  it('adds a pasted image and keeps pasted text', () => {
    const { fixture, ta } = setup();
    const comp = fixture.debugElement.children[0].componentInstance as TngChatComposer;
    const img = new File(['x'], 'shot.png', { type: 'image/png' });
    const dt = { files: [img], getData: () => '' };
    const ev = new Event('paste', { cancelable: true }) as any;
    ev.clipboardData = dt;
    ta.dispatchEvent(ev);
    expect(comp.files()).toEqual([img]);
    expect(ev.defaultPrevented).toBe(true);
    const ev2 = new Event('paste', { cancelable: true }) as any;
    ev2.clipboardData = { files: [], getData: () => 'text' };
    ta.dispatchEvent(ev2);
    expect(ev2.defaultPrevented).toBe(false);
  });

  it('shows the drop overlay while files are dragged over', () => {
    const { fixture, el } = setup();
    const host = el.querySelector('tng-chat-composer')!;
    const ev = (t: string) => {
      const e = new Event(t, { cancelable: true, bubbles: true }) as any;
      e.dataTransfer = { types: ['Files'], files: [] };
      host.dispatchEvent(e);
      fixture.detectChanges();
    };
    ev('dragenter');
    expect(el.querySelector('.tng-composer__drop')).not.toBeNull();
    ev('dragleave');
    expect(el.querySelector('.tng-composer__drop')).toBeNull();
  });
});

describe('tng-ai-message', () => {
  @Component({ imports: [TngAiMessage], template: `<tng-ai-message [content]="content()" [streaming]="streaming()" [citations]="cites" [thinking]="think" (regenerate)="again = again + 1" (copied)="copied = $event" />` })
  class AiHost {
    content = signal<any>('');
    streaming = signal(false);
    cites = [
      { title: 'Spec', url: 'https://example.com/spec', snippet: 'Snippet' },
      { title: 'Bad', url: 'javascript:alert(1)' },
    ];
    think = '';
    again = 0;
    copied = '';
  }

  it('renders Markdown as DOM and never as HTML', async () => {
    const f = TestBed.createComponent(AiHost);
    f.componentInstance.content.set('# Title\n\nSome **bold** text <img src=x onerror=alert(1)> and [bad](javascript:alert(1)).\n\n```ts\nconst a = 1;\n```');
    f.detectChanges();
    await flush();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('h1')?.textContent).toBe('Title');
    expect(el.querySelector('strong')?.textContent).toBe('bold');
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('a[href^="javascript"]')).toBeNull();
    expect(el.querySelector('.tng-ai__body')?.textContent).toContain('<img src=x onerror=alert(1)>');
    expect(el.querySelector('.tng-ai__code pre code')?.textContent).toContain('const a = 1;');
    expect(el.querySelector('.tng-ai__code-lang')?.textContent).toBe('ts');
  });

  it('copies a code block', async () => {
    const written: string[] = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t: string) => void written.push(t) } });
    const f = TestBed.createComponent(AiHost);
    f.componentInstance.content.set('```\nnpm i x\n```');
    f.detectChanges();
    await flush();
    const el: HTMLElement = f.nativeElement;
    el.querySelector<HTMLButtonElement>('.tng-ai__code-copy')!.click();
    await flush();
    expect(written).toEqual(['npm i x']);
    expect(el.querySelector('.tng-ai__code-copy')?.textContent).toBe('Copied');
  });

  it('does not report Copied when the clipboard refuses and the fallback fails', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new DOMException('denied', 'NotAllowedError')) } });
    const prevExec = (document as any).execCommand;
    (document as any).execCommand = () => false;
    const f = TestBed.createComponent(AiHost);
    f.componentInstance.content.set('```\nnpm i x\n```');
    f.detectChanges();
    await flush();
    const el: HTMLElement = f.nativeElement;
    el.querySelector<HTMLButtonElement>('.tng-ai__code-copy')!.click();
    await flush();
    expect(el.querySelector('.tng-ai__code-copy')?.textContent).toBe('Copy code');
    (document as any).execCommand = prevExec;
  });

  it('shows a cursor and hides the actions while streaming, then shows actions', async () => {
    const f = TestBed.createComponent(AiHost);
    const c = f.componentInstance;
    c.content.set('Hello');
    c.streaming.set(true);
    f.detectChanges();
    await flush();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('.tng-ai__cursor')).not.toBeNull();
    expect(el.querySelector('.tng-ai__actions')).toBeNull();
    expect(el.querySelector('.tng-ai__body')?.getAttribute('aria-busy')).toBe('true');
    c.content.set('Hello world');
    f.detectChanges();
    await flush();
    expect(el.querySelector('.tng-ai__body')?.textContent).toContain('Hello world');
    c.streaming.set(false);
    f.detectChanges();
    await flush();
    expect(el.querySelector('.tng-ai__cursor')).toBeNull();
    expect(el.querySelectorAll('.tng-ai__act').length).toBe(4);
    el.querySelectorAll<HTMLButtonElement>('.tng-ai__act')[1].click();
    expect(c.again).toBe(1);
  });

  it('reads an AsyncIterable chunk by chunk and finishes', async () => {
    async function* gen() {
      yield 'One ';
      yield 'two ';
      yield 'three';
    }
    const f = TestBed.createComponent(AiHost);
    f.componentInstance.content.set(gen());
    f.detectChanges();
    await flush();
    await flush();
    f.detectChanges();
    await flush();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('.tng-ai__body')?.textContent).toBe('One two three');
    expect(el.querySelector('.tng-ai__cursor')).toBeNull();
    expect(el.querySelector('.tng-ai__actions')).not.toBeNull();
  });

  it('turns [n] markers into buttons that match a source and leaves unknown ones', async () => {
    const f = TestBed.createComponent(AiHost);
    f.componentInstance.content.set('Fact [1]. Other [2]. Missing [7]. `code [1]`');
    f.detectChanges();
    await flush();
    const el: HTMLElement = f.nativeElement;
    const marks = el.querySelectorAll('.tng-ai__cite');
    expect(marks.length).toBe(2);
    expect(marks[0].getAttribute('aria-label')).toBe('Source 1: Spec');
    expect(el.querySelector('.tng-ai__body')?.textContent).toContain('[7]');
    expect(el.querySelector('code')?.textContent).toBe('code [1]');
    (marks[0] as HTMLButtonElement).click();
    f.detectChanges();
    expect(el.ownerDocument.activeElement?.classList.contains('tng-citations__chip')).toBe(true);
  });

  it('has a collapsible thinking section', () => {
    const f = TestBed.createComponent(AiHost);
    f.componentInstance.think = 'Step one';
    f.componentInstance.content.set('Answer');
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    const btn = el.querySelector<HTMLButtonElement>('.tng-ai__think-btn')!;
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    expect(el.querySelector('.tng-ai__think-body')).toBeNull();
    btn.click();
    f.detectChanges();
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    expect(el.querySelector('.tng-ai__think-body')?.textContent).toBe('Step one');
  });

  it('toggles thumbs feedback', () => {
    const f = TestBed.createComponent(AiHost);
    f.componentInstance.content.set('Done');
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    const [, , up, down] = Array.from(el.querySelectorAll<HTMLButtonElement>('.tng-ai__act'));
    up.click();
    f.detectChanges();
    expect(up.getAttribute('aria-pressed')).toBe('true');
    down.click();
    f.detectChanges();
    expect(up.getAttribute('aria-pressed')).toBe('false');
    expect(down.getAttribute('aria-pressed')).toBe('true');
    down.click();
    f.detectChanges();
    expect(down.getAttribute('aria-pressed')).toBe('false');
  });

  it('handles empty content', async () => {
    const f = TestBed.createComponent(AiHost);
    f.detectChanges();
    await flush();
    expect((f.nativeElement as HTMLElement).querySelector('.tng-ai__actions')).toBeNull();
  });
});

describe('tng-citations', () => {
  @Component({ imports: [TngCitations], template: `<tng-citations [items]="items" [variant]="variant" (pick)="picked = $event.number" />` })
  class CiteHost {
    variant: 'chips' | 'list' = 'chips';
    picked = 0;
    items = [
      { title: 'Docs', url: 'https://www.example.com/docs', snippet: 'The docs say so.' },
      { title: 'Evil', url: 'javascript:alert(1)', snippet: 'x', source: 'Unknown' },
      { index: 7, title: 'Seven', url: 'https://example.org' },
    ];
  }

  it('links only safe addresses and numbers the chips', () => {
    const f = TestBed.createComponent(CiteHost);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    const chips = el.querySelectorAll('.tng-citations__chip');
    expect(chips[0].tagName).toBe('A');
    expect(chips[0].getAttribute('rel')).toContain('noopener');
    expect(chips[0].textContent).toContain('example.com');
    expect(chips[1].tagName).toBe('BUTTON');
    expect(chips[1].getAttribute('href')).toBeNull();
    expect(Array.from(el.querySelectorAll('.tng-citations__num')).map((n) => n.textContent)).toEqual(['1', '2', '7']);
  });

  it('opens the snippet popover on focus and closes it on Escape', () => {
    const f = TestBed.createComponent(CiteHost);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    const first = el.querySelector<HTMLElement>('.tng-citations__chip')!;
    first.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    f.detectChanges();
    expect(el.querySelector('[role="tooltip"]')?.textContent).toContain('The docs say so.');
    expect(first.getAttribute('aria-describedby')).toBeTruthy();
    el.querySelector('tng-citations')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    f.detectChanges();
    expect(el.querySelector('[role="tooltip"]')).toBeNull();
  });

  it('shows snippets inline in the list variant and emits pick', () => {
    const f = TestBed.createComponent(CiteHost);
    f.componentInstance.variant = 'list';
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelectorAll('.tng-citations__snippet').length).toBe(2);
    el.querySelectorAll<HTMLElement>('.tng-citations__chip')[2].addEventListener('click', (e) => e.preventDefault());
    el.querySelectorAll<HTMLElement>('.tng-citations__chip')[2].click();
    expect(f.componentInstance.picked).toBe(7);
  });

  it('renders nothing for an empty list', () => {
    const f = TestBed.createComponent(CiteHost);
    f.componentInstance.items = [];
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('.tng-citations__list')).toBeNull();
  });
});

describe('tng-prompt-suggestions', () => {
  @Component({ imports: [TngPromptSuggestions], template: `<tng-prompt-suggestions [items]="items()" [layout]="layout()" (pick)="picked.push($event.prompt)" />` })
  class SuggestHost {
    layout = signal<'chips' | 'cards'>('chips');
    picked: string[] = [];
    items = signal<any[]>(['Summarise', { label: 'Translate', prompt: 'Translate this to French', description: 'Any language' }, 'Explain']);
  }

  it('is one tab stop, moves with arrows, Home and End, and picks', () => {
    const f = TestBed.createComponent(SuggestHost);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    const btns = Array.from(el.querySelectorAll<HTMLButtonElement>('button'));
    expect(btns.map((b) => b.tabIndex)).toEqual([0, -1, -1]);
    btns[0].focus();
    const press = (key: string) => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      f.detectChanges();
    };
    press('ArrowRight');
    expect(document.activeElement).toBe(btns[1]);
    expect(btns.map((b) => b.tabIndex)).toEqual([-1, 0, -1]);
    press('End');
    expect(document.activeElement).toBe(btns[2]);
    press('ArrowRight');
    expect(document.activeElement).toBe(btns[0]);
    press('ArrowLeft');
    expect(document.activeElement).toBe(btns[2]);
    press('Home');
    expect(document.activeElement).toBe(btns[0]);
    btns[1].click();
    expect(f.componentInstance.picked).toEqual(['Translate this to French']);
    btns[0].click();
    expect(f.componentInstance.picked[1]).toBe('Summarise');
    f.nativeElement.remove();
  });

  it('shows descriptions only in the card layout and handles an empty list', () => {
    const f = TestBed.createComponent(SuggestHost);
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('.tng-suggest__desc')).toBeNull();
    f.componentInstance.layout.set('cards');
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelectorAll('.tng-suggest__desc').length).toBe(1);
    f.componentInstance.items.set([]);
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelectorAll('button').length).toBe(0);
  });
});

describe('tng-typing-indicator', () => {
  it('hides the dots from assistive technology and exposes the label', () => {
    const f = TestBed.createComponent(TngTypingIndicator);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.getAttribute('role')).toBe('status');
    expect(el.querySelector('.tng-typing__dots')?.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('.tng-typing__label')?.textContent).toBe('Assistant is typing');
  });
});

describe('tng-chat-thread', () => {
  @Component({
    imports: [TngChatThread],
    template: `<tng-chat-thread style="display:block;height:300px" [messages]="messages()" [busy]="busy()" [initialCount]="initial" [loadStep]="20" [announceDelay]="0" (retry)="retried.push($event.id)" />`,
  })
  class ThreadHost {
    messages = signal<TngChatMessage[]>([]);
    busy = signal(false);
    initial = 100;
    retried: (string | number)[] = [];
  }
  const many = (n: number): TngChatMessage[] => Array.from({ length: n }, (_, i) => msg(i + 1, i % 2 ? 'assistant' : 'user', at(9, i % 50)));

  it('shows the empty text, then messages with roles and names', () => {
    const f = TestBed.createComponent(ThreadHost);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('.tng-thread__empty')?.textContent).toContain('No messages yet.');
    f.componentInstance.messages.set([
      { id: 1, role: 'system', content: 'Chat started' },
      { id: 2, role: 'user', content: 'Hi', name: 'Maya Rao', time: at(9) },
      { id: 3, role: 'assistant', content: 'Hello **there**', time: at(9, 1) },
    ]);
    f.detectChanges();
    expect(el.querySelector('.tng-thread__empty')).toBeNull();
    expect(el.querySelector('.tng-thread__msg--system')?.textContent).toContain('Chat started');
    expect(el.querySelector('.tng-thread__msg--user .tng-thread__name')?.textContent).toBe('Maya Rao');
    expect(el.querySelector('.tng-thread__msg--user .tng-thread__avatar')?.textContent?.trim()).toBe('MR');
    expect(el.querySelector('.tng-thread__msg--assistant .tng-thread__name')?.textContent).toBe('Assistant');
    expect(el.querySelector('[role="log"]')?.getAttribute('aria-live')).toBe('off');
  });

  it('groups messages and shows a day divider', () => {
    const f = TestBed.createComponent(ThreadHost);
    f.componentInstance.messages.set([msg(1, 'user', at(9, 0, 8)), msg(2, 'user', at(9, 1, 8)), msg(3, 'user', at(9, 2, 9))]);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelectorAll('.tng-thread__day').length).toBe(2);
    expect(el.querySelectorAll('.tng-thread__meta').length).toBe(2);
  });

  it('shows the error state with a retry button', () => {
    const f = TestBed.createComponent(ThreadHost);
    f.componentInstance.messages.set([{ id: 5, role: 'user', content: 'Hi', status: 'error' }]);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('.tng-thread__error')?.textContent).toContain('could not be sent');
    el.querySelector<HTMLButtonElement>('.tng-thread__retry')!.click();
    expect(f.componentInstance.retried).toEqual([5]);
  });

  it('renders only the newest messages and loads older ones on demand', () => {
    const f = TestBed.createComponent(ThreadHost);
    f.componentInstance.initial = 30;
    f.componentInstance.messages.set(many(5000));
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelectorAll('article.tng-thread__msg').length).toBe(30);
    const earlier = el.querySelector<HTMLButtonElement>('.tng-thread__earlier')!;
    expect(earlier.textContent).toContain('4970');
    earlier.click();
    f.detectChanges();
    expect(el.querySelectorAll('article.tng-thread__msg').length).toBe(50);
  });

  it('shows the typing indicator while busy and hides it once text streams in', () => {
    const f = TestBed.createComponent(ThreadHost);
    f.componentInstance.messages.set([msg(1, 'user', at(9))]);
    f.componentInstance.busy.set(true);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('tng-typing-indicator')).not.toBeNull();
    f.componentInstance.messages.set([msg(1, 'user', at(9)), msg(2, 'assistant', at(9, 1), { status: 'streaming', content: 'Hel' })]);
    f.detectChanges();
    expect(el.querySelector('tng-typing-indicator')).toBeNull();
  });

  it('announces a finished reply once and stays silent while it streams', async () => {
    const f = TestBed.createComponent(ThreadHost);
    f.componentInstance.messages.set([msg(1, 'user', at(9))]);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    const live = () => el.querySelector('.tng-thread__sr')?.textContent ?? '';
    const wait = () => new Promise((r) => setTimeout(r, 60));
    for (const text of ['Hel', 'Hello', 'Hello wor']) {
      f.componentInstance.messages.set([msg(1, 'user', at(9)), msg(2, 'assistant', at(9, 1), { status: 'streaming', content: text })]);
      f.detectChanges();
      await wait();
      f.detectChanges();
      expect(live()).toBe('');
    }
    f.componentInstance.messages.set([msg(1, 'user', at(9)), msg(2, 'assistant', at(9, 1), { status: 'done', content: 'Hello world' })]);
    f.detectChanges();
    await wait();
    f.detectChanges();
    expect(live()).toBe('Assistant: Hello world');
  });
});

describe('chat round two: slots, index, icon avatar and composer uploads', () => {
  @Component({
    imports: [TngChatThread],
    template: `
      <tng-chat-thread [messages]="list" [stickThreshold]="10">
        <ng-template #header><div id="hdr">intake</div></ng-template>
        <ng-template #footer><div id="ftr">processing</div></ng-template>
        <ng-template #message let-m let-i="index"><span class="mx" [attr.data-i]="i" [attr.data-d]="m.data?.k">{{ m.content }}</span></ng-template>
      </tng-chat-thread>
    `,
  })
  class ThreadHost {
    list: TngChatMessage[] = [
      { id: 1, role: 'user', content: 'a', data: { k: 'x' } },
      { id: 2, role: 'assistant', content: 'b', avatarText: 'AI' },
    ];
  }

  it('renders header and footer slots in the scroller, the message index and data', async () => {
    TestBed.configureTestingModule({ imports: [ThreadHost] });
    const f = TestBed.createComponent(ThreadHost);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.tng-thread__scroller #hdr')).not.toBeNull();
    expect(el.querySelector('.tng-thread__scroller #ftr')).not.toBeNull();
    const mx = Array.from(el.querySelectorAll<HTMLElement>('.mx'));
    expect(mx.map((e) => e.dataset['i'])).toEqual(['0', '1']);
    expect(mx[0].dataset['d']).toBe('x');
    expect(el.querySelector('.tng-thread__avatar--ai')?.textContent).toContain('AI');
  });

  it('composer: upload chips pause sending, hides stop, emits filesAdded and fileRemoved', async () => {
    @Component({
      imports: [TngChatComposer],
      template: `<tng-chat-composer [(value)]="v" [(files)]="files" [fileStatus]="st()" [busy]="busy()" [showStop]="false" (filesAdded)="added.push($event)" (fileRemoved)="removed.push($event)" />`,
    })
    class H {
      v = 'hi';
      busy = signal(false);
      files: File[] = [];
      added: File[][] = [];
      removed: File[] = [];
      st = signal(new Map<File, { status: 'uploading' | 'ready' | 'error'; progress?: number; message?: string }>());
    }
    TestBed.configureTestingModule({ imports: [H] });
    const f = TestBed.createComponent(H);
    f.detectChanges();
    const comp = f.debugElement.children[0].componentInstance as TngChatComposer;
    const file = new File(['x'], 'a.txt', { type: 'text/plain' });
    comp.addFiles([file]);
    f.componentInstance.st.set(new Map([[file, { status: 'uploading' as const, progress: 0.5 }]]));
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(f.componentInstance.added.length).toBe(1);
    expect(el.querySelector('.tng-composer__file-size')?.textContent).toContain('50%');
    expect((el.querySelector('.tng-composer__send') as HTMLButtonElement).disabled).toBe(true);
    f.componentInstance.st.set(new Map([[file, { status: 'error' as const, message: 'Too big' }]]));
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(el.querySelector('.tng-composer__file--error')?.textContent).toContain('Too big');
    f.componentInstance.busy.set(true);
    f.detectChanges();
    expect(el.querySelector('.tng-composer__send--stop')).toBeNull();
    comp.remove(file);
    expect(f.componentInstance.removed).toEqual([file]);
  });
});

describe('chat round three: render hooks, after, busy and leading slots', () => {
  @Component({
    imports: [TngChatThread, TngChatComposer],
    template: `
      <tng-chat-thread [messages]="list" [busy]="busy()" [busyText]="status()" [transform]="tf()" [htmlRenderer]="hr()">
        <ng-template #after let-m><span class="aft">{{ m.id }}</span></ng-template>
      </tng-chat-thread>
      <tng-chat-composer>
        <ng-template #leading><button type="button" id="packet">Packet</button></ng-template>
      </tng-chat-composer>
    `,
  })
  class H {
    list: TngChatMessage[] = [
      { id: 1, role: 'user', content: 'hello' },
      { id: 2, role: 'assistant', content: 'hello **ask-block** world' },
    ];
    busy = signal(false);
    status = signal('');
    tf = signal<((t: string) => string) | null>(null);
    hr = signal<((t: string) => string) | null>(null);
  }

  async function make() {
    TestBed.configureTestingModule({ imports: [H] });
    const f = TestBed.createComponent(H);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }

  it('renders the after slot under every message and the leading slot in the composer', async () => {
    const f = await make();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.tng-thread__after .aft').length).toBe(2);
    expect(el.querySelector('.tng-composer__leading #packet')).not.toBeNull();
  });

  it('shows busyText beside the dots', async () => {
    const f = await make();
    f.componentInstance.busy.set(true);
    f.componentInstance.status.set('Searching sources');
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.tng-typing--label')?.textContent).toContain('Searching sources');
  });

  it('transform pre-processes the text before Markdown', async () => {
    const f = await make();
    f.componentInstance.tf.set((t) => t.replace('**ask-block** ', ''));
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const body = (f.nativeElement as HTMLElement).querySelector('.tng-ai__body') as HTMLElement;
    expect(body.textContent).toBe('hello world');
    expect(body.querySelector('strong')).toBeNull();
  });

  it('htmlRenderer output is sanitised: scripts and handlers never reach the DOM', async () => {
    const f = await make();
    f.componentInstance.hr.set(() => '<p>ok <b>bold</b><img src="x" onerror="alert(1)"><script>alert(1)</script><a href="javascript:alert(1)">bad</a></p>');
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const body = (f.nativeElement as HTMLElement).querySelector('.tng-ai__body') as HTMLElement;
    expect(body.querySelector('strong')?.textContent).toBe('bold');
    expect(body.querySelector('script')).toBeNull();
    expect(body.innerHTML).not.toContain('onerror');
    expect(body.innerHTML).not.toContain('javascript:');
  });

  it('a throwing htmlRenderer falls back to the built-in renderer', async () => {
    const f = await make();
    f.componentInstance.hr.set(() => {
      throw new Error('boom');
    });
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(((f.nativeElement as HTMLElement).querySelector('.tng-ai__body strong') as HTMLElement).textContent).toBe('ask-block');
  });
});
