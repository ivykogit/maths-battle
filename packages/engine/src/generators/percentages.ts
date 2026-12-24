import { frac } from '../num';
import { fr, fracOpt, posIntOpt, textOpt, txt } from '../parts';
import type { Difficulty, Draft, Option, Rng } from '../types';
import type { Entry } from './entry';

const PERCENTS: Record<Difficulty, number[]> = {
  easy: [10, 50, 25, 20],
  medium: [5, 15, 30, 40, 60, 75],
  hard: [12.5, 35, 45, 65, 85, 95],
};

const pounds = (value: number): string =>
  Number.isInteger(value) ? `£${value}` : `£${value.toFixed(2)}`;
const poundOpt = (value: number): Option | null =>
  value > 0 && Number.isInteger(value * 100) ? textOpt(pounds(value)) : null;
const pctOpt = (value: number): Option | null =>
  value > 0 && Number.isFinite(value) ? textOpt(`${Number(value.toFixed(4))}%`) : null;

/** An amount (a multiple of 40) that makes p% exact for every percent in the tables. */
const amountFor = (rng: Rng, diff: Difficulty): number => 40 * rng.int(1, diff === 'easy' ? 5 : 12);

function ofAmount(rng: Rng, diff: Difficulty): Draft {
  const p = rng.pick(PERCENTS[diff]);
  const amount = amountFor(rng, diff);
  const answer = (amount * p) / 100;
  const tenPercent = amount / 10;
  return {
    subtopic: 'percentage of an amount',
    signature: `pct-of:${p}:${amount}`,
    prompt: [txt(`What is ${p}% of ${amount}?`)],
    answer: posIntOpt(answer) ?? textOpt(String(answer)),
    distractors: [
      posIntOpt(amount - answer),
      posIntOpt(answer * 10),
      posIntOpt(answer + tenPercent),
      posIntOpt(amount / p),
      posIntOpt(answer / 2),
    ],
    nearby: (r) => posIntOpt(answer + r.int(-6, 6)),
    explanation: [
      `10% of ${amount} is ${tenPercent}, and 1% is ${amount / 100}.`,
      `${p}% of ${amount} = ${amount} × ${p} ÷ 100 = ${answer}.`,
    ],
    verify: () => Math.abs(answer * 100 - amount * p) < 1e-9 && Number.isInteger(answer),
  };
}

const FRACTION_DENS = [2, 4, 5, 10, 20, 25];

function fractionToPercent(rng: Rng): Draft {
  const d = rng.pick(FRACTION_DENS);
  const f = frac(rng.int(1, d - 1), d);
  const answer = (f.n * 100) / f.d;
  return {
    subtopic: 'fraction to percentage',
    signature: `pct-f2p:${f.n}/${f.d}`,
    prompt: [txt('Write '), fr(f.n, f.d), txt(' as a percentage.')],
    answer: pctOpt(answer) ?? [],
    distractors: [
      pctOpt(Number(`${f.n}${f.d}`)),
      pctOpt(f.n * 10),
      pctOpt(f.d - f.n),
      pctOpt(answer / 10),
      pctOpt(100 - answer),
    ],
    nearby: (r) => pctOpt(answer + 5 * r.int(-3, 3)),
    explanation: [
      `Make the denominator 100: ${f.n}/${f.d} = ${answer}/100.`,
      `So ${f.n}/${f.d} = ${answer}%.`,
    ],
    verify: () => Math.abs((f.n / f.d) * 100 - answer) < 1e-9,
  };
}

function decimalToPercent(rng: Rng): Draft {
  const hundredths = rng.int(1, 99);
  const decimal = hundredths / 100;
  return {
    subtopic: 'decimal to percentage',
    signature: `pct-d2p:${hundredths}`,
    prompt: [txt(`Write ${decimal} as a percentage.`)],
    answer: pctOpt(hundredths) ?? [],
    distractors: [pctOpt(hundredths / 10), pctOpt(decimal), pctOpt(hundredths * 10)],
    nearby: () => pctOpt(100 - hundredths),
    explanation: [`Multiply by 100: ${decimal} × 100 = ${hundredths}.`, `So ${decimal} = ${hundredths}%.`],
    verify: () => Math.round(Number(`${decimal}e2`)) === hundredths,
  };
}

function percentToFraction(rng: Rng): Draft {
  const p = 5 * rng.int(1, 19);
  const f = frac(p, 100);
  return {
    subtopic: 'percentage to fraction',
    signature: `pct-p2f:${p}`,
    prompt: [txt(`Write ${p}% as a fraction in its simplest form.`)],
    answer: fracOpt(f),
    distractors: [
      [fr(1, p)],
      fracOpt({ n: f.d, d: f.n }),
      f.n === 1 ? [fr(1, f.d + 1)] : [fr(f.n - 1, f.d)],
      [fr(f.n, f.d * 10)],
    ],
    nearby: (r) => [fr(r.int(1, 9), r.int(10, 20))],
    explanation: [`${p}% means ${p}/100.`, `Simplify: ${p}/100 = ${f.n}/${f.d}.`],
    verify: () => f.n * 100 === p * f.d,
  };
}

function increaseDecrease(rng: Rng, diff: Difficulty): Draft {
  const p = rng.pick(PERCENTS[diff === 'easy' ? 'easy' : 'medium']);
  const amount = amountFor(rng, diff);
  const decrease = rng.next() < 0.5;
  const change = (amount * p) / 100;
  const answer = decrease ? amount - change : amount + change;
  const item = rng.pick(['coat', 'bike', 'game', 'tent', 'scooter']);
  const prompt = decrease
    ? `A ${item} costs ${pounds(amount)}. In a sale the price is reduced by ${p}%. What is the sale price?`
    : `A ${item} costs ${pounds(amount)}. The price goes up by ${p}%. What is the new price?`;
  return {
    subtopic: decrease ? 'percentage decrease' : 'percentage increase',
    signature: `pct-chg:${amount}:${p}:${decrease}`,
    prompt: [txt(prompt)],
    answer: poundOpt(answer) ?? [],
    distractors: [
      poundOpt(change),
      poundOpt(decrease ? amount + change : amount - change),
      poundOpt(decrease ? amount - p : amount + p),
    ],
    nearby: (r) => poundOpt(answer + r.int(-5, 5)),
    explanation: [
      `${p}% of ${pounds(amount)} = ${pounds(change)}.`,
      decrease
        ? `${pounds(amount)} − ${pounds(change)} = ${pounds(answer)}.`
        : `${pounds(amount)} + ${pounds(change)} = ${pounds(answer)}.`,
    ],
    verify: () => {
      const multiplier = decrease ? (100 - p) / 100 : (100 + p) / 100;
      return Math.abs(amount * multiplier - answer) < 1e-9;
    },
  };
}

export const percentageEntries: Entry[] = [
  { gen: ofAmount, levels: ['easy', 'medium', 'hard'] },
  { gen: fractionToPercent, levels: ['easy', 'medium', 'hard'] },
  { gen: decimalToPercent, levels: ['easy', 'medium'] },
  { gen: percentToFraction, levels: ['medium', 'hard'] },
  { gen: increaseDecrease, levels: ['easy', 'medium', 'hard'] },
];
