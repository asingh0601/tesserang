import { Component } from '@angular/core';
import { TngScrollTop } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngScrollTop, DemoBlock],
  template: `
    <h1>Scroll top</h1>
    <p class="lead">A round button that appears once the page is scrolled down and returns it to the top. Scroll this page to see it at the bottom right.</p>

    <web-demo title="Usage" [code]="code">
      <p class="note">The button is live on this page after 300 px of scrolling.</p>
      <tng-scroll-top [threshold]="300" />
    </web-demo>

    <h2>API</h2>
    <table>
      <thead><tr><th>Input</th><th>Type</th><th>Default</th></tr></thead>
      <tbody>
        <tr><td>threshold</td><td>number (px scrolled before it shows)</td><td>400</td></tr>
        <tr><td>behavior</td><td>'smooth' | 'auto' (reduced motion always uses auto)</td><td>'smooth'</td></tr>
        <tr><td>position</td><td>'start' | 'end'</td><td>'end'</td></tr>
        <tr><td>ariaLabel</td><td>string</td><td>'Scroll to top'</td></tr>
      </tbody>
    </table>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .note { margin: 0; color: var(--tng-text-muted); }
    table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; }
    th, td { padding: 0.55rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; white-space: nowrap; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; }
  `,
})
export class ScrollTopPage {
  protected readonly code = `<tng-scroll-top [threshold]="300" />`;
}
