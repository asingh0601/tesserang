import { Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { Schema } from './schema';

/** What `migrateSource` found that it could not convert, so a person has to look. */
export interface MigrationNote {
  line: number;
  text: string;
}

const NGX = '@ngx-translate/core';

const WARNINGS: [RegExp, string][] = [
  [/\.(get|stream)\(/, '`get()` and `stream()` return observables: use `t()` (reactive inside computed and effect) and `toObservable()` if you need a stream'],
  [/\bonLangChange\b/, '`onLangChange`: use `toObservable(i18n.language)` or `effect()`'],
  [/\bonTranslationChange\b/, '`onTranslationChange`: use `toObservable(i18n.messages)` or `effect()`'],
  [/\bonDefaultLangChange\b/, '`onDefaultLangChange`: the default language is fixed in `provideTngI18n`'],
  [/TranslateModule\.forRoot|TranslateModule\.forChild|provideTranslateService|TranslateLoader|TranslateHttpLoader|provideTranslateHttpLoader/, 'configuration: replace with `provideTngI18n({ languages, defaultLanguage, url or loader })`'],
  [/\bsetDefaultLang\b/, '`setDefaultLang()`: set `defaultLanguage` in `provideTngI18n`'],
  [/\[translate\]|\btranslate=|\btranslate\s*>/, 'the `translate` directive: use the `tngT` pipe'],
  [/\.addLangs\(|\.getLangs\(|\.getBrowserLang\(|\.setTranslation\(/, 'language list and setTranslation: use `languages` in the config and `addMessages()`'],
];

/**
 * Rewrites one file. `.html` files only get the pipe renamed. TypeScript files that import ngx-translate get their imports,
 * `TranslateService` / `TranslatePipe` / `TranslateModule` names, `.instant(` and `.currentLang` converted.
 * Returns the new text and notes for the things that need a person.
 */
export function migrateSource(text: string, kind: 'ts' | 'html'): { text: string; notes: MigrationNote[]; changed: boolean } {
  const notes: MigrationNote[] = [];
  let out = text;
  if (kind === 'html') {
    out = text.replace(/\|\s*translate\b/g, '| tngT');
  } else {
    if (!text.includes(NGX)) return { text, notes, changed: false };
    // names used by the file
    const used = new Set<string>();
    out = out
      .replace(/\bTranslateService\b/g, () => (used.add('TngI18n'), 'TngI18n'))
      .replace(/\bTranslatePipe\b/g, () => (used.add('TngTranslatePipe'), 'TngTranslatePipe'))
      // TranslateModule in an imports array is the pipe; forRoot/forChild calls are flagged below and left alone
      .replace(/\bTranslateModule\b(?!\s*\.)/g, () => (used.add('TngTranslatePipe'), 'TngTranslatePipe'))
      .replace(/\.instant\(/g, '.t(')
      .replace(/\.currentLang\b/g, '.language()');
    // drop the ngx-translate import, add the names to a tesserang import (or create one)
    const imp = new RegExp(`import\\s*\\{[^}]*\\}\\s*from\\s*['"]${NGX.replace('/', '\\/')}['"];?[ \\t]*\\r?\\n?`, 'g');
    const stillNeeded = [...out.matchAll(imp)].flatMap((m) => m[0].match(/\b(TranslateModule|TranslateLoader|TranslateHttpLoader|TranslateCompiler|TranslateParser|MissingTranslationHandler)\b/g) ?? []);
    out = out.replace(imp, '');
    if (stillNeeded.length) out = `import { ${[...new Set(stillNeeded)].join(', ')} } from '${NGX}';\n` + out;
    if (used.size) {
      const existing = /import\s*\{([^}]*)\}\s*from\s*['"]tesserang['"];?/.exec(out);
      if (existing) {
        const have = new Set(existing[1].split(',').map((s) => s.trim()).filter(Boolean));
        used.forEach((n) => have.add(n));
        out = out.replace(existing[0], `import { ${[...have].join(', ')} } from 'tesserang';`);
      } else {
        out = `import { ${[...used].join(', ')} } from 'tesserang';\n` + out;
      }
    }
    // remove duplicates left in imports arrays (`TngTranslatePipe, TngTranslatePipe`)
    out = out.replace(/\bTngTranslatePipe(\s*,\s*)TngTranslatePipe\b/g, 'TngTranslatePipe');
  }
  out.split('\n').forEach((line, i) => {
    for (const [re, msg] of WARNINGS) if (re.test(line)) notes.push({ line: i + 1, text: msg });
  });
  return { text: out, notes, changed: out !== text };
}

/** `ng generate tesserang:from-ngx-translate`: moves an app from ngx-translate to TesseraNG's `TngI18n` and `tngT` pipe. */
export function fromNgxTranslate(options: Schema): Rule {
  return (tree: Tree, context: SchematicContext) => {
    const root = (options.path ?? 'src').replace(/^\/+|\/+$/g, '');
    let files = 0;
    let flagged = 0;
    tree.getDir('/' + root).visit((path) => {
      if (path.includes('node_modules')) return;
      const kind = path.endsWith('.html') ? 'html' : path.endsWith('.ts') && !path.endsWith('.spec.ts') ? 'ts' : null;
      if (!kind) return;
      const res = migrateSource(tree.readText(path), kind);
      if (res.changed) {
        tree.overwrite(path, res.text);
        files++;
      }
      for (const n of res.notes) {
        flagged++;
        context.logger.warn(`${path}:${n.line} ${n.text}`);
      }
    });
    context.logger.info(`from-ngx-translate: changed ${files} file(s), ${flagged} place(s) need a look (listed above).`);
    context.logger.info('Next: provide TngI18n with provideTngI18n({ languages, defaultLanguage, url }), then remove @ngx-translate/core from package.json.');
    return tree;
  };
}
