import {
  tngApplyLink,
  tngApplyStyle,
  tngBackspaceAtStart,
  tngBlockAt,
  tngClearFormatting,
  tngEnsureBlocks,
  tngEnter,
  tngIndent,
  tngInsertHtml,
  tngInsertImage,
  tngInsertRule,
  tngInsertTable,
  tngInsertText,
  tngMarkActive,
  tngMarkdownBacktick,
  tngMarkdownFence,
  tngMarkdownSpace,
  tngOutdent,
  tngRemoveLink,
  tngSetAlign,
  tngSetBlock,
  tngTableAddColumn,
  tngTableAddRow,
  tngTableDelete,
  tngTableDeleteColumn,
  tngTableDeleteRow,
  tngTableTab,
  tngToggleList,
  tngToggleMark,
  tngToggleQuote,
  tngSetSelection,
  tngSelectionRange,
} from './rte-dom';
import { tngSanitizeHtml } from './rte-sanitize';

let root: HTMLElement;

function mk(html: string): HTMLElement {
  root = document.createElement('div');
  root.contentEditable = 'true';
  root.innerHTML = html;
  document.body.appendChild(root);
  return root;
}

function select(startNode: Node, so: number, endNode: Node = startNode, eo: number = so): void {
  const r = document.createRange();
  r.setStart(startNode, so);
  r.setEnd(endNode, eo);
  tngSetSelection(root, r);
}

/** Selects a range of text inside the first text node found at `path` (a CSS selector inside the root). */
function selectText(selector: string, from: number, to: number): void {
  const el = root.querySelector(selector) as Element;
  const text = (function find(n: Node): Text | null {
    for (const c of Array.from(n.childNodes)) {
      if (c.nodeType === 3 && (c.textContent ?? '').length) return c as Text;
      const f = find(c);
      if (f) return f;
    }
    return null;
  })(el) as Text;
  select(text, from, text, to);
}

function html(): string {
  return tngSanitizeHtml(root.innerHTML);
}

afterEach(() => {
  root?.remove();
  document.getSelection()?.removeAllRanges();
});

describe('inline marks', () => {
  it('bolds part of a paragraph and toggles it back off', () => {
    mk('<p>hello world</p>');
    selectText('p', 0, 5);
    expect(tngToggleMark(root, 'strong')).toBe(true);
    expect(html()).toBe('<p><strong>hello</strong> world</p>');
    expect(tngMarkActive(root, 'strong')).toBe(true);
    tngToggleMark(root, 'strong');
    expect(html()).toBe('<p>hello world</p>');
    expect(tngMarkActive(root, 'strong')).toBe(false);
  });

  it('removes a mark from the middle of a marked run and leaves it on both sides', () => {
    mk('<p><strong>abcdef</strong></p>');
    selectText('strong', 2, 4);
    tngToggleMark(root, 'strong');
    expect(html()).toBe('<p><strong>ab</strong>cd<strong>ef</strong></p>');
  });

  it('extends a mark over a selection that is only partly marked', () => {
    mk('<p>a <strong>b</strong> c</p>');
    const p = root.querySelector('p') as HTMLElement;
    select(p.firstChild as Text, 0, p.lastChild as Text, 2);
    tngToggleMark(root, 'strong');
    expect(html()).toBe('<p><strong>a b c</strong></p>');
  });

  it('formats across several paragraphs', () => {
    mk('<p>one</p><p>two</p>');
    const ps = root.querySelectorAll('p');
    select(ps[0].firstChild as Text, 1, ps[1].firstChild as Text, 2);
    tngToggleMark(root, 'em');
    expect(html()).toBe('<p>o<em>ne</em></p><p><em>tw</em>o</p>');
  });

  it('makes subscript and superscript exclusive', () => {
    mk('<p>x2</p>');
    selectText('p', 1, 2);
    tngToggleMark(root, 'sup');
    expect(html()).toBe('<p>x<sup>2</sup></p>');
    tngToggleMark(root, 'sub');
    expect(html()).toBe('<p>x<sub>2</sub></p>');
  });

  it('starts a mark at a collapsed caret for the next typing', () => {
    mk('<p>ab</p>');
    const t = root.querySelector('p')!.firstChild as Text;
    select(t, 1);
    tngToggleMark(root, 'strong');
    const r = tngSelectionRange(root)!;
    expect(r.collapsed).toBe(true);
    expect(r.startContainer.parentElement?.tagName).toBe('STRONG');
    (r.startContainer as Text).insertData(1, 'X');
    expect(html()).toBe('<p>a<strong>X</strong>b</p>');
  });

  it('applies and removes colour, background and font size', () => {
    mk('<p>abcdef</p>');
    selectText('p', 1, 4);
    tngApplyStyle(root, 'color', '#ff0000');
    expect(html()).toBe('<p>a<span style="color: rgb(255, 0, 0)">bcd</span>ef</p>');
    tngApplyStyle(root, 'background-color', '#ffff00');
    tngApplyStyle(root, 'font-size', '24px');
    const span = root.querySelector('span') as HTMLElement;
    expect(span.style.color).not.toBe('');
    expect(span.style.backgroundColor).not.toBe('');
    expect(span.style.fontSize).toBe('24px');
    tngApplyStyle(root, 'color', null);
    expect((root.querySelector('span') as HTMLElement).style.color).toBe('');
    tngApplyStyle(root, 'background-color', null);
    tngApplyStyle(root, 'font-size', null);
    expect(html()).toBe('<p>abcdef</p>');
  });

  it('replaces a colour inside a coloured run without nesting', () => {
    mk('<p><span style="color: #00ff00">abcdef</span></p>');
    selectText('span', 2, 4);
    tngApplyStyle(root, 'color', '#0000ff');
    const colours = Array.from(root.querySelectorAll('span')).map((s) => s.textContent);
    expect(colours.join('|')).toBe('ab|cd|ef');
    expect(root.querySelectorAll('span span').length).toBe(0);
  });

  it('clears marks, styles, headings and alignment', () => {
    mk('<h2 style="text-align:center"><strong>ti</strong><span style="color:#f00">tle</span></h2>');
    const h = root.querySelector('h2') as HTMLElement;
    select(h, 0, h, h.childNodes.length);
    tngClearFormatting(root);
    expect(html()).toBe('<p>title</p>');
  });
});

describe('blocks', () => {
  it('turns paragraphs into headings and back', () => {
    mk('<p>title</p>');
    selectText('p', 1, 1);
    tngSetBlock(root, 'h2');
    expect(html()).toBe('<h2>title</h2>');
    expect(tngBlockAt(root)).toBe('h2');
    tngSetBlock(root, 'h2');
    expect(html()).toBe('<p>title</p>');
  });

  it('turns a paragraph into a code block with its line breaks kept, and back', () => {
    mk('<p>a<br>b</p>');
    selectText('p', 1, 1);
    tngSetBlock(root, 'pre');
    expect(html()).toBe('<pre>a\nb</pre>');
    tngSetBlock(root, 'p');
    expect(html()).toBe('<p>a<br>b</p>');
  });

  it('wraps blocks in a quote and lifts them out again', () => {
    mk('<p>a</p><p>b</p>');
    const ps = root.querySelectorAll('p');
    select(ps[0].firstChild as Text, 0, ps[1].firstChild as Text, 1);
    tngToggleQuote(root);
    expect(html()).toBe('<blockquote><p>a</p><p>b</p></blockquote>');
    tngToggleQuote(root);
    expect(html()).toBe('<p>a</p><p>b</p>');
  });

  it('aligns blocks', () => {
    mk('<p>a</p>');
    selectText('p', 0, 1);
    tngSetAlign(root, 'center');
    expect(html()).toBe('<p style="text-align: center">a</p>');
    tngSetAlign(root, 'left');
    expect(html()).toBe('<p>a</p>');
  });

  it('wraps stray text and guarantees a block', () => {
    mk('loose <strong>text</strong>');
    tngEnsureBlocks(root);
    expect(html()).toBe('<p>loose <strong>text</strong></p>');
    mk('');
    tngEnsureBlocks(root);
    expect(root.innerHTML).toBe('<p><br></p>');
  });
});

describe('lists', () => {
  it('builds one list from consecutive paragraphs and returns them to paragraphs', () => {
    mk('<p>a</p><p>b</p><p>c</p>');
    const ps = root.querySelectorAll('p');
    select(ps[0].firstChild as Text, 0, ps[1].firstChild as Text, 1);
    tngToggleList(root, 'ul');
    expect(html()).toBe('<ul><li>a</li><li>b</li></ul><p>c</p>');
    tngToggleList(root, 'ul');
    expect(html()).toBe('<p>a</p><p>b</p><p>c</p>');
  });

  it('switches a bullet list to a numbered list and builds task lists', () => {
    mk('<ul><li>a</li><li>b</li></ul>');
    selectText('li', 0, 0);
    tngToggleList(root, 'ol');
    expect(html()).toBe('<ol><li>a</li><li>b</li></ol>');
    tngToggleList(root, 'task');
    expect(html()).toBe('<ul data-task=""><li data-checked="false">a</li><li data-checked="false">b</li></ul>');
  });

  it('removes only the selected item and splits the list', () => {
    mk('<ul><li>a</li><li>b</li><li>c</li></ul>');
    selectText('li:nth-child(2)', 0, 0);
    tngToggleList(root, 'ul');
    expect(html()).toBe('<ul><li>a</li></ul><p>b</p><ul><li>c</li></ul>');
  });

  it('indents an item under the previous one and outdents it again', () => {
    mk('<ul><li>a</li><li>b</li></ul>');
    selectText('li:nth-child(2)', 0, 0);
    expect(tngIndent(root)).toBe(true);
    expect(html()).toBe('<ul><li>a<ul><li>b</li></ul></li></ul>');
    expect(tngOutdent(root)).toBe(true);
    expect(html()).toBe('<ul><li>a</li><li>b</li></ul>');
  });

  it('cannot indent the first item; outdenting a top-level item leaves the list', () => {
    mk('<ul><li>a</li></ul>');
    selectText('li', 0, 0);
    expect(tngIndent(root)).toBe(false);
    tngOutdent(root);
    expect(html()).toBe('<p>a</p>');
  });

  it('turns a list into a quote-free paragraph set with Backspace at the start of an item', () => {
    mk('<ul><li>a</li></ul>');
    selectText('li', 0, 0);
    expect(tngBackspaceAtStart(root)).toBe(true);
    expect(html()).toBe('<p>a</p>');
  });
});

describe('Enter', () => {
  it('splits a paragraph at the caret', () => {
    mk('<p>hello world</p>');
    selectText('p', 5, 5);
    tngEnter(root, false);
    expect(html()).toBe('<p>hello</p><p> world</p>');
    expect((tngSelectionRange(root)!.startContainer as Element).textContent).toBe(' world');
  });

  it('does not duplicate a heading id when a heading is split', () => {
    mk('<h2 id="intro">Hello world</h2>');
    selectText('h2', 5, 5);
    tngEnter(root, false);
    expect(root.querySelectorAll('[id="intro"]').length).toBe(1);
  });

  it('starts a paragraph after a heading when Enter is pressed at its end', () => {
    mk('<h1>Title</h1>');
    selectText('h1', 5, 5);
    tngEnter(root, false);
    expect(root.children[1].tagName).toBe('P');
  });

  it('adds list items and leaves the list on an empty item', () => {
    mk('<ul><li>a</li></ul>');
    selectText('li', 1, 1);
    tngEnter(root, false);
    expect(root.querySelectorAll('li').length).toBe(2);
    tngEnter(root, false);
    expect(root.querySelectorAll('li').length).toBe(1);
    expect(root.lastElementChild?.tagName).toBe('P');
  });

  it('inserts a line break with Shift+Enter', () => {
    mk('<p>ab</p>');
    selectText('p', 1, 1);
    tngEnter(root, true);
    expect(html()).toBe('<p>a<br>b</p>');
  });

  it('inserts line feeds in a code block and leaves it on the second Enter at the end', () => {
    mk('<pre>code</pre>');
    selectText('pre', 4, 4);
    tngEnter(root, false);
    tngEnter(root, false);
    expect(root.querySelector('pre')?.textContent).toBe('code');
    expect(root.lastElementChild?.tagName).toBe('P');
  });

  it('steps out of a quote on an empty line', () => {
    mk('<blockquote><p>q</p><p><br></p></blockquote>');
    const empty = root.querySelectorAll('p')[1];
    select(empty, 0);
    tngEnter(root, false);
    expect(html()).toBe('<blockquote><p>q</p></blockquote><p><br></p>');
  });

  it('replaces the selection when it is not collapsed', () => {
    mk('<p>abcdef</p>');
    selectText('p', 2, 4);
    tngEnter(root, false);
    expect(html()).toBe('<p>ab</p><p>ef</p>');
  });
});

describe('Markdown-style shortcuts', () => {
  const typeMarker = (marker: string): void => {
    mk(`<p>${marker}</p>`);
    selectText('p', marker.length, marker.length);
  };

  it('# makes a heading, ### a level 3 heading', () => {
    typeMarker('#');
    expect(tngMarkdownSpace(root)).toBe(true);
    expect(html()).toBe('<h1><br></h1>'.replace('<br>', '<br>'));
    typeMarker('###');
    tngMarkdownSpace(root);
    expect(root.firstElementChild?.tagName).toBe('H3');
  });

  it('- and 1. make lists, [] a task list, > a quote', () => {
    typeMarker('-');
    tngMarkdownSpace(root);
    expect(root.firstElementChild?.tagName).toBe('UL');
    typeMarker('1.');
    tngMarkdownSpace(root);
    expect(root.firstElementChild?.tagName).toBe('OL');
    typeMarker('[]');
    tngMarkdownSpace(root);
    expect(root.firstElementChild?.hasAttribute('data-task')).toBe(true);
    typeMarker('>');
    tngMarkdownSpace(root);
    expect(root.firstElementChild?.tagName).toBe('BLOCKQUOTE');
  });

  it('ignores a marker that is not alone before the caret', () => {
    mk('<p>text # </p>');
    selectText('p', 6, 6);
    expect(tngMarkdownSpace(root)).toBe(false);
    expect(html()).toBe('<p>text # </p>');
  });

  it('turns `code` between backticks into inline code', () => {
    mk('<p>use `npm i</p>');
    selectText('p', 10, 10);
    expect(tngMarkdownBacktick(root)).toBe(true);
    expect(html()).toBe('<p>use <code>npm i</code></p>');
  });

  it('turns ``` followed by Enter into a code block', () => {
    mk('<p>```</p>');
    selectText('p', 3, 3);
    expect(tngMarkdownFence(root)).toBe(true);
    expect(root.firstElementChild?.tagName).toBe('PRE');
  });
});

describe('links and images', () => {
  it('links the selected text', () => {
    mk('<p>see docs now</p>');
    selectText('p', 4, 8);
    tngApplyLink(root, { href: 'https://example.com', text: 'docs', newTab: true });
    expect(html()).toBe('<p>see <a href="https://example.com" target="_blank" rel="noopener noreferrer">docs</a> now</p>');
  });

  it('inserts a new link with its own text at a caret and edits and removes an existing link', () => {
    mk('<p>go</p>');
    selectText('p', 2, 2);
    tngApplyLink(root, { href: 'https://a.test', text: 'here', newTab: false });
    expect(html()).toBe('<p>go<a href="https://a.test" rel="noopener noreferrer">here</a></p>');
    const a = root.querySelector('a') as HTMLElement;
    select(a.firstChild as Text, 1);
    tngApplyLink(root, { href: 'https://b.test', text: 'here', newTab: true });
    expect(root.querySelector('a')?.getAttribute('href')).toBe('https://b.test');
    expect(root.querySelector('a')?.getAttribute('target')).toBe('_blank');
    select(root.querySelector('a')!.firstChild as Text, 1);
    expect(tngRemoveLink(root)).toBe(true);
    expect(html()).toBe('<p>gohere</p>');
  });

  it('inserts an image at the caret', () => {
    mk('<p>ab</p>');
    selectText('p', 1, 1);
    tngInsertImage(root, 'https://x.test/a.png', 'An image');
    expect(html()).toBe('<p>a<img src="https://x.test/a.png" alt="An image">b</p>');
  });
});

describe('rule, tables and inserted content', () => {
  it('inserts a rule after the current block with a paragraph below it', () => {
    mk('<p>a</p>');
    selectText('p', 1, 1);
    tngInsertRule(root);
    expect(html()).toBe('<p>a</p><hr><p><br></p>');
  });

  it('inserts a table, adds and removes rows and columns, and deletes it', () => {
    mk('<p>x</p>');
    selectText('p', 1, 1);
    const t = tngInsertTable(root, 2, 3)!;
    expect(t.rows.length).toBe(2);
    expect(t.rows[0].cells.length).toBe(3);
    expect(t.rows[0].cells[0].tagName).toBe('TH');
    expect(tngSelectionRange(root)!.startContainer.parentElement?.closest('th')).toBe(t.rows[0].cells[0]);
    expect(tngInsertTable(root, 2, 2)).toBeNull(); // no nested tables
    tngTableAddRow(root, 'below');
    expect(t.rows.length).toBe(3);
    tngTableAddColumn(root, 'right');
    expect(t.rows[0].cells.length).toBe(4);
    expect(t.rows[2].cells.length).toBe(4);
    tngTableDeleteColumn(root);
    expect(t.rows[0].cells.length).toBe(3);
    tngTableDeleteRow(root);
    expect(t.rows.length).toBe(2);
    expect(tngTableDelete(root)).toBe(true);
    expect(root.querySelector('table')).toBeNull();
    expect(root.firstElementChild?.tagName).toBe('P');
  });

  it('moves between cells with Tab and adds a row after the last cell', () => {
    mk('<p>x</p>');
    selectText('p', 1, 1);
    const t = tngInsertTable(root, 1, 2)!;
    tngTableTab(root, false);
    expect(tngSelectionRange(root)!.startContainer.parentElement?.closest('th')).toBe(t.rows[0].cells[1]);
    tngTableTab(root, false);
    expect(t.rows.length).toBe(2);
    tngTableTab(root, true);
    expect(tngSelectionRange(root)!.startContainer.parentElement?.closest('th')).toBe(t.rows[0].cells[1]);
  });

  it('inserts a single pasted paragraph into the current line, and several blocks as blocks', () => {
    mk('<p>abcd</p>');
    selectText('p', 2, 2);
    tngInsertHtml(root, '<p>XY</p>');
    expect(html()).toBe('<p>abXYcd</p>');
    tngInsertHtml(root, '<h2>Head</h2><p>Body</p>');
    expect(html()).toBe('<p>abXY</p><h2>Head</h2><p>Bodycd</p>');
  });

  it('flattens pasted blocks inside a list item', () => {
    mk('<ul><li>ab</li></ul>');
    selectText('li', 1, 1);
    tngInsertHtml(root, '<p>x</p><p>y</p>');
    expect(html()).toBe('<ul><li>ax<br>yb</li></ul>');
  });

  it('inserts plain text with line breaks, and replaces a selection', () => {
    mk('<p>abcd</p>');
    selectText('p', 1, 3);
    tngInsertText(root, 'X\nY');
    expect(html()).toBe('<p>aX<br>Yd</p>');
  });
});
