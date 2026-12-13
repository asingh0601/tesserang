import { Component, signal } from '@angular/core';
import { TngCopyButton, TngInputText } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngCopyButton, TngInputText, DemoBlock],
  template: `
    <h1>Copy button</h1>
    <p class="lead">
      <code>tng-copy-button</code> copies text to the clipboard and tells the user it worked: the icon turns into a check mark,
      the label changes and a live region announces it. It uses <code>navigator.clipboard</code> and a hidden textarea where that is
      not allowed (plain HTTP pages, older browsers). This site's code listings, install notes and API import lines use it.
    </p>

    <h2>Variants</h2>
    <web-demo title="Icon button and text button" [code]="variantCode" [ts]="variantTs">
      <tng-copy-button value="npm install tesserang" />
      <tng-copy-button variant="text" value="npm install tesserang" />
      <tng-copy-button variant="text" value="npm install tesserang" label="Copy command" [showIcon]="false" />
    </web-demo>

    <web-demo title="Next to the text it copies" [code]="inlineCode" [ts]="inlineTs">
      <div class="field">
        <input tngInputText readonly aria-label="Invite link" [value]="link" />
        <tng-copy-button [value]="link" label="Copy invite link" copiedLabel="Link copied" (copied)="note.set('Copied ' + $event.length + ' characters')" />
      </div>
      <span class="result">{{ note() }}</span>
    </web-demo>

    <h2>A value computed when it is pressed</h2>
    <p>
      Pass a function when the text is only known at click time (the current selection, a shareable URL, data fetched on demand).
      It may return a promise; if it throws or rejects the button shows the error state and emits <code>failed</code>.
    </p>
    <web-demo title="Value function and failure" [code]="fnCode" [ts]="fnTs">
      <tng-copy-button variant="text" [value]="stamp" label="Copy timestamp" copiedLabel="Copied" />
      <tng-copy-button variant="text" [value]="broken" label="Copy (fails)" errorLabel="Could not copy" (failed)="failed.set(true)" />
      <span class="result">{{ failed() ? 'failed was emitted' : '' }}</span>
    </web-demo>

    <h2>Translating and timing</h2>
    <web-demo title="Labels as inputs and a longer confirmation" [code]="i18nCode" [ts]="i18nTs">
      <tng-copy-button variant="text" value="IBAN DE89 3704 0044 0532 0130 00" label="Copiar" copiedLabel="Copiado" errorLabel="Error al copiar" [timeout]="4000" />
      <tng-copy-button variant="text" value="nothing" label="Disabled" disabled />
    </web-demo>

    <h2>Styling</h2>
    <p>
      The button reads <code>--tng-copy-fg</code>, <code>--tng-copy-bg</code>, <code>--tng-copy-border</code>,
      <code>--tng-copy-hover-bg</code>, <code>--tng-copy-hover-fg</code>, <code>--tng-copy-height</code>, <code>--tng-copy-radius</code>
      and <code>--tng-copy-font-size</code>. Set them on the element or on any parent. Colours follow the light and dark theme.
    </p>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>A real <code>button</code>: <kbd>Tab</kbd> focuses it with a visible ring, <kbd>Enter</kbd> and <kbd>Space</kbd> press it.</li>
      <li>The icon variant has no visible text, so the current label is its accessible name and tooltip. The text variant uses its visible label; give <code>ariaLabel</code> a longer name when several buttons say "Copy" on one page.</li>
      <li>The result is announced through a polite live region (the confirmation label, or the error label) and cleared when the button returns to idle after <code>timeout</code> ms.</li>
      <li>Colour is not the only signal: the icon and the label change as well.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .result { color: var(--tng-text-muted); font-size: 0.875rem; }
    .field { display: flex; align-items: center; gap: 0.5rem; width: min(100%, 28rem); }
    .field input { flex: 1; min-width: 0; }
    kbd { padding: 0.05rem 0.35rem; border: 1px solid var(--tng-border-strong); border-bottom-width: 2px; border-radius: 5px; background: var(--tng-surface-raised); font: inherit; font-size: 0.8em; }
  `,
})
export class CopyButtonPage {
  protected readonly link = 'https://example.com/invite/9f3a-77c2-b10e';
  protected readonly note = signal('');
  protected readonly failed = signal(false);
  protected readonly stamp = () => new Date().toISOString();
  protected readonly broken = () => {
    throw new Error('nothing to copy');
  };

  protected readonly variantCode = `<tng-copy-button value="npm install tesserang" />
<tng-copy-button variant="text" value="npm install tesserang" />
<tng-copy-button variant="text" value="npm install tesserang" label="Copy command" [showIcon]="false" />`;
  protected readonly variantTs = `// imports: [TngCopyButton]`;

  protected readonly inlineCode = `<input tngInputText readonly [value]="link" aria-label="Invite link" />
<tng-copy-button [value]="link" label="Copy invite link" copiedLabel="Link copied" (copied)="onCopied($event)" />`;
  protected readonly inlineTs = `link = 'https://example.com/invite/9f3a-77c2-b10e';
onCopied(text: string) { this.analytics.track('invite_copied', text.length); }`;

  protected readonly fnCode = `<tng-copy-button variant="text" [value]="stamp" label="Copy timestamp" />
<tng-copy-button variant="text" [value]="broken" errorLabel="Could not copy" (failed)="onFailed()" />`;
  protected readonly fnTs = `stamp = () => new Date().toISOString();
// may also be async: () => fetch('/api/token').then((r) => r.text())
broken = () => { throw new Error('nothing to copy'); };`;

  protected readonly i18nCode = `<tng-copy-button variant="text" value="IBAN DE89 3704 0044 0532 0130 00"
  label="Copiar" copiedLabel="Copiado" errorLabel="Error al copiar" [timeout]="4000" />
<tng-copy-button variant="text" value="nothing" label="Disabled" disabled />`;
  protected readonly i18nTs = `// every text is an input, so it can come from your translation service`;
}
