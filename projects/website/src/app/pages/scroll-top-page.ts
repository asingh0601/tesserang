import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton, TngScrollTop, TngSelectButton } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

type Demo = 'basic' | 'threshold' | 'behavior' | 'position' | 'label';

@Component({
  imports: [TngScrollTop, TngButton, TngSelectButton, FormsModule, DemoBlock],
  template: `
    <h1>Scroll top</h1>
    <p class="lead">
      A round button that appears once the page is scrolled down and returns it to the top. It is fixed to a corner of the
      window and listens to the window scroll. Scroll this page to see it at the bottom right.
    </p>

    <p class="note">
      Each demo below turns its own button on and the others off, because every <code>tng-scroll-top</code> sits in the same
      corner of the window. Scroll down the page after switching a demo on.
    </p>

    <web-demo title="Usage" [code]="code" [ts]="ts">
      <div class="bar">
        <button tng-button [variant]="active() === 'basic' ? 'solid' : 'outline'" size="sm" [attr.aria-pressed]="active() === 'basic'" (click)="toggle('basic')">
          {{ active() === 'basic' ? 'Button on' : 'Turn button on' }}
        </button>
        <span class="note">It appears after 300 px of scrolling.</span>
      </div>
      @if (active() === 'basic') {
        <tng-scroll-top [threshold]="300" />
      }
    </web-demo>

    <h2>Threshold</h2>
    <p>
      <code>threshold</code> is the scroll distance in pixels before the button shows (default 400). A small value shows it almost
      at once; a large one only on long pages.
    </p>
    <web-demo title="Show after 100, 600 or 1500 px" [code]="thresholdCode" [ts]="thresholdTs">
      <div class="bar">
        <tng-select-button ariaLabel="Threshold in pixels" [(ngModel)]="limit" [options]="limits" [allowEmpty]="false" />
        <button tng-button [variant]="active() === 'threshold' ? 'solid' : 'outline'" size="sm" [attr.aria-pressed]="active() === 'threshold'" (click)="toggle('threshold')">
          {{ active() === 'threshold' ? 'Button on' : 'Turn button on' }}
        </button>
      </div>
      @if (active() === 'threshold') {
        <tng-scroll-top [threshold]="+limit()" />
      }
    </web-demo>

    <h2>Smooth or instant scrolling</h2>
    <p>
      <code>behavior</code> is <code>smooth</code> (default) or <code>auto</code> (instant jump). When the visitor's system asks for
      reduced motion (<code>prefers-reduced-motion: reduce</code>) the button always jumps instantly, whatever you set.
    </p>
    <web-demo title="smooth and auto" [code]="behaviorCode" [ts]="behaviorTs">
      <div class="bar">
        <tng-select-button ariaLabel="Scroll behavior" [(ngModel)]="behavior" [options]="behaviors" [allowEmpty]="false" />
        <button tng-button [variant]="active() === 'behavior' ? 'solid' : 'outline'" size="sm" [attr.aria-pressed]="active() === 'behavior'" (click)="toggle('behavior')">
          {{ active() === 'behavior' ? 'Button on' : 'Turn button on' }}
        </button>
      </div>
      @if (active() === 'behavior') {
        <tng-scroll-top [threshold]="200" [behavior]="behavior()" />
      }
    </web-demo>

    <h2>Position</h2>
    <p><code>position</code> puts the button at the <code>end</code> (right in left-to-right text, the default) or the <code>start</code> of the window.</p>
    <web-demo title="start and end" [code]="positionCode" [ts]="positionTs">
      <div class="bar">
        <tng-select-button ariaLabel="Position" [(ngModel)]="position" [options]="positions" [allowEmpty]="false" />
        <button tng-button [variant]="active() === 'position' ? 'solid' : 'outline'" size="sm" [attr.aria-pressed]="active() === 'position'" (click)="toggle('position')">
          {{ active() === 'position' ? 'Button on' : 'Turn button on' }}
        </button>
      </div>
      @if (active() === 'position') {
        <tng-scroll-top [threshold]="200" [position]="position()" />
      }
    </web-demo>

    <h2>Translated label</h2>
    <p>
      The button shows an arrow icon and has no visible text, so its accessible name comes from <code>ariaLabel</code>
      (default <em>Scroll to top</em>). Set it to the page language.
    </p>
    <web-demo title="Accessible label in another language" [code]="labelCode" [ts]="labelTs">
      <div class="bar">
        <tng-select-button ariaLabel="Label language" [(ngModel)]="lang" [options]="langs" [allowEmpty]="false" />
        <button tng-button [variant]="active() === 'label' ? 'solid' : 'outline'" size="sm" [attr.aria-pressed]="active() === 'label'" (click)="toggle('label')">
          {{ active() === 'label' ? 'Button on' : 'Turn button on' }}
        </button>
      </div>
      @if (active() === 'label') {
        <tng-scroll-top [threshold]="200" [ariaLabel]="labelFor()" />
      }
      <p class="note">Current label: {{ labelFor() }}</p>
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The control is a native <code>button</code>: Tab reaches it, Enter or Space scrolls to the top, and it has a visible focus ring.</li>
      <li>It is only in the DOM while the page is scrolled past the threshold, so it never adds a stop at the top of the page.</li>
      <li>With reduced motion requested the page jumps instead of animating, and the entrance animation is turned off.</li>
    </ul>
    <div class="filler" aria-hidden="true">Spacer so this page is long enough to scroll with the demos closed.</div>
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
