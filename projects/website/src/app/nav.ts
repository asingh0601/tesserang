import { TngNavItem } from 'tesserang';
import { registerEn } from './shared/site-i18n';
import en from './nav.en.json';

registerEn('nav', en);

const camelSlug = (s: string): string => {
  const r = s.replace(/^\//, '').replace(/[-\s]+(.)/g, (_m, c: string) => c.toUpperCase());
  return r.charAt(0).toLowerCase() + r.slice(1);
};

/** Translation key of a page's label (`nav.items.<page>.label`); '/' is `home`. */
export const navLabelKey = (link: string): string => `nav.items.${link === '/' ? 'home' : camelSlug(link)}.label`;
/** Translation key of a page's card description. */
export const navDescKey = (link: string): string => `nav.items.${link === '/' ? 'home' : camelSlug(link)}.desc`;
/** Translation key of a category heading; the English category name stays the id used for grouping and colours. */
export const categoryKey = (category: string): string => `nav.categories.${camelSlug(category)}`;

/** The sidebar items with label and category heading in the active language (the English label is added to the keywords so English search keeps working). */
export function translateNav(items: TngNavItem[], t: (key: string) => string): TngNavItem[] {
  return items.map((i) => ({
    ...i,
    label: i.link ? t(navLabelKey(i.link)) : i.label,
    category: i.category ? t(categoryKey(i.category)) : i.category,
    keywords: `${i.keywords ?? ''} ${i.label}`.trim(),
  }));
}

export interface ComponentDoc {
  label: string;
  link: string;
  category: string;
  desc: string;
  /** Component names shown on the overview card. */
  tags: string[];
  /** Extra words the docs search matches (not shown). */
  keywords?: string;
}

/** Every component page, in the order the overview and the sidebar list them. */
export const COMPONENTS: ComponentDoc[] = [
  { label: 'Button', link: '/button', category: 'Form', desc: 'Variants, sizes and a loading state for buttons and links.', tags: ['tng-button'] },
  { label: 'Input text', link: '/input-text', category: 'Form', desc: 'Text box and text area with size and invalid states.', tags: ['tngInputText', 'tngTextarea'] },
  { label: 'Forms integration', link: '/forms', category: 'Form', desc: 'ngModel, reactive forms and Signal Forms with the same controls.', tags: ['formField', 'ngModel', 'formControl'] },
  { label: 'Captcha', link: '/captcha', category: 'Form', desc: 'Cloudflare Turnstile or Google reCAPTCHA v3 through one component.', tags: ['tng-captcha'], keywords: 'captcha recaptcha turnstile cloudflare google bot spam verification' },
  { label: 'Choice controls', link: '/choice', category: 'Form', desc: 'Binary and grouped choices that work with forms.', tags: ['tng-checkbox', 'tng-radio-button', 'tng-toggle-switch'] },
  { label: 'Select', link: '/select', category: 'Form', desc: 'Single select, multi-select with chips, and autocomplete.', tags: ['tng-select', 'tng-multi-select', 'tng-autocomplete'] },
  { label: 'Advanced inputs', link: '/input-number', category: 'Form', desc: 'Formatted number entry, input masks, one time codes and a strength meter.', tags: ['tng-input-number', 'tng-input-mask', 'tng-input-otp', 'tng-password'] },
  { label: 'Input adornments', link: '/input-decor', category: 'Form', desc: 'Floating labels, icons inside fields and joined input groups.', tags: ['tng-float-label', 'tng-icon-field', 'tng-input-group'] },
  { label: 'Select button', link: '/select-button', category: 'Form', desc: 'A segmented choice for a few options.', tags: ['tng-select-button'] },
  { label: 'Date picker', link: '/datepicker', category: 'Form', desc: 'Single dates and ranges with limits, locales and inline mode.', tags: ['tng-datepicker'] },

  { label: 'Data grid', link: '/grid', category: 'Data', desc: 'Virtual scrolling, sorting, filters, selection, column tools and CSV export.', tags: ['tng-data-grid'] },
  { label: 'Tree', link: '/tree', category: 'Data', desc: 'Expandable hierarchy with single, multiple and checkbox selection.', tags: ['tng-tree'] },
  { label: 'Translation', link: '/i18n', category: 'Layout', desc: 'Built-in language layer: pass your JSON, switch language, no extra packages.', tags: ['TngI18n', 'tngT', 'tng-language-switcher'], keywords: 'i18n internationalization translation translate language locale localization multilingual messages json' },
  { label: 'Header tools', link: '/header-tools', category: 'Layout', desc: 'Language switcher, colour mode, theme colour, text size and notification bell.', tags: ['tng-language-switcher', 'tng-color-mode-switch', 'tng-theme-changer', 'tng-text-zoom', 'tng-notification-bell'] },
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
  { label: 'Tag, avatar, card, stat', link: '/display', category: 'Display', desc: 'Labels, avatars, cards, stat tiles, segmented controls, breadcrumbs and code blocks.', tags: ['tng-tag', 'tng-avatar', 'tng-card', 'tng-stat', 'tng-segmented', 'tng-breadcrumb', 'tng-code-block'] },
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
  { label: 'Terminal, editor, helpers', link: '/extras', category: 'Form', desc: 'Terminal, virtual scroller, rich-text editor, ripple, focus trap, key filter and more.', tags: ['tng-terminal', 'tng-virtual-scroller', 'tng-editor', 'tngRipple', 'tngKeyFilter'] },
  { label: 'Split button', link: '/split-button', category: 'Form', desc: 'A button with a menu of related actions.', tags: ['tng-split-button'] },
  { label: 'Ifta label', link: '/ifta-label', category: 'Form', desc: 'A label that sits inside the top of the field.', tags: ['tng-ifta-label'] },
  { label: 'Style class', link: '/style-class', category: 'Display', desc: 'Toggle or add a CSS class on another element from a click.', tags: ['TngStyleClass'] },
  { label: 'Dynamic dialog', link: '/dynamic-dialog', category: 'Overlay', desc: 'Open any component in a dialog from code and get its result.', tags: ['TngDialogService'] },
  { label: 'Command palette', link: '/command-palette', category: 'Overlay', desc: 'A Ctrl+K style searchable list of commands.', tags: ['tng-command-palette'] },
  { label: 'Time picker', link: '/time-picker', category: 'Form', desc: 'Hours, minutes and optional seconds, 12 or 24 hour.', tags: ['tng-time-picker'] },
  { label: 'Mention', link: '/mention', category: 'Form', desc: 'A text area that suggests names after an @ or other trigger.', tags: ['tng-mention'] },
  { label: 'Kanban board', link: '/kanban', category: 'Data', desc: 'Columns of cards you drag between lists.', tags: ['tng-kanban'] },
  { label: 'Signature pad', link: '/signature-pad', category: 'Form', desc: 'Draw a signature with mouse, touch or pen.', tags: ['tng-signature-pad'] },
  { label: 'Scheduler', link: '/scheduler', category: 'Data', desc: 'Month, week and day calendar views with events.', tags: ['tng-scheduler'] },
  { label: 'Product tour', link: '/tour', category: 'Overlay', desc: 'Highlight parts of the page step by step to guide new users.', tags: ['tng-tour'] },
  { label: 'Empty state and result', link: '/empty-state', category: 'Display', desc: 'Standard layouts for no data, success, error and not found.', tags: ['tng-empty-state', 'tng-result'] },
  { label: 'Sparkline and gauge', link: '/sparkline', category: 'Data', desc: 'Tiny trend lines and dial gauges drawn as SVG.', tags: ['tng-sparkline', 'tng-gauge'] },
  { label: 'QR code', link: '/qr-code', category: 'Display', desc: 'A QR code generated in the browser, no image service.', tags: ['tng-qr-code'] },
  { label: 'Filter builder', link: '/filter-builder', category: 'Data', desc: 'An and/or rule editor that builds a query for a grid or an API.', tags: ['tng-filter-builder'] },
  { label: 'Form builder', link: '/form-builder', category: 'Form', desc: 'Render a whole form from a JSON schema, with validation.', tags: ['tng-form-builder'] },
  { label: 'File manager', link: '/file-manager', category: 'Data', desc: 'Folders, breadcrumbs, upload, rename, delete and preview of files.', tags: ['tng-file-manager'] },
  { label: 'Pricing table', link: '/pricing-table', category: 'Display', desc: 'Plan cards with a billing toggle and a feature list.', tags: ['tng-pricing-table'] },
  { label: 'Comment thread', link: '/comment-thread', category: 'Display', desc: 'Nested comments with replies, edit and delete.', tags: ['tng-comment-thread'] },
  { label: 'Notification list', link: '/notification-list', category: 'Display', desc: 'A notification centre list with read, unread and grouping.', tags: ['tng-notification-list'] },
  { label: 'Activity feed', link: '/activity-feed', category: 'Display', desc: 'A step by step history of what happened and who did it.', tags: ['tng-activity-feed'] },
  { label: 'Flow editor', link: '/flow-editor', category: 'Data', desc: 'Drag nodes and connect them with edges: diagrams and workflows.', tags: ['tng-flow-editor'] },
  { label: 'Heatmap, treemap, funnel and Sankey', link: '/viz', category: 'Data', desc: 'Four more chart types drawn as SVG without a chart library.', tags: ['tng-heatmap', 'tng-treemap', 'tng-funnel', 'tng-sankey'] },
  { label: 'Mind map', link: '/mind-map', category: 'Data', desc: 'A branching map of ideas you can expand, collapse and edit.', tags: ['tng-mind-map'] },
  { label: 'Hotkeys', link: '/hotkey', category: 'Navigation', desc: 'Keyboard shortcuts on any element and an overlay that lists them.', tags: ['tngHotkey', 'tng-hotkey-cheatsheet'] },
  { label: 'Copy button', link: '/copy-button', category: 'Display', desc: 'Copy text to the clipboard with feedback.', tags: ['tng-copy-button'] },
  { label: 'Highlight', link: '/highlight', category: 'Display', desc: 'Mark the part of a text that matches a search.', tags: ['tng-highlight-text', 'tngHighlight'] },
  { label: 'Infinite scroll', link: '/infinite-scroll', category: 'Data', desc: 'Load more rows when the user nears the end of a list.', tags: ['tngInfiniteScroll'] },
  { label: 'Masonry', link: '/masonry', category: 'Layout', desc: 'A column layout that packs items of different heights.', tags: ['tng-masonry'] },
  { label: 'Window', link: '/window', category: 'Overlay', desc: 'A draggable, resizable window with minimise and maximise.', tags: ['tng-window'] },
  { label: 'Diff viewer', link: '/diff-viewer', category: 'Display', desc: 'Compare two texts side by side or inline.', tags: ['tng-diff-viewer'] },
  { label: 'Markdown editor', link: '/markdown-editor', category: 'Form', desc: 'Write markdown with a toolbar and a live safe preview.', tags: ['tng-markdown-editor'] },
  { label: 'Tag and email input', link: '/tag-input', category: 'Form', desc: 'Type values that turn into removable, validated chips.', tags: ['tng-tag-input'] },
  { label: 'Phone input', link: '/phone-input', category: 'Form', desc: 'A phone number with a country picker, formatting and validation.', tags: ['tng-phone-input'] },
  { label: 'Currency input', link: '/currency-input', category: 'Form', desc: 'An amount with a currency symbol, grouping and locale rules.', tags: ['tng-currency-input'] },
  { label: 'Address autocomplete', link: '/address-autocomplete', category: 'Form', desc: 'Suggest addresses from any provider you plug in.', tags: ['tng-address-autocomplete'] },
  { label: 'Cookie consent', link: '/cookie-consent', category: 'Overlay', desc: 'A consent banner with categories and a saved choice.', tags: ['tng-cookie-consent'] },
  { label: 'What\'s new', link: '/whats-new', category: 'Overlay', desc: 'A changelog popup that shows only unseen entries.', tags: ['tng-whats-new'] },
  { label: 'Status banner', link: '/status-banner', category: 'Display', desc: 'A site wide banner for incidents, maintenance and news.', tags: ['tng-status-banner'] },
  { label: 'Rich text editor', link: '/rich-text-editor', category: 'Form', desc: 'A WYSIWYG editor with tables, images, links and clean paste.', tags: ['tng-rich-text-editor'] },
  { label: 'Spreadsheet', link: '/spreadsheet', category: 'Data', desc: 'Cells with ranges, copy and paste, fill handle and formulas.', tags: ['tng-spreadsheet'] },
  { label: 'Selection toolbar', link: '/selection-toolbar', category: 'Data', desc: 'A bulk action bar that appears when rows are selected.', tags: ['tng-selection-toolbar'] },
  { label: 'Saved views', link: '/saved-views', category: 'Data', desc: 'Save, name, share and restore grid filters, sorts and columns.', tags: ['tng-saved-views'] },
  { label: 'Waterfall, candlestick, bullet and radar', link: '/charts-extra', category: 'Data', desc: 'Four more chart types drawn as SVG.', tags: ['tng-waterfall', 'tng-candlestick', 'tng-bullet', 'tng-radar'] },
  { label: 'Map and location picker', link: '/geo', category: 'Data', desc: 'A coloured region map and a latitude and longitude picker.', tags: ['tng-choropleth', 'tng-location-picker'] },
  { label: 'Media player', link: '/media-player', category: 'Media', desc: 'Audio and video with captions, speed control and a waveform.', tags: ['tng-media-player'] },
  { label: 'Image cropper', link: '/image-cropper', category: 'Media', desc: 'Crop, rotate and zoom an image before upload.', tags: ['tng-image-cropper'] },
  { label: 'Account blocks', link: '/auth-blocks', category: 'Display', desc: 'Login card, code verification, profile menu, API keys and sessions.', tags: ['tng-login-card', 'tng-otp-verify', 'tng-profile-menu', 'tng-api-key-list', 'tng-session-list'] },
  { label: 'Page blocks', link: '/site-blocks', category: 'Layout', desc: 'Hero, feature grid, FAQ, testimonials, footer and a docs layout.', tags: ['tng-hero', 'tng-feature-grid', 'tng-faq', 'tng-testimonials', 'tng-site-footer', 'tng-docs-layout'] },
  { label: 'Countdown', link: '/countdown', category: 'Display', desc: 'Count down to a date, or time a task, with callbacks.', tags: ['tng-countdown'] },
  { label: 'Rating summary', link: '/rating-summary', category: 'Display', desc: 'Average, count and a histogram of star ratings.', tags: ['tng-rating-summary'] },
  { label: 'Range slider', link: '/date-range-slider', category: 'Form', desc: 'Pick a number or date range by dragging two handles.', tags: ['tng-date-range-slider'] },
  { label: 'Print report', link: '/print-report', category: 'Layout', desc: 'A paged layout with headers, footers and page breaks for printing.', tags: ['tng-print-report'] },
  { label: 'Email builder', link: '/email-builder', category: 'Data', desc: 'Drag and drop blocks to design an email and export email safe HTML.', tags: ['tng-email-builder'] },
  { label: 'WhatsApp template builder', link: '/whatsapp-builder', category: 'Data', desc: 'Design a WhatsApp message template with variables and buttons, with a live preview.', tags: ['tng-whatsapp-builder'] },
  { label: 'SMS composer', link: '/sms-builder', category: 'Form', desc: 'Write a text message with segment counting, encoding warnings and merge fields.', tags: ['tng-sms-builder'] },
  { label: 'Chat and AI messages', link: '/chat', category: 'Display', desc: 'Message thread, prompt composer with attachments, streaming Markdown message, typing indicator, suggested prompts and source citations.', tags: ['tng-chat-thread', 'tng-chat-composer', 'tng-ai-message', 'tng-typing-indicator', 'tng-prompt-suggestions', 'tng-citations'] },
  { label: 'JSON viewer and editor', link: '/json-viewer', category: 'Data', desc: 'Browse and edit JSON as a collapsible tree with search, copy and path display.', tags: ['tng-json-viewer'] },
  { label: 'Cron builder', link: '/cron-builder', category: 'Form', desc: 'Build a cron expression with fields and presets, with a plain language description and next run times.', tags: ['tng-cron-builder'] },
  { label: 'Regex tester', link: '/regex-tester', category: 'Form', desc: 'Try a regular expression on sample text with highlighted matches and groups.', tags: ['tng-regex-tester'] },
  { label: 'Code editor', link: '/code-editor', category: 'Form', desc: 'A light code editor with line numbers and syntax highlighting, no external dependency.', tags: ['tng-code-editor'] },
  { label: 'Recurrence editor', link: '/recurrence-editor', category: 'Form', desc: 'Edit a repeating event rule (RRULE) with a readable summary and upcoming dates.', tags: ['tng-recurrence-editor'] },
  { label: 'Import wizard', link: '/import-wizard', category: 'Data', desc: 'Import a CSV file in steps: upload, map columns, preview errors, confirm.', tags: ['tng-import-wizard'] },
  { label: 'Export dialog', link: '/export-dialog', category: 'Data', desc: 'Choose a format and columns, then export rows as CSV, JSON or a printable table.', tags: ['tng-export-dialog'] },
  { label: 'Permissions matrix', link: '/permissions-matrix', category: 'Data', desc: 'A grid of roles against permissions with group toggles and keyboard support.', tags: ['tng-permissions-matrix'] },
  { label: 'Lightbox', link: '/lightbox', category: 'Media', desc: 'Open images full screen with zoom, swipe, thumbnails and captions.', tags: ['tng-lightbox'] },
  { label: 'File preview', link: '/file-preview', category: 'Media', desc: 'Preview images, PDFs, text and video from a URL or a File.', tags: ['tng-file-preview'] },
  { label: 'Line items', link: '/line-items', category: 'Form', desc: 'An invoice style table of items with quantity, price, tax, discount and totals.', tags: ['tng-line-items'] },
  { label: 'Card, IBAN and VAT inputs', link: '/payment-inputs', category: 'Form', desc: 'Inputs that format and validate card numbers, IBANs and VAT ids.', tags: ['tng-card-input', 'tng-iban-input', 'tng-vat-input'] },
  { label: 'Checkout stepper', link: '/checkout-stepper', category: 'Navigation', desc: 'A multi step checkout flow with a summary and per step validation.', tags: ['tng-checkout-stepper'] },
  { label: 'Order tracking', link: '/order-tracking', category: 'Display', desc: 'A shipment timeline with status, dates and carrier events.', tags: ['tng-order-tracking'] },
  { label: 'Quantity stepper', link: '/quantity-stepper', category: 'Form', desc: 'A compact minus, number, plus control with limits and long press repeat.', tags: ['tng-quantity-stepper'] },
  { label: 'Time slot picker', link: '/slot-picker', category: 'Form', desc: 'Pick a day and a free time slot, with time zone display and disabled slots.', tags: ['tng-slot-picker'] },
  { label: 'Availability grid', link: '/availability-grid', category: 'Form', desc: 'Mark weekly available hours by painting cells in a day by time grid.', tags: ['tng-availability-grid'] },
  { label: 'Resource timeline', link: '/resource-timeline', category: 'Data', desc: 'Rooms or staff as rows and time across, with bookings you drag and resize.', tags: ['tng-resource-timeline'] },
  { label: 'Network graph', link: '/network-graph', category: 'Data', desc: 'A force laid out graph of nodes and links with zoom, drag and selection.', tags: ['tng-network-graph'] },
  { label: 'Calendar heatmap', link: '/calendar-heatmap', category: 'Data', desc: 'A year of daily values as a grid of coloured squares.', tags: ['tng-calendar-heatmap'] },
  { label: 'Live announcer', link: '/live-announcer', category: 'Display', desc: 'Announce messages to screen readers through a shared live region.', tags: ['TngLiveAnnouncer'] },
  { label: 'Skip links', link: '/skip-links', category: 'Navigation', desc: 'Links that appear on focus and jump past repeated page content.', tags: ['tng-skip-links'] },
  { label: 'Shortcuts dialog', link: '/shortcuts-dialog', category: 'Overlay', desc: 'A cheat sheet of keyboard shortcuts opened with a key, grouped and searchable.', tags: ['tng-shortcuts-dialog'] },
  { label: 'Sortable list', link: '/sortable-list', category: 'Data', desc: 'Reorder items by drag and drop or by keyboard.', tags: ['tng-sortable-list'] },
  { label: 'Contrast checker', link: '/contrast-checker', category: 'Form', desc: 'Check the WCAG contrast of a text and background colour pair and suggest fixes.', tags: ['tng-contrast-checker'] },
  { label: 'Form wizard with autosave', link: '/form-wizard', category: 'Form', desc: 'A multi step form with per step validation, draft autosave and a saved status indicator.', tags: ['tng-form-wizard', 'tng-autosave-indicator'] },
  { label: 'Address book', link: '/address-book', category: 'Form', desc: 'Pick, add, edit and delete saved addresses, with a default address.', tags: ['tng-address-book'] },
  { label: 'Permission tags', link: '/permission-tags', category: 'Form', desc: 'Edit a set of permissions as tags with grouped suggestions and implied permissions.', tags: ['tng-permission-tags'] },
  { label: 'KPI grid', link: '/kpi-grid', category: 'Data', desc: 'A grid of KPI cards you reorder by drag or keyboard.', tags: ['tng-kpi-grid'] },
  { label: 'Drillable donut chart', link: '/donut-chart', category: 'Data', desc: 'A donut chart with a legend that drills into a slice.', tags: ['tng-donut-chart'] },
  { label: 'Goal progress rings', link: '/progress-rings', category: 'Data', desc: 'Concentric rings that show progress towards several goals.', tags: ['tng-progress-rings'] },
  { label: 'Comment editor and reactions', link: '/comment-editor', category: 'Form', desc: 'A comment box with mentions, attachments, and emoji reactions for a message.', tags: ['tng-comment-editor', 'tng-reactions'] },
  { label: 'Poll', link: '/poll', category: 'Display', desc: 'A poll with single or multiple choice, results bars and a closing time.', tags: ['tng-poll'] },
  { label: 'Changelog', link: '/changelog', category: 'Display', desc: 'A release notes timeline with versions, change types and filters.', tags: ['tng-changelog'] },
  { label: 'Dashboard grid', link: '/dashboard-grid', category: 'Layout', desc: 'A grid of widgets you drag and resize, with layout save and restore.', tags: ['tng-dashboard-grid'] },
  { label: 'Icons', link: '/icons', category: 'Display', desc: 'The optional tesserang-icons package: the TesseraNG pack plus Lucide, Tabler, Heroicons, Bootstrap, Material, Phosphor and more, all used by plain name, e.g. tng-icon name="home".', tags: ['tng-icon'] },
  { label: 'Compare split', link: '/compare-split', category: 'Layout', desc: 'Show two pieces of content side by side with a draggable divider.', tags: ['tng-compare-split'] },
  { label: 'Bottom sheet', link: '/bottom-sheet', category: 'Overlay', desc: 'A sheet that slides up from the bottom with snap points, built for phones.', tags: ['tng-bottom-sheet'] },
  { label: 'Instant checkout', link: '/instant-checkout', category: 'Form', desc: 'Pay buttons for Razorpay, PayPal, Stripe, Google Pay, Apple Pay and UPI, with your server creating and verifying the order.', tags: ['tng-instant-checkout', 'TngPaymentGateways'] },
];

/** Extra words the docs search and the sidebar filter match, so a page is found by any name people use for it. */
export const SYNONYMS: Record<string, string> = {
  '/header-tools': 'header tools dark mode switcher light dark theme toggle color mode appearance night mode language switcher language picker locale translate font size increase decrease bigger smaller text size text zoom accessibility zoom a+ a- notification bell notifications alerts inbox bell badge theme changer brand colour color palette',
  '/i18n': 'i18n internationalization internationalisation translation translate translator language languages locale localization localisation l10n multilingual messages json ngx-translate transloco switch language tngT pipe',
  '/ai': 'ai agents llm llms.txt agents.md mcp model context protocol claude code cursor copilot chatgpt copilot prompt prompts manifest markdown machine readable documentation for ai coding assistant vibe coding',
  '/variants': 'variants states tag dot icon colour message title action avatar status tone card interactive tabs lazy keep alive select button badge table bare sticky row state cards choice cards clearable checkbox size switch label hint',
  '/layout': 'layout grid container row col stack cluster spacing utilities bootstrap migrate tokens shadows tones subtle emphasis responsive breakpoint flex',
  '/theming': 'theme theming colour color brand palette dark mode light mode tokens css variables design tokens customise customize designer',
  '/shell': 'app shell layout header navbar sidebar footer body search bar notification bell language switcher theme changer dark mode toggle text zoom admin layout dashboard layout',
  '/button': 'button buttons click action primary outline danger loading spinner link button',
  '/input-text': 'input text field textbox text box textarea multiline form field',
  '/forms': 'forms ngModel reactive forms signal forms formField formControl validation two-way binding',
  '/captcha': 'captcha recaptcha turnstile cloudflare google bot spam human verification robot',
  '/choice': 'checkbox radio radio button toggle switch on off boolean choice',
  '/select': 'select dropdown drop-down combobox combo box multiselect multi select autocomplete auto complete typeahead picker listbox',
  '/input-number': 'input number numeric spinner stepper currency mask otp pin code password input mask phone masked input',
  '/input-decor': 'float label floating label ifta label icon field input group addon prepend append prefix suffix input adornment',
  '/select-button': 'select button segmented toggle group button group choice buttons',
  '/datepicker': 'date picker datepicker calendar date time datetime range date range month year picker',
  '/grid': 'data grid table datatable data table sort filter paging pagination virtual scroll csv export excel spreadsheet rows columns resize',
  '/tree': 'tree treeview tree view hierarchy folders nodes checkbox tree',
  '/gantt': 'gantt chart timeline schedule project plan tasks dependencies milestones',
  '/chart': 'chart charts graph bar line pie doughnut donut radar area analytics plot data visualisation visualization',
  '/dialog': 'dialog modal popup pop-up lightbox window confirm overlay',
  '/toast': 'toast notification snackbar message alert flash growl',
  '/tooltip': 'tooltip hint hover help popover tip',
  '/menu': 'menu popup menu context menu right click dropdown menu',
  '/menus': 'menu menubar navbar mega menu tiered menu panel menu navigation sidebar menu',
  '/tabs': 'tabs tab view tabview tab panel tablist accordion',
  '/stepper': 'stepper steps wizard progress steps multi step form',
  '/scroll-top': 'scroll top back to top scroll to top button scroll panel scrollbar',
  '/badge': 'badge tag chip label status pill overlay badge',
  '/display': 'tag avatar card stat statistic kpi segmented breadcrumb code block code snippet',
  '/skeleton': 'skeleton loading placeholder shimmer spinner progress',
  '/slider': 'slider range knob dial rating stars toggle',
  '/color-picker': 'color picker colour picker palette hex rgb hsl',
  '/list-pickers': 'listbox list box tree select cascade select picker dropdown',
  '/chips-upload': 'chips tags input file upload drag drop dropzone attachment',
  '/fieldset-inplace': 'fieldset inplace inline edit edit in place group box',
  '/data-display': 'data view org chart organization chart tree table timeline paginator pagination list grid',
  '/lists-indicators': 'order list pick list transfer list reorder drag progress bar spinner meter group',
  '/media': 'image carousel galleria gallery slider slideshow image compare before after preview lightbox photos',
  '/dock': 'dock speed dial floating action button fab mac dock',
  '/panel': 'panel splitter resizable panes toolbar divider card container accordion',
  '/messages': 'message messages inline alert banner notice info warning error success',
  '/extras': 'terminal console editor rich text editor wysiwyg virtual scroller ripple focus trap auto focus animate on scroll block ui',
  '/split-button': 'split button dropdown button button menu actions',
  '/ifta-label': 'ifta label inside label top label field label',
  '/style-class': 'style class toggle class css class animation toggle visibility',
  '/dynamic-dialog': 'dynamic dialog dialog service open dialog from code modal service',
  '/command-palette': 'command palette ctrl k cmd k quick open spotlight search commands',
  '/time-picker': 'time picker time hours minutes seconds clock am pm',
  '/mention': 'mention at mention autocomplete textarea tag people hashtag',
  '/kanban': 'kanban board trello cards columns drag and drop task board',
  '/signature-pad': 'signature pad signature draw sign canvas handwriting',
  '/scheduler': 'scheduler calendar events agenda month week day view timetable booking',
  '/tour': 'product tour onboarding walkthrough guide spotlight tutorial intro joyride coach marks',
  '/empty-state': 'empty state result page 404 403 500 success error no data not found illustration',
  '/sparkline': 'sparkline gauge mini chart trend dial meter speedometer kpi',
  '/qr-code': 'qr code qrcode barcode scan generator',
  '/filter-builder': 'filter builder query builder rule builder and or conditions advanced search filters expression',
  '/form-builder': 'form builder schema form json form dynamic form generator forms from json survey builder',
  '/file-manager': 'file manager file explorer file browser folders upload rename delete drive finder documents',
  '/pricing-table': 'pricing table plans pricing cards subscription tiers billing monthly yearly price comparison',
  '/comment-thread': 'comment thread comments replies discussion conversation reviews feedback chat nested comments',
  '/notification-list': 'notification list notification center notification centre inbox alerts feed unread read',
  '/activity-feed': 'activity feed activity log history audit trail timeline updates events log stream',
  '/flow-editor': 'flow editor flowchart diagram node editor workflow builder node graph react flow drag nodes connect edges pipeline',
  '/viz': 'heatmap treemap funnel sankey charts conversion funnel flow diagram calendar heatmap github contributions tree map',
  '/mind-map': 'mind map mindmap brainstorm ideas tree diagram outline concept map',
  '/hotkey': 'hotkey hotkeys keyboard shortcut shortcuts key bindings key combo cheat sheet cheatsheet accelerator',
  '/copy-button': 'copy button copy to clipboard clipboard copy text copy code',
  '/highlight': 'highlight mark search match text highlighter find in page keyword highlight',
  '/infinite-scroll': 'infinite scroll endless scroll load more lazy loading pagination scroll to load virtual',
  '/masonry': 'masonry grid pinterest layout waterfall columns tiles packed layout gallery layout',
  '/window': 'window floating window draggable resizable window minimize maximize panel mdi desktop window',
  '/diff-viewer': 'diff viewer diff compare text compare side by side git diff changes merge patch',
  '/markdown-editor': 'markdown editor markdown md editor preview wysiwyg write rich text',
  '/tag-input': 'tag input email input chips input tags multi value recipients token field emails',
  '/phone-input': 'phone input telephone number country code dial code international phone mobile number e164 flag',
  '/currency-input': 'currency input money amount price input dollars euro decimal localized number',
  '/address-autocomplete': 'address autocomplete address search places google places mapbox location lookup street postal zip geocoding',
  '/cookie-consent': 'cookie consent cookie banner gdpr privacy consent ccpa tracking preferences cookies notice',
  '/whats-new': 'whats new changelog release notes updates announcements product updates what is new',
  '/status-banner': 'status banner announcement banner alert bar maintenance incident notice site wide banner news bar',
  '/rich-text-editor': 'rich text editor wysiwyg html editor text editor editor formatting bold italic toolbar word processor',
  '/spreadsheet': 'spreadsheet excel sheet cells formulas google sheets table editor grid formulas sum',
  '/selection-toolbar': 'selection toolbar bulk actions bulk action bar selected rows batch actions multi select toolbar',
  '/saved-views': 'saved views saved filters views presets bookmarks filter presets named views',
  '/charts-extra': 'waterfall candlestick stock chart ohlc bullet chart radar chart spider chart finance bridge chart',
  '/geo': 'map choropleth region map location picker latitude longitude coordinates geo map tile map us states world map pin',
  '/media-player': 'media player audio player video player captions subtitles vtt waveform playlist podcast',
  '/image-cropper': 'image cropper crop image avatar upload crop rotate zoom photo editor',
  '/auth-blocks': 'login sign in sign up register forgot password otp verification code profile menu api keys sessions account settings auth',
  '/site-blocks': 'hero feature grid faq testimonials footer docs layout landing page marketing page sections blocks',
  '/countdown': 'countdown timer count down clock timer launch deadline stopwatch',
  '/rating-summary': 'rating summary reviews stars histogram average rating review summary',
  '/date-range-slider': 'range slider date range slider two handles min max slider price range dual slider',
  '/print-report': 'print report print layout page breaks a4 pdf report header footer page numbers printable',
  '/playground': 'playground live editor sandbox try it online code editor repl stackblitz',
  '/email-builder': 'email builder email designer newsletter builder email template editor drag drop email html email mailchimp blocks transactional email',
  '/whatsapp-builder': 'whatsapp builder whatsapp template message template whatsapp business cloud api template buttons quick reply chat template',
  '/sms-builder': 'sms builder sms composer text message segments gsm unicode character count twilio bulk sms message length',
};

/** A calm accent per category, used for the small dots and badges. */
export const CATEGORY_HUE: Record<string, string> = {
  'Get started': '#0369a1',
  Components: '#0369a1',
  Form: '#0369a1',
  Data: '#0f766e',
  Media: '#6d5acd',
  Overlay: '#9a3412',
  Navigation: '#1e3a8a',
  Layout: '#475569',
  Display: '#166534',
};

/** Every word a page can be found by: its tags, extra keywords and synonyms. */
export function keywordsFor(link: string | undefined, d?: ComponentDoc): string {
  const doc = d ?? COMPONENTS.find((c) => c.link === link);
  return [doc?.tags.join(' '), doc?.keywords, link ? SYNONYMS[link] : ''].filter(Boolean).join(' ');
}

export const CATEGORIES = ['Form', 'Data', 'Media', 'Overlay', 'Navigation', 'Layout', 'Display'];

/** Sidebar structure: the guide pages first, then the components grouped by category (each heading once). */
export const NAV: TngNavItem[] = [
  { label: 'Introduction', link: '/', icon: 'home', category: 'Get started', exact: true, keywords: 'home start install getting started overview' },
  { label: 'Theme designer', link: '/theming', icon: 'palette', category: 'Get started', keywords: keywordsFor('/theming') },
  { label: 'Variants and states', link: '/variants', icon: 'sliders', category: 'Get started', keywords: keywordsFor('/variants') },
  { label: 'Layout layer and tokens', link: '/layout', icon: 'layers', category: 'Get started', keywords: keywordsFor('/layout') },
  { label: 'App shell', link: '/shell', icon: 'menu', category: 'Get started', keywords: keywordsFor('/shell') },
  { label: 'AI agents', link: '/ai', icon: 'zap', category: 'Get started', keywords: keywordsFor('/ai') },
  { label: 'All components', link: '/components', icon: 'grid', category: 'Components', keywords: 'overview list index catalogue catalog' },
  ...CATEGORIES.flatMap((c) =>
    COMPONENTS.filter((d) => d.category === c).map((d) => ({ label: d.label, link: d.link, category: c, keywords: keywordsFor(d.link, d) }) as TngNavItem),
  ),
];

/** API reference for pages that are not component cards. */
export const EXTRA_API_TAGS: Record<string, string[]> = {
  '/shell': ['tng-app-shell', 'tng-header', 'tng-sidebar', 'tng-body', 'tng-footer', 'tng-search'],
};
