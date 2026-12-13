import { Component, computed, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  TngAnimateOnScroll,
  TngAutoFocus,
  TngButton,
  TngEditor,
  TngFluid,
  TngFocusTrap,
  TngInputText,
  TngKeyFilter,
  TngRipple,
  TngTerminal,
  TngVirtualScroller,
} from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [
    TngTerminal,
    TngVirtualScroller,
    TngEditor,
    TngAnimateOnScroll,
    TngRipple,
    TngFocusTrap,
    TngAutoFocus,
    TngKeyFilter,
    TngFluid,
    TngInputText,
    TngButton,
    FormsModule,
    DemoBlock,
  ],
  template: `
    <h1>Terminal, virtual scroller, editor and helper directives</h1>
    <p class="lead">
      A command console, a windowed list for huge arrays, a small safe rich-text editor, and a set of directives for
      scroll animation, ripples, focus handling, input filtering and full-width forms.
    </p>

    <web-demo title="Terminal" [code]="terminalCode">
      <tng-terminal #term prompt="$" welcomeMessage="Type help. Use the arrow keys for history, Ctrl+L to clear." (command)="run($event)" />
    </web-demo>

    <web-demo title="Virtual scroller" [code]="virtualCode">
      <div style="display: flex; gap: 0.5rem; margin-bottom: 0.75rem; flex-wrap: wrap; align-items: center">
        <input tngInputText type="number" [(ngModel)]="jump" aria-label="Row number" style="width: 8rem" />
        <button tng-button type="button" (click)="goTo()">Scroll to row</button>
        <span class="muted"><code>{{ items.length }}</code> rows, only about twenty exist in the DOM.</span>
      </div>
      <tng-virtual-scroller #vs [items]="items" [itemSize]="36" height="16rem" ariaLabel="Rows">
        <ng-template let-row let-i="index"><span class="muted" style="width: 5rem">#{{ i + 1 }}</span>{{ row }}</ng-template>
      </tng-virtual-scroller>
    </web-demo>

    <web-demo title="Editor" [code]="editorCode">
      <tng-editor [(ngModel)]="html" placeholder="Write something. Try pasting formatted text." ariaLabel="Message" />
      <p class="muted">Model (sanitised HTML):</p>
      <pre style="white-space: pre-wrap; overflow-wrap: anywhere; margin: 0"><code>{{ html() }}</code></pre>
    </web-demo>

    <web-demo title="Animate on scroll" [code]="aosCode">
      <p class="muted">Scroll inside the box. Each card fades in when it enters view (shown at once with reduced motion).</p>
      <div style="height: 14rem; overflow-y: auto; border: 1px solid var(--tng-border); border-radius: 8px; padding: 1rem">
        <div style="height: 10rem" class="muted">Scroll down</div>
        @for (n of cards; track n) {
          <div
            tngAnimateOnScroll
            [once]="false"
            style="margin: 0 0 1rem; padding: 1rem; border: 1px solid var(--tng-border); border-radius: 8px; background: var(--tng-surface-raised)"
          >
            Card {{ n }}
          </div>
        }
      </div>
    </web-demo>

    <web-demo title="Ripple" [code]="rippleCode">
      <button tng-button tngRipple type="button">Press me</button>
      <button tngRipple type="button" style="padding: 1rem 2rem; border: 1px solid var(--tng-border-strong); border-radius: 8px; background: var(--tng-surface); color: var(--tng-text); cursor: pointer">
        Any element works
      </button>
    </web-demo>

    <web-demo title="Focus trap and auto focus" [code]="focusCode">
      <button tng-button type="button" (click)="trapOpen.set(!trapOpen())">{{ trapOpen() ? 'Close' : 'Open' }} the trapped panel</button>
      @if (trapOpen()) {
        <div tngFocusTrap role="dialog" aria-label="Trapped panel" style="margin-top: 1rem; padding: 1rem; border: 1px solid var(--tng-border-strong); border-radius: 8px; display: grid; gap: 0.5rem; max-width: 22rem">
          <input tngInputText tngAutoFocus placeholder="Focused on open" aria-label="First field" />
          <input tngInputText placeholder="Second field" aria-label="Second field" />
          <button tng-button type="button" (click)="trapOpen.set(false)">Done</button>
          <span class="muted">Tab and Shift+Tab stay inside. Closing returns focus to the opener.</span>
        </div>
      }
    </web-demo>

    <web-demo title="Key filter" [code]="keyFilterCode">
      <div style="display: grid; gap: 0.75rem; max-width: 22rem">
        <label>Integer <input tngInputText tngKeyFilter="int" [(ngModel)]="intVal" placeholder="digits only" /></label>
        <label>Hex <input tngInputText tngKeyFilter="hex" [(ngModel)]="hexVal" placeholder="0-9 a-f" /></label>
        <label>Letters (regex) <input tngInputText [tngKeyFilter]="lettersOnly" [(ngModel)]="letters" placeholder="a-z only" /></label>
      </div>
      <p class="muted">Pasting keeps only the allowed characters. Values: <code>{{ intVal() }}</code> · <code>{{ hexVal() }}</code> · <code>{{ letters() }}</code></p>
    </web-demo>

    <web-demo title="Fluid" [code]="fluidCode">
      <tng-fluid>
        <div style="display: grid; gap: 0.75rem">
          <input tngInputText placeholder="Full width without any class" aria-label="Name" />
          <input tngInputText placeholder="Also full width" aria-label="Email" />
        </div>
      </tng-fluid>
    </web-demo>


    <p>The editor keeps only <code>p, br, b, strong, i, em, u, s, ul, ol, li, a, h1 to h4, blockquote, code, pre, div</code>. Links must be http, https, mailto, tel or relative.</p>
  `,
})
export class ExtrasPage {
  private readonly term = viewChild.required<TngTerminal>('term');
  private readonly vs = viewChild.required<TngVirtualScroller<string>>('vs');

  protected readonly items = Array.from({ length: 100_000 }, (_, i) => `Item ${(i + 1).toLocaleString('en-US')}`);
  protected readonly jump = signal(50_000);
  protected readonly html = signal('<h2>Hello</h2><p>This is <b>bold</b>, <i>italic</i> and a <a href="https://angular.dev">link</a>.</p>');
  protected readonly cards = [1, 2, 3, 4, 5, 6];
  protected readonly trapOpen = signal(false);
  protected readonly intVal = signal('');
  protected readonly hexVal = signal('');
  protected readonly letters = signal('');
  protected readonly lettersOnly = /[a-z]/i;
  protected readonly count = computed(() => this.items.length);

  protected run(cmd: string): void {
    const [name, ...rest] = cmd.split(/\s+/);
    const t = this.term();
    switch (name) {
      case 'help':
        t.respond('Commands: help, date, echo <text>, clear');
        break;
      case 'date':
        t.respond(new Date().toString());
        break;
      case 'echo':
        t.respond(rest.join(' '));
        break;
      case 'clear':
        t.clear();
        break;
      default:
        t.respond(`Unknown command: ${name}`);
    }
  }

  protected goTo(): void {
    this.vs().scrollToIndex(Number(this.jump()) - 1);
  }

  protected readonly terminalCode = `<tng-terminal #term welcomeMessage="Type help" (command)="run($event)" />

run(cmd: string) {
  this.term().respond(cmd === 'help' ? 'Commands: help, date' : 'Unknown command');
}`;
  protected readonly virtualCode = `<tng-virtual-scroller #vs [items]="items" [itemSize]="36" height="16rem">
  <ng-template let-row let-i="index">#{{ i + 1 }} {{ row }}</ng-template>
</tng-virtual-scroller>

this.vs().scrollToIndex(49_999);`;
  protected readonly editorCode = `<tng-editor [(ngModel)]="html" placeholder="Write something" />`;
  protected readonly aosCode = `<div tngAnimateOnScroll>Fades in once</div>
<div tngAnimateOnScroll="my-class" [threshold]="0.4" [once]="false">Repeats</div>`;
  protected readonly rippleCode = `<button tng-button tngRipple>Press me</button>`;
  protected readonly focusCode = `@if (open()) {
  <div tngFocusTrap role="dialog">
    <input tngInputText tngAutoFocus />
    <button tng-button>Done</button>
  </div>
}`;
  protected readonly keyFilterCode = `<input tngInputText tngKeyFilter="int" />
<input tngInputText tngKeyFilter="hex" />
<input tngInputText [tngKeyFilter]="/[a-z]/i" />`;
  protected readonly fluidCode = `<tng-fluid>
  <input tngInputText />
  <input tngInputText />
</tng-fluid>`;
}
