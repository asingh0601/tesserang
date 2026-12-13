import { importLines, SELECTOR_CLASSES } from './selectors.generated';

/** Component classes a template needs, found from its tng- elements and attributes. */
export function classesUsed(html: string): string[] {
  const tokens = new Set<string>();
  for (const m of html.matchAll(/<(tng-[\w-]+)/g)) tokens.add(m[1]);
  for (const m of html.matchAll(/[\s](tng[A-Z]\w*|tng-[a-z-]+)(?=[\s=>/])/g)) tokens.add(m[1]);
  const classes = new Set<string>();
  for (const t of tokens) {
    const c = SELECTOR_CLASSES[t];
    if (c) classes.add(c);
  }
  return [...classes].sort();
}

/** A ready-to-paste standalone component around a demo's template. */
export function tsSnippet(html: string): string {
  const classes = classesUsed(html);
  const forms = /ngModel|formControl|formGroup/.test(html);
  const imports = [...(forms ? ['FormsModule'] : []), ...classes];

  // models bound two-way, e.g. [(ngModel)]="agree" or [(value)]="range"
  const models = [...new Set([...html.matchAll(/\[\(\w+\)\]="(\w+)"/g)].map((m) => m[1]))];
  // event handlers, e.g. (click)="save()"
  const handlers = [...new Set([...html.matchAll(/\(\w[\w.]*\)="(\w+)\(/g)].map((m) => m[1]))].filter((h) => !models.includes(h));
  // plain data bindings, e.g. [items]="cities"
  const data = [...new Set([...html.matchAll(/\[[\w.-]+\]="([a-zA-Z_]\w*)"/g)].map((m) => m[1]))].filter(
    (d) => !models.includes(d) && !['true', 'false', 'null', 'undefined'].includes(d),
  );

  const body: string[] = [];
  for (const m of models) body.push(`  protected readonly ${m} = signal<any>(null); // set the initial value`);
  for (const d of data) body.push(`  protected readonly ${d} = []; // your data`);
  for (const h of handlers) body.push(`  protected ${h}(): void {\n    // your code\n  }`);

  const lines: string[] = [];
  lines.push(`import { Component${models.length ? ', signal' : ''} } from '@angular/core';`);
  if (forms) lines.push(`import { FormsModule } from '@angular/forms';`);
  if (classes.length) lines.push(...importLines(classes));
  lines.push('');
  lines.push('@Component({');
  lines.push(`  selector: 'app-example',`);
  lines.push(`  imports: [${imports.join(', ')}],`);
  lines.push('  template: `');
  for (const l of html.trim().split('\n')) lines.push(l.trim() ? `    ${l.replace(/^\s{0,2}/, '')}` : '');
  lines.push('  `,');
  lines.push('})');
  lines.push(`export class Example {${body.length ? '\n' + body.join('\n') + '\n' : ''}}`);
  return lines.join('\n');
}
