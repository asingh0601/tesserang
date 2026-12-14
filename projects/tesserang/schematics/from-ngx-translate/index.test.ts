import { describe, expect, it } from 'vitest';
import { migrateSource } from './index';

describe('from-ngx-translate migrateSource', () => {
  it('renames the pipe in templates, with and without params', () => {
    const r = migrateSource(`<p>{{ 'a.b' | translate }}</p><p>{{ k|translate:{ n: 1 } }}</p><p>{{ x | translated }}</p>`, 'html');
    expect(r.text).toBe(`<p>{{ 'a.b' | tngT }}</p><p>{{ k| tngT:{ n: 1 } }}</p><p>{{ x | translated }}</p>`);
    expect(r.changed).toBe(true);
  });

  it('moves imports, names, instant() and currentLang', () => {
    const src = `import { Component, inject } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({ imports: [TranslateModule], template: '' })
export class A {
  private t = inject(TranslateService);
  go() { return this.t.instant('x', { n: 1 }) + this.t.currentLang; }
}
`;
    const r = migrateSource(src, 'ts');
    expect(r.text).not.toContain('@ngx-translate/core');
    expect(r.text).toContain("from 'tesserang';");
    expect(r.text).toContain('imports: [TngTranslatePipe]');
    expect(r.text).toContain('inject(TngI18n)');
    expect(r.text).toContain("this.t.t('x', { n: 1 }) + this.t.language()");
    expect(r.notes).toEqual([]);
  });

  it('adds to an existing tesserang import and leaves files without ngx-translate alone', () => {
    const r = migrateSource(`import { TngButton } from 'tesserang';\nimport { TranslatePipe } from '@ngx-translate/core';\nconst a = [TranslatePipe];\n`, 'ts');
    expect(r.text).toContain("import { TngButton, TngTranslatePipe } from 'tesserang';");
    expect(r.text).toContain('[TngTranslatePipe]');
    const same = migrateSource(`const x = a.instant('k');`, 'ts');
    expect(same.changed).toBe(false);
  });

  it('flags what cannot be converted', () => {
    const r = migrateSource(`import { TranslateService } from '@ngx-translate/core';\nthis.s.onLangChange.subscribe(() => 1);\nthis.s.get('k').subscribe();\nTranslateModule.forRoot({});\n`, 'ts');
    const text = r.notes.map((n) => n.text).join('|');
    expect(text).toContain('onLangChange');
    expect(text).toContain('get()');
    expect(text).toContain('configuration');
  });
});
