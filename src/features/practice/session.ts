import type { Difficulty, Question, Topic, TopicChoice } from '@mb/engine';
import { score } from '@mb/scoring';
import type { PracticeSession } from '../../data/storage';

export interface QuestionResult {
  choice: number;
  correct: boolean;
  elapsedMs: number;
}

export interface PracticeState {
  questions: Question[];
  index: number;
  results: QuestionResult[];
  /** True after the current question is answered and feedback is showing. */
  revealed: boolean;
}

export const startState = (questions: Question[]): PracticeState => ({
  questions,
  index: 0,
  results: [],
  revealed: false,
});

/** Records the first answer to the current question. Further taps are ignored. */
export function answer(state: PracticeState, choice: number, elapsedMs: number): PracticeState {
  const q = state.questions[state.index];
  if (!q || state.revealed || choice < 0 || choice > 3) return state;
  const result = { choice, correct: choice === q.correctIndex, elapsedMs: Math.max(0, Math.round(elapsedMs)) };
  return { ...state, results: [...state.results, result], revealed: true };
}

export function next(state: PracticeState): PracticeState {
  if (!state.revealed) return state;
  return { ...state, index: state.index + 1, revealed: false };
}

export const isFinished = (state: PracticeState): boolean => state.index >= state.questions.length;

/** Practice has no time limit, so the cap only guards against a tab left open for days. */
const PRACTICE_CAP_MS = 60 * 60 * 1000;

export function summarise(
  state: PracticeState,
  meta: { id: string; playerId: string; topic: TopicChoice; difficulty: Difficulty; completedAt: number },
): PracticeSession {
  const { correct, totalMs } = score(state.results, PRACTICE_CAP_MS);
  const perTopic: PracticeSession['perTopic'] = {};
  state.results.forEach((r, i) => {
    const topic = (state.questions[i] as Question).topic as Topic;
    const entry = perTopic[topic] ?? { correct: 0, answered: 0 };
    entry.answered += 1;
    if (r.correct) entry.correct += 1;
    perTopic[topic] = entry;
  });
  return { ...meta, correct, answered: state.results.length, totalMs, perTopic };
}
