/** One country in the phone picker. */
export interface TngCountry {
  /** English name. */
  name: string;
  /** ISO 3166-1 alpha-2 code, upper case. */
  iso2: string;
  /** Calling code without the plus sign (NANP territories with their own area code include it, for example `1242`). */
  dial: string;
  /** National format: `#` stands for a digit, anything else is copied (for example `(###) ###-####`). Empty for generic grouping. */
  pattern: string;
  /** Fewest digits a national number has, without the trunk prefix. */
  min: number;
  /** Most digits a national number has, without the trunk prefix. */
  max: number;
  /** Trunk prefix people dial before a national number at home (for example `0`); removed from the stored number. */
  trunk?: string;
  /** Optional example in national format, used as the default placeholder. */
  example?: string;
}

/*
 * Compact table: ISO2 | name | calling code | national pattern | min | max | trunk prefix.
 * The lengths and groupings are a plausibility aid, not a numbering plan database: they are rounded to the ranges
 * most operators use and do not know which number blocks are really assigned.
 */
const TABLE = `
AC|Ascension Island|247|#####|4|5
AD|Andorra|376|### ###|6|9
AE|United Arab Emirates|971|## ### ####|8|9|0
AF|Afghanistan|93|## ### ####|9|9|0
AG|Antigua and Barbuda|1268|### ####|7|7
AI|Anguilla|1264|### ####|7|7
AL|Albania|355|## ### ####|8|9|0
AM|Armenia|374|## ######|8|8|0
AO|Angola|244|### ### ###|9|9
AR|Argentina|54|## #### ####|10|11|0
AS|American Samoa|1684|### ####|7|7
AT|Austria|43|### ######|4|13|0
AU|Australia|61|### ### ###|9|9|0
AW|Aruba|297|### ####|7|7
AZ|Azerbaijan|994|## ### ## ##|9|9|0
BA|Bosnia and Herzegovina|387|## ### ###|8|8|0
BB|Barbados|1246|### ####|7|7
BD|Bangladesh|880|#### ######|8|10|0
BE|Belgium|32|### ## ## ##|8|9|0
BF|Burkina Faso|226|## ## ## ##|8|8
BG|Bulgaria|359|### ### ###|8|9|0
BH|Bahrain|973|#### ####|8|8
BI|Burundi|257|## ## ## ##|8|8
BJ|Benin|229|## ## ## ##|8|10
BL|Saint Barthélemy|590|### ## ## ##|9|9|0
BM|Bermuda|1441|### ####|7|7
BN|Brunei|673|### ####|7|7
BO|Bolivia|591|### #####|8|8
BQ|Caribbean Netherlands|599|### ####|7|7
BR|Brazil|55|## ##### ####|10|11|0
BS|Bahamas|1242|### ####|7|7
BT|Bhutan|975|## ## ## ##|8|8
BW|Botswana|267|## ### ###|7|8
BY|Belarus|375|## ### ## ##|9|9|8
BZ|Belize|501|### ####|7|7
CA|Canada|1|(###) ###-####|10|10
CC|Cocos (Keeling) Islands|61|### ### ###|9|9|0
CD|DR Congo|243|### ### ###|9|9|0
CF|Central African Republic|236|## ## ## ##|8|8
CG|Republic of the Congo|242|## ### ####|9|9
CH|Switzerland|41|## ### ## ##|9|9|0
CI|Côte d'Ivoire|225|## ## ## ## ##|8|10
CK|Cook Islands|682|## ###|5|5
CL|Chile|56|# #### ####|9|9
CM|Cameroon|237|# ## ## ## ##|9|9
CN|China|86|### #### ####|8|12|0
CO|Colombia|57|### ### ####|10|10
CR|Costa Rica|506|#### ####|8|8
CU|Cuba|53|# ### ####|8|8|0
CV|Cape Verde|238|### ## ##|7|7
CW|Curaçao|599|# ### ####|7|8
CX|Christmas Island|61|### ### ###|9|9|0
CY|Cyprus|357|## ### ###|8|8
CZ|Czechia|420|### ### ###|9|9
DE|Germany|49|#### #######|6|13|0
DJ|Djibouti|253|## ## ## ##|8|8
DK|Denmark|45|## ## ## ##|8|8
DM|Dominica|1767|### ####|7|7
DO|Dominican Republic|1|(###) ###-####|10|10
DZ|Algeria|213|### ## ## ##|8|9|0
EC|Ecuador|593|## ### ####|8|9|0
EE|Estonia|372|#### ####|7|8
EG|Egypt|20|### ### ####|9|10|0
EH|Western Sahara|212|### ######|9|9|0
ER|Eritrea|291|# ### ###|7|7|0
ES|Spain|34|### ## ## ##|9|9
ET|Ethiopia|251|## ### ####|9|9|0
FI|Finland|358|## ### ####|5|12|0
FJ|Fiji|679|### ####|7|7
FK|Falkland Islands|500||5|5
FM|Micronesia|691|### ####|7|7
FO|Faroe Islands|298|######|6|6
FR|France|33|# ## ## ## ##|9|9|0
GA|Gabon|241|## ## ## ##|7|8
GB|United Kingdom|44|#### ######|9|10|0
GD|Grenada|1473|### ####|7|7
GE|Georgia|995|### ## ## ##|9|9|0
GF|French Guiana|594|### ## ## ##|9|9|0
GG|Guernsey|44|#### ######|10|10|0
GH|Ghana|233|## ### ####|9|9|0
GI|Gibraltar|350|### #####|8|8
GL|Greenland|299|## ## ##|6|6
GM|Gambia|220|### ####|7|7
GN|Guinea|224|### ## ## ##|8|9
GP|Guadeloupe|590|### ## ## ##|9|9|0
GQ|Equatorial Guinea|240|### ### ###|9|9
GR|Greece|30|### ### ####|10|10
GT|Guatemala|502|#### ####|8|8
GU|Guam|1671|### ####|7|7
GW|Guinea-Bissau|245|### ####|7|9
GY|Guyana|592|### ####|7|7
HK|Hong Kong|852|#### ####|8|8
HN|Honduras|504|#### ####|8|8
HR|Croatia|385|## ### ####|8|9|0
HT|Haiti|509|## ## ####|8|8
HU|Hungary|36|## ### ####|8|9|06
ID|Indonesia|62|### #### ####|7|12|0
IE|Ireland|353|## ### ####|7|11|0
IL|Israel|972|## ### ####|8|9|0
IM|Isle of Man|44|#### ######|10|10|0
IN|India|91|##### #####|10|10|0
IO|British Indian Ocean Territory|246|### ####|7|7
IQ|Iraq|964|### ### ####|10|10|0
IR|Iran|98|### ### ####|10|10|0
IS|Iceland|354|### ####|7|7
IT|Italy|39|### ### ####|6|11
JE|Jersey|44|#### ######|10|10|0
JM|Jamaica|1|(###) ###-####|10|10
JO|Jordan|962|# #### ####|8|9|0
JP|Japan|81|## #### ####|9|10|0
KE|Kenya|254|### ######|9|9|0
KG|Kyrgyzstan|996|### ### ###|9|9|0
KH|Cambodia|855|## ### ###|8|9|0
KI|Kiribati|686|#####|5|8
KM|Comoros|269|### ## ##|7|7
KN|Saint Kitts and Nevis|1869|### ####|7|7
KP|North Korea|850|### ### ####|8|10|0
KR|South Korea|82|## #### ####|8|10|0
KW|Kuwait|965|#### ####|8|8
KY|Cayman Islands|1345|### ####|7|7
KZ|Kazakhstan|7|### ### ## ##|10|10|8
LA|Laos|856|## ## ### ###|8|10|0
LB|Lebanon|961|## ### ###|7|8|0
LC|Saint Lucia|1758|### ####|7|7
LI|Liechtenstein|423|### ## ##|7|9
LK|Sri Lanka|94|## ### ####|9|9|0
LR|Liberia|231|## ### ####|7|9|0
LS|Lesotho|266|#### ####|8|8
LT|Lithuania|370|### #####|8|8|8
LU|Luxembourg|352|### ### ###|4|11
LV|Latvia|371|## ### ###|8|8
LY|Libya|218|## #######|9|10|0
MA|Morocco|212|### ######|9|9|0
MC|Monaco|377|## ## ## ##|8|9|0
MD|Moldova|373|### ## ###|8|8|0
ME|Montenegro|382|## ### ###|8|8|0
MF|Saint Martin|590|### ## ## ##|9|9|0
MG|Madagascar|261|## ## ### ##|9|9|0
MH|Marshall Islands|692|### ####|7|7
MK|North Macedonia|389|## ### ###|8|8|0
ML|Mali|223|## ## ## ##|8|8
MM|Myanmar|95|## ### ####|7|10|0
MN|Mongolia|976|#### ####|8|8
MO|Macau|853|#### ####|8|8
MP|Northern Mariana Islands|1670|### ####|7|7
MQ|Martinique|596|### ## ## ##|9|9|0
MR|Mauritania|222|## ## ## ##|8|8
MS|Montserrat|1664|### ####|7|7
MT|Malta|356|#### ####|8|8
MU|Mauritius|230|#### ####|7|8
MV|Maldives|960|### ####|7|7
MW|Malawi|265|## ### ####|7|9|0
MX|Mexico|52|## #### ####|10|10
MY|Malaysia|60|## ### ####|7|10|0
MZ|Mozambique|258|## ### ####|8|9
NA|Namibia|264|## ### ####|7|10|0
NC|New Caledonia|687|## ## ##|6|6
NE|Niger|227|## ## ## ##|8|8
NF|Norfolk Island|672|# #####|6|6
NG|Nigeria|234|### ### ####|7|10|0
NI|Nicaragua|505|#### ####|8|8
NL|Netherlands|31|# ########|9|9|0
NO|Norway|47|### ## ###|8|8
NP|Nepal|977|### #######|8|10|0
NR|Nauru|674|### ####|7|7
NU|Niue|683|####|4|4
NZ|New Zealand|64|## ### ####|8|10|0
OM|Oman|968|#### ####|8|8
PA|Panama|507|#### ####|7|8
PE|Peru|51|### ### ###|8|9|0
PF|French Polynesia|689|## ## ## ##|8|8
PG|Papua New Guinea|675|### #####|7|8
PH|Philippines|63|### ### ####|8|10|0
PK|Pakistan|92|### #######|9|10|0
PL|Poland|48|### ### ###|9|9
PM|Saint Pierre and Miquelon|508|## ## ##|6|6|0
PR|Puerto Rico|1|(###) ###-####|10|10
PS|Palestine|970|### ### ###|8|9|0
PT|Portugal|351|### ### ###|9|9
PW|Palau|680|### ####|7|7
PY|Paraguay|595|### ######|9|9|0
QA|Qatar|974|#### ####|8|8
RE|Réunion|262|### ## ## ##|9|9|0
RO|Romania|40|### ### ###|9|9|0
RS|Serbia|381|## ### ####|8|9|0
RU|Russia|7|### ### ## ##|10|10|8
RW|Rwanda|250|### ### ###|9|9|0
SA|Saudi Arabia|966|## ### ####|8|9|0
SB|Solomon Islands|677|#####|5|7
SC|Seychelles|248|# ### ###|7|7
SD|Sudan|249|## ### ####|9|9|0
SE|Sweden|46|## ### ## ##|7|13|0
SG|Singapore|65|#### ####|8|8
SH|Saint Helena|290|#####|4|5
SI|Slovenia|386|## ### ###|8|8|0
SJ|Svalbard and Jan Mayen|47|### ## ###|8|8
SK|Slovakia|421|### ### ###|9|9|0
SL|Sierra Leone|232|## ######|8|8|0
SM|San Marino|378|#### ######|6|10
SN|Senegal|221|## ### ## ##|9|9
SO|Somalia|252|## ### ###|7|9
SR|Suriname|597|### ####|6|7
SS|South Sudan|211|## ### ####|9|9|0
ST|São Tomé and Príncipe|239|### ####|7|7
SV|El Salvador|503|#### ####|8|8
SX|Sint Maarten|1721|### ####|7|7
SY|Syria|963|### ### ###|8|9|0
SZ|Eswatini|268|#### ####|8|8
TC|Turks and Caicos Islands|1649|### ####|7|7
TD|Chad|235|## ## ## ##|8|8
TG|Togo|228|## ## ## ##|8|8
TH|Thailand|66|## ### ####|8|9|0
TJ|Tajikistan|992|## ### ####|9|9
TK|Tokelau|690|####|4|5
TL|Timor-Leste|670|#### ####|7|8
TM|Turkmenistan|993|## ######|8|8|8
TN|Tunisia|216|## ### ###|8|8
TO|Tonga|676|### ####|5|7
TR|Türkiye|90|### ### ## ##|10|10|0
TT|Trinidad and Tobago|1868|### ####|7|7
TV|Tuvalu|688|#####|5|7
TW|Taiwan|886|### ### ###|8|9|0
TZ|Tanzania|255|### ### ###|9|9|0
UA|Ukraine|380|## ### ####|9|9|0
UG|Uganda|256|### ######|9|9|0
US|United States|1|(###) ###-####|10|10
UY|Uruguay|598|## ### ###|8|8|0
UZ|Uzbekistan|998|## ### ## ##|9|9
VA|Vatican City|39|## #### ####|6|11
VC|Saint Vincent and the Grenadines|1784|### ####|7|7
VE|Venezuela|58|### #######|10|10|0
VG|British Virgin Islands|1284|### ####|7|7
VI|U.S. Virgin Islands|1340|### ####|7|7
VN|Vietnam|84|## #### ####|9|10|0
VU|Vanuatu|678|## #####|5|7
WF|Wallis and Futuna|681|## ## ##|6|6
WS|Samoa|685|## #####|5|7
XK|Kosovo|383|## ### ###|8|9|0
YE|Yemen|967|### ### ###|7|9|0
YT|Mayotte|262|### ## ## ##|9|9|0
ZA|South Africa|27|## ### ####|9|9|0
ZM|Zambia|260|## ### ####|9|9|0
ZW|Zimbabwe|263|## ### ####|7|10|0
`;

/** Built-in country list (about 240 entries), alphabetical by ISO code. Pass your own list to `countries` to replace it. */
export const TNG_COUNTRIES: readonly TngCountry[] = TABLE.trim()
  .split('\n')
  .map((line) => {
    const [iso2, name, dial, pattern, min, max, trunk] = line.split('|');
    return { iso2, name, dial, pattern, min: +min, max: +max, ...(trunk ? { trunk } : {}) } as TngCountry;
  });

/** Which country wins when several share a calling code and the number carries no other hint. */
const MAIN: Record<string, string> = { '1': 'US', '7': 'RU', '39': 'IT', '44': 'GB', '47': 'NO', '61': 'AU', '212': 'MA', '262': 'RE', '358': 'FI', '590': 'GP', '599': 'CW' };

/** The flag emoji of an ISO2 code (two regional indicator symbols). Some systems draw the two letters instead. */
export function tngFlagEmoji(iso2: string): string {
  const s = iso2.toUpperCase();
  if (!/^[A-Z]{2}$/.test(s)) return '';
  return String.fromCodePoint(0x1f1e6 + s.charCodeAt(0) - 65, 0x1f1e6 + s.charCodeAt(1) - 65);
}

/** Formats national digits with a pattern (`#` is a digit). Separators appear only once a digit follows them; extra digits are appended after a space. */
export function tngFormatNational(digits: string, pattern: string): string {
  const d = digits.replace(/\D/g, '');
  if (!d) return '';
  const pat = pattern || '### ### ### ###';
  let out = '';
  let di = 0;
  let pendingLit = '';
  for (const ch of pat) {
    if (di >= d.length) break;
    if (ch === '#') {
      out += pendingLit + d[di++];
      pendingLit = '';
    } else pendingLit += ch;
  }
  if (di < d.length) out += (out ? ' ' : '') + d.slice(di);
  return out;
}

/** How many digits of a formatted string sit before the given caret position. */
export function tngDigitsBefore(text: string, caret: number): number {
  return text.slice(0, caret).replace(/\D/g, '').length;
}

/** The caret position in `text` after `n` digits. */
export function tngCaretAfterDigits(text: string, n: number): number {
  if (n <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < text.length; i++) {
    if (/\d/.test(text[i]) && ++seen === n) return i + 1;
  }
  return text.length;
}

/** Result of `tngParsePhone`. */
export interface TngParsedPhone {
  /** ISO2 of the matched country, or null when none could be decided. */
  country: string | null;
  /** Calling code without `+`, or null. */
  callingCode: string | null;
  /** National significant digits (trunk prefix removed). */
  nationalNumber: string;
  /** The number in E.164 form (`+14155552671`), or null when there are no digits or no country. */
  e164: string | null;
  /** The national number in the country's grouping. */
  formatted: string;
  /** True when the length is plausible for the country. This is not carrier verification. */
  valid: boolean;
  /** Why it is not plausible; null when it is (or when empty). */
  reason: 'empty' | 'noCountry' | 'tooShort' | 'tooLong' | 'invalid' | null;
}

const BY_ISO = new WeakMap<readonly TngCountry[], Map<string, TngCountry>>();
function indexOf(list: readonly TngCountry[]): Map<string, TngCountry> {
  let m = BY_ISO.get(list);
  if (!m) {
    m = new Map(list.map((c) => [c.iso2, c]));
    BY_ISO.set(list, m);
  }
  return m;
}

/** Finds a country by ISO2 code (case-insensitive). */
export function tngFindCountry(iso2: string | null | undefined, list: readonly TngCountry[] = TNG_COUNTRIES): TngCountry | undefined {
  return iso2 ? indexOf(list).get(iso2.toUpperCase()) : undefined;
}

/** Plausibility check of national digits for a country: only the length range, never whether the number is assigned. */
export function tngPlausible(digits: string, c: TngCountry): 'tooShort' | 'tooLong' | null {
  if (digits.length < c.min) return 'tooShort';
  if (digits.length > c.max) return 'tooLong';
  return null;
}

/**
 * Leading-digit rules per country for the strict check: a regular expression on the national significant digits
 * (trunk prefix removed). Only rules that are certain are listed; a country without an entry is checked by length
 * only. Hand-written from public numbering plans (no third-party metadata).
 */
export const TNG_PHONE_LEADING_RULES: Readonly<Record<string, RegExp>> = {
  GB: /^[1235789]/, // no national numbers start with 4 or 6
  AU: /^[1-578]/,
  IN: /^[1-9]/,
  DE: /^[1-9]/,
  FR: /^[1-9]/,
  MX: /^[1-9]/,
  BR: /^[1-9]/,
};

/**
 * Strict check of national digits for a country, on top of the length range. North American numbers (calling code 1)
 * follow the NANP: the area code and the exchange start with 2-9 and neither is of the form N11 (211 to 911, service
 * codes). Other countries use `TNG_PHONE_LEADING_RULES` when they have an entry. Returns `invalid` or null; call it
 * after `tngPlausible` passed. Never a verification that the number is assigned.
 */
export function tngStrictCheck(digits: string, c: TngCountry): 'invalid' | null {
  if (c.dial === '1') {
    // area code + exchange + line (10 digits)
    return /^[2-9](?!11)\d{2}[2-9](?!11)\d{6}$/.test(digits) ? null : 'invalid';
  }
  if (/^1\d{3}$/.test(c.dial)) {
    // territory with its own area code: exchange + line (7 digits)
    return /^[2-9](?!11)\d{6}$/.test(digits) ? null : 'invalid';
  }
  const rule = TNG_PHONE_LEADING_RULES[c.iso2];
  return rule && !rule.test(digits) ? 'invalid' : null;
}

/**
 * Parses a phone number typed by a person. Text that starts with `+` or `00` is international and decides the
 * country from its calling code (the `defaultCountry` wins when it shares that code, so +1 stays Canada for a
 * Canadian form); anything else is a national number of `defaultCountry`, with its trunk prefix removed.
 * A saved number that carries the calling code but no plus sign (`15551234567` for a US form) is recognised too: when
 * the digits are too long for the country and the part after its calling code has a plausible length, the calling code
 * is removed. With `options.strict` the number must also pass `tngStrictCheck` (reason `invalid`).
 * The result is a plausibility check on digit counts, not a verification that the number exists.
 */
export function tngParsePhone(text: string, defaultCountry?: string | null, countries: readonly TngCountry[] = TNG_COUNTRIES, options?: { strict?: boolean }): TngParsedPhone {
  const raw = (text ?? '').trim();
  const empty: TngParsedPhone = { country: null, callingCode: null, nationalNumber: '', e164: null, formatted: '', valid: false, reason: 'empty' };
  if (!/\d/.test(raw)) return empty;
  const def = tngFindCountry(defaultCountry, countries);
  const intl = raw.startsWith('+') || raw.startsWith('00');
  let digits = raw.replace(/\D/g, '');
  let country: TngCountry | undefined;
  if (intl) {
    if (raw.startsWith('00')) digits = digits.slice(2);
    let match = '';
    for (let len = 4; len >= 1 && !match; len--) {
      const cand = digits.slice(0, len);
      if (cand.length === len && countries.some((c) => c.dial === cand)) match = cand;
    }
    if (!match) return { ...empty, nationalNumber: digits, reason: 'noCountry' };
    const sharing = countries.filter((c) => c.dial === match);
    country = def && def.dial === match ? def : (sharing.find((c) => c.iso2 === MAIN[match]) ?? sharing[0]);
    digits = digits.slice(match.length);
    if (country.trunk && digits.startsWith(country.trunk) && digits.length > country.min) digits = digits.slice(country.trunk.length);
  } else {
    country = def;
    if (!country) return { ...empty, nationalNumber: digits, reason: 'noCountry' };
    if (country.trunk && digits.startsWith(country.trunk) && digits.length > country.trunk.length) digits = digits.slice(country.trunk.length);
    else if (digits.length > country.max && digits.startsWith(country.dial)) {
      // saved with its calling code but without the plus sign
      const rest = digits.slice(country.dial.length);
      if (rest.length >= country.min && rest.length <= country.max) digits = rest;
    }
  }
  let reason: TngParsedPhone['reason'] = tngPlausible(digits, country) ?? (country.dial.length + digits.length > 15 ? 'tooLong' : null);
  if (reason === null && options?.strict) reason = tngStrictCheck(digits, country);
  return {
    country: country.iso2,
    callingCode: country.dial,
    nationalNumber: digits,
    e164: digits ? `+${country.dial}${digits}` : null,
    formatted: tngFormatNational(digits, country.pattern),
    valid: reason === null,
    reason,
  };
}

/** The ISO2 region of a locale tag such as `en-IN`, or null. */
export function tngRegionOfLocale(locale: string | null | undefined): string | null {
  if (!locale) return null;
  try {
    const loc = new Intl.Locale(locale);
    const r = loc.region ?? loc.maximize().region;
    return r && /^[A-Z]{2}$/.test(r) ? r : null;
  } catch {
    return null;
  }
}
