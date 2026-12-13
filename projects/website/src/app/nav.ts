import { TngNavItem } from 'tesserang';

export interface ComponentDoc {
  label: string;
  link: string;
  category: string;
  desc: string;
  /** Component names shown on the overview card. */
  tags: string[];
}

/** Every component page, in the order the overview and the sidebar list them. */
export const COMPONENTS: ComponentDoc[] = [
  { label: 'Button', link: '/button', category: 'Form', desc: 'Variants, sizes and a loading state for buttons and links.', tags: ['tng-button'] },
  { label: 'Input text', link: '/input-text', category: 'Form', desc: 'Text box and text area with size and invalid states.', tags: ['tngInputText', 'tngTextarea'] },
  { label: 'Choice controls', link: '/choice', category: 'Form', desc: 'Binary and grouped choices that work with forms.', tags: ['tng-checkbox', 'tng-radio-button', 'tng-toggle-switch'] },
  { label: 'Select', link: '/select', category: 'Form', desc: 'Single select, multi-select with chips, and autocomplete.', tags: ['tng-select', 'tng-multi-select', 'tng-autocomplete'] },
  { label: 'Advanced inputs', link: '/input-number', category: 'Form', desc: 'Formatted number entry, input masks, one time codes and a strength meter.', tags: ['tng-input-number', 'tng-input-mask', 'tng-input-otp', 'tng-password'] },
  { label: 'Input adornments', link: '/input-decor', category: 'Form', desc: 'Floating labels, icons inside fields and joined input groups.', tags: ['tng-float-label', 'tng-icon-field', 'tng-input-group'] },
  { label: 'Select button', link: '/select-button', category: 'Form', desc: 'A segmented choice for a few options.', tags: ['tng-select-button'] },
  { label: 'Date picker', link: '/datepicker', category: 'Form', desc: 'Single dates and ranges with limits, locales and inline mode.', tags: ['tng-datepicker'] },

  { label: 'Data grid', link: '/grid', category: 'Data', desc: 'Virtual scrolling, sorting, filters, selection, column tools and CSV export.', tags: ['tng-data-grid'] },
  { label: 'Tree', link: '/tree', category: 'Data', desc: 'Expandable hierarchy with single, multiple and checkbox selection.', tags: ['tng-tree'] },
  { label: 'Gantt chart', link: '/gantt', category: 'Data', desc: 'Drag to plan: dependencies, progress, milestones and three zoom scales.', tags: ['tng-gantt'] },
  { label: 'Chart', link: '/chart', category: 'Data', desc: 'Bar, line, area, pie, doughnut and radar charts that follow your theme.', tags: ['tng-chart'] },

  { label: 'Dialog and drawer', link: '/dialog', category: 'Overlay', desc: 'Modal windows, confirmation prompts and side panels.', tags: ['tng-dialog', 'TngConfirm', 'tng-drawer'] },
  { label: 'Toast', link: '/toast', category: 'Overlay', desc: 'Stacked, auto-dismissing notifications.', tags: ['TngToast'] },
  { label: 'Tooltip and popover', link: '/tooltip', category: 'Overlay', desc: 'Hints on hover and focus, and anchored floating panels.', tags: ['tngTooltip', 'tng-popover'] },

  { label: 'Menu', link: '/menu', category: 'Navigation', desc: 'Dropdown menus with icons, separators and submenus.', tags: ['tng-menu'] },
  { label: 'Tabs and accordion', link: '/tabs', category: 'Navigation', desc: 'Switch between panels or fold content away.', tags: ['tng-tabs', 'tng-accordion'] },
  { label: 'Stepper', link: '/stepper', category: 'Navigation', desc: 'Guide people through a sequence, horizontal or vertical.', tags: ['tng-stepper'] },
  { label: 'Scroll top', link: '/scroll-top', category: 'Navigation', desc: 'A button that appears after scrolling and takes you back up.', tags: ['tng-scroll-top'] },

  { label: 'Badge and divider', link: '/badge', category: 'Display', desc: 'Counts, status dots and section dividers.', tags: ['tng-badge', 'tng-divider'] },
  { label: 'Skeleton, progress', link: '/skeleton', category: 'Display', desc: 'Loading placeholders and progress bars.', tags: ['tng-skeleton', 'tng-progress-bar'] },
  { label: 'Slider, rating, knob, toggle', link: '/slider', category: 'Form', desc: 'Range sliders, star ratings, a circular knob and pressable toggle buttons.', tags: ['tng-slider', 'tng-rating', 'tng-knob', 'tng-toggle-button'] },
  { label: 'Color picker', link: '/color-picker', category: 'Form', desc: 'Inline or popup picker with hue and saturation area, hex and RGB.', tags: ['tng-color-picker'] },
  { label: 'Listbox and tree select', link: '/list-pickers', category: 'Form', desc: 'Always-visible lists, a dropdown showing a tree, and nested cascading options.', tags: ['tng-listbox', 'tng-tree-select', 'tng-cascade-select'] },
  { label: 'Chips and file upload', link: '/chips-upload', category: 'Form', desc: 'Free-text multi-value entry, and a drag and drop file picker with previews.', tags: ['tng-chips', 'tng-file-upload'] },
  { label: 'Fieldset and inplace', link: '/fieldset-inplace', category: 'Display', desc: 'Collapsible grouped sections and click-to-edit content.', tags: ['tng-fieldset', 'tng-inplace'] },
  { label: 'Timeline, org chart, data view', link: '/data-display', category: 'Data', desc: 'Timelines, organisation charts, meters, list or grid views and tree tables.', tags: ['tng-timeline', 'tng-organization-chart', 'tng-meter-group', 'tng-data-view', 'tng-tree-table'] },
  { label: 'Order and pick lists, chips', link: '/lists-indicators', category: 'Data', desc: 'Reorder lists, move items between two lists, chips, spinners and avatar groups.', tags: ['tng-order-list', 'tng-pick-list', 'tng-chip', 'tng-progress-spinner', 'tng-avatar-group'] },
  { label: 'Image, carousel, galleria', link: '/media', category: 'Media', desc: 'Image preview, before and after compare, carousels and galleries.', tags: ['tng-image', 'tng-image-compare', 'tng-carousel', 'tng-galleria'] },
  { label: 'Menubar and mega menu', link: '/menus', category: 'Navigation', desc: 'Menu bars, tiered and context menus, mega menus and stacked panel menus.', tags: ['tng-menubar', 'tng-tiered-menu', 'tng-context-menu', 'tng-mega-menu', 'tng-panel-menu'] },
  { label: 'Dock and speed dial', link: '/dock', category: 'Navigation', desc: 'A magnifying icon dock and a floating action button that fans out.', tags: ['tng-dock', 'tng-speed-dial'] },
  { label: 'Panel, splitter, toolbar', link: '/panel', category: 'Layout', desc: 'Titled collapsible panels, resizable panes, styled scrolling and toolbars.', tags: ['tng-panel', 'tng-splitter', 'tng-scroll-panel', 'tng-toolbar'] },
  { label: 'Message, confirm popup, block UI', link: '/messages', category: 'Display', desc: 'Inline notices, anchored confirmations and a blocking cover with a spinner.', tags: ['tng-message', 'tng-confirm-popup', 'tng-block-ui'] },
];

export const CATEGORIES = ['Form', 'Data', 'Media', 'Overlay', 'Navigation', 'Layout', 'Display'];

/** Sidebar structure: the guide pages first, then the components grouped by category (each heading once). */
export const NAV: TngNavItem[] = [
  { label: 'Introduction', link: '/', icon: 'home', category: 'Get started', exact: true },
  { label: 'Theme designer', link: '/theming', icon: 'palette', category: 'Get started' },
  { label: 'App shell', link: '/shell', icon: 'menu', category: 'Get started' },
  { label: 'All components', link: '/components', icon: 'grid', category: 'Components' },
  ...CATEGORIES.flatMap((c) =>
    COMPONENTS.filter((d) => d.category === c).map((d) => ({ label: d.label, link: d.link, category: c }) as TngNavItem),
  ),
];
