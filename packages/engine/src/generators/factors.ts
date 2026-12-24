import { gcd, hcfByPrimes, lcm, lcmByPrimes } from '../num';
import { posIntOpt, txt } from '../parts';
import type { Difficulty, Draft, Rng } from '../types';
import type { Entry } from './entry';

/** Distinct multipliers whose overall HCF is 1, so `h × multiplier` has HCF exactly h. */
function coprimeMultipliers(rng: Rng, count: number, max: number): number[] {
  for (;;) {
    const ms = new Set<number>();
    while (ms.size < count) ms.add(rng.int(2, max));
    const list = [...ms];
    if (list.reduce(gcd) === 1) return list;
  }
}

const list = (nums: number[]): string =>
  nums.length === 2 ? `${nums[0]} and ${nums[1]}` : `${nums.slice(0, -1).join(', ')} and ${nums.at(-1)}`;

function largestProperDivisor(n: number): number {
  for (let d = Math.floor(n / 2); d > 1; d--) if (n % d === 0) return d;
  return 1;
}

function hcf(rng: Rng, diff: Difficulty): Draft {
  const count = diff === 'hard' ? 3 : 2;
  const h = rng.int(2, { easy: 6, medium: 12, hard: 15 }[diff]);
  const nums = coprimeMultipliers(rng, count, diff === 'easy' ? 6 : 9)
    .map((m) => m * h)
    .sort((a, b) => a - b);
  const theLcm = nums.reduce(lcm);
  const inContext = diff !== 'easy' && count === 2 && rng.next() < 0.5;
  const prompt = inContext
    ? `Maya has ${nums[0]} red beads and ${nums[1]} blue beads. She puts them into identical party bags, with no beads left over. What is the greatest number of bags she can fill?`
    : `What is the highest common factor (HCF) of ${list(nums)}?`;
  return {
    subtopic: inContext ? 'HCF in context' : 'HCF',
    signature: `hcf:${nums.join(',')}:${inContext}`,
    prompt: [txt(prompt)],
    answer: posIntOpt(h) ?? [],
    distractors: [
      posIntOpt(theLcm),
      posIntOpt(largestProperDivisor(h)),
      posIntOpt(h * 2),
      posIntOpt(nums[0] as number),
    ],
    nearby: (r) => posIntOpt(h + r.int(1, 4)),
    explanation: [
      ...nums.map((n) => `${n} = ${h} × ${n / h}`),
      `The multipliers (${nums.map((n) => n / h).join(', ')}) share no common factor other than 1.`,
      `So the highest common factor is ${h}.`,
    ],
    verify: () => hcfByPrimes(nums) === h && nums.reduce(gcd) === h,
  };
}

function lcmQuestion(rng: Rng, diff: Difficulty): Draft {
  const count = diff === 'hard' && rng.next() < 0.5 ? 3 : 2;
  const max = { easy: 10, medium: 15, hard: 20 }[diff];
  const set = new Set<number>();
  while (set.size < count) set.add(rng.int(2, max));
  const nums = [...set].sort((a, b) => a - b);
  const answer = nums.reduce(lcm);
  const product = nums.reduce((a, b) => a * b);
  const inContext = diff !== 'easy' && count === 2 && rng.next() < 0.5;
  const prompt = inContext
    ? `A red bus leaves the station every ${nums[0]} minutes and a blue bus every ${nums[1]} minutes. They both leave at 9:00. After how many minutes will they next leave together?`
    : `What is the lowest common multiple (LCM) of ${list(nums)}?`;
  return {
    subtopic: inContext ? 'LCM in context' : 'LCM',
    signature: `lcm:${nums.join(',')}:${inContext}`,
    prompt: [txt(prompt)],
    answer: posIntOpt(answer) ?? [],
    distractors: [
      posIntOpt(product),
      posIntOpt(nums.reduce(gcd)),
      posIntOpt(answer * 2),
      posIntOpt(nums.reduce((a, b) => a + b)),
    ],
    nearby: (r) => posIntOpt(answer + (nums[0] as number) * r.int(1, 3)),
    explanation: [
      `List multiples of ${nums.at(-1)} until one is also a multiple of ${list(nums.slice(0, -1))}.`,
      `${answer} is the first such multiple.`,
      `So the lowest common multiple is ${answer}.`,
    ],
    verify: () => lcmByPrimes(nums) === answer && nums.every((n) => answer % n === 0),
  };
}

export const hcfEntries: Entry[] = [{ gen: hcf, levels: ['easy', 'medium', 'hard'] }];
export const lcmEntries: Entry[] = [{ gen: lcmQuestion, levels: ['easy', 'medium', 'hard'] }];
