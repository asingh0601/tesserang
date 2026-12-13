import { Component, signal, TemplateRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TngFaq, TngFaqItem, tngFaqFilter, tngFaqJsonLd } from './faq';
import { TngFeatureGrid, tngFeatureGridColumns } from './feature-grid';
import { TngHero } from './hero';
import { TngSiteFooter, tngFooterCollapsed } from './site-footer';
import { TngTestimonials, tngAutoplayRunning, tngInitials, tngWrapIndex } from './testimonials';
import { TngDocsLayout, tngActiveHeading, tngBuildOutline, tngSlugify } from './docs-layout';

const FAQS: TngFaqItem[] = [
  { question: 'How do I reset my password?', answer: 'Use the reset link on the sign in page.' },
  { question: 'Can I export my data?', answer: 'Yes, from Settings.\n\nExports are CSV files.', id: 'export' },
  { question: 'Où est ma facture ?', answer: 'Dans la page Facturation.' },
];

describe('FAQ helpers', () => {
  it('filters by every word in question or text answer, ignoring case and accents', () => {
    expect(tngFaqFilter(FAQS, '').length).toBe(3);
    expect(tngFaqFilter(FAQS, 'PASSWORD').map((i) => i.question)).toEqual(['How do I reset my password?']);
    expect(tngFaqFilter(FAQS, 'csv export').length).toBe(1);
    expect(tngFaqFilter(FAQS, 'ou est').length).toBe(1);
    expect(tngFaqFilter(FAQS, 'zebra')).toEqual([]);
  });

  it('builds FAQPage JSON-LD and skips template answers without text', () => {
    const ld = tngFaqJsonLd([...FAQS, { question: 'Tpl?', answer: null as unknown as TemplateRef<never> }, { question: 'Tpl2?', answer: null as unknown as TemplateRef<never>, text: 'Plain' }]);
    expect(ld['@context']).toBe('https://schema.org');
    expect(ld['@type']).toBe('FAQPage');
    expect(ld.mainEntity.length).toBe(4);
    expect(ld.mainEntity[0]).toEqual({ '@type': 'Question', name: FAQS[0].question, acceptedAnswer: { '@type': 'Answer', text: FAQS[0].answer as string } });
    expect(ld.mainEntity[3].acceptedAnswer.text).toBe('Plain');
  });
});

@Component({
  imports: [TngFaq],
  template: `<tng-faq [items]="items" [allowMultiple]="multi()" heading="FAQ" [syncHash]="false" />`,
})
class FaqHost {
  items = FAQS;
  multi = signal(false);
}

describe('TngFaq component', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [FaqHost] });
    const f = TestBed.createComponent(FaqHost);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  const el = (f: { nativeElement: HTMLElement }) => f.nativeElement;

  it('renders every question and filters with a no results state and marks', async () => {
    const f = await render();
    expect(el(f).querySelectorAll('.tng-accordion-panel').length).toBe(3);
    const input = el(f).querySelector<HTMLInputElement>('input[type=search]')!;
    input.value = 'password';
    input.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(el(f).querySelectorAll('.tng-accordion-panel').length).toBe(1);
    expect(el(f).querySelector('mark')?.textContent?.toLowerCase()).toBe('password');
    expect(el(f).querySelector('[role=status]')?.textContent).toContain('1');
    input.value = 'zzz';
    input.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(el(f).querySelector('.tng-faq__empty')).toBeTruthy();
  });

  it('opens one answer at a time unless allowMultiple', async () => {
    const f = await render();
    const btns = () => [...el(f).querySelectorAll<HTMLButtonElement>('.tng-accordion-panel__header')];
    btns()[0].click();
    f.detectChanges();
    btns()[1].click();
    f.detectChanges();
    expect(btns().map((b) => b.getAttribute('aria-expanded'))).toEqual(['false', 'true', 'false']);
    f.componentInstance.multi.set(true);
    f.detectChanges();
    btns()[0].click();
    f.detectChanges();
    expect(btns().map((b) => b.getAttribute('aria-expanded'))).toEqual(['true', 'true', 'false']);
  });

  it('gives each panel the item id for deep links and splits answers into paragraphs', async () => {
    const f = await render();
    expect(el(f).querySelector('#export')).toBeTruthy();
    expect(el(f).querySelector('#q1')).toBeTruthy();
    expect(el(f).querySelectorAll('#export .tng-faq__answer p').length).toBe(2);
  });
});

describe('feature grid columns', () => {
  it('defaults tablet to 2 and mobile to 1 and clamps', () => {
    expect(tngFeatureGridColumns(4)).toEqual({ mobile: 1, tablet: 2, desktop: 4 });
    expect(tngFeatureGridColumns(3)).toEqual({ mobile: 1, tablet: 2, desktop: 3 });
    expect(tngFeatureGridColumns(2)).toEqual({ mobile: 1, tablet: 2, desktop: 2 });
    expect(tngFeatureGridColumns(1)).toEqual({ mobile: 1, tablet: 1, desktop: 1 });
    expect(tngFeatureGridColumns(9, 3, 2)).toEqual({ mobile: 2, tablet: 3, desktop: 4 });
    expect(tngFeatureGridColumns(3, 1, 3)).toEqual({ mobile: 1, tablet: 1, desktop: 3 });
  });

  it('sets the column variables and the variant class', () => {
    TestBed.configureTestingModule({ imports: [TngFeatureGrid] });
    const f = TestBed.createComponent(TngFeatureGrid);
    f.componentRef.setInput('features', [
      { icon: 'zap', title: 'Fast', description: 'Quick.', link: '/fast' },
      { title: 'Safe', description: 'Secure.', highlighted: true },
    ]);
    f.componentRef.setInput('columns', 4);
    f.componentRef.setInput('variant', 'icons-left');
    f.componentRef.setInput('heading', 'Why');
    f.detectChanges();
    const ul = f.nativeElement.querySelector('ul') as HTMLElement;
    expect(ul.classList.contains('tng-feature-grid__list--icons-left')).toBe(true);
    expect(ul.style.getPropertyValue('--tng-fg-cols-d')).toBe('4');
    expect(f.nativeElement.querySelectorAll('li').length).toBe(2);
    expect(f.nativeElement.querySelector('h2')?.textContent).toBe('Why');
    expect(f.nativeElement.querySelector('h3')?.textContent).toBe('Fast');
    expect(f.nativeElement.querySelector('.tng-feature-grid__item--highlighted')).toBeTruthy();
    expect(f.nativeElement.querySelector('a')?.getAttribute('href')).toBe('/fast');
  });
});

describe('carousel autoplay logic', () => {
  const base = { interval: 5000, paused: false, hover: false, focus: false, reducedMotion: false, count: 3 };
  it('runs only when nothing pauses it', () => {
    expect(tngAutoplayRunning(base)).toBe(true);
    expect(tngAutoplayRunning({ ...base, interval: 0 })).toBe(false);
    expect(tngAutoplayRunning({ ...base, paused: true })).toBe(false);
    expect(tngAutoplayRunning({ ...base, hover: true })).toBe(false);
    expect(tngAutoplayRunning({ ...base, focus: true })).toBe(false);
    expect(tngAutoplayRunning({ ...base, reducedMotion: true })).toBe(false);
    expect(tngAutoplayRunning({ ...base, count: 1 })).toBe(false);
  });
  it('wraps indexes and builds initials', () => {
    expect(tngWrapIndex(2, 1, 3)).toBe(0);
    expect(tngWrapIndex(0, -1, 3)).toBe(2);
    expect(tngWrapIndex(0, 1, 0)).toBe(0);
    expect(tngInitials('Ada Lovelace King')).toBe('AK');
    expect(tngInitials('plato')).toBe('P');
  });
});

describe('TngTestimonials', () => {
  const items = [
    { quote: 'One', name: 'Ann Lee', role: 'CTO', company: 'Acme', rating: 5 },
    { quote: 'Two', name: 'Bo Chen' },
    { quote: 'Three', name: 'Cy Doe' },
  ];
  function make(layout: string, extra: Record<string, unknown> = {}) {
    TestBed.configureTestingModule({ imports: [TngTestimonials] });
    const f = TestBed.createComponent(TngTestimonials);
    f.componentRef.setInput('items', items);
    f.componentRef.setInput('layout', layout);
    for (const [k, v] of Object.entries(extra)) f.componentRef.setInput(k, v);
    f.detectChanges();
    return f;
  }

  it('grid renders a figure per quote with rating text', () => {
    const f = make('grid');
    expect(f.nativeElement.querySelectorAll('figure').length).toBe(3);
    expect(f.nativeElement.querySelector('[role=img]')?.getAttribute('aria-label')).toBe('Rated 5 out of 5');
  });

  it('carousel exposes roledescription, hides inactive slides and moves with the buttons', () => {
    const f = make('carousel');
    const root = f.nativeElement as HTMLElement;
    expect(root.querySelector('[aria-roledescription=carousel]')).toBeTruthy();
    const slides = () => [...root.querySelectorAll('[aria-roledescription=slide]')];
    expect(slides().map((s) => s.getAttribute('aria-hidden'))).toEqual([null, 'true', 'true']);
    (root.querySelector('button[aria-label="Next testimonial"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(slides().map((s) => s.getAttribute('aria-hidden'))).toEqual(['true', null, 'true']);
    (root.querySelector('button[aria-label="Previous testimonial"]') as HTMLButtonElement).click();
    (root.querySelector('button[aria-label="Previous testimonial"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(slides()[2].getAttribute('aria-hidden')).toBeNull();
  });

  it('shows a pause control only with autoplay and toggles it', () => {
    expect(make('carousel').nativeElement.querySelector('[aria-pressed]')).toBeNull();
    TestBed.resetTestingModule();
    const f = make('carousel', { autoplayInterval: 4000 });
    const pause = f.nativeElement.querySelector('[aria-pressed]') as HTMLButtonElement;
    expect(pause.getAttribute('aria-label')).toBe('Pause automatic slide show');
    pause.click();
    f.detectChanges();
    expect(pause.getAttribute('aria-pressed')).toBe('true');
    expect(pause.getAttribute('aria-label')).toBe('Start automatic slide show');
  });

  it('featured shows one quote', () => {
    const f = make('featured');
    expect(f.nativeElement.querySelectorAll('figure').length).toBe(1);
  });
});

describe('TngSiteFooter', () => {
  it('decides when columns collapse', () => {
    expect(tngFooterCollapsed(390, 640)).toBe(true);
    expect(tngFooterCollapsed(640, 640)).toBe(false);
  });

  it('renders columns as navs with a heading and social links with labels', () => {
    TestBed.configureTestingModule({ imports: [TngSiteFooter] });
    const f = TestBed.createComponent(TngSiteFooter);
    f.componentRef.setInput('columns', [
      { title: 'Product', links: [{ label: 'Pricing', href: '/pricing' }] },
      { title: 'Company', links: [{ label: 'About', href: '/about', external: true }] },
    ]);
    f.componentRef.setInput('social', [{ label: 'Mastodon', href: 'https://example.org', icon: 'globe' }]);
    f.componentRef.setInput('copyright', '2026 Acme');
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    expect(root.querySelectorAll('nav h2').length).toBe(2);
    expect(root.querySelector('footer')).toBeTruthy();
    expect(root.querySelector('a[aria-label=Mastodon]')).toBeTruthy();
    expect(root.querySelector('a[target=_blank]')?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(root.querySelector('.tng-site-footer__copyright')?.textContent).toBe('2026 Acme');
  });
});

describe('TngHero', () => {
  it('uses the heading level and layout classes', () => {
    TestBed.configureTestingModule({ imports: [TngHero] });
    const f = TestBed.createComponent(TngHero);
    f.componentRef.setInput('title', 'Hello');
    f.componentRef.setInput('headingLevel', 2);
    f.componentRef.setInput('layout', 'split-reverse');
    f.componentRef.setInput('pattern', 'dots');
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    expect(root.querySelector('h2')?.textContent).toBe('Hello');
    expect(root.querySelector('h1')).toBeNull();
    const sec = root.querySelector('section')!;
    expect(sec.classList.contains('tng-hero__section--split-reverse')).toBe(true);
    expect(sec.classList.contains('tng-hero__section--pattern-dots')).toBe(true);
    expect(sec.getAttribute('aria-labelledby')).toBe(root.querySelector('h2')!.id);
  });
});

describe('docs outline helpers', () => {
  it('slugifies', () => {
    expect(tngSlugify('Getting Started!')).toBe('getting-started');
    expect(tngSlugify('Café au lait')).toBe('cafe-au-lait');
    expect(tngSlugify('???')).toBe('section');
  });

  it('builds an outline with unique ids and levels, skipping empty headings', () => {
    const root = document.createElement('div');
    root.innerHTML = '<h1>Title</h1><h2>Install</h2><h3>Install</h3><h2 id="keep">Usage</h2><h2>  </h2><h3>Deep dive</h3>';
    const out = tngBuildOutline(root, 'h2, h3');
    expect(out.map((o) => [o.id, o.text, o.level])).toEqual([
      ['install', 'Install', 2],
      ['install-2', 'Install', 3],
      ['keep', 'Usage', 2],
      ['deep-dive', 'Deep dive', 3],
    ]);
    expect(tngBuildOutline(root, 'h1').length).toBe(1);
  });

  it('picks the active heading', () => {
    const tops = [
      { id: 'a', top: -300 },
      { id: 'b', top: 20 },
      { id: 'c', top: 400 },
    ];
    expect(tngActiveHeading(tops, 80)).toBe('b');
    expect(tngActiveHeading(tops, 0)).toBe('a');
    expect(tngActiveHeading([{ id: 'x', top: 500 }], 80)).toBe('x');
    expect(tngActiveHeading([], 80)).toBeNull();
  });
});

@Component({
  imports: [TngDocsLayout],
  template: `
    <tng-docs-layout [nav]="nav" [prev]="{ label: 'Intro', href: '/intro' }" [next]="{ label: 'Next', href: '/next', hint: 'Guides' }">
      <nav tngBreadcrumb aria-label="Breadcrumb">crumbs</nav>
      <h1>Page</h1>
      <h2>First</h2>
      <p>text</p>
      <h3>Second level</h3>
      @if (more()) {
        <h2>Added later</h2>
      }
    </tng-docs-layout>
  `,
})
class DocsHost {
  nav = [{ label: 'Intro', link: '/intro' }];
  more = signal(false);
  layout = viewChild(TngDocsLayout);
}

describe('TngDocsLayout', () => {
  it('generates the outline from the content, follows later changes and has landmarks', async () => {
    TestBed.configureTestingModule({ imports: [DocsHost], providers: [provideRouter([])] });
    const f = TestBed.createComponent(DocsHost);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    const toc = () => [...root.querySelectorAll('.tng-docs__toc a')].map((a) => a.textContent);
    expect(toc()).toEqual(['First', 'Second level']);
    expect(root.querySelector('main')).toBeTruthy();
    expect(root.querySelector('a.tng-docs__skip')?.getAttribute('href')).toMatch(/^#tng-docs/);
    expect(root.querySelector('nav[aria-label="On this page"], nav.tng-docs__toc')).toBeTruthy();
    expect(root.querySelector('[rel=next]')?.textContent).toContain('Guides');

    f.componentInstance.more.set(true);
    f.detectChanges();
    f.componentInstance.layout()!.refresh();
    f.detectChanges();
    expect(toc()).toEqual(['First', 'Second level', 'Added later']);
  });
});
