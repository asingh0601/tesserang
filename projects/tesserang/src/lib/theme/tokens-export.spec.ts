import { TNG_TOKENS, tngExportTokens, tngResolveTokens } from './tokens-export';

describe('tngExportTokens', () => {
  it('keeps the token table in step with tokens.scss', async () => {
    const nodeFs = 'node:' + 'fs'; // built at run time: the library has no node typings
    const { readFileSync } = (await import(/* @vite-ignore */ nodeFs)) as { readFileSync: (p: string, enc: string) => string };
    const text = readFileSync('projects/tesserang/src/lib/theme/tokens.scss', 'utf8'); // the test runs from the workspace root
    const light = text.slice(0, text.indexOf('@mixin'));
    for (const t of TNG_TOKENS) {
      const m = new RegExp(`--tng-${t.name}:\\s*([^;]+);`).exec(light);
      expect(m, `--tng-${t.name} missing in tokens.scss`).not.toBeNull();
      expect(m![1].trim()).toBe(t.light);
    }
    const dark = text.slice(text.indexOf('@mixin'), text.indexOf(":root[data-tng-mode='dark']"));
    for (const t of TNG_TOKENS.filter((x) => x.dark)) {
      const m = new RegExp(`--tng-${t.name}:\\s*([^;]+);`).exec(dark);
      expect(m, `dark --tng-${t.name} missing`).not.toBeNull();
      expect(m![1].trim()).toBe(t.dark);
    }
    expect(TNG_TOKENS.filter((x) => x.dark).length).toBe((dark.match(/--tng-[a-z-]+:/g) ?? []).length);
  });

  it('W3C output has $type and $value with aliases and a dark extension', () => {
    const json = JSON.parse(tngExportTokens('w3c'));
    expect(json.color.bg.$type).toBe('color');
    expect(json.color.bg.$value).toBe('#ffffff');
    expect(json.color.bg.$extensions.mode.dark).toBe('#0a1220');
    expect(json.color.primary.$value).toBe('{color.brand.600}');
    expect(json.color.primary.$extensions.mode.dark).toBe('{color.brand.500}');
    expect(json.color['focus-ring'].$value).toBe('rgba(14, 165, 233, 0.45)');
    expect(json.color.danger.$extensions).toBeUndefined();
    expect(json.size.radius).toEqual({ $type: 'dimension', $value: '8px' });
    expect(json.font.family.$value[0]).toBe('system-ui');
    expect(json.motion.transition.$value).toBe('140ms');
  });

  it('W3C dark-only output has the dark values and no extensions', () => {
    const json = JSON.parse(tngExportTokens('w3c', { mode: 'dark' }));
    expect(json.color.bg.$value).toBe('#0a1220');
    expect(json.color.bg.$extensions).toBeUndefined();
  });

  it('Tokens Studio output has light and dark sets, themes and value/type pairs', () => {
    const json = JSON.parse(tngExportTokens('tokens-studio'));
    expect(json.light.color.bg).toEqual({ value: '#ffffff', type: 'color' });
    expect(json.dark.color.bg).toEqual({ value: '#0a1220', type: 'color' });
    expect(json.dark.color.danger).toBeUndefined(); // unchanged tokens stay in the light set only
    expect(json.light.size.radius.type).toBe('borderRadius');
    expect(json.$metadata.tokenSetOrder).toEqual(['light', 'dark']);
    expect(json.$themes.map((t: { id: string }) => t.id)).toEqual(['light', 'dark']);
  });

  it('CSS output holds every token in :root and only the changed ones in the dark block', () => {
    const css = tngExportTokens('css');
    expect(css).toContain(':root {');
    expect(css).toContain('--tng-brand-600: #0369a1;');
    expect(css).toContain('--tng-primary: var(--tng-brand-600);');
    const dark = css.slice(css.indexOf("data-tng-mode='dark'"));
    expect(dark).toContain('--tng-bg: #0a1220;');
    expect(dark).not.toContain('--tng-danger:');
    expect(tngExportTokens('css', { mode: 'light' })).not.toContain('data-tng-mode');
  });

  it('SCSS output has $tng- and $tng-dark- variables', () => {
    const scss = tngExportTokens('scss');
    expect(scss).toContain('$tng-bg: #ffffff;');
    expect(scss).toContain('$tng-primary: $tng-brand-600;');
    expect(scss).toContain('$tng-dark-bg: #0a1220;');
    expect(scss).toContain('$tng-dark-primary: $tng-dark-brand-500;');
    expect(scss).toContain('$tng-dark-danger: $tng-danger;');
  });

  it('Tailwind output extends the theme with variable references, or literals for one mode', () => {
    const both = tngExportTokens('tailwind');
    expect(both).toContain('module.exports');
    expect(both).toContain('"bg": "var(--tng-bg)"');
    const dark = tngExportTokens('tailwind', { mode: 'dark' });
    expect(dark).toContain('"bg": "#0a1220"');
    expect(dark).toContain('"DEFAULT": "8px"');
  });

  it('applies the brand colour and radius to every format', () => {
    const o = { brand: '#7c3aed', radius: 12 };
    const w3c = JSON.parse(tngExportTokens('w3c', o));
    expect(w3c.color.brand['600'].$value).toBe('#7c3aed');
    expect(w3c.color.brand['300'].$value).toBe('#cbb0f8'); // 40% brand, 60% white
    expect(w3c.size.radius.$value).toBe('12px');
    expect(w3c.size['radius-sm'].$value).toBe('10px');
    expect(tngExportTokens('css', o)).toContain('--tng-brand-700: color-mix(in srgb, #7c3aed 80%, black);');
  });

  it('ignores an invalid brand and honours a prefix', () => {
    expect(tngExportTokens('css', { brand: 'red; }' })).toContain('--tng-brand-600: #0369a1;');
    const css = tngExportTokens('css', { prefix: 'acme' });
    expect(css).toContain('--acme-primary: var(--acme-brand-600);');
    expect(css).toContain("data-acme-mode='dark'");
  });

  it('resolves every colour to a literal', () => {
    for (const t of tngResolveTokens({ brand: '#123456' })) {
      if (t.def.type !== 'color') continue;
      expect(t.literal.light, t.def.name).toMatch(/^(#[0-9a-f]{6}|rgba\(.+\))$/);
      expect(t.literal.dark, t.def.name).toMatch(/^(#[0-9a-f]{6}|rgba\(.+\))$/);
    }
  });
});
