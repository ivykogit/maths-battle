import { TOPIC_LABELS, type Topic } from '@mb/engine';
import { Button, Card, formatMs } from '../../components/ui';
import type { PracticeSession } from '../../data/storage';

interface Props {
  session: PracticeSession;
  total: number;
  onAgain: () => void;
  onHome: () => void;
  onLeaderboard: () => void;
}

function cheer(accuracy: number): string {
  if (accuracy === 1) return 'Perfect score! 🌟';
  if (accuracy >= 0.8) return 'Brilliant work! 🎉';
  if (accuracy >= 0.5) return 'Good effort! 💪';
  return 'Keep practising. You are getting there! 🌱';
}

export function PracticeResults({ session, total, onAgain, onHome, onLeaderboard }: Props) {
  const accuracy = session.answered === 0 ? 0 : session.correct / session.answered;
  const topics = Object.entries(session.perTopic) as [Topic, { correct: number; answered: number }][];

  return (
    <div className="flex flex-col gap-4">
      <Card className="text-center">
        <h1 className="text-2xl font-extrabold text-indigo-900">{cheer(accuracy)}</h1>
        <p className="mt-4 text-6xl font-black text-indigo-600">
          {session.correct}
          <span className="text-3xl text-indigo-300">/{session.answered}</span>
        </p>
        {session.answered < total && (
          <p className="mt-1 text-sm text-slate-600">
            Ended early after {session.answered} of {total} questions.
          </p>
        )}
        <dl className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-indigo-50 p-3">
            <dt className="text-sm text-slate-600">Accuracy</dt>
            <dd className="text-2xl font-bold text-indigo-900">{Math.round(accuracy * 100)}%</dd>
          </div>
          <div className="rounded-2xl bg-indigo-50 p-3">
            <dt className="text-sm text-slate-600">Completion time</dt>
            <dd className="text-2xl font-bold text-indigo-900">{formatMs(session.totalMs)}</dd>
          </div>
        </dl>
      </Card>

      {topics.length > 1 && (
        <Card>
          <h2 className="mb-2 text-lg font-bold text-indigo-900">By topic</h2>
          <ul className="space-y-1">
            {topics.map(([topic, t]) => (
              <li key={topic} className="flex justify-between">
                <span>{TOPIC_LABELS[topic]}</span>
                <span className="font-semibold">
                  {t.correct}/{t.answered}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Button onClick={onAgain} className="min-h-16 text-xl">
        Play again
      </Button>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" onClick={onLeaderboard}>
          Leaderboard
        </Button>
        <Button variant="secondary" onClick={onHome}>
          Home
        </Button>
      </div>
    </div>
  );
}
