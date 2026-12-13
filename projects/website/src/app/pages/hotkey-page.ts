import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton, TngHotkey, TngHotkeyCheatsheet, TngInputText } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngButton, TngHotkey, TngHotkeyCheatsheet, TngInputText, FormsModule, DemoBlock],
  template: `
    <h1>Hotkeys</h1>
    <p class="lead">
      <code>tngHotkey</code> runs code when a keyboard shortcut is pressed; <code>tng-hotkey-cheatsheet</code> lists every shortcut
      that has a description. One document listener serves all of them. Press <kbd>?</kbd> anywhere on this page to see the list
      of the shortcuts used in the demos below.
    </p>

    <h2>A shortcut on any element</h2>
    <web-demo title="Save with Ctrl+S or Cmd+S" [code]="basicCode" [ts]="basicTs">
      <button
        tng-button
        tngHotkey="mod+s"
        description="Save the document"
        group="Document"
        (triggered)="saved.set(saved() + 1)"
      >
        Save
      </button>
      <span class="result">Saved {{ saved() }} times. Try <kbd>{{ modKey }}</kbd>+<kbd>S</kbd>; the browser's own save dialog is suppressed.</span>
    </web-demo>

    <web-demo title="Several modifiers and a sequence" [code]="seqCode" [ts]="seqTs">
      <div class="col">
        <div>
          <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> opens the palette.
          <span class="tag" tngHotkey="alt+shift+p" description="Open the command palette" group="Navigation" (triggered)="last.set('Palette opened')">palette</span>
        </div>
        <div>
          <kbd>g</kbd> then <kbd>h</kbd> goes home, <kbd>g</kbd> then <kbd>i</kbd> opens the inbox. Press the second key within a second.
          <span class="tag" tngHotkey="g then h" description="Go to home" group="Navigation" (triggered)="last.set('Went home')">home</span>
          <span class="tag" tngHotkey="g then i" description="Go to the inbox" group="Navigation" (triggered)="last.set('Inbox opened')">inbox</span>
        </div>
        <div class="result">Last action: {{ last() || 'none yet' }}</div>
      </div>
    </web-demo>

    <h2>Scope and text fields</h2>
    <p>
      By default a shortcut is global but ignored while the user types in an input, textarea, select or editable element, so a single
      letter never steals typing. <code>allowInInputs</code> lifts that for one shortcut; <code>scope="element"</code> limits a
      shortcut to key presses that happen inside the element it is on.
    </p>
    <web-demo title="Element scope and allowInInputs" [code]="scopeCode" [ts]="scopeTs">
      <div class="panel" tabindex="0" aria-label="Notes panel" tngHotkey="e" scope="element" description="Edit the focused notes panel" group="Notes" (triggered)="editing.set(!editing())">
        <strong>Notes panel</strong>
        <span>Focus this panel and press <kbd>E</kbd>. It does nothing when the focus is elsewhere.</span>
        <span class="result">Editing: {{ editing() ? 'on' : 'off' }}</span>
        <input
          tngInputText
          placeholder="Type here, then press Ctrl+Enter"
          aria-label="Note"
          [(ngModel)]="note"
          tngHotkey="ctrl+enter"
          allowInInputs
          description="Send the note"
          group="Notes"
          (triggered)="sent.set(note || '(empty)'); note = ''"
        />
        <span class="result">Sent: {{ sent() || 'nothing yet' }}</span>
      </div>
    </web-demo>

    <h2>The cheat sheet</h2>
    <p>
      Place one <code>tng-hotkey-cheatsheet</code> in your app shell. It opens with <kbd>?</kbd> (change it with
      <code>trigger</code>, or set it to an empty string and open it from a button with <code>[(visible)]</code>), lists the
      shortcuts that have a <code>description</code>, grouped by <code>group</code>, with the platform's symbols
      (<kbd>⌘</kbd> <kbd>⇧</kbd> <kbd>⌥</kbd> on Apple devices, <kbd>Ctrl</kbd> <kbd>Shift</kbd> <kbd>Alt</kbd> elsewhere).
    </p>
    <web-demo title="Open it from a button or with the question mark" [code]="sheetCode" [ts]="sheetTs">
      <button tng-button variant="outline" (click)="sheet.set(true)">Show shortcuts</button>
      <span class="result">or press <kbd>?</kbd></span>
      <tng-hotkey-cheatsheet [(visible)]="sheet" />
    </web-demo>

    <h2>Combo syntax</h2>
    <ul>
      <li><code>mod</code> is <kbd>⌘</kbd> on Apple devices and <kbd>Ctrl</kbd> elsewhere; <code>ctrl</code>, <code>meta</code>/<code>cmd</code>, <code>alt</code>/<code>option</code> and <code>shift</code> are literal.</li>
      <li>Keys are matched on what the key types (<code>event.key</code>), so shortcuts follow the user's layout (Dvorak, AZERTY). When the layout does not produce a Latin letter (Cyrillic, or Option on a Mac), the physical key (<code>event.code</code>) is used.</li>
      <li>Names: <code>enter</code>, <code>escape</code>/<code>esc</code>, <code>space</code>, <code>tab</code>, <code>arrowup</code>/<code>up</code>, <code>backspace</code>, <code>delete</code>, <code>f1</code> to <code>f12</code>, <code>plus</code> or <code>ctrl++</code> for the plus key.</li>
      <li>A sequence is steps joined by <code>then</code>: <code>g then h</code>. The next key has to come within one second; any other key cancels it.</li>
      <li>Shift is ignored for punctuation such as <code>?</code>, because some layouts need it and some do not.</li>
      <li>Two shortcuts that can fire on the same key press (or one is the start of a sequence of the other) log one warning in development. Nothing is logged in production.</li>
      <li>For code, inject <code>TngHotkeyService</code>: <code>register(combo, handler, options)</code> returns an unregister function and <code>shortcuts()</code> is a signal of everything registered.</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>Shortcuts are an extra: every action should stay reachable with the mouse and the Tab key. Put a shortcut on the control that performs the action, so a screen reader user finds the same thing.</li>
      <li>Single key shortcuts (<kbd>?</kbd>, <kbd>E</kbd>) are off while a text field has focus, which keeps typing and speech input safe. Consider letting users turn them off (WCAG 2.1.4) by binding <code>disabled</code> to a setting.</li>
      <li>The cheat sheet is a dialog: focus is trapped, <kbd>Esc</kbd> or the close button closes it and focus returns to where it was. Each shortcut is a row with its key caps in <code>kbd</code> elements.</li>
      <li>All visible text (<code>header</code>, <code>emptyText</code>, <code>defaultGroup</code>, <code>thenLabel</code>, <code>triggerDescription</code>, <code>closeLabel</code>) is an input so you can translate it.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .result { color: var(--tng-text-muted); font-size: 0.875rem; }
    .col { display: flex; flex-direction: column; gap: 0.9rem; width: 100%; }
    .tag { margin-left: 0.4rem; padding: 0.1rem 0.5rem; border-radius: 999px; background: var(--tng-surface-raised); border: 1px solid var(--tng-border); font-size: 0.75rem; color: var(--tng-text-muted); }
    .panel { display: flex; flex-direction: column; gap: 0.6rem; width: min(100%, 26rem); padding: 1rem; border: 1px solid var(--tng-border); border-radius: 12px; background: var(--tng-surface); }
    .panel:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    kbd { padding: 0.05rem 0.35rem; border: 1px solid var(--tng-border-strong); border-bottom-width: 2px; border-radius: 5px; background: var(--tng-surface-raised); font: inherit; font-size: 0.8em; }
  `,
})
export class HotkeyPage {
  protected readonly saved = signal(0);
  protected readonly last = signal('');
  protected readonly editing = signal(false);
  protected readonly sent = signal('');
  protected readonly sheet = signal(false);
  protected note = '';
  protected readonly modKey = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform) ? '⌘' : 'Ctrl';

  protected readonly basicCode = `<button
  tng-button
  tngHotkey="mod+s"
  description="Save the document"
  group="Document"
  (triggered)="save()"
>Save</button>`;
  protected readonly basicTs = `saved = signal(0);
save() { this.saved.update((n) => n + 1); }`;

  protected readonly seqCode = `<span tngHotkey="alt+shift+p" description="Open the command palette" group="Navigation" (triggered)="palette()"></span>
<span tngHotkey="g then h" description="Go to home" group="Navigation" (triggered)="go('/')"></span>
<span tngHotkey="g then i" description="Go to the inbox" group="Navigation" (triggered)="go('/inbox')"></span>`;
  protected readonly seqTs = `// the directive can sit on any element, even one that is never shown
go(url: string) { this.router.navigateByUrl(url); }`;

  protected readonly scopeCode = `<div tabindex="0" tngHotkey="e" scope="element" description="Edit the focused panel" (triggered)="toggleEdit()">
  <input tngInputText [(ngModel)]="note"
    tngHotkey="ctrl+enter" allowInInputs description="Send the note" (triggered)="send()" />
</div>`;
  protected readonly scopeTs = `note = '';
send() { this.api.post(this.note); this.note = ''; }`;

  protected readonly sheetCode = `<tng-hotkey-cheatsheet [(visible)]="sheet" />
<button tng-button (click)="sheet.set(true)">Show shortcuts</button>`;
  protected readonly sheetTs = `sheet = signal(false);
// <tng-hotkey-cheatsheet trigger="" /> turns the question mark off.
// Register shortcuts in code too:
private hotkeys = inject(TngHotkeyService);
constructor() {
  const off = this.hotkeys.register('mod+k', () => this.search(), { description: 'Search', group: 'Navigation' });
  inject(DestroyRef).onDestroy(off);
}`;
}
