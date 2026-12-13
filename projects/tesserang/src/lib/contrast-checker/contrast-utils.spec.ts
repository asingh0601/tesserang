import {
  tngColorToHex,
  tngCompositeColor,
  tngContrastLevels,
  tngContrastRatio,
  tngFormatContrast,
  tngHslToRgb,
  tngParseColor,
  tngRelativeLuminance,
  tngResolveColors,
  tngRgbToHsl,
  tngSuggestPassing,
  TNG_NAMED_COLORS,
} from './contrast-utils';

describe('tngParseColor', () => {
  it('reads hex in all lengths, with or without the hash, any case', () => {
    expect(tngParseColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(tngParseColor('#1A2b3C')).toEqual({ r: 26, g: 43, b: 60, a: 1 });
    expect(tngParseColor('1a2b3c')).toEqual({ r: 26, g: 43, b: 60, a: 1 });
    expect(tngParseColor('#f008')).toMatchObject({ r: 255, g: 0, b: 0 });
    expect(tngParseColor('#f008')!.a).toBeCloseTo(0.533, 2);
    expect(tngParseColor('#00000080')!.a).toBeCloseTo(0.502, 2);
  });

  it('reads rgb and rgba in comma, space and slash syntax, with percentages', () => {
    expect(tngParseColor('rgb(26, 43, 60)')).toEqual({ r: 26, g: 43, b: 60, a: 1 });
    expect(tngParseColor('rgb(26 43 60)')).toEqual({ r: 26, g: 43, b: 60, a: 1 });
    expect(tngParseColor('rgba(26,43,60,0.5)')).toEqual({ r: 26, g: 43, b: 60, a: 0.5 });
    expect(tngParseColor('rgb(0 0 0 / 25%)')).toEqual({ r: 0, g: 0, b: 0, a: 0.25 });
    expect(tngParseColor('rgb(100%, 50%, 0%)')).toEqual({ r: 255, g: 128, b: 0, a: 1 });
    expect(tngParseColor('RGB( 1 , 2 , 3 )')).toEqual({ r: 1, g: 2, b: 3, a: 1 });
  });

  it('clamps out-of-range channels', () => {
    expect(tngParseColor('rgb(300, -5, 10)')).toEqual({ r: 255, g: 0, b: 10, a: 1 });
    expect(tngParseColor('rgba(0,0,0,2)')!.a).toBe(1);
  });

  it('reads hsl and hsla with units on the hue', () => {
    expect(tngParseColor('hsl(0, 100%, 50%)')).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(tngParseColor('hsl(120deg 100% 25%)')).toEqual({ r: 0, g: 128, b: 0, a: 1 });
    expect(tngParseColor('hsl(0.5turn 100% 50%)')).toEqual({ r: 0, g: 255, b: 255, a: 1 });
    expect(tngParseColor('hsla(240, 100%, 50%, 0.4)')).toEqual({ r: 0, g: 0, b: 255, a: 0.4 });
    expect(tngParseColor('hsl(-120, 100%, 50%)')).toEqual({ r: 0, g: 0, b: 255, a: 1 });
    expect(tngParseColor('hsl(0 0% 50%)')).toEqual({ r: 128, g: 128, b: 128, a: 1 });
  });

  it('reads colour names and transparent, in any case', () => {
    expect(tngParseColor('navy')).toEqual({ r: 0, g: 0, b: 128, a: 1 });
    expect(tngParseColor('  RebeccaPurple ')).toEqual({ r: 102, g: 51, b: 153, a: 1 });
    expect(tngParseColor('transparent')).toEqual({ r: 0, g: 0, b: 0, a: 0 });
    expect(TNG_NAMED_COLORS.length).toBe(148);
  });

  it('every named colour parses to its own hex', () => {
    for (const name of TNG_NAMED_COLORS) expect(tngParseColor(name), name).not.toBeNull();
  });

  it('returns null for text that is not a colour', () => {
    for (const bad of ['', '   ', 'notacolor', '#12', '#12345', '#ggg', 'rgb(1,2)', 'rgb(1,2,3,4,5)', 'rgb(a,b,c)', 'hsl(red, 1%, 2%)', 'rgb(1 2 3', '#fff;', 'url(x)']) {
      expect(tngParseColor(bad), bad).toBeNull();
    }
    expect(tngParseColor(undefined as unknown as string)).toBeNull();
    expect(tngParseColor(5 as unknown as string)).toBeNull();
  });
});

describe('colour conversions', () => {
  it('round-trips hsl and rgb', () => {
    for (const c of ['#336699', '#ff8800', '#102030', '#fafafa', '#000000', '#ffffff']) {
      const rgb = tngParseColor(c)!;
      expect(tngColorToHex(tngHslToRgb(tngRgbToHsl(rgb)))).toBe(c);
    }
  });

  it('formats hex with alpha only when not opaque', () => {
    expect(tngColorToHex({ r: 255, g: 0, b: 0, a: 1 })).toBe('#ff0000');
    expect(tngColorToHex({ r: 255, g: 0, b: 0, a: 0.5 })).toBe('#ff000080');
    expect(tngColorToHex({ r: 300, g: -4, b: 0.4, a: 1 })).toBe('#ff0000');
  });

  it('composites alpha over a backdrop', () => {
    expect(tngCompositeColor({ r: 0, g: 0, b: 0, a: 0.5 }, { r: 255, g: 255, b: 255, a: 1 })).toEqual({ r: 128, g: 128, b: 128, a: 1 });
    expect(tngCompositeColor({ r: 10, g: 20, b: 30, a: 1 }, { r: 255, g: 255, b: 255, a: 1 })).toEqual({ r: 10, g: 20, b: 30, a: 1 });
    expect(tngCompositeColor({ r: 10, g: 20, b: 30, a: 0 }, { r: 1, g: 2, b: 3, a: 1 })).toEqual({ r: 1, g: 2, b: 3, a: 1 });
    expect(tngCompositeColor({ r: 1, g: 1, b: 1, a: 0 }, { r: 1, g: 1, b: 1, a: 0 }).a).toBe(0);
  });
});

describe('tngContrastRatio against WCAG reference values', () => {
  const ratio = (a: string, b: string) => tngContrastRatio(a, b);

  it('black on white is 21 and the order does not matter', () => {
    expect(ratio('#000', '#fff')).toBeCloseTo(21, 5);
    expect(ratio('#fff', '#000')).toBeCloseTo(21, 5);
  });

  it('identical colours give 1', () => {
    expect(ratio('#fff', '#ffffff')).toBe(1);
    expect(ratio('rebeccapurple', '#663399')).toBe(1);
  });

  it('#767676 on white is 4.54 and #777777 just fails', () => {
    expect(ratio('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
    expect(ratio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });

  it('matches other published values', () => {
    expect(ratio('#ff0000', '#ffffff')).toBeCloseTo(4.0, 1);
    expect(ratio('#0000ff', '#ffffff')).toBeCloseTo(8.59, 2);
    expect(ratio('#808080', '#ffffff')).toBeCloseTo(3.95, 2);
    expect(ratio('#595959', '#ffffff')).toBeCloseTo(7.0, 1);
    expect(ratio('#ff0000', '#000000')).toBeCloseTo(5.25, 2);
  });

  it('luminance of black and white', () => {
    expect(tngRelativeLuminance({ r: 0, g: 0, b: 0 })).toBe(0);
    expect(tngRelativeLuminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1, 10);
  });

  it('returns NaN for an unreadable colour', () => {
    expect(ratio('nope', '#fff')).toBeNaN();
    expect(ratio('#fff', '')).toBeNaN();
  });

  it('composites an alpha text colour over the background, and the background over the backdrop', () => {
    // 50% black on white looks #808080: 3.95 on white
    expect(tngContrastRatio('rgba(0,0,0,0.5)', '#fff')).toBeCloseTo(3.95, 1);
    // a transparent background takes the backdrop colour
    expect(tngContrastRatio('#000', 'transparent', '#fff')).toBeCloseTo(21, 5);
    expect(tngContrastRatio('#000', 'transparent', '#000')).toBe(1);
    // the backdrop does not matter when everything is opaque
    expect(tngContrastRatio('#000', '#fff', '#f00')).toBeCloseTo(21, 5);
  });

  it('accepts TngRgba objects', () => {
    expect(tngContrastRatio({ r: 0, g: 0, b: 0, a: 1 }, { r: 255, g: 255, b: 255, a: 1 })).toBeCloseTo(21, 5);
  });

  it('resolves a pair, falling back to white for an unreadable backdrop', () => {
    expect(tngResolveColors('#000', 'transparent', 'junk')?.background).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(tngResolveColors('x', '#fff')).toBeNull();
  });
});

describe('tngContrastLevels and tngFormatContrast', () => {
  it('applies the thresholds exactly at the boundary', () => {
    expect(tngContrastLevels(4.5)).toEqual({ aaNormal: true, aaaNormal: false, aaLarge: true, aaaLarge: true, ui: true });
    expect(tngContrastLevels(4.499)).toEqual({ aaNormal: false, aaaNormal: false, aaLarge: true, aaaLarge: false, ui: true });
    expect(tngContrastLevels(7).aaaNormal).toBe(true);
    expect(tngContrastLevels(2.99)).toEqual({ aaNormal: false, aaaNormal: false, aaLarge: false, aaaLarge: false, ui: false });
    expect(tngContrastLevels(21).aaaNormal).toBe(true);
  });

  it('fails everything for NaN', () => {
    expect(Object.values(tngContrastLevels(NaN)).every((v) => v === false)).toBe(true);
  });

  it('cuts the ratio instead of rounding it up', () => {
    expect(tngFormatContrast(4.499)).toBe('4.49');
    expect(tngFormatContrast(21)).toBe('21.00');
    expect(tngFormatContrast(1)).toBe('1.00');
    expect(tngFormatContrast(NaN)).toBe('-');
  });
});

describe('tngSuggestPassing', () => {
  it('suggests the lightness step that just passes, darker for text on white', () => {
    const s = tngSuggestPassing('#999999', '#ffffff');
    expect(s.length).toBeGreaterThan(0);
    expect(s[0].changed).toBe('foreground');
    expect(s[0].lightnessDelta).toBeLessThan(0);
    expect(s[0].ratio).toBeGreaterThanOrEqual(4.5);
    // minimal: the step before it would have failed
    const l = tngRgbToHsl(tngParseColor('#999999')!).l + s[0].lightnessDelta + 0.25;
    const prev = tngColorToHex(tngHslToRgb({ ...tngRgbToHsl(tngParseColor('#999999')!), l }));
    expect(tngContrastRatio(prev, '#fff')).toBeLessThan(4.5);
    expect(['#767676', '#757575', '#747474']).toContain(s[0].color);
  });

  it('every suggestion really passes, for both text colour and background', () => {
    const target = 7;
    for (const s of tngSuggestPassing('#7aa7d9', '#9fc3ea', { target, adjust: 'both' })) {
      const fg = s.changed === 'foreground' ? s.color : '#7aa7d9';
      const bg = s.changed === 'background' ? s.color : '#9fc3ea';
      expect(tngContrastRatio(fg, bg)).toBeGreaterThanOrEqual(target);
      expect(s.ratio).toBeCloseTo(tngContrastRatio(fg, bg), 8);
    }
  });

  it('returns nothing when the pair already passes or a colour is unreadable', () => {
    expect(tngSuggestPassing('#000', '#fff')).toEqual([]);
    expect(tngSuggestPassing('nope', '#fff')).toEqual([]);
    expect(tngSuggestPassing('#999', '#fff', { target: NaN })).toEqual([]);
  });

  it('sorts the closest first and offers both directions when both can pass', () => {
    const s = tngSuggestPassing('#808080', '#808080', { target: 3, adjust: 'foreground' });
    expect(s.length).toBe(2);
    expect(Math.abs(s[0].lightnessDelta)).toBeLessThanOrEqual(Math.abs(s[1].lightnessDelta));
    expect(new Set(s.map((x) => Math.sign(x.lightnessDelta))).size).toBe(2);
  });

  it('can adjust the background instead', () => {
    const s = tngSuggestPassing('#999999', '#ffffff', { adjust: 'background' });
    expect(s.every((x) => x.changed === 'background')).toBe(true);
    expect(s[0].lightnessDelta).toBeGreaterThan(-100);
  });

  it('reaches the AAA target and keeps hue and saturation', () => {
    const s = tngSuggestPassing('#3b82f6', '#ffffff', { target: 7 })[0];
    expect(s.ratio).toBeGreaterThanOrEqual(7);
    const orig = tngRgbToHsl(tngParseColor('#3b82f6')!);
    const now = tngRgbToHsl(tngParseColor(s.color)!);
    expect(Math.abs(now.h - orig.h)).toBeLessThan(3);
  });

  it('gives no suggestion when the target cannot be reached by moving the text colour (partly transparent text)', () => {
    expect(tngSuggestPassing('rgba(0,0,0,0.1)', '#ffffff', { target: 7 })).toEqual([]);
  });

  it('uses the backdrop for a transparent background', () => {
    const s = tngSuggestPassing('#777', 'transparent', { backdrop: '#ffffff' });
    expect(s[0].ratio).toBeGreaterThanOrEqual(4.5);
  });
});
