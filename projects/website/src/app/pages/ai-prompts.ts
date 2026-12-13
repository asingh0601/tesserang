/**
 * Copy-ready prompts for the /ai page. Plain data on purpose: tools/gen-llm.mjs reads this literal to write the
 * markdown version of the page, so keep it to strings (no interpolation, no code).
 */
export const AI_PROMPTS: { title: string; text: string }[] = [
  {
    title: 'Add a data grid',
    text: 'Add a TesseraNG data grid to my Angular app that lists my orders with sorting, filters, row selection and CSV export. Read https://tesserang.dev/AGENTS.md and https://tesserang.dev/components/grid.md first, use only standalone imports from tesserang, and show the finished component and the stylesheet setup if it is missing.',
  },
  {
    title: 'Build a form with validation',
    text: 'Build a sign-up form in my Angular app with TesseraNG controls (input text, select, date picker, checkbox, button) and reactive forms validation with error states. Read https://tesserang.dev/components/forms.md and https://tesserang.dev/components/choice.md first, and be careful with the tng-checkbox binary mode.',
  },
  {
    title: 'Set up TesseraNG in an existing project',
    text: 'Set up TesseraNG in my existing Angular project: install tesserang, add the stylesheet to angular.json, add provideTesserang with my brand colour in app.config.ts, and render one tng-button to prove it works. Follow https://tesserang.dev/AGENTS.md section 1 exactly.',
  },
  {
    title: 'Build an app shell with dark mode',
    text: 'Create an admin layout with the TesseraNG app shell (header, sidebar, body, footer), a sidebar menu from an array, a colour mode switch and a theme colour switcher. Read https://tesserang.dev/components/shell.md and https://tesserang.dev/components/theming.md. Use the data-tng-mode attribute and --tng-* tokens only for colours.',
  },
  {
    title: 'Find the right component',
    text: 'I need a way for users to pick a date range and a country from a long list. Using https://tesserang.dev/llms.txt and https://tesserang.dev/tesserang.manifest.json, tell me which TesseraNG components fit, why, and show the minimal template for each.',
  },
  {
    title: 'Show feedback and confirmations',
    text: 'Add a delete button that asks for confirmation and then shows a success toast, using TesseraNG TngConfirm and TngToast. Read https://tesserang.dev/components/toast.md and https://tesserang.dev/components/dialog.md and do not forget the host elements the two services need.',
  },
  {
    title: 'Translate the UI',
    text: 'Make my Angular app switch between English and Spanish with TesseraNG: configure provideTngI18n with language files under /i18n, add the language switcher to the header and translate one page with the tngT pipe. Read https://tesserang.dev/components/i18n.md first.',
  },
];
