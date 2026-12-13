import { Component } from '@angular/core';
import { TngButton, TngStyleClass } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngStyleClass, TngButton, DemoBlock],
  template: `
    <h1>Style class</h1>
    <p class="lead">
      A declarative class toggle. On a click (or another event) a directive adds, removes or toggles CSS classes on a
      target element, with optional enter and leave classes and animation hooks. No component code needed.
    </p>

    <web-demo title="Toggle a class on the next element" [code]="toggleCode">
      <div class="stack">
        <button tng-button variant="outline" tngStyleClass selector="@next" toggleClass="sc-highlight">Toggle highlight</button>
        <div class="sc-box">This box gains and loses <code>sc-highlight</code>.</div>
      </div>
    </web-demo>

    <web-demo title="Enter and leave with animation" [code]="animCode">
      <div class="stack">
        <button
          tng-button
          tngStyleClass
          selector="@next"
          enterClass="sc-visible"
          leaveClass="sc-hidden"
          enterActiveClass="sc-fade-in"
          leaveActiveClass="sc-fade-out"
          [initiallyShown]="true"
        >
          Show or hide
        </button>
        <div class="sc-box sc-visible">
          Fades in and out. With reduced motion preferred it switches instantly.
        </div>
      </div>
    </web-demo>

    <web-demo title="Hide on outside click" [code]="outsideCode">
      <div class="stack">
        <button tng-button tngStyleClass selector="@next" toggleClass="sc-show" hideOnOutsideClick>Open panel</button>
        <div class="sc-pop">Click anywhere outside this panel and its button to close it.</div>
      </div>
    </web-demo>

    <web-demo title="Other targets" [code]="targetsCode">
      <div class="stack">
        <div class="sc-box">
          <button tng-button variant="text" tngStyleClass selector="@parent" toggleClass="sc-highlight">&#64;parent</button>
          <button tng-button variant="text" tngStyleClass selector="#sc-by-id" toggleClass="sc-highlight">CSS selector</button>
        </div>
        <div id="sc-by-id" class="sc-box">Target with id <code>sc-by-id</code></div>
      </div>
    </web-demo>

    <h2>Selector values</h2>
    <ul>
      <li><code>&#64;next</code> (default), <code>&#64;prev</code>, <code>&#64;parent</code>, <code>&#64;grandparent</code> and <code>&#64;self</code> are resolved relative to the element carrying the directive.</li>
      <li>Anything else is a CSS selector looked up in the document. An invalid selector does nothing instead of throwing.</li>
      <li>Set <code>[target]</code> to an element or <code>ElementRef</code> to skip the lookup.</li>
    </ul>

    <h2>Accessibility</h2>
    <ul>
      <li>The directive only changes classes. When the target shows or hides content, also set <code>aria-expanded</code> and <code>aria-controls</code> on the trigger yourself, or prefer a real disclosure component such as accordion.</li>
      <li>Use a native <code>&lt;button&gt;</code> as the trigger so Enter and Space work. A link or submit button used as trigger has its default action prevented.</li>
      <li>Animation classes are skipped when <code>prefers-reduced-motion: reduce</code> is set.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .stack { display: grid; gap: 0.75rem; justify-items: start; width: 100%; }
    .sc-box {
      box-sizing: border-box;
      width: min(100%, 26rem);
      padding: 0.75rem 1rem;
      border: 1px solid var(--tng-border);
      border-radius: var(--tng-radius);
      background: var(--tng-surface);
      transition: background-color 160ms ease, border-color 160ms ease;
    }
    .sc-box.sc-highlight {
      border-color: var(--tng-primary);
      background: color-mix(in srgb, var(--tng-primary) 14%, var(--tng-surface));
    }
    .sc-box.sc-hidden { display: none; }
    .sc-fade-in { animation: sc-in 220ms ease-out; }
    .sc-fade-out { animation: sc-out 200ms ease-in forwards; }
    .sc-pop {
      display: none;
      box-sizing: border-box;
      width: min(100%, 26rem);
      padding: 0.75rem 1rem;
      border: 1px solid var(--tng-border);
      border-radius: var(--tng-radius);
      background: var(--tng-surface-raised);
    }
    .sc-pop.sc-show { display: block; }
    @keyframes sc-in { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
    @keyframes sc-out { from { opacity: 1; } to { opacity: 0; transform: translateY(-6px); } }
  `,
})
export class StyleClassPage {
  protected readonly toggleCode = `<button tng-button tngStyleClass selector="@next" toggleClass="highlight">Toggle highlight</button>
<div class="box">This box gains and loses "highlight".</div>`;
  protected readonly animCode = `<button tngStyleClass selector="@next"
  enterClass="visible" leaveClass="hidden"
  enterActiveClass="fade-in" leaveActiveClass="fade-out"
  [initiallyShown]="true">Show or hide</button>
<div class="box visible">...</div>

/* styles */
.hidden { display: none; }
.fade-in { animation: in 220ms ease-out; }
.fade-out { animation: out 200ms ease-in forwards; }`;
  protected readonly outsideCode = `<button tngStyleClass selector="@next" toggleClass="show" hideOnOutsideClick>Open panel</button>
<div class="panel">Click anywhere outside to close.</div>`;
  protected readonly targetsCode = `<div class="box">
  <button tngStyleClass selector="@parent" toggleClass="highlight">@parent</button>
  <button tngStyleClass selector="#by-id" toggleClass="highlight">CSS selector</button>
</div>
<div id="by-id" class="box">Target with id by-id</div>`;
}
