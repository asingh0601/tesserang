/**
 * A small single-pass syntax highlighter for Angular templates and TypeScript. Returns safe HTML.
 * Classes: tk-c comment, tk-s string, tk-t tag, tk-p punctuation, tk-a attribute, tk-k keyword,
 * tk-n number, tk-y type, tk-f function, tk-i interpolation.
 */
const ATTR = '(\\s+)([^\\s=&"\'>/]+)(=)?("[^"]*"|\'[^\']*\')?';

const TOKEN = new RegExp(
  [
    '(&lt;!--[\\s\\S]*?--&gt;|//[^\\n]*|/\\*[\\s\\S]*?\\*/)', // 1 comment
    '(&lt;/?)([a-zA-Z][\\w-]*)((?:\\s+[^\\s=&"\'>/]+(?:=(?:"[^"]*"|\'[^\']*\'))?)*)(\\s*/?)(&gt;)?', // 2 open, 3 name, 4 attrs, 5 slash, 6 close
    '(\\{\\{[\\s\\S]*?\\}\\})', // 7 interpolation
    '("[^"\\n]*"|\'[^\'\\n]*\'|`[^`]*`)', // 8 string
    '\\b(const|let|var|import|from|export|class|interface|type|readonly|new|return|if|else|true|false|null|undefined|extends|implements|async|await|public|private|protected|static)\\b', // 9 keyword
    '\\b(\\d+(?:\\.\\d+)?)\\b', // 10 number
    '\\b([A-Z][A-Za-z0-9]*)\\b', // 11 type
    '\\b([a-z_$][\\w$]*)(?=\\()', // 12 function
  ].join('|'),
  'g',
);

const ATTR_RE = new RegExp(ATTR, 'g');

function attrs(src: string): string {
  return src.replace(ATTR_RE, (_m, ws: string, name: string, eq: string, val: string) => {
    let out = `${ws}<span class="tk-a">${name}</span>`;
    if (eq) out += `<span class="tk-p">=</span>`;
    if (val) out += `<span class="tk-s">${val}</span>`;
    return out;
  });
}

export function tngHighlight(code: string): string {
  const escaped = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return escaped.replace(
    TOKEN,
    (m, comment, open, tag, attrSrc, slash, close, interp, str, kw, num, type, fn) => {
      if (comment) return `<span class="tk-c">${comment}</span>`;
      if (tag) {
        return (
          `<span class="tk-p">${open}</span><span class="tk-t">${tag}</span>` +
          attrs(attrSrc ?? '') +
          (slash ? `<span class="tk-p">${slash}</span>` : '') +
          (close ? `<span class="tk-p">${close}</span>` : '')
        );
      }
      if (interp) return `<span class="tk-i">${interp}</span>`;
      if (str) return `<span class="tk-s">${str}</span>`;
      if (kw) return `<span class="tk-k">${kw}</span>`;
      if (num) return `<span class="tk-n">${num}</span>`;
      if (type) return `<span class="tk-y">${type}</span>`;
      if (fn) return `<span class="tk-f">${fn}</span>`;
      return m;
    },
  );
}

/** Guesses the language label of a snippet. */
export function tngGuessLanguage(code: string): string {
  const t = code.trimStart();
  return t.startsWith('<') || /^<\w/m.test(t) && !/\b(import|const|class)\b/.test(t.split('\n')[0]) ? 'HTML' : 'TypeScript';
}
