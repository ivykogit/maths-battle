import { posNumOpt, numOpt, txt } from '../parts';
import type { Difficulty, Draft, Rng } from '../types';
import type { Entry } from './entry';

/**
 * Decimal values are held as integers scaled by 10^6 so that the arithmetic is exact.
 * `show` converts back for display; JavaScript prints the shortest exact form.
 */
const SCALE = 1_000_000;
const show = (micro: number): number => micro / SCALE;
const unit = (dp: number): number => SCALE / 10 ** dp;

/** Random positive value with exactly `dp` decimal places (last digit non-zero). */
function decimal(rng: Rng, maxWhole: number, dp: number): number {
  const whole = rng.int(0, maxWhole);
  const frac = rng.int(1, 10 ** dp - 1);
  const lastDigitFixed = frac % 10 === 0 ? frac + 1 : frac;
  return whole * SCALE + lastDigitFixed * unit(dp);
}

const dpFor = (diff: Difficulty, rng: Rng): [number, number] =>
  diff === 'easy' ? [1, 1] : diff === 'medium' ? [rng.int(1, 2), 2] : [rng.int(1, 3), rng.int(2, 3)];

function addSubtract(rng: Rng, diff: Difficulty): Draft {
  const [dpA, dpB] = dpFor(diff, rng);
  const maxWhole = diff === 'easy' ? 9 : 20;
  let a = decimal(rng, maxWhole, dpA);
  let b = decimal(rng, maxWhole, dpB);
  let aDp = dpA;
  let bDp = dpB;
  const add = rng.next() < 0.5;
  if (!add && a <= b) {
    [a, b] = [b + unit(Math.max(dpA, dpB)), a];
    [aDp, bDp] = [Math.max(dpA, dpB), dpA];
  }
  const answer = add ? a + b : a - b;
  const sign = add ? '+' : '\u2212';
  const maxDp = Math.max(aDp, bDp);
  const aDigits = a / unit(aDp);
  const bDigits = b / unit(bDp);
  const misaligned = (add ? aDigits + bDigits : aDigits - bDigits) * unit(maxDp);
  const step = unit(maxDp);
  return {
    subtopic: add ? 'add' : 'subtract',
    signature: `dec-addsub:${a}${sign}${b}`,
    prompt: [txt(`Work out ${show(a)} ${sign} ${show(b)}`)],
    answer: numOpt(show(answer)),
    distractors: [
      posNumOpt(show(misaligned)),
      posNumOpt(show(answer + step * 10)),
      posNumOpt(show(answer - step)),
      posNumOpt(show(answer + SCALE)),
    ],
    nearby: (r) => posNumOpt(show(answer + step * r.int(-9, 9))),
    explanation: [
      'Line up the decimal points, filling gaps with zeros.',
      `${show(a)} ${sign} ${show(b)} = ${show(answer)}`,
    ],
    verify: () => {
      const viaFloat = add ? show(a) + show(b) : show(a) - show(b);
      return Math.abs(viaFloat - show(answer)) < 1e-9;
    },
  };
}

function multiplyDivide(rng: Rng, diff: Difficulty): Draft {
  const factor = rng.pick(diff === 'easy' ? [10, 100] : [10, 100, 1000]);
  const multiply = rng.next() < 0.5;
  const value = decimal(rng, diff === 'easy' ? 9 : 99, multiply ? rng.int(1, 3) : rng.int(0, 2) || 1);
  const answer = multiply ? value * factor : value / factor;
  const opposite = multiply ? value / factor : value * factor;
  const op = multiply ? '×' : '÷';
  return {
    subtopic: multiply ? 'multiply by powers of 10' : 'divide by powers of 10',
    signature: `dec-pow10:${value}${op}${factor}`,
    prompt: [txt(`Work out ${show(value)} ${op} ${factor}`)],
    answer: numOpt(show(answer)),
    distractors: [
      posNumOpt(show(answer * 10)),
      posNumOpt(show(answer / 10)),
      posNumOpt(show(opposite)),
      posNumOpt(show(value)),
    ],
    nearby: () => null,
    explanation: [
      `${op === '×' ? 'Multiplying' : 'Dividing'} by ${factor} moves each digit ${String(factor).length - 1} place(s) to the ${multiply ? 'left' : 'right'}.`,
      `${show(value)} ${op} ${factor} = ${show(answer)}`,
    ],
    verify: () => {
      const digits = String(factor).length - 1;
      const shifted = multiply ? show(value) * 10 ** digits : show(value) / 10 ** digits;
      return Math.abs(shifted - show(answer)) < 1e-9 * Math.max(1, shifted);
    },
  };
}

function ordering(rng: Rng, diff: Difficulty): Draft {
  const whole = diff === 'hard' ? rng.int(1, 9) : 0;
  const t = rng.int(2, 9);
  const base = whole * SCALE;
  const v1 = base + t * unit(1);
  const v2 = base + ((t - 1) * 10 + rng.int(1, 9)) * unit(2);
  const v3 = base + rng.int(11, 99) * unit(3);
  let v4 = base + ((t - 1) * 100 + rng.int(1, 99)) * unit(3);
  if (v4 % unit(2) === 0) v4 += unit(3);
  if (v4 === v2) v4 += unit(3);
  const values = [v1, v2, v3, v4];
  const askLargest = rng.next() < 0.5;
  const target = askLargest ? v1 : v3;
  return {
    subtopic: 'ordering',
    signature: `dec-order:${[...values].sort((x, y) => x - y).join(',')}:${askLargest}`,
    prompt: [txt(`Which of these numbers is the ${askLargest ? 'largest' : 'smallest'}?`)],
    answer: numOpt(show(target)),
    distractors: values.filter((v) => v !== target).map((v) => numOpt(show(v))),
    nearby: () => null,
    explanation: [
      'Compare digits from the left: units, then tenths, then hundredths, then thousandths.',
      'More digits does not mean a bigger number.',
      `In order: ${[...values].sort((x, y) => x - y).map(show).join(', ')}.`,
    ],
    verify: () => {
      // Same whole part and padded decimals make string order equal numeric order.
      const padded = values.map((v) => show(v).toFixed(6)).sort();
      const expected = askLargest ? padded[3] : padded[0];
      return new Set(padded).size === 4 && expected === show(target).toFixed(6);
    },
  };
}

/** Round half up by inspecting digits as a string; independent of the integer method. */
function roundByString(value: string, dp: number): number {
  const [whole = '0', frac = ''] = value.split('.');
  const padded = frac.padEnd(dp + 1, '0');
  const keep = Number(`${whole}${padded.slice(0, dp)}`);
  const next = Number(padded[dp]);
  return (keep + (next >= 5 ? 1 : 0)) / 10 ** dp;
}

function rounding(rng: Rng, diff: Difficulty): Draft {
  const value = decimal(rng, diff === 'easy' ? 20 : 99, 3);
  const dp = diff === 'easy' ? rng.int(0, 1) : rng.int(0, 2);
  const u = unit(dp);
  const down = Math.floor(value / u) * u;
  const up = down + u;
  const answer = value - down >= u / 2 ? up : down;
  const wrongDp = dp === 0 ? 1 : dp - 1;
  const wu = unit(wrongDp);
  const otherPlace = Math.floor(value / wu + 0.5) * wu;
  const place = ['the nearest whole number', '1 decimal place', '2 decimal places'][dp];
  return {
    subtopic: 'rounding',
    signature: `dec-round:${value}:${dp}`,
    prompt: [txt(`Round ${show(value)} to ${place}.`)],
    answer: numOpt(show(answer)),
    distractors: [
      numOpt(show(answer === up ? down : up)),
      posNumOpt(show(otherPlace)),
      posNumOpt(show(answer + u)),
      posNumOpt(show(answer - u)),
    ],
    nearby: () => null,
    explanation: [
      `Look at the ${['tenths', 'hundredths', 'thousandths'][dp]} digit.`,
      'If it is 5 or more, round up. Otherwise, round down.',
      `${show(value)} rounds to ${show(answer)}.`,
    ],
    verify: () => Math.abs(roundByString(String(show(value)), dp) - show(answer)) < 1e-9,
  };
}

function placeValue(rng: Rng): Draft {
  const digits: number[] = [];
  while (digits.length < 4) {
    const d = rng.int(1, 9);
    if (!digits.includes(d)) digits.push(d);
  }
  const [w, d1, d2, d3] = digits as [number, number, number, number];
  const numberText = `${w}.${d1}${d2}${d3}`;
  const position = rng.int(1, 3);
  const digit = digits[position] as number;
  const values = [digit, digit / 10, digit / 100, digit / 1000];
  const answer = values[position] as number;
  const names = ['', 'tenths', 'hundredths', 'thousandths'];
  return {
    subtopic: 'place value',
    signature: `dec-pv:${numberText}:${position}`,
    prompt: [txt(`What is the value of the digit ${digit} in ${numberText}?`)],
    answer: numOpt(Number(answer.toFixed(3))),
    distractors: values.filter((v) => v !== answer).map((v) => numOpt(Number(v.toFixed(3)))),
    nearby: () => null,
    explanation: [
      `The ${digit} is in the ${names[position]} column.`,
      `So its value is ${Number(answer.toFixed(3))}.`,
    ],
    verify: () => {
      const index = numberText.indexOf(String(digit));
      const decimalsAfter = index - numberText.indexOf('.');
      return decimalsAfter === position && Math.abs(digit * 10 ** -decimalsAfter - answer) < 1e-12;
    },
  };
}

export const decimalEntries: Entry[] = [
  { gen: addSubtract, levels: ['easy', 'medium', 'hard'] },
  { gen: multiplyDivide, levels: ['easy', 'medium', 'hard'] },
  { gen: ordering, levels: ['easy', 'medium', 'hard'] },
  { gen: rounding, levels: ['easy', 'medium', 'hard'] },
  { gen: placeValue, levels: ['easy', 'medium'] },
];
