import {
  TNG_IBAN_LENGTHS,
  TNG_VAT_COUNTRIES,
  tngCardBrand,
  tngCardCvcLength,
  tngCardFormat,
  tngCardNumberCheck,
  tngCvcValid,
  tngExpiryCheck,
  tngExpiryFormat,
  tngIbanCheck,
  tngIbanClean,
  tngIbanFormat,
  tngIbanValid,
  tngLuhn,
  tngVatCheck,
  tngVatFormat,
  tngVatValid,
} from './payment-logic';

// Published test numbers of the card networks and payment providers (none of them is a real account).
const TEST_CARDS: Record<string, string> = {
  visa: '4111111111111111',
  maestro: '6759649826438453',
  mastercard: '5555555555554444',
  amex: '378282246310005',
  discover: '6011111111111117',
  jcb: '3530111333300000',
  diners: '30569309025904',
  unionpay: '6200000000000005',
};

describe('Luhn', () => {
  it('accepts the published test numbers', () => {
    for (const n of Object.values(TEST_CARDS)) expect(tngLuhn(n)).toBe(true);
  });
  it('rejects a changed digit, empty text and non digits', () => {
    expect(tngLuhn('4111111111111112')).toBe(false);
    expect(tngLuhn('')).toBe(false);
    expect(tngLuhn('4111 1111')).toBe(false);
    expect(tngLuhn('abcd')).toBe(false);
  });
  it('accepts the single digit 0', () => {
    expect(tngLuhn('0')).toBe(true);
  });
});

describe('card brand', () => {
  it('detects every brand from its test number', () => {
    for (const [brand, n] of Object.entries(TEST_CARDS)) expect(tngCardBrand(n)).toBe(brand);
  });
  it('detects RuPay and other ranges from the prefix', () => {
    expect(tngCardBrand('6521')).toBe('rupay');
    expect(tngCardBrand('6070')).toBe('rupay');
    expect(tngCardBrand('2221')).toBe('mastercard');
    expect(tngCardBrand('2720')).toBe('mastercard');
    expect(tngCardBrand('2721')).toBe('unknown');
    expect(tngCardBrand('622130')).toBe('discover');
    expect(tngCardBrand('6212')).toBe('unionpay');
    expect(tngCardBrand('3600')).toBe('diners');
  });
  it('is unknown for empty and for too few digits', () => {
    expect(tngCardBrand('')).toBe('unknown');
    expect(tngCardBrand('5')).toBe('unknown');
    expect(tngCardBrand('9999')).toBe('unknown');
  });
  it('ignores separators', () => {
    expect(tngCardBrand('4111-1111')).toBe('visa');
  });
  it('gives the CVC length by brand', () => {
    expect(tngCardCvcLength(TEST_CARDS['amex'])).toBe(4);
    expect(tngCardCvcLength(TEST_CARDS['visa'])).toBe(3);
    expect(tngCardCvcLength('')).toBe(3);
    expect(tngCvcValid('1234', TEST_CARDS['amex'])).toBe(true);
    expect(tngCvcValid('123', TEST_CARDS['amex'])).toBe(false);
    expect(tngCvcValid('12a', '')).toBe(false);
  });
});

describe('card format and check', () => {
  it('groups 4 4 4 4 and 4 6 5 for American Express', () => {
    expect(tngCardFormat('4111111111111111')).toBe('4111 1111 1111 1111');
    expect(tngCardFormat('378282246310005')).toBe('3782 822463 10005');
    expect(tngCardFormat('30569309025904')).toBe('3056 930902 5904');
    expect(tngCardFormat('41111')).toBe('4111 1');
  });
  it('drops letters and cuts digits beyond the longest length', () => {
    expect(tngCardFormat('4111 abcd 1111')).toBe('4111 1111');
    expect(tngCardFormat('4'.repeat(30)).replace(/ /g, '').length).toBe(19);
    expect(tngCardFormat('37828224631000599').replace(/ /g, '').length).toBe(15);
  });
  it('validates the test numbers', () => {
    for (const [brand, n] of Object.entries(TEST_CARDS)) {
      const r = tngCardNumberCheck(n);
      expect(r.valid).toBe(true);
      expect(r.brand).toBe(brand);
    }
  });
  it('reports empty, incomplete, wrong length and bad check digit', () => {
    expect(tngCardNumberCheck('').problem).toBe('empty');
    expect(tngCardNumberCheck('4111').problem).toBe('incomplete');
    expect(tngCardNumberCheck('41111111111111111').problem).toBe('length'); // 17 digits Visa
    expect(tngCardNumberCheck('4111111111111112').problem).toBe('luhn');
    expect(tngCardNumberCheck('3782822463100').problem).toBe('incomplete');
    expect(tngCardNumberCheck('3782822463100051').problem).toBe('length'); // 16 digits Amex
  });
});

describe('expiry', () => {
  const now = new Date(2026, 5, 15); // June 2026
  it('accepts this month and later', () => {
    expect(tngExpiryCheck('06/26', now).valid).toBe(true);
    expect(tngExpiryCheck('12/30', now).valid).toBe(true);
    expect(tngExpiryCheck('12/2030', now).valid).toBe(true);
    expect(tngExpiryCheck('06/46', now).valid).toBe(true);
  });
  it('rejects past dates', () => {
    expect(tngExpiryCheck('05/26', now).problem).toBe('expired');
    expect(tngExpiryCheck('12/25', now).problem).toBe('expired');
    expect(tngExpiryCheck('01/20', now).problem).toBe('expired');
  });
  it('rejects bad months, incomplete and far away dates', () => {
    expect(tngExpiryCheck('13/30', now).problem).toBe('month');
    expect(tngExpiryCheck('00/30', now).problem).toBe('month');
    expect(tngExpiryCheck('1', now).problem).toBe('incomplete');
    expect(tngExpiryCheck('12/3', now).problem).toBe('incomplete');
    expect(tngExpiryCheck('', now).problem).toBe('empty');
    expect(tngExpiryCheck('12/99', now).problem).toBe('far');
  });
  it('formats MM/YY while typing', () => {
    expect(tngExpiryFormat('1')).toBe('1');
    expect(tngExpiryFormat('4')).toBe('04');
    expect(tngExpiryFormat('12')).toBe('12');
    expect(tngExpiryFormat('123')).toBe('12/3');
    expect(tngExpiryFormat('1230')).toBe('12/30');
    expect(tngExpiryFormat('12/2030')).toBe('12/30');
    expect(tngExpiryFormat('12345678')).toBe('12/34');
    expect(tngExpiryFormat('')).toBe('');
  });
});

describe('IBAN', () => {
  const GOOD = [
    'GB82 WEST 1234 5698 7654 32',
    'DE89 3704 0044 0532 0130 00',
    'FR14 2004 1010 0505 0001 3M02 606',
    'NL91 ABNA 0417 1643 00',
    'ES91 2100 0418 4502 0005 1332',
    'IT60 X054 2811 1010 0000 0123 456',
    'CH93 0076 2011 6238 5295 7',
    'BE68 5390 0754 7034',
    'NO93 8601 1117 947',
    'PL61 1090 1014 0000 0712 1981 2874',
    'SE45 5000 0000 0583 9825 7466',
    'AT61 1904 3002 3457 3201',
    'IE29 AIBK 9311 5212 3456 78',
  ];
  it('accepts registry examples, with spaces, without and in lower case', () => {
    for (const i of GOOD) {
      expect(tngIbanValid(i)).toBe(true);
      expect(tngIbanValid(i.replace(/ /g, ''))).toBe(true);
      expect(tngIbanValid(i.toLowerCase())).toBe(true);
    }
  });
  it('accepts a paste with odd separators and surrounding space', () => {
    expect(tngIbanValid('  DE89-3704-0044-0532-0130-00 \n')).toBe(true);
  });
  it('rejects a changed digit (checksum)', () => {
    expect(tngIbanCheck('DE89 3704 0044 0532 0130 01').problem).toBe('checksum');
    expect(tngIbanCheck('GB82 WEST 1234 5698 7654 33').problem).toBe('checksum');
  });
  it('rejects wrong length and unknown country', () => {
    expect(tngIbanCheck('DE89 3704 0044 0532 0130').problem).toBe('length');
    expect(tngIbanCheck('DE89 3704 0044 0532 0130 000').expectedLength).toBe(22);
    expect(tngIbanCheck('ZZ89 3704 0044 0532 0130 00').problem).toBe('country');
    expect(tngIbanCheck('1234').problem).toBe('country');
    expect(tngIbanCheck('').problem).toBe('empty');
    expect(tngIbanCheck(null).problem).toBe('empty');
  });
  it('rejects letters in the check digits', () => {
    expect(tngIbanCheck('DEAB 3704 0044 0532 0130 00').problem).toBe('chars');
  });
  it('formats in groups of four', () => {
    expect(tngIbanFormat('gb82west12345698765432')).toBe('GB82 WEST 1234 5698 7654 32');
    expect(tngIbanFormat('')).toBe('');
    expect(tngIbanClean(' de89 3704-0044 ')).toBe('DE8937040044');
  });
  it('has a plausible length table', () => {
    expect(Object.keys(TNG_IBAN_LENGTHS).length).toBeGreaterThan(95);
    expect(TNG_IBAN_LENGTHS['NO']).toBe(15);
    expect(TNG_IBAN_LENGTHS['MT']).toBe(31);
    expect(TNG_IBAN_LENGTHS['RU']).toBe(33);
    for (const l of Object.values(TNG_IBAN_LENGTHS)) {
      expect(l).toBeGreaterThanOrEqual(15);
      expect(l).toBeLessThanOrEqual(34);
    }
  });
});

describe('VAT ids', () => {
  it('accepts every example of the table', () => {
    for (const c of TNG_VAT_COUNTRIES) {
      const r = tngVatCheck(c.example, c.noPrefix ? c.code : undefined);
      expect(r.problem === undefined ? c.code : `${c.code}:${r.problem}`).toBe(c.code);
    }
  });
  it('reads the prefix, spaces and dots', () => {
    const r = tngVatCheck('de 136.695.976');
    expect(r.valid).toBe(true);
    expect(r.country).toBe('DE');
    expect(r.number).toBe('136695976');
    expect(r.checksumVerified).toBe(true);
  });
  it('rejects a wrong check digit where one is known', () => {
    expect(tngVatCheck('DE136695977').problem).toBe('checksum');
    expect(tngVatCheck('BE0417497107').problem).toBe('checksum');
    expect(tngVatCheck('IT00743110158').problem).toBe('checksum');
    expect(tngVatCheck('PL5260001247').problem).toBe('checksum');
    expect(tngVatCheck('27AAPFU0939F1ZX').problem).toBe('checksum');
  });
  it('rejects wrong formats and unknown countries', () => {
    expect(tngVatCheck('DE12345').problem).toBe('format');
    expect(tngVatCheck('NL004495445B1').problem).toBe('format');
    expect(tngVatCheck('XX123456789').problem).toBe('country');
    expect(tngVatCheck('123456789').problem).toBe('country');
    expect(tngVatCheck('').problem).toBe('empty');
    expect(tngVatCheck('   ').problem).toBe('empty');
  });
  it('checks only the format where the checksum is not simple', () => {
    const r = tngVatCheck('ESA12345674');
    expect(r.valid).toBe(true);
    expect(r.checksumVerified).toBe(false);
  });
  it('takes the country from the input when the id has no prefix', () => {
    expect(tngVatValid('136695976', 'DE')).toBe(true);
    expect(tngVatValid('DE136695976', 'DE')).toBe(true);
    expect(tngVatValid('136695976', 'FR')).toBe(false);
    expect(tngVatValid('51 824 753 556', 'AU')).toBe(true);
    expect(tngVatValid('51 824 753 557', 'AU')).toBe(false);
    expect(tngVatValid('094259216', 'GR')).toBe(true);
  });
  it('formats', () => {
    expect(tngVatFormat('de136695976')).toBe('DE 136695976');
    expect(tngVatFormat('51824753556', 'AU')).toBe('51 824 753 556');
    expect(tngVatFormat('27aapfu0939f1zv')).toBe('27AAPFU0939F1ZV');
    expect(tngVatFormat('de')).toBe('DE');
    expect(tngVatFormat('')).toBe('');
    expect(tngVatFormat('zz 12-3')).toBe('ZZ123');
  });
});
