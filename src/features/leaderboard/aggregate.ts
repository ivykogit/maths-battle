import type { TopicChoice } from '@mb/engine';
import { leaderboard, type LeaderboardRow, type PlayerTotals } from '@mb/scoring';
import type { PracticeSession } from '../../data/storage';

export type Period = 'week' | 'month' | 'all';

const DAY_MS = 24 * 60 * 60 * 1000;

export function periodStart(period: Period, now: number): number {
  if (period === 'all') return 0;
  return now - (period === 'week' ? 7 : 30) * DAY_MS;
}

/**
 * Builds the local practice leaderboard. The topic filter matches the topic chosen for the
 * session, so a topic view compares like with like (time per question on the same topic).
 */
export function buildLeaderboard(
  sessions: readonly PracticeSession[],
  filter: { period: Period; topic: TopicChoice | 'any'; now: number },
): LeaderboardRow[] {
  const since = periodStart(filter.period, filter.now);
  const totals = new Map<string, PlayerTotals>();
  for (const s of sessions) {
    if (s.completedAt < since) continue;
    if (filter.topic !== 'any' && s.topic !== filter.topic) continue;
    const t = totals.get(s.playerId) ?? {
      id: s.playerId,
      sessions: 0,
      correct: 0,
      answered: 0,
      totalMs: 0,
      bestCorrect: 0,
    };
    t.sessions += 1;
    t.correct += s.correct;
    t.answered += s.answered;
    t.totalMs += s.totalMs;
    t.bestCorrect = Math.max(t.bestCorrect, s.correct);
    totals.set(s.playerId, t);
  }
  return leaderboard([...totals.values()]);
}
