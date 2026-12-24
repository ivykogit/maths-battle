import { fmtMoney, gcd } from '../num';
import { posIntOpt, textOpt, txt } from '../parts';
import type { Difficulty, Draft, Option, Rng } from '../types';
import type { Entry } from './entry';

const moneyOpt = (pence: number): Option | null => (pence > 0 ? textOpt(fmtMoney(pence)) : null);

function change(rng: Rng, diff: Difficulty): Draft {
  const count = rng.int(2, diff === 'easy' ? 4 : 7);
  const price = 5 * rng.int(diff === 'easy' ? 4 : 9, diff === 'hard' ? 79 : 39);
  const total = count * price;
  const note = [500, 1000, 2000, 5000].find((n) => n > total) ?? 5000;
  const answer = note - total;
  const item = rng.pick(['pencils', 'stickers', 'apples', 'notebooks', 'cupcakes']);
  return {
    subtopic: 'money and change',
    signature: `wp-change:${count}:${price}`,
    prompt: [
      txt(
        `Sam buys ${count} ${item} at ${fmtMoney(price)} each. He pays with a £${note / 100} note. How much change should he get?`,
      ),
    ],
    answer: moneyOpt(answer) ?? [],
    distractors: [moneyOpt(total), moneyOpt(answer - 10), moneyOpt(answer + 100), moneyOpt(note - price)],
    nearby: (r) => moneyOpt(answer + 5 * r.int(-6, 6)),
    explanation: [
      `Cost: ${count} × ${fmtMoney(price)} = ${fmtMoney(total)}.`,
      `Change: £${note / 100} − ${fmtMoney(total)} = ${fmtMoney(answer)}.`,
    ],
    verify: () => {
      let paid = 0;
      for (let i = 0; i < count; i++) paid += price;
      return paid + answer === note && answer > 0;
    },
  };
}

const clock = (minutes: number): string => {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

function time(rng: Rng, diff: Difficulty): Draft {
  const start = 60 * rng.int(8, 17) + 5 * rng.int(0, 11);
  const durH = rng.int(diff === 'easy' ? 0 : 1, diff === 'hard' ? 3 : 2);
  const durM = 5 * rng.int(diff === 'easy' ? 3 : 5, 11);
  const end = start + durH * 60 + durM;
  const startH = Math.floor(start / 60);
  const noCarry = 60 * (startH + durH) + ((start % 60) + durM) % 60;
  const event = rng.pick(['film', 'football match', 'school trip', 'concert']);
  const duration = durH === 0 ? `${durM} minutes` : `${durH} hour${durH > 1 ? 's' : ''} ${durM} minutes`;
  const timeOpt = (mins: number): Option | null => (mins === end ? null : textOpt(clock(mins)));
  return {
    subtopic: 'time',
    signature: `wp-time:${start}:${durH}:${durM}`,
    prompt: [txt(`A ${event} starts at ${clock(start)} and lasts ${duration}. At what time does it finish?`)],
    answer: textOpt(clock(end)),
    distractors: [timeOpt(noCarry), timeOpt(end + 60), timeOpt(end - 10), timeOpt(end + 40)],
    nearby: (r) => timeOpt(end + 5 * r.int(-4, 4)),
    explanation: [
      `Add the hours: ${clock(start)} + ${durH} h = ${clock(start + durH * 60)}.`,
      `Add the minutes: ${clock(start + durH * 60)} + ${durM} min = ${clock(end)}.`,
      'Remember there are 60 minutes in an hour, not 100.',
    ],
    verify: () => {
      const [h, m] = clock(start).split(':').map(Number) as [number, number];
      let hours = h + durH;
      let mins = m + durM;
      if (mins >= 60) {
        hours += 1;
        mins -= 60;
      }
      return clock(hours * 60 + mins) === clock(end);
    },
  };
}

function ratio(rng: Rng, diff: Difficulty): Draft {
  let a = rng.int(1, diff === 'easy' ? 4 : 7);
  let b = rng.int(a + 1, diff === 'easy' ? 5 : 9);
  const g = gcd(a, b);
  a /= g;
  b /= g;
  const part = rng.int(2, diff === 'hard' ? 25 : 12);
  const total = (a + b) * part;
  const larger = b * part;
  const smaller = a * part;
  const [n1, n2] = rng.pick([
    ['Amir', 'Bella'],
    ['Chloe', 'Dev'],
    ['Ellie', 'Finn'],
  ] as const);
  return {
    subtopic: 'ratio sharing',
    signature: `wp-ratio:${a}:${b}:${part}`,
    prompt: [
      txt(`${n1} and ${n2} share £${total} in the ratio ${a} : ${b}. How much does ${n2} get?`),
    ],
    answer: textOpt(`£${larger}`),
    distractors: [
      textOpt(`£${smaller}`),
      Number.isInteger(total / 2) ? textOpt(`£${total / 2}`) : null,
      Number.isInteger(total / b) && total / b !== larger ? textOpt(`£${total / b}`) : null,
      textOpt(`£${part}`),
      textOpt(`£${larger + part}`),
    ],
    nearby: (r) => textOpt(`£${larger + r.int(1, 5)}`),
    explanation: [
      `There are ${a} + ${b} = ${a + b} parts.`,
      `One part is £${total} ÷ ${a + b} = £${part}.`,
      `${n2} gets ${b} parts: ${b} × £${part} = £${larger}.`,
    ],
    verify: () => larger + smaller === total && larger * a === smaller * b,
  };
}

function measures(rng: Rng, diff: Difficulty): Draft {
  const options = [
    [1500, 250],
    [2000, 250],
    [1000, 200],
    [3000, 500],
    [2500, 125],
    [1200, 300],
    [2000, 400],
    [3600, 300],
    [4500, 250],
  ] as const;
  const pool = diff === 'easy' ? options.slice(0, 4) : options;
  const [ml, glass] = rng.pick(pool);
  const litres = ml / 1000;
  const answer = ml / glass;
  return {
    subtopic: 'measures',
    signature: `wp-measure:${ml}:${glass}`,
    prompt: [
      txt(`A jug holds ${litres} litres of juice. How many ${glass} ml glasses can be filled from the jug?`),
    ],
    answer: posIntOpt(answer) ?? [],
    distractors: [
      posIntOpt((litres * 100) / glass),
      posIntOpt(answer + 1),
      posIntOpt(answer - 1),
      posIntOpt(answer * 10),
    ],
    nearby: (r) => posIntOpt(answer + r.int(2, 5)),
    explanation: [
      `${litres} litres = ${ml} ml (1 litre = 1000 ml).`,
      `${ml} ÷ ${glass} = ${answer} glasses.`,
    ],
    verify: () => Number.isInteger(answer) && answer * glass === Number(`${litres}e3`),
  };
}

function fractionContext(rng: Rng, diff: Difficulty): Draft {
  const d = rng.int(3, diff === 'easy' ? 5 : 8);
  let n = rng.int(1, d - 1);
  while (gcd(n, d) !== 1) n = rng.int(1, d - 1);
  const pupils = d * rng.int(3, diff === 'hard' ? 8 : 6);
  const walk = (pupils / d) * n;
  const answer = pupils - walk;
  return {
    subtopic: 'fractions in context',
    signature: `wp-frac:${n}:${d}:${pupils}`,
    prompt: [
      txt(`There are ${pupils} children in a class. ${n}/${d} of them walk to school. How many children do not walk to school?`),
    ],
    answer: posIntOpt(answer) ?? [],
    distractors: [
      posIntOpt(walk),
      posIntOpt(pupils / d),
      posIntOpt(pupils - pupils / d),
      posIntOpt(pupils - n),
    ],
    nearby: (r) => posIntOpt(answer + r.int(1, 4)),
    explanation: [
      `${n}/${d} of ${pupils} = ${pupils} ÷ ${d} × ${n} = ${walk} walk.`,
      `${pupils} − ${walk} = ${answer} do not walk.`,
    ],
    verify: () => answer * d === pupils * (d - n),
  };
}

function speed(rng: Rng): Draft {
  const mph = 4 * rng.int(8, 18);
  const hours = rng.int(1, 3);
  const minutes = rng.pick([15, 30, 45]);
  const answer = mph * hours + (mph * minutes) / 60;
  return {
    subtopic: 'speed, distance and time',
    signature: `wp-speed:${mph}:${hours}:${minutes}`,
    prompt: [
      txt(`A car travels at ${mph} miles per hour for ${hours} hour${hours > 1 ? 's' : ''} and ${minutes} minutes. How far does it travel?`),
    ],
    answer: textOpt(`${answer} miles`),
    distractors: [
      textOpt(`${mph * hours} miles`),
      textOpt(`${mph * hours + minutes} miles`),
      Number.isInteger((mph * minutes) / 100) ? textOpt(`${mph * hours + (mph * minutes) / 100} miles`) : null,
      textOpt(`${answer + mph / 4} miles`),
    ],
    nearby: (r) => textOpt(`${answer + 2 * r.int(1, 5)} miles`),
    explanation: [
      `${minutes} minutes = ${minutes / 60} of an hour.`,
      `Distance = speed × time = ${mph} × ${hours + minutes / 60} = ${answer} miles.`,
    ],
    verify: () => answer * 60 === mph * (hours * 60 + minutes),
  };
}

export const wordProblemEntries: Entry[] = [
  { gen: change, levels: ['easy', 'medium', 'hard'] },
  { gen: time, levels: ['easy', 'medium', 'hard'] },
  { gen: ratio, levels: ['easy', 'medium', 'hard'] },
  { gen: measures, levels: ['easy', 'medium', 'hard'] },
  { gen: fractionContext, levels: ['easy', 'medium', 'hard'] },
  { gen: speed, levels: ['hard'] },
];
