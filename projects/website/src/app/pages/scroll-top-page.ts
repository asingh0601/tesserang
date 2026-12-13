import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton, TngScrollTop, TngSelectButton } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './scroll-top-page.en.json';

registerEn('scroll-top', en);

type Demo = 'basic' | 'threshold' | 'behavior' | 'position' | 'label';

@Component({
  imports: [TngScrollTop, TngButton, TngSelectButton, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'scroll-top.title' | t }}</h1>
    <p class="lead">{{ 'scroll-top.lead' | t }}</p>

    <p class="note" [tHtml]="'scroll-top.note'"></p>

    <web-demo [title]="'scroll-top.usage.title' | t" [code]="code" [ts]="ts">
      <div class="bar">
        <button tng-button [variant]="active() === 'basic' ? 'solid' : 'outline'" size="sm" [attr.aria-pressed]="active() === 'basic'" (click)="toggle('basic')">
          {{ active() === 'basic' ? ('scroll-top.buttonOn' | t) : ('scroll-top.turnOn' | t) }}
        </button>
        <span class="note">{{ 'scroll-top.usage.appears' | t }}</span>
      </div>
      @if (active() === 'basic') {
        <tng-scroll-top [threshold]="300" />
      }
    </web-demo>

    <h2>{{ 'scroll-top.threshold.heading' | t }}</h2>
    <p [tHtml]="'scroll-top.threshold.intro'"></p>
    <web-demo [title]="'scroll-top.threshold.title' | t" [code]="thresholdCode" [ts]="thresholdTs">
      <div class="bar">
        <tng-select-button [ariaLabel]="'scroll-top.threshold.ariaLabel' | t" [(ngModel)]="limit" [options]="limits" [allowEmpty]="false" />
        <button tng-button [variant]="active() === 'threshold' ? 'solid' : 'outline'" size="sm" [attr.aria-pressed]="active() === 'threshold'" (click)="toggle('threshold')">
          {{ active() === 'threshold' ? ('scroll-top.buttonOn' | t) : ('scroll-top.turnOn' | t) }}
        </button>
      </div>
      @if (active() === 'threshold') {
        <tng-scroll-top [threshold]="+limit()" />
      }
    </web-demo>

    <h2>{{ 'scroll-top.behavior.heading' | t }}</h2>
    <p [tHtml]="'scroll-top.behavior.intro'"></p>
    <web-demo [title]="'scroll-top.behavior.title' | t" [code]="behaviorCode" [ts]="behaviorTs">
      <div class="bar">
        <tng-select-button [ariaLabel]="'scroll-top.behavior.ariaLabel' | t" [(ngModel)]="behavior" [options]="behaviors" [allowEmpty]="false" />
        <button tng-button [variant]="active() === 'behavior' ? 'solid' : 'outline'" size="sm" [attr.aria-pressed]="active() === 'behavior'" (click)="toggle('behavior')">
          {{ active() === 'behavior' ? ('scroll-top.buttonOn' | t) : ('scroll-top.turnOn' | t) }}
        </button>
      </div>
      @if (active() === 'behavior') {
        <tng-scroll-top [threshold]="200" [behavior]="behavior()" />
      }
    </web-demo>

    <h2>{{ 'scroll-top.position.heading' | t }}</h2>
    <p [tHtml]="'scroll-top.position.intro'"></p>
    <web-demo [title]="'scroll-top.position.title' | t" [code]="positionCode" [ts]="positionTs">
      <div class="bar">
        <tng-select-button [ariaLabel]="'scroll-top.position.ariaLabel' | t" [(ngModel)]="position" [options]="positions" [allowEmpty]="false" />
        <button tng-button [variant]="active() === 'position' ? 'solid' : 'outline'" size="sm" [attr.aria-pressed]="active() === 'position'" (click)="toggle('position')">
          {{ active() === 'position' ? ('scroll-top.buttonOn' | t) : ('scroll-top.turnOn' | t) }}
        </button>
      </div>
      @if (active() === 'position') {
        <tng-scroll-top [threshold]="200" [position]="position()" />
      }
    </web-demo>

    <h2>{{ 'scroll-top.label.heading' | t }}</h2>
    <p [tHtml]="'scroll-top.label.intro'"></p>
    <web-demo [title]="'scroll-top.label.title' | t" [code]="labelCode" [ts]="labelTs">
      <div class="bar">
        <tng-select-button [ariaLabel]="'scroll-top.label.ariaLabel' | t" [(ngModel)]="lang" [options]="langs" [allowEmpty]="false" />
        <button tng-button [variant]="active() === 'label' ? 'solid' : 'outline'" size="sm" [attr.aria-pressed]="active() === 'label'" (click)="toggle('label')">
          {{ active() === 'label' ? ('scroll-top.buttonOn' | t) : ('scroll-top.turnOn' | t) }}
        </button>
      </div>
      @if (active() === 'label') {
        <tng-scroll-top [threshold]="200" [ariaLabel]="labelFor()" />
      }
      <p class="note">{{ 'scroll-top.label.current' | t: { label: labelFor() } }}</p>
    </web-demo>

    <h2>{{ 'scroll-top.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'scroll-top.a11y.native'"></li>
      <li>{{ 'scroll-top.a11y.dom' | t }}</li>
      <li>{{ 'scroll-top.a11y.motion' | t }}</li>
    </ul>
    <div class="filler" aria-hidden="true">{{ 'scroll-top.filler' | t }}</div>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .note { margin: 0; color: var(--tng-text-muted); font-size: 0.9rem; }
    .bar { min-width: 0; display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
    .filler { height: 60vh; margin-top: 1rem; border: 1px dashed var(--tng-border); border-radius: var(--tng-radius); display: grid; place-items: center; color: var(--tng-text-muted); text-align: center; padding: 1rem; }
  `,
})
export class ScrollTopPage {
  protected readonly active = signal<Demo | null>('basic');
  protected toggle(d: Demo): void {
    this.active.update((a) => (a === d ? null : d));
  }

  protected readonly limits = ['100', '600', '1500'];
  protected readonly limit = signal('600');
  protected readonly behaviors: ('smooth' | 'auto')[] = ['smooth', 'auto'];
  protected readonly behavior = signal<'smooth' | 'auto'>('smooth');
  protected readonly positions: ('start' | 'end')[] = ['end', 'start'];
  protected readonly position = signal<'start' | 'end'>('start');
  protected readonly langs = ['English', 'Deutsch', 'Espanol'];
  protected readonly lang = signal('Deutsch');
  protected labelFor(): string {
    const l = this.lang();
    return l === 'Deutsch' ? 'Nach oben scrollen' : l === 'Espanol' ? 'Volver arriba' : 'Scroll to top';
  }

  protected readonly code = `<tng-scroll-top [threshold]="300" />`;
  protected readonly ts = `import { TngScrollTop } from 'tesserang';

@Component({
  imports: [TngScrollTop],
  template: \`<tng-scroll-top [threshold]="300" />\`,
})
export class Layout {}
// place it once, for example in the app shell`;
  protected readonly thresholdCode = `<tng-scroll-top [threshold]="600" />`;
  protected readonly thresholdTs = `limit = 600; // pixels scrolled before the button appears (default 400)`;
  protected readonly behaviorCode = `<tng-scroll-top behavior="smooth" />
<tng-scroll-top behavior="auto" />   <!-- instant jump -->`;
  protected readonly behaviorTs = `// with prefers-reduced-motion: reduce the jump is always instant
behavior = signal<'smooth' | 'auto'>('smooth');`;
  protected readonly positionCode = `<tng-scroll-top position="start" />
<tng-scroll-top position="end" />   <!-- default -->`;
  protected readonly positionTs = `position = signal<'start' | 'end'>('start');`;
  protected readonly labelCode = `<tng-scroll-top ariaLabel="Nach oben scrollen" [threshold]="200" />`;
  protected readonly labelTs = `// ariaLabel is the only text of the button; default 'Scroll to top'
label = 'Nach oben scrollen';`;
}
