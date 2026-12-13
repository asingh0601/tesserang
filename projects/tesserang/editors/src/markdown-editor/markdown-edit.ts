/** Pure text transforms behind the Markdown editor toolbar and keys. Each returns an edit to apply to the textarea. */

/** A change to the text: replace `[from, to)` with `text`, then select `[selStart, selEnd]` (positions in the new text). */
export interface TngMdEdit {
  from: number;
  to: number;
  text: string;
  selStart: number;
  selEnd: number;
}

/** Applies an edit to a string. */
export function tngMdApply(value: string, edit: TngMdEdit): string {
  return value.slice(0, edit.from) + edit.text + value.slice(edit.to);
}

/** Wraps the selection in `before`/`after` (for example `**`), or removes the wrapper when it is already there. */
export function tngMdWrap(v: string, s: number, e: number, before: string, after = before, placeholder = ''): TngMdEdit {
  if (s >= before.length && v.slice(s - before.length, s) === before && v.slice(e, e + after.length) === after) {
    const from = s - before.length;
    const inner = v.slice(s, e);
    return { from, to: e + after.length, text: inner, selStart: from, selEnd: from + inner.length };
  }
  const sel = v.slice(s, e);
  if (sel.length >= before.length + after.length && sel.startsWith(before) && sel.endsWith(after)) {
    const inner = sel.slice(before.length, sel.length - after.length);
    return { from: s, to: e, text: inner, selStart: s, selEnd: s + inner.length };
  }
  const body = sel || placeholder;
  return { from: s, to: e, text: before + body + after, selStart: s + before.length, selEnd: s + before.length + body.length };
}

function lineRange(v: string, s: number, e: number): { start: number; end: number } {
  const start = v.lastIndexOf('\n', s - 1) + 1;
  const last = e > s && v[e - 1] === '\n' ? e - 1 : e;
  const nl = v.indexOf('\n', last);
  return { start, end: nl < 0 ? v.length : nl };
}

export type TngMdLineKind = 'quote' | 'bullet' | 'numbered' | 'task' | 'heading';

const LIST_MARK = /^(\s*)(?:[-*+] \[[ xX]\] |[-*+] |\d+[.)] )/;

function relocate(from: number, s: number, e: number, firstDelta: number, totalDelta: number, text: string): TngMdEdit {
  const selStart = Math.max(from, s + firstDelta);
  const selEnd = Math.max(selStart, Math.min(from + text.length, e + totalDelta));
  return { from, to: from, text, selStart, selEnd };
}

/** Toggles a line prefix (quote, list marker or heading) on every line the selection touches. */
export function tngMdLines(v: string, s: number, e: number, kind: TngMdLineKind): TngMdEdit {
  const { start, end } = lineRange(v, s, e);
  const lines = v.slice(start, end).split('\n');
  const content = lines.filter((l) => l.trim() !== '');
  const has = (l: string): boolean => {
    switch (kind) {
      case 'quote':
        return /^\s*> ?/.test(l);
      case 'bullet':
        return /^\s*[-*+] (?!\[[ xX]\] )/.test(l);
      case 'numbered':
        return /^\s*\d+[.)] /.test(l);
      case 'task':
        return /^\s*[-*+] \[[ xX]\] /.test(l);
      default:
        return /^#{1,6} /.test(l);
    }
  };
  const allHave = content.length > 0 && content.every(has);
  let counter = 0;
  let headingLevel = 0;
  if (kind === 'heading') {
    const cur = /^(#{1,6}) /.exec(lines[0]);
    headingLevel = cur ? (cur[1].length >= 3 ? 0 : cur[1].length + 1) : 1;
  }
  const deltas: number[] = [];
  const out = lines.map((l) => {
    if (l.trim() === '' && lines.length > 1) {
      deltas.push(0);
      return l;
    }
    let next: string;
    if (kind === 'quote') {
      next = allHave ? l.replace(/^(\s*)> ?/, '$1') : '> ' + l;
    } else if (kind === 'heading') {
      const bare = l.replace(/^#{1,6} /, '');
      next = headingLevel ? '#'.repeat(headingLevel) + ' ' + bare : bare;
    } else {
      const bare = l.replace(LIST_MARK, '$1');
      if (allHave) next = bare;
      else {
        const indent = /^\s*/.exec(bare)?.[0] ?? '';
        const body = bare.slice(indent.length);
        counter++;
        const mark = kind === 'bullet' ? '- ' : kind === 'task' ? '- [ ] ' : `${counter}. `;
        next = indent + mark + body;
      }
    }
    deltas.push(next.length - l.length);
    return next;
  });
  const text = out.join('\n');
  const total = deltas.reduce((a, b) => a + b, 0);
  return { ...relocate(start, s, e, deltas[0] ?? 0, total, text), to: end };
}

/** Wraps the selection as inline code, or as a fenced block when it spans lines. */
export function tngMdCode(v: string, s: number, e: number): TngMdEdit {
  return v.slice(s, e).includes('\n') ? tngMdCodeBlock(v, s, e) : tngMdWrap(v, s, e, '`', '`', 'code');
}

/** Surrounds the selected lines with a fenced code block. */
export function tngMdCodeBlock(v: string, s: number, e: number): TngMdEdit {
  const sel = v.slice(s, e);
  const lead = s === 0 || v[s - 1] === '\n' ? '' : '\n';
  const text = `${lead}\`\`\`\n${sel}\n\`\`\``;
  const caret = s + lead.length + 4;
  return { from: s, to: e, text, selStart: caret, selEnd: caret + sel.length };
}

/** Turns the selection into a link, or inserts a link template at the caret. */
export function tngMdLink(v: string, s: number, e: number): TngMdEdit {
  const sel = v.slice(s, e);
  if (/^(https?:\/\/|mailto:|tel:)\S+$/.test(sel)) {
    const label = 'link text';
    return { from: s, to: e, text: `[${label}](${sel})`, selStart: s + 1, selEnd: s + 1 + label.length };
  }
  const label = sel || 'link text';
  const url = 'https://';
  const text = `[${label}](${url})`;
  if (!sel) return { from: s, to: e, text, selStart: s + 1, selEnd: s + 1 + label.length };
  const urlStart = s + label.length + 3;
  return { from: s, to: e, text, selStart: urlStart, selEnd: urlStart + url.length };
}

function blockLead(v: string, s: number): string {
  const before = v.slice(0, s);
  if (s === 0 || before.endsWith('\n\n')) return '';
  return before.endsWith('\n') ? '\n' : '\n\n';
}

/** Inserts a three column table template at the caret. */
export function tngMdTable(v: string, s: number, e: number): TngMdEdit {
  const lead = blockLead(v, s);
  const head = '| Column 1 | Column 2 | Column 3 |\n| --- | --- | --- |\n| Cell | Cell | Cell |\n';
  const from = s + lead.length + 2;
  return { from: s, to: e, text: lead + head, selStart: from, selEnd: from + 'Column 1'.length };
}

/** Inserts a horizontal rule at the caret. */
export function tngMdRule(v: string, s: number, e: number): TngMdEdit {
  const lead = blockLead(v, s);
  const text = lead + '---\n\n';
  return { from: s, to: e, text, selStart: s + text.length, selEnd: s + text.length };
}

/** Indents (or outdents) the list items in the selection by four spaces; null when nothing would change. */
export function tngMdIndent(v: string, s: number, e: number, outdent: boolean): TngMdEdit | null {
  const { start, end } = lineRange(v, s, e);
  const lines = v.slice(start, end).split('\n');
  const deltas: number[] = [];
  const out = lines.map((l) => {
    if (!LIST_MARK.test(l)) {
      deltas.push(0);
      return l;
    }
    const next = outdent ? l.replace(/^(?: {1,4}|\t)/, '') : '    ' + l;
    deltas.push(next.length - l.length);
    return next;
  });
  if (deltas.every((d) => d === 0)) return null;
  const text = out.join('\n');
  const total = deltas.reduce((a, b) => a + b, 0);
  return { ...relocate(start, s, e, deltas[0] ?? 0, total, text), to: end };
}

/** True when the line holding the caret is a list item. */
export function tngMdInList(v: string, s: number): boolean {
  const { start, end } = lineRange(v, s, s);
  return LIST_MARK.test(v.slice(start, end));
}

/** The edit for Enter inside a list item or quote: continue it, or end it when the item is empty. Null for a plain Enter. */
export function tngMdEnter(v: string, s: number, e: number): TngMdEdit | null {
  if (s !== e) return null;
  const { start, end } = lineRange(v, s, s);
  const line = v.slice(start, end);

  const q = /^(\s*(?:> ?)+)(.*)$/.exec(line);
  if (q && !LIST_MARK.test(line)) {
    if (s < start + q[1].length) return null;
    if (q[2].trim() === '' && s === end) return { from: start, to: end, text: '', selStart: start, selEnd: start };
    const text = '\n' + q[1];
    return { from: s, to: s, text, selStart: s + text.length, selEnd: s + text.length };
  }

  const m = /^(\s*)([-*+]|\d+[.)])(\s+)(\[[ xX]\]\s+)?(.*)$/.exec(line);
  if (!m) return null;
  const prefixLen = m[1].length + m[2].length + m[3].length + (m[4]?.length ?? 0);
  if (s < start + prefixLen) return null;
  if (m[5].trim() === '' && s === end) return { from: start, to: end, text: '', selStart: start, selEnd: start };
  const ordered = /\d/.test(m[2]);
  const mark = ordered ? `${parseInt(m[2], 10) + 1}${m[2].slice(-1)}` : m[2];
  const text = '\n' + m[1] + mark + m[3] + (m[4] ? '[ ] ' : '');
  return { from: s, to: s, text, selStart: s + text.length, selEnd: s + text.length };
}

/** Word and character counts of the source. */
export function tngMdCounts(v: string): { words: number; chars: number } {
  const t = v.trim();
  return { words: t ? t.split(/\s+/).length : 0, chars: v.length };
}
