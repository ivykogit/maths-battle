import { algebraEntries } from './generators/algebra';
import { decimalEntries } from './generators/decimals';
import type { Entry } from './generators/entry';
import { hcfEntries, lcmEntries } from './generators/factors';
import { fractionEntries } from './generators/fractions';
import { percentageEntries } from './generators/percentages';
import { wordProblemEntries } from './generators/wordproblems';
import { optionKey } from './parts';
import { createRng, shuffle } from './rng';
import type { Difficulty, Draft, Option, Question, Rng, Topic, TopicChoice } from './types';
import { TOPICS } from './types';

export * from './types';
export { optionKey, partsToText } from './parts';
export { createRng } from './rng';

export const TOPIC_LABELS: Record<Topic, string> = {
  fractions: 'Fractions',
  decimals: 'Decimals',
  percentages: 'Percentages',
  hcf: 'HCF',
  lcm: 'LCM',
  algebra: 'Algebra',
  wordproblems: '11+ Word Problems',
};

export const QUESTIONS_PER_ROUND = 10;

const ENTRIES: Record<Topic, Entry[]> = {
  fractions: fractionEntries,
  decimals: decimalEntries,
  percentages: percentageEntries,
  hcf: hcfEntries,
  lcm: lcmEntries,
  algebra: algebraEntries,
  wordproblems: wordProblemEntries,
};

const MAX_ATTEMPTS = 200;

/** Topics for each slot. Mixed rounds cycle a shuffled topic list, so no topic appears over twice in 10. */
function topicPlan(rng: Rng, choice: TopicChoice, count: number): Topic[] {
  if (choice !== 'mixed') return Array.from({ length: count }, () => choice);
  const order = shuffle(rng, TOPICS);
  return Array.from({ length: count }, (_, i) => order[i % order.length] as Topic);
}

function pickDistractors(rng: Rng, draft: Draft): Option[] | null {
  const answerKey = optionKey(draft.answer);
  const seen = new Set([answerKey]);
  const chosen: Option[] = [];
  const consider = (option: Option | null) => {
    if (!option || option.length === 0 || chosen.length >= 3) return;
    const key = optionKey(option);
    if (seen.has(key)) return;
    seen.add(key);
    chosen.push(option);
  };
  draft.distractors.forEach(consider);
  for (let i = 0; i < 30 && chosen.length < 3; i++) consider(draft.nearby(rng));
  return chosen.length === 3 ? chosen : null;
}

function buildQuestion(
  rng: Rng,
  topic: Topic,
  difficulty: Difficulty,
  used: Set<string>,
  id: string,
): Question {
  const entries = ENTRIES[topic].filter((e) => e.levels.includes(difficulty));
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const draft = rng.pick(entries).gen(rng, difficulty);
    if (draft.answer.length === 0 || used.has(draft.signature) || !draft.verify()) continue;
    const distractors = pickDistractors(rng, draft);
    if (!distractors) continue;
    used.add(draft.signature);
    const options = shuffle(rng, [draft.answer, ...distractors]);
    const correctIndex = options.indexOf(draft.answer) as Question['correctIndex'];
    return {
      id,
      topic,
      subtopic: draft.subtopic,
      difficulty,
      prompt: draft.prompt,
      options: options as Question['options'],
      correctIndex,
      explanation: draft.explanation,
    };
  }
  throw new Error(`Could not generate a ${difficulty} ${topic} question`);
}

export interface SetOptions {
  seed: number;
  topic: TopicChoice;
  difficulty: Difficulty;
  count?: number;
}

/**
 * Generates a reproducible set of verified questions. The same options always give the same
 * questions in the same order, which is what lets every battle player see identical questions.
 */
export function generateSet({ seed, topic, difficulty, count = QUESTIONS_PER_ROUND }: SetOptions): Question[] {
  const rng = createRng(seed);
  const used = new Set<string>();
  return topicPlan(rng, topic, count).map((t, i) => buildQuestion(rng, t, difficulty, used, `${seed}-${i}`));
}
