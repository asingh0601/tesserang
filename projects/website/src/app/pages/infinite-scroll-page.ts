import { afterNextRender, Component, ElementRef, signal, viewChild } from '@angular/core';
import { TngInfiniteScroll, TngProgressSpinner } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './infinite-scroll-page.en.json';

registerEn('infinite-scroll', en);

interface Order {
  id: number;
  customer: string;
  total: number;
}

interface Message {
  id: number;
  mine: boolean;
  text: string;
}

const NAMES = ['Ada Lovelace', 'Grace Hopper', 'Alan Turing', 'Katherine Johnson', 'Linus Torvalds', 'Margaret Hamilton', 'Dennis Ritchie'];
const LINES = [
  'Did the deploy go out?',
  'Yes, 14:02. Rolled out to 10% first.',
  'Any errors in the logs?',
  'Nothing new. The retry queue is empty.',
  'Great, push it to everyone.',
  'Done. I will keep an eye on the dashboards.',
  'Thanks. Remind me to write the post-mortem notes.',
];

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

@Component({
  imports: [TngInfiniteScroll, TngProgressSpinner, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'infinite-scroll.title' | t }}</h1>
    <p class="lead" [tHtml]="'infinite-scroll.lead'"></p>

    <h2>{{ 'infinite-scroll.list.heading' | t }}</h2>
    <web-demo [title]="'infinite-scroll.list.title' | t" [code]="listCode" [ts]="listTs">
      <div class="box">
        <div
          class="scroller"
          tabindex="0"
          role="region"
          [attr.aria-label]="'infinite-scroll.list.ariaLabel' | t"
          tngInfiniteScroll
          [threshold]="120"
          [loading]="loading()"
          [disabled]="done()"
          (loadMore)="loadOrders()"
        >
          @for (o of orders(); track o.id) {
            <div class="row">
              <span class="id">#{{ o.id }}</span>
              <span>{{ o.customer }}</span>
              <span class="amt">{{ '$' + o.total.toFixed(2) }}</span>
            </div>
          }
          @if (loading()) {
            <div class="status"><tng-progress-spinner size="1.25rem" /> {{ 'infinite-scroll.list.loading' | t }}</div>
          }
          @if (done()) {
            <div class="status">{{ 'infinite-scroll.list.allLoaded' | t: { count: orders().length } }}</div>
          }
        </div>
        <span class="result" aria-live="polite">{{ 'infinite-scroll.list.result' | t: { count: orders().length, page: page(), pages: pages } }}</span>
      </div>
    </web-demo>

    <h2>{{ 'infinite-scroll.chat.heading' | t }}</h2>
    <p [tHtml]="'infinite-scroll.chat.intro'"></p>
    <web-demo [title]="'infinite-scroll.chat.title' | t" [code]="chatCode" [ts]="chatTs">
      <div class="box">
        <div
          #chat
          class="scroller chat"
          tabindex="0"
          role="log"
          [attr.aria-label]="'infinite-scroll.chat.ariaLabel' | t"
          tngInfiniteScroll
          direction="up"
          [threshold]="80"
          [loading]="chatLoading()"
          [disabled]="chatDone()"
          (loadMore)="loadOlder()"
        >
          @if (chatLoading()) {
            <div class="status"><tng-progress-spinner size="1.25rem" /> {{ 'infinite-scroll.chat.loading' | t }}</div>
          }
          @if (chatDone()) {
            <div class="status">{{ 'infinite-scroll.chat.start' | t }}</div>
          }
          @for (m of messages(); track m.id) {
            <div class="msg" [class.mine]="m.mine">
              <small>{{ 'infinite-scroll.chat.message' | t: { who: (m.mine ? 'infinite-scroll.chat.you' : 'infinite-scroll.chat.ada') | t, id: m.id } }}</small>
              {{ m.text }}
            </div>
          }
        </div>
      </div>
    </web-demo>

    <h2>{{ 'infinite-scroll.window.heading' | t }}</h2>
    <p [tHtml]="'infinite-scroll.window.intro'"></p>
    <web-demo [title]="'infinite-scroll.window.title' | t" [code]="windowCode" [ts]="windowTs">
      <div class="box">
        <p class="result">{{ 'infinite-scroll.window.hint' | t: { pages: postPages() } }}</p>
        <div
          class="feed"
          tngInfiniteScroll
          target="window"
          [threshold]="150"
          [loading]="postsLoading()"
          [disabled]="postsDone()"
          (loadMore)="nextPosts()"
        >
          @for (p of posts(); track p) {
            <article class="post">
              <strong>{{ 'infinite-scroll.window.post' | t: { number: p } }}</strong>
              <span>{{ 'infinite-scroll.window.postText' | t }}</span>
            </article>
          }
        </div>
        @if (postsLoading()) {
          <p class="result" role="status">{{ 'infinite-scroll.window.loading' | t }}</p>
        }
        @if (postsDone()) {
          <p class="result" [tHtml]="'infinite-scroll.window.allLoaded'"></p>
        }
      </div>
    </web-demo>

    <h2>{{ 'infinite-scroll.doubleFiring.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'infinite-scroll.doubleFiring.loading'"></li>
      <li [tHtml]="'infinite-scroll.doubleFiring.sync'"></li>
      <li [tHtml]="'infinite-scroll.doubleFiring.disabled'"></li>
      <li>{{ 'infinite-scroll.doubleFiring.server' | t }}</li>
    </ul>

    <h2>{{ 'infinite-scroll.accessibility.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'infinite-scroll.accessibility.container'"></li>
      <li>{{ 'infinite-scroll.accessibility.status' | t }}</li>
      <li>{{ 'infinite-scroll.accessibility.endless' | t }}</li>
      <li [tHtml]="'infinite-scroll.accessibility.sentinel'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .result { color: var(--tng-text-muted); font-size: 0.8125rem; }
    .feed { border: 1px solid var(--tng-border); border-radius: 10px; background: var(--tng-surface); }
    .post { display: flex; flex-direction: column; gap: 0.15rem; padding: 0.7rem 0.9rem; border-bottom: 1px solid var(--tng-border); font-size: 0.875rem; }
    .post:last-child { border-bottom: 0; }
    .post span { color: var(--tng-text-muted); font-size: 0.8125rem; }
    .box { display: flex; flex-direction: column; gap: 0.5rem; width: min(100%, 30rem); }
    .scroller { height: 16rem; overflow-y: auto; border: 1px solid var(--tng-border); border-radius: 12px; background: var(--tng-surface); }
    .scroller:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    .row { display: flex; align-items: center; gap: 0.75rem; padding: 0.6rem 0.9rem; border-bottom: 1px solid var(--tng-border); }
    .id { color: var(--tng-text-muted); font-variant-numeric: tabular-nums; min-width: 3.5rem; }
    .amt { margin-left: auto; font-variant-numeric: tabular-nums; }
    .status { display: flex; align-items: center; justify-content: center; gap: 0.5rem; padding: 0.8rem; color: var(--tng-text-muted); font-size: 0.8125rem; }
    .chat { display: flex; flex-direction: column; gap: 0.5rem; padding: 0.6rem; }
    .msg { max-width: 80%; padding: 0.5rem 0.75rem; border-radius: 12px; background: var(--tng-surface-raised); }
    .msg small { display: block; color: var(--tng-text-muted); font-size: 0.7rem; }
    .msg.mine { align-self: flex-end; background: color-mix(in srgb, var(--tng-primary) 16%, var(--tng-surface)); }
    :host ::ng-deep kbd { padding: 0.05rem 0.35rem; border: 1px solid var(--tng-border-strong); border-bottom-width: 2px; border-radius: 5px; background: var(--tng-surface-raised); font: inherit; font-size: 0.8em; }
  `,
})
export class InfiniteScrollPage {
  protected readonly pages = 5;
  protected readonly orders = signal<Order[]>([]);
  protected readonly page = signal(0);
  protected readonly loading = signal(false);
  protected readonly done = signal(false);

  protected readonly messages = signal<Message[]>([]);
  protected readonly chatLoading = signal(false);
  protected readonly chatDone = signal(false);
  private oldest = 61;
  private readonly chat = viewChild<ElementRef<HTMLElement>>('chat');

  constructor() {
    for (const m of this.makeMessages(12)) this.messages.update((l) => [...l, m]);
    // chat apps start at the newest message
    afterNextRender(() => {
      const el = this.chat()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }

  protected readonly posts = signal<number[]>(Array.from({ length: 5 }, (_, i) => i + 1));
  protected readonly postsLoading = signal(false);
  protected readonly postsPages = signal(1);
  protected readonly postPages = this.postsPages.asReadonly();
  protected readonly postsDone = signal(false);

  protected async nextPosts(): Promise<void> {
    this.postsLoading.set(true);
    await delay(500);
    const page = this.postsPages() + 1;
    this.posts.update((p) => [...p, ...Array.from({ length: 5 }, (_, i) => p.length + i + 1)]);
    this.postsPages.set(page);
    this.postsLoading.set(false);
    if (page >= 4) this.postsDone.set(true);
  }

  protected async loadOrders(): Promise<void> {
    this.loading.set(true);
    await delay(700);
    const next = this.page() + 1;
    const start = this.orders().length;
    const batch = Array.from({ length: 12 }, (_, i) => ({
      id: 1000 + start + i,
      customer: NAMES[(start + i) % NAMES.length],
      total: 20 + ((start + i) * 37) % 480 + 0.5,
    }));
    this.orders.update((l) => [...l, ...batch]);
    this.page.set(next);
    this.loading.set(false);
    if (next >= this.pages) this.done.set(true);
  }

  protected async loadOlder(): Promise<void> {
    this.chatLoading.set(true);
    await delay(600);
    const older = this.makeMessages(10);
    this.messages.update((l) => [...older, ...l]);
    this.chatLoading.set(false);
    if (this.oldest <= 1) this.chatDone.set(true);
  }

  private makeMessages(count: number): Message[] {
    const out: Message[] = [];
    for (let i = 0; i < count && this.oldest > 1; i++) {
      this.oldest--;
      out.unshift({ id: this.oldest, mine: this.oldest % 2 === 0, text: LINES[this.oldest % LINES.length] });
    }
    return out;
  }

  protected readonly listCode = `<div class="scroller" tabindex="0" role="region" aria-label="Orders"
  tngInfiniteScroll
  [threshold]="120"
  [loading]="loading()"
  [disabled]="done()"
  (loadMore)="loadOrders()">
  @for (o of orders(); track o.id) {
    <div class="row">#{{o.id}} {{o.customer}}</div>
  }
  @if (loading()) { <div>Loading more orders...</div> }
</div>`;
  protected readonly listTs = `async loadOrders() {
  this.loading.set(true);
  const page = await this.api.orders(this.next++);   // your request
  this.orders.update((l) => [...l, ...page.items]);
  this.loading.set(false);
  if (!page.hasMore) this.done.set(true);
}
// .scroller { height: 16rem; overflow-y: auto; }   (the container must have a fixed height)`;

  protected readonly chatCode = `<div #chat class="scroller" tabindex="0" role="log" aria-label="Conversation"
  tngInfiniteScroll direction="up" [threshold]="80"
  [loading]="loading()" [disabled]="done()" (loadMore)="loadOlder()">
  @for (m of messages(); track m.id) { <div class="msg">{{m.text}}</div> }
</div>`;
  protected readonly chatTs = `async loadOlder() {
  this.loading.set(true);
  const older = await this.api.messagesBefore(this.messages()[0].id);
  this.messages.update((l) => [...older, ...l]);   // prepend: the directive restores the scroll position
  this.loading.set(false);
}
// start at the newest message
afterNextRender(() => { const el = this.chat().nativeElement; el.scrollTop = el.scrollHeight; });`;

  protected readonly windowCode = `<div class="feed" tngInfiniteScroll target="window" [threshold]="150"
  [loading]="loading()" [disabled]="done()" (loadMore)="next()">
  @for (p of posts(); track p) { <article>Post {{ p }}</article> }
</div>
@if (loading()) { <p role="status">Loading 5 more posts...</p> }
<footer>...</footer>`;
  protected readonly windowTs = `// the page scrolls; the footer below the list does not delay loading
async next() {
  this.loading.set(true);
  const more = await this.api.posts(this.page() + 1);
  this.posts.update((p) => [...p, ...more.items]);
  this.page.update((n) => n + 1);
  this.loading.set(false);
  if (!more.hasMore) this.done.set(true);
}`;
}
