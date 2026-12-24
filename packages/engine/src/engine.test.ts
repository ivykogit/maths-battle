import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { DIFFICULTIES, TOPICS, generateSet, optionKey, partsToText } from './index';
import { gcd, hcfByPrimes, lcmByPrimes } from './num';
import { formatTerms } from './generators/algebra';
import type { Question } from './index';

const CHOICES = [...TOPICS, 'mixed'] as const;

function checkQuestion(q: Question): void {
  expect(q.options).toHaveLength(4);
  expect(new Set(q.options.map(optionKey)).size).toBe(4);
  expect(q.correctIndex).toBeGreaterThanOrEqual(0);
  expect(q.correctIndex).toBeLessThanOrEqual(3);
  expect(q.explanation.length).toBeGreaterThan(0);
  for (const option of q.options) {
    const text = partsToText(option);
    expect(text.length).toBeGreaterThan(0);
    expect(text).not.toMatch(/NaN|undefined|Infinity|e[+-]\d/);
  }
  const prompt = partsToText(q.prompt);
  expect(prompt).not.toMatch(/NaN|undefined|Infinity/);
}

describe('generateSet', () => {
  // fast-check v5 reports failures asynchronously; awaiting makes them fail the test.
  it('produces ten valid, unique questions for every topic and difficulty', async () => {
    await fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 2 ** 31 - 1 }),
        fc.constantFrom(...CHOICES),
        fc.constantFrom(...DIFFICULTIES),
        (seed, topic, difficulty) => {
          const set = generateSet({ seed, topic, difficulty });
          expect(set).toHaveLength(10);
          set.forEach(checkQuestion);
          const prompts = set.map((q) => JSON.stringify([q.prompt, q.options.map(optionKey).sort()]));
          expect(new Set(prompts).size).toBe(10);
        },
      ),
      { numRuns: 4000 },
    );
  });

  it('does not repeat an easy algebra question (regression: seed 851615445)', () => {
    const set = generateSet({ seed: 851615445, topic: 'algebra', difficulty: 'easy' });
    expect(new Set(set.map((q) => partsToText(q.prompt))).size).toBe(10);
  });

  it('is deterministic for the same seed', () => {
    const a = generateSet({ seed: 42, topic: 'mixed', difficulty: 'medium' });
    const b = generateSet({ seed: 42, topic: 'mixed', difficulty: 'medium' });
    expect(a).toEqual(b);
  });

  it('balances mixed rounds so no topic appears more than twice', () => {
    for (let seed = 0; seed < 200; seed++) {
      const counts = new Map<string, number>();
      for (const q of generateSet({ seed, topic: 'mixed', difficulty: 'easy' })) {
        counts.set(q.topic, (counts.get(q.topic) ?? 0) + 1);
      }
      expect(Math.max(...counts.values())).toBeLessThanOrEqual(2);
    }
  });

  it('does not always put the correct answer in the same position', () => {
    const positions = new Set(generateSet({ seed: 7, topic: 'mixed', difficulty: 'hard' }).map((q) => q.correctIndex));
    expect(positions.size).toBeGreaterThan(1);
  });
});

describe('optionKey', () => {
  it('treats equal values as the same option', () => {
    const half = [{ kind: 'fraction' as const, num: 1, den: 2 }];
    const twoQuarters = [{ kind: 'fraction' as const, num: 2, den: 4 }];
    const decimal = [{ kind: 'text' as const, value: '0.5' }];
    expect(optionKey(half)).toBe(optionKey(twoQuarters));
    expect(optionKey(half)).toBe(optionKey(decimal));
  });

  it('reads mixed numbers by value', () => {
    const mixed = [{ kind: 'fraction' as const, whole: 1, num: 1, den: 2 }];
    const improper = [{ kind: 'fraction' as const, num: 3, den: 2 }];
    expect(optionKey(mixed)).toBe(optionKey(improper));
  });
});

describe('number helpers agree with independent methods', () => {
  it('HCF and LCM by prime factors match Euclid', async () => {
    await fc.assert(
      fc.property(fc.integer({ min: 1, max: 5000 }), fc.integer({ min: 1, max: 5000 }), (a, b) => {
        expect(hcfByPrimes([a, b])).toBe(gcd(a, b));
        expect(lcmByPrimes([a, b])).toBe((a * b) / gcd(a, b));
      }),
    );
  });

  it('formats algebraic terms', () => {
    expect(formatTerms([{ coef: 3, variable: 'a' }, { coef: -1, variable: 'b' }])).toBe('3a \u2212 b');
    expect(formatTerms([{ coef: 1, variable: 'n' }, { coef: 4, variable: '' }])).toBe('n + 4');
    expect(formatTerms([{ coef: 0, variable: 'a' }, { coef: 0, variable: 'b' }])).toBe('0');
  });
});

describe('known examples', () => {
  it('answers a fixed set correctly', () => {
    // Spot check: every correct answer in a seeded set has a matching explanation step.
    for (const q of generateSet({ seed: 2026, topic: 'hcf', difficulty: 'easy' })) {
      const answer = partsToText(q.options[q.correctIndex]);
      expect(q.explanation.join(' ')).toContain(answer);
    }
  });
});
