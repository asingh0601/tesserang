import { Component, computed, signal, viewChild } from '@angular/core';
import { TngCopyButton } from 'tesserang';
import { TNG_EMAIL_STARTER_TAGS, TngEmailBuilder, TngEmailDesign, TngEmailExport, tngEmailLint, tngEmailStarterNewsletter, tngEmailToHtml, tngEmailToText } from 'tesserang/messaging';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngEmailBuilder, TngCopyButton, DemoBlock],
  styles: `
    .exp { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; margin-top: 0.75rem; }
    .exp__head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.35rem; font-weight: 600; }
    .exp pre { margin: 0; max-height: 22rem; overflow: auto; padding: 0.75rem; border: 1px solid var(--tng-border); border-radius: 8px; background: var(--tng-surface-raised); font-size: 0.75rem; white-space: pre-wrap; overflow-wrap: anywhere; }
    @media (max-width: 760px) { .exp { grid-template-columns: minmax(0, 1fr); } }
    .row { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; margin: 0.5rem 0; }
  `,
  template: `
    <h1>Email builder</h1>
    <p class="lead">
      A drag-and-drop designer for emails. Drop blocks onto a canvas, edit them in a properties panel and export
      email-client-safe HTML plus a plain-text version. It is UI only: nothing is sent and no request is made.
    </p>

    <web-demo title="Full builder with a starter newsletter" [code]="fullCode" [ts]="fullTs">
      <tng-email-builder #builder [(design)]="design" [mergeTags]="tags" (blockSelect)="selected.set($event?.type ?? 'none')" (exported)="exported.set($event)" />
      <p class="muted">Selected block: <code>{{ selected() }}</code> · {{ design().blocks.length }} top-level blocks · {{ issueCount() }} checks to review</p>
    </web-demo>

    <h2>Blocks</h2>
    <p>
      Heading, text (bold, italic, underline, links, bullet and numbered lists), image, button, divider, spacer, columns
      (2 to 4, stacking on mobile), social icons, a menu row and a footer with an unsubscribe link. Text is stored as
      structured data, never as HTML.
    </p>
    <p>
      <strong>There is no custom HTML block, on purpose.</strong> Pasted HTML is the usual way script, tracking
      pixels and broken markup get into an email, and a stored raw-HTML field cannot be made safe to render again. Every
      value in the design is coerced and escaped on export, URLs are limited to <code>http</code>, <code>https</code>,
      <code>mailto</code>, <code>tel</code> and merge-tag placeholders, and colours and fonts are validated.
    </p>

    <h2>Merge tags</h2>
    <p>
      Pass <code>mergeTags</code> and every text field gets an insert menu. Tags show as chips on the canvas, the export
      keeps the placeholder for your sending system, and the preview swaps in each tag's <code>sample</code>.
    </p>

    <web-demo title="Preview only (read-only)" [code]="readonlyCode" [ts]="readonlyTs">
      <tng-email-builder [design]="design()" [mergeTags]="tags" [readonly]="true" style="--tng-eb-height: 34rem" />
    </web-demo>

    <web-demo title="Export panel" [code]="exportCode" [ts]="exportTs">
      <div class="row">
        <button type="button" class="demo__btn" (click)="refresh()">Export the design above</button>
        <span class="muted">{{ size() }} KB of HTML</span>
      </div>
      <div class="exp">
        <div>
          <div class="exp__head">HTML <tng-copy-button [value]="html()" variant="text" label="Copy HTML" /></div>
          <pre tabindex="0" aria-label="Exported HTML">{{ html() }}</pre>
        </div>
        <div>
          <div class="exp__head">Plain text <tng-copy-button [value]="text()" variant="text" label="Copy text" /></div>
          <pre tabindex="0" aria-label="Exported plain text">{{ text() }}</pre>
        </div>
      </div>
    </web-demo>

    <h2>Exported HTML</h2>
    <ul>
      <li>Table based layout with <code>role="presentation"</code>, inline styles, no flexbox or grid.</li>
      <li>Outlook conditional comments around the body width and around columns.</li>
      <li>A hidden preheader, and a small style block for stacking on narrow screens and for dark mode, kept next to the inlined styles.</li>
      <li>Bulletproof buttons (the padding lives in the table cell), alt text on every image, escaped text and attributes.</li>
      <li>Social icons are exported as coloured text badges, because email clients do not render inline SVG; the editor draws SVG icons.</li>
    </ul>

    <h2>Checks</h2>
    <p>
      The <em>Checks</em> tab warns about missing alt text, images without a width, button text with low contrast, links
      without a valid URL, empty blocks, HTML above 100 KB (Gmail clips it) and a missing footer or unsubscribe link.
      Each entry selects the block. <code>tngEmailLint(design)</code> gives the same list without the editor.
    </p>

    <h2>Preview and dark mode</h2>
    <p>
      Preview renders the real export in a sandboxed frame, at full width or in a 375 px phone, with a simulated dark
      scheme. The editor chrome follows the theme; the email on the canvas stays light on purpose, because it shows
      the colours the design chose.
    </p>

    <h2>Keyboard and accessibility</h2>
    <ul>
      <li>Palette: Tab to an item, Enter or Space adds it after the selected block (or into the selected column).</li>
      <li>Canvas: arrow keys move the selection, Alt+Up and Alt+Down reorder (and leave a column at its edge), Ctrl+D duplicates, Delete removes, Enter moves into the properties panel, Escape in the panel returns to the block. Ctrl+Z and Ctrl+Y undo and redo.</li>
      <li>Dragging uses pointer events; on touch screens use the grip on a selected block, and tap a palette item to add it.</li>
      <li>Every change is announced in a polite live region, and every control has a label. All texts can be replaced with the <code>labels</code> input.</li>
    </ul>
  `,
})
export class EmailBuilderPage {
  private readonly builder = viewChild<TngEmailBuilder>('builder');
  protected readonly tags = TNG_EMAIL_STARTER_TAGS;
  protected readonly design = signal<TngEmailDesign>(tngEmailStarterNewsletter());
  protected readonly selected = signal('none');
  protected readonly exported = signal<TngEmailExport | null>(null);
  protected readonly issueCount = computed(() => tngEmailLint(this.design(), { mergeTags: this.tags }).length);
  protected readonly html = signal('');
  protected readonly text = signal('');
  protected readonly size = computed(() => (this.html().length / 1000).toFixed(1));

  constructor() {
    this.refresh();
  }

  protected refresh(): void {
    const b = this.builder();
    const out = b ? b.exportNow() : { html: tngEmailToHtml(this.design(), { mergeTags: this.tags }), text: tngEmailToText(this.design(), { mergeTags: this.tags }) };
    this.html.set(out.html);
    this.text.set(out.text);
  }

  protected readonly fullCode = `<tng-email-builder
  [(design)]="design"
  [mergeTags]="tags"
  (blockSelect)="selected = $event"
  (exported)="send($event)" />`;
  protected readonly fullTs = `import { TngEmailBuilder, TngEmailDesign, tngEmailStarterNewsletter } from 'tesserang/messaging';

design = signal<TngEmailDesign>(tngEmailStarterNewsletter());
tags = [
  { label: 'First name', value: '{{first_name}}', sample: 'Priya' },
  { label: 'Unsubscribe link', value: '{{unsubscribe_url}}' },
];

send(e: { html: string; text: string }) {
  // hand both to your own sending service; the builder never sends anything
}`;
  protected readonly readonlyCode = `<tng-email-builder [design]="design()" [mergeTags]="tags" [readonly]="true" />`;
  protected readonly readonlyTs = `// Preview only: no palette or panels, with desktop/mobile and light/dark toggles.`;
  protected readonly exportCode = `<button (click)="export()">Export</button>
<pre>{{ '{{ html() }}' }}</pre>
<tng-copy-button [value]="html()" variant="text" label="Copy HTML" />`;
  protected readonly exportTs = `import { tngEmailToHtml, tngEmailToText } from 'tesserang/messaging';

// pure helpers, no component needed (also useful on a server)
html = tngEmailToHtml(design, { mergeTags: tags });
text = tngEmailToText(design, { mergeTags: tags });
// mergeMode: 'sample' replaces tags with their sample values`;
}
