import { describe, expect, it } from 'vitest';
import { tngCanFormat, tngFormatCode, tngFormatJson } from './code-format';

describe('tngFormatJson', () => {
  it('pretty-prints with 2 spaces, 4 spaces or tabs', () => {
    expect(tngFormatJson('{"a":[1,2],"b":{"c":null}}')).toBe('{\n  "a": [\n    1,\n    2\n  ],\n  "b": {\n    "c": null\n  }\n}');
    expect(tngFormatJson('{"a":1}', { indent: 4 })).toBe('{\n    "a": 1\n}');
    expect(tngFormatJson('{"a":1}', { indent: 'tab' })).toBe('{\n\t"a": 1\n}');
  });

  it('minifies', () => {
    expect(tngFormatJson('{\n  "a": [1, 2],\n  "b": "x y"\n}', { minify: true })).toBe('{"a":[1,2],"b":"x y"}');
  });

  it('sorts keys at every level but keeps array order', () => {
    expect(tngFormatJson('{"b":1,"a":{"z":1,"y":[3,1,2]}}', { sortKeys: true, minify: true })).toBe('{"a":{"y":[3,1,2],"z":1},"b":1}');
  });

  it('returns null for invalid JSON and accepts scalars', () => {
    expect(tngFormatJson('{"a":')).toBeNull();
    expect(tngFormatJson('')).toBeNull();
    expect(tngFormatJson('42')).toBe('42');
    expect(tngFormatJson('"x"', { minify: true })).toBe('"x"');
  });
});

describe('tngFormatCode', () => {
  it('re-indents JavaScript by its brackets and trims trailing white space', () => {
    const src = 'function f(a) {\nif (a) {   \nreturn [\n1,\n2\n];\n} else {\nreturn 0;\n}\n}';
    expect(tngFormatCode(src, 'js')).toBe(
      'function f(a) {\n  if (a) {\n    return [\n      1,\n      2\n    ];\n  } else {\n    return 0;\n  }\n}',
    );
  });

  it('uses 4 spaces or tabs on request', () => {
    expect(tngFormatCode('a {\ncolor: red;\n}', 'css', 4)).toBe('a {\n    color: red;\n}');
    expect(tngFormatCode('a {\ncolor: red;\n}', 'css', 'tab')).toBe('a {\n\tcolor: red;\n}');
  });

  it('ignores brackets inside strings and comments', () => {
    const src = 'const s = "{";\n// }\nconst t = \'}\';\n/* { */\nlet x = 1;';
    expect(tngFormatCode(src, 'ts')).toBe(src);
  });

  it('leaves the inside of template literals and block comments alone', () => {
    const src = 'const t = `\n   keep {\n`;\n/*\n   also keep\n*/\nif (x) {\ny();\n}';
    expect(tngFormatCode(src, 'js')).toBe('const t = `\n   keep {\n`;\n/*\n   also keep\n*/\nif (x) {\n  y();\n}');
  });

  it('indents HTML by its tags and treats void elements as closed', () => {
    const src = '<div>\n<img src="a.png">\n<ul>\n<li>One</li>\n</ul>\n</div>';
    expect(tngFormatCode(src, 'html')).toBe('<div>\n  <img src="a.png">\n  <ul>\n    <li>One</li>\n  </ul>\n</div>');
  });

  it('never joins or splits lines and keeps blank lines', () => {
    const src = 'a {\n\n\ncolor: red;\n}\n';
    expect(tngFormatCode(src, 'css').split('\n').length).toBe(src.split('\n').length);
  });

  it('is idempotent', () => {
    const src = 'function f() {\nif (1) {\nx();\n}\n}';
    const once = tngFormatCode(src, 'js');
    expect(tngFormatCode(once, 'js')).toBe(once);
  });

  it('does not go below zero on stray closers and passes other languages through', () => {
    expect(tngFormatCode('}\nx', 'js')).toBe('}\nx');
    expect(tngFormatCode('  # a\n  b', 'markdown')).toBe('  # a\n  b');
    expect(tngCanFormat('sql')).toBe(false);
    expect(tngCanFormat('ts')).toBe(true);
  });
});
