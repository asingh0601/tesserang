import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  isSignal,
  model,
  output,
  PLATFORM_ID,
  Signal,
  signal,
  TemplateRef,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { TngI18n, tngText } from 'tesserang';
import { tngParseMarkdown, tngRenderMarkdown, tngSanitizeHtml } from 'tesserang/editors';
import { TngCitation, tngChatCitationNumber, tngChatIsAsyncIterable, TNG_CHAT_MARKER } from './chat-logic';
import { TngCitations } from './citations';

let nextId = 0;

/** Thumbs state of an assistant message. */
export type TngAiFeedback = 'up' | 'down' | null;

/** Context of the `#extraActions` template. */
export interface TngAiMessageActionsContext {
  /** The full text of the message so far. */
  $implicit: string;
}

/**
 * An assistant answer. The text is Markdown, built into DOM nodes from a parsed tree (never `innerHTML`; raw HTML stays
 * visible as text and links pass a protocol allowlist). `content` can be a string, a `Signal<string>` or an
 * `AsyncIterable<string>` of chunks; while it streams a blinking cursor trails the text and the actions are hidden.
 * Code blocks get a copy button, `[1]` markers become links to the `citations`, and `thinking` adds a collapsible section.
 *
 * @example
 * ```html
 * <tng-ai-message [content]="answer" [streaming]="busy()" [citations]="sources" (regenerate)="again()" />
 * ```
 */
@Component({
  selector: 'tng-ai-message',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, TngCitations],
  styleUrl: './ai-message.scss',
  host: {
    class: 'tng-ai',
    '[class.tng-ai--streaming]': 'streamingNow()',
    '(click)': 'onClick($event)',
  },
  template: `
    @if (thinking()) {
      <div class="tng-ai__think">
        <button
          type="button"
          class="tng-ai__think-btn"
          [attr.aria-expanded]="thinkingOpen()"
          [attr.aria-controls]="id + '-think'"
          (click)="thinkingOpen.set(!thinkingOpen())"
        >
          <svg class="tng-ai__chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          {{ streamingNow() && !text() ? thinkingActiveText() : thinkingText() }}
        </button>
        @if (thinkingOpen()) {
          <div class="tng-ai__think-body" [id]="id + '-think'">{{ thinking() }}</div>
        }
      </div>
    }
    <div #body class="tng-ai__body" [attr.aria-busy]="streamingNow() ? 'true' : null"></div>
    @if (citations().length) {
      <tng-citations class="tng-ai__sources" [items]="citations()" [label]="sourcesText()" (pick)="citationClick.emit($event)" />
    }
    @if (hasActions()) {
      <div class="tng-ai__actions" role="toolbar" [attr.aria-label]="actionsText()">
        @if (showCopy()) {
          <button type="button" class="tng-ai__act" [attr.aria-label]="copyText()" [title]="copyText()" (click)="copyAll()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></svg>
          </button>
        }
        @if (showRegenerate()) {
          <button type="button" class="tng-ai__act" [attr.aria-label]="regenerateText()" [title]="regenerateText()" (click)="regenerate.emit()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></svg>
          </button>
        }
        @if (showFeedback()) {
          <button
            type="button"
            class="tng-ai__act"
            [class.tng-ai__act--on]="feedback() === 'up'"
            [attr.aria-pressed]="feedback() === 'up'"
            [attr.aria-label]="goodText()"
            [title]="goodText()"
            (click)="setFeedback('up')"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11v9H4v-9zM7 11l4-8c1.6 0 2.6 1.1 2.6 2.6V9h5.1a2 2 0 0 1 2 2.3l-1.1 7A2 2 0 0 1 17.6 20H7" /></svg>
          </button>
          <button
            type="button"
            class="tng-ai__act"
            [class.tng-ai__act--on]="feedback() === 'down'"
            [attr.aria-pressed]="feedback() === 'down'"
            [attr.aria-label]="badText()"
            [title]="badText()"
            (click)="setFeedback('down')"
          >
            <svg class="tng-ai__flip" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11v9H4v-9zM7 11l4-8c1.6 0 2.6 1.1 2.6 2.6V9h5.1a2 2 0 0 1 2 2.3l-1.1 7A2 2 0 0 1 17.6 20H7" /></svg>
          </button>
        }
        @if (extraActions(); as tpl) {
          <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="{ $implicit: text() }" />
        }
      </div>
    }
    <span class="tng-ai__sr" role="status">{{ live() }}</span>
  `,
})
export class TngAiMessage {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly i18n = inject(TngI18n);
  private readonly body = viewChild<ElementRef<HTMLElement>>('body');
  private readonly sources = viewChild(TngCitations);
  private readonly streamed = signal('');
  private readonly iterating = signal(false);
  private runId = 0;
  private frame = 0;
  private liveTimer: ReturnType<typeof setTimeout> | undefined;
  private copyTimers = new Set<ReturnType<typeof setTimeout>>();
  private destroyed = false;
  protected readonly id = `tng-ai-${++nextId}`;
  protected readonly live = signal('');

  /** The answer: a string, a `Signal<string>` that grows, or an `AsyncIterable<string>` of chunks. */
  readonly content = input<string | AsyncIterable<string> | Signal<string>>('');
  /** Marks the text as still being written (cursor, no actions). It is also on automatically while an async iterable runs. */
  readonly streaming = input(false, { transform: booleanAttribute });
  /** Renders the text as Markdown; turn off to show it as plain text. */
  readonly markdown = input(true, { transform: booleanAttribute });
  /**
   * Pre-processing hook: a function applied to the text before it is parsed (strip machine blocks, close an open code fence while
   * streaming). It also runs on every streamed update, so keep it fast. The result is still rendered as safe Markdown.
   */
  readonly transform = input<((text: string) => string) | null>(null);
  /**
   * Markdown render hook: a function that turns the text into HTML with your own Markdown engine (tables, footnotes, ...). The HTML is
   * always passed through the allow-list sanitiser `tngSanitizeHtml` and rebuilt as DOM nodes, never assigned to `innerHTML`
   * unsanitised. When it throws or is not set the built-in renderer is used.
   */
  readonly htmlRenderer = input<((text: string) => string) | null>(null);
  /** Reasoning text for the collapsible section; leave empty to hide the section. */
  readonly thinking = input('');
  /** Whether the thinking section is open. */
  readonly thinkingOpen = model(false);
  /** Sources; `[n]` markers in the text link to the item with that number. */
  readonly citations = input<readonly TngCitation[]>([]);
  /** Shows the actions row when the message is complete. */
  readonly showActions = input(true, { transform: booleanAttribute });
  /** Shows the copy button. */
  readonly showCopy = input(true, { transform: booleanAttribute });
  /** Shows the regenerate button. */
  readonly showRegenerate = input(true, { transform: booleanAttribute });
  /** Shows the thumbs up and down buttons. */
  readonly showFeedback = input(true, { transform: booleanAttribute });
  /** Thumbs state, two-way bindable: `up`, `down` or null. */
  readonly feedback = model<TngAiFeedback>(null);
  /** Extra buttons placed after the standard actions; the template receives the message text. */
  readonly extraActions = contentChild<TemplateRef<TngAiMessageActionsContext>>('extraActions');
  /** Label of the copy button. */
  readonly copyLabel = input('Copy message');
  /** Spoken and shown after copying. */
  readonly copiedLabel = input('Copied');
  /** Label of the copy button on code blocks. */
  readonly copyCodeLabel = input('Copy code');
  /** Label of the regenerate button. */
  readonly regenerateLabel = input('Regenerate response');
  /** Label of the thumbs up button. */
  readonly goodLabel = input('Good response');
  /** Label of the thumbs down button. */
  readonly badLabel = input('Bad response');
  /** Spoken after a thumbs click; `{0}` is replaced by the button label. */
  readonly feedbackSpoken = input('Feedback sent: {0}');
  /** Label of the thinking section when it is finished. */
  readonly thinkingLabel = input('Thinking');
  /** Label of the thinking section while the answer has not started. */
  readonly thinkingActiveLabel = input('Thinking…');
  /** Name of the actions toolbar. */
  readonly actionsLabel = input('Message actions');
  /** Heading above the sources. */
  readonly sourcesLabel = input('Sources');
  /** Prefix of the accessible name of an inline `[n]` marker ("Source 1: title"). */
  readonly sourceLabel = input('Source');
  /** Emits the message text after the copy button was used. */
  readonly copied = output<string>();
  /** Emits when the regenerate button is pressed. */
  readonly regenerate = output<void>();
  /** Emits when a source chip or an inline marker is activated. */
  readonly citationClick = output<{ citation: TngCitation; number: number }>();
  /** Emits when an async iterable has delivered its last chunk. */
  readonly streamEnd = output<string>();
  /** Emits when an async iterable throws. */
  readonly streamError = output<unknown>();

  protected readonly copyText = computed(() => tngText(this.i18n, 'tng.aiMessage.copyLabel', this.copyLabel(), 'Copy message'));
  private readonly copiedText = computed(() => tngText(this.i18n, 'tng.aiMessage.copiedLabel', this.copiedLabel(), 'Copied'));
  private readonly copyCodeText = computed(() => tngText(this.i18n, 'tng.aiMessage.copyCodeLabel', this.copyCodeLabel(), 'Copy code'));
  protected readonly regenerateText = computed(() => tngText(this.i18n, 'tng.aiMessage.regenerateLabel', this.regenerateLabel(), 'Regenerate response'));
  protected readonly goodText = computed(() => tngText(this.i18n, 'tng.aiMessage.goodLabel', this.goodLabel(), 'Good response'));
  protected readonly badText = computed(() => tngText(this.i18n, 'tng.aiMessage.badLabel', this.badLabel(), 'Bad response'));
  protected readonly thinkingText = computed(() => tngText(this.i18n, 'tng.aiMessage.thinkingLabel', this.thinkingLabel(), 'Thinking'));
  protected readonly thinkingActiveText = computed(() => tngText(this.i18n, 'tng.aiMessage.thinkingActiveLabel', this.thinkingActiveLabel(), 'Thinking…'));
  protected readonly actionsText = computed(() => tngText(this.i18n, 'tng.aiMessage.actionsLabel', this.actionsLabel(), 'Message actions'));
  protected readonly sourcesText = computed(() => tngText(this.i18n, 'tng.aiMessage.sourcesLabel', this.sourcesLabel(), 'Sources'));
  private readonly sourceText = computed(() => tngText(this.i18n, 'tng.aiMessage.sourceLabel', this.sourceLabel(), 'Source'));

  /** The text shown right now (the whole string, signal value or the chunks received so far). */
  readonly text = computed(() => {
    const c = this.content();
    if (typeof c === 'string') return c;
    if (isSignal(c)) return (c as Signal<string>)() ?? '';
    return this.streamed();
  });
  /** True while `streaming` is set or an async iterable is being read. */
  readonly streamingNow = computed(() => this.streaming() || this.iterating());
  protected readonly hasActions = computed(
    () => this.showActions() && !this.streamingNow() && !!this.text() && (this.showCopy() || this.showRegenerate() || this.showFeedback() || !!this.extraActions()),
  );

  constructor() {
    effect(() => {
      const c = this.content();
      untracked(() => this.consume(c));
    });
    effect(() => {
      this.text();
      this.streamingNow();
      this.markdown();
      this.transform();
      this.htmlRenderer();
      this.citations();
      this.copyCodeText();
      this.sourceText();
      untracked(() => this.queueRender());
    });
    afterNextRender(() => this.renderNow());
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.runId++;
      if (this.frame && this.browser) cancelAnimationFrame(this.frame);
      clearTimeout(this.liveTimer);
      this.copyTimers.forEach((t) => clearTimeout(t));
    });
  }

  private consume(c: unknown): void {
    const id = ++this.runId;
    this.streamed.set('');
    if (!tngChatIsAsyncIterable(c)) {
      this.iterating.set(false);
      return;
    }
    this.iterating.set(true);
    void (async () => {
      try {
        for await (const chunk of c) {
          if (id !== this.runId) return;
          this.streamed.update((s) => s + chunk);
        }
        if (id !== this.runId) return;
        this.iterating.set(false);
        this.streamEnd.emit(this.streamed());
      } catch (err) {
        if (id !== this.runId) return;
        this.iterating.set(false);
        this.streamError.emit(err);
      }
    })();
  }

  private queueRender(): void {
    if (!this.body()) return;
    if (this.streamingNow() && this.browser && typeof requestAnimationFrame === 'function') {
      if (this.frame) return;
      this.frame = requestAnimationFrame(() => {
        this.frame = 0;
        if (!this.destroyed) this.renderNow();
      });
      return;
    }
    if (this.frame && this.browser) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }
    this.renderNow();
  }

  private renderNow(): void {
    const body = this.body()?.nativeElement;
    if (!body || this.destroyed) return;
    let text = this.text();
    const pre = this.transform();
    if (pre) {
      try {
        text = String(pre(text) ?? '');
      } catch {
        /* a failing hook shows the original text */
      }
    }
    if (!this.markdown()) {
      body.textContent = text;
      body.classList.add('tng-ai__body--plain');
    } else {
      body.classList.remove('tng-ai__body--plain');
      if (!this.renderCustom(text, body)) tngRenderMarkdown(this.doc, tngParseMarkdown(text), body);
      this.decorateCode(body);
      this.markCitations(body);
    }
    if (this.streamingNow()) this.placeCursor(body);
  }

  /** Runs the `htmlRenderer` hook; its HTML is sanitised and copied node by node. Returns false when the built-in renderer should run. */
  private renderCustom(text: string, body: HTMLElement): boolean {
    const hook = this.htmlRenderer();
    if (!hook || typeof DOMParser === 'undefined') return false;
    let html: string;
    try {
      html = tngSanitizeHtml(String(hook(text) ?? ''));
    } catch {
      return false;
    }
    const parsed = new DOMParser().parseFromString(`<!DOCTYPE html><html><body>${html}</body></html>`, 'text/html');
    body.replaceChildren(...Array.from(parsed.body.childNodes).map((n) => this.doc.importNode(n, true)));
    return true;
  }

  private decorateCode(body: HTMLElement): void {
    const label = this.copyCodeText();
    for (const pre of Array.from(body.querySelectorAll('pre'))) {
      const wrap = this.doc.createElement('div');
      wrap.className = 'tng-ai__code';
      const head = this.doc.createElement('div');
      head.className = 'tng-ai__code-head';
      const lang = this.doc.createElement('span');
      lang.className = 'tng-ai__code-lang';
      const m = /language-([\w+#.-]+)/.exec(pre.querySelector('code')?.className ?? '');
      lang.textContent = m ? m[1] : '';
      const btn = this.doc.createElement('button');
      btn.type = 'button';
      btn.className = 'tng-ai__code-copy';
      btn.setAttribute('data-tng-copy', '');
      btn.setAttribute('aria-label', label);
      btn.textContent = label;
      head.append(lang, btn);
      pre.replaceWith(wrap);
      wrap.append(head, pre);
    }
  }

  private markCitations(body: HTMLElement): void {
    const list = this.citations();
    if (!list.length) return;
    const byNumber = new Map<number, TngCitation>();
    list.forEach((c, i) => byNumber.set(tngChatCitationNumber(c, i), c));
    const texts: Text[] = [];
    const walk = (node: Node): void => {
      for (const child of Array.from(node.childNodes)) {
        if (child.nodeType === 3) texts.push(child as Text);
        else if (child.nodeType === 1 && !/^(PRE|CODE|A|BUTTON|SCRIPT|STYLE)$/i.test((child as Element).tagName)) walk(child);
      }
    };
    walk(body);
    for (const node of texts) {
      const value = node.nodeValue ?? '';
      const re = new RegExp(TNG_CHAT_MARKER.source, 'g');
      let m: RegExpExecArray | null;
      let last = 0;
      let frag: DocumentFragment | null = null;
      while ((m = re.exec(value))) {
        const n = Number(m[1]);
        const cite = byNumber.get(n);
        if (!cite) continue;
        frag ??= this.doc.createDocumentFragment();
        if (m.index > last) frag.append(value.slice(last, m.index));
        const b = this.doc.createElement('button');
        b.type = 'button';
        b.className = 'tng-ai__cite';
        b.setAttribute('data-tng-cite', String(n));
        b.setAttribute('aria-label', `${this.sourceText()} ${n}: ${cite.title}`);
        b.textContent = String(n);
        frag.append(b);
        last = m.index + m[0].length;
      }
      if (frag) {
        if (last < value.length) frag.append(value.slice(last));
        node.replaceWith(frag);
      }
    }
  }

  private placeCursor(body: HTMLElement): void {
    let target: Element = body;
    for (;;) {
      const last = target.lastElementChild;
      if (last && /^(P|H[1-6]|LI|BLOCKQUOTE|UL|OL)$/.test(last.tagName)) target = last;
      else break;
    }
    if (target === body) {
      const wrap = body.lastElementChild;
      if (wrap?.classList.contains('tng-ai__code')) target = wrap.querySelector('code') ?? body;
    }
    const cur = this.doc.createElement('span');
    cur.className = 'tng-ai__cursor';
    cur.setAttribute('aria-hidden', 'true');
    target.appendChild(cur);
  }

  protected onClick(e: Event): void {
    const t = e.target as Element | null;
    if (!t?.closest) return;
    const copy = t.closest('[data-tng-copy]');
    if (copy) {
      const code = copy.closest('.tng-ai__code')?.querySelector('pre')?.textContent ?? '';
      void this.writeClipboard(code).then((ok) => {
        if (!ok) return;
        const prev = this.copyCodeText();
        copy.textContent = this.copiedText();
        this.announce(this.copiedText());
        const timer = setTimeout(() => {
          this.copyTimers.delete(timer);
          if (copy.isConnected) copy.textContent = prev;
        }, 1500);
        this.copyTimers.add(timer);
      });
      return;
    }
    const cite = t.closest('[data-tng-cite]');
    if (cite) {
      const n = Number(cite.getAttribute('data-tng-cite'));
      const list = this.citations();
      const idx = list.findIndex((c, i) => tngChatCitationNumber(c, i) === n);
      if (idx >= 0) {
        this.sources()?.focusNumber(n);
        this.citationClick.emit({ citation: list[idx], number: n });
      }
    }
  }

  /** Copies the whole message text to the clipboard and emits `copied`. */
  copyAll(): void {
    const text = this.text();
    void this.writeClipboard(text).then((ok) => {
      if (!ok) return;
      this.announce(this.copiedText());
      this.copied.emit(text);
    });
  }

  protected setFeedback(v: 'up' | 'down'): void {
    this.feedback.set(this.feedback() === v ? null : v);
    if (this.feedback()) this.announce(tngText(this.i18n, 'tng.aiMessage.feedbackSpoken', this.feedbackSpoken(), 'Feedback sent: {0}', { 0: v === 'up' ? this.goodText() : this.badText() }));
  }

  private announce(msg: string): void {
    this.live.set('');
    clearTimeout(this.liveTimer);
    this.liveTimer = setTimeout(() => this.live.set(msg), 30);
  }

  /** Resolves true when the text reached the clipboard; a refused write is not reported as "Copied". */
  private async writeClipboard(text: string): Promise<boolean> {
    try {
      if (this.browser && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      /* fall through to the legacy path */
    }
    if (!this.browser) return false;
    const before = this.doc.activeElement as HTMLElement | null;
    const ta = this.doc.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    this.doc.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = this.doc.execCommand('copy');
    } catch {
      /* nothing more to try */
    }
    ta.remove();
    before?.focus?.({ preventScroll: true });
    return ok;
  }
}
