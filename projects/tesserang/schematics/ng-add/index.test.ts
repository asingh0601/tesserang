// Runs with plain vitest (npm run test:schematics), not through `ng test`: it needs Node and the compiled schematic.
import { SchematicTestRunner, UnitTestTree } from '@angular-devkit/schematics/testing';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error plain .mjs tool without types
import { buildSchematics } from '../../../../tools/build-schematics.mjs';
import { providerArgument, resolveBrand, withStyleEntries } from './index';

const require = createRequire(import.meta.url);
let collection = '';

beforeAll(() => {
  // inside the workspace so the compiled schematic finds node_modules
  const out = fileURLToPath(new URL('../../../../out-tsc/schematics-test', import.meta.url));
  mkdirSync(out, { recursive: true });
  buildSchematics(out);
  collection = join(out, 'collection.json');
});

async function workspace(runner: SchematicTestRunner): Promise<UnitTestTree> {
  const angular = new SchematicTestRunner('@schematics/angular', join(dirname(require.resolve('@schematics/angular/package.json')), 'collection.json'));
  let tree = await angular.runSchematic('workspace', { name: 'ws', newProjectRoot: 'projects', version: '22.0.0' });
  tree = await angular.runSchematic('application', { name: 'app', projectRoot: '', style: 'scss', standalone: true, routing: false, skipTests: true }, tree);
  void runner;
  return tree;
}

describe('ng add tesserang', () => {
  it('adds the stylesheet and provideTesserang() to a fresh app', async () => {
    const runner = new SchematicTestRunner('tesserang', collection);
    const tree = await runner.runSchematic('ng-add', { project: 'app' }, await workspace(runner));
    const ng = JSON.parse(tree.readContent('/angular.json'));
    const styles: string[] = ng.projects.app.architect.build.options.styles;
    expect(styles[0]).toBe('node_modules/tesserang/styles/tesserang.css');
    expect(styles).toContain('src/styles.scss');
    const cfg = tree.readContent('/src/app/app.config.ts');
    expect(cfg).toContain("import { provideTesserang } from 'tesserang';");
    expect(cfg).toContain('provideTesserang()');
  });

  it('writes the chosen options into provideTesserang(...)', async () => {
    const runner = new SchematicTestRunner('tesserang', collection);
    const tree = await runner.runSchematic('ng-add', { project: 'app', brand: 'Teal', mode: 'dark', i18n: true }, await workspace(runner));
    const cfg = tree.readContent('/src/app/app.config.ts');
    expect(cfg).toContain("brand: '#0f766e'");
    expect(cfg).toContain("mode: 'dark'");
    expect(cfg).toContain("i18n: { languages: [{ key: 'en', label: 'English' }]");
  });

  it('adds the font package and style when asked', async () => {
    const runner = new SchematicTestRunner('tesserang', collection);
    const tree = await runner.runSchematic('ng-add', { project: 'app', font: true }, await workspace(runner));
    const styles: string[] = JSON.parse(tree.readContent('/angular.json')).projects.app.architect.build.options.styles;
    expect(styles.slice(0, 2)).toEqual(['node_modules/@fontsource-variable/inter/index.css', 'node_modules/tesserang/styles/tesserang.css']);
    expect(JSON.parse(tree.readContent('/package.json')).dependencies['@fontsource-variable/inter']).toBeDefined();
    expect(tree.readContent('/src/app/app.config.ts')).toContain('Inter Variable');
  });

  it('does not install the icon pack by default', async () => {
    const runner = new SchematicTestRunner('tesserang', collection);
    const tree = await runner.runSchematic('ng-add', { project: 'app' }, await workspace(runner));
    expect(JSON.parse(tree.readContent('/package.json')).dependencies['tesserang-icons']).toBeUndefined();
    expect(tree.readContent('/src/app/app.config.ts')).not.toContain('provideTesseraIcons');
  });

  it('installs and registers the icon pack as its own package when asked (--icons)', async () => {
    const runner = new SchematicTestRunner('tesserang', collection);
    const tree = await runner.runSchematic('ng-add', { project: 'app', icons: true }, await workspace(runner));
    expect(JSON.parse(tree.readContent('/package.json')).dependencies['tesserang-icons']).toBe('^1.0.0');
    const cfg = tree.readContent('/src/app/app.config.ts');
    expect(cfg).toContain("import { provideTesseraIcons } from 'tesserang-icons';");
    expect(cfg).toContain('provideTesseraIcons()');
    expect(cfg).toContain('provideTesserang()');
    const styles: string[] = JSON.parse(tree.readContent('/angular.json')).projects.app.architect.build.options.styles;
    expect(styles).toContain('node_modules/tesserang-icons/icons.css');
    const assets = JSON.parse(tree.readContent('/angular.json')).projects.app.architect.build.options.assets;
    expect(assets.filter((a: { input?: string }) => a.input === 'node_modules/tesserang-icons/sets')).toEqual([{ glob: '**/*', input: 'node_modules/tesserang-icons/sets', output: '/tng-icons' }]);
  });

  it('does not register the icon pack twice', async () => {
    const runner = new SchematicTestRunner('tesserang', collection);
    const first = await runner.runSchematic('ng-add', { project: 'app', icons: true }, await workspace(runner));
    const second = await runner.runSchematic('ng-add', { project: 'app', icons: true }, first);
    const cfg = second.readContent('/src/app/app.config.ts');
    expect(cfg.match(/provideTesseraIcons\(\)/g)!.length).toBe(1);
  });

  it('is idempotent: a second run changes nothing', async () => {
    const runner = new SchematicTestRunner('tesserang', collection);
    const once = await runner.runSchematic('ng-add', { project: 'app', mode: 'dark' }, await workspace(runner));
    const twice = await runner.runSchematic('ng-add', { project: 'app', mode: 'dark' }, once);
    expect(twice.readContent('/angular.json')).toBe(once.readContent('/angular.json'));
    expect(twice.readContent('/src/app/app.config.ts')).toBe(once.readContent('/src/app/app.config.ts'));
    expect(twice.readContent('/src/app/app.config.ts').match(/provideTesserang\(/g)).toHaveLength(1);
  });

  it('picks the first application when no project is given and rejects a bad colour', async () => {
    const runner = new SchematicTestRunner('tesserang', collection);
    const base = await workspace(runner);
    const tree = await runner.runSchematic('ng-add', {}, base);
    expect(tree.readContent('/src/app/app.config.ts')).toContain('provideTesserang(');
    await expect(runner.runSchematic('ng-add', { brand: 'not-a-colour' }, await workspace(runner))).rejects.toThrow(/not a hex colour/);
  });
});

describe('schematic helpers', () => {
  it('resolves brand presets and hex colours', () => {
    expect(resolveBrand('Ocean')).toBe('#0369a1');
    expect(resolveBrand(' #7C3AED ')).toBe('#7c3aed');
    expect(resolveBrand('')).toBe('');
    expect(resolveBrand(undefined)).toBe('');
    expect(resolveBrand('red')).toBeNull();
  });

  it('builds the provider argument only from non-default options', () => {
    expect(providerArgument({ brand: '', mode: 'system', font: false, i18n: false })).toBe('');
    expect(providerArgument({ brand: '#7c3aed', mode: 'dark', font: false, i18n: false })).toBe("{ brand: '#7c3aed', mode: 'dark' }");
  });

  it('adds style entries once and keeps the existing ones after them', () => {
    const entry = 'node_modules/tesserang/styles/tesserang.css';
    expect(withStyleEntries(['src/styles.scss'], [entry])).toEqual([entry, 'src/styles.scss']);
    expect(withStyleEntries([entry, 'src/styles.scss'], [entry])).toEqual([entry, 'src/styles.scss']);
    expect(withStyleEntries([{ input: entry }], [entry])).toEqual([{ input: entry }]);
    expect(withStyleEntries(undefined, [entry])).toEqual([entry]);
  });

  it('marks the compiled schematic folder as CommonJS, so it still loads inside a "type": "module" package', () => {
    const marker = JSON.parse(readFileSync(join(dirname(collection), 'package.json'), 'utf8'));
    expect(marker.type).toBe('commonjs');
  });
});
