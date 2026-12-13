import { chain, Rule, SchematicContext, SchematicsException, Tree } from '@angular-devkit/schematics';
import { addDependency, addRootProvider, DependencyType, readWorkspace, updateWorkspace } from '@schematics/angular/utility';
import { Schema } from './schema';

/** The stylesheet that ships in the package (design tokens and the styles directive-based controls need). */
export const STYLE_ENTRY = 'node_modules/tesserang/styles/tesserang.css';
const FONT_STYLE_ENTRY = 'node_modules/@fontsource-variable/inter/index.css';
const FONT_PACKAGE = '@fontsource-variable/inter';
/** The optional icon pack: a separate npm package, installed only on request (`ng add tesserang --icons`). */
export const ICONS_PACKAGE = 'tesserang-icons';
/** Class-based use of the pack (`<i class="tng-i tng-i-user">`). */
const ICONS_STYLE_ENTRY = 'node_modules/tesserang-icons/icons.css';
/** The icon sets are plain JSON files copied to the build output and fetched on first use (not part of the bundle). */
export const ICONS_ASSET = { glob: '**/*', input: 'node_modules/tesserang-icons/sets', output: '/tng-icons' };
const FONT_STACK = "'Inter Variable', system-ui, sans-serif";

/** Preset names accepted by the `brand` option (the same colours as the theme designer on the docs site). */
export const BRAND_PRESETS: Record<string, string> = {
  ocean: '#0369a1',
  navy: '#1e3a8a',
  slate: '#334155',
  teal: '#0f766e',
  forest: '#166534',
  claret: '#881337',
};

/** Turns a preset name or a hex colour into a lower case hex colour; returns '' for an empty input and null when invalid. */
export function resolveBrand(input: string | undefined): string | null {
  const v = (input ?? '').trim().toLowerCase();
  if (!v) return '';
  if (BRAND_PRESETS[v]) return BRAND_PRESETS[v];
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/.test(v) ? v : null;
}

/** The argument list of `provideTesserang(...)` for the chosen options, or '' when everything is default. */
export function providerArgument(options: { brand: string; mode: string; font: boolean; i18n: boolean }): string {
  const parts: string[] = [];
  if (options.brand) parts.push(`brand: '${options.brand}'`);
  if (options.mode && options.mode !== 'system') parts.push(`mode: '${options.mode}'`);
  if (options.font) parts.push(`font: "${FONT_STACK}"`);
  if (options.i18n) parts.push("i18n: { languages: [{ key: 'en', label: 'English' }], defaultLanguage: 'en' }");
  return parts.length ? `{ ${parts.join(', ')} }` : '';
}

type StyleEntry = string | { input?: string };

/** Adds an assets entry to the build target unless one with the same input is there. */
function addAssets(projectName: string, asset: { glob: string; input: string; output: string }): Rule {
  return updateWorkspace((ws) => {
    const target = ws.projects.get(projectName)?.targets.get('build');
    if (!target) return;
    target.options ??= {};
    const list = Array.isArray(target.options['assets']) ? (target.options['assets'] as unknown[]) : [];
    const has = list.some((a) => typeof a === 'object' && a !== null && (a as { input?: string }).input === asset.input);
    if (!has) target.options['assets'] = [...list, asset] as never;
  });
}

/** Adds entries to a styles array without duplicates (the new ones go first so the app's own styles still win). */
export function withStyleEntries(styles: unknown, entries: string[]): StyleEntry[] {
  const list: StyleEntry[] = Array.isArray(styles) ? (styles as StyleEntry[]) : [];
  const has = (e: string) => list.some((s) => (typeof s === 'string' ? s : s?.input) === e);
  return [...entries.filter((e) => !has(e)), ...list];
}

function sourceFilesMention(tree: Tree, root: string, text: string): boolean {
  let found = false;
  tree.getDir(root || '/').visit((path) => {
    if (found || !path.endsWith('.ts') || path.includes('node_modules')) return;
    if (tree.readText(path).includes(text)) found = true;
  });
  return found;
}

function addStyles(projectName: string, entries: string[]): Rule {
  return async (tree: Tree, context: SchematicContext) => {
    const workspace = await readWorkspace(tree);
    const project = workspace.projects.get(projectName)!;
    const build = project.targets.get('build');
    if (build) {
      return updateWorkspace((ws) => {
        const target = ws.projects.get(projectName)!.targets.get('build')!;
        target.options ??= {};
        const before = JSON.stringify(target.options['styles'] ?? []);
        target.options['styles'] = withStyleEntries(target.options['styles'], entries) as never;
        if (JSON.stringify(target.options['styles']) === before) context.logger.info('Tesserang styles are already in angular.json.');
      });
    }
    // no build target: fall back to the global stylesheet file
    const root = project.sourceRoot ?? `${project.root}/src`;
    const file = ['styles.scss', 'styles.sass', 'styles.css', 'styles.less'].map((n) => `${root}/${n}`).find((p) => tree.exists(p));
    if (!file) {
      context.logger.warn(`No build target and no global stylesheet found for "${projectName}". Add "${STYLE_ENTRY}" to your styles by hand.`);
      return undefined;
    }
    const text = tree.readText(file);
    if (!text.includes('tesserang/styles/tesserang.css')) tree.overwrite(file, `@import 'tesserang/styles/tesserang.css';\n${text}`);
    return undefined;
  };
}

function addProvider(projectName: string, argument: string): Rule {
  return async (tree: Tree, context: SchematicContext) => {
    const workspace = await readWorkspace(tree);
    const project = workspace.projects.get(projectName)!;
    if (sourceFilesMention(tree, project.sourceRoot ?? `${project.root}/src`, 'provideTesserang(')) {
      context.logger.info('provideTesserang() is already used in the project, leaving the app config unchanged.');
      return undefined;
    }
    return addRootProvider(projectName, ({ code, external }) => code`${external('provideTesserang', 'tesserang')}(${argument})`);
  };
}

function addIconsProvider(projectName: string): Rule {
  return async (tree: Tree, context: SchematicContext) => {
    const workspace = await readWorkspace(tree);
    const project = workspace.projects.get(projectName)!;
    if (sourceFilesMention(tree, project.sourceRoot ?? `${project.root}/src`, 'provideTesseraIcons(')) {
      context.logger.info('provideTesseraIcons() is already used in the project, leaving the app config unchanged.');
      return undefined;
    }
    return addRootProvider(projectName, ({ code, external }) => code`${external('provideTesseraIcons', ICONS_PACKAGE)}()`);
  };
}

/** `ng add tesserang` entry point. */
export function ngAdd(options: Schema): Rule {
  return async (tree: Tree, context: SchematicContext) => {
    const workspace = await readWorkspace(tree);
    let projectName = options.project;
    if (!projectName) {
      for (const [name, def] of workspace.projects) {
        if (def.extensions['projectType'] === 'application') {
          projectName = name;
          break;
        }
      }
    }
    const project = projectName ? workspace.projects.get(projectName) : undefined;
    if (!projectName || !project) throw new SchematicsException(`Project "${options.project ?? ''}" was not found in angular.json. Pass --project.`);
    if (project.extensions['projectType'] !== 'application') {
      throw new SchematicsException(`"${projectName}" is a library. Run ng add tesserang for an application project.`);
    }
    const brand = resolveBrand(options.brand);
    if (brand === null) throw new SchematicsException(`"${options.brand}" is not a hex colour (like #7c3aed) or a preset (${Object.keys(BRAND_PRESETS).join(', ')}).`);
    const mode = options.mode ?? 'system';
    if (!['system', 'light', 'dark'].includes(mode)) throw new SchematicsException(`mode must be system, light or dark, not "${mode}".`);
    const font = !!options.font;
    const i18n = !!options.i18n;
    const icons = !!options.icons;

    const rules: Rule[] = [addStyles(projectName, [...(font ? [FONT_STYLE_ENTRY] : []), STYLE_ENTRY, ...(icons ? [ICONS_STYLE_ENTRY] : [])]), addProvider(projectName, providerArgument({ brand, mode, font, i18n }))];
    if (font) rules.push(addDependency(FONT_PACKAGE, '^5.0.0', { type: DependencyType.Default }));
    if (icons) {
      rules.push(addDependency(ICONS_PACKAGE, '^1.0.0', { type: DependencyType.Default }));
      rules.push(addIconsProvider(projectName));
      rules.push(addAssets(projectName, ICONS_ASSET));
    }
    rules.push(() => {
      context.logger.info('');
      context.logger.info('Tesserang is set up. Next steps:');
      context.logger.info("  1. Import what you use: import { TngButton } from 'tesserang';");
      context.logger.info('  2. Light, dark and system mode work out of the box; TngColorModeSwitch lets visitors choose.');
      context.logger.info('  3. Change the look in one place: provideTesserang({ brand: ... }) or the theme designer at https://tesserang.dev/theming');
      if (i18n) context.logger.info("  4. Add your languages in provideTesserang({ i18n }) and use the 'tngT' pipe.");
      if (icons) context.logger.info('  Icons: tesserang-icons is installed; use <tng-icon name="search" /> or <i class="tng-i tng-i-search"></i>; names from Lucide, Tabler, Bootstrap Icons and others work the same way (name="home"). Browse them at https://tesserang.dev/icons');
      else context.logger.info('  Icons: the pack is optional. Add it any time with: npm install tesserang-icons (or ng add tesserang --icons)');
      context.logger.info('Docs: https://tesserang.dev');
    });
    return chain(rules);
  };
}
