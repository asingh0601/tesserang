import { TNG_WHATSAPP_MESSAGES } from './whatsapp-template';

/** Every visible or spoken text of the builder; pass a partial object to the `labels` input to translate it. */
export interface TngWhatsappLabels {
  name: string;
  nameHint: string;
  language: string;
  category: string;
  categoryMarketing: string;
  categoryUtility: string;
  categoryAuthentication: string;
  variableStyle: string;
  styleNumber: string;
  styleName: string;
  header: string;
  headerType: string;
  headerNone: string;
  headerText: string;
  headerImage: string;
  headerVideo: string;
  headerDocument: string;
  headerLocation: string;
  headerTextField: string;
  mediaUrl: string;
  mediaUrlHint: string;
  mediaExample: string;
  headerExample: string;
  body: string;
  examples: string;
  exampleFor: string;
  footer: string;
  buttons: string;
  noButtons: string;
  addQuickReply: string;
  addUrl: string;
  addPhone: string;
  addCopyCode: string;
  buttonText: string;
  buttonUrl: string;
  buttonUrlExample: string;
  buttonPhone: string;
  buttonCopyExample: string;
  quickReply: string;
  urlButton: string;
  phoneButton: string;
  copyCodeButton: string;
  remove: string;
  moveUp: string;
  moveDown: string;
  toolbar: string;
  bold: string;
  italic: string;
  strike: string;
  mono: string;
  addVariable: string;
  emoji: string;
  emojiPanel: string;
  validation: string;
  noIssues: string;
  summaryValid: string;
  summaryIssues: string;
  goToField: string;
  severityError: string;
  severityWarning: string;
  severityInfo: string;
  preview: string;
  previewMode: string;
  showVariables: string;
  showExamples: string;
  chatTheme: string;
  chatLight: string;
  chatDark: string;
  businessName: string;
  copyCodeLabel: string;
  mediaPlaceholder: string;
  characters: string;
  /** Validation messages by issue code; see `TNG_WHATSAPP_MESSAGES`. */
  messages: Record<string, string>;
}

/** The English labels. */
export const TNG_WHATSAPP_DEFAULT_LABELS: Readonly<TngWhatsappLabels> = {
  name: 'Template name',
  nameHint: 'Lowercase letters, numbers and underscores.',
  language: 'Language',
  category: 'Category',
  categoryMarketing: 'Marketing',
  categoryUtility: 'Utility',
  categoryAuthentication: 'Authentication',
  variableStyle: 'Variable style',
  styleNumber: 'Numbered {{1}}',
  styleName: 'Named {{name}}',
  header: 'Header',
  headerType: 'Header type',
  headerNone: 'None',
  headerText: 'Text',
  headerImage: 'Image',
  headerVideo: 'Video',
  headerDocument: 'Document',
  headerLocation: 'Location',
  headerTextField: 'Header text',
  mediaUrl: 'Sample image address (preview only)',
  mediaUrlHint: 'Only an https image that loads is shown in the preview.',
  mediaExample: 'Example media address or handle',
  headerExample: 'Example for the header variable',
  body: 'Body',
  examples: 'Example values',
  exampleFor: 'Example for {token}',
  footer: 'Footer',
  buttons: 'Buttons',
  noButtons: 'No buttons yet.',
  addQuickReply: 'Add quick reply',
  addUrl: 'Add URL button',
  addPhone: 'Add phone button',
  addCopyCode: 'Add copy-code button',
  buttonText: 'Button label',
  buttonUrl: 'Web address',
  buttonUrlExample: 'Example address',
  buttonPhone: 'Phone number',
  buttonCopyExample: 'Example code',
  quickReply: 'Quick reply',
  urlButton: 'URL',
  phoneButton: 'Phone',
  copyCodeButton: 'Copy code',
  remove: 'Remove',
  moveUp: 'Move up',
  moveDown: 'Move down',
  toolbar: 'Text formatting',
  bold: 'Bold',
  italic: 'Italic',
  strike: 'Strikethrough',
  mono: 'Monospace',
  addVariable: 'Add variable',
  emoji: 'Emoji',
  emojiPanel: 'Choose an emoji',
  validation: 'Checks',
  noIssues: 'No problems found.',
  summaryValid: 'The template is valid.',
  summaryIssues: '{errors} error(s), {warnings} warning(s), {infos} note(s).',
  goToField: 'Go to field',
  severityError: 'Error',
  severityWarning: 'Warning',
  severityInfo: 'Note',
  preview: 'Message preview',
  previewMode: 'Preview content',
  showVariables: 'Show variables',
  showExamples: 'Show examples',
  chatTheme: 'Chat theme',
  chatLight: 'Light',
  chatDark: 'Dark',
  businessName: 'Your business',
  copyCodeLabel: 'Copy code',
  mediaPlaceholder: 'Media preview',
  characters: '{n} of {max} characters',
  messages: { ...TNG_WHATSAPP_MESSAGES },
};

/** One emoji of the picker. */
export interface TngWhatsappEmoji {
  char: string;
  name: string;
}

/** A named group of emoji. */
export interface TngWhatsappEmojiGroup {
  label: string;
  items: TngWhatsappEmoji[];
}

const E = (list: string): TngWhatsappEmoji[] =>
  list.split('|').map((s) => {
    const i = s.indexOf(' ');
    return { char: s.slice(0, i), name: s.slice(i + 1) };
  });

/** The built-in emoji set (no network). Pass your own groups through the `emojis` input. */
export const TNG_WHATSAPP_EMOJIS: readonly TngWhatsappEmojiGroup[] = [
  {
    label: 'Smileys',
    items: E('😀 grinning face|😄 smiling face with open mouth|😊 smiling face with smiling eyes|😉 winking face|😍 heart eyes|🥰 smiling face with hearts|😎 sunglasses|🤩 star struck|🙂 slightly smiling face|😂 tears of joy|😅 grinning face with sweat|😢 crying face|😮 surprised face|🤔 thinking face|😴 sleeping face|🙏 folded hands'),
  },
  {
    label: 'Gestures',
    items: E('👍 thumbs up|👎 thumbs down|👏 clapping hands|🙌 raised hands|👋 waving hand|🤝 handshake|✌️ victory hand|👌 ok hand|💪 flexed biceps|👀 eyes|🤞 crossed fingers|☝️ index pointing up|👉 pointing right|👇 pointing down|✍️ writing hand|🙋 person raising hand'),
  },
  {
    label: 'Symbols',
    items: E('❤️ red heart|🧡 orange heart|💙 blue heart|💚 green heart|⭐ star|✨ sparkles|🔥 fire|🎉 party popper|✅ check mark|❌ cross mark|⚠️ warning|❗ exclamation mark|❓ question mark|➕ plus|➡️ right arrow|🔔 bell'),
  },
  {
    label: 'Objects',
    items: E('📦 package|🚚 delivery truck|🛒 shopping cart|💳 credit card|💰 money bag|🎁 gift|🏷️ price tag|📅 calendar|⏰ alarm clock|📍 pin|📞 telephone|📧 e-mail|🔑 key|🔒 lock|📄 document|📷 camera'),
  },
  {
    label: 'Places and food',
    items: E('🏠 house|🏢 office building|✈️ airplane|🚗 car|🌍 globe|☀️ sun|🌧️ rain cloud|🌟 glowing star|☕ coffee|🍕 pizza|🍔 hamburger|🍎 apple|🎂 birthday cake|🥗 salad|🍽️ plate with cutlery|🥂 clinking glasses'),
  },
];
