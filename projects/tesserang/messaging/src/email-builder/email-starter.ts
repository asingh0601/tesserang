import { TngEmailBlock, TngEmailDesign, TngEmailMergeTag, tngEmailCreateBlock, tngEmailDefaultSettings, tngEmailParagraph } from './email-model';

/** Merge tags used by the starter newsletter. */
export const TNG_EMAIL_STARTER_TAGS: TngEmailMergeTag[] = [
  { label: 'First name', value: '{{first_name}}', sample: 'Priya' },
  { label: 'Company', value: '{{company}}', sample: 'Northwind' },
  { label: 'Unsubscribe link', value: '{{unsubscribe_url}}', sample: 'https://example.com/unsubscribe' },
];

/** A ready-made newsletter design: header, hero, two feature columns, a button, menu, social icons and a footer. */
export function tngEmailStarterNewsletter(): TngEmailDesign {
  const b = (type: Parameters<typeof tngEmailCreateBlock>[0], props: Record<string, unknown>, nested = false): TngEmailBlock =>
    tngEmailCreateBlock(type, { props, nested });
  const columns = tngEmailCreateBlock('columns', { props: { count: 2, gap: 20 } });
  columns.children![0].children!.push(
    b('heading', { text: 'Faster reports', level: 3 }, true),
    b('text', { rich: [tngEmailParagraph('Dashboards now load in under a second, even for large accounts.')], fontSize: 15 }, true),
  );
  columns.children![1].children!.push(
    b('heading', { text: 'Shared views', level: 3 }, true),
    b('text', { rich: [tngEmailParagraph('Save a filter once and share it with your whole team.')], fontSize: 15 }, true),
  );
  return {
    settings: { ...tngEmailDefaultSettings(), preheader: 'What is new this month at {{company}}', title: 'Monthly update' },
    blocks: [
      b('menu', { items: [{ label: 'Product', url: 'https://example.com/product' }, { label: 'Pricing', url: 'https://example.com/pricing' }, { label: 'Help', url: 'https://example.com/help' }] }),
      b('image', { url: 'https://placehold.co/1200x500/0d9488/ffffff?text=Spring+update', alt: 'Spring update banner', width: 552, align: 'center' }),
      b('heading', { text: 'Hi {{first_name}}, here is what is new', level: 1 }),
      b('text', {
        rich: [
          {
            kind: 'p',
            items: [[{ text: 'We shipped three improvements this month. ' }, { text: 'Read the full notes', href: 'https://example.com/changelog', underline: true }, { text: ' or skim the highlights below.' }]],
          },
          { kind: 'ul', items: [[{ text: 'Faster dashboards', bold: true }], [{ text: 'Shared saved views' }], [{ text: 'Single sign-on for teams' }]] },
        ],
      }),
      columns,
      b('button', { label: 'See what is new', url: 'https://example.com/changelog' }),
      b('divider', {}),
      b('social', {}),
      b('footer', { address: 'Northwind Ltd, 12 Harbour Road, Lisbon', legal: 'You are receiving this because you signed up at example.com.' }),
    ],
  };
}
