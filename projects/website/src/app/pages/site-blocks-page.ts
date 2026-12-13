import { Component } from '@angular/core';
import { TngBreadcrumb, TngButton, TngNavItem } from 'tesserang';
import { TngDocsLayout, TngFaq, TngFaqItem, TngFeature, TngFeatureGrid, TngFooterColumn, TngHero, TngSiteFooter, TngSocialLink, TngTestimonial, TngTestimonials, tngFaqJsonLd } from 'tesserang/blocks';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngHero, TngFeatureGrid, TngFaq, TngTestimonials, TngSiteFooter, TngDocsLayout, TngBreadcrumb, TngButton, DemoBlock],
  template: `
    <h1>Page blocks</h1>
    <p class="lead">
      Six blocks for marketing and documentation sites: hero, feature grid, FAQ, testimonials, footer and a three pane docs layout.
      All text comes from inputs and projected slots, so nothing is hard coded and every label can be translated.
    </p>

    <h2>Hero</h2>
    <web-demo title="Centered with grid pattern" [code]="heroCentered">
      <div class="wide">
        <tng-hero eyebrow="Version 2 is out" title="Ship pages that feel finished" subtitle="Composable blocks that follow your theme tokens, light and dark, from phone to desktop." pattern="grid" size="sm">
          <a tngActions tng-button href="#hero">Get started</a>
          <a tngActions tng-button variant="outline" href="#hero">Read the docs</a>
        </tng-hero>
      </div>
    </web-demo>

    <web-demo title="Split with media, as h2" [code]="heroSplit">
      <div class="wide">
        <tng-hero eyebrow="Dashboards" title="See every number at a glance" subtitle="Charts, tables and filters share one design language." layout="split" pattern="gradient" size="sm" [headingLevel]="2">
          <button tngActions tng-button>Start free</button>
          <div tngMedia class="shot" role="img" aria-label="Placeholder for a product screenshot"></div>
        </tng-hero>
      </div>
    </web-demo>

    <h2>Feature grid</h2>
    <web-demo title="Cards in three columns, one highlighted" [code]="grid3">
      <div class="wide">
        <tng-feature-grid heading="Everything you need" description="Pick the pieces, skip the rest." [features]="features" [columns]="3" />
      </div>
    </web-demo>

    <web-demo title="Plain, four columns" [code]="grid4">
      <div class="wide">
        <tng-feature-grid ariaLabel="Highlights" [features]="features" [columns]="4" variant="plain" />
      </div>
    </web-demo>

    <web-demo title="Icons on the left, two columns" [code]="gridLeft">
      <div class="wide">
        <tng-feature-grid ariaLabel="Highlights" [features]="features" [columns]="2" variant="icons-left" />
      </div>
    </web-demo>

    <h2>FAQ</h2>
    <p>
      The answers are plain text or templates, never HTML strings. Type in the search box to filter and highlight; open a
      question and the address gets its <code>#id</code>, so the link can be shared. <code>tngFaqJsonLd(items)</code> returns
      the schema.org object for the app to put into a <code>script type="application/ld+json"</code> tag.
    </p>
    <web-demo title="Searchable accordion" [code]="faqCode" [ts]="faqTs">
      <div class="wide">
        <tng-faq heading="Frequently asked questions" [items]="faqs" />
      </div>
    </web-demo>
    <web-demo title="Several open at once, no search" [code]="faqMulti">
      <div class="wide">
        <tng-faq ariaLabel="Billing questions" [items]="faqs" [allowMultiple]="true" [searchable]="false" [syncHash]="false" />
      </div>
    </web-demo>
    <p>JSON-LD of the demo above:</p>
    <pre class="json">{{ faqJson }}</pre>

    <h2>Testimonials</h2>
    <web-demo title="Grid" [code]="tGrid">
      <div class="wide"><tng-testimonials heading="Teams ship faster" [items]="quotes" /></div>
    </web-demo>
    <web-demo title="Carousel with autoplay" [code]="tCarousel">
      <div class="wide"><tng-testimonials heading="What people say" [items]="quotes" layout="carousel" [autoplayInterval]="7000" /></div>
    </web-demo>
    <web-demo title="Featured quote" [code]="tFeatured">
      <div class="wide"><tng-testimonials ariaLabel="Featured testimonial" [items]="quotes" layout="featured" /></div>
    </web-demo>

    <h2>Site footer</h2>
    <p>Below 640 px (<code>collapseBelow</code>) the columns turn into an accordion.</p>
    <web-demo title="Footer with slots" [code]="footerCode">
      <div class="wide">
        <tng-site-footer [columns]="columns" [social]="social" copyright="2026 Northwind Labs. All rights reserved.">
          <div tngBrand>
            <strong class="brand">Northwind Labs</strong>
            <p class="muted">Tools for teams that publish.</p>
          </div>
          <form tngNewsletter class="news" (submit)="$event.preventDefault()">
            <label for="nl-email">Newsletter</label>
            <div class="news-row">
              <input id="nl-email" type="email" placeholder="you@example.com" autocomplete="email" />
              <button tng-button type="submit">Subscribe</button>
            </div>
          </form>
          <ng-container tngLegal><a href="#footer">Privacy</a><a href="#footer">Terms</a><a href="#footer">Cookies</a></ng-container>
        </tng-site-footer>
      </div>
    </web-demo>

    <h2>Docs layout</h2>
    <p>
      Left navigation (the library's sidebar), the page in the middle and an "On this page" outline built from the headings
      inside the page (<code>outlineSelector</code>, default <code>h2, h3</code>). The current heading is highlighted while you
      scroll, clicking an entry scrolls smoothly (instantly with reduced motion) and puts the hash into the address. Below 80rem
      the outline and below 64rem the navigation move into drawers. Scroll the box below.
    </p>
    <web-demo title="Three panes" [code]="docsCode" [ts]="docsTs">
      <div class="docs-box">
        <tng-docs-layout [nav]="docsNav" [scrollOffset]="16" landmark="article" [prev]="{ label: 'Introduction', href: '/site-blocks' }" [next]="{ label: 'Installation', href: '/site-blocks', hint: 'Getting started' }">
          <tng-breadcrumb tngBreadcrumb [items]="crumbs" />
          <h1>Getting started</h1>
          <p>Welcome. This page shows how the outline follows the content you project.</p>
          <h2>Installation</h2>
          <p>Add the package to your project and import the blocks you need. Nothing else is required to render a page.</p>
          <p>Each block is standalone, so only the blocks you import end up in the bundle of the route that uses them.</p>
          <h2>Configuration</h2>
          <p>Blocks read the theme tokens, so a custom brand colour reaches every block at once.</p>
          <h3>Tokens</h3>
          <p>Override <code>--tng-primary</code> and the focus ring, links and active states follow.</p>
          <h3>Dark mode</h3>
          <p>Set <code>data-tng-mode</code> on the root element and the dark palette applies.</p>
          <h2>Usage</h2>
          <p>Project your page into the layout, then add previous and next links so readers can keep going.</p>
          <p>Long pages are where the outline helps most: it shows where you are and lets you jump.</p>
          <h2>Troubleshooting</h2>
          <p>If a heading is missing from the outline, check that it matches the selector and has text.</p>
          <p>Headings without an id get one made from their text.</p>
        </tng-docs-layout>
      </div>
    </web-demo>

    <h2>Landing page composition</h2>
    <p>Several blocks stacked into one page, with the FAQ structured data ready for the app to inject.</p>
    <web-demo title="Hero, features, testimonials, FAQ and footer" [code]="landingCode">
      <div class="landing">
        <tng-hero eyebrow="Open beta" title="Northwind Publish" subtitle="Write once, publish everywhere, keep your brand on every page." pattern="dots" size="sm" [headingLevel]="2">
          <a tngActions tng-button href="#landing">Try it free</a>
          <a tngActions tng-button variant="text" href="#landing">See pricing</a>
        </tng-hero>
        <tng-feature-grid heading="Built for editors" [features]="features.slice(0, 3)" [columns]="3" [headingLevel]="2" />
        <tng-testimonials heading="Trusted by writers" [items]="quotes.slice(0, 2)" layout="carousel" [headingLevel]="2" />
        <tng-faq heading="Questions" [items]="faqs.slice(0, 3)" [headingLevel]="2" [syncHash]="false" />
        <tng-site-footer [columns]="columns" [social]="social" copyright="2026 Northwind Labs.">
          <strong tngBrand class="brand">Northwind Labs</strong>
        </tng-site-footer>
      </div>
    </web-demo>

    <h2>Accessibility notes</h2>
    <ul>
      <li>Each block is wrapped in a <code>section</code> named by its heading (or by <code>ariaLabel</code>), the footer is a <code>footer</code> landmark and its link columns are <code>nav</code> elements with names.</li>
      <li>Hero titles use <code>headingLevel</code> so the page keeps one h1; feature titles sit one level below their section heading.</li>
      <li>FAQ: the accordion buttons use <code>aria-expanded</code> and <code>aria-controls</code>, the match count is announced through a polite live region and Escape clears the search. Answers are rendered as text or templates, never as HTML strings.</li>
      <li>Carousel: <code>aria-roledescription="carousel"</code> and <code>"slide"</code>, hidden slides are removed from the tab order and the accessibility tree, arrow keys move between slides, dots and arrows are real buttons. Autoplay stops on hover and focus, has a visible pause button, and never runs with reduced motion. The live region is off while the carousel advances by itself.</li>
      <li>Footer: social links are named by their label, the icon is decorative.</li>
      <li>Docs layout: a skip link is the first tab stop, the outline marks the current heading with <code>aria-current="location"</code>, drawers are dialogs with a focus trap, Escape closes them and focus returns to the button that opened them. Use <code>landmark="article"</code> when the app already has a <code>main</code>.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    h2 { margin: 2rem 0 0.75rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .wide { width: 100%; }
    .shot { aspect-ratio: 16 / 10; border-radius: 12px; border: 1px solid var(--tng-border); background: linear-gradient(135deg, var(--tng-surface-raised), color-mix(in srgb, var(--tng-primary) 25%, var(--tng-surface))); }
    .json { overflow-x: auto; padding: 1rem; border: 1px solid var(--tng-border); border-radius: 8px; background: var(--tng-surface-raised); font-size: 0.8rem; max-height: 14rem; }
    .docs-box { width: 100%; height: 34rem; overflow: auto; border: 1px solid var(--tng-border); border-radius: 8px; transform: translateZ(0); --tng-header-height: 0px; background: var(--tng-bg); }
    .landing { width: 100%; border: 1px solid var(--tng-border); border-radius: 8px; overflow: hidden; background: var(--tng-bg); }
    .brand { font-size: 1.15rem; }
    .muted { margin: 0.25rem 0 0; color: var(--tng-text-muted); }
    .news label { display: block; margin-bottom: 0.4rem; font-weight: 600; }
    .news-row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .news-row input { flex: 1 1 12rem; min-width: 0; height: 2.5rem; padding: 0 0.75rem; border: 1px solid var(--tng-border-strong); border-radius: 8px; background: var(--tng-surface); color: var(--tng-text); font: inherit; }
    pre { margin: 0; }
  `,
})
export class SiteBlocksPage {
  protected readonly features: TngFeature[] = [
    { icon: 'zap', title: 'Fast by default', description: 'Pages render on the server and hydrate in place, so readers see content first.', link: '#features', linkLabel: 'How it works' },
    { icon: 'shield', title: 'Private by design', description: 'No tracking scripts ship with the blocks and every text is yours to control.', highlighted: true },
    { icon: 'layers', title: 'Composable', description: 'Stack blocks in any order and mix them with your own markup.' },
    { icon: 'palette', title: 'Themeable', description: 'One set of tokens drives colour, radius and type in light and dark.' },
  ];

  protected readonly faqs: TngFaqItem[] = [
    { question: 'How do I change my plan?', answer: 'Open Billing from your account menu and choose a plan. The change applies at once and the difference is prorated.', id: 'change-plan' },
    { question: 'Can I invite my team?', answer: 'Yes. Add people from Settings, Members. Each member gets their own sign in.\n\nOwners can remove access at any time.' },
    { question: 'Where is my data stored?', answer: 'In the region you picked when you created the workspace. You can export it as CSV or JSON whenever you like.', id: 'data-location' },
    { question: 'Do you offer refunds?', answer: 'Annual plans can be refunded within 30 days of purchase. Write to support with your invoice number.' },
    { question: 'Is there an accessibility statement?', answer: 'Our interface targets WCAG 2.2 AA. Report any barrier you find and we will treat it as a bug.' },
  ];
  protected readonly faqJson = JSON.stringify(tngFaqJsonLd(this.faqs), null, 2);

  protected readonly quotes: TngTestimonial[] = [
    { quote: 'We replaced three tools with one and our launch pages went from days to an afternoon.', name: 'Priya Nair', role: 'Head of Growth', company: 'Lumen', rating: 5 },
    { quote: 'The dark mode is the first one that did not need a rewrite of our brand colours.', name: 'Tomas Berg', role: 'Design Lead', company: 'Fjord Co', rating: 5 },
    { quote: 'Our editors publish without waiting for a developer, and the pages still pass every audit.', name: 'Amara Okafor', role: 'Editor in Chief', company: 'The Daily Ledger', rating: 4 },
    { quote: 'Setup took ten minutes. Support answered a question on a Sunday.', name: 'Jonas Weber', role: 'Founder', company: 'Pilot Lane' },
  ];

  protected readonly columns: TngFooterColumn[] = [
    { title: 'Product', links: [{ label: 'Features', href: '#footer' }, { label: 'Pricing', href: '#footer' }, { label: 'Changelog', href: '#footer' }] },
    { title: 'Company', links: [{ label: 'About', href: '#footer' }, { label: 'Careers', href: '#footer' }, { label: 'Contact', href: '#footer' }] },
    { title: 'Resources', links: [{ label: 'Documentation', href: '#footer' }, { label: 'Guides', href: '#footer' }, { label: 'Status', href: '#footer', external: true }] },
  ];
  protected readonly social: TngSocialLink[] = [
    { label: 'Website', href: 'https://example.org', icon: 'globe' },
    { label: 'Source code', href: 'https://example.org/code', icon: 'code' },
    { label: 'Community', href: 'https://example.org/people', icon: 'user' },
  ];

  protected readonly docsNav: TngNavItem[] = [
    { label: 'Introduction', link: '/site-blocks', category: 'Guide' },
    { label: 'Installation', link: '/button' },
    { label: 'Theming', link: '/select' },
  ];
  protected readonly crumbs = [{ label: 'Docs', link: '/site-blocks' }, { label: 'Guide', link: '/site-blocks' }, { label: 'Getting started' }];

  protected readonly heroCentered = `<tng-hero eyebrow="Version 2 is out" title="Ship pages that feel finished"
  subtitle="Composable blocks that follow your theme tokens." pattern="grid">
  <a tngActions tng-button href="/start">Get started</a>
  <a tngActions tng-button variant="outline" href="/docs">Read the docs</a>
</tng-hero>`;
  protected readonly heroSplit = `<tng-hero title="See every number at a glance" subtitle="..." layout="split" pattern="gradient" [headingLevel]="2">
  <button tngActions tng-button>Start free</button>
  <img tngMedia src="/shot.png" alt="Dashboard" />
</tng-hero>`;
  protected readonly grid3 = `<tng-feature-grid heading="Everything you need" description="Pick the pieces, skip the rest."
  [features]="features" [columns]="3" />`;
  protected readonly grid4 = `<tng-feature-grid ariaLabel="Highlights" [features]="features" [columns]="4" variant="plain" />`;
  protected readonly gridLeft = `<tng-feature-grid [features]="features" [columns]="2" variant="icons-left"
  [columnsTablet]="2" [columnsMobile]="1" />`;
  protected readonly faqCode = `<tng-faq heading="Frequently asked questions" [items]="faqs" />`;
  protected readonly faqTs = `faqs: TngFaqItem[] = [
  { question: 'How do I change my plan?', answer: 'Open Billing ...', id: 'change-plan' },
  { question: 'Can I invite my team?', answer: 'Yes.\\n\\nSecond paragraph.' },
];

// structured data: render it with your own title/meta service
const jsonLd = JSON.stringify(tngFaqJsonLd(faqs));`;
  protected readonly faqMulti = `<tng-faq ariaLabel="Billing questions" [items]="faqs" [allowMultiple]="true" [searchable]="false" />`;
  protected readonly tGrid = `<tng-testimonials heading="Teams ship faster" [items]="quotes" />`;
  protected readonly tCarousel = `<tng-testimonials heading="What people say" [items]="quotes" layout="carousel" [autoplayInterval]="7000" />`;
  protected readonly tFeatured = `<tng-testimonials ariaLabel="Featured testimonial" [items]="quotes" layout="featured" />`;
  protected readonly footerCode = `<tng-site-footer [columns]="columns" [social]="social" copyright="2026 Northwind Labs.">
  <div tngBrand>Northwind Labs</div>
  <form tngNewsletter>...</form>
  <ng-container tngLegal><a href="/privacy">Privacy</a><a href="/terms">Terms</a></ng-container>
</tng-site-footer>`;
  protected readonly docsCode = `<tng-docs-layout [nav]="nav" [prev]="prev" [next]="next" outlineSelector="h2, h3">
  <tng-breadcrumb tngBreadcrumb [items]="crumbs" />
  <h1>Getting started</h1>
  <h2>Installation</h2> ...
  <h2>Configuration</h2> ...
</tng-docs-layout>`;
  protected readonly docsTs = `nav: TngNavItem[] = [{ label: 'Introduction', link: '/intro', category: 'Guide' }];
prev: TngDocsLink = { label: 'Introduction', href: '/intro' };
next: TngDocsLink = { label: 'Installation', href: '/install', hint: 'Getting started' };`;
  protected readonly landingCode = `<tng-hero title="Northwind Publish" pattern="dots" [headingLevel]="2"> ... </tng-hero>
<tng-feature-grid heading="Built for editors" [features]="features" [columns]="3" />
<tng-testimonials heading="Trusted by writers" [items]="quotes" layout="carousel" />
<tng-faq heading="Questions" [items]="faqs" />
<tng-site-footer [columns]="columns" [social]="social" copyright="2026 Northwind Labs." />`;
}
