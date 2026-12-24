import { generateSet } from '@mb/engine';
import { describe, expect, it } from 'vitest';
import { answer, isFinished, next, startState, summarise } from './session';

const questions = generateSet({ seed: 99, topic: 'mixed', difficulty: 'easy' });
const meta = { id: 'x', playerId: 'professor-pip', topic: 'mixed' as const, difficulty: 'easy' as const, completedAt: 0 };

describe('practice session', () => {
  it('has ten questions with four options each', () => {
    expect(questions).toHaveLength(10);
    questions.forEach((q) => expect(q.options).toHaveLength(4));
  });

  it('records only the first answer per question', () => {
    let s = startState(questions);
    const correct = questions[0]!.correctIndex;
    s = answer(s, correct, 1200);
    s = answer(s, (correct + 1) % 4, 50);
    expect(s.results).toEqual([{ choice: correct, correct: true, elapsedMs: 1200 }]);
  });

  it('ignores invalid choices and next before answering', () => {
    const s = startState(questions);
    expect(answer(s, 4, 10)).toBe(s);
    expect(next(s)).toBe(s);
  });

  it('summarises accuracy, time and per-topic results over a full round', () => {
    let s = startState(questions);
    questions.forEach((q, i) => {
      s = answer(s, i % 2 === 0 ? q.correctIndex : (q.correctIndex + 1) % 4, 1000);
      s = next(s);
    });
    expect(isFinished(s)).toBe(true);
    const summary = summarise(s, meta);
    expect(summary.correct).toBe(5);
    expect(summary.answered).toBe(10);
    expect(summary.totalMs).toBe(10_000);
    const perTopicAnswered = Object.values(summary.perTopic).reduce((n, t) => n + (t?.answered ?? 0), 0);
    expect(perTopicAnswered).toBe(10);
  });
});
