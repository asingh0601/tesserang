import { ApplicationRef, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngPageBreak } from './page-break';
import { TngPrintReport } from './print-report';
import { MAX_PAGES, formatPageText, marginToMm, pageCounterContent, pageSizeMm, paginate, parsePageBreak } from './print-report-math';

describe('print report maths', () => {
  it('knows paper sizes and orientation', () => {
    expect(pageSizeMm('A4', 'portrait')).toEqual({ width: 210, height: 297 });
    expect(pageSizeMm('A4', 'landscape')).toEqual({ width: 297, height: 210 });
    expect(pageSizeMm('Letter', 'portrait').width).toBeCloseTo(215.9);
    expect(pageSizeMm('Legal', 'portrait').height).toBeCloseTo(355.6);
  });

  it('reads margins', () => {
    expect(marginToMm(15)).toBe(15);
    expect(marginToMm('2cm')).toBe(20);
    expect(marginToMm('1in')).toBeCloseTo(25.4);
    expect(marginToMm('junk')).toBe(0);
    expect(marginToMm(-3)).toBe(0);
  });

  it('parses page break values', () => {
    expect(parsePageBreak('')).toEqual({ before: true, after: false, avoid: false });
    expect(parsePageBreak('after')).toEqual({ before: false, after: true, avoid: false });
    expect(parsePageBreak('before avoid-inside')).toEqual({ before: true, after: false, avoid: true });
  });

  it('estimates page starts for flowing content', () => {
    expect(paginate([{ top: 0, height: 500 }], 1000)).toEqual([0]);
    expect(paginate([{ top: 0, height: 2500 }], 1000)).toEqual([0, 1000, 2000]);
    expect(paginate([], 1000)).toEqual([0]);
    expect(paginate([{ top: 0, height: 100 }], 0)).toEqual([0]);
  });

  it('honours forced breaks and avoid-inside', () => {
    const blocks = [
      { top: 0, height: 300 },
      { top: 300, height: 300, before: true },
      { top: 600, height: 300, after: true },
      { top: 900, height: 100 },
    ];
    expect(paginate(blocks, 1000)).toEqual([0, 300, 900]);
    // The block at 700 to 1200 would straddle the page edge; it moves whole to the next page.
    expect(paginate([{ top: 0, height: 700 }, { top: 700, height: 500, avoid: true }], 1000)).toEqual([0, 700]);
    // Too tall to fit on one page: it flows.
    expect(paginate([{ top: 0, height: 700 }, { top: 700, height: 1500, avoid: true }], 1000)).toEqual([0, 1000, 2000]);
  });

  it('builds page text and CSS counter content', () => {
    expect(formatPageText('Page {page} of {pages}', 2, 7)).toBe('Page 2 of 7');
    expect(pageCounterContent('Page {page} of {pages}')).toBe('"Page " counter(page) " of " counter(pages)');
    expect(pageCounterContent('{page}/{pages}')).toBe('counter(page) "/" counter(pages)');
    expect(pageCounterContent('say "hi"')).toBe('"say \\"hi\\""');
  });
});

@Component({
  imports: [TngPrintReport, TngPageBreak],
  template: `
    <div id="app-chrome">chrome</div>
    <div id="wrap"><tng-print-report pageSize="Letter" orientation="landscape" [margin]="20" watermark="DRAFT" pageNumberText="P{page}/{pages}">
      <div tngReportHeader>Header</div>
      <section tngPageBreak="before avoid-inside">One</section>
      <section tngPageBreak="after">Two</section>
      <div tngReportFooter>Footer</div>
    </tng-print-report></div>
  `,
})
class Host {}

describe('TngPrintReport', () => {
  function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
    return f;
  }

  it('applies the break styles from tngPageBreak', () => {
    const f = render();
    const [one, two] = Array.from(f.nativeElement.querySelectorAll('section')) as HTMLElement[];
    expect(one.style.breakBefore).toBe('page');
    expect(one.style.breakInside).toBe('avoid');
    expect(one.dataset['tngPb']).toBe('before avoid');
    expect(two.style.breakAfter).toBe('page');
    expect(two.style.breakBefore).toBe('');
    f.nativeElement.remove();
  });

  it('projects the header, footer and watermark and sizes the sheet', () => {
    const f = render();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.tng-pr__hdr')?.textContent).toContain('Header');
    expect(el.querySelector('.tng-pr__ftr')?.textContent).toContain('Footer');
    expect(el.querySelector('.tng-pr__wm')?.textContent).toBe('DRAFT');
    const sheet = el.querySelector('.tng-pr__sheet') as HTMLElement;
    expect(sheet.style.width).toBe('279.4mm');
    f.nativeElement.remove();
  });

  it('registers its resize observer clean-up after render without an injection-context error and disconnects on destroy', async () => {
    const disconnect = vi.fn();
    const original = (window as unknown as { ResizeObserver?: unknown }).ResizeObserver;
    (window as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      observe(): void {}
      unobserve(): void {}
      disconnect = disconnect;
    };
    try {
      const f = render();
      await f.whenStable();
      TestBed.inject(ApplicationRef).tick();
      f.destroy();
      expect(disconnect).toHaveBeenCalled();
    } finally {
      (window as unknown as { ResizeObserver?: unknown }).ResizeObserver = original;
    }
  });

  it('prints with a scoped body class and page rules, then cleans up on afterprint', () => {
    const f = render();
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    const report = f.debugElement.children[1].children[0].componentInstance as TngPrintReport;
    report.print();
    expect(print).toHaveBeenCalledTimes(1);
    expect(document.body.classList.contains('tng-pr-printing')).toBe(true);
    expect(document.querySelector('#wrap')?.classList.contains('tng-pr-chain')).toBe(true);
    expect(document.querySelector('#app-chrome')?.classList.contains('tng-pr-chain')).toBe(false);
    const css = document.getElementById('tng-pr-page-style')?.textContent ?? '';
    expect(css).toContain('size: letter landscape');
    expect(css).toContain('margin: 20mm');
    expect(css).toContain('@bottom-center');
    expect(css).toContain('"P" counter(page) "/" counter(pages)');
    window.dispatchEvent(new Event('afterprint'));
    expect(document.body.classList.contains('tng-pr-printing')).toBe(false);
    expect(document.getElementById('tng-pr-page-style')).toBeNull();
    expect(document.querySelectorAll('.tng-pr-chain').length).toBe(0);
    print.mockRestore();
    f.nativeElement.remove();
  });
});

@Component({
  imports: [TngPrintReport],
  template: `<tng-print-report [pageSize]="size" [orientation]="ori" [pageNumberPosition]="pos" [margin]="mar" watermark="<b>x</b>"><p>x</p></tng-print-report>`,
})
// eslint-disable-next-line @typescript-eslint/no-explicit-any
class EvilHost {
  size: any = 'A4; } body { display: none } @page {';
  ori: any = 'landscape; x';
  pos: any = 'bottom-left { content: "x" } @x';
  mar: any = '1e999mm; evil';
}

describe('TngPrintReport hostile input', () => {
  it('lets only known words into the printed @page rule and survives a huge block', () => {
    TestBed.configureTestingModule({ imports: [EvilHost] });
    const f = TestBed.createComponent(EvilHost);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    const report = f.debugElement.children[0].componentInstance as TngPrintReport;
    report.print();
    const css = document.getElementById('tng-pr-page-style')?.textContent ?? '';
    expect(css).toContain('size: A4 portrait');
    expect(css).toContain('@bottom-center');
    expect(css).not.toContain('display');
    expect(css).not.toContain('evil');
    expect((f.nativeElement as HTMLElement).querySelectorAll('b').length).toBe(0);
    window.dispatchEvent(new Event('afterprint'));
    print.mockRestore();
    f.nativeElement.remove();
    const t = performance.now();
    expect(paginate([{ top: 0, height: 1e12 }], 1000).length).toBeLessThanOrEqual(MAX_PAGES);
    expect(performance.now() - t).toBeLessThan(1000);
  });
});
