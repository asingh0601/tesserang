import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TngRichTextEditor, TngRteImageHandler, TngRteItem } from './rich-text-editor';

@Component({
  imports: [TngRichTextEditor, FormsModule, ReactiveFormsModule],
  template: `
    <tng-rich-text-editor
      id="a"
      [(ngModel)]="model"
      [readonly]="readonly()"
      [maxLength]="max()"
      [allowDataImages]="data()"
      [imageHandler]="handler()"
      [toolbar]="toolbar()"
      (imageUpload)="uploads.push($event)"
      (imageError)="errors.push($event)"
    />
    <tng-rich-text-editor id="b" [formControl]="control" />
  `,
})
class Host {
  model = '<p>hello world</p>';
  readonly = signal(false);
  max = signal(0);
  data = signal(false);
  handler = signal<TngRteImageHandler | null>(null);
  toolbar = signal<readonly TngRteItem[]>(['bold', 'italic', '|', 'bulletList', 'link', 'image']);
  uploads: File[] = [];
  errors: string[] = [];
  control = new FormControl('', { nonNullable: true, validators: [Validators.required] });
}

async function render(): Promise<ComponentFixture<Host>> {
  TestBed.configureTestingModule({ imports: [Host] });
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  await f.whenStable();
  return f;
}

const surface = (f: ComponentFixture<Host>, id = 'a'): HTMLElement => f.nativeElement.querySelector(`#${id} .tng-rte__surface`) as HTMLElement;
const btn = (f: ComponentFixture<Host>, label: string, id = 'a'): HTMLButtonElement =>
  Array.from(f.nativeElement.querySelectorAll(`#${id} button`) as NodeListOf<HTMLButtonElement>).find((b) => b.getAttribute('aria-label') === label) as HTMLButtonElement;

async function tick(f: ComponentFixture<Host>): Promise<void> {
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
}

function select(node: Node, a: number, b = a, endNode: Node = node): void {
  const r = document.createRange();
  r.setStart(node, a);
  r.setEnd(endNode, b);
  const s = document.getSelection() as Selection;
  s.removeAllRanges();
  s.addRange(r);
}

function selectHello(f: ComponentFixture<Host>, from = 0, to = 5): void {
  const text = surface(f).querySelector('p')!.firstChild as Text;
  select(text, from, to);
}

async function press(f: ComponentFixture<Host>, label: string): Promise<void> {
  btn(f, label).click();
  await tick(f);
}

describe('TngRichTextEditor', () => {
  afterEach(() => document.getSelection()?.removeAllRanges());

  it('shows the model and sanitises what it is given', async () => {
    const f = await render();
    expect(surface(f).innerHTML).toBe('<p>hello world</p>');
    f.componentInstance.control.setValue('<p>ok</p><script>alert(1)</script><img src=x onerror=alert(1)>');
    await tick(f);
    await f.whenStable();
    const html = surface(f, 'b').innerHTML;
    expect(html).toContain('<p>ok</p>');
    expect(html).not.toMatch(/script|onerror/);
  });

  it('labels every toolbar button and keeps a single tab stop (roving tabindex)', async () => {
    const f = await render();
    const buttons = Array.from(f.nativeElement.querySelectorAll('#a .tng-rte__toolbar button') as NodeListOf<HTMLButtonElement>);
    expect(buttons.length).toBe(5);
    for (const b of buttons) expect(b.getAttribute('aria-label')).toBeTruthy();
    expect(buttons.filter((b) => b.tabIndex === 0).length).toBe(1);
    expect(f.nativeElement.querySelector('#a [role="toolbar"]')).toBeTruthy();
    expect(f.nativeElement.querySelectorAll('#a [role="group"]').length).toBe(2);
    buttons[0].focus();
    buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(buttons[1]);
    buttons[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(document.activeElement).toBe(buttons[4]);
    buttons[4].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(buttons[0]);
  });

  it('applies bold from the toolbar, writes the model and reports the pressed state', async () => {
    const f = await render();
    selectHello(f);
    await press(f, 'Bold');
    expect(surface(f).innerHTML).toBe('<p><strong>hello</strong> world</p>');
    expect(f.componentInstance.model).toBe('<p><strong>hello</strong> world</p>');
    expect(btn(f, 'Bold').getAttribute('aria-pressed')).toBe('true');
    await press(f, 'Bold');
    expect(f.componentInstance.model).toBe('<p>hello world</p>');
    expect(btn(f, 'Bold').getAttribute('aria-pressed')).toBe('false');
  });

  it('applies a bullet list', async () => {
    const f = await render();
    selectHello(f, 2, 2);
    await press(f, 'Bulleted list');
    expect(f.componentInstance.model).toBe('<ul><li>hello world</li></ul>');
    await press(f, 'Bulleted list');
    expect(f.componentInstance.model).toBe('<p>hello world</p>');
  });

  it('opens the heading menu and applies a heading', async () => {
    const f = await render();
    f.componentInstance.toolbar.set(['format', 'bold']);
    await tick(f);
    selectHello(f, 1, 1);
    await press(f, 'Text style');
    const items = Array.from(f.nativeElement.querySelectorAll('#a [role="menuitemradio"]') as NodeListOf<HTMLElement>);
    expect(items.map((i) => i.textContent?.trim())).toEqual(['Paragraph', 'Heading 1', 'Heading 2', 'Heading 3', 'Heading 4']);
    expect(items[0].getAttribute('aria-checked')).toBe('true');
    items[2].click();
    await tick(f);
    expect(f.componentInstance.model).toBe('<h2>hello world</h2>');
    expect(f.nativeElement.querySelector('#a [role="menu"]')).toBeNull();
  });

  it('applies a text colour from the palette', async () => {
    const f = await render();
    f.componentInstance.toolbar.set(['color']);
    await tick(f);
    selectHello(f);
    await press(f, 'Text colour');
    const swatch = f.nativeElement.querySelector('#a [aria-label="Red"]') as HTMLElement;
    swatch.click();
    await tick(f);
    expect(f.componentInstance.model).toMatch(/^<p><span style="color: (#dc2626|rgb\(220, 38, 38\))">hello<\/span> world<\/p>$/);
  });

  it('undoes and redoes with the toolbar and the keyboard', async () => {
    const f = await render();
    f.componentInstance.toolbar.set(['undo', 'redo', 'bold']);
    await tick(f);
    expect(btn(f, 'Undo').getAttribute('aria-disabled')).toBe('true');
    selectHello(f);
    await press(f, 'Bold');
    expect(btn(f, 'Undo').getAttribute('aria-disabled')).toBeNull();
    await press(f, 'Undo');
    expect(f.componentInstance.model).toBe('<p>hello world</p>');
    expect(btn(f, 'Redo').getAttribute('aria-disabled')).toBeNull();
    await press(f, 'Redo');
    expect(f.componentInstance.model).toBe('<p><strong>hello</strong> world</p>');
    surface(f).dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
    await tick(f);
    expect(f.componentInstance.model).toBe('<p>hello world</p>');
  });

  it('formats with Ctrl+B and prevents the default', async () => {
    const f = await render();
    selectHello(f);
    const ev = new KeyboardEvent('keydown', { key: 'b', ctrlKey: true, bubbles: true, cancelable: true });
    surface(f).dispatchEvent(ev);
    await tick(f);
    expect(ev.defaultPrevented).toBe(true);
    expect(f.componentInstance.model).toBe('<p><strong>hello</strong> world</p>');
  });

  it('inserts a link through the dialog, adds https:// to a bare domain and keeps the page links safe', async () => {
    const f = await render();
    selectHello(f);
    await press(f, 'Link');
    const dialog = f.nativeElement.querySelector('#a [role="dialog"]') as HTMLElement;
    expect(dialog).toBeTruthy();
    const url = dialog.querySelector('input') as HTMLInputElement;
    url.value = 'javascript:alert(1)';
    url.dispatchEvent(new Event('input'));
    (dialog.querySelector('.tng-rte__action--primary') as HTMLElement).click();
    await tick(f);
    expect(f.nativeElement.querySelector('#a .tng-rte__error').textContent).toContain('valid address');
    expect(url.getAttribute('aria-invalid')).toBe('true');
    expect(f.componentInstance.model).toBe('<p>hello world</p>');
    url.value = 'example.com/docs';
    url.dispatchEvent(new Event('input'));
    const newTab = dialog.querySelector('input[type="checkbox"]') as HTMLInputElement;
    newTab.checked = true;
    newTab.dispatchEvent(new Event('change'));
    (dialog.querySelector('.tng-rte__action--primary') as HTMLElement).click();
    await tick(f);
    expect(f.nativeElement.querySelector('#a [role="dialog"]')).toBeNull();
    expect(f.componentInstance.model).toBe('<p><a href="https://example.com/docs" target="_blank" rel="noopener noreferrer">hello</a> world</p>');
  });

  it('closes the link dialog with Escape and returns the focus to the Link button', async () => {
    const f = await render();
    selectHello(f);
    const link = btn(f, 'Link');
    link.focus();
    link.click();
    await tick(f);
    const dialog = f.nativeElement.querySelector('#a [role="dialog"]') as HTMLElement;
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await tick(f);
    expect(f.nativeElement.querySelector('#a [role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(link);
  });

  it('inserts an image by URL and rejects an unsafe address', async () => {
    const f = await render();
    selectHello(f, 5, 5);
    await press(f, 'Image');
    const dialog = f.nativeElement.querySelector('#a [role="dialog"]') as HTMLElement;
    const url = dialog.querySelector('input') as HTMLInputElement;
    url.value = 'javascript:alert(1)';
    url.dispatchEvent(new Event('input'));
    (dialog.querySelector('.tng-rte__action--primary') as HTMLElement).click();
    await tick(f);
    expect(f.nativeElement.querySelector('#a .tng-rte__error').textContent).toContain('image address');
    url.value = 'https://img.test/a.png';
    url.dispatchEvent(new Event('input'));
    const alt = dialog.querySelectorAll('input')[1] as HTMLInputElement;
    alt.value = 'A diagram';
    alt.dispatchEvent(new Event('input'));
    (dialog.querySelector('.tng-rte__action--primary') as HTMLElement).click();
    await tick(f);
    expect(f.componentInstance.model).toBe('<p>hello<img src="https://img.test/a.png" alt="A diagram"> world</p>');
  });

  it('emits imageUpload with the file and inserts the URL the imageHandler returns', async () => {
    const f = await render();
    const handler = vi.fn(async (file: File) => `https://cdn.test/${file.name}`);
    f.componentInstance.handler.set(handler);
    await tick(f);
    selectHello(f, 5, 5);
    const file = new File(['x'], 'photo.png', { type: 'image/png' });
    const comp = f.debugElement.children[0].componentInstance as { handleImageFile(file: File): Promise<void> };
    await comp.handleImageFile(file);
    await tick(f);
    expect(f.componentInstance.uploads).toEqual([file]);
    expect(handler).toHaveBeenCalledWith(file);
    expect(f.componentInstance.model).toBe('<p>hello<img src="https://cdn.test/photo.png" alt="photo"> world</p>');
  });

  it('reports an error when an image is added with no handler and data images are off, and falls back to a data URL when allowed', async () => {
    const f = await render();
    selectHello(f, 5, 5);
    const file = new File([new Uint8Array([137, 80, 78, 71])], 'a.png', { type: 'image/png' });
    const comp = f.debugElement.children[0].componentInstance as { handleImageFile(file: File): Promise<void> };
    await comp.handleImageFile(file);
    expect(f.componentInstance.errors.length).toBe(1);
    expect(f.componentInstance.model).toBe('<p>hello world</p>');
    f.componentInstance.data.set(true);
    await tick(f);
    selectHello(f, 5, 5);
    await comp.handleImageFile(file);
    await tick(f);
    expect(f.componentInstance.model).toMatch(/<img src="data:image\/png;base64,[A-Za-z0-9+/=]+" alt="a">/);
  });

  it('refuses a handler that returns an unsafe URL', async () => {
    const f = await render();
    f.componentInstance.handler.set(() => 'javascript:alert(1)');
    await tick(f);
    selectHello(f, 5, 5);
    const comp = f.debugElement.children[0].componentInstance as { handleImageFile(file: File): Promise<void> };
    await comp.handleImageFile(new File(['x'], 'b.png', { type: 'image/png' }));
    expect(f.componentInstance.errors.length).toBe(1);
    expect(f.componentInstance.model).toBe('<p>hello world</p>');
  });

  it('cleans pasted Word and Google Docs markup', async () => {
    const f = await render();
    selectHello(f, 5, 5);
    const comp = f.debugElement.children[0].componentInstance as { insertClipboard(html: string, text: string): void };
    comp.insertClipboard('<b style="font-weight:normal" id="docs-internal-guid-1"><span style="font-family:Arial;font-weight:700">BOLD</span></b><script>alert(1)</script>', 'BOLD');
    await tick(f);
    expect(f.componentInstance.model).toBe('<p>hello<strong>BOLD</strong> world</p>');
  });

  it('pastes as plain text when asked and keeps text/plain line breaks as paragraphs', async () => {
    const f = await render();
    selectHello(f, 5, 5);
    const comp = f.debugElement.children[0].componentInstance as { insertClipboard(html: string, text: string): void };
    comp.insertClipboard('', 'one\n\ntwo <b>');
    await tick(f);
    expect(f.componentInstance.model).toBe('<p>helloone</p><p>two &lt;b&gt; world</p>');
  });

  it('stops pasting at the character limit and shows the counter', async () => {
    const f = await render();
    f.componentInstance.max.set(15);
    await tick(f);
    const counter = f.nativeElement.querySelector('#a .tng-rte__count') as HTMLElement;
    expect(counter.textContent).toMatch(/2 words/);
    expect(counter.textContent).toMatch(/11 \/ 15 characters/);
    selectHello(f, 11, 11);
    const comp = f.debugElement.children[0].componentInstance as { insertClipboard(html: string, text: string): void };
    comp.insertClipboard('', 'abcdefghij');
    await tick(f);
    expect(f.componentInstance.model).toBe('<p>hello worldabcd</p>');
    expect(counter.classList.contains('is-over')).toBe(false);
  });

  it('marks an over-long value invalid', async () => {
    const f = await render();
    f.componentInstance.max.set(5);
    await tick(f);
    const host = f.nativeElement.querySelector('#a') as HTMLElement;
    expect(host.classList.contains('tng-rte--invalid')).toBe(true);
    expect(surface(f).getAttribute('aria-invalid')).toBe('true');
  });

  it('is read-only: no editing, disabled toolbar', async () => {
    const f = await render();
    f.componentInstance.readonly.set(true);
    await tick(f);
    expect(surface(f).getAttribute('contenteditable')).toBe('false');
    expect(surface(f).getAttribute('aria-readonly')).toBe('true');
    expect(btn(f, 'Bold').disabled).toBe(true);
    selectHello(f);
    const ev = new KeyboardEvent('keydown', { key: 'b', ctrlKey: true, bubbles: true, cancelable: true });
    surface(f).dispatchEvent(ev);
    await tick(f);
    expect(f.componentInstance.model).toBe('<p>hello world</p>');
  });

  it('is disabled through a reactive control', async () => {
    const f = await render();
    f.componentInstance.control.disable();
    await tick(f);
    const host = f.nativeElement.querySelector('#b') as HTMLElement;
    expect(host.classList.contains('tng-rte--disabled')).toBe(true);
    expect(surface(f, 'b').getAttribute('contenteditable')).toBe('false');
  });

  it('shows the sanitised HTML in the source tab and sanitises edits made there', async () => {
    const f = await render();
    const tabs = Array.from(f.nativeElement.querySelectorAll('#a [role="tab"]') as NodeListOf<HTMLElement>);
    expect(tabs.map((t) => t.textContent?.trim())).toEqual(['Visual', 'HTML']);
    tabs[1].click();
    await tick(f);
    const ta = f.nativeElement.querySelector('#a textarea') as HTMLTextAreaElement;
    expect(ta.value).toBe('<p>hello world</p>');
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(btn(f, 'Bold').disabled).toBe(true);
    ta.value = '<p onclick="alert(1)">changed</p><script>alert(2)</script>';
    ta.dispatchEvent(new Event('change'));
    await tick(f);
    await f.whenStable();
    expect(f.componentInstance.model).toBe('<p>changed</p>');
    tabs[0].click();
    await tick(f);
    expect(surface(f).innerHTML).toBe('<p>changed</p>');
  });

  it('works with a reactive control and its required validator', async () => {
    const f = await render();
    const ctrl = f.componentInstance.control;
    expect(ctrl.valid).toBe(false);
    surface(f, 'b').innerHTML = '<p>typed</p>';
    surface(f, 'b').dispatchEvent(new Event('input', { bubbles: true }));
    await tick(f);
    expect(ctrl.value).toBe('<p>typed</p>');
    expect(ctrl.valid).toBe(true);
    surface(f, 'b').innerHTML = '<p><br></p>';
    surface(f, 'b').dispatchEvent(new Event('input', { bubbles: true }));
    await tick(f);
    expect(ctrl.value).toBe('');
    expect(ctrl.valid).toBe(false);
  });

  it('drops script injected into the editing area when the value is read', async () => {
    const f = await render();
    surface(f, 'b').innerHTML = '<p>x</p><img src=x onerror=alert(1)><script>alert(1)</script>';
    surface(f, 'b').dispatchEvent(new Event('input', { bubbles: true }));
    await tick(f);
    expect(f.componentInstance.control.value).not.toMatch(/onerror|script/);
  });

  it('moves surplus tools into the More menu when the toolbar is narrow', async () => {
    const f = await render();
    f.componentInstance.toolbar.set(['bold', 'italic', 'underline', 'strike', 'bulletList', 'numberedList']);
    await tick(f);
    const comp = f.debugElement.children[0].componentInstance as { toolbarWidth: { set(n: number): void } };
    comp.toolbarWidth.set(140);
    await tick(f);
    const more = btn(f, 'More tools');
    expect(more).toBeTruthy();
    const visible = Array.from(f.nativeElement.querySelectorAll('#a .tng-rte__toolbar > .tng-rte__group button') as NodeListOf<HTMLElement>);
    expect(visible.length).toBeLessThan(6);
    more.click();
    await tick(f);
    const panel = f.nativeElement.querySelector('#a .tng-rte__more') as HTMLElement;
    expect(panel.querySelectorAll('button').length + visible.length).toBe(6);
    comp.toolbarWidth.set(2000);
    await tick(f);
    expect(f.nativeElement.querySelector('#a .tng-rte__more')).toBeNull();
    expect(btn(f, 'More tools')).toBeUndefined();
  });

  it('toggles a task item by clicking its box', async () => {
    const f = await render();
    f.componentInstance.control.setValue('<ul data-task=""><li data-checked="false">todo</li></ul>');
    await tick(f);
    await f.whenStable();
    const li = surface(f, 'b').querySelector('li') as HTMLElement;
    li.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 2 }));
    await tick(f);
    expect(f.componentInstance.control.value).toContain('data-checked="true"');
  });
});

describe('TngRichTextEditor selection and insert API', () => {
  it('reads and sets a selection by text offsets, inserts text and formats a range', async () => {
    const f = await render();
    const ed = f.debugElement.query((d) => d.nativeElement.id === 'a').componentInstance as TngRichTextEditor;
    ed.setSelection(6, 5);
    expect(ed.getSelection()).toEqual({ index: 6, length: 5 });
    ed.formatRange(0, 5, 'bold');
    await tick(f);
    expect(ed.getHtml()).toContain('<strong>hello</strong>');
    ed.setSelection(5, 0);
    ed.insertText('{{name}}');
    await tick(f);
    expect(ed.getText()).toContain('hello{{name}} world');
  });
});
