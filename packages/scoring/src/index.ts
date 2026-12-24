/**
 * Scoring and ranking rules (requirements R5 and R6). Accuracy first, total time as tiebreaker.
 * Pure functions: the same rules are used for local practice now and server scoring later.
 */

export interface AnswerRecord {
  correct: boolean;
  /** Milliseconds taken, or null if the question was not answered. */
  elapsedMs: number | null;
}

export interface Run {
  id: string;
  answers: AnswerRecord[];
}

export interface Score {
  correct: number;
  totalMs: number;
}

export interface Standing extends Score {
  id: string;
  rank: number;
}

/** Unanswered questions count as the full limit; answered times are capped at the limit. */
export function score(answers: readonly AnswerRecord[], limitMs: number): Score {
  let correct = 0;
  let totalMs = 0;
  for (const a of answers) {
    if (a.correct && a.elapsedMs !== null) correct += 1;
    totalMs += a.elapsedMs === null ? limitMs : Math.min(Math.max(a.elapsedMs, 0), limitMs);
  }
  return { correct, totalMs };
}

export function compareScores(a: Score, b: Score): number {
  return b.correct - a.correct || a.totalMs - b.totalMs;
}

/** Standard competition ranking: equal scores share a rank and the next rank is skipped (1, 1, 3). */
export function rank<T extends Score & { id: string }>(scores: readonly T[]): (T & { rank: number })[] {
  const sorted = [...scores].sort(compareScores);
  return sorted.map((s, i) => {
    let first = i;
    while (first > 0 && compareScores(sorted[first - 1] as T, s) === 0) first--;
    return { ...s, rank: first + 1 };
  });
}

export function rankRuns(runs: readonly Run[], limitMs: number): Standing[] {
  return rank(runs.map((r) => ({ id: r.id, ...score(r.answers, limitMs) })));
}

export interface PlayerTotals {
  id: string;
  sessions: number;
  correct: number;
  answered: number;
  totalMs: number;
  bestCorrect: number;
}

export interface LeaderboardRow extends PlayerTotals {
  accuracy: number;
  avgMsPerQuestion: number;
  rank: number;
}

/** Leaderboard order: accuracy, then average time per question, then number of sessions. */
export function leaderboard(totals: readonly PlayerTotals[]): LeaderboardRow[] {
  const rows = totals
    .filter((t) => t.answered > 0)
    .map((t) => ({
      ...t,
      accuracy: t.correct / t.answered,
      avgMsPerQuestion: t.totalMs / t.answered,
    }));
  const cmp = (a: (typeof rows)[number], b: (typeof rows)[number]) =>
    b.accuracy - a.accuracy || a.avgMsPerQuestion - b.avgMsPerQuestion || b.sessions - a.sessions;
  const sorted = rows.sort(cmp);
  return sorted.map((r, i) => {
    let first = i;
    while (first > 0 && cmp(sorted[first - 1] as typeof r, r) === 0) first--;
    return { ...r, rank: first + 1 };
  });
}
