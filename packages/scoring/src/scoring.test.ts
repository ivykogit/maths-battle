import { describe, expect, it } from 'vitest';
import { leaderboard, rankRuns, score } from './index';

const LIMIT = 30_000;
const right = (ms: number) => ({ correct: true, elapsedMs: ms });
const wrong = (ms: number) => ({ correct: false, elapsedMs: ms });
const missed = { correct: false, elapsedMs: null };

describe('score', () => {
  it('counts correct answers and sums time', () => {
    expect(score([right(1000), wrong(2000), right(3000)], LIMIT)).toEqual({ correct: 2, totalMs: 6000 });
  });

  it('charges the full limit for unanswered questions', () => {
    expect(score([missed, right(1000)], LIMIT)).toEqual({ correct: 1, totalMs: 31_000 });
  });

  it('caps answer times at the limit and floors negatives at zero', () => {
    expect(score([right(90_000), right(-50)], LIMIT)).toEqual({ correct: 2, totalMs: 30_000 });
  });
});

describe('rankRuns', () => {
  it('ranks accuracy above speed', () => {
    const standings = rankRuns(
      [
        { id: 'fast', answers: [right(1000), wrong(1000)] },
        { id: 'accurate', answers: [right(20_000), right(20_000)] },
      ],
      LIMIT,
    );
    expect(standings.map((s) => s.id)).toEqual(['accurate', 'fast']);
  });

  it('breaks accuracy ties with total time', () => {
    const standings = rankRuns(
      [
        { id: 'slow', answers: [right(9000)] },
        { id: 'quick', answers: [right(4000)] },
      ],
      LIMIT,
    );
    expect(standings.map((s) => [s.id, s.rank])).toEqual([
      ['quick', 1],
      ['slow', 2],
    ]);
  });

  it('shares ranks on exact ties and skips the next rank', () => {
    const standings = rankRuns(
      [
        { id: 'a', answers: [right(5000)] },
        { id: 'b', answers: [right(5000)] },
        { id: 'c', answers: [wrong(1000)] },
      ],
      LIMIT,
    );
    expect(standings.map((s) => s.rank)).toEqual([1, 1, 3]);
  });
});

describe('leaderboard', () => {
  it('orders by accuracy, then average time, and drops players with no answers', () => {
    const rows = leaderboard([
      { id: 'p1', sessions: 1, correct: 8, answered: 10, totalMs: 50_000, bestCorrect: 8 },
      { id: 'p2', sessions: 2, correct: 16, answered: 20, totalMs: 80_000, bestCorrect: 9 },
      { id: 'p3', sessions: 1, correct: 10, answered: 10, totalMs: 200_000, bestCorrect: 10 },
      { id: 'p4', sessions: 0, correct: 0, answered: 0, totalMs: 0, bestCorrect: 0 },
    ]);
    expect(rows.map((r) => [r.id, r.rank])).toEqual([
      ['p3', 1],
      ['p2', 2],
      ['p1', 3],
    ]);
  });
});
