import { tngCheckPasswordRules, tngIsValidAuthEmail, tngMaskIp, tngMaskSecret, tngPasswordRules, tngAuthRelativeTime } from './auth-utils';

describe('password rules', () => {
  it('builds the default set: 8 characters, lower, upper, digit', () => {
    const rules = tngPasswordRules();
    expect(rules.map((r) => r.id)).toEqual(['minLength', 'lower', 'upper', 'digit']);
    expect(rules[0].label).toBe('At least 8 characters');
  });

  it('reports which rules a password meets', () => {
    const res = tngCheckPasswordRules('abcdefgh', tngPasswordRules());
    expect(res.map((r) => r.met)).toEqual([true, true, false, false]);
    expect(tngCheckPasswordRules('Abcdefg1', tngPasswordRules()).every((r) => r.met)).toBe(true);
  });

  it('honours options, labels and the symbol rule', () => {
    const rules = tngPasswordRules({ minLength: 12, upper: false, digit: false, symbol: true, labels: { minLength: 'Mínimo {n}' } });
    expect(rules.map((r) => r.id)).toEqual(['minLength', 'lower', 'symbol']);
    expect(rules[0].label).toBe('Mínimo 12');
    expect(tngCheckPasswordRules('abcdefghijk!', rules).every((r) => r.met)).toBe(true);
    expect(tngCheckPasswordRules('abcdefghijkl', rules)[2].met).toBe(false);
  });

  it('counts a rule that throws as not met', () => {
    const res = tngCheckPasswordRules('x', [{ id: 'bad', label: 'bad', test: () => { throw new Error('x'); } }]);
    expect(res[0].met).toBe(false);
  });
});

describe('helpers', () => {
  it('checks the shape of an e-mail address', () => {
    expect(tngIsValidAuthEmail('ana@example.com')).toBe(true);
    expect(tngIsValidAuthEmail(' ana@mail.example.co.uk ')).toBe(true);
    for (const bad of ['', 'ana', 'ana@', '@example.com', 'ana@example', 'a na@example.com', 'a@@b.com', 'ana@example..com']) {
      expect(tngIsValidAuthEmail(bad)).toBe(false);
    }
  });

  it('masks IP addresses', () => {
    expect(tngMaskIp('203.0.113.42')).toBe('203.0.•.•');
    expect(tngMaskIp('2001:db8:85a3::1')).toBe('2001:db8:•');
    expect(tngMaskIp('')).toBe('');
  });

  it('masks a secret with a bounded number of dots', () => {
    expect(tngMaskSecret('abc')).toBe('••••••••');
    expect(tngMaskSecret('x'.repeat(100))).toBe('•'.repeat(32));
    expect(tngMaskSecret('tng_live_abcdefghij')).not.toContain('a');
  });

  it('writes relative times', () => {
    const now = Date.parse('2026-06-15T12:00:00Z');
    expect(tngAuthRelativeTime(now - 20_000, now)).toBe('just now');
    expect(tngAuthRelativeTime(now - 3 * 86400_000, now)).toBe('3 days ago');
    expect(tngAuthRelativeTime(now + 2 * 3600_000, now)).toBe('in 2 hours');
    expect(tngAuthRelativeTime('not a date', now)).toBe('');
  });
});
