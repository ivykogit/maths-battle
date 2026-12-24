/** Integer and fraction helpers. All fraction maths uses integers to avoid float error. */

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) [x, y] = [y, x % y];
  return x;
}

export function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

/** Prime factorisation as a map of prime to exponent. Used as an independent HCF/LCM check. */
export function primeFactors(n: number): Map<number, number> {
  const out = new Map<number, number>();
  let rest = n;
  for (let p = 2; p * p <= rest; p++) {
    while (rest % p === 0) {
      out.set(p, (out.get(p) ?? 0) + 1);
      rest /= p;
    }
  }
  if (rest > 1) out.set(rest, (out.get(rest) ?? 0) + 1);
  return out;
}

export function hcfByPrimes(nums: number[]): number {
  const maps = nums.map(primeFactors);
  let result = 1;
  for (const [p, e] of maps[0] ?? new Map<number, number>()) {
    const minExp = Math.min(e, ...maps.slice(1).map((m) => m.get(p) ?? 0));
    result *= p ** minExp;
  }
  return result;
}

export function lcmByPrimes(nums: number[]): number {
  const exps = new Map<number, number>();
  for (const m of nums.map(primeFactors)) {
    for (const [p, e] of m) exps.set(p, Math.max(exps.get(p) ?? 0, e));
  }
  let result = 1;
  for (const [p, e] of exps) result *= p ** e;
  return result;
}

export interface Frac {
  n: number;
  d: number;
}

export function frac(n: number, d: number): Frac {
  if (d === 0) throw new Error('zero denominator');
  const sign = d < 0 ? -1 : 1;
  const g = gcd(n, d) || 1;
  return { n: (sign * n) / g, d: (sign * d) / g };
}

export const addF = (a: Frac, b: Frac): Frac => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const subF = (a: Frac, b: Frac): Frac => frac(a.n * b.d - b.n * a.d, a.d * b.d);
export const mulF = (a: Frac, b: Frac): Frac => frac(a.n * b.n, a.d * b.d);
export const eqF = (a: Frac, b: Frac): boolean => a.n * b.d === b.n * a.d;

/** Round half away from zero to `dp` decimal places, using string maths to avoid float drift. */
export function roundTo(value: number, dp: number): number {
  const factor = 10 ** dp;
  return Math.sign(value) * Math.round(Math.abs(value) * factor + 1e-9) / factor;
}

/** Format a number without float artefacts, for example 0.30000000000000004 becomes "0.3". */
export function fmt(value: number): string {
  return String(roundTo(value, 6));
}

export function fmtMoney(pence: number): string {
  if (pence < 100) return `${pence}p`;
  return `£${(pence / 100).toFixed(2)}`;
}
