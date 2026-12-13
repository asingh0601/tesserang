import { Component, signal } from '@angular/core';
import { TngAccordion, TngAccordionPanel, TngTab, TngTabs } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngTabs, TngTab, TngAccordion, TngAccordionPanel, DemoBlock],
  template: `
    <h1>Tabs and accordion</h1>
    <p class="lead">Two ways to show one section at a time.</p>

    <h2>Tabs</h2>
    <web-demo title="Basic" [code]="tabsCode">
      <div class="wide">
        <tng-tabs [(value)]="tab">
          <tng-tab value="a" label="Overview"><p>Overview content.</p></tng-tab>
          <tng-tab value="b" label="Activity"><p>Activity content.</p></tng-tab>
          <tng-tab value="c" label="Disabled" [disabled]="true"><p>Never shown.</p></tng-tab>
          <tng-tab value="d" label="Settings"><p>Settings content.</p></tng-tab>
        </tng-tabs>
      </div>
    </web-demo>

    <h2>Accordion</h2>
    <web-demo title="Single" [code]="accCode">
      <div class="wide">
        <tng-accordion [(value)]="open">
          <tng-accordion-panel value="1" header="What is TesseraNG?"><p>An Angular component library.</p></tng-accordion-panel>
          <tng-accordion-panel value="2" header="Is it themeable?"><p>Yes, through --tng-* variables.</p></tng-accordion-panel>
          <tng-accordion-panel value="3" header="Disabled panel" [disabled]="true"><p>Hidden.</p></tng-accordion-panel>
        </tng-accordion>
      </div>
    </web-demo>

    <web-demo title="Multiple" [code]="accMulti">
      <div class="wide">
        <tng-accordion [multiple]="true" [value]="['x']">
          <tng-accordion-panel value="x" header="First"><p>One.</p></tng-accordion-panel>
          <tng-accordion-panel value="y" header="Second"><p>Two.</p></tng-accordion-panel>
        </tng-accordion>
      </div>
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Component</th><th>Input</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>tng-tabs</td><td>value (two way, key of the selected tab)</td><td>first enabled tab</td></tr>
        <tr><td>tng-tab</td><td>value (required), label, disabled</td><td>-</td></tr>
        <tr><td>tng-accordion</td><td>value (two way, array of open keys), multiple</td><td>[], false</td></tr>
        <tr><td>tng-accordion-panel</td><td>value (required), header, disabled</td><td>-</td></tr>
      </tbody>
    </table>
    <p>Outputs: tng-tabs changed; tng-accordion toggled.</p>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .wide { width: 100%; }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; white-space: nowrap; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class TabsPage {
  protected readonly tab = signal<string | number | undefined>('a');
  protected readonly open = signal<(string | number)[]>(['1']);

  protected readonly tabsCode = `<tng-tabs [(value)]="tab">
  <tng-tab value="a" label="Overview"><p>Overview content.</p></tng-tab>
  <tng-tab value="b" label="Activity"><p>Activity content.</p></tng-tab>
  <tng-tab value="c" label="Disabled" [disabled]="true">...</tng-tab>
</tng-tabs>`;
  protected readonly accCode = `<tng-accordion [(value)]="open">
  <tng-accordion-panel value="1" header="What is TesseraNG?">
    <p>An Angular component library.</p>
  </tng-accordion-panel>
  <tng-accordion-panel value="2" header="Is it themeable?">...</tng-accordion-panel>
</tng-accordion>`;
  protected readonly accMulti = `<tng-accordion [multiple]="true" [value]="['x']">
  <tng-accordion-panel value="x" header="First">...</tng-accordion-panel>
  <tng-accordion-panel value="y" header="Second">...</tng-accordion-panel>
</tng-accordion>`;
}
