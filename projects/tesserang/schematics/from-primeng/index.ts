import { Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { Schema } from './schema';

/** Something the schematic could not convert, so a person has to look. */
export interface MigrationNote {
  line: number;
  text: string;
}

/** PrimeNG class (module or standalone component) to the TesseraNG class that replaces it. */
export const CLASS_MAP: Record<string, string> = {
  ButtonModule: 'TngButton', Button: 'TngButton',
  InputTextModule: 'TngInputText', InputText: 'TngInputText',
  TextareaModule: 'TngTextarea', Textarea: 'TngTextarea', InputTextareaModule: 'TngTextarea', InputTextarea: 'TngTextarea',
  DialogModule: 'TngDialog', Dialog: 'TngDialog',
  SelectModule: 'TngSelect', Select: 'TngSelect', DropdownModule: 'TngSelect', Dropdown: 'TngSelect',
  CheckboxModule: 'TngCheckbox', Checkbox: 'TngCheckbox',
  RadioButtonModule: 'TngRadioButton', RadioButton: 'TngRadioButton',
  ToggleSwitchModule: 'TngToggleSwitch', ToggleSwitch: 'TngToggleSwitch', InputSwitchModule: 'TngToggleSwitch', InputSwitch: 'TngToggleSwitch',
  SelectButtonModule: 'TngSelectButton', SelectButton: 'TngSelectButton',
  DatePickerModule: 'TngDatepicker', DatePicker: 'TngDatepicker', CalendarModule: 'TngDatepicker', Calendar: 'TngDatepicker',
  PasswordModule: 'TngPassword', Password: 'TngPassword',
  InputNumberModule: 'TngInputNumber', InputNumber: 'TngInputNumber',
  InputMaskModule: 'TngInputMask', InputMask: 'TngInputMask',
  InputOtpModule: 'TngInputOtp', InputOtp: 'TngInputOtp',
  AutoCompleteModule: 'TngAutocomplete', AutoComplete: 'TngAutocomplete',
  TagModule: 'TngTag', Tag: 'TngTag',
  ChipModule: 'TngChip', Chip: 'TngChip',
  BadgeModule: 'TngBadge', Badge: 'TngBadge',
  SkeletonModule: 'TngSkeleton', Skeleton: 'TngSkeleton',
  CardModule: 'TngCard', Card: 'TngCard',
  PaginatorModule: 'TngPaginator', Paginator: 'TngPaginator',
  ToastModule: 'TngToastHost', Toast: 'TngToastHost',
  TooltipModule: 'TngTooltip', Tooltip: 'TngTooltip',
  ConfirmDialogModule: 'TngConfirmDialog', ConfirmDialog: 'TngConfirmDialog',
  ProgressBarModule: 'TngProgressBar', ProgressBar: 'TngProgressBar',
  ProgressSpinnerModule: 'TngProgressSpinner', ProgressSpinner: 'TngProgressSpinner',
  AvatarModule: 'TngAvatar', Avatar: 'TngAvatar',
  MessageModule: 'TngMessage', Message: 'TngMessage',
  ScrollTopModule: 'TngScrollTop', ScrollTop: 'TngScrollTop',
  FloatLabelModule: 'TngFloatLabel', FloatLabel: 'TngFloatLabel',
  IconFieldModule: 'TngIconField', IconField: 'TngIconField',
  InputIconModule: 'TngInputIcon', InputIcon: 'TngInputIcon',
  InputGroupModule: 'TngInputGroup', InputGroup: 'TngInputGroup',
  InputGroupAddonModule: 'TngInputGroupAddon', InputGroupAddon: 'TngInputGroupAddon',
  PopoverModule: 'TngPopover', Popover: 'TngPopover', OverlayPanelModule: 'TngPopover', OverlayPanel: 'TngPopover',
  DrawerModule: 'TngDrawer', Drawer: 'TngDrawer', SidebarModule: 'TngDrawer', Sidebar: 'TngDrawer',
  FileUploadModule: 'TngFileUpload', FileUpload: 'TngFileUpload',
  MessageService: 'TngToast',
  ConfirmationService: 'TngConfirm',
};

/** `p-xyz` element to `tng-xyz` element. */
export const TAG_MAP: Record<string, string> = {
  'p-dialog': 'tng-dialog', 'p-select': 'tng-select', 'p-dropdown': 'tng-select', 'p-checkbox': 'tng-checkbox',
  'p-radiobutton': 'tng-radio-button', 'p-toggleswitch': 'tng-toggle-switch', 'p-inputswitch': 'tng-toggle-switch',
  'p-selectbutton': 'tng-select-button', 'p-datepicker': 'tng-datepicker', 'p-calendar': 'tng-datepicker',
  'p-password': 'tng-password', 'p-inputnumber': 'tng-input-number', 'p-inputmask': 'tng-input-mask',
  'p-inputotp': 'tng-input-otp', 'p-autocomplete': 'tng-autocomplete', 'p-tag': 'tng-tag', 'p-chip': 'tng-chip',
  'p-badge': 'tng-badge', 'p-skeleton': 'tng-skeleton', 'p-card': 'tng-card', 'p-paginator': 'tng-paginator',
  'p-toast': 'tng-toast', 'p-confirmdialog': 'tng-confirm-dialog', 'p-progressbar': 'tng-progress-bar',
  'p-progressspinner': 'tng-progress-spinner', 'p-avatar': 'tng-avatar', 'p-message': 'tng-message',
  'p-scrolltop': 'tng-scroll-top', 'p-floatlabel': 'tng-float-label', 'p-iconfield': 'tng-icon-field',
  'p-inputicon': 'tng-input-icon', 'p-inputgroup': 'tng-input-group', 'p-inputgroupaddon': 'tng-input-group-addon',
  'p-popover': 'tng-popover', 'p-overlaypanel': 'tng-popover', 'p-drawer': 'tng-drawer', 'p-sidebar': 'tng-drawer',
  'p-fileupload': 'tng-file-upload',
};

/** Output (event) names that changed between the two libraries. */
const EVENT_MAP: Record<string, string> = {
  onChange: 'changed', onFocus: 'focused', onBlur: 'blurred', onClear: 'cleared', onShow: 'opened', onHide: 'closed',
  onPageChange: 'pageChange', onSelect: 'selected', onCompleteMethod: 'search', onRemove: 'removed',
};

/** Directive attribute renames (`pButton` to `tng-button` and so on). */
const ATTR_MAP: [RegExp, string][] = [
  [/\bpButton\b/g, 'tng-button'],
  [/\bpInputText\b/g, 'tngInputText'],
  [/\bpTextarea\b|\bpInputTextarea\b/g, 'tngTextarea'],
  [/\[pTooltip\]/g, '[tngTooltip]'],
  [/\bpTooltip\b/g, 'tngTooltip'],
];

/** Things with no mechanical equivalent: reported, never rewritten. */
const WARNINGS: [RegExp, string][] = [
  [/<p-table\b|\bTableModule\b/, '`p-table`: use `tng-data-grid` (columns config plus `tngCell` templates) or a plain `<table tngTable>`; sorting, paging and templates are written differently'],
  [/<p-(tabview|tabs|tab|tablist|tabpanels|tabpanel)\b|\bTabViewModule\b|\bTabsModule\b/i, 'tabs: use `<tng-tabs [(value)]><tng-tab value label>`'],
  [/<p-(menu|menubar|megamenu|tieredmenu|contextmenu|breadcrumb|steps|stepper|panelmenu)\b/i, 'menus, steps and breadcrumb: see `tng-menu`, `tng-breadcrumb`, `tng-stepper`; the item model differs'],
  [/<p-(accordion|panel|fieldset|toolbar|splitbutton|divider)\b/i, 'layout and panels: look for the matching `tng-*` component in the docs'],
  [/<p-(treetable|tree|dataview|orderlist|picklist|virtualscroller)\b/i, 'data views: see `tng-tree`, `tng-data-grid`, `tng-order-list`, `tng-pick-list`'],
  [/<p-(galleria|carousel|image)\b/i, 'media: see `tng-galleria`, `tng-carousel`, `tng-image`'],
  [/<p-(chart|editor|colorpicker|knob|rating|slider|multiselect|listbox|treeselect|cascadeselect)\b/i, 'see the matching `tng-*` component (chart, rich-text-editor, color-picker, knob, rating, slider, multiselect, listbox...)'],
  [/\bpTemplate\b|<ng-template\s+pTemplate/, '`pTemplate`: use the named templates of the tng component (`#item`, `tngCell`, `#header` ...) or projected content'],
  [/\bpi\s+pi-[\w-]+/, 'PrimeIcons: use `<tng-icon name="bi:..." />` (Bootstrap Icons) from `tesserang-icons`; `tngIconAlias()` helps with names'],
  [/\bprimeng\/api\b|\bFilterService\b|\bSelectItem\b|\bMenuItem\b|\bTreeNode\b|\bLazyLoadEvent\b/, 'PrimeNG API types: replace with your own types or the `Tng*` equivalents'],
  [/providePrimeNG|PrimeNGConfig|definePreset|@primeng\/themes|primeng\/config/, 'theme and config: use `provideTesserang({ brand, mode })` and the theme designer on the docs site'],
  [/\.(severity)\s*=|severity=["'](secondary|contrast|help|info)["']/, 'tag and button severities differ: tag has neutral, primary, success, warn, danger, info; button has solid, outline, text, danger plus a `severity` input'],
  [/\[(style|styleClass)\]|\bstyleClass=/, '`styleClass` and `[style]`: use `class` and `style` on the host'],
];

function renameEvents(open: string): string {
  return open.replace(/\((on[A-Z]\w*)\)/g, (m, name: string) => (EVENT_MAP[name] ? `(${EVENT_MAP[name]})` : m));
}

function renameInputs(tag: string, open: string): string {
  let out = open;
  if (tag === 'tng-tag') out = out.replace(/severity="secondary"|severity="contrast"/g, 'severity="neutral"').replace(/severity="info"/g, 'severity="primary"');
  if (tag === 'tng-dialog') out = out.replace(/\[\(visible\)\]/g, '[(visible)]').replace(/\[draggable\]="true"/g, 'draggable').replace(/\[modal\]="true"/g, 'modal');
  return out;
}

/** Rewrites a template: elements, directives, events, and the button attributes that changed. Returns notes for the rest. */
export function migrateTemplate(text: string): { text: string; notes: MigrationNote[]; changed: boolean } {
  let out = text;
  // elements: the opening tag (with its attributes) and the closing tag
  out = out.replace(/<(p-[a-zA-Z]+)(\s[^>]*)?>/g, (m, tag: string, rest: string | undefined) => {
    const to = TAG_MAP[tag.toLowerCase()];
    if (!to) return m;
    let open = `<${to}${rest ?? ''}>`;
    open = renameInputs(to, renameEvents(open));
    return open;
  });
  out = out.replace(/<\/(p-[a-zA-Z]+)>/g, (m, tag: string) => (TAG_MAP[tag.toLowerCase()] ? `</${TAG_MAP[tag.toLowerCase()]}>` : m));
  // directives on native elements
  for (const [re, to] of ATTR_MAP) out = out.replace(re, to);
  // button attributes that changed (only inside a tag that is now a tng button)
  out = out.replace(/<(button|a)\b([^>]*\btng-button\b[^>]*)>/g, (m, el: string, attrs: string) => {
    let a = attrs
      .replace(/\s\[?outlined\]?(="true")?(?=[\s/>])/g, ' variant="outline"')
      .replace(/\s\[?text\]?(="true")?(?=[\s/>])/g, ' variant="text"')
      .replace(/size="small"/g, 'size="sm"')
      .replace(/size="large"/g, 'size="lg"')
      .replace(/\s\[rounded\]="true"/g, ' rounded')
      .replace(/\s\[raised\]="true"/g, ' raised');
    a = a.replace(/(\bvariant="outline")([^>]*)\bvariant="outline"/g, '$1$2');
    return `<${el}${a}>`;
  });
  const notes: MigrationNote[] = [];
  out.split('\n').forEach((line, i) => {
    for (const [re, msg] of WARNINGS) if (re.test(line)) notes.push({ line: i + 1, text: msg });
  });
  // `p-` elements left over that are not in the map
  out.split('\n').forEach((line, i) => {
    const m = /<(p-[a-zA-Z]+)\b/.exec(line);
    if (m && !notes.some((n) => n.line === i + 1)) notes.push({ line: i + 1, text: `\`${m[1]}\` has no automatic equivalent: find its \`tng-*\` component in the docs` });
  });
  return { text: out, notes, changed: out !== text };
}

/** Rewrites a TypeScript file: `primeng/*` imports to `tesserang`, class names in `imports: [...]` and `inject()` calls, service names. */
export function migrateSource(text: string): { text: string; notes: MigrationNote[]; changed: boolean } {
  const notes: MigrationNote[] = [];
  if (!/from\s*['"]primeng(\/[\w-]+)?['"]/.test(text)) return { text, notes, changed: false };
  const importRe = /import\s*\{([^}]*)\}\s*from\s*['"]primeng(?:\/[\w-]+)?['"];?[ \t]*\r?\n?/g;
  const needed = new Set<string>();
  const unmapped = new Set<string>();
  let out = text.replace(importRe, (_m, names: string) => {
    for (const raw of names.split(',')) {
      const n = raw.trim().split(/\s+as\s+/)[0];
      if (!n) continue;
      if (CLASS_MAP[n]) needed.add(CLASS_MAP[n]);
      else unmapped.add(n);
    }
    return '';
  });
  for (const [from, to] of Object.entries(CLASS_MAP)) out = out.replace(new RegExp(`\\b${from}\\b`, 'g'), to);
  // the same class can now appear twice in one array
  out = out.replace(/\bimports\s*:\s*\[([^\]]*)\]/g, (m, list: string) => {
    const seen = new Set<string>();
    const items = list.split(',').map((x) => x.trim()).filter((x) => {
      if (!x || seen.has(x)) return false;
      seen.add(x);
      return true;
    });
    return `imports: [${items.join(', ')}]`;
  });
  if (unmapped.size) out = `// TODO(primeng migration): no automatic equivalent for ${[...unmapped].join(', ')}\n` + out;
  if (needed.size) {
    const existing = /import\s*\{([^}]*)\}\s*from\s*['"]tesserang['"];?/.exec(out);
    if (existing) {
      const have = new Set(existing[1].split(',').map((s) => s.trim()).filter(Boolean));
      needed.forEach((n) => have.add(n));
      out = out.replace(existing[0], `import { ${[...have].join(', ')} } from 'tesserang';`);
    } else {
      out = `import { ${[...needed].join(', ')} } from 'tesserang';\n` + out;
    }
  }
  out.split('\n').forEach((line, i) => {
    for (const [re, msg] of WARNINGS) if (re.test(line)) notes.push({ line: i + 1, text: msg });
  });
  unmapped.forEach((n) => notes.push({ line: 1, text: `\`${n}\` from primeng has no automatic equivalent` }));
  return { text: out, notes, changed: out !== text };
}

/** `ng generate tesserang:from-primeng`: converts what maps one to one and lists the rest. Review the diff, then remove `primeng` from package.json. */
export function fromPrimeng(options: Schema): Rule {
  return (tree: Tree, context: SchematicContext) => {
    const root = (options.path ?? 'src').replace(/^\/+|\/+$/g, '');
    let files = 0;
    let flagged = 0;
    tree.getDir('/' + root).visit((path) => {
      if (path.includes('node_modules')) return;
      let res: { text: string; notes: MigrationNote[]; changed: boolean } | null = null;
      if (path.endsWith('.html')) res = migrateTemplate(tree.readText(path));
      else if (path.endsWith('.ts') && !path.endsWith('.spec.ts')) {
        res = migrateSource(tree.readText(path));
        // inline templates
        const inline = migrateTemplate(res.text);
        if (inline.changed) res = { text: inline.text, notes: [...res.notes, ...inline.notes], changed: true };
      }
      if (!res) return;
      if (res.changed) {
        tree.overwrite(path, res.text);
        files++;
      }
      for (const n of res.notes) {
        flagged++;
        context.logger.warn(`${path}:${n.line} ${n.text}`);
      }
    });
    context.logger.info(`from-primeng: changed ${files} file(s), ${flagged} place(s) need a look (listed above).`);
    context.logger.info('Next: run `ng add tesserang`, add provideTesseraIcons() if you use icons, then remove primeng and primeicons from package.json.');
    return tree;
  };
}
