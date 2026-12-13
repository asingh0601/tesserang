import { TNG_EMAIL_PLATFORMS, TngEmailBlockType } from './email-model';

/** Texts of the email builder. Pass a partial map in `labels` to translate or reword any of them. */
export const TNG_EMAIL_DEFAULT_LABELS = {
  // Chrome
  toolbar: 'Email builder toolbar',
  undo: 'Undo',
  redo: 'Redo',
  edit: 'Edit',
  preview: 'Preview',
  desktop: 'Desktop',
  mobile: 'Mobile',
  light: 'Light',
  dark: 'Dark',
  exportBtn: 'Export',
  exportDone: 'Email exported',
  paletteTitle: 'Blocks',
  paletteHint: 'Drag a block onto the email, or press Enter to add it.',
  canvasLabel: 'Email content',
  canvasEmpty: 'Your email is empty. Drag a block here or choose one from the list.',
  columnEmpty: 'Drop blocks here',
  columnLabel: 'Column {n} of {total}',
  designTab: 'Design',
  checksTab: 'Checks',
  blocksTab: 'Blocks',
  panelsLabel: 'Editor panels',
  emailSettings: 'Email settings',
  blockSettings: '{type} settings',
  columnHelp: 'Pick a block in the list to add it to this column.',
  selectParent: 'Select the columns block',
  moveUp: 'Move up',
  moveDown: 'Move down',
  duplicate: 'Duplicate',
  remove: 'Delete',
  dragHandle: 'Drag to move',
  insertTag: 'Insert merge tag',
  noTags: 'No merge tags available',
  useDefault: 'Use default',
  add: 'Add',
  removeItem: 'Remove',
  previewLabel: 'Email preview',
  checksNone: 'No problems found.',
  checksCount: '{n} to review',
  // Announcements
  added: '{type} block added',
  moved: '{type} block moved to position {n} of {total}',
  duplicated: '{type} block duplicated',
  removed: '{type} block deleted',
  undone: 'Undone',
  redone: 'Redone',
  selected: '{type} block selected',
  dragStart: 'Dragging {type} block',
  dropped: '{type} block placed',
  // Rich text toolbar
  bold: 'Bold',
  italic: 'Italic',
  underline: 'Underline',
  link: 'Link',
  bulletList: 'Bulleted list',
  numberList: 'Numbered list',
  linkUrl: 'Link URL',
  applyLink: 'Apply link',
  removeLink: 'Remove link',
  textEditor: 'Text',
  // Block names
  'type.heading': 'Heading',
  'type.text': 'Text',
  'type.image': 'Image',
  'type.button': 'Button',
  'type.divider': 'Divider',
  'type.spacer': 'Spacer',
  'type.columns': 'Columns',
  'type.social': 'Social icons',
  'type.menu': 'Menu',
  'type.footer': 'Footer',
  'type.column': 'Column',
  // Field names
  'f.width': 'Email width (px)',
  'f.background': 'Page background',
  'f.contentBackground': 'Email background',
  'f.fontFamily': 'Font',
  'f.textColor': 'Text colour',
  'f.linkColor': 'Link colour',
  'f.preheader': 'Preheader (preview text)',
  'f.title': 'Title',
  'f.text': 'Text',
  'f.level': 'Level',
  'f.align': 'Alignment',
  'f.color': 'Colour',
  'f.fontSize': 'Font size (px, 0 = automatic)',
  'f.fontSizeFixed': 'Font size (px)',
  'f.lineHeight': 'Line height',
  'f.paddingY': 'Padding above and below (px)',
  'f.paddingX': 'Padding left and right (px)',
  'f.url': 'URL',
  'f.alt': 'Alt text',
  'f.link': 'Link URL (optional)',
  'f.imageWidth': 'Width (px, 0 = full width)',
  'f.label': 'Label',
  'f.buttonBackground': 'Button colour',
  'f.buttonColor': 'Text colour',
  'f.radius': 'Corner radius',
  'f.fullWidth': 'Full width',
  'f.thickness': 'Thickness (px)',
  'f.dividerWidth': 'Width (%)',
  'f.height': 'Height (px)',
  'f.count': 'Columns',
  'f.gap': 'Gap (px)',
  'f.stack': 'Stack on mobile',
  'f.items': 'Icons',
  'f.menuItems': 'Links',
  'f.iconSize': 'Icon size (px)',
  'f.iconStyle': 'Icon colours',
  'f.platform': 'Network',
  'f.itemLabel': 'Label',
  'f.address': 'Address',
  'f.legal': 'Legal text',
  'f.unsubscribeLabel': 'Unsubscribe text',
  'f.unsubscribeUrl': 'Unsubscribe URL',
  'o.h1': 'Heading 1',
  'o.h2': 'Heading 2',
  'o.h3': 'Heading 3',
  'o.brand': 'Brand colours',
  'o.mono': 'One colour',
  'o.left': 'Left',
  'o.center': 'Centre',
  'o.right': 'Right',
  // Defaults for new blocks
  'new.heading': 'Your headline',
  'new.text': 'Write your message here. Select this block to edit the text and format it.',
  'new.button': 'Click here',
  'new.footerAddress': 'Your Company, 123 Main Street, City',
  'new.footerLegal': 'You are receiving this email because you subscribed to our updates.',
  'new.unsubscribe': 'Unsubscribe',
  imagePlaceholder: 'Image',
} as const;

/** Keys of the translatable texts. */
export type TngEmailLabelKey = keyof typeof TNG_EMAIL_DEFAULT_LABELS;

/** A (possibly partial) set of texts. */
export type TngEmailLabels = Partial<Record<TngEmailLabelKey, string>>;

/** How a property is edited in the panel. */
export type TngEmailFieldKind = 'text' | 'multiline' | 'url' | 'color' | 'number' | 'slider' | 'select' | 'switch' | 'align' | 'list' | 'rich';

/** Description of one editable property. */
export interface TngEmailField {
  /** Property name in `props` (or in the settings). */
  key: string;
  /** Label text key. */
  label: TngEmailLabelKey;
  /** Which control edits it. */
  kind: TngEmailFieldKind;
  /** Options of a `select`. `raw` options have a literal label instead of a label key. */
  options?: { label: string; value: unknown; raw?: boolean }[];
  /** Minimum of numbers and sliders. */
  min?: number;
  /** Maximum of numbers and sliders. */
  max?: number;
  /** Step of numbers and sliders. */
  step?: number;
  /** The text field accepts merge tags (shows the insert menu). */
  merge?: boolean;
  /** A colour may be empty (meaning "use the email default"). */
  optional?: boolean;
  /** Fields of one entry of a `list`. */
  items?: TngEmailField[];
  /** A new entry of a `list`. */
  itemDefault?: Record<string, unknown>;
}

const ALIGN: TngEmailField = { key: 'align', label: 'f.align', kind: 'align' };
const PAD: TngEmailField[] = [
  { key: 'paddingY', label: 'f.paddingY', kind: 'number', min: 0, max: 80 },
  { key: 'paddingX', label: 'f.paddingX', kind: 'number', min: 0, max: 80 },
];

/** Fields of the email settings panel. */
export const TNG_EMAIL_SETTINGS_FIELDS: TngEmailField[] = [
  { key: 'width', label: 'f.width', kind: 'number', min: 320, max: 800, step: 10 },
  { key: 'background', label: 'f.background', kind: 'color' },
  { key: 'contentBackground', label: 'f.contentBackground', kind: 'color' },
  {
    key: 'fontFamily',
    label: 'f.fontFamily',
    kind: 'select',
    options: [
      { label: 'Arial, Helvetica, sans-serif', value: 'Arial, Helvetica, sans-serif', raw: true },
      { label: 'Verdana, Geneva, sans-serif', value: 'Verdana, Geneva, sans-serif', raw: true },
      { label: 'Tahoma, Geneva, sans-serif', value: 'Tahoma, Geneva, sans-serif', raw: true },
      { label: 'Trebuchet MS, Helvetica, sans-serif', value: "'Trebuchet MS', Helvetica, sans-serif", raw: true },
      { label: 'Georgia, Times, serif', value: 'Georgia, Times, serif', raw: true },
      { label: 'Times New Roman, Times, serif', value: "'Times New Roman', Times, serif", raw: true },
      { label: 'Courier New, monospace', value: "'Courier New', Courier, monospace", raw: true },
    ],
  },
  { key: 'textColor', label: 'f.textColor', kind: 'color' },
  { key: 'linkColor', label: 'f.linkColor', kind: 'color' },
  { key: 'preheader', label: 'f.preheader', kind: 'text', merge: true },
  { key: 'title', label: 'f.title', kind: 'text', merge: true },
];

/** Fields of each block type. */
export const TNG_EMAIL_BLOCK_FIELDS: Record<TngEmailBlockType, TngEmailField[]> = {
  heading: [
    { key: 'text', label: 'f.text', kind: 'text', merge: true },
    {
      key: 'level',
      label: 'f.level',
      kind: 'select',
      options: [
        { label: 'o.h1', value: 1 },
        { label: 'o.h2', value: 2 },
        { label: 'o.h3', value: 3 },
      ],
    },
    ALIGN,
    { key: 'color', label: 'f.color', kind: 'color', optional: true },
    { key: 'fontSize', label: 'f.fontSize', kind: 'number', min: 0, max: 72 },
    ...PAD,
  ],
  text: [
    { key: 'rich', label: 'f.text', kind: 'rich' },
    ALIGN,
    { key: 'color', label: 'f.color', kind: 'color', optional: true },
    { key: 'fontSize', label: 'f.fontSizeFixed', kind: 'number', min: 10, max: 40 },
    { key: 'lineHeight', label: 'f.lineHeight', kind: 'number', min: 1, max: 2.5, step: 0.1 },
    ...PAD,
  ],
  image: [
    { key: 'url', label: 'f.url', kind: 'url' },
    { key: 'alt', label: 'f.alt', kind: 'text', merge: true },
    { key: 'link', label: 'f.link', kind: 'url' },
    { key: 'width', label: 'f.imageWidth', kind: 'number', min: 0, max: 2000, step: 10 },
    ALIGN,
    ...PAD,
  ],
  button: [
    { key: 'label', label: 'f.label', kind: 'text', merge: true },
    { key: 'url', label: 'f.url', kind: 'url' },
    { key: 'background', label: 'f.buttonBackground', kind: 'color' },
    { key: 'color', label: 'f.buttonColor', kind: 'color' },
    { key: 'radius', label: 'f.radius', kind: 'slider', min: 0, max: 40 },
    ALIGN,
    { key: 'fullWidth', label: 'f.fullWidth', kind: 'switch' },
    { key: 'fontSize', label: 'f.fontSizeFixed', kind: 'number', min: 10, max: 32 },
    ...PAD,
  ],
  divider: [
    { key: 'color', label: 'f.color', kind: 'color' },
    { key: 'thickness', label: 'f.thickness', kind: 'number', min: 1, max: 12 },
    { key: 'width', label: 'f.dividerWidth', kind: 'slider', min: 10, max: 100, step: 5 },
    ...PAD,
  ],
  spacer: [{ key: 'height', label: 'f.height', kind: 'slider', min: 4, max: 120, step: 2 }],
  columns: [
    {
      key: 'count',
      label: 'f.count',
      kind: 'select',
      options: [
        { label: '2', value: 2, raw: true },
        { label: '3', value: 3, raw: true },
        { label: '4', value: 4, raw: true },
      ],
    },
    { key: 'gap', label: 'f.gap', kind: 'slider', min: 0, max: 40, step: 2 },
    { key: 'stack', label: 'f.stack', kind: 'switch' },
    ...PAD,
  ],
  social: [
    {
      key: 'items',
      label: 'f.items',
      kind: 'list',
      itemDefault: { platform: 'website', url: 'https://' },
      items: [
        { key: 'platform', label: 'f.platform', kind: 'select', options: TNG_EMAIL_PLATFORMS.map((p) => ({ label: p.label, value: p.id, raw: true })) },
        { key: 'url', label: 'f.url', kind: 'url' },
      ],
    },
    ALIGN,
    { key: 'size', label: 'f.iconSize', kind: 'slider', min: 20, max: 64, step: 2 },
    { key: 'gap', label: 'f.gap', kind: 'slider', min: 0, max: 40, step: 2 },
    {
      key: 'style',
      label: 'f.iconStyle',
      kind: 'select',
      options: [
        { label: 'o.brand', value: 'brand' },
        { label: 'o.mono', value: 'mono' },
      ],
    },
    { key: 'color', label: 'f.color', kind: 'color' },
    ...PAD,
  ],
  menu: [
    {
      key: 'items',
      label: 'f.menuItems',
      kind: 'list',
      itemDefault: { label: 'Link', url: 'https://' },
      items: [
        { key: 'label', label: 'f.itemLabel', kind: 'text', merge: true },
        { key: 'url', label: 'f.url', kind: 'url' },
      ],
    },
    ALIGN,
    { key: 'color', label: 'f.color', kind: 'color', optional: true },
    { key: 'fontSize', label: 'f.fontSizeFixed', kind: 'number', min: 10, max: 28 },
    { key: 'gap', label: 'f.gap', kind: 'slider', min: 0, max: 60, step: 2 },
    ...PAD,
  ],
  footer: [
    { key: 'legal', label: 'f.legal', kind: 'multiline', merge: true },
    { key: 'address', label: 'f.address', kind: 'multiline', merge: true },
    { key: 'unsubscribeLabel', label: 'f.unsubscribeLabel', kind: 'text', merge: true },
    { key: 'unsubscribeUrl', label: 'f.unsubscribeUrl', kind: 'url' },
    ALIGN,
    { key: 'color', label: 'f.color', kind: 'color' },
    { key: 'fontSize', label: 'f.fontSizeFixed', kind: 'number', min: 9, max: 20 },
    ...PAD,
  ],
  column: [],
};

/** Simple 24x24 line icons for the palette and the canvas (filled shapes use `currentColor`). */
export const TNG_EMAIL_BLOCK_ICONS: Record<TngEmailBlockType, string> = {
  heading: 'M6 4v16M18 4v16M6 12h12',
  text: 'M4 6h16M4 10h16M4 14h16M4 18h10',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01',
  button: 'M3 8h18v8H3zM8 12h8',
  divider: 'M3 12h18',
  spacer: 'M12 3v5M9 6l3 3 3-3M12 21v-5M9 18l3-3 3 3M4 12h3M10 12h4M17 12h3',
  columns: 'M4 5h16v14H4zM12 5v14',
  social: 'M12 12a3 3 0 100-6 3 3 0 000 6zM5 20a7 7 0 0114 0',
  menu: 'M4 7h16M4 12h16M4 17h16',
  footer: 'M4 5h16v14H4zM4 15h16M8 18h8',
  column: 'M4 5h16v14H4z',
};

/** Simple 24x24 glyphs for the social platforms (drawn in the editor; exported emails use text badges because email clients do not render inline SVG). */
export const TNG_EMAIL_PLATFORM_ICONS: Record<string, string> = {
  facebook: 'M14 8h2.5V5H14c-2 0-3.5 1.5-3.5 3.5V11H8v3h2.5v6h3v-6H16l.5-3h-3V8.8c0-.5.2-.8.5-.8z',
  x: 'M5 5l14 14M19 5L5 19',
  instagram: 'M7 4h10a3 3 0 013 3v10a3 3 0 01-3 3H7a3 3 0 01-3-3V7a3 3 0 013-3zM12 9a3 3 0 100 6 3 3 0 000-6zM17 7h.01',
  linkedin: 'M6 10v8M6 6.5h.01M10 18v-8M10 13a3 3 0 016 0v5',
  youtube: 'M4 8a3 3 0 013-3h10a3 3 0 013 3v8a3 3 0 01-3 3H7a3 3 0 01-3-3zM10 9l5 3-5 3z',
  github: 'M9 19c-4 1-4-2-6-2M15 21v-3.5a3 3 0 00-1-2.5c3 0 6-1.5 6-5.5a4.5 4.5 0 00-1.2-3 4 4 0 00-.1-3s-1 0-3 1.3a10 10 0 00-5.4 0C7.3 3 6.3 3 6.3 3a4 4 0 00-.1 3A4.5 4.5 0 005 9c0 4 3 5.5 6 5.5a3 3 0 00-1 2.5V21',
  tiktok: 'M14 4v10a3.5 3.5 0 11-3.5-3.5M14 4c0 2.2 1.8 4 4 4',
  pinterest: 'M12 4a7 7 0 00-2.5 13.5M12 4a7 7 0 010 14M11 10l-2 10M11 10a2.5 2.5 0 114 2',
  whatsapp: 'M4 20l1.3-4A8 8 0 1112 20a8 8 0 01-3.8-1zM9.5 9c0 3 2.5 5.5 5.5 5.5',
  website: 'M3 12a9 9 0 1018 0 9 9 0 10-18 0M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  email: 'M4 6h16v12H4zM4 7l8 6 8-6',
};
