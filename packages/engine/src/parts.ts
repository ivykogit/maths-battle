import { frac, type Frac, fmt, gcd } from './num';
import type { Option, PromptPart } from './types';

export const txt = (value: string): PromptPart => ({ kind: 'text', value });
export const fr = (num: number, den: number, whole?: number): PromptPart =>
  whole === undefined ? { kind: 'fraction', num, den } : { kind: 'fraction', whole, num, den };
export const pow = (base: string, exp: number): PromptPart => ({ kind: 'power', base, exp });

export const MINUS = '\u2212';

export const textOpt = (value: string): Option => [txt(value)];
export const numOpt = (value: number): Option => [txt(fmtSigned(value))];

export function fmtSigned(value: number): string {
  return value < 0 ? `${MINUS}${fmt(-value)}` : fmt(value);
}

/** Option for a fraction value: integer, proper fraction, or mixed number. */
export function fracOpt(f: Frac): Option {
  const r = frac(f.n, f.d);
  if (r.d === 1) return numOpt(r.n);
  if (Math.abs(r.n) < r.d) return [fr(r.n, r.d)];
  const whole = Math.trunc(r.n / r.d);
  return [fr(Math.abs(r.n % r.d), r.d, whole)];
}

/** Fraction option, or null when the value is not positive. Used for error-based distractors. */
export function posFracOpt(n: number, d: number): Option | null {
  if (n <= 0 || d <= 0) return null;
  return fracOpt({ n, d });
}

export const posNumOpt = (value: number): Option | null =>
  value > 0 && Number.isFinite(value) ? numOpt(value) : null;

export const posIntOpt = (value: number): Option | null =>
  Number.isInteger(value) && value > 0 ? numOpt(value) : null;

const DECIMAL = /^(\u2212|-)?(\d+)(?:\.(\d+))?$/;

/**
 * Key used to decide whether two options are the same answer. Single numeric options are
 * compared by exact value, so 1/2, 2/4 and 0.5 can never appear together in one question.
 */
export function optionKey(option: Option): string {
  if (option.length === 1) {
    const part = option[0] as PromptPart;
    if (part.kind === 'fraction') {
      const whole = part.whole ?? 0;
      const sign = whole < 0 || part.num < 0 ? -1 : 1;
      const n = sign * (Math.abs(whole) * part.den + Math.abs(part.num));
      const r = frac(n, part.den);
      return `v:${r.n}/${r.d}`;
    }
    if (part.kind === 'text') {
      const m = DECIMAL.exec(part.value);
      if (m) {
        const decimals = m[3] ?? '';
        const scale = 10 ** decimals.length;
        const sign = m[1] ? -1 : 1;
        const r = frac(sign * Number(`${m[2]}${decimals}`), scale);
        return `v:${r.n}/${r.d}`;
      }
    }
  }
  return `j:${JSON.stringify(option)}`;
}

/** Plain-text reading of parts, for screen readers and tests. */
export function partsToText(parts: readonly PromptPart[]): string {
  return parts
    .map((p) => {
      if (p.kind === 'text') return p.value;
      if (p.kind === 'power') return p.exp === 2 ? `${p.base} squared` : `${p.base} to the power ${p.exp}`;
      const f = `${p.num} over ${p.den}`;
      return p.whole === undefined ? f : `${p.whole} and ${f}`;
    })
    .join('');
}

export const isSimplest = (n: number, d: number): boolean => gcd(n, d) === 1;
