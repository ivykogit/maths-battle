import { MINUS, fmtSigned, numOpt, pow, textOpt, txt } from '../parts';
import type { Difficulty, Draft, Option, Rng } from '../types';
import type { Entry } from './entry';

interface Term {
  coef: number;
  variable: string;
}

/** Formats terms such as [{3,'a'},{-1,'b'},{4,''}] as "3a − b + 4". Zero terms are dropped. */
export function formatTerms(terms: Term[]): string {
  const parts = terms.filter((t) => t.coef !== 0);
  if (parts.length === 0) return '0';
  return parts
    .map((t, i) => {
      const abs = Math.abs(t.coef);
      const body = t.variable === '' ? String(abs) : `${abs === 1 ? '' : abs}${t.variable}`;
      if (i === 0) return t.coef < 0 ? `${MINUS}${body}` : body;
      return `${t.coef < 0 ? MINUS : '+'} ${body}`;
    })
    .join(' ');
}

const intOpt = (value: number): Option | null => (Number.isInteger(value) ? numOpt(value) : null);

function substitution(rng: Rng, diff: Difficulty): Draft {
  const x = rng.int(2, 9);
  const y = rng.int(2, 9);
  const p = rng.int(2, 9);
  const q = rng.int(1, 9);
  if (diff === 'hard') {
    const value = x * x + p * x - q;
    return {
      subtopic: 'substitution',
      signature: `sub-h:${x}:${p}:${q}`,
      prompt: [txt(`If x = ${x}, find the value of `), pow('x', 2), txt(` + ${p}x ${MINUS} ${q}.`)],
      answer: numOpt(value),
      distractors: [
        intOpt(2 * x + p * x - q),
        intOpt(x * x + Number(`${p}${x}`) - q),
        intOpt(x * x + p * x + q),
        intOpt(x * x + p + x - q),
      ],
      nearby: (r) => intOpt(value + r.int(-9, 9)),
      explanation: [
        `x² = ${x} × ${x} = ${x * x}.`,
        `${p}x = ${p} × ${x} = ${p * x}.`,
        `${x * x} + ${p * x} − ${q} = ${value}.`,
      ],
      verify: () => {
        let total = -q;
        for (let i = 0; i < x; i++) total += x + p;
        return total === value;
      },
    };
  }
  const withY = diff === 'medium';
  const value = withY ? p * x + q * y : p * x + q;
  const expr = withY ? `${p}x + ${q}y` : `${p}x + ${q}`;
  const given = withY ? `x = ${x} and y = ${y}` : `x = ${x}`;
  return {
    subtopic: 'substitution',
    // y only appears in medium questions; including it otherwise lets identical questions repeat.
    signature: withY ? `sub:${x}:${y}:${p}:${q}` : `sub:${x}:${p}:${q}`,
    prompt: [txt(`If ${given}, find the value of ${expr}.`)],
    answer: numOpt(value),
    distractors: [
      intOpt(Number(`${p}${x}`) + (withY ? Number(`${q}${y}`) : q)),
      intOpt(p + x + (withY ? q + y : q)),
      intOpt(p * x + (withY ? q + y : 0)),
      intOpt(x + (withY ? q * y : q)),
    ],
    nearby: (r) => intOpt(value + r.int(-6, 6)),
    explanation: [
      `${p}x means ${p} × x = ${p} × ${x} = ${p * x}.`,
      withY ? `${q}y means ${q} × ${y} = ${q * y}.` : `Then add ${q}.`,
      `Total: ${value}.`,
    ],
    verify: () => {
      let total = 0;
      for (let i = 0; i < p; i++) total += x;
      if (withY) for (let i = 0; i < q; i++) total += y;
      else total += q;
      return total === value;
    },
  };
}

function simplify(rng: Rng, diff: Difficulty): Draft {
  const a1 = rng.int(2, 9);
  const b1 = rng.int(1, 9);
  const a2 = rng.int(1, a1 - 1);
  const b2 = rng.int(1, 9);
  const minusB = diff === 'hard';
  const ra = a1 - a2;
  const rb = minusB ? b1 - b2 : b1 + b2;
  const original = `${formatTerms([{ coef: a1, variable: 'a' }, { coef: b1, variable: 'b' }])} ${MINUS} ${formatTerms([{ coef: a2, variable: 'a' }])} ${minusB ? MINUS : '+'} ${formatTerms([{ coef: b2, variable: 'b' }])}`;
  const answerText = formatTerms([{ coef: ra, variable: 'a' }, { coef: rb, variable: 'b' }]);
  const wrong = (ca: number, cb: number) => {
    const s = formatTerms([{ coef: ca, variable: 'a' }, { coef: cb, variable: 'b' }]);
    return s === answerText ? null : textOpt(s);
  };
  return {
    subtopic: 'simplifying expressions',
    signature: `simp:${a1}:${b1}:${a2}:${b2}:${minusB}`,
    prompt: [txt(`Simplify ${original}`)],
    answer: textOpt(answerText),
    distractors: [
      wrong(a1 + a2, rb),
      wrong(ra, minusB ? b1 + b2 : b1 - b2),
      textOpt(`${a1 + a2 + b1 + b2}ab`),
      wrong(ra + 1, rb),
    ],
    nearby: (r) => wrong(ra, rb + r.int(1, 3)),
    explanation: [
      `Collect the a terms: ${a1}a ${MINUS} ${a2 === 1 ? '' : a2}a = ${formatTerms([{ coef: ra, variable: 'a' }])}.`,
      `Collect the b terms: ${b1 === 1 ? '' : b1}b ${minusB ? MINUS : '+'} ${b2 === 1 ? '' : b2}b = ${formatTerms([{ coef: rb, variable: 'b' }])}.`,
      `Answer: ${answerText}.`,
    ],
    verify: () =>
      [
        [2, 7],
        [5, 3],
      ].every(([a, b]) => {
        const lhs = a1 * a + b1 * b - a2 * a + (minusB ? -b2 : b2) * b;
        return lhs === ra * a + rb * b;
      }),
  };
}

function oneStep(rng: Rng): Draft {
  const x = rng.int(2, 15);
  const a = rng.int(2, 12);
  const kind = rng.pick(['add', 'sub', 'mul', 'div'] as const);
  const rhs = { add: x + a, sub: x - a, mul: x * a, div: x }[kind];
  const lhsX = kind === 'div' ? x * a : x;
  const equation = {
    add: `x + ${a} = ${rhs}`,
    sub: `x ${MINUS} ${a} = ${fmtSigned(rhs)}`,
    mul: `${a}x = ${rhs}`,
    div: `x ÷ ${a} = ${rhs}`,
  }[kind];
  const answer = lhsX;
  const wrongs = {
    add: [rhs + a, a, rhs * a],
    sub: [rhs - a, a, Math.abs(rhs) + a + 1],
    mul: [rhs - a, rhs * a, rhs + a],
    div: [rhs / a, rhs + a, rhs - a],
  }[kind];
  return {
    subtopic: 'one-step equations',
    signature: `eq1:${kind}:${a}:${rhs}`,
    prompt: [txt(`Solve ${equation}`)],
    answer: textOpt(`x = ${fmtSigned(answer)}`),
    distractors: wrongs.map((w) => (Number.isInteger(w) ? textOpt(`x = ${fmtSigned(w)}`) : null)),
    nearby: (r) => textOpt(`x = ${fmtSigned(answer + r.int(1, 5))}`),
    explanation: [
      {
        add: `Subtract ${a} from both sides: x = ${rhs} − ${a} = ${answer}.`,
        sub: `Add ${a} to both sides: x = ${fmtSigned(rhs)} + ${a} = ${answer}.`,
        mul: `Divide both sides by ${a}: x = ${rhs} ÷ ${a} = ${answer}.`,
        div: `Multiply both sides by ${a}: x = ${rhs} × ${a} = ${answer}.`,
      }[kind],
    ],
    verify: () => {
      const check = { add: answer + a, sub: answer - a, mul: answer * a, div: answer / a }[kind];
      return check === rhs;
    },
  };
}

function twoStep(rng: Rng, diff: Difficulty): Draft {
  const x = diff === 'hard' ? rng.int(-6, 12) || 3 : rng.int(1, 12);
  const a = rng.int(2, 9);
  const b = rng.int(1, 20);
  const plus = rng.next() < 0.5;
  const c = plus ? a * x + b : a * x - b;
  const equation = `${a}x ${plus ? '+' : MINUS} ${b} = ${fmtSigned(c)}`;
  const undo = plus ? c - b : c + b;
  const wrongUndo = plus ? c + b : c - b;
  const xOpt = (v: number): Option | null => (Number.isInteger(v) ? textOpt(`x = ${fmtSigned(v)}`) : null);
  return {
    subtopic: 'two-step equations',
    signature: `eq2:${a}:${b}:${plus}:${c}`,
    prompt: [txt(`Solve ${equation}`)],
    answer: textOpt(`x = ${fmtSigned(x)}`),
    distractors: [xOpt(wrongUndo / a), xOpt(c / a - b), xOpt(undo * a), xOpt(undo), xOpt(-x)],
    nearby: (r) => xOpt(x + r.int(1, 4)),
    explanation: [
      `${plus ? 'Subtract' : 'Add'} ${b} on both sides: ${a}x = ${fmtSigned(undo)}.`,
      `Divide both sides by ${a}: x = ${fmtSigned(x)}.`,
      `Check: ${a} × ${fmtSigned(x)} ${plus ? '+' : '−'} ${b} = ${fmtSigned(c)}.`,
    ],
    verify: () => undo / a === x && (plus ? a * x + b : a * x - b) === c,
  };
}

function sequences(rng: Rng, diff: Difficulty): Draft {
  const d = rng.int(2, 9);
  const c = diff === 'hard' ? rng.int(-6, 9) : rng.int(1, 9);
  const terms = [1, 2, 3, 4].map((n) => d * n + c);
  const seqText = `${terms.map(fmtSigned).join(', ')}, …`;
  if (diff === 'easy') {
    const next = d * 5 + c;
    return {
      subtopic: 'sequences',
      signature: `seq-next:${d}:${c}`,
      prompt: [txt(`What is the next term in the sequence ${seqText}`)],
      answer: numOpt(next),
      distractors: [numOpt(next + 1), numOpt(next - 1), numOpt((terms[3] as number) + 1), numOpt(next + d)],
      nearby: (r) => numOpt(next + r.int(2, 6)),
      explanation: [`The terms go up by ${d} each time.`, `${terms[3]} + ${d} = ${next}.`],
      verify: () => terms.every((t, i) => i === 0 || t - (terms[i - 1] as number) === d) && next - (terms[3] as number) === d,
    };
  }
  const nth = (coef: number, k: number) => formatTerms([{ coef, variable: 'n' }, { coef: k, variable: '' }]);
  const answerText = nth(d, c);
  const opt = (s: string): Option | null => (s === answerText ? null : textOpt(s));
  return {
    subtopic: 'nth term',
    signature: `seq-nth:${d}:${c}`,
    prompt: [txt(`Find the nth term of the sequence ${seqText}`)],
    answer: textOpt(answerText),
    distractors: [
      opt(nth(1, d)),
      opt(nth(d, terms[0] as number)),
      opt(nth(c === 0 ? d + 1 : c, d)),
      opt(nth(d + 1, c)),
    ],
    nearby: (r) => opt(nth(d, c + r.int(1, 4))),
    explanation: [
      `The terms go up by ${d}, so the nth term starts with ${d}n.`,
      `When n = 1, ${d}n = ${d}. The first term is ${fmtSigned(terms[0] as number)}, so adjust by ${fmtSigned(c)}.`,
      `nth term: ${answerText}.`,
    ],
    verify: () => {
      // Independent check: rebuild the sequence from the first term and the difference.
      const first = terms[0] as number;
      return terms.every((t, i) => t === first + i * d) && first === d + c;
    },
  };
}

export const algebraEntries: Entry[] = [
  { gen: substitution, levels: ['easy', 'medium', 'hard'] },
  { gen: simplify, levels: ['medium', 'hard'] },
  { gen: oneStep, levels: ['easy', 'medium'] },
  { gen: twoStep, levels: ['medium', 'hard'] },
  { gen: sequences, levels: ['easy', 'medium', 'hard'] },
];
