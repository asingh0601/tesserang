/** One key press of a shortcut: a main key and the modifiers that must be held with it. */
export interface TngHotkeyStep {
  /** Normalised main key, lower case: `s`, `enter`, `arrowup`, `?`, `f5`. A space is `' '`. */
  key: string;
  /** Ctrl must be held. */
  ctrl: boolean;
  /** Cmd (Meta) must be held. */
  meta: boolean;
  /** Alt (Option) must be held. */
  alt: boolean;
  /** Shift must be held. */
  shift: boolean;
}

/** Time in ms the next key of a sequence such as `g then h` may take. */
export const TNG_HOTKEY_SEQUENCE_WINDOW = 1000;

const KEY_ALIASES: Record<string, string> = {
  esc: 'escape',
  return: 'enter',
  space: ' ',
  spacebar: ' ',
  plus: '+',
  minus: '-',
  up: 'arrowup',
  down: 'arrowdown',
  left: 'arrowleft',
  right: 'arrowright',
  del: 'delete',
  ins: 'insert',
  pgup: 'pageup',
  pgdn: 'pagedown',
  pagedown: 'pagedown',
  dot: '.',
  comma: ',',
  slash: '/',
};

const MODIFIER_NAMES: Record<string, 'ctrl' | 'meta' | 'alt' | 'shift' | 'mod'> = {
  ctrl: 'ctrl',
  control: 'ctrl',
  cmd: 'meta',
  command: 'meta',
  meta: 'meta',
  win: 'meta',
  super: 'meta',
  alt: 'alt',
  option: 'alt',
  opt: 'alt',
  shift: 'shift',
  mod: 'mod',
};

/** True on Apple platforms (macOS, iOS), where `mod` means Cmd. False on the server. */
export function tngIsApplePlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const p = nav.userAgentData?.platform || navigator.platform || navigator.userAgent || '';
  return /mac|iphone|ipad|ipod/i.test(p);
}

/** Normalises one key name: lower case, aliases such as `esc` and `space` resolved. */
export function tngNormalizeKey(name: string): string {
  if (name === ' ') return ' ';
  const k = name.trim().toLowerCase();
  return KEY_ALIASES[k] ?? k;
}

/**
 * Parses one step such as `mod+shift+k`. `mod` is Cmd on Apple platforms and Ctrl elsewhere.
 * Returns null for an empty or invalid combo (no main key, or more than one).
 */
export function tngParseStep(combo: string, apple = tngIsApplePlatform()): TngHotkeyStep | null {
  const text = combo.trim();
  if (!text) return null;
  // split on '+' but keep a trailing literal plus: "ctrl++" or "ctrl+plus"
  const parts: string[] = [];
  let cur = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '+' && cur !== '') {
      parts.push(cur);
      cur = '';
    } else cur += ch;
  }
  if (cur !== '') parts.push(cur);
  const step: TngHotkeyStep = { key: '', ctrl: false, meta: false, alt: false, shift: false };
  for (const raw of parts) {
    const name = raw.trim().toLowerCase();
    const mod = MODIFIER_NAMES[name];
    if (mod) {
      if (mod === 'mod') step[apple ? 'meta' : 'ctrl'] = true;
      else step[mod] = true;
    } else {
      if (step.key) return null;
      step.key = tngNormalizeKey(raw);
    }
  }
  return step.key ? step : null;
}

/** Parses a combo with optional `then` steps (`g then h`) into its steps; an empty array when invalid. */
export function tngParseHotkey(combo: string, apple = tngIsApplePlatform()): TngHotkeyStep[] {
  const steps: TngHotkeyStep[] = [];
  for (const part of combo.split(/\s+then\s+/i)) {
    const s = tngParseStep(part, apple);
    if (!s) return [];
    steps.push(s);
  }
  return steps;
}

/** A canonical text for a parsed hotkey, used to detect conflicts: `ctrl+shift+p`, `g>h`. */
export function tngHotkeyId(steps: TngHotkeyStep[]): string {
  return steps
    .map((s) => [s.ctrl && 'ctrl', s.meta && 'meta', s.alt && 'alt', s.shift && 'shift', s.key].filter(Boolean).join('+'))
    .join('>');
}

const MODIFIER_KEYS = new Set(['control', 'shift', 'alt', 'meta', 'altgraph', 'os', 'capslock']);

/** True when the event is only a modifier key going down (Shift, Ctrl, Alt, Meta). */
export function tngIsModifierKey(event: Pick<KeyboardEvent, 'key'>): boolean {
  return MODIFIER_KEYS.has(event.key.toLowerCase());
}

/**
 * Whether a keyboard event is the given step. Matches on `event.key` (so it follows the keyboard layout) and falls back to
 * `event.code` for letters and digits when `key` is not a Latin letter or digit (non-Latin layouts, Option on macOS).
 * Shift is ignored for punctuation such as `?`, because the layout decides whether it needs Shift.
 */
export function tngMatchesStep(event: Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>, step: TngHotkeyStep): boolean {
  if (event.ctrlKey !== step.ctrl || event.metaKey !== step.meta || event.altKey !== step.alt) return false;
  const key = event.key === ' ' ? ' ' : (event.key ?? '').toLowerCase();
  const printable = key.length === 1;
  const isWord = /^[a-z0-9]$/.test(step.key);
  if (!isWord && printable && !/^[a-z0-9]$/.test(key)) {
    // punctuation: the layout decides about Shift
  } else if (event.shiftKey !== step.shift) {
    return false;
  }
  if (key === step.key) return true;
  if (isWord && !/^[a-z0-9]$/.test(key) && event.code) {
    const code = event.code;
    return code === `Key${step.key.toUpperCase()}` || code === `Digit${step.key}`;
  }
  return false;
}

const SYMBOLS_APPLE: Record<string, string> = { ctrl: '⌃', meta: '⌘', alt: '⌥', shift: '⇧' };
const SYMBOLS_OTHER: Record<string, string> = { ctrl: 'Ctrl', meta: 'Win', alt: 'Alt', shift: 'Shift' };
const KEY_LABELS: Record<string, string> = {
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
  escape: 'Esc',
  enter: '↵',
  ' ': 'Space',
  backspace: '⌫',
  delete: 'Del',
  tab: 'Tab',
  pageup: 'PgUp',
  pagedown: 'PgDn',
};

/** The key caps of one step as display labels, with platform symbols (`⌘`, `⇧`) on Apple platforms. */
export function tngFormatStep(step: TngHotkeyStep, apple = tngIsApplePlatform()): string[] {
  const sym = apple ? SYMBOLS_APPLE : SYMBOLS_OTHER;
  const out: string[] = [];
  if (step.ctrl) out.push(sym['ctrl']);
  if (step.alt) out.push(sym['alt']);
  if (step.shift) out.push(sym['shift']);
  if (step.meta) out.push(sym['meta']);
  const k = step.key;
  out.push(KEY_LABELS[k] ?? (k.length === 1 ? k.toUpperCase() : k.toUpperCase()));
  return out;
}
