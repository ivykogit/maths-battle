import { TOPICS, TOPIC_LABELS } from '@mb/engine';
import { Card, ScreenHeader, formatMs } from '../../components/ui';
import type { Profile } from '../../data/profiles';
import type { PracticeSession } from '../../data/storage';

interface Props {
  profile: Profile;
  sessions: readonly PracticeSession[];
  onBack: () => void;
}

export function Progress({ profile, sessions, onBack }: Props) {
  const mine = sessions.filter((s) => s.playerId === profile.id);
  const byTopic = TOPICS.map((topic) => {
    let correct = 0;
    let answered = 0;
    for (const s of mine) {
      const t = s.perTopic[topic];
      if (t) {
        correct += t.correct;
        answered += t.answered;
      }
    }
    return { topic, correct, answered };
  });
  const recent = [...mine].sort((a, b) => b.completedAt - a.completedAt).slice(0, 10);

  return (
    <div className="flex flex-col gap-4">
      <ScreenHeader title={`${profile.displayName}'s progress`} onBack={onBack} />
      <Card>
        <h2 className="mb-3 text-lg font-bold text-indigo-900">Accuracy by topic</h2>
        <ul className="space-y-3">
          {byTopic.map(({ topic, correct, answered }) => {
            const pct = answered === 0 ? 0 : Math.round((correct / answered) * 100);
            return (
              <li key={topic}>
                <div className="flex justify-between text-sm font-semibold">
                  <span>{TOPIC_LABELS[topic]}</span>
                  <span>{answered === 0 ? 'Not tried yet' : `${pct}% (${correct}/${answered})`}</span>
                </div>
                <div className="mt-1 h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                  <div className="h-full rounded-full bg-violet-500" style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
      <Card>
        <h2 className="mb-2 text-lg font-bold text-indigo-900">Recent sessions</h2>
        {recent.length === 0 ? (
          <p className="text-slate-600">No sessions yet. Try a practice round!</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.map((s) => (
              <li key={s.id} className="flex justify-between py-2">
                <span>
                  {s.topic === 'mixed' ? 'Mixed' : TOPIC_LABELS[s.topic]} · {s.difficulty}
                  <span className="block text-xs text-slate-500">
                    {new Date(s.completedAt).toLocaleDateString('en-GB')}
                  </span>
                </span>
                <span className="text-right font-semibold">
                  {s.correct}/{s.answered}
                  <span className="block text-xs font-normal text-slate-500">{formatMs(s.totalMs)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
