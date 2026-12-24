import { TOPICS, TOPIC_LABELS, type TopicChoice } from '@mb/engine';
import { useMemo, useState } from 'react';
import { Card, ScreenHeader, formatMs } from '../../components/ui';
import { findProfile } from '../../data/profiles';
import type { PracticeSession } from '../../data/storage';
import { buildLeaderboard, type Period } from './aggregate';

const PERIODS: { id: Period; label: string }[] = [
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
  { id: 'all', label: 'All time' },
];

const MEDALS = ['🥇', '🥈', '🥉'];

interface Props {
  sessions: readonly PracticeSession[];
  activeId: string;
  onBack: () => void;
}

export function Leaderboard({ sessions, activeId, onBack }: Props) {
  const [period, setPeriod] = useState<Period>('week');
  const [topic, setTopic] = useState<TopicChoice | 'any'>('any');
  const [now] = useState(() => Date.now());
  const rows = useMemo(() => buildLeaderboard(sessions, { period, topic, now }), [sessions, period, topic, now]);

  return (
    <div className="flex flex-col gap-4">
      <ScreenHeader title="Leaderboard" onBack={onBack} />
      <p className="rounded-xl bg-amber-100 px-4 py-2 text-sm text-amber-900">
        Local practice leaderboard. It uses practice sessions saved on this device only. It is not
        shared with other devices.
      </p>

      <div role="group" aria-label="Time period" className="grid grid-cols-3 gap-2">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={p.id === period}
            onClick={() => setPeriod(p.id)}
            className={`min-h-12 rounded-xl font-bold focus-visible:outline-4 focus-visible:outline-indigo-500 ${
              p.id === period ? 'bg-indigo-600 text-white' : 'bg-white text-indigo-900 shadow'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <label className="flex flex-col gap-1 font-bold text-indigo-900">
        Topic
        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value as TopicChoice | 'any')}
          className="min-h-12 rounded-xl bg-white px-3 font-normal shadow"
        >
          <option value="any">All sessions</option>
          <option value="mixed">Mixed sessions</option>
          {TOPICS.map((t) => (
            <option key={t} value={t}>
              {TOPIC_LABELS[t]}
            </option>
          ))}
        </select>
      </label>

      <Card className="p-0">
        {rows.length === 0 ? (
          <p className="p-5 text-center text-slate-600">No practice sessions yet for this view.</p>
        ) : (
          <ol aria-label="Rankings">
            {rows.map((row) => {
              const profile = findProfile(row.id);
              return (
                <li
                  key={row.id}
                  className={`flex items-center gap-3 border-b border-slate-100 p-4 last:border-b-0 ${row.id === activeId ? 'bg-indigo-50' : ''}`}
                >
                  <span className="w-10 text-center text-2xl font-black text-indigo-700">
                    {MEDALS[row.rank - 1] ?? row.rank}
                    <span className="sr-only">Rank {row.rank}</span>
                  </span>
                  <span className="text-2xl" aria-hidden="true">
                    {profile?.avatar}
                  </span>
                  <span className="flex-1">
                    <span className="block font-bold text-indigo-900">{profile?.displayName ?? row.id}</span>
                    <span className="block text-sm text-slate-600">
                      {row.sessions} session{row.sessions === 1 ? '' : 's'} · best {row.bestCorrect}/10
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block text-xl font-extrabold text-indigo-900">
                      {Math.round(row.accuracy * 100)}%
                    </span>
                    <span className="block text-sm text-slate-600">
                      {formatMs(row.avgMsPerQuestion)} per question
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </Card>
      <p className="text-center text-sm text-slate-600">
        Ranked by accuracy first. Faster average time breaks ties.
      </p>
    </div>
  );
}
