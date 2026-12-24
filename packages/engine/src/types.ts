export const TOPICS = [
  'fractions',
  'decimals',
  'percentages',
  'hcf',
  'lcm',
  'algebra',
  'wordproblems',
] as const;
export type Topic = (typeof TOPICS)[number];
export type TopicChoice = Topic | 'mixed';

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

/**
 * Structured prompt content. Rendered by React components, never as raw HTML,
 * so generated text cannot inject markup.
 */
export type PromptPart =
  | { kind: 'text'; value: string }
  | { kind: 'fraction'; whole?: number; num: number; den: number }
  | { kind: 'power'; base: string; exp: number };

export type Option = PromptPart[];

export interface Question {
  id: string;
  topic: Topic;
  subtopic: string;
  difficulty: Difficulty;
  prompt: PromptPart[];
  options: [Option, Option, Option, Option];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string[];
}

/**
 * A generator's raw output before shuffling. `answer` and `distractors` are
 * compared by `key`, so two options that render the same are treated as equal.
 */
export interface Draft {
  subtopic: string;
  prompt: PromptPart[];
  answer: Option;
  /** Error-based wrong answers, in order of preference. Null entries are skipped. */
  distractors: (Option | null)[];
  /** Fallback wrong answer near the correct one, used if fewer than three distractors remain. */
  nearby: (rng: Rng) => Option | null;
  explanation: string[];
  /** Recomputes the answer by an independent method. Returns true if the answer is right. */
  verify: () => boolean;
  /** Stable signature of the parameters, used to avoid duplicate questions. */
  signature: string;
}

export interface Rng {
  next(): number;
  int(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
}

export type Generator = (rng: Rng, difficulty: Difficulty) => Draft;
