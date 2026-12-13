import { Component } from '@angular/core';
import { TngButton, TngStyleClass } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './style-class-page.en.json';

registerEn('style-class', en);

@Component({
  imports: [TngStyleClass, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'style-class.title' | t }}</h1>
    <p class="lead">{{ 'style-class.lead' | t }}</p>

    <web-demo [title]="'style-class.demos.toggle.title' | t" [code]="toggleCode">
      <div class="stack">
        <button tng-button variant="outline" tngStyleClass selector="@next" toggleClass="sc-highlight">{{ 'style-class.demos.toggle.button' | t }}</button>
        <div class="sc-box" [tHtml]="'style-class.demos.toggle.box'"></div>
      </div>
    </web-demo>

    <web-demo [title]="'style-class.demos.animation.title' | t" [code]="animCode">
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
          {{ 'style-class.demos.animation.button' | t }}
        </button>
        <div class="sc-box sc-visible">
          {{ 'style-class.demos.animation.box' | t }}
        </div>
      </div>
    </web-demo>

    <web-demo [title]="'style-class.demos.outside.title' | t" [code]="outsideCode">
      <div class="stack">
        <button tng-button tngStyleClass selector="@next" toggleClass="sc-show" hideOnOutsideClick>{{ 'style-class.demos.outside.button' | t }}</button>
        <div class="sc-pop">{{ 'style-class.demos.outside.panel' | t }}</div>
      </div>
    </web-demo>

    <web-demo [title]="'style-class.demos.targets.title' | t" [code]="targetsCode">
      <div class="stack">
        <div class="sc-box">
          <button tng-button variant="text" tngStyleClass selector="@parent" toggleClass="sc-highlight">&#64;parent</button>
          <button tng-button variant="text" tngStyleClass selector="#sc-by-id" toggleClass="sc-highlight">{{ 'style-class.demos.targets.selector' | t }}</button>
        </div>
        <div id="sc-by-id" class="sc-box" [tHtml]="'style-class.demos.targets.byId'"></div>
      </div>
    </web-demo>

    <h2>{{ 'style-class.selectors.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'style-class.selectors.relative'"></li>
      <li>{{ 'style-class.selectors.css' | t }}</li>
      <li [tHtml]="'style-class.selectors.target'"></li>
    </ul>

    <h2>{{ 'style-class.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'style-class.a11y.classes'"></li>
      <li [tHtml]="'style-class.a11y.button'"></li>
      <li [tHtml]="'style-class.a11y.motion'"></li>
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
