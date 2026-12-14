import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { TngTextPipe } from '../i18n/i18n';

interface TngTerminalLine {
  id: number;
  kind: 'command' | 'response' | 'info';
  text: string;
}

/**
 * A command console. The user types a command and presses Enter; the `command` output fires with the text and the
 * host answers with `respond(text)`. ArrowUp and ArrowDown walk the command history, Ctrl+L clears the screen.
 *
 * @example
 * ```html
 * <tng-terminal #term welcomeMessage="Type help" (command)="run($event)" />
 * ```
 */
@Component({
  selector: 'tng-terminal',
  imports: [TngTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './terminal.scss',
  host: { class: 'tng-terminal', '(click)': 'focus()' },
  template: `
    <div #screen class="tng-terminal__screen" role="log" aria-live="polite" [attr.aria-label]="ariaLabel() | tngText: 'tng.terminal.ariaLabel' : 'Terminal'">
      @if (welcomeMessage()) {
        <div class="tng-terminal__line tng-terminal__line--info">{{ welcomeMessage() }}</div>
      }
      @for (l of lines(); track l.id) {
        <div class="tng-terminal__line" [class]="'tng-terminal__line tng-terminal__line--' + l.kind">
          @if (l.kind === 'command') {
            <span class="tng-terminal__prompt" aria-hidden="true">{{ prompt() }}</span>
          }{{ l.text }}
        </div>
      }
    </div>
    <div class="tng-terminal__row">
      <span class="tng-terminal__prompt" aria-hidden="true">{{ prompt() }}</span>
      <input
        #field
        class="tng-terminal__input"
        type="text"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        [attr.aria-label]="ariaLabel() | tngText: 'tng.terminal.ariaLabel' : 'Terminal'"
        [value]="draft()"
        (input)="draft.set(field.value)"
        (keydown)="onKey($event)"
      />
    </div>
  `,
})
export class TngTerminal {
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  private readonly screen = viewChild.required<ElementRef<HTMLElement>>('screen');

  /** Text shown before the input line. */
  readonly prompt = input('$');
  /** Message printed when the terminal first renders. */
  readonly welcomeMessage = input('');
  /** Accessible name of the terminal region. */
  readonly ariaLabel = input('Terminal');
  /** Most recent commands kept for the arrow-key history. */
  readonly historyLimit = input(100);

  /** Fires with the trimmed command text when the user presses Enter on a non-empty line. */
  readonly command = output<string>();

  protected readonly lines = signal<TngTerminalLine[]>([]);
  protected readonly draft = signal('');
  private nextId = 1;
  private history: string[] = [];
  private cursor = 0;
  private stash = '';
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.destroyed = true));
  }

  /** Writes a response line (or several, split on newlines) under the last command. */
  respond(text: string): void {
    this.push('response', text);
  }

  /** Writes a dim informational line. */
  info(text: string): void {
    this.push('info', text);
  }

  clear(): void {
    this.lines.set([]);
  }

  focus(): void {
    const sel = this.field().nativeElement.ownerDocument.getSelection?.();
    if (sel && !sel.isCollapsed) return; // let the user select output text
    this.field().nativeElement.focus({ preventScroll: true });
  }

  private push(kind: TngTerminalLine['kind'], text: string): void {
    const added = String(text)
      .split('\n')
      .map((t) => ({ id: this.nextId++, kind, text: t }));
    this.lines.update((l) => [...l, ...added].slice(-1000)); // cap scrollback
    queueMicrotask(() => this.scrollDown());
    setTimeout(() => this.scrollDown());
  }

  private scrollDown(): void {
    if (this.destroyed) return;
    const el = this.screen().nativeElement;
    el.scrollTop = el.scrollHeight;
  }

  protected onKey(e: KeyboardEvent): void {
    switch (e.key) {
      case 'Enter': {
        if (e.isComposing) return;
        const text = this.draft().trim();
        this.draft.set('');
        this.field().nativeElement.value = '';
        if (!text) return;
        this.push('command', text);
        this.history.push(text);
        if (this.history.length > this.historyLimit()) this.history.shift();
        this.cursor = this.history.length;
        this.command.emit(text);
        break;
      }
      case 'ArrowUp':
        e.preventDefault();
        if (this.cursor === this.history.length) this.stash = this.draft();
        if (this.cursor > 0) this.cursor--;
        this.setDraft(this.history[this.cursor] ?? '');
        break;
      case 'ArrowDown':
        e.preventDefault();
        if (this.cursor < this.history.length) this.cursor++;
        this.setDraft(this.cursor === this.history.length ? this.stash : (this.history[this.cursor] ?? ''));
        break;
      case 'l':
      case 'L':
        if (e.ctrlKey) {
          e.preventDefault();
          this.clear();
        }
        break;
    }
  }

  private setDraft(v: string): void {
    this.draft.set(v);
    this.field().nativeElement.value = v;
  }
}
