import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TngEmailBuilder, TngEmailExport } from './email-builder';
import { TngEmailBlock, TngEmailDesign, tngEmailCreateBlock, tngEmailEmptyDesign } from './email-model';

@Component({
  imports: [TngEmailBuilder],
  template: `<tng-email-builder
    [(design)]="design"
    [mergeTags]="tags"
    [readonly]="readonly()"
    (blockSelect)="selections.push($event)"
    (exported)="exports.push($event)"
  />`,
})
class Host {
  readonly builder = viewChild.required(TngEmailBuilder);
  readonly design = signal<TngEmailDesign>(tngEmailEmptyDesign());
  readonly readonly = signal(false);
  readonly tags = [{ label: 'First name', value: '{{first_name}}', sample: 'Ada' }];
  selections: (TngEmailBlock | null)[] = [];
  exports: TngEmailExport[] = [];
}

describe('TngEmailBuilder', () => {
  let f: ComponentFixture<Host>;
  let el: HTMLElement;
  const tick = async () => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  const key = (target: Element, k: string, init: KeyboardEventInit = {}) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }));
  const blocks = () => Array.from(el.querySelectorAll<HTMLElement>('.tng-eb__email > [data-block-id]'));
  const types = () => f.componentInstance.design().blocks.map((b) => b.type);
  const palette = (label: string) => Array.from(el.querySelectorAll<HTMLButtonElement>('.tng-eb-pal')).find((b) => b.textContent?.trim() === label)!;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [Host] });
    f = TestBed.createComponent(Host);
    el = f.nativeElement;
    await tick();
  });

  it('shows the palette and an empty canvas', () => {
    expect(el.querySelectorAll('.tng-eb-pal').length).toBe(10);
    expect(el.querySelector('.tng-eb__empty')).toBeTruthy();
    expect(el.querySelector('[role="tree"]')).toBeTruthy();
  });

  it('adds a block when a palette item is clicked, selects it and announces it', async () => {
    palette('Heading').click();
    await tick();
    expect(types()).toEqual(['heading']);
    expect(blocks().length).toBe(1);
    expect(blocks()[0].getAttribute('aria-selected')).toBe('true');
    expect(f.componentInstance.selections.at(-1)?.type).toBe('heading');
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Heading block added');
  });

  it('adds the next block after the selected one', async () => {
    palette('Heading').click();
    palette('Text').click();
    palette('Button').click();
    await tick();
    f.componentInstance.builder().select(f.componentInstance.design().blocks[0].id);
    palette('Divider').click();
    await tick();
    expect(types()).toEqual(['heading', 'divider', 'text', 'button']);
  });

  it('moves with Alt+ArrowDown/Up, duplicates with Ctrl+D and deletes with Delete', async () => {
    palette('Heading').click();
    palette('Text').click();
    await tick();
    const first = blocks()[0];
    first.click();
    await tick();
    key(blocks()[0], 'ArrowDown', { altKey: true });
    await tick();
    expect(types()).toEqual(['text', 'heading']);
    key(blocks()[1], 'ArrowUp', { altKey: true });
    await tick();
    expect(types()).toEqual(['heading', 'text']);
    key(blocks()[0], 'd', { ctrlKey: true });
    await tick();
    expect(types()).toEqual(['heading', 'heading', 'text']);
    key(blocks()[1], 'Delete');
    await tick();
    expect(types()).toEqual(['heading', 'text']);
  });

  it('moves selection with the arrow keys', async () => {
    palette('Heading').click();
    palette('Text').click();
    await tick();
    blocks()[0].click();
    await tick();
    key(blocks()[0], 'ArrowDown');
    await tick();
    expect(blocks()[1].getAttribute('aria-selected')).toBe('true');
    key(blocks()[1], 'Home');
    await tick();
    expect(blocks()[0].getAttribute('aria-selected')).toBe('true');
  });

  it('undoes and redoes, with a bounded history', async () => {
    const b = f.componentInstance.builder();
    palette('Heading').click();
    palette('Text').click();
    await tick();
    expect(b.canUndo()).toBe(true);
    b.undo();
    await tick();
    expect(types()).toEqual(['heading']);
    expect(b.canRedo()).toBe(true);
    b.redo();
    await tick();
    expect(types()).toEqual(['heading', 'text']);
    key(el.querySelector('.tng-eb__palette')!, 'z', { ctrlKey: true });
    await tick();
    expect(types()).toEqual(['heading']);
  });

  it('shows email settings when nothing is selected and block settings when a block is', async () => {
    expect(el.querySelector('.tng-eb__ptitle + .tng-eb__field, .tng-eb__panel .tng-eb__ptitle')?.textContent).toContain('Email settings');
    palette('Button').click();
    await tick();
    expect(el.querySelector('.tng-eb__panel .tng-eb__ptitle')?.textContent).toContain('Button settings');
  });

  it('edits a property through the panel and keeps typing as one undo step', async () => {
    palette('Heading').click();
    await tick();
    const input = el.querySelector<HTMLInputElement>('.tng-eb__panel input[type="text"]')!;
    for (const v of ['H', 'He', 'Hel']) {
      input.value = v;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    await tick();
    expect(f.componentInstance.design().blocks[0].props['text']).toBe('Hel');
    f.componentInstance.builder().undo();
    await tick();
    expect(f.componentInstance.design().blocks[0].props['text']).toBe('Your headline');
  });

  it('highlights merge tags as chips on the canvas', async () => {
    f.componentInstance.design.set({ ...tngEmailEmptyDesign(), blocks: [tngEmailCreateBlock('heading', { props: { text: 'Hi {{first_name}}' } })] });
    await tick();
    const chip = el.querySelector('.tng-eb-chip');
    expect(chip?.textContent?.trim()).toBe('First name');
  });

  it('lists lint findings and selects the block when one is clicked', async () => {
    f.componentInstance.design.set({ ...tngEmailEmptyDesign(), blocks: [tngEmailCreateBlock('image')] });
    await tick();
    (Array.from(el.querySelectorAll<HTMLButtonElement>('.tng-eb__tab')).find((t) => t.textContent?.includes('Checks'))!).click();
    await tick();
    const issues = el.querySelectorAll<HTMLButtonElement>('.tng-eb__issue');
    expect(issues.length).toBeGreaterThan(2);
    issues[0].click();
    await tick();
    expect(f.componentInstance.builder().selectedId()).toBe(f.componentInstance.design().blocks[0].id);
  });

  it('exports html and text and emits exported', async () => {
    palette('Heading').click();
    await tick();
    const b = f.componentInstance.builder();
    expect(b.toHtml()).toContain('Your headline');
    expect(b.toText()).toContain('YOUR HEADLINE');
    el.querySelector<HTMLButtonElement>('.tng-eb__export')!.click();
    expect(f.componentInstance.exports.length).toBe(1);
    expect(f.componentInstance.exports[0].html).toContain('<!DOCTYPE html>');
  });

  it('preview mode renders the email in a sandboxed frame with samples applied', async () => {
    f.componentInstance.design.set({ ...tngEmailEmptyDesign(), blocks: [tngEmailCreateBlock('heading', { props: { text: 'Hi {{first_name}}' } })] });
    f.componentInstance.builder().mode.set('preview');
    await tick();
    const frame = el.querySelector<HTMLIFrameElement>('iframe')!;
    expect(frame).toBeTruthy();
    expect(frame.getAttribute('sandbox')).toBe('allow-same-origin');
    expect(frame.getAttribute('srcdoc')).toContain('Hi Ada');
    expect(el.querySelector('.tng-eb__palette')).toBeNull();
  });

  it('readonly shows only the preview', async () => {
    f.componentInstance.readonly.set(true);
    await tick();
    expect(el.querySelector('iframe')).toBeTruthy();
    expect(el.querySelector('.tng-eb__palette')).toBeNull();
    expect(el.querySelector('.tng-eb__export')).toBeNull();
  });

  it('adds blocks inside a selected column and keeps columns out of columns', async () => {
    palette('Columns').click();
    await tick();
    const cols = f.componentInstance.design().blocks[0];
    f.componentInstance.builder().select(cols.children![1].id);
    palette('Button').click();
    await tick();
    expect(f.componentInstance.design().blocks[0].children![1].children!.map((c) => c.type)).toEqual(['button']);
    f.componentInstance.builder().select(cols.children![1].id);
    palette('Columns').click();
    await tick();
    expect(types()).toEqual(['columns', 'columns']);
  });
});
