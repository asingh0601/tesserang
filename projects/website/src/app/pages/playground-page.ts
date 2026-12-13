import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AsyncPipe, CurrencyPipe, DatePipe, DecimalPipe, JsonPipe, KeyValuePipe, LowerCasePipe, NgClass, NgStyle, NgTemplateOutlet, PercentPipe, SlicePipe, TitleCasePipe, UpperCasePipe } from '@angular/common';
import * as ng from '@angular/core';
import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  createComponent,
  createEnvironmentInjector,
  DestroyRef,
  EnvironmentInjector,
  ErrorHandler,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
  ComponentRef,
} from '@angular/core';
import * as forms from '@angular/forms';
import { TNG_NAMES } from './playground-names.generated';
import { TngButton } from 'tesserang';
import { TngCodeEditor } from 'tesserang/editors';
import { API } from '../shared/api.generated';
import { importLines } from '../shared/selectors.generated';
import { SELECTOR_CLASSES } from '../shared/selectors.generated';
import { createClassCompleter, createTemplateCompleter } from './playground-complete';
import { classesUsed } from '../shared/ts-snippet';
import { PLAYGROUND_STARTERS, PlaygroundStarter } from './playground-starters';

const MAX_SHARED = 20000;

const UNLOCKED_NAMES = /^[A-Za-z_$][\w$]*$/;

/** Live editor: an HTML template and a class body become a standalone component at run time. */
@Component({
  imports: [TngButton, TngCodeEditor],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Playground</h1>
    <p class="lead">
      Edit a template and a class and see the component run. Every Tesserang component, <code>FormsModule</code> and the common pipes are in scope.
      The class tab is TypeScript (signals, fields, methods and type annotations); the types are removed in your browser when you run it. Copy the result to get a standalone component.
    </p>

    <p class="pg-note" role="note">
      <strong>Runs on your machine only.</strong> Your code is compiled and run inside this page; nothing is sent anywhere, and code is never loaded from the URL
      or a server unless you press Run. Only run code you trust, as it has the same access as this site.
    </p>

    @if (fromLink()) {
      <div class="pg-warn" role="alert">
        <strong>This code came from a link and has not run.</strong>
        Read both tabs first: it will run with this site's access once you press Run.
        <button tng-button size="sm" (click)="run()">Run this code</button>
      </div>
    }

    <div class="pg-bar">
      <label class="pg-pick">
        <span>Start from</span>
        <select [value]="starterId()" (change)="pick($any($event.target).value)" aria-label="Starter snippet">
          @for (s of starters; track s.id) {
            <option [value]="s.id">{{ s.label }}</option>
          }
        </select>
      </label>
      <div class="pg-actions">
        <button tng-button size="sm" (click)="run()">Run</button>
        <button tng-button size="sm" variant="outline" (click)="reset()">Reset</button>
        <button tng-button size="sm" variant="outline" (click)="copy()">{{ copied() === 'code' ? 'Copied' : 'Copy code' }}</button>
        <button tng-button size="sm" variant="outline" (click)="share()">{{ copied() === 'link' ? 'Link copied' : 'Copy share link' }}</button>
      </div>
      <label class="pg-auto"><input type="checkbox" [checked]="autorun()" (change)="autorun.set($any($event.target).checked)" /> Run as I type</label>
    </div>

    <div class="pg-wrap">
    <div class="pg-grid">
      <section class="pg-pane" aria-label="Editor">
        <div class="pg-tabs" role="tablist" aria-label="Source">
          <button type="button" role="tab" id="pg-tab-t" aria-controls="pg-panel-t" [attr.aria-selected]="tab() === 'template'" [attr.tabindex]="tab() === 'template' ? 0 : -1" [class.is-on]="tab() === 'template'" (click)="tab.set('template')" (keydown)="tabKey($event)">Template (HTML)</button>
          <button type="button" role="tab" id="pg-tab-c" aria-controls="pg-panel-c" [attr.aria-selected]="tab() === 'class'" [attr.tabindex]="tab() === 'class' ? 0 : -1" [class.is-on]="tab() === 'class'" (click)="tab.set('class')" (keydown)="tabKey($event)">Class body (TS)</button>
        </div>
        <div role="tabpanel" id="pg-panel-t" aria-labelledby="pg-tab-t" [hidden]="tab() !== 'template'">
          <tng-code-editor [(value)]="template" language="html" [height]="editorHeight" [autoComplete]="true" [completionProvider]="templateProvider" ariaLabel="Template HTML" />
        </div>
        <div role="tabpanel" id="pg-panel-c" aria-labelledby="pg-tab-c" [hidden]="tab() !== 'class'">
          <tng-code-editor [(value)]="body" language="ts" [height]="editorHeight" [autoComplete]="true" [completionProvider]="classProvider" ariaLabel="Component class body, TypeScript" />
        </div>
        <p class="pg-ed__hint">Suggestions appear as you type; Ctrl+Space opens them, Enter or Tab accepts. Tab indents otherwise: press Escape, then Tab, to move focus out of the box.</p>
      </section>

      <section class="pg-pane" aria-label="Result">
        <div class="pg-result-head">
          <h2 class="pg-h2" data-toc>Result</h2>
          <span class="pg-status" role="status">{{ statusText() }}</span>
        </div>
        @if (error()) {
          <pre class="pg-error" role="alert">{{ error() }}</pre>
        }
        <div class="pg-stage" #stage></div>
      </section>
    </div>
    </div>
  `,
  styles: `
    .pg-note, .pg-warn { margin: 0 0 1rem; padding: 0.7rem 0.9rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface-raised); font-size: 0.875rem; }
    .pg-warn { border-color: var(--tng-warning); background: color-mix(in srgb, var(--tng-warning) 12%, var(--tng-surface)); display: flex; flex-wrap: wrap; gap: 0.5rem 0.75rem; align-items: center; }
    .pg-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem 1rem; margin-bottom: 0.9rem; }
    .pg-pick { display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; }
    .pg-pick select { min-height: 2.25rem; padding: 0 0.6rem; border: 1px solid var(--tng-border-strong); border-radius: var(--tng-radius-sm); background: var(--tng-surface); color: var(--tng-text); font: inherit; }
    .pg-actions { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .pg-auto { display: flex; align-items: center; gap: 0.35rem; font-size: 0.85rem; color: var(--tng-text-muted); }
    .pg-grid { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 1rem; align-items: start; }
    .pg-wrap { container-type: inline-size; }
    @container (max-width: 56rem) { .pg-grid { grid-template-columns: minmax(0, 1fr); } }
    .page.page:has(.pg-grid) { grid-template-columns: minmax(0, 1fr); max-width: 100rem; }
    .page.page:has(.pg-grid) > .aside { display: none; }
    .pg-pane .tng-code-editor { border: 0; border-radius: 0; }
    .pg-pane { min-width: 0; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface); overflow: hidden; }
    .pg-tabs { display: flex; border-bottom: 1px solid var(--tng-border); background: var(--tng-surface-raised); }
    .pg-tabs button { flex: 1; padding: 0.6rem 0.75rem; border: 0; border-bottom: 2px solid transparent; background: none; color: var(--tng-text-muted); font: inherit; font-size: 0.85rem; cursor: pointer; }
    .pg-tabs button.is-on { border-bottom-color: var(--tng-primary); color: var(--tng-text); font-weight: 600; }
    .pg-tabs button:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: -2px; }
    .pg-ed__hint { margin: 0; padding: 0.35rem 0.75rem; border-top: 1px solid var(--tng-border); color: var(--tng-text-muted); font-size: 0.75rem; }
    .pg-result-head { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.55rem 0.9rem; border-bottom: 1px solid var(--tng-border); background: var(--tng-surface-raised); }
    .pg-h2 { margin: 0; font-size: 0.95rem; }
    .pg-status { color: var(--tng-text-muted); font-size: 0.78rem; }
    .pg-stage { min-height: 8rem; padding: 1rem; overflow: auto; }
    .pg-stage .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; }
    .pg-stage .col { display: grid; gap: 0.6rem; }
    .pg-error { margin: 0; padding: 0.75rem 0.9rem; max-height: 14rem; overflow: auto; border-bottom: 1px solid var(--tng-danger); background: color-mix(in srgb, var(--tng-danger) 10%, var(--tng-surface)); color: var(--tng-text); font-size: 0.78rem; white-space: pre-wrap; word-break: break-word; }
  `,
})
export class PlaygroundPage {
  private readonly env = inject(EnvironmentInjector);
  private readonly appRef = inject(ApplicationRef);
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');

  protected readonly starters = PLAYGROUND_STARTERS;
  protected readonly starterId = signal(PLAYGROUND_STARTERS[0].id);
  protected readonly template = signal(PLAYGROUND_STARTERS[0].template);
  protected readonly body = signal(PLAYGROUND_STARTERS[0].cls);
  protected readonly tab = signal<'template' | 'class'>('template');
  protected readonly autorun = signal(true);
  protected readonly error = signal('');
  protected readonly statusText = signal('');
  protected readonly copied = signal<'' | 'code' | 'link'>('');
  /** True while code that came from the URL waits for a click on Run. */
  protected readonly fromLink = signal(false);

  private mounted: { ref: ComponentRef<unknown>; injector: ng.EnvironmentInjector } | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private seq = 0;
  private compilerReady: Promise<void> | null = null;
  private tsReady: Promise<typeof import('sucrase')> | null = null;
  /** The names are static; the library itself (every component class) is fetched as its own chunk the first time code runs. */
  private readonly scope: { imports: unknown[]; names: string[] } = { imports: [], names: TNG_NAMES.filter((n) => UNLOCKED_NAMES.test(n)) };
  private lib: Record<string, unknown> = {};
  private libReady: Promise<void> | null = null;
  protected readonly editorHeight = '24rem';
  private readonly completeData = { names: this.scope.names, api: API, selectors: SELECTOR_CLASSES };
  protected readonly templateProvider = createTemplateCompleter(this.completeData, () => this.body());
  protected readonly classProvider = createClassCompleter(this.completeData);

  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(() => {
      clearTimeout(this.timer);
      this.unmount();
    });
    this.loadFromHash();
    // run when the code changes, a moment after typing stops; code from a link only runs after a click
    effect(() => {
      this.template();
      this.body();
      const auto = this.autorun();
      untracked(() => {
        clearTimeout(this.timer);
        if (!auto || this.fromLink()) return;
        this.timer = setTimeout(() => void this.run(), 450);
      });
    });
  }

  protected pick(id: string): void {
    const s = this.starters.find((x) => x.id === id);
    if (!s) return;
    this.apply(s);
  }

  protected reset(): void {
    this.apply(this.starters.find((x) => x.id === this.starterId()) ?? this.starters[0]);
  }

  private apply(s: PlaygroundStarter): void {
    this.starterId.set(s.id);
    this.fromLink.set(false);
    this.template.set(s.template);
    this.body.set(s.cls);
    if (!this.autorun()) void this.run();
  }

  protected tabKey(e: KeyboardEvent): void {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const next = e.key === 'ArrowRight' || e.key === 'End' ? 'class' : 'template';
      this.tab.set(next);
      setTimeout(() => document.getElementById(next === 'class' ? 'pg-tab-c' : 'pg-tab-t')?.focus());
    }
  }

  /** Compiles and runs the current code. */
  protected async run(): Promise<void> {
    clearTimeout(this.timer);
    this.fromLink.set(false);
    const seq = ++this.seq;
    this.error.set('');
    this.statusText.set('Running...');
    try {
      await Promise.all([this.ensureCompiler(), this.ensureLib()]);
      if (seq !== this.seq) return;
      const cls = await this.makeClass(this.body());
      this.unmount();
      const injector = createEnvironmentInjector([{ provide: ErrorHandler, useValue: { handleError: (e: unknown) => this.fail(e) } }], this.env);
      // the decorator is applied here, at run time, so the JIT compiler turns the template into a component
      Component({ selector: 'pg-demo', template: this.template(), imports: this.scope.imports as ng.Type<unknown>[], changeDetection: ChangeDetectionStrategy.Default })(cls);
      const host = document.createElement('div');
      this.stage().nativeElement.replaceChildren(host);
      const ref = createComponent(cls, { environmentInjector: injector, hostElement: host });
      this.mounted = { ref, injector };
      this.appRef.attachView(ref.hostView);
      ref.changeDetectorRef.detectChanges();
      this.statusText.set('Running');
    } catch (e) {
      if (seq === this.seq) this.fail(e);
    }
  }

  private fail(e: unknown): void {
    this.statusText.set('Error');
    this.error.set(e instanceof Error ? `${e.name}: ${e.message}` : String(e));
  }

  private unmount(): void {
    if (!this.mounted) return;
    try {
      this.mounted.ref.destroy();
      this.mounted.injector.destroy();
    } catch {
      // a half-built component can fail to destroy; the next run starts clean anyway
    }
    this.mounted = null;
    this.stage().nativeElement.replaceChildren();
  }

  /** Loads the template compiler on first use, so it never ships in the main bundle. */
  private ensureCompiler(): Promise<void> {
    return (this.compilerReady ??= (async () => {
      try {
        new Function('return 0')();
      } catch {
        throw new Error(
          'This site blocks run-time code (its security policy has no unsafe-eval), so the playground cannot compile here. ' +
            'Open /playground in a new page load, or run the docs locally with npm start.',
        );
      }
      await import('@angular/compiler');
    })().catch((e) => {
      this.compilerReady = null;
      throw e;
    }));
  }

  /** Loads the whole library on first use, which keeps it out of the main bundle, and collects the classes a demo may import. */
  private ensureLib(): Promise<void> {
    return (this.libReady ??= import('./playground-scope.generated')
      .then((m) => {
        this.lib = m.TNG_SCOPE;
      const isStandalone = (v: unknown): boolean => {
        const x = v as { ɵcmp?: { standalone?: boolean }; ɵdir?: { standalone?: boolean }; ɵpipe?: { standalone?: boolean } };
        return typeof v === 'function' && !!(x.ɵcmp?.standalone || x.ɵdir?.standalone || x.ɵpipe?.standalone);
      };
      const imports: unknown[] = [
        forms.FormsModule,
        forms.ReactiveFormsModule,
        NgTemplateOutlet,
        NgClass,
        NgStyle,
        AsyncPipe,
        CurrencyPipe,
        DatePipe,
        DecimalPipe,
        JsonPipe,
        KeyValuePipe,
        LowerCasePipe,
        PercentPipe,
        SlicePipe,
        TitleCasePipe,
        UpperCasePipe,
      ];
        for (const value of Object.values(m.TNG_SCOPE)) if (isStandalone(value)) imports.push(value);
        this.scope.imports = [...new Set(imports)];
      })
      .catch((e) => {
        this.libReady = null;
        throw e;
      }));
  }

  /** Builds the user's class from its body. TypeScript is turned into JavaScript in the browser; the Angular and Tesserang names are in scope. */
  private async makeClass(body: string): Promise<ng.Type<unknown>> {
    const coreNames = ['signal', 'computed', 'effect', 'linkedSignal', 'untracked', 'input', 'output', 'model', 'inject', 'viewChild', 'viewChildren', 'contentChild', 'DestroyRef', 'ChangeDetectorRef', 'ElementRef', 'afterNextRender'];
    const formNames = ['FormControl', 'FormGroup', 'FormArray', 'FormBuilder', 'Validators'];
    const prefix =
      `const { ${coreNames.join(', ')} } = ng;\nconst { ${formNames.join(', ')} } = forms;\n` + (this.scope.names.length ? `const { ${this.scope.names.join(', ')} } = tng;\n` : '');
    const js = await this.toJavaScript(`class PlaygroundDemo {\n${body}\n}`);
    try {
      const factory = new Function('ng', 'forms', 'tng', `"use strict";\n${prefix}return (${js.trim().replace(/;$/, '')});`);
      return factory(ng, forms, this.lib) as ng.Type<unknown>;
    } catch (e) {
      if (e instanceof SyntaxError) throw new SyntaxError(`${e.message}. Check the class body: it is TypeScript, so only valid class members are allowed.`);
      throw e;
    }
  }

  /** Removes the types from TypeScript source. Sucrase (a small, browser-safe transformer) is loaded on first use, so it never ships in the main bundle. */
  private async toJavaScript(source: string): Promise<string> {
    // Plain JavaScript needs no work; this keeps the common case instant and avoids the download.
    if (!/[:<]|\b(?:public|private|protected|readonly|abstract|declare|override|as|satisfies|enum|interface|type)\b|\?\.?[:)]|!\s*[.;=)]/.test(source)) return source;
    const { transform } = await (this.tsReady ??= import('sucrase'));
    try {
      return transform(source, { transforms: ['typescript'], disableESTransforms: true }).code.replace(/^\s*["']use strict["'];?\s*/, '');
    } catch (e) {
      throw new SyntaxError(String((e as Error).message ?? e).replace(/^Error:\s*/, ''));
    }
  }

  /** The current code as a standalone component for an app. */
  private source(): string {
    const used = classesUsed(this.template());
    const needsForms = /ngModel|formControl|formGroup/.test(this.template());
    const coreUsed = ['Component', ...['signal', 'computed', 'effect', 'inject', 'input', 'output', 'model'].filter((n) => new RegExp(`\\b${n}\\(`).test(this.body()))];
    const lines = [`import { ${coreUsed.join(', ')} } from '@angular/core';`];
    if (needsForms) lines.push("import { FormsModule } from '@angular/forms';");
    const lib = [...new Set([...used, ...[...this.scope.names].filter((n) => new RegExp(`\\b${n}\\b`).test(this.body()))])].sort();
    if (lib.length) lines.push(...importLines(lib));
    const imports = [...(needsForms ? ['FormsModule'] : []), ...used];
    const indent = (t: string) => t.split('\n').map((l) => (l ? '  ' + l : l)).join('\n');
    return `${lines.join('\n')}\n\n@Component({\n  selector: 'app-demo',\n  imports: [${imports.join(', ')}],\n  template: \`\n${indent(this.template().replace(/`/g, '\\`'))}\n  \`,\n})\nexport class Demo {\n${indent(this.body())}\n}\n`;
  }

  protected copy(): void {
    this.toClipboard(this.source(), 'code');
  }

  protected share(): void {
    const json = JSON.stringify({ t: this.template(), c: this.body() });
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    const encoded = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const url = `${location.origin}${location.pathname}#code=${encoded}`;
    this.toClipboard(url, 'link');
  }

  private toClipboard(text: string, what: 'code' | 'link'): void {
    // A denied or missing clipboard must not surface as an unhandled rejection.
    void navigator.clipboard
      ?.writeText(text)
      .then(() => {
        this.copied.set(what);
        setTimeout(() => this.copied.set(''), 1800);
      })
      .catch(() => this.copied.set(''));
  }

  /** Reads `#code=` from the URL into the editors without running it. */
  private loadFromHash(): void {
    const m = /^#code=([A-Za-z0-9_-]+)$/.exec(typeof location === 'undefined' ? '' : location.hash);
    if (!m || m[1].length > MAX_SHARED * 2) return;
    try {
      const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
      const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))) as { t?: unknown; c?: unknown };
      if (typeof data.t !== 'string' || typeof data.c !== 'string' || data.t.length > MAX_SHARED || data.c.length > MAX_SHARED) return;
      this.template.set(data.t);
      this.body.set(data.c);
      this.fromLink.set(true);
      this.statusText.set('Waiting for you to press Run');
    } catch {
      // a damaged link is ignored and the default starter is shown
    }
  }
}
