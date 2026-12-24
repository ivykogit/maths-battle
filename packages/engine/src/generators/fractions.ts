import { addF, frac, gcd, subF, mulF } from '../num';
import { fr, fracOpt, isSimplest, posFracOpt, posIntOpt, txt } from '../parts';
import type { Difficulty, Draft, Rng } from '../types';
import type { Entry } from './entry';

const maxDen = (d: Difficulty): number => ({ easy: 10, medium: 12, hard: 20 })[d];

function properFraction(rng: Rng, minDen: number, topDen: number): { n: number; d: number } {
  const d = rng.int(minDen, topDen);
  const n = rng.int(1, d - 1);
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

function nearbyFrac(rng: Rng, den: number) {
  const d = Math.max(2, den + rng.int(-2, 3));
  return [fr(rng.int(1, d - 1), d)];
}

function simplify(rng: Rng, diff: Difficulty): Draft {
  let base = properFraction(rng, 3, maxDen(diff));
  while (base.d < 3) base = properFraction(rng, 3, maxDen(diff));
  const k = rng.int(2, { easy: 5, medium: 8, hard: 12 }[diff]);
  const N = base.n * k;
  const D = base.d * k;
  return {
    subtopic: 'simplify',
    signature: `simplify:${N}/${D}`,
    prompt: [txt('Write '), fr(N, D), txt(' in its simplest form.')],
    answer: [fr(base.n, base.d)],
    distractors: [
      posFracOpt(base.n, D),
      posFracOpt(base.d - base.n, base.d),
      posFracOpt(base.n + 1, base.d + 1),
      posFracOpt(base.n, base.d + 1),
    ],
    nearby: (r) => nearbyFrac(r, base.d),
    explanation: [
      `The highest common factor of ${N} and ${D} is ${k * gcd(base.n, base.d)}.`,
      `${N} ÷ ${k} = ${base.n} and ${D} ÷ ${k} = ${base.d}.`,
      `So ${N}/${D} = ${base.n}/${base.d}.`,
    ],
    verify: () => isSimplest(base.n, base.d) && base.n * D === N * base.d,
  };
}

function addSubtract(rng: Rng, diff: Difficulty): Draft {
  const top = maxDen(diff);
  let a = properFraction(rng, 2, top);
  let b = diff === 'easy' ? { n: rng.int(1, a.d - 1), d: a.d } : properFraction(rng, 2, top);
  const add = rng.next() < 0.5;
  if (!add && a.n * b.d <= b.n * a.d) [a, b] = [b, a];
  if (!add && a.n * b.d === b.n * a.d) a = { n: a.n + 1, d: a.d + 1 };
  const result = add ? addF(frac(a.n, a.d), frac(b.n, b.d)) : subF(frac(a.n, a.d), frac(b.n, b.d));
  const sign = add ? '+' : '\u2212';
  const lcd = (a.d * b.d) / gcd(a.d, b.d);
  const an = (a.n * lcd) / a.d;
  const bn = (b.n * lcd) / b.d;
  const combine = (x: number, y: number) => (add ? x + y : x - y);
  return {
    subtopic: add ? 'add' : 'subtract',
    signature: `addsub:${a.n}/${a.d}${sign}${b.n}/${b.d}`,
    prompt: [txt('Work out '), fr(a.n, a.d), txt(` ${sign} `), fr(b.n, b.d)],
    answer: fracOpt(result),
    distractors: [
      posFracOpt(combine(a.n, b.n), a.d + b.d),
      posFracOpt(combine(a.n, b.n), Math.max(a.d, b.d)),
      posFracOpt(combine(an, bn) + 1, lcd),
      posFracOpt(combine(an, bn), lcd * 2),
    ],
    nearby: (r) => nearbyFrac(r, lcd),
    explanation: [
      `Use a common denominator of ${lcd}.`,
      `${a.n}/${a.d} = ${an}/${lcd} and ${b.n}/${b.d} = ${bn}/${lcd}.`,
      `${an} ${sign} ${bn} = ${combine(an, bn)}, giving ${combine(an, bn)}/${lcd}.`,
      `In simplest form this is ${describe(result)}.`,
    ],
    verify: () =>
      isSimplest(result.n, result.d) &&
      Math.abs(combine(a.n / a.d, b.n / b.d) - result.n / result.d) < 1e-9,
  };
}

function multiply(rng: Rng, diff: Difficulty): Draft {
  const a = properFraction(rng, 2, maxDen(diff));
  const b = properFraction(rng, 2, maxDen(diff));
  const result = mulF(frac(a.n, a.d), frac(b.n, b.d));
  return {
    subtopic: 'multiply',
    signature: `mul:${a.n}/${a.d}x${b.n}/${b.d}`,
    prompt: [txt('Work out '), fr(a.n, a.d), txt(' × '), fr(b.n, b.d)],
    answer: fracOpt(result),
    distractors: [
      posFracOpt(a.n * b.d, a.d * b.n),
      posFracOpt(a.n + b.n, a.d + b.d),
      posFracOpt(a.n * b.n, a.d + b.d),
    ],
    nearby: (r) => nearbyFrac(r, result.d),
    explanation: [
      `Multiply the numerators: ${a.n} × ${b.n} = ${a.n * b.n}.`,
      `Multiply the denominators: ${a.d} × ${b.d} = ${a.d * b.d}.`,
      `${a.n * b.n}/${a.d * b.d} in simplest form is ${describe(result)}.`,
    ],
    verify: () =>
      isSimplest(result.n, result.d) && Math.abs((a.n / a.d) * (b.n / b.d) - result.n / result.d) < 1e-9,
  };
}

function ofAmount(rng: Rng, diff: Difficulty): Draft {
  const d = rng.int(2, diff === 'easy' ? 10 : 12);
  const n = diff === 'easy' ? 1 : rng.int(1, d - 1);
  const g = gcd(n, d);
  const fn = n / g;
  const fd = d / g;
  const amount = fd * rng.int(2, diff === 'hard' ? 25 : 12);
  const part = amount / fd;
  const answer = part * fn;
  return {
    subtopic: 'fraction of an amount',
    signature: `of:${fn}/${fd}:${amount}`,
    prompt: [txt('What is '), fr(fn, fd), txt(` of ${amount}?`)],
    answer: posIntOpt(answer) ?? [],
    distractors: [
      posIntOpt(part),
      posIntOpt(amount - answer),
      posIntOpt(answer + part),
      posIntOpt(amount * fn),
      posIntOpt(Math.round(amount / fn)),
    ],
    nearby: (r) => posIntOpt(answer + r.int(-5, 5)) ?? posIntOpt(answer + 7) ?? [],
    explanation: [
      `Divide by the denominator: ${amount} ÷ ${fd} = ${part}.`,
      `Multiply by the numerator: ${part} × ${fn} = ${answer}.`,
    ],
    verify: () => (amount * fn) % fd === 0 && (amount * fn) / fd === answer,
  };
}

function compare(rng: Rng, diff: Difficulty): Draft {
  const items: { n: number; d: number }[] = [];
  const values = new Set<string>();
  while (items.length < 4) {
    const f = properFraction(rng, 2, maxDen(diff));
    const key = `${f.n}/${f.d}`;
    if (!values.has(key)) {
      values.add(key);
      items.push(f);
    }
  }
  const largest = items.reduce((best, f) => (f.n * best.d > best.n * f.d ? f : best));
  const others = items.filter((f) => f !== largest);
  return {
    subtopic: 'compare',
    signature: `cmp:${[...values].sort().join(',')}`,
    prompt: [txt('Which of these fractions is the largest?')],
    answer: [fr(largest.n, largest.d)],
    distractors: others.map((f) => [fr(f.n, f.d)]),
    nearby: (r) => nearbyFrac(r, 10),
    explanation: [
      'Convert each fraction to a decimal (or use a common denominator) and compare.',
      ...items.map((f) => `${f.n}/${f.d} ≈ ${(f.n / f.d).toFixed(3)}`),
      `The largest is ${largest.n}/${largest.d}.`,
    ],
    verify: () => {
      const byDecimal = Math.max(...items.map((f) => f.n / f.d));
      return Math.abs(byDecimal - largest.n / largest.d) < 1e-12;
    },
  };
}

function mixedNumbers(rng: Rng, diff: Difficulty): Draft {
  const d = rng.int(3, diff === 'hard' ? 12 : 9);
  const whole = rng.int(1, diff === 'hard' ? 9 : 5);
  let r = rng.int(1, d - 1);
  while (gcd(r, d) !== 1) r = rng.int(1, d - 1);
  const N = whole * d + r;
  const mixed = (w: number, rem: number) => (w > 0 && rem > 0 && rem < d ? [fr(rem, d, w)] : null);
  return {
    subtopic: 'mixed numbers',
    signature: `mixed:${N}/${d}`,
    prompt: [txt('Write '), fr(N, d), txt(' as a mixed number.')],
    answer: [fr(r, d, whole)],
    distractors: [mixed(whole - 1, r), mixed(whole + 1, r), mixed(whole, d - r), mixed(whole, r + 1)],
    nearby: (rg) => mixed(whole + rg.int(-2, 2), rg.int(1, d - 1)) ?? [fr(1, d, whole + 3)],
    explanation: [
      `${N} ÷ ${d} = ${whole} remainder ${r}.`,
      `So ${N}/${d} = ${whole} ${r}/${d}.`,
    ],
    verify: () => whole * d + r === N && r > 0 && r < d,
  };
}

function describe(f: { n: number; d: number }): string {
  if (f.d === 1) return String(f.n);
  if (f.n < f.d) return `${f.n}/${f.d}`;
  return `${Math.trunc(f.n / f.d)} ${f.n % f.d}/${f.d}`;
}

export const fractionEntries: Entry[] = [
  { gen: simplify, levels: ['easy', 'medium', 'hard'] },
  { gen: addSubtract, levels: ['easy', 'medium', 'hard'] },
  { gen: ofAmount, levels: ['easy', 'medium', 'hard'] },
  { gen: compare, levels: ['easy', 'medium', 'hard'] },
  { gen: multiply, levels: ['medium', 'hard'] },
  { gen: mixedNumbers, levels: ['medium', 'hard'] },
];
