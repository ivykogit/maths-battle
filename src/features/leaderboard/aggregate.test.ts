import { describe, expect, it } from 'vitest';
import type { PracticeSession } from '../../data/storage';
import { buildLeaderboard } from './aggregate';

const NOW = 1_800_000_000_000;
const DAY = 86_400_000;

function session(over: Partial<PracticeSession>): PracticeSession {
  return {
    id: Math.random().toString(36),
    playerId: 'captain-comet',
    topic: 'fractions',
    difficulty: 'easy',
    correct: 5,
    answered: 10,
    totalMs: 50_000,
    completedAt: NOW - DAY,
    perTopic: {},
    ...over,
  };
}

describe('buildLeaderboard', () => {
  const sessions = [
    session({ playerId: 'captain-comet', correct: 9 }),
    session({ playerId: 'zara-zigzag', correct: 9, totalMs: 40_000 }),
    session({ playerId: 'professor-pip', correct: 10, completedAt: NOW - 20 * DAY }),
    session({ playerId: 'grandmaster-gus', correct: 10, topic: 'algebra' }),
  ];

  it('filters by period', () => {
    const week = buildLeaderboard(sessions, { period: 'week', topic: 'any', now: NOW });
    expect(week.map((r) => r.id)).not.toContain('professor-pip');
    const month = buildLeaderboard(sessions, { period: 'month', topic: 'any', now: NOW });
    expect(month.map((r) => r.id)).toContain('professor-pip');
  });

  it('ranks by accuracy, then speed', () => {
    const rows = buildLeaderboard(sessions, { period: 'week', topic: 'fractions', now: NOW });
    expect(rows.map((r) => r.id)).toEqual(['zara-zigzag', 'captain-comet']);
  });

  it('filters by session topic', () => {
    const rows = buildLeaderboard(sessions, { period: 'all', topic: 'algebra', now: NOW });
    expect(rows.map((r) => r.id)).toEqual(['grandmaster-gus']);
  });
});
