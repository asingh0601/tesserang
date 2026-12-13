import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton, TngHotkey, TngHotkeyCheatsheet, TngInputText } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './hotkey-page.en.json';

registerEn('hotkey', en);

@Component({
  imports: [TngButton, TngHotkey, TngHotkeyCheatsheet, TngInputText, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'hotkey.title' | t }}</h1>
    <p class="lead" [tHtml]="'hotkey.lead'"></p>

    <h2>{{ 'hotkey.basic.heading' | t }}</h2>
    <web-demo [title]="'hotkey.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <button
        tng-button
        tngHotkey="mod+s"
        description="Save the document"
        group="Document"
        (triggered)="saved.set(saved() + 1)"
      >
        Save
      </button>
      <span class="result" [tHtml]="'hotkey.basic.result'" [tHtmlParams]="{ count: saved(), mod: modKey }"></span>
    </web-demo>

    <web-demo [title]="'hotkey.seq.title' | t" [code]="seqCode" [ts]="seqTs">
      <div class="col">
        <div>
          <span [tHtml]="'hotkey.seq.palette'"></span>
          <span class="tag" tngHotkey="alt+shift+p" description="Open the command palette" group="Navigation" (triggered)="last.set('hotkey.seq.paletteOpened')">palette</span>
        </div>
        <div>
          <span [tHtml]="'hotkey.seq.go'"></span>
          <span class="tag" tngHotkey="g then h" description="Go to home" group="Navigation" (triggered)="last.set('hotkey.seq.wentHome')">home</span>
          <span class="tag" tngHotkey="g then i" description="Go to the inbox" group="Navigation" (triggered)="last.set('hotkey.seq.inboxOpened')">inbox</span>
        </div>
        <div class="result">{{ 'hotkey.seq.last' | t: { value: last() ? (last() | t) : ('hotkey.noneYet' | t) } }}</div>
      </div>
    </web-demo>

    <h2>{{ 'hotkey.scope.heading' | t }}</h2>
    <p [tHtml]="'hotkey.scope.intro'"></p>
    <web-demo [title]="'hotkey.scope.title' | t" [code]="scopeCode" [ts]="scopeTs">
      <div class="panel" tabindex="0" aria-label="Notes panel" tngHotkey="e" scope="element" description="Edit the focused notes panel" group="Notes" (triggered)="editing.set(!editing())">
        <strong>Notes panel</strong>
        <span [tHtml]="'hotkey.scope.panelHint'"></span>
        <span class="result">{{ 'hotkey.scope.editing' | t: { value: (editing() ? 'hotkey.scope.on' : 'hotkey.scope.off') | t } }}</span>
        <input
          tngInputText
          [placeholder]="'hotkey.scope.placeholder' | t"
          [attr.aria-label]="'hotkey.scope.note' | t"
          [(ngModel)]="note"
          tngHotkey="ctrl+enter"
          allowInInputs
          description="Send the note"
          group="Notes"
          (triggered)="sent.set(note); sentEmpty.set(!note); note = ''"
        />
        <span class="result">{{ 'hotkey.scope.sent' | t: { value: sentEmpty() ? ('hotkey.scope.empty' | t) : (sent() || ('hotkey.scope.nothingYet' | t)) } }}</span>
      </div>
    </web-demo>

    <h2>{{ 'hotkey.sheet.heading' | t }}</h2>
    <p [tHtml]="'hotkey.sheet.intro'"></p>
    <web-demo [title]="'hotkey.sheet.title' | t" [code]="sheetCode" [ts]="sheetTs">
      <button tng-button variant="outline" (click)="sheet.set(true)">{{ 'hotkey.sheet.show' | t }}</button>
      <span class="result" [tHtml]="'hotkey.sheet.orPress'"></span>
      <tng-hotkey-cheatsheet [(visible)]="sheet" />
    </web-demo>

    <h2>{{ 'hotkey.syntax.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'hotkey.syntax.mod'"></li>
      <li [tHtml]="'hotkey.syntax.layout'"></li>
      <li [tHtml]="'hotkey.syntax.names'"></li>
      <li [tHtml]="'hotkey.syntax.sequence'"></li>
      <li [tHtml]="'hotkey.syntax.shift'"></li>
      <li [tHtml]="'hotkey.syntax.conflicts'"></li>
      <li [tHtml]="'hotkey.syntax.service'"></li>
    </ul>

    <h2>{{ 'hotkey.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'hotkey.a11y.extra'"></li>
      <li [tHtml]="'hotkey.a11y.single'"></li>
      <li [tHtml]="'hotkey.a11y.dialog'"></li>
      <li [tHtml]="'hotkey.a11y.text'"></li>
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
  protected readonly sentEmpty = signal(false);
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
