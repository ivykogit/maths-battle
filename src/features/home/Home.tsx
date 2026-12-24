import type { Profile } from '../../data/profiles';
import { Button, Card } from '../../components/ui';

interface Props {
  profile: Profile;
  onPractice: () => void;
  onLeaderboard: () => void;
  onProgress: () => void;
  onSwitch: () => void;
}

export function Home({ profile, onPractice, onLeaderboard, onProgress, onSwitch }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <Card className="flex items-center gap-4">
        <span
          className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-3xl ${profile.colour}`}
          role="img"
          aria-label={profile.avatarLabel}
        >
          {profile.avatar}
        </span>
        <div className="flex-1">
          <p className="text-sm text-slate-600">Ready to play,</p>
          <h1 className="text-2xl font-extrabold text-indigo-900">{profile.displayName}?</h1>
        </div>
        <Button variant="ghost" onClick={onSwitch} className="text-base">
          Switch
        </Button>
      </Card>

      <button
        type="button"
        onClick={onPractice}
        className="rounded-3xl bg-linear-to-br from-indigo-500 to-violet-600 p-6 text-left text-white shadow-xl transition hover:scale-[1.01] focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 motion-reduce:transition-none motion-reduce:hover:scale-100"
      >
        <span className="block text-4xl" aria-hidden="true">
          🎯
        </span>
        <span className="mt-2 block text-2xl font-extrabold">Practice</span>
        <span className="block text-indigo-100">10 questions. Pick a topic and a level.</span>
      </button>

      <div className="grid grid-cols-2 gap-4">
        <Button variant="secondary" onClick={onLeaderboard} className="min-h-24">
          <span className="block text-2xl" aria-hidden="true">
            🏆
          </span>
          Leaderboard
        </Button>
        <Button variant="secondary" onClick={onProgress} className="min-h-24">
          <span className="block text-2xl" aria-hidden="true">
            📈
          </span>
          My progress
        </Button>
      </div>

      <Card className="border-2 border-dashed border-slate-300 bg-slate-50 shadow-none">
        <h2 className="text-lg font-bold text-slate-700">
          <span aria-hidden="true">⚔️ </span>Family Battle
        </h2>
        <p className="text-slate-600">
          Not available yet. Multiplayer battles across devices are planned for a later phase.
        </p>
      </Card>
    </div>
  );
}
